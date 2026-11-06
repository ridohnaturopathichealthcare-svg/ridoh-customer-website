import { NextRequest, NextResponse } from "next/server";
import { AutismIntakeData, IntakeSubmissionResult } from "@/lib/autism-intake-types";
import {
  generateIntakeReference,
  generateDownloadToken,
  saveIntakeRecord,
  saveIntakeFile,
  logAuditAccess,
  DEFAULT_PARENT_TOKEN_EXPIRY_DAYS,
} from "@/lib/autism-intake-storage";
import { validateUploadedFile, MAX_BATCH_SIZE } from "@/lib/upload-security";
import { generateIntakeDocx } from "@/lib/generate-intake-docx";
import { generateIntakePdf } from "@/lib/generate-intake-pdf";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;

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

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const rawJson = formData.get("data");

      if (!rawJson || typeof rawJson !== "string") {
        return NextResponse.json(
          { success: false, message: "Missing intake form payload", code: "INVALID_PAYLOAD" },
          { status: 400 }
        );
      }

      try {
        data = JSON.parse(rawJson) as AutismIntakeData;
      } catch {
        return NextResponse.json(
          { success: false, message: "Corrupted intake JSON payload", code: "INVALID_JSON" },
          { status: 400 }
        );
      }

      // Handle attached files with deep binary inspection
      const files = formData.getAll("files") as File[];
      let totalBatchSize = 0;

      for (const file of files) {
        if (file && typeof file.name === "string" && file.size > 0) {
          totalBatchSize += file.size;
          if (totalBatchSize > MAX_BATCH_SIZE) {
            return NextResponse.json(
              {
                success: false,
                message: "Total upload batch size exceeds the 30MB limit.",
                code: "BATCH_TOO_LARGE",
              },
              { status: 400 }
            );
          }

          const arrayBuffer = await file.arrayBuffer();
          const fileBuffer = Buffer.from(arrayBuffer);

          // Deep binary validation (magic numbers, extension, safe name, embedded script scans)
          const validation = validateUploadedFile(file.name, fileBuffer);
          if (!validation.valid) {
            return NextResponse.json(
              {
                success: false,
                message: `Attachment validation error for '${file.name}': ${validation.error}`,
                code: "FILE_VALIDATION_ERROR",
              },
              { status: 400 }
            );
          }

          // Save to persistent storage (throws on failure)
          await saveIntakeFile(
            intakeId,
            validation.safeStorageName!,
            fileBuffer,
            validation.detectedType!
          );

          uploadedAttachments.push({
            originalName: validation.sanitizedOriginalName!,
            savedName: validation.safeStorageName!,
            size: file.size,
            mimeType: validation.detectedType!,
          });
        }
      }
    } else {
      // JSON submission (without binary files or pre-encoded)
      data = (await req.json()) as AutismIntakeData;
    }

    // Server-side validation of mandatory fields
    const errors: Record<string, string> = {};

    if (
      !data.parentFullName ||
      data.parentFullName.trim().length < 2 ||
      !/[a-zA-ZÀ-ÿ]/.test(data.parentFullName) ||
      /[\[\]<>{};=*_]/.test(data.parentFullName)
    ) {
      errors.parentFullName = "Please enter a valid Parent / Guardian full name using letters.";
    }

    const rawPhone = (data.whatsappNumber || "").trim();
    const phoneDigits = rawPhone.replace(/\D/g, "");
    if (
      !rawPhone ||
      phoneDigits.length < 10 ||
      phoneDigits.length > 15 ||
      !/^[+0-9\s().-]+$/.test(rawPhone)
    ) {
      errors.whatsappNumber =
        "Please provide a complete WhatsApp number with country/area code (at least 10 digits).";
    }

    if (
      !data.childFullName ||
      data.childFullName.trim().length < 2 ||
      !/[a-zA-ZÀ-ÿ]/.test(data.childFullName) ||
      /[\[\]<>{};=*_]/.test(data.childFullName)
    ) {
      errors.childFullName = "Please enter a valid Child's full name using letters.";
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

    // Normalize phone number for consistent display and coordinator records
    if (phoneDigits.startsWith("0") && phoneDigits.length === 11) {
      data.whatsappNumber = `+234 ${phoneDigits.slice(1, 4)} ${phoneDigits.slice(4, 7)} ${phoneDigits.slice(7)}`;
    } else if (!rawPhone.startsWith("+") && phoneDigits.length === 10) {
      data.whatsappNumber = `+234 ${phoneDigits.slice(0, 3)} ${phoneDigits.slice(3, 6)} ${phoneDigits.slice(6)}`;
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
    await saveIntakeFile(
      intakeId,
      `${intakeId}-intake.docx`,
      docxBuffer,
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );

    // 2. Generate PDF
    const pdfBuffer = await generateIntakePdf(data);
    await saveIntakeFile(intakeId, `${intakeId}-intake.pdf`, pdfBuffer, "application/pdf");

    // 3. Save structured metadata record in persistent storage (7-day validity)
    await saveIntakeRecord(intakeId, data, downloadToken, DEFAULT_PARENT_TOKEN_EXPIRY_DAYS);

    // Audit log submission
    await logAuditAccess({
      intakeId,
      action: "INTAKE_SUBMISSION_COMPLETED",
      actor: "PARENT",
      status: "SUCCESS",
      clientIp,
    });

    const docxUrl = `/api/intake/download?id=${intakeId}&token=${downloadToken}&format=docx`;
    const pdfUrl = `/api/intake/download?id=${intakeId}&token=${downloadToken}&format=pdf`;

    const result: IntakeSubmissionResult = {
      success: true,
      intakeId,
      downloadToken,
      message:
        "Your comprehensive intake has been recorded and your formal intake documents have been automatically generated. Download links are valid for 7 days.",
      docxUrl,
      pdfUrl,
    };

    return NextResponse.json(result, { status: 200 });
  } catch (err: any) {
    // Log sanitized error without leaking customer or child medical data
    console.error("Autism Intake Submission Error:", err?.message || "Unknown error");
    return NextResponse.json(
      {
        success: false,
        message:
          "Storage system error: Unable to securely persist intake records. Your submission was not completed to prevent data loss. Please contact RIDOH support.",
        code: "PERSISTENT_STORAGE_ERROR",
        details: err?.message ? err.message : undefined,
      },
      { status: 500 }
    );
  }
}
