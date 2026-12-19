import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getStaffSecret,
  secureTimingSafeCompare,
  verifyStaffSession,
  checkStaffAuthRateLimit,
  recordStaffAuthFailure,
  resetStaffAuthRateLimit,
  logAuditAccess,
} from "./autism-intake-storage";
import {
  getCrmUserByEmail,
  getCrmUserById,
  isCrmLocalTestMode,
  listCrmUsers,
} from "./crm-storage";
import {
  buildSupabaseAuthHeaders,
  getSupabaseConfig,
  isDeployedProductionRuntime,
} from "./supabase-storage";
import {
  AppointmentRecord,
  AuthenticatedCrmActor,
  CrmRole,
  CrmUser,
} from "./crm-types";

export const CRM_SESSION_COOKIE = "ridoh_crm_session";
export const CRM_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
export const SCOPED_TICKET_TTL_MS = 15 * 60 * 1000; // 15 minutes

function getSessionSigningSecret(): string | null {
  const dedicated = process.env.CRM_SESSION_SECRET?.trim();
  if (dedicated && dedicated.length >= 16) return dedicated;
  return getStaffSecret();
}

// ============================================================================
// Password Hashing (scrypt — used ONLY in isolated local test mode)
// ============================================================================

export function hashLocalTestPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyLocalTestPassword(password: string, storedHash?: string): boolean {
  if (!storedHash || !storedHash.startsWith("scrypt:")) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  const derivedHex = crypto.scryptSync(password, salt, 64).toString("hex");
  return secureTimingSafeCompare(derivedHex, expectedHex);
}

// ============================================================================
// HMAC-Signed Individual CRM Session Cookie
// ============================================================================

export function createCrmSessionToken(
  userId: string,
  authMode: "SUPABASE_AUTH" | "LOCAL_TEST_AUTH",
  ttlMs: number = CRM_SESSION_TTL_MS
): string {
  const secret = getSessionSigningSecret();
  if (!secret) throw new Error("CRM session signing secret is not configured.");
  const issuedAt = Date.now();
  const expiresAt = issuedAt + ttlMs;
  const payload = `crm:${userId}:${authMode}:${issuedAt}:${expiresAt}`;
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `${userId}.${authMode}.${issuedAt}.${expiresAt}.${sig}`;
}

export function parseAndVerifyCrmSessionToken(
  rawToken: string | null | undefined,
  nowMs: number = Date.now()
): { valid: boolean; userId?: string; authMode?: "SUPABASE_AUTH" | "LOCAL_TEST_AUTH"; expired?: boolean } {
  const secret = getSessionSigningSecret();
  if (!secret || !rawToken || typeof rawToken !== "string") return { valid: false };

  const parts = rawToken.split(".");
  if (parts.length !== 5) return { valid: false };
  const [userId, authMode, issuedStr, expiresStr, sig] = parts;
  if (authMode !== "SUPABASE_AUTH" && authMode !== "LOCAL_TEST_AUTH") return { valid: false };

  const issuedAt = parseInt(issuedStr, 10);
  const expiresAt = parseInt(expiresStr, 10);
  if (Number.isNaN(issuedAt) || Number.isNaN(expiresAt)) return { valid: false };

  const payload = `crm:${userId}:${authMode}:${issuedAt}:${expiresAt}`;
  const expectedSig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  if (!secureTimingSafeCompare(sig, expectedSig)) return { valid: false };

  if (nowMs > expiresAt) return { valid: false, expired: true };
  if (issuedAt > nowMs + 60 * 1000) return { valid: false };

  return { valid: true, userId, authMode };
}

// ============================================================================
// Role-Bound, Record-Scoped Download Tickets (for Doctor & Staff Attachments/PDF/DOCX)
// ============================================================================

export function generateScopedDownloadTicket(
  intakeId: string,
  actorUserId: string,
  role: CrmRole
): string | null {
  const secret = getSessionSigningSecret();
  if (!secret) return null;
  const ts = Date.now();
  const payload = `dl:${intakeId}:${actorUserId}:${role}:${ts}`;
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `rtkt_${ts}_${role}_${Buffer.from(actorUserId).toString("base64url")}_${sig}`;
}

export function verifyScopedDownloadTicket(
  intakeId: string,
  ticket?: string | null,
  nowMs: number = Date.now()
): { valid: boolean; actorUserId?: string; role?: CrmRole } {
  const secret = getSessionSigningSecret();
  if (!secret || !ticket || !ticket.startsWith("rtkt_")) return { valid: false };

  const parts = ticket.split("_");
  if (parts.length !== 5) return { valid: false };
  const ts = parseInt(parts[1], 10);
  const role = parts[2] as CrmRole;
  const actorUserId = Buffer.from(parts[3], "base64url").toString("utf8");
  const sig = parts[4];

  if (Number.isNaN(ts)) return { valid: false };
  if (nowMs - ts > SCOPED_TICKET_TTL_MS || ts > nowMs + 60 * 1000) {
    return { valid: false };
  }

  const payload = `dl:${intakeId}:${actorUserId}:${role}:${ts}`;
  const expectedSig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  if (!secureTimingSafeCompare(sig, expectedSig)) return { valid: false };

  return { valid: true, actorUserId, role };
}

// ============================================================================
// Supabase Auth Sign-In (Option A) + Server-Managed Role Lookup
// ============================================================================

export interface CrmSignInResult {
  success: boolean;
  actor?: AuthenticatedCrmActor;
  sessionToken?: string;
  statusCode: number;
  message: string;
  code?: string;
  retryAfterSeconds?: number;
}

const DISTRIBUTED_MAX_ATTEMPTS = 5;
const DISTRIBUTED_WINDOW_SECONDS = 900; // 15 minutes

function hashRateLimitBucket(rawKey: string): string {
  return `crm_auth_${crypto.createHash("sha256").update(rawKey).digest("hex").slice(0, 32)}`;
}

async function checkDistributedRateLimit(
  rawKey: string
): Promise<{ allowed: boolean; retryAfterSeconds?: number }> {
  const cfg = getSupabaseConfig();
  if (!cfg) return checkStaffAuthRateLimit(rawKey);

  try {
    const bucket = hashRateLimitBucket(rawKey);
    const res = await fetch(
      `${cfg.url}/rest/v1/crm_rate_limits?bucket_key=eq.${encodeURIComponent(bucket)}&select=attempts,window_expires_at,locked_until&limit=1`,
      { headers: buildSupabaseAuthHeaders(cfg.serviceRoleKey, { Accept: "application/json" }), cache: "no-store" }
    );
    if (!res.ok) return checkStaffAuthRateLimit(rawKey);
    const rows = (await res.json()) as Array<{
      attempts: number;
      window_expires_at: string;
      locked_until?: string | null;
    }>;
    const row = rows[0];
    if (!row) return { allowed: true };
    const nowMs = Date.now();
    if (row.locked_until && Date.parse(row.locked_until) > nowMs) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((Date.parse(row.locked_until) - nowMs) / 1000)),
      };
    }
    return { allowed: true };
  } catch {
    return checkStaffAuthRateLimit(rawKey);
  }
}

async function recordDistributedRateFailure(rawKey: string): Promise<{ locked: boolean }> {
  const local = recordStaffAuthFailure(rawKey);
  const cfg = getSupabaseConfig();
  if (!cfg) return local;

  try {
    const bucket = hashRateLimitBucket(rawKey);
    const nowMs = Date.now();
    const res = await fetch(
      `${cfg.url}/rest/v1/crm_rate_limits?bucket_key=eq.${encodeURIComponent(bucket)}&select=attempts,window_expires_at&limit=1`,
      { headers: buildSupabaseAuthHeaders(cfg.serviceRoleKey, { Accept: "application/json" }), cache: "no-store" }
    );
    const rows = res.ok ? ((await res.json()) as Array<{ attempts: number; window_expires_at: string }>) : [];
    const existing = rows[0];
    const windowActive = existing && Date.parse(existing.window_expires_at) > nowMs;
    const attempts = windowActive ? existing.attempts + 1 : 1;
    const locked = attempts >= DISTRIBUTED_MAX_ATTEMPTS;
    const windowExpires = windowActive
      ? existing.window_expires_at
      : new Date(nowMs + DISTRIBUTED_WINDOW_SECONDS * 1000).toISOString();
    const lockedUntil = locked
      ? new Date(nowMs + DISTRIBUTED_WINDOW_SECONDS * 1000).toISOString()
      : null;

    await fetch(`${cfg.url}/rest/v1/crm_rate_limits?on_conflict=bucket_key`, {
      method: "POST",
      headers: buildSupabaseAuthHeaders(cfg.serviceRoleKey, {
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates",
      }),
      body: JSON.stringify({
        bucket_key: bucket,
        attempts,
        window_expires_at: windowExpires,
        locked_until: lockedUntil,
        updated_at: new Date(nowMs).toISOString(),
      }),
    });
    return { locked };
  } catch {
    return local;
  }
}

async function resetDistributedRateLimit(rawKey: string): Promise<void> {
  resetStaffAuthRateLimit(rawKey);
  const cfg = getSupabaseConfig();
  if (!cfg) return;
  try {
    const bucket = hashRateLimitBucket(rawKey);
    await fetch(
      `${cfg.url}/rest/v1/crm_rate_limits?bucket_key=eq.${encodeURIComponent(bucket)}`,
      {
        method: "DELETE",
        headers: buildSupabaseAuthHeaders(cfg.serviceRoleKey),
      }
    );
  } catch {
    // Non-blocking
  }
}

/**
 * Authenticates an individual CRM user via Supabase Auth (or isolated local test auth
 * when RIDOH_CRM_TEST_MODE=true in non-production), then verifies server-managed role
 * and active/revocation status from public.crm_users (NEVER user_metadata).
 */
export async function authenticateIndividualCrmUser(params: {
  email: string;
  password: string;
  clientIp?: string;
}): Promise<CrmSignInResult> {
  const normalizedEmail = String(params.email || "").trim().toLowerCase();
  const rateKey = `${params.clientIp || "ip"}:${normalizedEmail || "anon"}`;

  const rateCheck = await checkDistributedRateLimit(rateKey);
  if (!rateCheck.allowed) {
    await logAuditAccess({
      action: "CRM_LOGIN_RATE_LIMITED",
      actor: "UNAUTHENTICATED",
      status: "DENIED",
      clientIp: params.clientIp,
    });
    return {
      success: false,
      statusCode: 429,
      code: "RATE_LIMITED",
      retryAfterSeconds: rateCheck.retryAfterSeconds || 900,
      message: "Too many failed sign-in attempts. Please wait 15 minutes before retrying.",
    };
  }

  if (!normalizedEmail || !params.password) {
    return {
      success: false,
      statusCode: 400,
      code: "MISSING_CREDENTIALS",
      message: "Email address and password are required.",
    };
  }

  let verifiedUserId: string | null = null;
  let authMode: "SUPABASE_AUTH" | "LOCAL_TEST_AUTH" = "SUPABASE_AUTH";

  if (isCrmLocalTestMode()) {
    authMode = "LOCAL_TEST_AUTH";
    const localUser = await getCrmUserByEmail(normalizedEmail);
    if (!localUser || !verifyLocalTestPassword(params.password, localUser.localPasswordHash)) {
      const fail = await recordDistributedRateFailure(rateKey);
      await logAuditAccess({
        action: fail.locked ? "CRM_LOGIN_LOCKOUT" : "CRM_LOGIN_FAILED",
        actor: "UNAUTHENTICATED",
        status: "DENIED",
        clientIp: params.clientIp,
      });
      return {
        success: false,
        statusCode: fail.locked ? 429 : 401,
        code: fail.locked ? "RATE_LIMITED" : "INVALID_CREDENTIALS",
        message: fail.locked
          ? "Maximum login attempts exceeded. Access locked for 15 minutes."
          : "Invalid email address or password.",
      };
    }
    verifiedUserId = localUser.userId;
  } else {
    // Production / Staging: Supabase Auth password grant + mandatory server-side getUser() verification
    const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
    const authApiKey =
      process.env.SUPABASE_ANON_KEY?.trim() ||
      process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !authApiKey) {
      return {
        success: false,
        statusCode: 503,
        code: "AUTH_NOT_CONFIGURED",
        message: "Individual CRM authentication is not configured on this server.",
      };
    }

    try {
      // 1. Exchange email + password with Supabase Auth
      const tokenRes = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: {
          apikey: authApiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: normalizedEmail,
          password: params.password,
        }),
        cache: "no-store",
      });

      if (!tokenRes.ok) {
        const fail = recordStaffAuthFailure(rateKey);
        await logAuditAccess({
          action: fail.locked ? "CRM_LOGIN_LOCKOUT" : "CRM_LOGIN_FAILED",
          actor: "UNAUTHENTICATED",
          status: "DENIED",
          clientIp: params.clientIp,
        });
        return {
          success: false,
          statusCode: fail.locked ? 429 : 401,
          code: fail.locked ? "RATE_LIMITED" : "INVALID_CREDENTIALS",
          message: fail.locked
            ? "Maximum login attempts exceeded. Access locked for 15 minutes."
            : "Invalid email address or password.",
        };
      }

      const tokenData = (await tokenRes.json()) as { access_token?: string };
      if (!tokenData.access_token) {
        return {
          success: false,
          statusCode: 401,
          code: "INVALID_CREDENTIALS",
          message: "Authentication failed.",
        };
      }

      // 2. Cryptographically verify token via Supabase Auth getUser() endpoint (per official docs)
      const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        method: "GET",
        headers: {
          apikey: authApiKey,
          Authorization: `Bearer ${tokenData.access_token}`,
        },
        cache: "no-store",
      });

      if (!userRes.ok) {
        return {
          success: false,
          statusCode: 401,
          code: "TOKEN_VERIFICATION_FAILED",
          message: "Unable to verify Supabase Auth session.",
        };
      }

      const authUser = (await userRes.json()) as { id?: string; email?: string };
      if (!authUser.id || authUser.email?.toLowerCase() !== normalizedEmail) {
        return {
          success: false,
          statusCode: 401,
          code: "IDENTITY_MISMATCH",
          message: "Authenticated user identity could not be verified.",
        };
      }
      verifiedUserId = authUser.id;
    } catch {
      return {
        success: false,
        statusCode: 503,
        code: "AUTH_PROVIDER_UNAVAILABLE",
        message: "Authentication service is temporarily unavailable.",
      };
    }
  }

  // 3. Look up trusted server-managed role in public.crm_users (NEVER user_metadata!)
  const crmUser: CrmUser | null = await getCrmUserById(verifiedUserId);
  if (!crmUser) {
    await logAuditAccess({
      action: "CRM_LOGIN_NO_ROLE_ASSIGNED",
      actor: "UNAUTHENTICATED",
      status: "DENIED",
      clientIp: params.clientIp,
    });
    return {
      success: false,
      statusCode: 403,
      code: "ROLE_NOT_PROVISIONED",
      message: "Your account is not provisioned with a RIDOH CRM role. Contact administration.",
    };
  }

  if (!crmUser.isActive || Boolean(crmUser.revokedAt)) {
    await logAuditAccess({
      action: "CRM_LOGIN_ACCOUNT_REVOKED",
      actor: "UNAUTHENTICATED",
      status: "DENIED",
      clientIp: params.clientIp,
    });
    return {
      success: false,
      statusCode: 403,
      code: "ACCOUNT_REVOKED",
      message: "This account has been deactivated or revoked. Contact administration.",
    };
  }

  await resetDistributedRateLimit(rateKey);

  const actor: AuthenticatedCrmActor = {
    userId: crmUser.userId,
    email: crmUser.email,
    fullName: crmUser.fullName,
    role: crmUser.role,
    canApproveBriefs: crmUser.role === "DOCTOR" && Boolean(crmUser.canApproveBriefs),
    authMode,
  };

  const sessionToken = createCrmSessionToken(crmUser.userId, authMode);

  await logAuditAccess({
    action: `CRM_LOGIN_SUCCESS_${crmUser.role}`,
    actor: "STAFF",
    status: "SUCCESS",
    clientIp: params.clientIp,
  });

  return {
    success: true,
    actor,
    sessionToken,
    statusCode: 200,
    message: "Authentication successful.",
  };
}

// ============================================================================
// Request Authentication & Role-Based Authorization Guards
// ============================================================================

/**
 * Resolves an individual CRM user from the signed `ridoh_crm_session` cookie.
 * Always re-checks `is_active` and `revoked_at` in storage for instant account revocation.
 */
export async function resolveIndividualCrmActor(
  req: NextRequest
): Promise<{ actor: AuthenticatedCrmActor | null; reason?: "EXPIRED" | "REVOKED" | "INVALID" }> {
  const cookieVal = req.cookies.get(CRM_SESSION_COOKIE)?.value;
  if (!cookieVal) return { actor: null, reason: "INVALID" };

  const parsed = parseAndVerifyCrmSessionToken(cookieVal);
  if (!parsed.valid || !parsed.userId || !parsed.authMode) {
    return { actor: null, reason: parsed.expired ? "EXPIRED" : "INVALID" };
  }

  // Prevent local test tokens from ever being accepted in production
  if (process.env.NODE_ENV === "production" && parsed.authMode === "LOCAL_TEST_AUTH") {
    return { actor: null, reason: "INVALID" };
  }

  const user = await getCrmUserById(parsed.userId);
  if (!user || !user.isActive || Boolean(user.revokedAt)) {
    return { actor: null, reason: "REVOKED" };
  }

  return {
    actor: {
      userId: user.userId,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      canApproveBriefs: user.role === "DOCTOR" && Boolean(user.canApproveBriefs),
      authMode: parsed.authMode,
    },
  };
}

/**
 * Resolves either an individual CRM account OR (for /staff transition routes ONLY)
 * the legacy shared `STAFF_INTAKE_TOKEN` / `ridoh_staff_session` cookie.
 * NEVER grants DOCTOR access, brief approval, or impersonation of individual staff.
 */
export async function resolveStaffOrCrmActor(
  req: NextRequest,
  options: { allowLegacySharedToken?: boolean } = {}
): Promise<{ actor: AuthenticatedCrmActor | null; reason?: string }> {
  const individual = await resolveIndividualCrmActor(req);
  if (individual.actor) return { actor: individual.actor };

  if (!options.allowLegacySharedToken) {
    return { actor: null, reason: individual.reason || "UNAUTHENTICATED" };
  }

  const staffSecret = getStaffSecret();
  if (!staffSecret) return { actor: null, reason: "AUTH_NOT_CONFIGURED" };

  const legacyCookie = req.cookies.get("ridoh_staff_session")?.value;
  if (legacyCookie && verifyStaffSession(legacyCookie, staffSecret)) {
    return {
      actor: {
        userId: "LEGACY_SHARED_TOKEN",
        email: "legacy-staff@ridoh.local",
        fullName: "Legacy Shared Staff Session",
        role: "ADMIN_STAFF",
        canApproveBriefs: false,
        authMode: "LEGACY_SHARED_TOKEN",
      },
    };
  }

  const authHeader = req.headers.get("authorization");
  let headerToken: string | null = null;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    headerToken = authHeader.substring(7).trim();
  } else if (req.headers.get("x-ridoh-staff-token")) {
    headerToken = req.headers.get("x-ridoh-staff-token");
  } else if (req.headers.get("x-staff-token")) {
    headerToken = req.headers.get("x-staff-token");
  }

  if (headerToken && secureTimingSafeCompare(headerToken, staffSecret)) {
    return {
      actor: {
        userId: "LEGACY_SHARED_TOKEN",
        email: "legacy-staff@ridoh.local",
        fullName: "Legacy Shared Staff Token",
        role: "ADMIN_STAFF",
        canApproveBriefs: false,
        authMode: "LEGACY_SHARED_TOKEN",
      },
    };
  }

  return { actor: null, reason: individual.reason || "UNAUTHENTICATED" };
}

/**
 * Strictly requires an active, individual DOCTOR account.
 * Explicitly blocks legacy shared tokens, ADMIN_STAFF, CLINICAL_COORDINATOR, and MANAGEMENT.
 */
export async function requireDoctorActor(
  req: NextRequest
): Promise<{ actor?: AuthenticatedCrmActor; errorResponse?: NextResponse }> {
  const { actor, reason } = await resolveIndividualCrmActor(req);
  if (!actor) {
    return {
      errorResponse: NextResponse.json(
        {
          success: false,
          message:
            reason === "REVOKED"
              ? "Your doctor account has been revoked."
              : reason === "EXPIRED"
              ? "Your session has expired. Please sign in again."
              : "Unauthorized. Individual doctor authentication is required.",
          code: reason || "UNAUTHORIZED",
        },
        { status: reason === "REVOKED" ? 403 : 401 }
      ),
    };
  }

  if (actor.role !== "DOCTOR" || actor.authMode === "LEGACY_SHARED_TOKEN") {
    return {
      errorResponse: NextResponse.json(
        {
          success: false,
          message: "Forbidden. Doctor-level clinical authorization is required.",
          code: "FORBIDDEN_ROLE",
        },
        { status: 403 }
      ),
    };
  }

  return { actor };
}

// ============================================================================
// Fine-Grained Permission Matrix Helpers
// ============================================================================

export function canApproveClinicalBrief(actor: AuthenticatedCrmActor): boolean {
  return (
    actor.authMode !== "LEGACY_SHARED_TOKEN" &&
    actor.role === "DOCTOR" &&
    actor.canApproveBriefs === true
  );
}

export function canPrepareClinicalBrief(actor: AuthenticatedCrmActor): boolean {
  return (
    actor.authMode !== "LEGACY_SHARED_TOKEN" &&
    (actor.role === "CLINICAL_COORDINATOR" || actor.role === "DOCTOR")
  );
}

export function canManageAppointments(actor: AuthenticatedCrmActor): boolean {
  return (
    actor.role === "CLINICAL_COORDINATOR" ||
    actor.role === "ADMIN_STAFF" ||
    actor.role === "MANAGEMENT"
  );
}

/**
 * Private clinical notes are strictly accessible ONLY to the assigned DOCTOR.
 * Management privileges NEVER override clinical confidentiality.
 */
export function canAccessPrivateClinicalNotes(
  actor: AuthenticatedCrmActor,
  appointment: Pick<AppointmentRecord, "assignedDoctorId">
): boolean {
  return (
    actor.authMode !== "LEGACY_SHARED_TOKEN" &&
    actor.role === "DOCTOR" &&
    actor.userId === appointment.assignedDoctorId
  );
}

export function canViewAllFollowUpTasks(actor: AuthenticatedCrmActor): boolean {
  return (
    actor.authMode !== "LEGACY_SHARED_TOKEN" &&
    (actor.role === "MANAGEMENT" || actor.role === "CLINICAL_COORDINATOR")
  );
}

export function hashPersonalAccessToken(rawCode: string): string {
  return crypto.createHash("sha256").update(String(rawCode || "").trim()).digest("hex");
}

export function verifyPersonalAccessToken(
  rawCode: string,
  storedHash: string | null | undefined
): boolean {
  if (!rawCode || !storedHash) return false;
  const candidate = hashPersonalAccessToken(rawCode);
  return secureTimingSafeCompare(candidate, storedHash.trim());
}

/**
 * Authenticates a named staff/doctor user via their individual personal access token code.
 * Preserves full individual RBAC, audit attribution, rate limiting, and instant revocation.
 */
export async function authenticateByPersonalAccessToken(params: {
  accessCode: string;
  clientIp?: string;
}): Promise<CrmSignInResult> {
  const cleanCode = String(params.accessCode || "").trim();
  const rateKey = `${params.clientIp || "ip"}:personal_token`;

  const rateCheck = await checkDistributedRateLimit(rateKey);
  if (!rateCheck.allowed) {
    await logAuditAccess({
      action: "CRM_TOKEN_LOGIN_RATE_LIMITED",
      actor: "UNAUTHENTICATED",
      status: "DENIED",
      clientIp: params.clientIp,
    });
    return {
      success: false,
      statusCode: 429,
      code: "RATE_LIMITED",
      retryAfterSeconds: rateCheck.retryAfterSeconds || 900,
      message: "Too many failed token attempts. Please wait 15 minutes before retrying.",
    };
  }

  if (!cleanCode || cleanCode.length < 8) {
    return {
      success: false,
      statusCode: 400,
      code: "MISSING_CREDENTIALS",
      message: "Please enter your personal staff token code.",
    };
  }

  const allUsers = await listCrmUsers({ activeOnly: false });
  let matchedUser = null;
  for (const user of allUsers) {
    if (
      user.personalAccessTokenHash &&
      verifyPersonalAccessToken(cleanCode, user.personalAccessTokenHash)
    ) {
      matchedUser = user;
      break;
    }
  }

  if (!matchedUser) {
    const fail = await recordDistributedRateFailure(rateKey);
    await logAuditAccess({
      action: fail.locked ? "CRM_TOKEN_LOGIN_LOCKOUT" : "CRM_TOKEN_LOGIN_FAILED",
      actor: "UNAUTHENTICATED",
      status: "DENIED",
      clientIp: params.clientIp,
    });
    return {
      success: false,
      statusCode: fail.locked ? 429 : 401,
      code: fail.locked ? "RATE_LIMITED" : "INVALID_CREDENTIALS",
      message: fail.locked
        ? "Maximum token attempts exceeded. Access locked for 15 minutes."
        : "Invalid personal staff token code.",
    };
  }

  if (!matchedUser.isActive || matchedUser.revokedAt) {
    await logAuditAccess({
      action: "CRM_TOKEN_LOGIN_REVOKED",
      actor: "UNAUTHENTICATED",
      status: "DENIED",
      clientIp: params.clientIp,
    });
    return {
      success: false,
      statusCode: 403,
      code: "ACCOUNT_REVOKED",
      message: "This staff account has been revoked. Contact RIDOH management.",
    };
  }

  const authMode: "SUPABASE_AUTH" | "LOCAL_TEST_AUTH" = isCrmLocalTestMode()
    ? "LOCAL_TEST_AUTH"
    : "SUPABASE_AUTH";
  const sessionToken = createCrmSessionToken(matchedUser.userId, authMode);
  if (!sessionToken) {
    return {
      success: false,
      statusCode: 503,
      code: "SESSION_SIGNING_NOT_CONFIGURED",
      message: "Server session signing is not configured.",
    };
  }

  await resetDistributedRateLimit(rateKey);
  await logAuditAccess({
    action: `CRM_TOKEN_LOGIN_SUCCESS_${matchedUser.role}`,
    actor: "STAFF",
    status: "SUCCESS",
    clientIp: params.clientIp,
  });

  return {
    success: true,
    statusCode: 200,
    message: "Signed in with personal staff token.",
    sessionToken,
    actor: {
      userId: matchedUser.userId,
      email: matchedUser.email,
      fullName: matchedUser.fullName,
      role: matchedUser.role,
      canApproveBriefs: matchedUser.canApproveBriefs,
      authMode,
    },
  };
}

export function attachCrmSessionCookie(res: NextResponse, sessionToken: string): void {
  res.cookies.set({
    name: CRM_SESSION_COOKIE,
    value: sessionToken,
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: isDeployedProductionRuntime(),
    maxAge: Math.floor(CRM_SESSION_TTL_MS / 1000),
  });
}

export function clearCrmSessionCookie(res: NextResponse): void {
  res.cookies.set({
    name: CRM_SESSION_COOKIE,
    value: "",
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: isDeployedProductionRuntime(),
    maxAge: 0,
  });
}

/**
 * Requires an individual named CRM account session (legacy shared STAFF_INTAKE_TOKEN
 * is strictly rejected) with a role in `allowedRoles`.
 */
export async function requireCrmSession(
  req: NextRequest,
  allowedRoles: CrmRole[]
): Promise<{
  ok: boolean;
  statusCode: number;
  actor: AuthenticatedCrmActor | null;
  message?: string;
}> {
  const { actor, reason } = await resolveStaffOrCrmActor(req, {
    allowLegacySharedToken: false,
  });
  if (!actor) {
    return {
      ok: false,
      statusCode: 401,
      actor: null,
      message:
        reason === "ACCOUNT_REVOKED"
          ? "Account access has been revoked."
          : "Individual named staff authentication required.",
    };
  }
  if (actor.authMode === "LEGACY_SHARED_TOKEN" || !allowedRoles.includes(actor.role as CrmRole)) {
    return {
      ok: false,
      statusCode: 403,
      actor: null,
      message: "Forbidden. Insufficient role permissions for this CRM workspace.",
    };
  }
  return { ok: true, statusCode: 200, actor };
}
