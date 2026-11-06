import { NextRequest, NextResponse } from "next/server";
import {
  listIntakesForStaff,
  getIntakeRecord,
  sanitizeIntakeId,
  secureTimingSafeCompare,
  getStaffSecret,
  generateStaffDownloadTicket,
  revokeDownloadToken,
  rotateDownloadToken,
  deleteIntakeRecord,
  logAuditAccess,
} from "@/lib/autism-intake-storage";

export const dynamic = "force-dynamic";

/**
 * Helper to authenticate staff requests via Authorization Bearer or custom header.
 */
function authenticateStaff(req: NextRequest, clientIp?: string): { authorized: boolean; errorResponse?: NextResponse } {
  const staffSecret = getStaffSecret();

  // 1. Mandatory server-side configuration check
  if (!staffSecret) {
    return {
      authorized: false,
      errorResponse: NextResponse.json(
        {
          success: false,
          message:
            "Staff authentication is not configured on this deployment. Please set the STAFF_INTAKE_TOKEN environment variable.",
          code: "STAFF_AUTH_NOT_CONFIGURED",
        },
        { status: 503 }
      ),
    };
  }

  // 2. Extract credential from header (preferred) or query param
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
  const auth = authenticateStaff(req, clientIp);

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
    const id = searchParams.get("id");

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

    return NextResponse.json({
      success: true,
      count: allIntakes.length,
      intakes: allIntakes,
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
 * POST handler for administrative staff actions:
 * - revoke_token: invalidates a compromised parent download link
 * - rotate_token: generates a fresh parent download link
 * - delete_record: NDPA right-to-erasure compliance
 */
export async function POST(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;
  const auth = authenticateStaff(req, clientIp);

  if (!auth.authorized) {
    await logAuditAccess({
      action: "STAFF_ADMIN_ACTION_DENIED",
      actor: "UNAUTHENTICATED",
      status: "DENIED",
      clientIp,
    });
    return auth.errorResponse!;
  }

  try {
    const body = await req.json();
    const { action, intakeId, reason } = body;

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
