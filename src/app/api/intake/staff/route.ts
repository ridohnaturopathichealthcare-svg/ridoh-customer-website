import { NextRequest, NextResponse } from "next/server";
import {
  listIntakesForStaff,
  getIntakeRecord,
  sanitizeIntakeId,
  secureTimingSafeCompare,
  generateStaffDownloadTicket,
  logAuditAccess,
} from "@/lib/autism-intake-storage";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    // Secure authentication extraction (Authorization Bearer or Header preferred)
    const authHeader = req.headers.get("authorization");
    let token: string | null = null;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7).trim();
    } else if (req.headers.get("x-ridoh-staff-token")) {
      token = req.headers.get("x-ridoh-staff-token");
    } else if (req.headers.get("x-staff-token")) {
      token = req.headers.get("x-staff-token");
    } else if (searchParams.get("token")) {
      // Fallback for direct browser access, though headers are strongly recommended
      token = searchParams.get("token");
    }

    const staffSecret = process.env.STAFF_INTAKE_TOKEN || "RIDOH-STAFF-SECURE-2026";

    // Timing-safe authorization check
    if (!token || !secureTimingSafeCompare(token, staffSecret)) {
      await logAuditAccess({
        action: "STAFF_UNAUTHORIZED_ACCESS_ATTEMPT",
        actor: "UNAUTHENTICATED",
        status: "DENIED",
        clientIp,
      });

      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized. Valid staff authentication credentials required.",
        },
        {
          status: 401,
          headers: {
            "WWW-Authenticate": 'Bearer realm="RIDOH Clinical Staff Portal"',
          },
        }
      );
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
    console.error("Staff API error:", err?.message || "Unknown error");
    return NextResponse.json(
      { success: false, message: "Internal server error occurred." },
      { status: 500 }
    );
  }
}
