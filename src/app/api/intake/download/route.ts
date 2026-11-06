import { NextRequest, NextResponse } from "next/server";
import path from "path";
import {
  verifyIntakeAccess,
  getIntakeFile,
  sanitizeIntakeId,
  logAuditAccess,
} from "@/lib/autism-intake-storage";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const format = searchParams.get("format") || "pdf";
    const attachmentName = searchParams.get("file");

    // Token can come from Authorization Bearer header, custom header, or query param
    const authHeader = req.headers.get("authorization");
    let token = searchParams.get("token");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7).trim();
    } else if (req.headers.get("x-staff-token")) {
      token = req.headers.get("x-staff-token");
    }

    const staffTicket = searchParams.get("staffTicket") || req.headers.get("x-staff-ticket");

    if (!id) {
      return new NextResponse("Missing intake reference ID.", { status: 400 });
    }

    const sanitizedId = sanitizeIntakeId(id);

    // Verify access permission (Parent Token, Staff Secret, or HMAC Staff Ticket)
    const access = await verifyIntakeAccess(sanitizedId, token, staffTicket);
    if (!access.authorized) {
      await logAuditAccess({
        intakeId: sanitizedId,
        action: `DOWNLOAD_ATTEMPT_DENIED_${format.toUpperCase()}`,
        actor: "UNAUTHENTICATED",
        status: "DENIED",
        clientIp,
      });

      return new NextResponse(
        "Unauthorized. Invalid, missing, or expired access credentials.",
        {
          status: 401,
          headers: {
            "Content-Type": "text/plain",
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
      return new NextResponse("Invalid format requested.", { status: 400 });
    }

    // Fetch file from persistent storage
    const fileResult = await getIntakeFile(sanitizedId, targetFileName);
    if (!fileResult) {
      return new NextResponse("Requested document was not found in storage.", {
        status: 404,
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

    const disposition = isInline
      ? `inline; filename="${downloadDisplayName}"`
      : `attachment; filename="${downloadDisplayName}"`;

    return new NextResponse(new Uint8Array(fileResult.buffer), {
      status: 200,
      headers: {
        "Content-Type": fileResult.mimeType || contentType,
        "Content-Disposition": disposition,
        "Content-Length": String(fileResult.buffer.length),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    });
  } catch (err: any) {
    console.error("Intake download error:", err?.message || "Unknown error");
    return new NextResponse("Internal server error while retrieving document.", {
      status: 500,
    });
  }
}
