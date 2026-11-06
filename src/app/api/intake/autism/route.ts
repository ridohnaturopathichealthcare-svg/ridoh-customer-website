import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { AutismIntakeData, IntakeSubmissionResult } from "@/lib/autism-intake-types";
import {
  generateIntakeReference,
  generateDownloadToken,
  saveIntakeRecord,
  getIntakeDir,
  getAttachmentsDir,
} from "@/lib/autism-intake-storage";
import { generateIntakeDocx } from "@/lib/generate-intake-docx";
import { generateIntakePdf } from "@/lib/generate-intake-pdf";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let data: AutismIntakeData;
    const uploadedAttachments: {
      originalName: string;
      savedName: string;
      size: number;
      mimeType: string;
    }[] = [];

    const intakeId = generateIntakeReference();
    const downloadToken = generateDownloadToken();
    const intakeDir = getIntakeDir(intakeId);
    const attachmentsDir = getAttachmentsDir(intakeId);

    // Create directories
    if (!fs.existsSync(attachmentsDir)) {
      fs.mkdirSync(attachmentsDir, { recursive: true });
    }

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const rawJson = formData.get("data");

      if (!rawJson || typeof rawJson !== "string") {
        return NextResponse.json(
          { success: false, message: "Missing intake form payload", code: "INVALID_PAYLOAD" },
          { status: 400 }
        );
      }

      data = JSON.parse(rawJson) as AutismIntakeData;

      // Handle attached files
      const files = formData.getAll("files") as File[];
      for (const file of files) {
        if (file && typeof file.name === "string" && file.size > 0) {
          // File size limit: 15MB
          if (file.size > 15 * 1024 * 1024) {
            continue; // Skip oversized files
          }

          const originalName = path.basename(file.name);
          const sanitizedOriginalName = originalName.replace(/[^A-Za-z0-9._-]/g, "_");
          const savedName = `${Date.now()}-${sanitizedOriginalName}`;
          const filePath = path.join(attachmentsDir, savedName);

          const bytes = await file.arrayBuffer();
          fs.writeFileSync(filePath, Buffer.from(bytes));

          uploadedAttachments.push({
            originalName,
            savedName,
            size: file.size,
            mimeType: file.type || "application/octet-stream",
          });
        }
      }
    } else {
      // JSON submission (without binary files or pre-encoded)
      data = (await req.json()) as AutismIntakeData;
    }

    // Server-side validation
    const errors: Record<string, string> = {};
    if (!data.parentFullName || data.parentFullName.trim().length < 2) {
      errors.parentFullName = "Parent / Guardian full name is required.";
    }
    if (!data.whatsappNumber || data.whatsappNumber.trim().length < 6) {
      errors.whatsappNumber = "WhatsApp phone number is required.";
    }
    if (!data.childFullName || data.childFullName.trim().length < 2) {
      errors.childFullName = "Child's full name is required.";
    }
    if (!data.dateOfBirth) {
      errors.dateOfBirth = "Child's date of birth is required.";
    }
    if (!data.termsAcknowledged) {
      errors.termsAcknowledged = "You must acknowledge program terms and medical notice.";
    }
    if (!data.typedSignature || data.typedSignature.trim().length < 2) {
      errors.typedSignature = "Typed confirmation signature is required.";
    }

    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Please complete all mandatory required fields.",
          code: "VALIDATION_ERROR",
          errors,
        },
        { status: 400 }
      );
    }

    // Attach system metadata
    data.intakeId = intakeId;
    data.submittedAt = new Date().toISOString();
    data.submissionDateFormatted = new Date().toLocaleString("en-GB", {
      timeZone: "Africa/Lagos",
    });
    data.attachmentsList = uploadedAttachments;

    // 1. Generate DOCX
    const docxBuffer = await generateIntakeDocx(data);
    const docxPath = path.join(intakeDir, `${intakeId}-intake.docx`);
    fs.writeFileSync(docxPath, docxBuffer);

    // 2. Generate PDF
    const pdfBuffer = await generateIntakePdf(data);
    const pdfPath = path.join(intakeDir, `${intakeId}-intake.pdf`);
    fs.writeFileSync(pdfPath, pdfBuffer);

    // 3. Save structured metadata record
    await saveIntakeRecord(intakeId, data, downloadToken);

    const docxUrl = `/api/intake/download?id=${intakeId}&token=${downloadToken}&format=docx`;
    const pdfUrl = `/api/intake/download?id=${intakeId}&token=${downloadToken}&format=pdf`;

    const result: IntakeSubmissionResult = {
      success: true,
      intakeId,
      downloadToken,
      message:
        "Your comprehensive intake has been recorded and your formal intake documents have been automatically generated.",
      docxUrl,
      pdfUrl,
    };

    return NextResponse.json(result, { status: 200 });
  } catch (err: any) {
    console.error("Autism Intake Submission Error:", err);
    return NextResponse.json(
      {
        success: false,
        message: "An internal server error occurred while processing the intake submission.",
        code: "SERVER_ERROR",
      },
      { status: 500 }
    );
  }
}
