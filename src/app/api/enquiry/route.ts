import { NextRequest, NextResponse } from "next/server";
import { recordRegistrationToGoogleSheets } from "@/lib/google-sheets";
import { CustomerRegistrationPayload } from "@/lib/types";
import {
  sendIntakeNotificationEmail,
  sendCustomerAcknowledgementEmail,
} from "@/lib/email-notifications";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as CustomerRegistrationPayload;
    const result = await recordRegistrationToGoogleSheets(body);

    if (!result.success) {
      if (result.code === "VALIDATION_ERROR") {
        return NextResponse.json(result, { status: 400 });
      }
      if (result.code === "MISSING_CONFIGURATION") {
        // Return 503 or 422 with full transparency
        return NextResponse.json(result, { status: 503 });
      }
      return NextResponse.json(result, { status: 500 });
    }

    // Send two-way privacy-safe Gmail notifications ONLY after submission is successfully saved:
    // (a) Internal zero-PII alert to ridohnaturopathichealthcare@gmail.com (reference, date & /staff link only)
    // (b) Automatic customer acknowledgement email (if customer provided a valid email)
    const siteOrigin = new URL(req.url).origin;
    const formattedDate = result.submittedAt
      ? new Date(result.submittedAt).toLocaleString("en-GB", { timeZone: "Africa/Lagos" })
      : new Date().toLocaleString("en-GB", { timeZone: "Africa/Lagos" });

    await Promise.all([
      sendIntakeNotificationEmail({
        reference: result.reference || "RID-REG",
        submissionDate: formattedDate,
        notificationType: "GENERAL_ENQUIRY",
        siteOrigin,
      }),
      sendCustomerAcknowledgementEmail({
        customerEmail: body.email,
        reference: result.reference || "RID-REG",
        submissionDate: formattedDate,
      }),
    ]).catch(() => {});

    return NextResponse.json(result, { status: 200 });
  } catch (error: any) {
    console.error("API /api/enquiry Error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "An internal server error occurred while processing your request.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 }
    );
  }
}
