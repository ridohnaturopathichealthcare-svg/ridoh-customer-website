import fs from "fs";
import path from "path";
import crypto from "crypto";
import os from "os";
import { getStore } from "@netlify/blobs";
import { AutismIntakeData } from "./autism-intake-types";

// Determine local storage directory fallback
function getLocalFallbackDir(): string {
  const custom = process.env.INTAKE_STORAGE_DIR;
  if (custom) return custom;

  const projectDir = path.join(process.cwd(), "storage", "intakes");
  try {
    if (!fs.existsSync(projectDir)) {
      fs.mkdirSync(projectDir, { recursive: true });
    }
    return projectDir;
  } catch {
    // If cwd is read-only (e.g. serverless sandbox), use os.tmpdir
    const tmpDir = path.join(os.tmpdir(), "ridoh-intakes");
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
    return tmpDir;
  }
}

const LOCAL_STORAGE_ROOT = getLocalFallbackDir();

/**
 * Checks if Netlify Blobs is available in the current runtime environment.
 */
function isNetlifyBlobsActive(): boolean {
  return (
    Boolean(process.env.NETLIFY) ||
    Boolean(process.env.NETLIFY_BLOBS_CONTEXT) ||
    (Boolean(process.env.NETLIFY_SITE_ID) && Boolean(process.env.NETLIFY_AUTH_TOKEN))
  );
}

/**
 * Gets the persistent Netlify Blobs store.
 */
function getBlobsStore() {
  if (process.env.NETLIFY_SITE_ID && process.env.NETLIFY_AUTH_TOKEN) {
    return getStore({
      name: "ridoh-autism-intakes",
      siteID: process.env.NETLIFY_SITE_ID,
      token: process.env.NETLIFY_AUTH_TOKEN,
      consistency: "strong",
    });
  }
  return getStore({
    name: "ridoh-autism-intakes",
    consistency: "strong",
  });
}

/**
 * Timing-safe string comparison to protect against side-channel timing attacks.
 */
export function secureTimingSafeCompare(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function generateIntakeReference(): string {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `RID-AUT-${dateStr}-${randomPart}`;
}

export function generateDownloadToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

/**
 * Generates an HMAC-signed, time-limited staff download ticket (valid for 15 minutes).
 * This eliminates the risk of exposing static staff secrets in browser download URL query strings.
 */
export function generateStaffDownloadTicket(intakeId: string): string {
  const secret = process.env.STAFF_INTAKE_TOKEN || "RIDOH-STAFF-SECURE-2026";
  const timestamp = Date.now();
  const payload = `${intakeId}:${timestamp}`;
  const signature = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `tkt_${timestamp}_${signature}`;
}

/**
 * Verifies a short-lived staff download ticket.
 */
export function verifyStaffDownloadTicket(intakeId: string, ticket?: string | null): boolean {
  if (!ticket || !ticket.startsWith("tkt_")) return false;
  const parts = ticket.split("_");
  if (parts.length !== 3) return false;

  const timestamp = parseInt(parts[1], 10);
  const signature = parts[2];
  if (isNaN(timestamp)) return false;

  const now = Date.now();
  // 15-minute window with 1-minute clock drift tolerance
  if (now - timestamp > 15 * 60 * 1000 || timestamp > now + 60 * 1000) {
    return false; // Expired or future timestamp
  }

  const secret = process.env.STAFF_INTAKE_TOKEN || "RIDOH-STAFF-SECURE-2026";
  const payload = `${intakeId}:${timestamp}`;
  const expectedSignature = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return secureTimingSafeCompare(signature, expectedSignature);
}

/**
 * Sanitizes an intake reference to protect against directory traversal.
 */
export function sanitizeIntakeId(intakeId: string): string {
  return intakeId.replace(/[^A-Za-z0-9_-]/g, "");
}

// ==========================================
// PERSISTENT STORAGE OPERATIONS
// ==========================================

export async function saveIntakeRecord(
  intakeId: string,
  data: AutismIntakeData,
  token: string
): Promise<void> {
  const cleanId = sanitizeIntakeId(intakeId);
  const metadata = {
    intakeId: cleanId,
    token,
    createdAt: new Date().toISOString(),
    data,
  };

  if (isNetlifyBlobsActive()) {
    try {
      const store = getBlobsStore();
      await store.setJSON(`intakes/${cleanId}/data.json`, metadata);
      return;
    } catch (err) {
      console.error("[Storage] Netlify Blobs write failed, falling back to local disk:", err);
    }
  }

  // Local filesystem fallback
  const intakeDir = path.join(LOCAL_STORAGE_ROOT, cleanId);
  if (!fs.existsSync(intakeDir)) {
    fs.mkdirSync(intakeDir, { recursive: true });
  }
  const metaPath = path.join(intakeDir, "data.json");
  fs.writeFileSync(metaPath, JSON.stringify(metadata, null, 2), "utf8");
}

export async function getIntakeRecord(
  intakeId: string
): Promise<{ data: AutismIntakeData; token: string; createdAt: string } | null> {
  const cleanId = sanitizeIntakeId(intakeId);

  if (isNetlifyBlobsActive()) {
    try {
      const store = getBlobsStore();
      const data = await store.get(`intakes/${cleanId}/data.json`, { type: "json" });
      if (data) return data as any;
    } catch (err) {
      console.error("[Storage] Netlify Blobs read failed, falling back to local disk:", err);
    }
  }

  // Local filesystem fallback
  const metaPath = path.join(LOCAL_STORAGE_ROOT, cleanId, "data.json");
  if (!fs.existsSync(metaPath)) return null;

  try {
    const raw = fs.readFileSync(metaPath, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("[Storage] Failed to read local intake record:", err);
    return null;
  }
}

/**
 * Saves a binary file (DOCX, PDF, or uploaded attachment) into persistent storage.
 */
export async function saveIntakeFile(
  intakeId: string,
  fileName: string,
  buffer: Buffer,
  mimeType: string = "application/octet-stream"
): Promise<void> {
  const cleanId = sanitizeIntakeId(intakeId);
  const safeName = path.basename(fileName);

  if (isNetlifyBlobsActive()) {
    try {
      const store = getBlobsStore();
      const arrayBuffer = buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength
      ) as ArrayBuffer;
      await store.set(`intakes/${cleanId}/${safeName}`, arrayBuffer, {
        metadata: { mimeType, size: String(buffer.length) },
      });
      return;
    } catch (err) {
      console.error("[Storage] Netlify Blobs file write failed, falling back to local disk:", err);
    }
  }

  // Local filesystem fallback
  const intakeDir = path.join(LOCAL_STORAGE_ROOT, cleanId);
  if (!fs.existsSync(intakeDir)) {
    fs.mkdirSync(intakeDir, { recursive: true });
  }
  const filePath = path.join(intakeDir, safeName);
  fs.writeFileSync(filePath, buffer);
}

/**
 * Retrieves a binary file from persistent storage.
 */
export async function getIntakeFile(
  intakeId: string,
  fileName: string
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const cleanId = sanitizeIntakeId(intakeId);
  const safeName = path.basename(fileName);

  if (isNetlifyBlobsActive()) {
    try {
      const store = getBlobsStore();
      const res = await store.getWithMetadata(`intakes/${cleanId}/${safeName}`, {
        type: "arrayBuffer",
      });
      if (res && res.data) {
        const mimeType = (res.metadata?.mimeType as string) || "application/octet-stream";
        return {
          buffer: Buffer.from(res.data),
          mimeType,
        };
      }
    } catch (err) {
      console.error("[Storage] Netlify Blobs file read failed, falling back to local disk:", err);
    }
  }

  // Local filesystem fallback
  const filePath = path.join(LOCAL_STORAGE_ROOT, cleanId, safeName);
  if (!fs.existsSync(filePath)) return null;

  try {
    const buffer = fs.readFileSync(filePath);
    let mimeType = "application/octet-stream";
    if (safeName.endsWith(".pdf")) mimeType = "application/pdf";
    else if (safeName.endsWith(".docx")) {
      mimeType =
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    } else if (safeName.endsWith(".jpg") || safeName.endsWith(".jpeg")) {
      mimeType = "image/jpeg";
    } else if (safeName.endsWith(".png")) {
      mimeType = "image/png";
    }
    return { buffer, mimeType };
  } catch (err) {
    console.error("[Storage] Failed to read local file:", err);
    return null;
  }
}

/**
 * Lists intake records for authorized clinical staff.
 */
export async function listIntakesForStaff(): Promise<
  Array<{
    intakeId: string;
    createdAt: string;
    childName: string;
    parentName: string;
    whatsapp: string;
    preferredConsultation: string;
  }>
> {
  if (isNetlifyBlobsActive()) {
    try {
      const store = getBlobsStore();
      const blobList = await store.list({ prefix: "intakes/" });
      const recordKeys = blobList.blobs
        .map((b) => b.key)
        .filter((k) => k.endsWith("/data.json"));

      const results: Array<any> = [];
      for (const key of recordKeys) {
        const record = (await store.get(key, { type: "json" })) as any;
        if (record && record.data) {
          results.push({
            intakeId: record.intakeId,
            createdAt: record.createdAt,
            childName: record.data.childFullName || "N/A",
            parentName: record.data.parentFullName || "N/A",
            whatsapp: record.data.whatsappNumber || "N/A",
            preferredConsultation: record.data.preferredConsultation || "N/A",
          });
        }
      }
      return results.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } catch (err) {
      console.error("[Storage] Netlify Blobs list failed, falling back to local disk:", err);
    }
  }

  // Local filesystem fallback
  if (!fs.existsSync(LOCAL_STORAGE_ROOT)) return [];

  const dirs = fs.readdirSync(LOCAL_STORAGE_ROOT);
  const results: Array<any> = [];

  for (const dir of dirs) {
    const record = await getIntakeRecord(dir);
    if (record && record.data) {
      results.push({
        intakeId: record.data.intakeId || dir,
        createdAt: record.createdAt,
        childName: record.data.childFullName || "N/A",
        parentName: record.data.parentFullName || "N/A",
        whatsapp: record.data.whatsappNumber || "N/A",
        preferredConsultation: record.data.preferredConsultation || "N/A",
      });
    }
  }

  return results.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

/**
 * Verifies access permission for an intake ID:
 * 1. Matching parent download token (via header or token argument)
 * 2. Authorized staff secret (via timing-safe comparison)
 * 3. Valid short-lived staff download ticket (via HMAC signature)
 */
export async function verifyIntakeAccess(
  intakeId: string,
  providedToken?: string | null,
  staffTicket?: string | null
): Promise<{ authorized: boolean; role?: "STAFF" | "PARENT" }> {
  const cleanId = sanitizeIntakeId(intakeId);
  const staffSecret = process.env.STAFF_INTAKE_TOKEN || "RIDOH-STAFF-SECURE-2026";

  // Check 1: Staff Master Secret
  if (providedToken && secureTimingSafeCompare(providedToken, staffSecret)) {
    return { authorized: true, role: "STAFF" };
  }

  // Check 2: Staff Short-Lived HMAC Ticket
  if (staffTicket && verifyStaffDownloadTicket(cleanId, staffTicket)) {
    return { authorized: true, role: "STAFF" };
  }

  // Check 3: Parent Download Token
  if (providedToken) {
    const record = await getIntakeRecord(cleanId);
    if (record && secureTimingSafeCompare(providedToken, record.token)) {
      return { authorized: true, role: "PARENT" };
    }
  }

  return { authorized: false };
}

// ==========================================
// AUDIT LOGGING FOR PRIVACY & DATA PROTECTION
// ==========================================

export async function logAuditAccess(event: {
  intakeId?: string;
  action: string;
  actor: "STAFF" | "PARENT" | "UNAUTHENTICATED";
  status: "SUCCESS" | "DENIED";
  clientIp?: string;
}): Promise<void> {
  const timestamp = new Date().toISOString();
  // Mask IP for NDPA privacy (e.g. 192.168.1.xxx or hash)
  const maskedIp = event.clientIp
    ? crypto.createHash("sha256").update(event.clientIp).digest("hex").slice(0, 8)
    : "unknown";

  const entry = {
    timestamp,
    intakeId: event.intakeId ? sanitizeIntakeId(event.intakeId) : undefined,
    action: event.action,
    actor: event.actor,
    status: event.status,
    clientHash: maskedIp,
  };

  const logId = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;

  if (isNetlifyBlobsActive()) {
    try {
      const store = getBlobsStore();
      await store.setJSON(`audit/${logId}.json`, entry);
      return;
    } catch {
      // Non-blocking fallback
    }
  }

  try {
    const auditDir = path.join(LOCAL_STORAGE_ROOT, "..", "audit-logs");
    if (!fs.existsSync(auditDir)) {
      fs.mkdirSync(auditDir, { recursive: true });
    }
    fs.writeFileSync(path.join(auditDir, `${logId}.json`), JSON.stringify(entry), "utf8");
  } catch {
    // Non-blocking audit logging
  }
}
