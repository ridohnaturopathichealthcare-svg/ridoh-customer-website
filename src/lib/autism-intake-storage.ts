import fs from "fs";
import path from "path";
import crypto from "crypto";
import os from "os";
import { getStore } from "@netlify/blobs";
import { AutismIntakeData } from "./autism-intake-types";
import {
  isSupabaseConfigured,
  isLocalIsolationActive,
  saveRecordToSupabase,
  getRecordFromSupabase,
  listRecordsFromSupabase,
  saveAttachmentToSupabase,
  getAttachmentFromSupabase,
  deleteRecordFromSupabase,
  saveAuditLogToSupabase,
} from "./supabase-storage";

// ==========================================
// ENVIRONMENT & CREDENTIAL MANAGEMENT
// ==========================================

/**
 * Retrieves the staff intake secret from environment variables.
 * CRITICAL: Never falls back to a default or hardcoded secret.
 * Must be at least 16 characters for production security.
 */
export function getStaffSecret(): string | null {
  const secret = process.env.STAFF_INTAKE_TOKEN?.trim();
  if (!secret || secret.length < 16) {
    return null;
  }
  return secret;
}

/**
 * Checks if Netlify Blobs is available in the current runtime environment.
 * Evaluates configured site credentials, Netlify runtime environment context,
 * or verifies dynamic store initialization.
 */
export function isNetlifyBlobsActive(): boolean {
  if (isLocalIsolationActive()) {
    return false;
  }

  // 1. Explicit credentials configured (via Netlify UI or env vars)
  const siteID = process.env.NETLIFY_SITE_ID || process.env.SITE_ID;
  const token = process.env.NETLIFY_AUTH_TOKEN || process.env.NETLIFY_API_TOKEN;
  if (siteID && token) {
    return true;
  }

  // 2. Netlify runtime environment indicators (Lambda, Blobs context, or Netlify build)
  const isNetlifyEnv =
    process.env.NETLIFY === "true" ||
    Boolean(process.env.NETLIFY) ||
    Boolean(process.env.NETLIFY_BLOBS_CONTEXT) ||
    Boolean((globalThis as any).netlifyBlobsContext) ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME) ||
    Boolean(process.env.LAMBDA_TASK_ROOT);

  if (isNetlifyEnv) {
    try {
      const store = getBlobsStore();
      return Boolean(store);
    } catch {
      return false;
    }
  }

  // 3. Fallback: attempt to probe store directly
  try {
    const store = getBlobsStore();
    return Boolean(store);
  } catch {
    return false;
  }
}

/**
 * Determines whether the current execution is running in production.
 */
function isProduction(): boolean {
  return process.env.NODE_ENV === "production" || process.env.NETLIFY === "true";
}

// Local storage directory fallback (ONLY permitted in development or automated tests)
function getLocalStorageRoot(): string {
  const custom = process.env.INTAKE_STORAGE_DIR?.trim();
  if (custom) return custom;

  // When running in isolated local CRM test mode, keep intakes strictly inside the isolated test folder
  // so legacy local dev files in website/storage/intakes are never mixed in.
  const isolatedCrmDir = process.env.RIDOH_CRM_LOCAL_STORE_DIR?.trim();
  if (isLocalIsolationActive() && isolatedCrmDir) {
    const isolatedIntakes = path.join(isolatedCrmDir, "intakes");
    if (!fs.existsSync(isolatedIntakes)) {
      fs.mkdirSync(isolatedIntakes, { recursive: true });
    }
    return isolatedIntakes;
  }

  const projectDir = path.join(process.cwd(), "storage", "intakes");
  try {
    if (!fs.existsSync(projectDir)) {
      fs.mkdirSync(projectDir, { recursive: true });
    }
    return projectDir;
  } catch {
    const tmpDir = path.join(os.tmpdir(), "ridoh-intakes");
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
    return tmpDir;
  }
}

/**
 * Gets the persistent Netlify Blobs store.
 * Supports both automatic Netlify runtime environment injection
 * and explicit site/token credentials.
 */
function getBlobsStore() {
  const siteID = process.env.NETLIFY_SITE_ID || process.env.SITE_ID;
  const token = process.env.NETLIFY_AUTH_TOKEN || process.env.NETLIFY_API_TOKEN;

  if (siteID && token) {
    return getStore({
      name: "ridoh-autism-intakes",
      siteID,
      token,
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
export function generateStaffDownloadTicket(intakeId: string): string | null {
  const secret = getStaffSecret();
  if (!secret) return null;

  const timestamp = Date.now();
  const payload = `${intakeId}:${timestamp}`;
  const signature = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `tkt_${timestamp}_${signature}`;
}

/**
 * Verifies a short-lived staff download ticket.
 */
export function verifyStaffDownloadTicket(intakeId: string, ticket?: string | null): boolean {
  const secret = getStaffSecret();
  if (!secret || !ticket || !ticket.startsWith("tkt_")) return false;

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

  const payload = `${intakeId}:${timestamp}`;
  const expectedSignature = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return secureTimingSafeCompare(signature, expectedSignature);
}

/**
 * Creates an HMAC-signed session string for authenticated staff sessions.
 * Valid for 8 hours. Prevents exposing the raw staff token to the client.
 */
export function createStaffSession(secret: string): string {
  const now = Date.now();
  const expires = now + 8 * 60 * 60 * 1000; // 8 hours validity
  const payload = `staff_session:${now}:${expires}`;
  const signature = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `${now}:${expires}:${signature}`;
}

/**
 * Verifies an HMAC-signed staff session string.
 */
export function verifyStaffSession(sessionString: string | null | undefined, secret: string): boolean {
  if (!sessionString || typeof sessionString !== "string") return false;
  const parts = sessionString.split(":");
  if (parts.length !== 3) return false;

  const created = parseInt(parts[0], 10);
  const expires = parseInt(parts[1], 10);
  const signature = parts[2];

  if (isNaN(created) || isNaN(expires)) return false;

  const now = Date.now();
  if (now > expires || created > now + 60 * 1000) {
    return false; // Expired or future timestamp
  }

  const payload = `staff_session:${created}:${expires}`;
  const expectedSignature = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return secureTimingSafeCompare(signature, expectedSignature);
}

/**
 * Sanitizes an intake reference to protect against directory traversal.
 */
export function sanitizeIntakeId(intakeId: string): string {
  return intakeId.replace(/[^A-Za-z0-9_-]/g, "");
}

// Default parent download token expiry: 7 days
export const DEFAULT_PARENT_TOKEN_EXPIRY_DAYS = 7;

export type AssessmentWorkflowStatus =
  | "ASSESSMENT_REPORT_SUBMITTED"
  | "UNDER_CLINICAL_REVIEW"
  | "CARE_BOOKED"
  | "MEDICATION_PROTOCOL_SENT"
  | "FOLLOW_UP_IN_PROGRESS"
  | "COMPLETED"
  | "ARCHIVED";

export const VALID_ASSESSMENT_WORKFLOW_STATUSES: AssessmentWorkflowStatus[] = [
  "ASSESSMENT_REPORT_SUBMITTED",
  "UNDER_CLINICAL_REVIEW",
  "CARE_BOOKED",
  "MEDICATION_PROTOCOL_SENT",
  "FOLLOW_UP_IN_PROGRESS",
  "COMPLETED",
  "ARCHIVED",
];

export interface AssessmentWorkflowHistoryEntry {
  status: AssessmentWorkflowStatus;
  note?: string;
  updatedBy: string;
  updatedAt: string;
}

export interface StoredIntakeRecord {
  intakeId: string;
  token: string;
  createdAt: string;
  expiresAt: string;
  revoked?: boolean;
  revokedAt?: string;
  revocationReason?: string;
  workflowStatus?: AssessmentWorkflowStatus;
  workflowStatusNote?: string;
  workflowStatusUpdatedAt?: string;
  workflowStatusUpdatedBy?: string;
  workflowStatusHistory?: AssessmentWorkflowHistoryEntry[];
  lastEditedAt?: string;
  lastEditedBy?: string;
  data: AutismIntakeData;
}

// ==========================================
// PERSISTENT STORAGE OPERATIONS
// ==========================================

export async function saveIntakeRecord(
  intakeId: string,
  data: AutismIntakeData,
  token: string,
  expiryDays: number = DEFAULT_PARENT_TOKEN_EXPIRY_DAYS
): Promise<"supabase" | "blobs" | "local"> {
  const cleanId = sanitizeIntakeId(intakeId);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + expiryDays * 24 * 60 * 60 * 1000).toISOString();

  const metadata: StoredIntakeRecord = {
    intakeId: cleanId,
    token,
    createdAt: now.toISOString(),
    expiresAt,
    revoked: false,
    data,
  };

  // 1. Authoritative Primary Target: Supabase Database (public.clinical_intakes)
  // When Supabase is configured, it is the single authoritative store for new clinical records.
  // No silent write fallback or redundant Netlify Blobs dual-write occurs.
  if (isSupabaseConfigured()) {
    try {
      await saveRecordToSupabase(metadata);
      return "supabase";
    } catch (err: any) {
      console.error("[Storage] Authoritative Supabase write failed:", err?.message || err);
      throw new Error(`Authoritative Supabase storage write failed: ${err?.message || "Supabase error"}`);
    }
  }

  // 2. Secondary Target (Only when Supabase is not configured): Netlify Blobs
  if (isNetlifyBlobsActive()) {
    try {
      const store = getBlobsStore();
      await store.setJSON(`intakes/${cleanId}/data.json`, metadata);
      return "blobs";
    } catch (err: any) {
      console.error("[Storage] Netlify Blobs write failed:", err?.message || err);
      throw new Error(`Persistent storage write failed: ${err?.message || "Netlify Blobs error"}`);
    }
  }

  // Production check: Never silently write to ephemeral local filesystem in production!
  if (isProduction()) {
    throw new Error(
      "Persistent storage (Supabase or Netlify Blobs) is not available in production environment. Aborting to prevent data loss."
    );
  }

  // Local filesystem (Development/Test only)
  const intakeDir = path.join(getLocalStorageRoot(), cleanId);
  if (!fs.existsSync(intakeDir)) {
    fs.mkdirSync(intakeDir, { recursive: true });
  }
  const metaPath = path.join(intakeDir, "data.json");
  fs.writeFileSync(metaPath, JSON.stringify(metadata, null, 2), "utf8");
  return "local";
}

export async function getIntakeRecord(
  intakeId: string
): Promise<StoredIntakeRecord | null> {
  const cleanId = sanitizeIntakeId(intakeId);

  // 1. Check Supabase Database first
  if (isSupabaseConfigured()) {
    try {
      const sbRecord = await getRecordFromSupabase(cleanId);
      if (sbRecord) return sbRecord;
    } catch (err: any) {
      console.error("[Storage] Supabase read error:", err?.message || err);
    }
  }

  // 2. Fallback to Netlify Blobs (preserves all existing records)
  if (isNetlifyBlobsActive()) {
    try {
      const store = getBlobsStore();
      const data = await store.get(`intakes/${cleanId}/data.json`, { type: "json" });
      if (data) return data as StoredIntakeRecord;
    } catch (err: any) {
      console.error("[Storage] Netlify Blobs read failed:", err?.message || err);
    }
  }

  // 3. Local filesystem (Development/Test only)
  const metaPath = path.join(getLocalStorageRoot(), cleanId, "data.json");
  if (!fs.existsSync(metaPath)) return null;

  try {
    const raw = fs.readFileSync(metaPath, "utf8");
    return JSON.parse(raw) as StoredIntakeRecord;
  } catch (err) {
    console.error("[Storage] Failed to read local intake record:", err);
    return null;
  }
}

/**
 * Saves a supporting attachment or binary file into persistent private storage.
 */
export async function saveIntakeFile(
  intakeId: string,
  fileName: string,
  buffer: Buffer,
  mimeType: string = "application/octet-stream"
): Promise<void> {
  const cleanId = sanitizeIntakeId(intakeId);
  const safeName = path.basename(fileName);
  // 1. Authoritative Primary Target: Supabase Private Storage Bucket
  // When Supabase is configured, new attachments are stored exclusively in Supabase Private Storage.
  if (isSupabaseConfigured()) {
    try {
      await saveAttachmentToSupabase(cleanId, safeName, buffer, mimeType);
      return;
    } catch (err: any) {
      console.error("[Storage] Authoritative Supabase Storage write failed:", err?.message || err);
      throw new Error(`Authoritative Supabase file storage failed: ${err?.message || "Supabase Storage error"}`);
    }
  }

  // 2. Secondary Target (Only when Supabase is not configured): Netlify Blobs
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
    } catch (err: any) {
      console.error("[Storage] Netlify Blobs file write failed:", err?.message || err);
      throw new Error(`Persistent file storage failed: ${err?.message || "Netlify Blobs error"}`);
    }
  }

  // Production check
  if (isProduction()) {
    throw new Error(
      "Persistent file storage (Supabase or Netlify Blobs) is not available in production environment. Aborting to prevent data loss."
    );
  }

  // Local filesystem (Development/Test only)
  const intakeDir = path.join(getLocalStorageRoot(), cleanId);
  if (!fs.existsSync(intakeDir)) {
    fs.mkdirSync(intakeDir, { recursive: true });
  }
  const filePath = path.join(intakeDir, safeName);
  fs.writeFileSync(filePath, buffer);
}

/**
 * Retrieves a binary file (supporting attachment or legacy document) from persistent storage.
 */
export async function getIntakeFile(
  intakeId: string,
  fileName: string
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const cleanId = sanitizeIntakeId(intakeId);
  const safeName = path.basename(fileName);

  // 1. Check Supabase Private Storage first
  if (isSupabaseConfigured()) {
    try {
      const sbFile = await getAttachmentFromSupabase(cleanId, safeName);
      if (sbFile) return sbFile;
    } catch (err: any) {
      console.error("[Storage] Supabase Storage read failed:", err?.message || err);
    }
  }

  // 2. Check Netlify Blobs (preserves existing attachments)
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
    } catch (err: any) {
      console.error("[Storage] Netlify Blobs file read failed:", err?.message || err);
    }
  }

  // 3. Local filesystem (Development/Test only)
  const filePath = path.join(getLocalStorageRoot(), cleanId, safeName);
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
 * Lists intake records for authorized clinical staff across Supabase, Netlify Blobs, and local dev store.
 * Deduplicates by intakeId so migrated and active records never duplicate.
 */
export async function listIntakesForStaff(): Promise<
  Array<{
    intakeId: string;
    createdAt: string;
    expiresAt: string;
    revoked: boolean;
    childName: string;
    childAge?: string;
    parentName: string;
    whatsapp: string;
    preferredConsultation: string;
    selectedProgram?: string;
    attachmentsCount?: number;
    storageSource?: string;
    workflowStatus?: AssessmentWorkflowStatus;
    workflowStatusNote?: string;
    workflowStatusUpdatedAt?: string;
    workflowStatusUpdatedBy?: string;
  }>
> {
  const mergedMap = new Map<string, any>();

  // 1. Load from Supabase Database if configured
  if (isSupabaseConfigured()) {
    try {
      const sbList = await listRecordsFromSupabase();
      for (const item of sbList) {
        mergedMap.set(item.intakeId, item);
      }
    } catch (err: any) {
      console.error("[Storage] Supabase list failed:", err?.message || err);
    }
  }

  // 2. Load from Netlify Blobs (ensures existing pre-migration records remain visible)
  if (isNetlifyBlobsActive()) {
    try {
      const store = getBlobsStore();
      const blobList = await store.list({ prefix: "intakes/" });
      const recordKeys = blobList.blobs
        .map((b) => b.key)
        .filter((k) => k.endsWith("/data.json"));

      for (const key of recordKeys) {
        const record = (await store.get(key, { type: "json" })) as StoredIntakeRecord;
        if (record && record.data && !mergedMap.has(record.intakeId)) {
          mergedMap.set(record.intakeId, {
            intakeId: record.intakeId,
            createdAt: record.createdAt,
            expiresAt: record.expiresAt,
            revoked: Boolean(record.revoked),
            childName: record.data.childFullName || "N/A",
            childAge: record.data.currentAge || "N/A",
            parentName: record.data.parentFullName || "N/A",
            whatsapp: record.data.whatsappNumber || "N/A",
            preferredConsultation: record.data.preferredConsultation || "N/A",
            selectedProgram: record.data.selectedProgram || "Premium Personalized Autism Care Program",
            attachmentsCount: record.data.attachmentsList?.length || 0,
            storageSource: "netlify-blobs",
            workflowStatus: record.workflowStatus || "ASSESSMENT_REPORT_SUBMITTED",
            workflowStatusNote: record.workflowStatusNote,
            workflowStatusUpdatedAt: record.workflowStatusUpdatedAt,
            workflowStatusUpdatedBy: record.workflowStatusUpdatedBy,
          });
        }
      }
    } catch (err: any) {
      console.error("[Storage] Netlify Blobs list failed:", err?.message || err);
    }
  }

  // 3. Local filesystem (Development/Test only)
  if (!isProduction() && fs.existsSync(getLocalStorageRoot())) {
    const dirs = fs.readdirSync(getLocalStorageRoot());
    for (const dir of dirs) {
      if (!mergedMap.has(dir)) {
        const record = await getIntakeRecord(dir);
        if (record && record.data) {
          const id = record.intakeId || dir;
          mergedMap.set(id, {
            intakeId: id,
            createdAt: record.createdAt,
            expiresAt: record.expiresAt,
            revoked: Boolean(record.revoked),
            childName: record.data.childFullName || "N/A",
            childAge: record.data.currentAge || "N/A",
            parentName: record.data.parentFullName || "N/A",
            whatsapp: record.data.whatsappNumber || "N/A",
            preferredConsultation: record.data.preferredConsultation || "N/A",
            selectedProgram: record.data.selectedProgram || "Premium Personalized Autism Care Program",
            attachmentsCount: record.data.attachmentsList?.length || 0,
            storageSource: "local",
            workflowStatus: record.workflowStatus || "ASSESSMENT_REPORT_SUBMITTED",
            workflowStatusNote: record.workflowStatusNote,
            workflowStatusUpdatedAt: record.workflowStatusUpdatedAt,
            workflowStatusUpdatedBy: record.workflowStatusUpdatedBy,
          });
        }
      }
    }
  }

  return Array.from(mergedMap.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

/**
 * Non-destructive migration helper: copies existing Netlify Blobs (or local) intake records
 * and supporting attachments into Supabase Database & Private Storage without deleting old records.
 */
export async function migrateExistingRecordsToSupabase(): Promise<{
  success: boolean;
  migratedRecords: number;
  migratedAttachments: number;
  errors: string[];
}> {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      migratedRecords: 0,
      migratedAttachments: 0,
      errors: ["Supabase is not configured (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required)."],
    };
  }

  let migratedRecords = 0;
  let migratedAttachments = 0;
  const errors: string[] = [];

  const allSummaries = await listIntakesForStaff();
  for (const item of allSummaries) {
    try {
      const record = await getIntakeRecord(item.intakeId);
      if (!record) continue;

      await saveRecordToSupabase(record);
      migratedRecords++;

      const attachments = record.data.attachmentsList || [];
      for (const att of attachments) {
        const fileData = await getIntakeFile(item.intakeId, att.savedName);
        if (fileData) {
          await saveAttachmentToSupabase(
            item.intakeId,
            att.savedName,
            fileData.buffer,
            att.mimeType || fileData.mimeType
          );
          migratedAttachments++;
        }
      }
    } catch (err: any) {
      errors.push(`${item.intakeId}: ${err?.message || "Migration error"}`);
    }
  }

  return {
    success: errors.length === 0,
    migratedRecords,
    migratedAttachments,
    errors,
  };
}

// ==========================================
// ACCESS CONTROL & TOKEN REVOCATION / ROTATION
// ==========================================

export interface AccessVerificationResult {
  authorized: boolean;
  role?: "STAFF" | "PARENT";
  reason?: "AUTHORIZED" | "TOKEN_EXPIRED" | "TOKEN_REVOKED" | "INVALID_CREDENTIALS" | "STAFF_AUTH_NOT_CONFIGURED";
}

/**
 * Verifies access permission for an intake ID:
 * 1. Matching parent download token (checking expiry and revocation)
 * 2. Authorized staff secret (strictly requires configured staff credentials)
 * 3. Valid short-lived staff download ticket (HMAC signature, 15-min window)
 * 4. Valid staff portal session cookie (HMAC session token)
 */
export async function verifyIntakeAccess(
  intakeId: string,
  providedToken?: string | null,
  staffTicket?: string | null,
  staffSession?: string | null
): Promise<AccessVerificationResult> {
  const cleanId = sanitizeIntakeId(intakeId);
  const staffSecret = getStaffSecret();

  // 1. Staff Master Secret verification
  if (providedToken && staffSecret && secureTimingSafeCompare(providedToken, staffSecret)) {
    return { authorized: true, role: "STAFF", reason: "AUTHORIZED" };
  }

  // 2. Staff Short-Lived HMAC Ticket verification
  if (staffTicket && verifyStaffDownloadTicket(cleanId, staffTicket)) {
    return { authorized: true, role: "STAFF", reason: "AUTHORIZED" };
  }

  // 3. Staff Session Cookie verification
  if (staffSession && staffSecret && verifyStaffSession(staffSession, staffSecret)) {
    return { authorized: true, role: "STAFF", reason: "AUTHORIZED" };
  }

  // 4. Parent Download Token verification
  if (providedToken) {
    const record = await getIntakeRecord(cleanId);
    if (record) {
      // Cross-customer safety: verify token matches this specific record
      if (secureTimingSafeCompare(providedToken, record.token)) {
        // Check revocation
        if (record.revoked) {
          return { authorized: false, reason: "TOKEN_REVOKED" };
        }
        // Check expiry
        if (record.expiresAt && new Date(record.expiresAt).getTime() < Date.now()) {
          return { authorized: false, reason: "TOKEN_EXPIRED" };
        }
        return { authorized: true, role: "PARENT", reason: "AUTHORIZED" };
      }
    }
  }

  // Check if staff token attempted but not configured
  if (providedToken && !staffSecret) {
    return { authorized: false, reason: "STAFF_AUTH_NOT_CONFIGURED" };
  }

  return { authorized: false, reason: "INVALID_CREDENTIALS" };
}

/**
 * Revokes a parent download token to immediately invalidate a compromised link.
 */
export async function revokeDownloadToken(
  intakeId: string,
  reason: string = "Revoked by staff or parent request"
): Promise<{ success: boolean; message: string }> {
  const cleanId = sanitizeIntakeId(intakeId);
  const record = await getIntakeRecord(cleanId);
  if (!record) {
    return { success: false, message: "Intake record not found." };
  }

  record.revoked = true;
  record.revokedAt = new Date().toISOString();
  record.revocationReason = reason;

  if (isSupabaseConfigured()) {
    await saveRecordToSupabase(record);
  } else if (isNetlifyBlobsActive()) {
    const store = getBlobsStore();
    await store.setJSON(`intakes/${cleanId}/data.json`, record);
  } else {
    const metaPath = path.join(getLocalStorageRoot(), cleanId, "data.json");
    if (fs.existsSync(path.dirname(metaPath))) {
      fs.writeFileSync(metaPath, JSON.stringify(record, null, 2), "utf8");
    }
  }

  return { success: true, message: `Download token for ${cleanId} has been successfully revoked.` };
}

/**
 * Rotates a download token: immediately invalidates the old token and generates a new one.
 */
export async function rotateDownloadToken(
  intakeId: string,
  newExpiryDays: number = DEFAULT_PARENT_TOKEN_EXPIRY_DAYS
): Promise<{ success: boolean; newToken?: string; expiresAt?: string; message: string }> {
  const cleanId = sanitizeIntakeId(intakeId);
  const record = await getIntakeRecord(cleanId);
  if (!record) {
    return { success: false, message: "Intake record not found." };
  }

  const newToken = generateDownloadToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + newExpiryDays * 24 * 60 * 60 * 1000).toISOString();

  record.token = newToken;
  record.createdAt = now.toISOString();
  record.expiresAt = expiresAt;
  record.revoked = false;
  record.revokedAt = undefined;
  record.revocationReason = undefined;

  if (isSupabaseConfigured()) {
    await saveRecordToSupabase(record);
  } else if (isNetlifyBlobsActive()) {
    const store = getBlobsStore();
    await store.setJSON(`intakes/${cleanId}/data.json`, record);
  } else {
    const metaPath = path.join(getLocalStorageRoot(), cleanId, "data.json");
    if (fs.existsSync(path.dirname(metaPath))) {
      fs.writeFileSync(metaPath, JSON.stringify(record, null, 2), "utf8");
    }
  }

  return {
    success: true,
    newToken,
    expiresAt,
    message: `Token for ${cleanId} rotated successfully. Valid until ${new Date(expiresAt).toLocaleDateString()}.`,
  };
}

/**
 * Updates the workflow status of an assessment record (e.g., Assessment Report Submitted,
 * Care Booked, Medication Protocol Sent) with an audit history entry.
 */
export async function updateIntakeWorkflowStatus(
  intakeId: string,
  status: AssessmentWorkflowStatus,
  note: string | undefined,
  actorName: string
): Promise<{ success: boolean; record?: StoredIntakeRecord; message: string }> {
  if (!VALID_ASSESSMENT_WORKFLOW_STATUSES.includes(status)) {
    return { success: false, message: `Invalid assessment status '${status}'.` };
  }

  const cleanId = sanitizeIntakeId(intakeId);
  const record = await getIntakeRecord(cleanId);
  if (!record) {
    return { success: false, message: "Intake record not found." };
  }

  const nowIso = new Date().toISOString();
  const cleanNote = typeof note === "string" ? note.trim().slice(0, 500) : undefined;

  record.workflowStatus = status;
  record.workflowStatusNote = cleanNote || undefined;
  record.workflowStatusUpdatedAt = nowIso;
  record.workflowStatusUpdatedBy = actorName || "Authorized Staff";
  record.workflowStatusHistory = [
    ...(record.workflowStatusHistory || []),
    {
      status,
      note: cleanNote || undefined,
      updatedBy: actorName || "Authorized Staff",
      updatedAt: nowIso,
    },
  ];

  if (isSupabaseConfigured()) {
    await saveRecordToSupabase(record);
  } else if (isNetlifyBlobsActive()) {
    const store = getBlobsStore();
    await store.setJSON(`intakes/${cleanId}/data.json`, record);
  } else {
    const metaPath = path.join(getLocalStorageRoot(), cleanId, "data.json");
    if (fs.existsSync(path.dirname(metaPath))) {
      fs.writeFileSync(metaPath, JSON.stringify(record, null, 2), "utf8");
    }
  }

  return {
    success: true,
    record,
    message: `Status updated for ${cleanId}.`,
  };
}

/**
 * Safely edits mutable fields on an existing clinical assessment record while
 * preserving intakeId, download token, timestamps, and attachment metadata.
 */
export async function updateIntakeRecordData(
  intakeId: string,
  patch: Partial<AutismIntakeData>,
  actorName: string
): Promise<{ success: boolean; record?: StoredIntakeRecord; message: string }> {
  const cleanId = sanitizeIntakeId(intakeId);
  const record = await getIntakeRecord(cleanId);
  if (!record) {
    return { success: false, message: "Intake record not found." };
  }

  // Strip immutable/system-managed keys from patch
  const safePatch: Record<string, unknown> = { ...patch };
  delete safePatch.attachmentsList;
  delete safePatch.termsAcknowledged;

  const nowIso = new Date().toISOString();
  record.data = {
    ...record.data,
    ...(safePatch as Partial<AutismIntakeData>),
  };
  record.lastEditedAt = nowIso;
  record.lastEditedBy = actorName || "Authorized Staff";

  if (isSupabaseConfigured()) {
    await saveRecordToSupabase(record);
  } else if (isNetlifyBlobsActive()) {
    const store = getBlobsStore();
    await store.setJSON(`intakes/${cleanId}/data.json`, record);
  } else {
    const metaPath = path.join(getLocalStorageRoot(), cleanId, "data.json");
    if (fs.existsSync(path.dirname(metaPath))) {
      fs.writeFileSync(metaPath, JSON.stringify(record, null, 2), "utf8");
    }
  }

  return {
    success: true,
    record,
    message: `Assessment file ${cleanId} updated successfully.`,
  };
}

/**
 * Permanently deletes an intake record and associated files (NDPA right-to-erasure compliance).
 */
export async function deleteIntakeRecord(
  intakeId: string
): Promise<{ success: boolean; message: string }> {
  const cleanId = sanitizeIntakeId(intakeId);
  let deleted = false;

  if (isSupabaseConfigured()) {
    const record = await getRecordFromSupabase(cleanId);
    const attNames = (record?.data?.attachmentsList || []).map((a) => a.savedName);
    const sbDel = await deleteRecordFromSupabase(cleanId, attNames);
    if (sbDel) deleted = true;
  }

  if (isNetlifyBlobsActive()) {
    try {
      const store = getBlobsStore();
      const files = await store.list({ prefix: `intakes/${cleanId}/` });
      for (const f of files.blobs) {
        await store.delete(f.key);
      }
      deleted = true;
    } catch (err: any) {
      if (!deleted) {
        return { success: false, message: `Deletion failed: ${err?.message || "Storage error"}` };
      }
    }
  }

  // Local filesystem
  const intakeDir = path.join(getLocalStorageRoot(), cleanId);
  if (fs.existsSync(intakeDir)) {
    fs.rmSync(intakeDir, { recursive: true, force: true });
    deleted = true;
  }

  if (deleted) {
    return { success: true, message: `Record ${cleanId} permanently deleted.` };
  }

  return { success: false, message: "Record not found." };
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
  // Mask IP for NDPA privacy (never store raw IP addresses alongside clinical access records)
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

  if (isSupabaseConfigured()) {
    await saveAuditLogToSupabase(logId, entry);
    return;
  }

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
    const auditDir = path.join(getLocalStorageRoot(), "..", "audit-logs");
    if (!fs.existsSync(auditDir)) {
      fs.mkdirSync(auditDir, { recursive: true });
    }
    fs.writeFileSync(path.join(auditDir, `${logId}.json`), JSON.stringify(entry), "utf8");
  } catch {
    // Non-blocking audit logging
  }
}

// ==========================================
// BRUTE-FORCE RATE LIMITING FOR STAFF AUTH
// ==========================================

interface RateLimitBucket {
  failures: number;
  firstFailureAt: number;
  lockedUntil: number;
}

const staffAuthRateLimits = new Map<string, RateLimitBucket>();
const MAX_STAFF_AUTH_FAILURES = 5;
const STAFF_AUTH_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const STAFF_AUTH_LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes lockout

function getClientKey(clientIp?: string): string {
  const raw = (clientIp || "default_client").split(",")[0].trim();
  return crypto.createHash("sha256").update(raw).digest("hex").slice(0, 16);
}

export function checkStaffAuthRateLimit(clientIp?: string): {
  allowed: boolean;
  retryAfterSeconds?: number;
} {
  const key = getClientKey(clientIp);
  const now = Date.now();
  const bucket = staffAuthRateLimits.get(key);
  if (!bucket) return { allowed: true };

  if (bucket.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((bucket.lockedUntil - now) / 1000),
    };
  }

  if (now - bucket.firstFailureAt > STAFF_AUTH_WINDOW_MS) {
    staffAuthRateLimits.delete(key);
    return { allowed: true };
  }

  return { allowed: true };
}

export function recordStaffAuthFailure(clientIp?: string): {
  locked: boolean;
  remainingAttempts: number;
} {
  const key = getClientKey(clientIp);
  const now = Date.now();
  let bucket = staffAuthRateLimits.get(key);

  if (!bucket || now - bucket.firstFailureAt > STAFF_AUTH_WINDOW_MS) {
    bucket = { failures: 1, firstFailureAt: now, lockedUntil: 0 };
  } else {
    bucket.failures += 1;
  }

  if (bucket.failures >= MAX_STAFF_AUTH_FAILURES) {
    bucket.lockedUntil = now + STAFF_AUTH_LOCKOUT_MS;
  }

  staffAuthRateLimits.set(key, bucket);
  return {
    locked: bucket.lockedUntil > now,
    remainingAttempts: Math.max(0, MAX_STAFF_AUTH_FAILURES - bucket.failures),
  };
}

export function resetStaffAuthRateLimit(clientIp?: string): void {
  const key = getClientKey(clientIp);
  staffAuthRateLimits.delete(key);
}
