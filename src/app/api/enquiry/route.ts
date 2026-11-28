import { NextRequest, NextResponse } from "next/server";
import { recordRegistrationToGoogleSheets } from "@/lib/google-sheets";
import { CustomerRegistrationPayload } from "@/lib/types";
import { sendIntakeNotificationEmail } from "@/lib/email-notifications";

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

    // Send privacy-safe Gmail notification ONLY after submission is successfully saved
    const siteOrigin = new URL(req.url).origin;
    await sendIntakeNotificationEmail({
      customerName: body.fullName,
      programme: body.interest || "Doctor Consultation Request",
      reference: result.reference || "RID-REG",
      submissionDate: result.submittedAt
        ? new Date(result.submittedAt).toLocaleString("en-GB", { timeZone: "Africa/Lagos" })
        : new Date().toLocaleString("en-GB", { timeZone: "Africa/Lagos" }),
      siteOrigin,
    }).catch(() => {});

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
