import { google } from "googleapis";
import { CustomerRegistrationPayload, SubmissionResponse } from "./types";
import { isLocalIsolationActive } from "./supabase-storage";

// In-memory cache for recent submissions to prevent duplicate clicks/submissions
const recentSubmissions = new Map<string, number>();
const DUPLICATE_WINDOW_MS = 60 * 1000; // 60 seconds

function cleanRecentSubmissions() {
  const now = Date.now();
  recentSubmissions.forEach((timestamp, key) => {
    if (now - timestamp > DUPLICATE_WINDOW_MS) {
      recentSubmissions.delete(key);
    }
  });
}

export function parsePrivateKey(rawKey: string | undefined): string | undefined {
  if (!rawKey) return undefined;
  let key = rawKey.trim();

  // 1. If user accidentally pasted the entire service-account JSON into the variable:
  if (key.startsWith("{") && key.includes('"private_key"')) {
    try {
      const json = JSON.parse(key);
      if (json.private_key) {
        key = String(json.private_key).trim();
      }
    } catch {}
  }

  // 2. Normalize escaped newlines
  key = key.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").trim();

  // 3. Extract the PEM block between -----BEGIN ...----- and -----END ...-----
  // This automatically ignores surrounding JSON properties, quotes, commas, BOM, or trailing junk
  const pemMatch = key.match(/-----BEGIN [^-]+-----[\s\S]+?-----END [^-]+-----/);
  if (pemMatch) {
    return pemMatch[0].trim();
  }

  // 4. Fallback: If user pasted only the raw base64 body without the BEGIN/END headers:
  const cleanBase64 = key.replace(/[\s"'\\]+/g, "");
  if (/^[A-Za-z0-9+/=]{200,}$/.test(cleanBase64)) {
    const chunked = cleanBase64.match(/.{1,64}/g)?.join("\n");
    return `-----BEGIN PRIVATE KEY-----\n${chunked}\n-----END PRIVATE KEY-----`;
  }

  console.error(
    `[GoogleSheets Auth Diagnostic] Private key failed PEM extraction. Length: ${rawKey.length}`
  );
  return undefined;
}

export function generateRegistrationReference(): string {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `RID-REG-${dateStr}-${randomPart}`;
}

export function validatePayload(payload: CustomerRegistrationPayload): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  if (!payload.fullName || payload.fullName.trim().length < 3) {
    errors.fullName = "Please enter your full name (at least 3 characters).";
  }

  const phoneRegex = /^[+0-9\s\-()]{8,20}$/;
  if (!payload.phone || !phoneRegex.test(payload.phone.trim())) {
    errors.phone = "Please enter a valid phone number (at least 8 digits).";
  }

  const rawEmail = (payload.email || "").trim();
  const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
  if (!rawEmail || /[\r\n,;<>]/.test(rawEmail) || !emailRegex.test(rawEmail)) {
    errors.email = "Please provide a valid email address for confirmation.";
  }

  if (!payload.location || payload.location.trim().length < 2) {
    errors.location = "Please enter your city, state or general location.";
  }

  if (!payload.interest) {
    errors.interest = "Please select a service or programme of interest.";
  }

  if (!payload.enquiryType) {
    errors.enquiryType = "Please select the nature of your enquiry.";
  }

  if (!payload.consent) {
    errors.consent = "You must accept the privacy notice and consent to continue.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export async function recordRegistrationToGoogleSheets(
  payload: CustomerRegistrationPayload
): Promise<SubmissionResponse> {
  // 1. Anti-spam honeypot check
  if (payload.honeypot && payload.honeypot.trim().length > 0) {
    return {
      success: false,
      message: "Spam submission rejected.",
      code: "SPAM_DETECTED",
    };
  }

  // 2. Server-side validation
  const validation = validatePayload(payload);
  if (!validation.valid) {
    return {
      success: false,
      message: "Validation failed. Please correct the highlighted errors.",
      code: "VALIDATION_ERROR",
      details: validation.errors,
    };
  }

  // 3. Deduplication check
  cleanRecentSubmissions();
  const dedupKey = `${payload.phone.replace(/\D/g, "")}_${payload.interest}_${payload.enquiryType}`;
  if (recentSubmissions.has(dedupKey)) {
    return {
      success: false,
      message: "A submission with these details was just received. Please wait before submitting again.",
      code: "DUPLICATE_SUBMISSION",
    };
  }

  const reference = generateRegistrationReference();
  const now = new Date();
  const submittedAt = now.toISOString();
  const formattedDate = now.toLocaleString("en-GB", { timeZone: "Africa/Lagos" });

  // Prevent local development / Test Mode runs from writing synthetic data to live Google Sheets
  if (isLocalIsolationActive()) {
    return {
      success: true,
      reference,
      submittedAt,
      message:
        "Registration recorded in isolated local test mode (live Google Sheets integration is disabled).",
      code: "LOCAL_TEST_SIMULATED",
    };
  }

  // 4. Check for Google Sheets credentials
  const serviceEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawPrivateKey = process.env.GOOGLE_PRIVATE_KEY;
  const privateKey = parsePrivateKey(rawPrivateKey);
  const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID;
  const sheetName = process.env.GOOGLE_SHEET_NAME || "Enquiries";
  const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL;

  // Safe Diagnostics: check presence of each required item without exposing secret contents
  const missingItems: string[] = [];
  const detectedItems: string[] = [];

  if (serviceEmail && serviceEmail.trim().length > 0) {
    detectedItems.push("GOOGLE_SERVICE_ACCOUNT_EMAIL");
  } else {
    missingItems.push("GOOGLE_SERVICE_ACCOUNT_EMAIL");
  }

  if (spreadsheetId && spreadsheetId.trim().length > 0) {
    detectedItems.push("GOOGLE_SPREADSHEET_ID");
  } else {
    missingItems.push("GOOGLE_SPREADSHEET_ID");
  }

  if (rawPrivateKey && rawPrivateKey.trim().length > 0) {
    detectedItems.push("GOOGLE_PRIVATE_KEY");
  } else {
    missingItems.push("GOOGLE_PRIVATE_KEY");
  }

  console.log(
    `[GoogleSheets Diagnostic] Runtime Env Check -> Detected: [${detectedItems.join(", ")}], ` +
    `Missing: [${missingItems.join(", ") || "None"}], ` +
    `KeyLength: ${rawPrivateKey ? rawPrivateKey.length : 0}, ` +
    `KeyParsedValid: ${Boolean(privateKey)}, ` +
    `SheetTab: "${sheetName}"`
  );

  // Strictly exclude free-text clinical concerns (concernsSummary) and any medical fields from Google Sheets
  const clinicalNotesIndicator =
    payload.concernsSummary && payload.concernsSummary.trim().length > 0
      ? "[Omitted — Clinical Privacy Policy]"
      : "None";

  const rowValues = [
    reference,
    submittedAt,
    formattedDate,
    payload.fullName.trim(),
    payload.phone.trim(),
    payload.whatsapp?.trim() || "",
    payload.email?.trim() || "",
    payload.location.trim(),
    payload.customerType || "New Customer",
    payload.interest,
    payload.enquiryType,
    payload.preferredContact || "Phone Call",
    payload.referralSource || "Not specified",
    payload.consent ? "Yes" : "No",
    clinicalNotesIndicator,
    payload.consultationFormat?.trim() || "",
    payload.preferredClinic?.trim() || "",
    payload.preferredTimeframe?.trim() || "",
  ];

  const sanitizedWebhookPayload = {
    reference,
    submittedAt,
    formattedDate,
    fullName: payload.fullName.trim(),
    phone: payload.phone.trim(),
    whatsapp: payload.whatsapp?.trim() || "",
    email: payload.email?.trim() || "",
    location: payload.location.trim(),
    customerType: payload.customerType || "New Customer",
    interest: payload.interest,
    enquiryType: payload.enquiryType,
    preferredContact: payload.preferredContact || "Phone Call",
    referralSource: payload.referralSource || "Not specified",
    consent: Boolean(payload.consent),
    clinicalNotesStatus: clinicalNotesIndicator,
    consultationFormat: payload.consultationFormat?.trim() || "",
    preferredClinic: payload.preferredClinic?.trim() || "",
    preferredTimeframe: payload.preferredTimeframe?.trim() || "",
  };

  // Path A: Google Apps Script Webhook (if configured)
  if (webhookUrl) {
    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sanitizedWebhookPayload),
      });

      if (!response.ok) {
        throw new Error(`Webhook returned status ${response.status}`);
      }

      recentSubmissions.set(dedupKey, Date.now());
      return {
        success: true,
        reference,
        submittedAt,
        message: "Your enquiry has been successfully recorded. A RIDOH representative will reach out shortly.",
      };
    } catch (err: any) {
      console.error("Google Sheets Webhook Error:", err.message);
      return {
        success: false,
        message: "Failed to record enquiry to Google Sheets webhook.",
        code: "WEBHOOK_ERROR",
      };
    }
  }

  // Path B: Official Google Sheets API via Service Account
  if (serviceEmail && privateKey && spreadsheetId) {
    try {
      const auth = new google.auth.JWT({
        email: serviceEmail,
        key: privateKey,
        scopes: ["https://www.googleapis.com/auth/spreadsheets"],
      });

      const sheets = google.sheets({ version: "v4", auth });

      await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: `${sheetName}!A:R`,
        valueInputOption: "RAW",
        requestBody: {
          values: [rowValues],
        },
      });

      recentSubmissions.set(dedupKey, Date.now());
      return {
        success: true,
        reference,
        submittedAt,
        message: "Your enquiry has been successfully recorded. A RIDOH representative will contact you through your preferred channel.",
      };
    } catch (err: any) {
      console.error("Google Sheets API Write Error:", err.message);
      return {
        success: false,
        message: "Server encountered an error saving to the Google Spreadsheet. Please contact our support line directly.",
        code: "SHEETS_API_ERROR",
      };
    }
  }

  // Path C: Configuration is missing or format is invalid
  // Specific Error 1: Private key is set in environment, but its format was rejected by parsePrivateKey
  if (serviceEmail && spreadsheetId && rawPrivateKey && !privateKey) {
    return {
      success: false,
      message:
        "Google Sheets private key was detected in environment variables, but failed PEM format validation. Ensure standard BEGIN/END PRIVATE KEY markers are present.",
      code: "INVALID_PRIVATE_KEY_FORMAT",
      details: {
        rawKeyLength: String(rawPrivateKey.length),
        hasBeginMarker: String(rawPrivateKey.includes("BEGIN")),
        hasEndMarker: String(rawPrivateKey.includes("END")),
        detectedItems: detectedItems.join(", "),
        generatedReference: reference,
      },
    };
  }

  // Specific Error 2: One or more environment variables are missing from serverless runtime
  return {
    success: false,
    message: `Google Sheets integration is awaiting deployment environment variables in runtime. Missing: ${missingItems.join(", ")}.`,
    code: "MISSING_CONFIGURATION",
    details: {
      missing: missingItems.join(", "),
      detected: detectedItems.join(", ") || "None",
      generatedReference: reference,
    },
  };
}
