import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { verifyIntakeAccess, getIntakeDir, getAttachmentsDir } from "@/lib/autism-intake-storage";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const token = searchParams.get("token");
    const format = searchParams.get("format") || "pdf";
    const attachmentName = searchParams.get("file");

    if (!id) {
      return new NextResponse("Missing intake ID", { status: 400 });
    }

    const sanitizedId = id.replace(/[^A-Za-z0-9_-]/g, "");

    // Verify authentication token (either parent token or staff token)
    const isAuthorized = verifyIntakeAccess(sanitizedId, token);
    if (!isAuthorized) {
      return new NextResponse("Unauthorized. Invalid or missing access token.", { status: 401 });
    }

    const intakeDir = getIntakeDir(sanitizedId);

    if (format === "docx") {
      const filePath = path.join(intakeDir, `${sanitizedId}-intake.docx`);
      if (!fs.existsSync(filePath)) {
        return new NextResponse("DOCX document not found", { status: 404 });
      }

      const fileBuffer = fs.readFileSync(filePath);
      return new NextResponse(fileBuffer, {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename="${sanitizedId}-RIDOH-Autism-Intake.docx"`,
        },
      });
    }

    if (format === "pdf") {
      const filePath = path.join(intakeDir, `${sanitizedId}-intake.pdf`);
      if (!fs.existsSync(filePath)) {
        return new NextResponse("PDF document not found", { status: 404 });
      }

      const fileBuffer = fs.readFileSync(filePath);
      return new NextResponse(fileBuffer, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `inline; filename="${sanitizedId}-RIDOH-Autism-Intake.pdf"`,
        },
      });
    }

    if (format === "attachment" && attachmentName) {
      const sanitizedFilename = path.basename(attachmentName);
      const filePath = path.join(getAttachmentsDir(sanitizedId), sanitizedFilename);

      if (!fs.existsSync(filePath)) {
        return new NextResponse("Attachment file not found", { status: 404 });
      }

      const fileBuffer = fs.readFileSync(filePath);
      return new NextResponse(fileBuffer, {
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Disposition": `attachment; filename="${sanitizedFilename}"`,
        },
      });
    }

    return new NextResponse("Invalid format requested", { status: 400 });
  } catch (err: any) {
    console.error("Intake download error:", err);
    return new NextResponse("Internal server error", { status: 500 });
  }
}
