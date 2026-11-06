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
  verify: (buf: Buffer) => boolean;
}[] = [
  {
    ext: [".pdf"],
    mime: "application/pdf",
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
    // JPEG starts with 0xFF 0xD8 0xFF
    verify: (buf: Buffer) =>
      buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  },
  {
    ext: [".png"],
    mime: "image/png",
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

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB per file
export const MAX_BATCH_SIZE = 30 * 1024 * 1024; // 30MB total

/**
 * Validates uploaded file content, size, and generates a cryptographically safe storage name.
 */
export function validateUploadedFile(
  fileName: string,
  buffer: Buffer
): FileValidationResult {
  if (!buffer || buffer.length === 0) {
    return { valid: false, error: "Empty file uploaded." };
  }

  if (buffer.length > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File exceeds maximum allowed size of 10MB (${(
        buffer.length /
        (1024 * 1024)
      ).toFixed(1)}MB).`,
    };
  }

  // Extract and normalize extension
  const dotIndex = fileName.lastIndexOf(".");
  if (dotIndex === -1) {
    return {
      valid: false,
      error: "File must have a valid extension (.pdf, .docx, .doc, .jpg, .png).",
    };
  }

  const ext = fileName.slice(dotIndex).toLowerCase();

  // Reject dangerous extensions immediately
  if (FORBIDDEN_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: `File type '${ext}' is not permitted for security reasons.`,
    };
  }

  // Find matching magic signature
  const matchedSignature = MAGIC_SIGNATURES.find((sig) => sig.ext.includes(ext));
  if (!matchedSignature) {
    return {
      valid: false,
      error: `File type '${ext}' is not supported. Allowed formats: PDF, DOCX, DOC, JPG, PNG.`,
    };
  }

  // Verify binary magic numbers (actual content inspection)
  const isContentValid = matchedSignature.verify(buffer);
  if (!isContentValid) {
    return {
      valid: false,
      error: `File content failed binary signature verification for '${ext}'. Ensure the file is not corrupted or renamed.`,
    };
  }

  // Sanitize original filename (for display only, strip path separators and control chars)
  const sanitizedOriginalName = fileName
    .replace(/[\\/:\*\?"<>\|]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);

  // Generate cryptographically random, safe internal storage name
  const randomSuffix = crypto.randomBytes(12).toString("hex");
  const safeStorageName = `${Date.now()}-${randomSuffix}${ext}`;

  return {
    valid: true,
    detectedType: matchedSignature.mime,
    sanitizedOriginalName,
    safeStorageName,
  };
}
