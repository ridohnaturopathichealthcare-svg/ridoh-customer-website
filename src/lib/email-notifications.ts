import { google } from "googleapis";

export interface IntakeNotificationPayload {
  customerName: string;
  programme: string;
  reference: string;
  submissionDate: string;
  siteOrigin?: string;
}

export interface EmailNotificationResult {
  sent: boolean;
  provider?: "GMAIL_WEBHOOK" | "GMAIL_API" | "RESEND_API";
  reason?: string;
}

export function getEmailNotificationDiagnosticStatus(): {
  configured: boolean;
  hasRecipient: boolean;
  activeProvider: "GMAIL_WEBHOOK" | "GMAIL_API" | "RESEND_API" | "NONE";
} {
  const recipient = process.env.RIDOH_NOTIFICATION_EMAIL?.trim();
  const webhookUrl = process.env.GMAIL_NOTIFICATION_WEBHOOK_URL?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const gmailClientId = process.env.GMAIL_CLIENT_ID?.trim();
  const gmailClientSecret = process.env.GMAIL_CLIENT_SECRET?.trim();
  const gmailRefreshToken = process.env.GMAIL_REFRESH_TOKEN?.trim();

  let activeProvider: "GMAIL_WEBHOOK" | "GMAIL_API" | "RESEND_API" | "NONE" = "NONE";
  if (webhookUrl) {
    activeProvider = "GMAIL_WEBHOOK";
  } else if (gmailClientId && gmailClientSecret && gmailRefreshToken) {
    activeProvider = "GMAIL_API";
  } else if (resendKey) {
    activeProvider = "RESEND_API";
  }

  return {
    configured: Boolean(recipient && activeProvider !== "NONE"),
    hasRecipient: Boolean(recipient),
    activeProvider,
  };
}

/**
 * Sends a privacy-safe notification email to the designated RIDOH Gmail address
 * AFTER a clinical or consultation submission has been safely persisted.
 *
 * SECURITY & NDPA COMPLIANCE:
 * - Never attaches clinical PDFs or DOCX files.
 * - Never includes child diagnosis, medications, symptoms, or clinical history.
 * - Only includes Customer Name, Programme, Submission Reference, Date, and Staff Portal link.
 */
export async function sendIntakeNotificationEmail(
  payload: IntakeNotificationPayload
): Promise<EmailNotificationResult> {
  const recipient = process.env.RIDOH_NOTIFICATION_EMAIL?.trim();
  if (!recipient) {
    console.log(
      "[Email Notification] Skipped: RIDOH_NOTIFICATION_EMAIL environment variable is not set."
    );
    return { sent: false, reason: "MISSING_RECIPIENT_EMAIL" };
  }

  const baseUrl = (
    payload.siteOrigin ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.URL ||
    "https://ridoh-customer-site.netlify.app"
  ).replace(/\/+$/, "");

  const staffPortalLink = `${baseUrl}/staff?ref=${encodeURIComponent(payload.reference)}`;
  const subject = `[RIDOH Intake] New ${payload.programme} Submission — ${payload.reference}`;

  const textBody = [
    "RIDOH NATUROPATHIC HEALTHCARE — NEW SUBMISSION NOTIFICATION",
    "------------------------------------------------------------",
    `Customer Name:        ${payload.customerName}`,
    `Programme:            ${payload.programme}`,
    `Submission Reference: ${payload.reference}`,
    `Submission Date:      ${payload.submissionDate}`,
    "",
    "Secure Staff Portal Access:",
    staffPortalLink,
    "",
    "PRIVACY NOTICE (NDPA COMPLIANCE):",
    "To protect patient confidentiality, no clinical answers or PDF attachments are included in this email.",
    "Please sign in to the secure RIDOH Staff Portal using your staff credentials to review the submission and generate the lightweight PDF on demand.",
  ].join("\n");

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background-color: #163459; color: #ffffff; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 18px;">RIDOH Clinical Portal — New Submission</h2>
        <p style="margin: 4px 0 0; font-size: 12px; color: #a7f3d0;">Notification of Saved Customer Intake</p>
      </div>
      <div style="padding: 24px; background-color: #ffffff; color: #1e293b; font-size: 14px; line-height: 1.6;">
        <p style="margin-top: 0;">A new submission has been securely saved and is ready for review in the RIDOH Staff Portal:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
          <tr>
            <td style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: bold; width: 40%;">Customer Name</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${escapeHtml(payload.customerName)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: bold;">Programme</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${escapeHtml(payload.programme)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: bold;">Submission Reference</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0; font-family: monospace; font-weight: bold; color: #163459;">${escapeHtml(payload.reference)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: bold;">Submission Date</td>
            <td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${escapeHtml(payload.submissionDate)}</td>
          </tr>
        </table>
        <div style="margin: 24px 0; text-align: center;">
          <a href="${staffPortalLink}" style="display: inline-block; background-color: #15803d; color: #ffffff; font-weight: bold; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-size: 14px;">
            Open Submission in Staff Portal
          </a>
        </div>
        <p style="font-size: 11px; color: #64748b; border-top: 1px solid #f1f5f9; padding-top: 12px; margin-bottom: 0;">
          <strong>Clinical Privacy Notice:</strong> For NDPA compliance, sensitive clinical histories and PDF documents are never attached to email notifications. Authorised staff must sign in at the Staff Portal to view answers or download the PDF.
        </p>
      </div>
    </div>
  `;

  // 1. Option A: Google Apps Script Gmail Webhook
  const webhookUrl = process.env.GMAIL_NOTIFICATION_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: recipient,
          subject,
          textBody,
          htmlBody,
          customerName: payload.customerName,
          programme: payload.programme,
          reference: payload.reference,
          submissionDate: payload.submissionDate,
          staffPortalLink,
        }),
      });
      if (res.ok) {
        return { sent: true, provider: "GMAIL_WEBHOOK" };
      }
      console.error(`[Email Notification] Gmail Webhook returned HTTP ${res.status}`);
    } catch (err: any) {
      console.error("[Email Notification] Gmail Webhook error:", err?.message || err);
    }
  }

  // 2. Option B: Official Gmail API via googleapis OAuth2
  const gmailClientId = process.env.GMAIL_CLIENT_ID?.trim();
  const gmailClientSecret = process.env.GMAIL_CLIENT_SECRET?.trim();
  const gmailRefreshToken = process.env.GMAIL_REFRESH_TOKEN?.trim();
  const gmailSender = process.env.GMAIL_SENDER_ADDRESS?.trim() || recipient;

  if (gmailClientId && gmailClientSecret && gmailRefreshToken) {
    try {
      const oauth2Client = new google.auth.OAuth2(gmailClientId, gmailClientSecret);
      oauth2Client.setCredentials({ refresh_token: gmailRefreshToken });
      const gmail = google.gmail({ version: "v1", auth: oauth2Client });

      const rawMime = [
        `From: "RIDOH Clinical Portal" <${gmailSender}>`,
        `To: ${recipient}`,
        `Subject: ${subject}`,
        "MIME-Version: 1.0",
        'Content-Type: text/html; charset="UTF-8"',
        "",
        htmlBody,
      ].join("\r\n");

      const encodedMessage = Buffer.from(rawMime)
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");

      await gmail.users.messages.send({
        userId: "me",
        requestBody: { raw: encodedMessage },
      });

      return { sent: true, provider: "GMAIL_API" };
    } catch (err: any) {
      console.error("[Email Notification] Gmail API send failed:", err?.message || err);
    }
  }

  // 3. Option C: Resend HTTP API
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const resendFrom =
    process.env.RESEND_FROM_EMAIL?.trim() || "RIDOH Portal <notifications@ridohhealthcare.com.ng>";
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [recipient],
          subject,
          html: htmlBody,
          text: textBody,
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

  console.log(
    "[Email Notification] Skipped: No active email provider credentials (GMAIL_NOTIFICATION_WEBHOOK_URL, GMAIL_CLIENT_ID/SECRET/REFRESH_TOKEN, or RESEND_API_KEY) configured."
  );
  return { sent: false, reason: "PROVIDER_NOT_CONFIGURED" };
}

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
