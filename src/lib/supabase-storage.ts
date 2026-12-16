import { StoredIntakeRecord, sanitizeIntakeId } from "./autism-intake-storage";

const SUPABASE_TABLE = "clinical_intakes";
const SUPABASE_AUDIT_TABLE = "clinical_audit_logs";
const SUPABASE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "clinical-attachments";

export interface SupabaseConfig {
  url: string;
  serviceRoleKey: string;
  bucket: string;
}

/**
 * Returns true ONLY when running inside a verified deployed cloud runtime
 * (Netlify / Lambda / explicit RIDOH_DEPLOYMENT_ENV="production") with NODE_ENV="production".
 * Locally executed `next build` or `next start` (where NODE_ENV="production" without
 * deployment runtime indicators) returns false so local builds stay isolated by default.
 */
export function isDeployedProductionRuntime(): boolean {
  const isCloudRuntime =
    process.env.NETLIFY === "true" ||
    Boolean(process.env.DEPLOY_ID) ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME) ||
    process.env.RIDOH_DEPLOYMENT_ENV === "production";
  return isCloudRuntime && process.env.NODE_ENV === "production";
}

/**
 * Prevents local development, Test Mode, AND locally executed production builds from
 * unintentionally reading or modifying production Supabase patient records even when
 * `.env.local` contains live credentials.
 * - Deployed production runtimes (Netlify/cloud) are NEVER isolated (live Supabase active).
 * - Locally, live Supabase is blocked by default unless explicitly opted in via
 *   `RIDOH_ALLOW_LOCAL_LIVE_SUPABASE="true"` AND `RIDOH_CRM_TEST_MODE !== "true"`.
 */
export function isLocalIsolationActive(): boolean {
  if (isDeployedProductionRuntime()) {
    return false;
  }
  if (process.env.RIDOH_CRM_TEST_MODE === "true") {
    return true;
  }
  return process.env.RIDOH_ALLOW_LOCAL_LIVE_SUPABASE !== "true";
}

/**
 * Retrieves server-side Supabase configuration.
 * NEVER uses NEXT_PUBLIC_* for service role keys to prevent browser exposure.
 * Returns null when local/test isolation is active so production patient records cannot be touched.
 */
export function getSupabaseConfig(): SupabaseConfig | null {
  if (isLocalIsolationActive()) {
    return null;
  }

  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey || !url.startsWith("https://")) {
    return null;
  }

  return {
    url,
    serviceRoleKey,
    bucket: SUPABASE_BUCKET,
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export function getSupabaseDiagnosticStatus(): {
  configured: boolean;
  isolatedLocalMode: boolean;
  hasUrl: boolean;
  hasServiceRoleKey: boolean;
  bucket: string;
} {
  return {
    configured: isSupabaseConfigured(),
    isolatedLocalMode: isLocalIsolationActive(),
    hasUrl: Boolean(process.env.SUPABASE_URL?.trim()),
    hasServiceRoleKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()),
    bucket: SUPABASE_BUCKET,
  };
}

/**
 * Builds official Supabase request headers supporting both:
 * 1. New opaque secret keys (`sb_secret_...`): Sent ONLY in the `apikey` header.
 *    Per official Supabase docs, `sb_secret_` keys are not JWTs and must NOT be sent
 *    in `Authorization: Bearer` (the Supabase API gateway mints the upstream service_role
 *    JWT automatically when `apikey: sb_secret_...` is provided without `Authorization`).
 * 2. Legacy JWT service_role keys (`eyJ...`): Sent in both `apikey` and `Authorization: Bearer`.
 */
export function buildSupabaseAuthHeaders(
  serviceRoleKey: string,
  extraHeaders: Record<string, string> = {}
): Record<string, string> {
  const cleanKey = serviceRoleKey.trim();
  const isLegacyJwt = cleanKey.startsWith("eyJ") && cleanKey.split(".").length === 3;

  const headers: Record<string, string> = {
    apikey: cleanKey,
    ...extraHeaders,
  };

  if (isLegacyJwt) {
    headers.Authorization = `Bearer ${cleanKey}`;
  }

  return headers;
}

function getAuthHeaders(serviceRoleKey: string, extraHeaders: Record<string, string> = {}) {
  return buildSupabaseAuthHeaders(serviceRoleKey, extraHeaders);
}

/**
 * Upserts a structured clinical intake record into Supabase PostgreSQL (`public.clinical_intakes`).
 */
export async function saveRecordToSupabase(record: StoredIntakeRecord): Promise<void> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new Error("Supabase is not configured (missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY).");
  }

  const cleanId = sanitizeIntakeId(record.intakeId);
  const row = {
    intake_id: cleanId,
    programme: record.data.selectedProgram || "Premium Personalized Autism Care Program",
    parent_name: record.data.parentFullName || "N/A",
    child_name: record.data.childFullName || "N/A",
    child_age: record.data.currentAge || "N/A",
    whatsapp: record.data.whatsappNumber || "N/A",
    preferred_consultation: record.data.preferredConsultation || "N/A",
    token: record.token,
    created_at: record.createdAt,
    expires_at: record.expiresAt,
    revoked: Boolean(record.revoked),
    revoked_at: record.revokedAt || null,
    revocation_reason: record.revocationReason || null,
    attachments_count: record.data.attachmentsList?.length || 0,
    payload: record,
  };

  const response = await fetch(`${cfg.url}/rest/v1/${SUPABASE_TABLE}?on_conflict=intake_id`, {
    method: "POST",
    headers: getAuthHeaders(cfg.serviceRoleKey, {
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    }),
    body: JSON.stringify(row),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "Unknown Supabase REST error");
    throw new Error(`Supabase database write failed (${response.status}): ${errText}`);
  }
}

/**
 * Retrieves a single structured clinical intake record from Supabase by intake_id.
 */
export async function getRecordFromSupabase(intakeId: string): Promise<StoredIntakeRecord | null> {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  const cleanId = sanitizeIntakeId(intakeId);
  const url = `${cfg.url}/rest/v1/${SUPABASE_TABLE}?intake_id=eq.${encodeURIComponent(cleanId)}&select=payload&limit=1`;

  const response = await fetch(url, {
    method: "GET",
    headers: getAuthHeaders(cfg.serviceRoleKey, {
      Accept: "application/json",
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const rows = (await response.json()) as Array<{ payload: StoredIntakeRecord }>;
  if (!Array.isArray(rows) || rows.length === 0 || !rows[0]?.payload) {
    return null;
  }

  return rows[0].payload;
}

/**
 * Lists all clinical intake summaries from Supabase ordered by created_at DESC.
 */
export async function listRecordsFromSupabase(): Promise<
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
    workflowStatus?: string;
    workflowStatusNote?: string;
    workflowStatusUpdatedAt?: string;
    workflowStatusUpdatedBy?: string;
  }>
> {
  const cfg = getSupabaseConfig();
  if (!cfg) return [];

  const url = `${cfg.url}/rest/v1/${SUPABASE_TABLE}?select=intake_id,programme,parent_name,child_name,child_age,whatsapp,preferred_consultation,created_at,expires_at,revoked,attachments_count,payload&order=created_at.desc`;

  const response = await fetch(url, {
    method: "GET",
    headers: getAuthHeaders(cfg.serviceRoleKey, {
      Accept: "application/json",
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    return [];
  }

  const rows = (await response.json()) as Array<any>;
  if (!Array.isArray(rows)) return [];

  return rows.map((r) => ({
    intakeId: r.intake_id,
    createdAt: r.created_at,
    expiresAt: r.expires_at,
    revoked: Boolean(r.revoked),
    childName: r.child_name || "N/A",
    childAge: r.child_age || "N/A",
    parentName: r.parent_name || "N/A",
    whatsapp: r.whatsapp || "N/A",
    preferredConsultation: r.preferred_consultation || "N/A",
    selectedProgram: r.programme || "Premium Personalized Autism Care Program",
    attachmentsCount: typeof r.attachments_count === "number" ? r.attachments_count : 0,
    storageSource: "supabase",
    workflowStatus: r.payload?.workflowStatus || "ASSESSMENT_REPORT_SUBMITTED",
    workflowStatusNote: r.payload?.workflowStatusNote,
    workflowStatusUpdatedAt: r.payload?.workflowStatusUpdatedAt,
    workflowStatusUpdatedBy: r.payload?.workflowStatusUpdatedBy,
  }));
}

/**
 * Uploads a supporting document/attachment to the private Supabase Storage bucket.
 */
export async function saveAttachmentToSupabase(
  intakeId: string,
  fileName: string,
  buffer: Buffer,
  mimeType: string = "application/octet-stream"
): Promise<void> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new Error("Supabase Storage is not configured.");
  }

  const cleanId = sanitizeIntakeId(intakeId);
  const objectPath = `${cleanId}/${encodeURIComponent(fileName)}`;
  const url = `${cfg.url}/storage/v1/object/${cfg.bucket}/${objectPath}`;

  const response = await fetch(url, {
    method: "POST",
    headers: getAuthHeaders(cfg.serviceRoleKey, {
      "Content-Type": mimeType,
      "x-upsert": "true",
    }),
    body: new Uint8Array(buffer),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "Unknown Supabase Storage error");
    throw new Error(`Supabase private storage upload failed (${response.status}): ${errText}`);
  }
}

/**
 * Downloads a supporting attachment from the private Supabase Storage bucket.
 */
export async function getAttachmentFromSupabase(
  intakeId: string,
  fileName: string
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  const cleanId = sanitizeIntakeId(intakeId);
  const objectPath = `${cleanId}/${encodeURIComponent(fileName)}`;
  const url = `${cfg.url}/storage/v1/object/authenticated/${cfg.bucket}/${objectPath}`;

  let response = await fetch(url, {
    method: "GET",
    headers: getAuthHeaders(cfg.serviceRoleKey),
    cache: "no-store",
  });

  if (!response.ok) {
    // Fallback to standard private object endpoint with service_role bearer
    response = await fetch(`${cfg.url}/storage/v1/object/${cfg.bucket}/${objectPath}`, {
      method: "GET",
      headers: getAuthHeaders(cfg.serviceRoleKey),
      cache: "no-store",
    });
  }

  if (!response.ok) {
    return null;
  }

  const arrayBuffer = await response.arrayBuffer();
  const mimeType = response.headers.get("content-type") || "application/octet-stream";

  return {
    buffer: Buffer.from(arrayBuffer),
    mimeType,
  };
}

/**
 * Deletes a record and its private attachments from Supabase (NDPA right-to-erasure).
 */
export async function deleteRecordFromSupabase(
  intakeId: string,
  attachmentNames: string[] = []
): Promise<boolean> {
  const cfg = getSupabaseConfig();
  if (!cfg) return false;

  const cleanId = sanitizeIntakeId(intakeId);

  // Remove attachments if present
  if (attachmentNames.length > 0) {
    const prefixes = attachmentNames.map((n) => `${cleanId}/${n}`);
    await fetch(`${cfg.url}/storage/v1/object/${cfg.bucket}`, {
      method: "DELETE",
      headers: getAuthHeaders(cfg.serviceRoleKey, {
        "Content-Type": "application/json",
      }),
      body: JSON.stringify({ prefixes }),
    }).catch(() => {});
  }

  const res = await fetch(
    `${cfg.url}/rest/v1/${SUPABASE_TABLE}?intake_id=eq.${encodeURIComponent(cleanId)}`,
    {
      method: "DELETE",
      headers: getAuthHeaders(cfg.serviceRoleKey),
    }
  );

  return res.ok;
}

/**
 * Writes an NDPA-compliant audit log entry to Supabase.
 */
export async function saveAuditLogToSupabase(
  logId: string,
  entry: {
    timestamp: string;
    intakeId?: string;
    action: string;
    actor: string;
    status: string;
    clientHash: string;
  }
): Promise<void> {
  const cfg = getSupabaseConfig();
  if (!cfg) return;

  await fetch(`${cfg.url}/rest/v1/${SUPABASE_AUDIT_TABLE}`, {
    method: "POST",
    headers: getAuthHeaders(cfg.serviceRoleKey, {
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    }),
    body: JSON.stringify({
      log_id: logId,
      intake_id: entry.intakeId || null,
      action: entry.action,
      actor: entry.actor,
      status: entry.status,
      client_hash: entry.clientHash,
      created_at: entry.timestamp,
    }),
  }).catch(() => {});
}

export interface PersistentEmailDeliveryRow {
  log_id: string;
  intake_id: string | null;
  action: string;
  actor: string;
  status: string;
  client_hash: string;
  created_at: string;
}

/**
 * Retrieves persistent email delivery tracking state from Supabase (`public.clinical_audit_logs`).
 */
export async function getEmailDeliveryRecordFromSupabase(
  deliveryLogId: string
): Promise<PersistentEmailDeliveryRow | null> {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  const url = `${cfg.url}/rest/v1/${SUPABASE_AUDIT_TABLE}?log_id=eq.${encodeURIComponent(
    deliveryLogId
  )}&select=log_id,intake_id,action,actor,status,client_hash,created_at&limit=1`;

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: getAuthHeaders(cfg.serviceRoleKey, {
        Accept: "application/json",
      }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as PersistentEmailDeliveryRow[];
    if (!Array.isArray(rows) || rows.length === 0) return null;
    return rows[0];
  } catch {
    return null;
  }
}

/**
 * Persists email delivery state (PENDING, SENT, FAILED, retry attempts, messageId) to Supabase.
 */
export async function upsertEmailDeliveryRecordInSupabase(row: {
  logId: string;
  reference: string;
  action: string;
  status: "PENDING" | "SENT" | "FAILED";
  meta: string;
  timestamp: string;
}): Promise<boolean> {
  const cfg = getSupabaseConfig();
  if (!cfg) return false;

  try {
    const res = await fetch(`${cfg.url}/rest/v1/${SUPABASE_AUDIT_TABLE}?on_conflict=log_id`, {
      method: "POST",
      headers: getAuthHeaders(cfg.serviceRoleKey, {
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      }),
      body: JSON.stringify({
        log_id: row.logId,
        intake_id: row.reference,
        action: row.action,
        actor: "SYSTEM",
        status: row.status,
        client_hash: row.meta.slice(0, 120),
        created_at: row.timestamp,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Deletes an email delivery tracking row (used strictly for synthetic test cleanup).
 */
export async function deleteEmailDeliveryRecordFromSupabase(
  deliveryLogId: string
): Promise<boolean> {
  const cfg = getSupabaseConfig();
  if (!cfg) return false;

  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/${SUPABASE_AUDIT_TABLE}?log_id=eq.${encodeURIComponent(deliveryLogId)}`,
      {
        method: "DELETE",
        headers: getAuthHeaders(cfg.serviceRoleKey),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}
