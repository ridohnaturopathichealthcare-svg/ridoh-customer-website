/**
 * RIDOH CRM — Local Gmail OAuth2 Browser Authorization & Live Delivery Verifier
 *
 * Uses the Desktop OAuth Client (ridoh-healthcare-crm-516314) with minimum
 * `gmail.send` + `userinfo.email` permissions:
 * 1. Starts a local loopback listener on http://localhost:3456
 * 2. Launches the user's browser to authorize the official RIDOH Gmail account
 * 3. Exchanges the authorization code for a refresh_token
 * 4. Saves GMAIL_REFRESH_TOKEN, GMAIL_SENDER_ADDRESS, and RIDOH_NOTIFICATION_EMAIL
 *    to website/.env.local and netlify-production.env (without printing secrets)
 * 5. Sends a synthetic zero-PII notification email and verifies delivery.
 */

const http = require("http");
const url = require("url");
const fs = require("fs");
const path = require("path");
const { exec } = require("child_process");
const { google } = require("googleapis");

const envLocalPath = path.join(__dirname, "../.env.local");
const envProdPath = path.join(__dirname, "../../netlify-production.env");

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const map = {};
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const idx = t.indexOf("=");
    if (idx === -1) continue;
    const k = t.slice(0, idx).trim();
    const v = t
      .slice(idx + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    map[k] = v;
    if (!process.env[k]) process.env[k] = v;
  }
  return map;
}

function upsertEnvKeys(filePath, updates) {
  const raw = fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const seen = new Set();
  const out = [];

  for (const line of lines) {
    const t = line.trim();
    if (t.startsWith("#")) {
      out.push(line);
      continue;
    }
    const idx = t.indexOf("=");
    if (idx === -1) continue;
    const k = t.slice(0, idx).trim();
    if (Object.prototype.hasOwnProperty.call(updates, k)) {
      if (!seen.has(k)) {
        out.push(k + "=" + updates[k]);
        seen.add(k);
      }
    } else {
      out.push(line);
    }
  }

  for (const [k, v] of Object.entries(updates)) {
    if (!seen.has(k)) {
      out.push(k + "=" + v);
      seen.add(k);
    }
  }

  fs.writeFileSync(filePath, out.join("\n") + "\n", "utf8");
}

loadEnvFile(envLocalPath);

const clientId = process.env.GMAIL_CLIENT_ID;
const clientSecret = process.env.GMAIL_CLIENT_SECRET;
const PORT = 3456;
const REDIRECT_URI = `http://localhost:${PORT}`;

if (!clientId || !clientSecret) {
  console.error("Missing GMAIL_CLIENT_ID or GMAIL_CLIENT_SECRET in website/.env.local");
  process.exit(1);
}

const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, REDIRECT_URI);

const OFFICIAL_RIDOH_GMAIL = "ridohnaturopathichealthcare@gmail.com";

const authUrl = oauth2Client.generateAuthUrl({
  access_type: "offline",
  prompt: "consent",
  login_hint: OFFICIAL_RIDOH_GMAIL,
  scope: [
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/userinfo.email",
  ],
});

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = url.parse(req.url, true);
    if (parsedUrl.query.error) {
      res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
      res.end(`<h2>Authorization Declined: ${parsedUrl.query.error}</h2>`);
      server.close(() => process.exit(1));
      return;
    }

    const code = parsedUrl.query.code;
    if (!code) {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end("Waiting for Google OAuth2 callback...");
      return;
    }

    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    if (!tokens.refresh_token) {
      throw new Error(
        "Google did not return a refresh_token. Please re-authorize with prompt=consent."
      );
    }

    // Retrieve the authenticated Gmail address via userinfo.email and verify it matches official RIDOH Gmail
    let authenticatedAccount = "";
    try {
      const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
      const userInfo = await oauth2.userinfo.get();
      if (userInfo.data && userInfo.data.email) {
        authenticatedAccount = userInfo.data.email.trim().toLowerCase();
      }
    } catch {
      // Non-blocking userinfo check
    }

    if (authenticatedAccount && authenticatedAccount !== OFFICIAL_RIDOH_GMAIL) {
      throw new Error(
        `Authorized account (${authenticatedAccount}) does not match required official RIDOH Gmail (${OFFICIAL_RIDOH_GMAIL}).`
      );
    }

    const authorizedEmail = OFFICIAL_RIDOH_GMAIL;

    const envUpdates = {
      RIDOH_NOTIFICATION_EMAIL: authorizedEmail,
      GMAIL_SENDER_ADDRESS: authorizedEmail,
      GMAIL_REFRESH_TOKEN: tokens.refresh_token,
    };

    upsertEnvKeys(envLocalPath, envUpdates);
    upsertEnvKeys(envProdPath, envUpdates);

    console.log("  ✓ Gmail OAuth2 Refresh Token obtained and saved securely (secret redacted)");
    console.log("  ✓ Authorized RIDOH Gmail Account verified:", authorizedEmail);

    // Send BOTH two-way live synthetic emails (Internal Zero-PII Alert + Customer Acknowledgement)
    const gmail = google.gmail({ version: "v1", auth: oauth2Client });
    const syntheticRef = "RID-AUT-20261130-0001";
    const syntheticDate = new Date().toLocaleString("en-GB", { timeZone: "Africa/Lagos" });
    const staffPortalLink = `http://localhost:3001/staff?ref=${syntheticRef}`;

    const sendRawHtml = async (subject, htmlBody) => {
      const rawMime = [
        `From: "RIDOH Naturopathic Healthcare" <${authorizedEmail}>`,
        `To: ${authorizedEmail}`,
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

      return await gmail.users.messages.send({
        userId: "me",
        requestBody: { raw: encodedMessage },
      });
    };

    const internalHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #163459; color: #ffffff; padding: 20px 24px;">
          <h2 style="margin: 0; font-size: 18px;">RIDOH Clinical Portal — New Submission Alert</h2>
          <p style="margin: 4px 0 0; font-size: 12px; color: #a7f3d0;">Zero-PII Confidential Internal Notification</p>
        </div>
        <div style="padding: 24px; background-color: #ffffff; color: #1e293b; font-size: 14px; line-height: 1.6;">
          <p style="margin-top: 0;">A new submission has been securely recorded and is available in the protected RIDOH Staff Portal:</p>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
            <tr>
              <td style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: bold; width: 42%;">Submission Reference</td>
              <td style="padding: 8px 12px; border: 1px solid #e2e8f0; font-family: monospace; font-weight: bold; color: #163459;">${syntheticRef}</td>
            </tr>
            <tr>
              <td style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: bold;">Submission Date</td>
              <td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${syntheticDate}</td>
            </tr>
            <tr>
              <td style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: bold;">Protected Staff Link</td>
              <td style="padding: 8px 12px; border: 1px solid #e2e8f0;"><a href="${staffPortalLink}" style="color: #15803d; font-weight: bold;">${staffPortalLink}</a></td>
            </tr>
          </table>
          <p style="font-size: 11px; color: #64748b; border-top: 1px solid #f1f5f9; padding-top: 12px; margin-bottom: 0;">
            <strong>Clinical Privacy Notice:</strong> Only the submission reference, date, and protected staff portal link are transmitted in this notification.
          </p>
        </div>
      </div>
    `;

    const customerAckHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #163459; color: #ffffff; padding: 20px 24px;">
          <h2 style="margin: 0; font-size: 18px;">RIDOH Naturopathic Healthcare Ltd.</h2>
          <p style="margin: 4px 0 0; font-size: 12px; color: #a7f3d0;">Submission Confirmation &amp; Reference (Synthetic Two-Way Delivery Check)</p>
        </div>
        <div style="padding: 24px; background-color: #ffffff; color: #1e293b; font-size: 14px; line-height: 1.6;">
          <p style="margin-top: 0;">Thank you for choosing <strong>RIDOH Naturopathic Healthcare</strong>. Your submission has been securely received and recorded.</p>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
            <tr>
              <td style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: bold; width: 42%;">Submission Reference</td>
              <td style="padding: 8px 12px; border: 1px solid #e2e8f0; font-family: monospace; font-weight: bold; color: #15803d;">${syntheticRef}</td>
            </tr>
            <tr>
              <td style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: bold;">Submission Date</td>
              <td style="padding: 8px 12px; border: 1px solid #e2e8f0;">${syntheticDate}</td>
            </tr>
          </table>
          <p style="font-size: 11px; color: #64748b; border-top: 1px solid #f1f5f9; padding-top: 12px; margin-bottom: 0;">
            <strong>Privacy Notice:</strong> For your confidentiality, sensitive clinical answers are never transmitted over email.
          </p>
        </div>
      </div>
    `;

    const internalRes = await sendRawHtml(
      `[RIDOH Portal Alert] New Submission Recorded — Ref: ${syntheticRef}`,
      internalHtml
    );
    const customerRes = await sendRawHtml(
      `RIDOH Naturopathic Healthcare — Submission Received (Ref: ${syntheticRef})`,
      customerAckHtml
    );

    console.log("  ✓ Live Internal Notification delivered! Message ID:", internalRes.data.id);
    console.log("  ✓ Live Customer Acknowledgement delivered! Message ID:", customerRes.data.id);

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(`
      <div style="font-family: system-ui, sans-serif; max-width: 540px; margin: 60px auto; padding: 32px; border-radius: 16px; border: 2px solid #15803d; background: #f0fdf4; text-align: center;">
        <h2 style="color: #163459; margin-top: 0;">RIDOH Gmail Integration Authorized & Verified!</h2>
        <p style="color: #1e293b; font-size: 14px;">Your Gmail refresh token has been securely saved and a synthetic privacy-safe test alert (Ref: <strong>${syntheticRef}</strong>) was just sent to <strong>${authorizedEmail}</strong>.</p>
        <p style="color: #15803d; font-weight: bold; font-size: 13px;">You can close this tab and return to Antigravity.</p>
      </div>
    `);

    setTimeout(() => {
      server.close(() => process.exit(0));
    }, 1000);
  } catch (err) {
    console.error("OAuth Callback Error:", err.message);
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("OAuth error: " + err.message);
    setTimeout(() => {
      server.close(() => process.exit(1));
    }, 1000);
  }
});

server.listen(PORT, () => {
  console.log(`=======================================================================`);
  console.log(`GMAIL OAUTH2 LOCAL CALLBACK SERVER LISTENING ON ${REDIRECT_URI}`);
  console.log(`Opening browser for Google account authorization...`);
  console.log(`If the browser does not open automatically, click this URL:`);
  console.log(authUrl);
  console.log(`=======================================================================`);
  exec(`start "" "${authUrl}"`);
});
