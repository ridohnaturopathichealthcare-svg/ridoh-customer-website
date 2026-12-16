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
import { createPilotCase, isAssessmentPilotEnabled } from "@/lib/assessment-pilot";
import { savePilotCase } from "@/lib/assessment-pilot-storage";
import {
  sendIntakeNotificationEmail,
  sendCustomerAcknowledgementEmail,
} from "@/lib/email-notifications";
import { onboardSubmittedAssessmentToCrm } from "@/lib/crm-automation-engine";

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
    const validatedFilesToPersist: {
      originalName: string;
      safeStorageName: string;
      fileBuffer: Buffer;
      detectedType: string;
      size: number;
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

      // Validate attached files in memory before persisting anything (avoids orphaned uploads)
      const files = formData.getAll("files") as File[];
      let totalBatchSize = 0;

      for (const file of files) {
        if (file && typeof file.name === "string" && file.size > 0) {
          totalBatchSize += file.size;
          if (totalBatchSize > MAX_BATCH_SIZE) {
            return NextResponse.json(
              {
                success: false,
                message: "Total upload batch size exceeds the 4.5MB limit.",
                code: "BATCH_TOO_LARGE",
              },
              { status: 400 }
            );
          }

          const arrayBuffer = await file.arrayBuffer();
          const fileBuffer = Buffer.from(arrayBuffer);

          // Deep binary validation (magic numbers, extension, safe name, embedded script/PDF active-content scans)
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

          validatedFilesToPersist.push({
            originalName: validation.sanitizedOriginalName!,
            safeStorageName: validation.safeStorageName!,
            fileBuffer,
            detectedType: validation.detectedType!,
            size: file.size,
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

    const rawEmail = (data.emailAddress || "").trim();
    const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    if (!rawEmail || /[\r\n,;<>]/.test(rawEmail) || !emailRegex.test(rawEmail)) {
      errors.emailAddress = "Please provide a valid email address for submission confirmation.";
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

    // Persist validated attachments ONLY after all mandatory intake fields pass validation
    for (const item of validatedFilesToPersist) {
      await saveIntakeFile(
        intakeId,
        item.safeStorageName,
        item.fileBuffer,
        item.detectedType
      );

      uploadedAttachments.push({
        originalName: item.originalName,
        savedName: item.safeStorageName,
        size: item.size,
        mimeType: item.detectedType,
      });
    }

    // Attach system metadata
    data.emailAddress = rawEmail;
    data.intakeId = intakeId;
    data.submittedAt = new Date().toISOString();
    data.submissionDateFormatted = new Date().toLocaleString("en-GB", {
      timeZone: "Africa/Lagos",
    });
    data.attachmentsList = uploadedAttachments;

    // 1. Save structured metadata record in authoritative persistent storage (Supabase)
    // Lightweight PDFs are generated on demand when authorised staff clicks Download PDF.
    const storageTarget = await saveIntakeRecord(intakeId, data, downloadToken, DEFAULT_PARENT_TOKEN_EXPIRY_DAYS);

    if (
      storageTarget === "local" &&
      rawEmail === "assessment-pilot@example.invalid" &&
      isAssessmentPilotEnabled(process.env.NODE_ENV, process.env.RIDOH_ASSESSMENT_PILOT)
    ) {
      try {
        await savePilotCase(process.env.RIDOH_ASSESSMENT_PILOT_DIR, createPilotCase(intakeId));
      } catch {
        console.error("[Assessment Pilot] Unable to write local pilot artifacts.");
      }
    }

    // 2. Audit log submission
    await logAuditAccess({
      intakeId,
      action: "INTAKE_SUBMISSION_COMPLETED",
      actor: "PARENT",
      status: "SUCCESS",
      clientIp,
    });

    // 2b. Automatically onboard patient journey & create pending consultation slot
    //     for Admin Staff to set final date/time and confirm (non-blocking)
    await onboardSubmittedAssessmentToCrm(intakeId, data).catch((err) => {
      console.error("[CRM Onboarding] Non-blocking auto-consultation error:", err?.message || err);
    });

    // 3. Send two-way privacy-safe Gmail notifications AFTER submission is securely saved:
    //    (a) Internal zero-PII alert to ridohnaturopathichealthcare@gmail.com directing staff to Protected Staff Portal
    //    (b) Automatic customer acknowledgement email with full clinic address & contact numbers
    const siteOrigin = new URL(req.url).origin;
    await Promise.all([
      sendIntakeNotificationEmail({
        reference: intakeId,
        submissionDate: data.submissionDateFormatted,
        notificationType: "CLINICAL",
        siteOrigin,
      }),
      sendCustomerAcknowledgementEmail({
        customerEmail: data.emailAddress,
        reference: intakeId,
        submissionDate: data.submissionDateFormatted,
      }),
    ]).catch((err) => {
      console.error("[Email Notification] Non-blocking notification error:", err?.message || err);
    });

    const result: IntakeSubmissionResult = {
      success: true,
      intakeId,
      message:
        "Your clinical assessment has been securely submitted and recorded. Our clinical care team will review your submission and follow up with you shortly.",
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
