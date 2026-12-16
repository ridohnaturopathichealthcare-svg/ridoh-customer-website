import crypto from "crypto";

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  detectedType?: string;
  sanitizedOriginalName?: string;
  safeStorageName?: string;
}

// Magic number signatures for allowed medical/assessment document types
const MAGIC_SIGNATURES: {
  ext: string[];
  mime: string;
  minBytes: number;
  verify: (buf: Buffer) => boolean;
}[] = [
  {
    ext: [".pdf"],
    mime: "application/pdf",
    minBytes: 64,
    // PDF starts with '%PDF-' (0x25 0x50 0x44 0x46 0x2D)
    verify: (buf: Buffer) =>
      buf.length >= 5 &&
      buf[0] === 0x25 &&
      buf[1] === 0x50 &&
      buf[2] === 0x44 &&
      buf[3] === 0x46 &&
      buf[4] === 0x2d,
  },
  {
    ext: [".docx"],
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    minBytes: 128,
    // DOCX files are ZIP packages starting with PK\x03\x04 (0x50 0x4B 0x03 0x04)
    verify: (buf: Buffer) =>
      buf.length >= 4 &&
      buf[0] === 0x50 &&
      buf[1] === 0x4b &&
      buf[2] === 0x03 &&
      buf[3] === 0x04,
  },
  {
    ext: [".jpg", ".jpeg"],
    mime: "image/jpeg",
    minBytes: 32,
    // JPEG starts with 0xFF 0xD8 0xFF
    verify: (buf: Buffer) =>
      buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  },
  {
    ext: [".png"],
    mime: "image/png",
    minBytes: 32,
    // PNG starts with 0x89 PNG \r \n \x1a \n (8 bytes)
    verify: (buf: Buffer) =>
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a,
  },
  {
    ext: [".doc"],
    mime: "application/msword",
    minBytes: 512,
    // Legacy Word DOC OLE compound file header: 0xD0 0xCF 0x11 0xE0 0xA1 0xB1 0x1A 0xE1
    verify: (buf: Buffer) =>
      buf.length >= 8 &&
      buf[0] === 0xd0 &&
      buf[1] === 0xcf &&
      buf[2] === 0x11 &&
      buf[3] === 0xe0 &&
      buf[4] === 0xa1 &&
      buf[5] === 0xb1 &&
      buf[6] === 0x1a &&
      buf[7] === 0xe1,
  },
];

// Dangerous extensions strictly rejected regardless of headers
const FORBIDDEN_EXTENSIONS = new Set([
  ".exe",
  ".bat",
  ".cmd",
  ".sh",
  ".php",
  ".phtml",
  ".js",
  ".mjs",
  ".ts",
  ".html",
  ".htm",
  ".svg",
  ".vbs",
  ".py",
  ".dll",
  ".scr",
  ".jar",
  ".apk",
  ".iso",
  ".ps1",
  ".cgi",
]);

// Dangerous executable signatures or embedded script markers to inspect inside uploads
const EMBEDDED_THREAT_PATTERNS = [
  Buffer.from("<?php", "ascii"),
  Buffer.from("<script", "ascii"),
  Buffer.from("<SCRIPT", "ascii"),
  Buffer.from("eval(", "ascii"),
  Buffer.from("base64_decode", "ascii"),
  Buffer.from("/bin/sh", "ascii"),
  Buffer.from("cmd.exe", "ascii"),
];

// Active-content PDF object markers that can trigger scripts, launches, or embedded payloads
const PDF_ACTIVE_THREAT_REGEX =
  /\/(?:JavaScript|JS(?=[\s(/<\[])|Launch(?=[\s(/<\[])|SubmitForm(?=[\s(/<\[])|RichMedia(?=[\s(/<\[])|EmbeddedFile(?=[\s(/<\[]))/i;

// Serverless request payload constraints (Netlify Functions have a 6MB execution payload limit)
export const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4MB per file
export const MAX_BATCH_SIZE = 4.5 * 1024 * 1024; // 4.5MB total batch limit

/**
 * Validates uploaded file content, size, detects embedded malicious payloads,
 * and generates a cryptographically safe storage name.
 */
export function validateUploadedFile(
  fileName: string,
  buffer: Buffer
): FileValidationResult {
  if (!buffer || buffer.length === 0) {
    return { valid: false, error: "Empty file uploaded." };
  }

  // 1. Path traversal & Null byte injection check
  if (fileName.includes("\0") || fileName.includes("..") || fileName.includes("/") || fileName.includes("\\")) {
    return { valid: false, error: "Filename contains illegal characters or path traversal sequences." };
  }

  // 2. File size limits
  if (buffer.length > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File exceeds maximum allowed size of 4MB (${(
        buffer.length /
        (1024 * 1024)
      ).toFixed(1)}MB).`,
    };
  }

  // 3. Extension extraction and normalization
  const dotIndex = fileName.lastIndexOf(".");
  if (dotIndex === -1) {
    return {
      valid: false,
      error: "File must have a valid extension (.pdf, .docx, .doc, .jpg, .png).",
    };
  }

  const ext = fileName.slice(dotIndex).toLowerCase();

  // 4. Reject dangerous extensions immediately
  if (FORBIDDEN_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: `File type '${ext}' is not permitted for security reasons.`,
    };
  }

  // 5. Match magic signature
  const matchedSignature = MAGIC_SIGNATURES.find((sig) => sig.ext.includes(ext));
  if (!matchedSignature) {
    return {
      valid: false,
      error: `File type '${ext}' is not supported. Allowed formats: PDF, DOCX, DOC, JPG, PNG.`,
    };
  }

  // 6. Minimum size requirement for document types
  if (buffer.length < matchedSignature.minBytes) {
    return {
      valid: false,
      error: `File is truncated or corrupted (minimum required size for '${ext}' is ${matchedSignature.minBytes} bytes).`,
    };
  }

  // 7. Binary magic numbers (actual content inspection)
  const isContentValid = matchedSignature.verify(buffer);
  if (!isContentValid) {
    return {
      valid: false,
      error: `File content failed binary signature verification for '${ext}'. Ensure the file is not corrupted or renamed.`,
    };
  }

  // 8. Full-buffer inspection for embedded scripts and PDF active-content threats
  for (const pattern of EMBEDDED_THREAT_PATTERNS) {
    if (buffer.includes(pattern)) {
      return {
        valid: false,
        error: "File rejected: Embedded script or dangerous executable pattern detected.",
      };
    }
  }

  if (ext === ".pdf" && PDF_ACTIVE_THREAT_REGEX.test(buffer.toString("latin1"))) {
    return {
      valid: false,
      error: "File rejected: Active PDF JavaScript or executable action detected.",
    };
  }

  // 9. Sanitize original filename (for display metadata only)
  const sanitizedOriginalName = fileName
    .replace(/[\\/:\*\?"<>\|]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);

  // 10. Generate cryptographically random, safe internal storage name
  const randomSuffix = crypto.randomBytes(12).toString("hex");
  const safeStorageName = `${Date.now()}-${randomSuffix}${ext}`;

  return {
    valid: true,
    detectedType: matchedSignature.mime,
    sanitizedOriginalName,
    safeStorageName,
  };
}
