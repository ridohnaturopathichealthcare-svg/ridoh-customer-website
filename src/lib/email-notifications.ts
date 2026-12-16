import crypto from "crypto";
import { google } from "googleapis";
import {
  isSupabaseConfigured,
  isLocalIsolationActive,
  getEmailDeliveryRecordFromSupabase,
  upsertEmailDeliveryRecordInSupabase,
} from "./supabase-storage";

export type NotificationType = "CLINICAL" | "GENERAL_ENQUIRY";
export type NotificationDirection = "INTERNAL" | "CUSTOMER";

export interface IntakeNotificationPayload {
  reference: string;
  submissionDate: string;
  notificationType?: NotificationType;
  siteOrigin?: string;
  customerEmail?: string;
  // Optional legacy fields ignored in email output to enforce strict zero-PII notification policy
  customerName?: string;
  programme?: string;
}

export interface EmailNotificationResult {
  sent: boolean;
  provider?: "GMAIL_API" | "GMAIL_WEBHOOK" | "RESEND_API";
  messageId?: string;
  attempts?: number;
  persistedInDatabase?: boolean;
  reason?: string;
}

export interface TwoWayEmailNotificationResult {
  internalNotification: EmailNotificationResult;
  customerAcknowledgement: EmailNotificationResult;
}

const STRICT_SINGLE_EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const OFFICIAL_RIDOH_GMAIL = "ridohnaturopathichealthcare@gmail.com";

// Official contact block used in every customer acknowledgement email
export const OFFICIAL_CLINIC_NAME = "RIDOH Naturopathic Healthcare Center";
export const OFFICIAL_CLINIC_ADDRESS =
  "House 67, BH Street, Shagar Estate, Along Ayobo-Ipaja Road, Ipaja, Lagos State, Nigeria.";
export const OFFICIAL_CLINIC_PHONE = "+234 708 242 1144";
export const OFFICIAL_CLINIC_WEBSITE = "https://ridohhealthcare.com.ng";

export const MAX_EMAIL_ATTEMPTS = 3;
const RETRY_DELAY_MS = 400;
const IN_FLIGHT_LOCK_WINDOW_MS = 45 * 1000;

// Secondary local-dev fallback cache used ONLY when Supabase is not configured in unit tests
interface LocalDeliveryState {
  status: "PENDING" | "SENT" | "FAILED";
  attempts: number;
  messageId?: string;
  updatedAt: number;
}
const localDeliveryStateMap = new Map<string, LocalDeliveryState>();

export function buildDeliveryLogId(reference: string, direction: NotificationDirection): string {
  const safeRef = String(reference || "").replace(/[^A-Za-z0-9_-]/g, "");
  return `email_delivery_${direction}_${safeRef}`;
}

function parseMetaAttempts(meta: string): { attempts: number; messageId?: string } {
  const attMatch = String(meta || "").match(/att=(\d+)/);
  const msgMatch = String(meta || "").match(/msg=([^|]+)/);
  return {
    attempts: attMatch ? parseInt(attMatch[1], 10) : 0,
    messageId: msgMatch ? msgMatch[1] : undefined,
  };
}

export function resetEmailDedupCacheForTests(): void {
  localDeliveryStateMap.clear();
}

/**
 * Checks persistent Supabase delivery tracking (falling back to local map in non-Supabase tests).
 */
async function getPersistentDeliveryState(
  reference: string,
  direction: NotificationDirection
): Promise<LocalDeliveryState | null> {
  const logId = buildDeliveryLogId(reference, direction);

  if (isSupabaseConfigured()) {
    const sbRow = await getEmailDeliveryRecordFromSupabase(logId);
    if (!sbRow) return null;
    const parsed = parseMetaAttempts(sbRow.client_hash);
    return {
      status:
        sbRow.status === "SENT" || sbRow.status === "PENDING" || sbRow.status === "FAILED"
          ? sbRow.status
          : "FAILED",
      attempts: parsed.attempts || 1,
      messageId: parsed.messageId,
      updatedAt: sbRow.created_at ? Date.parse(sbRow.created_at) : Date.now(),
    };
  }

  return localDeliveryStateMap.get(logId) || null;
}

async function savePersistentDeliveryState(params: {
  reference: string;
  direction: NotificationDirection;
  status: "PENDING" | "SENT" | "FAILED";
  attempts: number;
  provider?: string;
  messageId?: string;
  errorCode?: string;
}): Promise<boolean> {
  const safeRef = String(params.reference || "").replace(/[^A-Za-z0-9_-]/g, "");
  const logId = buildDeliveryLogId(safeRef, params.direction);
  const now = Date.now();

  localDeliveryStateMap.set(logId, {
    status: params.status,
    attempts: params.attempts,
    messageId: params.messageId,
    updatedAt: now,
  });

  if (isSupabaseConfigured()) {
    const parts = [`att=${params.attempts}`];
    if (params.provider) parts.push(`prov=${params.provider}`);
    if (params.messageId) parts.push(`msg=${params.messageId}`);
    if (params.errorCode) parts.push(`err=${params.errorCode}`);

    return await upsertEmailDeliveryRecordInSupabase({
      logId,
      reference: safeRef,
      action: `EMAIL_DELIVERY_${params.direction}`,
      status: params.status,
      meta: parts.join("|"),
      timestamp: new Date(now).toISOString(),
    });
  }

  return false;
}

/**
 * Validates any single email address against header injection and multi-recipient delimiters.
 */
export function validateSingleEmailAddress(rawEmail?: string | null): string | null {
  if (!rawEmail || typeof rawEmail !== "string") return null;
  const raw = rawEmail.trim();
  if (!raw || raw.length > 254) return null;
  if (/[\r\n,;<>]/.test(raw)) return null;
  if (!STRICT_SINGLE_EMAIL_REGEX.test(raw)) return null;
  return raw;
}

/**
 * Retrieves the server-restricted internal RIDOH notification recipient.
 * Defaults to ridohnaturopathichealthcare@gmail.com if not overridden in environment.
 */
export function getValidatedServerRecipient(): string | null {
  const configured = process.env.RIDOH_NOTIFICATION_EMAIL?.trim();
  if (configured) {
    return validateSingleEmailAddress(configured);
  }
  return OFFICIAL_RIDOH_GMAIL;
}

export function getAuthorizedSenderAddress(): string {
  const configured = process.env.GMAIL_SENDER_ADDRESS?.trim();
  return validateSingleEmailAddress(configured) || getValidatedServerRecipient() || OFFICIAL_RIDOH_GMAIL;
}

export function getWebhookSecret(): string | null {
  const secret = (
    process.env.GMAIL_WEBHOOK_SECRET ||
    process.env.STAFF_INTAKE_TOKEN ||
    ""
  ).trim();
  if (!secret || secret.length < 16) return null;
  return secret;
}

export function getEmailNotificationDiagnosticStatus(): {
  configured: boolean;
  hasRecipient: boolean;
  recipientEmail: string | null;
  hasWebhookSecret: boolean;
  persistentTrackingActive: boolean;
  activeProvider: "GMAIL_API" | "GMAIL_WEBHOOK" | "RESEND_API" | "NONE";
} {
  const recipient = getValidatedServerRecipient();
  const webhookUrl = process.env.GMAIL_NOTIFICATION_WEBHOOK_URL?.trim();
  const webhookSecret = getWebhookSecret();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const gmailClientId = process.env.GMAIL_CLIENT_ID?.trim();
  const gmailClientSecret = process.env.GMAIL_CLIENT_SECRET?.trim();
  const gmailRefreshToken = process.env.GMAIL_REFRESH_TOKEN?.trim();

  let activeProvider: "GMAIL_API" | "GMAIL_WEBHOOK" | "RESEND_API" | "NONE" = "NONE";
  if (
    gmailClientId &&
    gmailClientSecret &&
    gmailRefreshToken &&
    !gmailRefreshToken.includes("your-oauth")
  ) {
    activeProvider = "GMAIL_API";
  } else if (webhookUrl && !webhookUrl.includes("your-deployment-id") && webhookSecret) {
    activeProvider = "GMAIL_WEBHOOK";
  } else if (resendKey && !resendKey.includes("re_...")) {
    activeProvider = "RESEND_API";
  }

  return {
    configured: Boolean(recipient && activeProvider !== "NONE"),
    hasRecipient: Boolean(recipient),
    recipientEmail: recipient,
    hasWebhookSecret: Boolean(webhookSecret),
    persistentTrackingActive: isSupabaseConfigured(),
    activeProvider,
  };
}

/**
 * Resolves the restricted Google Enquiry Spreadsheet URL from GOOGLE_SPREADSHEET_ID.
 */
export function getRestrictedEnquirySpreadsheetUrl(): string {
  const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID?.trim();
  if (spreadsheetId && !spreadsheetId.includes("your_google_spreadsheet_id")) {
    return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}`;
  }
  return "https://docs.google.com/spreadsheets/";
}

/**
 * 1. INTERNAL RIDOH NOTIFICATION CONTENT (Zero-PII)
 * Strictly contains ONLY:
 * - Submission Reference
 * - Submission Date
 * - Protected Staff Portal Link (/staff?ref=...) for CLINICAL submissions, OR
 *   Restricted Enquiry Spreadsheet Link for GENERAL_ENQUIRY submissions.
 */
export function buildPrivacySafeEmailContent(payload: IntakeNotificationPayload): {
  reference: string;
  submissionDate: string;
  notificationType: NotificationType;
  destinationLink: string;
  staffPortalLink: string;
  subject: string;
  textBody: string;
  htmlBody: string;
} {
  const safeRef = String(payload.reference || "").replace(/[^A-Za-z0-9_-]/g, "");
  const safeDate = String(payload.submissionDate || new Date().toISOString()).replace(/[\r\n]/g, " ");
  const inferredType: NotificationType =
    payload.notificationType ||
    (safeRef.startsWith("RID-REG-") ? "GENERAL_ENQUIRY" : "CLINICAL");

  const baseUrl = (
    payload.siteOrigin ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.URL ||
    "https://ridohhealthcare.com.ng"
  ).replace(/\/+$/, "");

  const staffPortalLink = `${baseUrl}/staff?ref=${encodeURIComponent(safeRef)}`;
  const enquirySpreadsheetUrl = getRestrictedEnquirySpreadsheetUrl();

  const isGeneralEnquiry = inferredType === "GENERAL_ENQUIRY";
  const destinationLink = isGeneralEnquiry ? enquirySpreadsheetUrl : staffPortalLink;
  const destinationLabel = isGeneralEnquiry
    ? "Restricted Enquiry Spreadsheet"
    : "Protected Clinical Staff Portal";
  const ctaButtonText = isGeneralEnquiry
    ? "Open Restricted Enquiry Spreadsheet"
    : "Sign In to Protected Staff Portal";
  const headerSubtitle = isGeneralEnquiry
    ? "New General / Consultation Enquiry — Zero-PII Alert"
    : "New Clinical Assessment — Zero-PII Alert";
  const subject = isGeneralEnquiry
    ? `[RIDOH Enquiries Alert] New Enquiry Recorded — Ref: ${safeRef}`
    : `[RIDOH Clinical Portal] New Clinical Submission — Ref: ${safeRef}`;

  const textBody = [
    "RIDOH NATUROPATHIC HEALTHCARE — PROTECTED SUBMISSION ALERT",
    "----------------------------------------------------------",
    `Submission Reference: ${safeRef}`,
    `Submission Date:      ${safeDate}`,
    `${destinationLabel}: ${destinationLink}`,
    "",
    "CONFIDENTIALITY & PRIVACY NOTICE:",
    "This alert contains no patient-identifying information or clinical details.",
    isGeneralEnquiry
      ? "Authorised coordinators must open the restricted RIDOH Enquiry Spreadsheet to review scheduling details."
      : "Authorised clinical staff must sign in at the protected Staff Portal link above to review the clinical record.",
  ].join("\n");

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background-color: #163459; color: #ffffff; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 18px;">RIDOH Healthcare — New Submission Alert</h2>
        <p style="margin: 4px 0 0; font-size: 12px; color: #a7f3d0;">${escapeHtml(headerSubtitle)}</p>
      </div>
      <div style="padding: 24px; background-color: #ffffff; color: #1e293b; font-size: 14px; line-height: 1.6;">
        <p style="margin-top: 0;">A new submission has been securely recorded:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
          <tr>
            <td style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: bold; width: 42%;">Submission Reference</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; font-family: monospace; font-weight: bold; color: #163459;">${escapeHtml(safeRef)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: bold;">Submission Date</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${escapeHtml(safeDate)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: bold;">${escapeHtml(destinationLabel)}</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;"><a href="${destinationLink}" style="color: #15803d; font-weight: bold;">${escapeHtml(destinationLink)}</a></td>
          </tr>
        </table>
        <div style="margin: 24px 0; text-align: center;">
          <a href="${destinationLink}" style="display: inline-block; background-color: #15803d; color: #ffffff; font-weight: bold; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-size: 14px;">
            ${escapeHtml(ctaButtonText)}
          </a>
        </div>
        <p style="font-size: 11px; color: #64748b; border-top: 1px solid #f1f5f9; padding-top: 12px; margin-bottom: 0;">
          <strong>Clinical Privacy Notice:</strong> For strict patient confidentiality, only the submission reference, date, and restricted staff link are transmitted in this notification.
        </p>
      </div>
    </div>
  `;

  return {
    reference: safeRef,
    submissionDate: safeDate,
    notificationType: inferredType,
    destinationLink,
    staffPortalLink: destinationLink,
    subject,
    textBody,
    htmlBody,
  };
}

/**
 * 2. CUSTOMER ACKNOWLEDGEMENT EMAIL CONTENT (Privacy-Safe)
 * Confirms receipt of the customer's submission with their Reference ID, Date,
 * and the full official RIDOH contact block (OFFICIAL_CLINIC_* constants below):
 * clinic name, full street address, Call/WhatsApp number and official website.
 * Contains ZERO sensitive clinical answers, diagnoses, or medical history.
 */
export function buildCustomerAcknowledgementContent(payload: {
  reference: string;
  submissionDate: string;
}): {
  reference: string;
  submissionDate: string;
  subject: string;
  textBody: string;
  htmlBody: string;
} {
  const safeRef = String(payload.reference || "").replace(/[^A-Za-z0-9_-]/g, "");
  const safeDate = String(payload.submissionDate || new Date().toISOString()).replace(/[\r\n]/g, " ");
  const subject = `RIDOH Naturopathic Healthcare — Submission Received (Ref: ${safeRef})`;

  const textBody = [
    "RIDOH NATUROPATHIC HEALTHCARE LTD.",
    "----------------------------------------------------------",
    "Thank you for contacting RIDOH Naturopathic Healthcare.",
    "We have securely received your submission. Please keep your reference details below for your records:",
    "",
    `Submission Reference: ${safeRef}`,
    `Submission Date:      ${safeDate}`,
    "",
    "WHAT HAPPENS NEXT:",
    "Our clinical care coordination team will review your submission and follow up with you directly via your preferred contact channel.",
    "",
    "PRIVACY & CONFIDENTIALITY:",
    "To protect your privacy, your submitted answers and clinical information are not included in this email.",
    "",
    "OFFICIAL CONTACT DETAILS:",
    OFFICIAL_CLINIC_NAME,
    OFFICIAL_CLINIC_ADDRESS,
    `Call/WhatsApp: ${OFFICIAL_CLINIC_PHONE}`,
    `Website: ${OFFICIAL_CLINIC_WEBSITE}`,
    `Email: ${OFFICIAL_RIDOH_GMAIL}`,
  ].join("\n");

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background-color: #163459; color: #ffffff; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 18px;">RIDOH Naturopathic Healthcare Ltd.</h2>
        <p style="margin: 4px 0 0; font-size: 12px; color: #a7f3d0;">Submission Confirmation &amp; Reference</p>
      </div>
      <div style="padding: 24px; background-color: #ffffff; color: #1e293b; font-size: 14px; line-height: 1.6;">
        <p style="margin-top: 0;">Thank you for choosing <strong>RIDOH Naturopathic Healthcare</strong>. Your submission has been securely received and recorded.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
          <tr>
            <td style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: bold; width: 42%;">Submission Reference</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; font-family: monospace; font-weight: bold; color: #15803d;">${escapeHtml(safeRef)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: bold;">Submission Date</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${escapeHtml(safeDate)}</td>
          </tr>
        </table>
        <p style="font-size: 13px; color: #334155;">
          <strong>What Happens Next:</strong> Our clinical care coordination team will review your submission and contact you shortly to guide you through the next steps.
        </p>
        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; margin-top: 16px; font-size: 12px; color: #334155; line-height: 1.7;">
          <strong style="color: #163459;">${OFFICIAL_CLINIC_NAME}</strong><br/>
          ${OFFICIAL_CLINIC_ADDRESS}<br/>
          <strong>Call/WhatsApp:</strong> <a href="tel:+2347082421144" style="color: #163459;">${OFFICIAL_CLINIC_PHONE}</a><br/>
          <strong>Website:</strong> <a href="${OFFICIAL_CLINIC_WEBSITE}" style="color: #163459;">${OFFICIAL_CLINIC_WEBSITE}</a><br/>
          <strong>Email:</strong> ${OFFICIAL_RIDOH_GMAIL}
        </div>
        <p style="font-size: 11px; color: #64748b; border-top: 1px solid #f1f5f9; padding-top: 12px; margin-bottom: 0; margin-top: 16px;">
          <strong>Privacy Notice:</strong> For your confidentiality, sensitive clinical answers are never transmitted over email.
        </p>
      </div>
    </div>
  `;

  return {
    reference: safeRef,
    submissionDate: safeDate,
    subject,
    textBody,
    htmlBody,
  };
}

/**
 * Low-level single-attempt email transport helper.
 */
async function attemptSingleEmailSend(params: {
  to: string;
  subject: string;
  textBody: string;
  htmlBody: string;
  reference: string;
  submissionDate: string;
  destinationLink?: string;
}): Promise<EmailNotificationResult> {
  const validTo = validateSingleEmailAddress(params.to);
  if (!validTo) {
    return { sent: false, reason: "INVALID_RECIPIENT_EMAIL" };
  }

  const gmailSender = getAuthorizedSenderAddress();

  // 1. Priority 1: Official Gmail API via googleapis OAuth2 (minimum gmail.send scope)
  const gmailClientId = process.env.GMAIL_CLIENT_ID?.trim();
  const gmailClientSecret = process.env.GMAIL_CLIENT_SECRET?.trim();
  const gmailRefreshToken = process.env.GMAIL_REFRESH_TOKEN?.trim();

  if (
    gmailClientId &&
    gmailClientSecret &&
    gmailRefreshToken &&
    !gmailRefreshToken.includes("your-oauth")
  ) {
    try {
      const oauth2Client = new google.auth.OAuth2(gmailClientId, gmailClientSecret);
      oauth2Client.setCredentials({ refresh_token: gmailRefreshToken });
      const gmail = google.gmail({ version: "v1", auth: oauth2Client });

      const rawMime = [
        `From: "RIDOH Naturopathic Healthcare" <${gmailSender}>`,
        `To: ${validTo}`,
        `Subject: ${params.subject}`,
        "MIME-Version: 1.0",
        'Content-Type: text/html; charset="UTF-8"',
        "",
        params.htmlBody,
      ].join("\r\n");

      const encodedMessage = Buffer.from(rawMime)
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");

      const sendRes = await gmail.users.messages.send({
        userId: "me",
        requestBody: { raw: encodedMessage },
      });

      return {
        sent: true,
        provider: "GMAIL_API",
        messageId: sendRes.data?.id || undefined,
      };
    } catch (err: any) {
      console.error("[Email Notification] Gmail OAuth2 API send failed:", err?.message || err);
    }
  }

  // 2. Priority 2: Authenticated Google Apps Script Gmail Webhook
  const webhookUrl = process.env.GMAIL_NOTIFICATION_WEBHOOK_URL?.trim();
  const webhookSecret = getWebhookSecret();
  if (webhookUrl && !webhookUrl.includes("your-deployment-id")) {
    if (!webhookSecret) {
      return { sent: false, reason: "WEBHOOK_SECRET_MISSING" };
    }

    try {
      const timestamp = Date.now();
      const signaturePayload = `${timestamp}:${params.reference}:${params.submissionDate}:${
        params.destinationLink || ""
      }`;
      const signature = crypto
        .createHmac("sha256", webhookSecret)
        .update(signaturePayload)
        .digest("hex");

      const webhookBody = JSON.stringify({
        authToken: webhookSecret,
        timestamp,
        signature,
        reference: params.reference,
        submissionDate: params.submissionDate,
        staffPortalLink: params.destinationLink,
        subject: params.subject,
        textBody: params.textBody,
        htmlBody: params.htmlBody,
      });

      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${webhookSecret}`,
          "X-Ridoh-Webhook-Signature": signature,
          "X-Ridoh-Webhook-Timestamp": String(timestamp),
        },
        body: webhookBody,
      });

      if (res.ok) {
        return { sent: true, provider: "GMAIL_WEBHOOK" };
      }
      console.error(`[Email Notification] Gmail Webhook returned HTTP ${res.status}`);
    } catch (err: any) {
      console.error("[Email Notification] Gmail Webhook error:", err?.message || err);
    }
  }

  // 3. Priority 3: Resend HTTP API
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const resendFrom =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "RIDOH Naturopathic Healthcare <notifications@ridohhealthcare.com.ng>";
  if (resendKey && !resendKey.includes("re_...")) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [validTo],
          subject: params.subject,
          html: params.htmlBody,
          text: params.textBody,
        }),
      });
      if (res.ok) {
        return { sent: true, provider: "RESEND_API" };
      }
      console.error(`[Email Notification] Resend API returned HTTP ${res.status}`);
    } catch (err: any) {
      console.error("[Email Notification] Resend API error:", err?.message || err);
    }
  }

  return { sent: false, reason: "PROVIDER_NOT_CONFIGURED_OR_TRANSIENT_FAILURE" };
}

/**
 * Persistently tracked email dispatch with cross-instance duplicate prevention
 * and controlled retries (capped at MAX_EMAIL_ATTEMPTS = 3).
 */
async function deliverTrackedEmailWithRetry(params: {
  reference: string;
  direction: NotificationDirection;
  to: string;
  subject: string;
  textBody: string;
  htmlBody: string;
  submissionDate: string;
  destinationLink?: string;
}): Promise<EmailNotificationResult> {
  if (isLocalIsolationActive()) {
    return {
      sent: false,
      reason: "BLOCKED_IN_LOCAL_TEST_MODE",
      persistedInDatabase: false,
    };
  }

  const existing = await getPersistentDeliveryState(params.reference, params.direction);

  if (existing) {
    if (existing.status === "SENT") {
      return {
        sent: false,
        reason: "DUPLICATE_PREVENTED",
        messageId: existing.messageId,
        attempts: existing.attempts,
        persistedInDatabase: isSupabaseConfigured(),
      };
    }

    if (
      existing.status === "PENDING" &&
      Date.now() - existing.updatedAt < IN_FLIGHT_LOCK_WINDOW_MS
    ) {
      return {
        sent: false,
        reason: "DUPLICATE_IN_FLIGHT",
        attempts: existing.attempts,
        persistedInDatabase: isSupabaseConfigured(),
      };
    }

    if (existing.attempts >= MAX_EMAIL_ATTEMPTS) {
      return {
        sent: false,
        reason: "MAX_RETRY_LIMIT_EXCEEDED",
        attempts: existing.attempts,
        persistedInDatabase: isSupabaseConfigured(),
      };
    }
  }

  let currentAttempt = existing?.attempts || 0;
  let lastResult: EmailNotificationResult = { sent: false, reason: "NOT_ATTEMPTED" };

  // Controlled retry loop (up to 2 attempts per invocation, strictly bounded by MAX_EMAIL_ATTEMPTS = 3 overall)
  const remainingBudget = MAX_EMAIL_ATTEMPTS - currentAttempt;
  const maxAttemptsThisRun = Math.min(2, remainingBudget);

  for (let i = 0; i < maxAttemptsThisRun; i++) {
    currentAttempt += 1;

    await savePersistentDeliveryState({
      reference: params.reference,
      direction: params.direction,
      status: "PENDING",
      attempts: currentAttempt,
    });

    lastResult = await attemptSingleEmailSend({
      to: params.to,
      subject: params.subject,
      textBody: params.textBody,
      htmlBody: params.htmlBody,
      reference: params.reference,
      submissionDate: params.submissionDate,
      destinationLink: params.destinationLink,
    });

    if (lastResult.sent) {
      const persisted = await savePersistentDeliveryState({
        reference: params.reference,
        direction: params.direction,
        status: "SENT",
        attempts: currentAttempt,
        provider: lastResult.provider,
        messageId: lastResult.messageId,
      });

      return {
        ...lastResult,
        attempts: currentAttempt,
        persistedInDatabase: persisted,
      };
    }

    if (i + 1 < maxAttemptsThisRun) {
      await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
    }
  }

  const persistedFailure = await savePersistentDeliveryState({
    reference: params.reference,
    direction: params.direction,
    status: "FAILED",
    attempts: currentAttempt,
    errorCode: lastResult.reason || "SEND_FAILED",
  });

  return {
    ...lastResult,
    attempts: currentAttempt,
    persistedInDatabase: persistedFailure,
  };
}

/**
 * Sends the internal zero-PII notification email to the server-restricted RIDOH Gmail address.
 */
export async function sendIntakeNotificationEmail(
  payload: IntakeNotificationPayload
): Promise<EmailNotificationResult> {
  const recipient = getValidatedServerRecipient();
  if (!recipient) {
    return { sent: false, reason: "MISSING_OR_INVALID_RECIPIENT_EMAIL" };
  }

  const content = buildPrivacySafeEmailContent(payload);
  return await deliverTrackedEmailWithRetry({
    reference: content.reference,
    direction: "INTERNAL",
    to: recipient,
    subject: content.subject,
    textBody: content.textBody,
    htmlBody: content.htmlBody,
    submissionDate: content.submissionDate,
    destinationLink: content.destinationLink,
  });
}

/**
 * Sends a privacy-safe acknowledgement email to the customer (when a valid customer email was provided).
 */
export async function sendCustomerAcknowledgementEmail(params: {
  customerEmail?: string | null;
  reference: string;
  submissionDate: string;
}): Promise<EmailNotificationResult> {
  const validCustomerEmail = validateSingleEmailAddress(params.customerEmail);
  if (!validCustomerEmail) {
    return { sent: false, reason: "NO_VALID_CUSTOMER_EMAIL" };
  }

  const content = buildCustomerAcknowledgementContent({
    reference: params.reference,
    submissionDate: params.submissionDate,
  });

  return await deliverTrackedEmailWithRetry({
    reference: content.reference,
    direction: "CUSTOMER",
    to: validCustomerEmail,
    subject: content.subject,
    textBody: content.textBody,
    htmlBody: content.htmlBody,
    submissionDate: content.submissionDate,
  });
}

/**
 * Executes the complete two-way email notification workflow after a successful submission.
 */
export async function sendTwoWaySubmissionNotifications(
  payload: IntakeNotificationPayload
): Promise<TwoWayEmailNotificationResult> {
  const [internalNotification, customerAcknowledgement] = await Promise.all([
    sendIntakeNotificationEmail(payload),
    sendCustomerAcknowledgementEmail({
      customerEmail: payload.customerEmail,
      reference: payload.reference,
      submissionDate: payload.submissionDate,
    }),
  ]);

  return {
    internalNotification,
    customerAcknowledgement,
  };
}

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
