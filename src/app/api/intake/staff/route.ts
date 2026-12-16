import { NextRequest, NextResponse } from "next/server";
import {
  listIntakesForStaff,
  getIntakeRecord,
  sanitizeIntakeId,
  secureTimingSafeCompare,
  getStaffSecret,
  generateStaffDownloadTicket,
  createStaffSession,
  verifyStaffSession,
  revokeDownloadToken,
  rotateDownloadToken,
  deleteIntakeRecord,
  updateIntakeWorkflowStatus,
  updateIntakeRecordData,
  AssessmentWorkflowStatus,
  migrateExistingRecordsToSupabase,
  isNetlifyBlobsActive,
  logAuditAccess,
  checkStaffAuthRateLimit,
  recordStaffAuthFailure,
  resetStaffAuthRateLimit,
} from "@/lib/autism-intake-storage";
import { getSupabaseDiagnosticStatus } from "@/lib/supabase-storage";
import { getEmailNotificationDiagnosticStatus } from "@/lib/email-notifications";
import { canManageAppointments, resolveIndividualCrmActor } from "@/lib/crm-auth";

export const dynamic = "force-dynamic";

/**
 * Helper to authenticate staff requests via Session Cookie, Authorization Bearer, or custom header.
 */
async function authenticateStaff(
  req: NextRequest,
  clientIp?: string
): Promise<{
  authorized: boolean;
  actorRole?: string;
  actorName?: string;
  authMode?: string;
  errorResponse?: NextResponse;
}> {
  // 0. Prefer individual CRM session cookie (CLINICAL_COORDINATOR, ADMIN_STAFF, MANAGEMENT)
  const individual = await resolveIndividualCrmActor(req);
  if (individual.actor) {
    if (canManageAppointments(individual.actor)) {
      return {
        authorized: true,
        actorRole: individual.actor.role,
        actorName: individual.actor.fullName,
        authMode: individual.actor.authMode,
      };
    }
    return {
      authorized: false,
      errorResponse: NextResponse.json(
        {
          success: false,
          message: "Forbidden. Doctors should sign in via the dedicated /doctor portal.",
        },
        { status: 403 }
      ),
    };
  }

  const staffSecret = getStaffSecret();

  // 1. Mandatory server-side configuration check
  if (!staffSecret) {
    return {
      authorized: false,
      errorResponse: NextResponse.json(
        {
          success: false,
          message:
            "Staff authentication is not configured on this deployment. Please contact the system administrator.",
          code: "STAFF_AUTH_NOT_CONFIGURED",
        },
        { status: 503 }
      ),
    };
  }

  // 2. Check HTTP-only legacy session cookie (transition compatibility)
  const sessionCookie = req.cookies.get("ridoh_staff_session")?.value;
  if (sessionCookie && verifyStaffSession(sessionCookie, staffSecret)) {
    return { authorized: true, actorRole: "LEGACY_STAFF", authMode: "LEGACY_SHARED_TOKEN" };
  }

  // 3. Extract credential from header or query param (for API / CLI clients)
  const authHeader = req.headers.get("authorization");
  let token: string | null = null;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.substring(7).trim();
  } else if (req.headers.get("x-ridoh-staff-token")) {
    token = req.headers.get("x-ridoh-staff-token");
  } else if (req.headers.get("x-staff-token")) {
    token = req.headers.get("x-staff-token");
  } else {
    const url = new URL(req.url);
    token = url.searchParams.get("token");
  }

  if (!token || !secureTimingSafeCompare(token, staffSecret)) {
    return {
      authorized: false,
      errorResponse: NextResponse.json(
        {
          success: false,
          message: "Unauthorized. Valid staff credentials required.",
        },
        {
          status: 401,
          headers: {
            "WWW-Authenticate": 'Bearer realm="RIDOH Clinical Staff Portal"',
          },
        }
      ),
    };
  }

  return { authorized: true };
}

export async function GET(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;
  const auth = await authenticateStaff(req, clientIp);

  if (!auth.authorized) {
    await logAuditAccess({
      action: "STAFF_UNAUTHORIZED_ACCESS_ATTEMPT",
      actor: "UNAUTHENTICATED",
      status: "DENIED",
      clientIp,
    });
    return auth.errorResponse!;
  }

  try {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action");
    const id = searchParams.get("id");

    // Session status check
    if (action === "session" || action === "check") {
      return NextResponse.json({
        success: true,
        authenticated: true,
        role: auth.actorRole || "CLINICAL_STAFF",
        actorName: auth.actorName || null,
        authMode: auth.authMode || "LEGACY_SHARED_TOKEN",
      });
    }

    // View specific intake details
    if (id) {
      const sanitizedId = sanitizeIntakeId(id);
      const record = await getIntakeRecord(sanitizedId);

      if (!record) {
        return NextResponse.json(
          { success: false, message: "Intake record not found." },
          { status: 404 }
        );
      }

      await logAuditAccess({
        intakeId: sanitizedId,
        action: "STAFF_VIEW_RECORD",
        actor: "STAFF",
        status: "SUCCESS",
        clientIp,
      });

      // Issue a secure, short-lived HMAC download ticket for direct browser links
      // so the staff secret is NEVER exposed in download query strings!
      const staffTicket = generateStaffDownloadTicket(sanitizedId);

      return NextResponse.json({
        success: true,
        intakeId: sanitizedId,
        createdAt: record.createdAt,
        expiresAt: record.expiresAt,
        tokenRevoked: Boolean(record.revoked),
        workflowStatus: record.workflowStatus || "ASSESSMENT_REPORT_SUBMITTED",
        workflowStatusNote: record.workflowStatusNote || "",
        workflowStatusUpdatedAt: record.workflowStatusUpdatedAt || null,
        workflowStatusUpdatedBy: record.workflowStatusUpdatedBy || null,
        workflowStatusHistory: record.workflowStatusHistory || [],
        lastEditedAt: record.lastEditedAt || null,
        lastEditedBy: record.lastEditedBy || null,
        data: record.data,
        downloads: {
          docx: `/api/intake/download?id=${sanitizedId}&staffTicket=${staffTicket}&format=docx`,
          pdf: `/api/intake/download?id=${sanitizedId}&staffTicket=${staffTicket}&format=pdf`,
          attachments: (record.data.attachmentsList || []).map((att) => ({
            name: att.originalName,
            size: att.size,
            url: `/api/intake/download?id=${sanitizedId}&staffTicket=${staffTicket}&format=attachment&file=${encodeURIComponent(
              att.savedName
            )}`,
          })),
        },
      });
    }

    // List all intakes
    const allIntakes = await listIntakesForStaff();

    await logAuditAccess({
      action: "STAFF_LIST_INTAKES",
      actor: "STAFF",
      status: "SUCCESS",
      clientIp,
    });

    const sbStatus = getSupabaseDiagnosticStatus();
    const blobsActive = isNetlifyBlobsActive();
    const storageBackend = sbStatus.isolatedLocalMode
      ? {
          mode: "isolated-local",
          label: "Isolated Local Test Store",
          detail: "Live Supabase & external integrations disabled",
        }
      : sbStatus.configured
      ? {
          mode: "supabase",
          label: "Supabase PostgreSQL & Storage",
          detail: "Authoritative DB + Private Bucket",
        }
      : blobsActive
      ? {
          mode: "netlify-blobs",
          label: "Netlify Blobs (Legacy)",
          detail: "Pre-Supabase fallback storage",
        }
      : {
          mode: "local",
          label: "Local Dev Storage",
          detail: "Non-production filesystem",
        };

    return NextResponse.json({
      success: true,
      count: allIntakes.length,
      intakes: allIntakes,
      diagnostics: {
        supabase: sbStatus,
        netlifyBlobsActive: blobsActive,
        storageBackend,
        emailNotifications: getEmailNotificationDiagnosticStatus(),
      },
    });
  } catch (err: any) {
    console.error("Staff API GET error:", err?.message || "Unknown error");
    return NextResponse.json(
      { success: false, message: "Internal server error occurred." },
      { status: 500 }
    );
  }
}

/**
 * POST handler for staff actions:
 * - login: authenticates staff and creates a secure HTTP-only session cookie
 * - logout: terminates staff session
 * - revoke_token: invalidates a compromised parent download link
 * - rotate_token: generates a fresh parent download link
 * - delete_record: NDPA right-to-erasure compliance
 */
export async function POST(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;
  const staffSecret = getStaffSecret();

  try {
    const body = await req.json().catch(() => ({}));
    const { action, token, intakeId, reason } = body;

    // 1. Staff Login Action (Does not require pre-existing session)
    if (action === "login") {
      const rateCheck = checkStaffAuthRateLimit(clientIp);
      if (!rateCheck.allowed) {
        await logAuditAccess({
          action: "STAFF_LOGIN_RATE_LIMITED",
          actor: "UNAUTHENTICATED",
          status: "DENIED",
          clientIp,
        });
        return NextResponse.json(
          {
            success: false,
            message: `Too many failed login attempts. Please wait ${Math.ceil(
              (rateCheck.retryAfterSeconds || 900) / 60
            )} minutes before trying again.`,
            code: "RATE_LIMITED",
          },
          {
            status: 429,
            headers: {
              "Retry-After": String(rateCheck.retryAfterSeconds || 900),
            },
          }
        );
      }

      if (!staffSecret) {
        return NextResponse.json(
          {
            success: false,
            message: "Staff authentication is not configured on this server.",
            code: "STAFF_AUTH_NOT_CONFIGURED",
          },
          { status: 503 }
        );
      }

      if (!token || typeof token !== "string" || !secureTimingSafeCompare(token.trim(), staffSecret)) {
        const failureState = recordStaffAuthFailure(clientIp);
        await logAuditAccess({
          action: failureState.locked ? "STAFF_LOGIN_LOCKOUT" : "STAFF_LOGIN_FAILED",
          actor: "UNAUTHENTICATED",
          status: "DENIED",
          clientIp,
        });
        return NextResponse.json(
          {
            success: false,
            message: failureState.locked
              ? "Maximum login attempts exceeded. Access temporarily locked for 15 minutes."
              : "Invalid staff access credentials.",
          },
          { status: failureState.locked ? 429 : 401 }
        );
      }

      resetStaffAuthRateLimit(clientIp);

      await logAuditAccess({
        action: "STAFF_LOGIN_SUCCESS",
        actor: "STAFF",
        status: "SUCCESS",
        clientIp,
      });

      const sessionValue = createStaffSession(staffSecret);
      const isSecure = process.env.NODE_ENV === "production";

      const res = NextResponse.json({
        success: true,
        message: "Staff authentication successful.",
        role: "CLINICAL_STAFF",
      });

      // Set HTTP-only, secure session cookie (8 hours max age)
      res.cookies.set({
        name: "ridoh_staff_session",
        value: sessionValue,
        httpOnly: true,
        path: "/",
        sameSite: "lax",
        secure: isSecure,
        maxAge: 8 * 60 * 60,
      });

      return res;
    }

    // 2. Staff Logout Action
    if (action === "logout") {
      await logAuditAccess({
        action: "STAFF_LOGOUT",
        actor: "STAFF",
        status: "SUCCESS",
        clientIp,
      });

      const res = NextResponse.json({
        success: true,
        message: "Logged out successfully.",
      });

      res.cookies.set({
        name: "ridoh_staff_session",
        value: "",
        httpOnly: true,
        path: "/",
        sameSite: "lax",
        maxAge: 0,
      });

      return res;
    }

    // 3. Protected administrative actions (require active staff authentication)
    const auth = await authenticateStaff(req, clientIp);
    if (!auth.authorized) {
      await logAuditAccess({
        action: "STAFF_ADMIN_ACTION_DENIED",
        actor: "UNAUTHENTICATED",
        status: "DENIED",
        clientIp,
      });
      return auth.errorResponse!;
    }

    if (action === "migrate_to_supabase") {
      const migrationResult = await migrateExistingRecordsToSupabase();
      await logAuditAccess({
        action: "STAFF_MIGRATE_TO_SUPABASE",
        actor: "STAFF",
        status: migrationResult.success ? "SUCCESS" : "DENIED",
        clientIp,
      });
      return NextResponse.json(migrationResult, {
        status: migrationResult.success ? 200 : 400,
      });
    }

    if (!intakeId) {
      return NextResponse.json(
        { success: false, message: "Intake reference ID is required." },
        { status: 400 }
      );
    }

    const cleanId = sanitizeIntakeId(intakeId);

    if (action === "revoke_token") {
      const result = await revokeDownloadToken(cleanId, reason || "Staff administrative revocation");
      await logAuditAccess({
        intakeId: cleanId,
        action: "STAFF_REVOKE_TOKEN",
        actor: "STAFF",
        status: result.success ? "SUCCESS" : "DENIED",
        clientIp,
      });
      return NextResponse.json(result, { status: result.success ? 200 : 400 });
    }

    if (action === "rotate_token") {
      const result = await rotateDownloadToken(cleanId);
      await logAuditAccess({
        intakeId: cleanId,
        action: "STAFF_ROTATE_TOKEN",
        actor: "STAFF",
        status: result.success ? "SUCCESS" : "DENIED",
        clientIp,
      });

      if (result.success) {
        return NextResponse.json({
          ...result,
          newDownloadUrls: {
            pdf: `/api/intake/download?id=${cleanId}&token=${result.newToken}&format=pdf`,
            docx: `/api/intake/download?id=${cleanId}&token=${result.newToken}&format=docx`,
          },
        });
      }
      return NextResponse.json(result, { status: 400 });
    }

    if (action === "update_status") {
      const { actor: individualActor } = await resolveIndividualCrmActor(req);
      const actorName = individualActor?.fullName || "Authorized Staff";
      const result = await updateIntakeWorkflowStatus(
        cleanId,
        String(body.status || "") as AssessmentWorkflowStatus,
        typeof body.note === "string" ? body.note : undefined,
        actorName
      );
      await logAuditAccess({
        intakeId: cleanId,
        action: `STAFF_UPDATE_STATUS_${String(body.status || "UNKNOWN")}`,
        actor: "STAFF",
        status: result.success ? "SUCCESS" : "DENIED",
        clientIp,
      });
      return NextResponse.json(
        {
          success: result.success,
          message: result.message,
          workflowStatus: result.record?.workflowStatus,
          workflowStatusNote: result.record?.workflowStatusNote,
          workflowStatusUpdatedAt: result.record?.workflowStatusUpdatedAt,
          workflowStatusUpdatedBy: result.record?.workflowStatusUpdatedBy,
          workflowStatusHistory: result.record?.workflowStatusHistory || [],
        },
        { status: result.success ? 200 : 400 }
      );
    }

    if (action === "edit_record") {
      const { actor: individualActor } = await resolveIndividualCrmActor(req);
      const actorName = individualActor?.fullName || "Authorized Staff";
      if (!body.patch || typeof body.patch !== "object") {
        return NextResponse.json(
          { success: false, message: "Edit payload (patch) is required." },
          { status: 400 }
        );
      }
      const result = await updateIntakeRecordData(cleanId, body.patch, actorName);
      await logAuditAccess({
        intakeId: cleanId,
        action: "STAFF_EDIT_ASSESSMENT_RECORD",
        actor: "STAFF",
        status: result.success ? "SUCCESS" : "DENIED",
        clientIp,
      });
      return NextResponse.json(
        {
          success: result.success,
          message: result.message,
          data: result.record?.data,
          lastEditedAt: result.record?.lastEditedAt,
          lastEditedBy: result.record?.lastEditedBy,
        },
        { status: result.success ? 200 : 400 }
      );
    }

    if (action === "delete_record") {
      const result = await deleteIntakeRecord(cleanId);
      await logAuditAccess({
        intakeId: cleanId,
        action: "STAFF_DELETE_RECORD_NDPA",
        actor: "STAFF",
        status: result.success ? "SUCCESS" : "DENIED",
        clientIp,
      });
      return NextResponse.json(result, { status: result.success ? 200 : 400 });
    }

    return NextResponse.json(
      { success: false, message: `Unknown administrative action '${action}'.` },
      { status: 400 }
    );
  } catch (err: any) {
    console.error("Staff API POST error:", err?.message || "Unknown error");
    return NextResponse.json(
      { success: false, message: "Internal server error occurred." },
      { status: 500 }
    );
  }
}
