import { NextRequest, NextResponse } from "next/server";
import path from "path";
import {
  verifyIntakeAccess,
  getIntakeRecord,
  getIntakeFile,
  sanitizeIntakeId,
  logAuditAccess,
} from "@/lib/autism-intake-storage";
import {
  resolveIndividualCrmActor,
  verifyScopedDownloadTicket,
} from "@/lib/crm-auth";
import { getCrmUserById, listAppointments } from "@/lib/crm-storage";
import { generateIntakePdf } from "@/lib/generate-intake-pdf";
import { generateIntakeDocx } from "@/lib/generate-intake-docx";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const format = searchParams.get("format") || "pdf";
    const attachmentName = searchParams.get("file");
    const forceDownload =
      searchParams.get("download") === "true" ||
      searchParams.get("download") === "1";

    // Token can come from Authorization Bearer header, custom header, or query param
    const authHeader = req.headers.get("authorization");
    let token = searchParams.get("token");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7).trim();
    } else if (req.headers.get("x-ridoh-staff-token")) {
      token = req.headers.get("x-ridoh-staff-token");
    } else if (req.headers.get("x-staff-token")) {
      token = req.headers.get("x-staff-token");
    }

    const staffTicket = searchParams.get("staffTicket") || req.headers.get("x-staff-ticket");
    const sessionCookie = req.cookies.get("ridoh_staff_session")?.value;

    if (!id) {
      return new NextResponse("Missing intake reference ID.", {
        status: 400,
        headers: { "Content-Type": "text/plain" },
      });
    }

    const sanitizedId = sanitizeIntakeId(id);

    // 1. Check role-bound, record-scoped HMAC ticket (rtkt_...) or individual CRM session first
    let access: {
      authorized: boolean;
      role?: "STAFF" | "PARENT";
      reason?: string;
    } = { authorized: false };

    if (staffTicket && staffTicket.startsWith("rtkt_")) {
      const scoped = verifyScopedDownloadTicket(sanitizedId, staffTicket);
      if (scoped.valid && scoped.actorUserId && scoped.role) {
        const user = await getCrmUserById(scoped.actorUserId);
        if (user && user.isActive && !user.revokedAt) {
          if (scoped.role === "DOCTOR") {
            const assignedApts = await listAppointments({
              assignedDoctorId: user.userId,
              customerReference: sanitizedId,
            });
            if (assignedApts.length > 0) {
              access = { authorized: true, role: "STAFF" };
            } else {
              access = { authorized: false, reason: "UNASSIGNED_DOCTOR" };
            }
          } else if (scoped.role === "CLINICAL_COORDINATOR") {
            access = { authorized: true, role: "STAFF" };
          } else {
            access = { authorized: false, reason: "FORBIDDEN_ROLE" };
          }
        } else {
          access = { authorized: false, reason: "ACCOUNT_REVOKED" };
        }
      }
    }

    if (!access.authorized && !access.reason) {
      const individual = await resolveIndividualCrmActor(req);
      if (individual.actor) {
        if (individual.actor.role === "DOCTOR") {
          const assignedApts = await listAppointments({
            assignedDoctorId: individual.actor.userId,
            customerReference: sanitizedId,
          });
          if (assignedApts.length > 0) {
            access = { authorized: true, role: "STAFF" };
          } else {
            access = { authorized: false, reason: "UNASSIGNED_DOCTOR" };
          }
        } else if (individual.actor.role === "CLINICAL_COORDINATOR") {
          access = { authorized: true, role: "STAFF" };
        } else {
          access = { authorized: false, reason: "FORBIDDEN_ROLE" };
        }
      }
    }

    // 2. Fallback to existing Parent Token, Legacy Staff Secret, HMAC Staff Ticket, or Staff Session Cookie
    if (!access.authorized && !access.reason) {
      access = await verifyIntakeAccess(sanitizedId, token, staffTicket, sessionCookie);
    }

    if (!access.authorized) {
      await logAuditAccess({
        intakeId: sanitizedId,
        action: `DOWNLOAD_DENIED_${access.reason || "UNKNOWN"}_${format.toUpperCase()}`,
        actor: "UNAUTHENTICATED",
        status: "DENIED",
        clientIp,
      });

      if (
        access.reason === "UNASSIGNED_DOCTOR" ||
        access.reason === "FORBIDDEN_ROLE" ||
        access.reason === "ACCOUNT_REVOKED"
      ) {
        return new NextResponse(
          "Forbidden: You do not have clinical authorization to download documents for this patient record.",
          {
            status: 403,
            headers: {
              "Content-Type": "text/plain",
              "Referrer-Policy": "no-referrer",
            },
          }
        );
      }

      if (access.reason === "TOKEN_REVOKED") {
        return new NextResponse(
          "Access Denied: This download link has been revoked for security reasons. Please contact your RIDOH case coordinator for a reissued access link.",
          {
            status: 403,
            headers: {
              "Content-Type": "text/plain",
              "Referrer-Policy": "no-referrer",
            },
          }
        );
      }

      if (access.reason === "TOKEN_EXPIRED") {
        return new NextResponse(
          "Access Expired: This document download link has expired (links are valid for 7 days). Please contact your RIDOH clinical coordinator to re-issue your download access.",
          {
            status: 410,
            headers: {
              "Content-Type": "text/plain",
              "Referrer-Policy": "no-referrer",
            },
          }
        );
      }

      if (access.reason === "STAFF_AUTH_NOT_CONFIGURED") {
        return new NextResponse(
          "Server Configuration Error: Staff authentication is not configured on this server.",
          {
            status: 503,
            headers: { "Content-Type": "text/plain" },
          }
        );
      }

      return new NextResponse(
        "Unauthorized: Invalid, missing, or unauthorized access credentials. Ensure you are using the correct reference link.",
        {
          status: 401,
          headers: {
            "Content-Type": "text/plain",
            "Referrer-Policy": "no-referrer",
            "WWW-Authenticate": 'Bearer error="invalid_token"',
          },
        }
      );
    }

    // Determine target file
    let targetFileName = "";
    let downloadDisplayName = "";
    let contentType = "application/octet-stream";
    let isInline = false;

    if (format === "docx") {
      targetFileName = `${sanitizedId}-intake.docx`;
      downloadDisplayName = `${sanitizedId}-RIDOH-Autism-Intake.docx`;
      contentType =
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    } else if (format === "pdf") {
      targetFileName = `${sanitizedId}-intake.pdf`;
      downloadDisplayName = `${sanitizedId}-RIDOH-Autism-Intake.pdf`;
      contentType = "application/pdf";
      isInline = true;
    } else if (format === "attachment" && attachmentName) {
      const safeAttachmentName = path.basename(attachmentName);
      targetFileName = safeAttachmentName;
      downloadDisplayName = safeAttachmentName;
    } else {
      return new NextResponse("Invalid format requested.", {
        status: 400,
        headers: { "Content-Type": "text/plain" },
      });
    }

    // 1. On-Demand Lightweight Document Generation (PDF / DOCX) from structured answers
    let fileResult: { buffer: Buffer; mimeType: string } | null = null;

    if (format === "pdf" || format === "docx") {
      const record = await getIntakeRecord(sanitizedId);
      if (record && record.data) {
        const recordData = {
          ...record.data,
          intakeId: record.intakeId || sanitizedId,
          submissionDateFormatted:
            record.data.submissionDateFormatted ||
            new Date(record.createdAt).toLocaleString("en-GB", {
              timeZone: "Africa/Lagos",
            }),
        };

        if (format === "pdf") {
          const pdfBuffer = await generateIntakePdf(recordData);
          fileResult = { buffer: pdfBuffer, mimeType: "application/pdf" };
        } else {
          const docxBuffer = await generateIntakeDocx(recordData);
          fileResult = {
            buffer: docxBuffer,
            mimeType:
              "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          };
        }
      }
    }

    // 2. Fallback / Supporting Attachment Retrieval from persistent storage
    if (!fileResult) {
      fileResult = await getIntakeFile(sanitizedId, targetFileName);
    }

    if (!fileResult) {
      return new NextResponse("Requested document was not found in storage.", {
        status: 404,
        headers: { "Content-Type": "text/plain" },
      });
    }

    // Audit log successful download
    await logAuditAccess({
      intakeId: sanitizedId,
      action: `DOCUMENT_DOWNLOAD_${format.toUpperCase()}`,
      actor: access.role || "PARENT",
      status: "SUCCESS",
      clientIp,
    });

    const disposition =
      isInline && !forceDownload
        ? `inline; filename="${downloadDisplayName}"`
        : `attachment; filename="${downloadDisplayName}"`;

    return new NextResponse(new Uint8Array(fileResult.buffer), {
      status: 200,
      headers: {
        "Content-Type": fileResult.mimeType || contentType,
        "Content-Disposition": disposition,
        "Content-Length": String(fileResult.buffer.length),
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Cache-Control": "private, no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    });
  } catch (err: any) {
    console.error("Intake download error:", err?.message || "Unknown error");
    return new NextResponse("Internal server error while retrieving document.", {
      status: 500,
      headers: { "Content-Type": "text/plain" },
    });
  }
}
