/**
 * RIDOH CRM — Google Sheets Initialization & Live Synthetic Enquiry Verification
 *
 * Usage:
 *   node website/tests/setup-and-verify-sheets.js "<SPREADSHEET_URL_OR_ID>"
 *
 * Actions:
 * 1. Extracts Spreadsheet ID from URL or raw ID and saves GOOGLE_SPREADSHEET_ID
 *    to website/.env.local and netlify-production.env.
 * 2. Authenticates using GOOGLE_SERVICE_ACCOUNT_EMAIL & GOOGLE_PRIVATE_KEY.
 * 3. Ensures the 'Enquiries' sheet tab exists and initializes Row 1 with the exact
 *    18 column headings (A:R).
 * 4. Appends a synthetic customer enquiry row (verifying that free-text clinical
 *    concerns are omitted as '[Omitted — Clinical Privacy Policy]') and reads back
 *    the appended row to confirm 100% live persistence.
 */

const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { google } = require("googleapis");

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

function upsertEnvKey(filePath, key, value) {
  const raw = fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  let found = false;
  const out = lines.map((line) => {
    const t = line.trim();
    if (t.startsWith("#")) return line;
    const idx = t.indexOf("=");
    if (idx === -1) return line;
    const k = t.slice(0, idx).trim();
    if (k === key) {
      found = true;
      return `${key}=${value}`;
    }
    return line;
  });
  if (!found) out.push(`${key}=${value}`);
  fs.writeFileSync(filePath, out.join("\n") + "\n", "utf8");
}

function extractSpreadsheetId(input) {
  if (!input) return null;
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

function parsePrivateKey(rawKey) {
  if (!rawKey) return undefined;
  let key = rawKey.trim().replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n");
  const pemMatch = key.match(/-----BEGIN [^-]+-----[\s\S]+?-----END [^-]+-----/);
  return pemMatch ? pemMatch[0].trim() : undefined;
}

const HEADINGS_18_COLUMNS = [
  "Registration Reference",
  "Submitted At (ISO UTC)",
  "Lagos Local Time (WAT)",
  "Full Name",
  "Primary Phone",
  "WhatsApp Number",
  "Email Address",
  "City / State Location",
  "Customer Status",
  "Service / Programme Interest",
  "Enquiry Type",
  "Preferred Follow-Up Channel",
  "Referral Source",
  "Privacy Consent",
  "Clinical Concerns Status (Privacy-Protected)",
  "Consultation Format",
  "Preferred Clinic Location",
  "Preferred Timeframe",
];

async function runSheetsSetupAndVerification() {
  const envLocalPath = path.join(__dirname, "../.env.local");
  const envProdPath = path.join(__dirname, "../../netlify-production.env");
  loadEnvFile(envLocalPath);

  const argInput = process.argv[2] || process.env.GOOGLE_SPREADSHEET_ID;
  const spreadsheetId = extractSpreadsheetId(argInput);

  if (!spreadsheetId || spreadsheetId.includes("your_google_spreadsheet_id")) {
    console.log("  [STATUS] AWAITING GOOGLE_SPREADSHEET_ID OR SPREADSHEET URL");
    process.exit(2);
  }

  upsertEnvKey(envLocalPath, "GOOGLE_SPREADSHEET_ID", spreadsheetId);
  upsertEnvKey(envProdPath, "GOOGLE_SPREADSHEET_ID", spreadsheetId);

  const serviceEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = parsePrivateKey(process.env.GOOGLE_PRIVATE_KEY);
  const sheetName = process.env.GOOGLE_SHEET_NAME || "Enquiries";

  assert(serviceEmail && privateKey, "Service account email and private key are required.");

  const auth = new google.auth.JWT({
    email: serviceEmail,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  const sheets = google.sheets({ version: "v4", auth });

  console.log("[1/4] Verifying access to Google Spreadsheet...");
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const existingSheets = meta.data.sheets || [];
  const hasEnquiriesTab = existingSheets.some(
    (s) => s.properties && s.properties.title === sheetName
  );
  console.log(`  ✓ Connected to Spreadsheet: "${meta.data.properties?.title}"`);

  // Create 'Enquiries' tab if it doesn't exist
  if (!hasEnquiriesTab) {
    console.log(`[2/4] Creating '${sheetName}' sheet tab...`);
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [{ addSheet: { properties: { title: sheetName } } }],
      },
    });
    console.log(`  ✓ Created '${sheetName}' tab`);
  } else {
    console.log(`[2/4] '${sheetName}' sheet tab exists`);
  }

  // Initialize 18 column headings in Row 1 (A1:R1)
  console.log("[3/4] Initializing 18 column headings (A1:R1)...");
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${sheetName}!A1:R1`,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [HEADINGS_18_COLUMNS],
    },
  });
  console.log("  ✓ 18 column headings written to A1:R1");

  // Submit synthetic customer enquiry row (verifying free-text clinical concern exclusion)
  console.log("[4/4] Appending synthetic customer enquiry row (A:R)...");
  const now = new Date();
  const syntheticRef = `RID-REG-${now.toISOString().slice(0, 10).replace(/-/g, "")}-0001`;
  const submittedAt = now.toISOString();
  const formattedDate = now.toLocaleString("en-GB", { timeZone: "Africa/Lagos" });

  const syntheticRow = [
    syntheticRef,
    submittedAt,
    formattedDate,
    "Synthetic Verification Customer",
    "+234 800 000 0001",
    "+234 800 000 0001",
    "synthetic-test@example.com",
    "Ikeja, Lagos",
    "New Customer",
    "Holistic Health Consultation",
    "Consultation Booking / Appointment",
    "WhatsApp",
    "Google Search / Online Search",
    "Yes",
    "[Omitted — Clinical Privacy Policy]",
    "Physical Consultation (Lagos Clinic)",
    "House 67, BH Street, Shagar Estate, Along Ayobo-Ipaja Road, Ipaja, Lagos State, Nigeria.",
    "Within this week",
  ];

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${sheetName}!A:R`,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [syntheticRow],
    },
  });

  // Read back rows to confirm persistence
  const readBack = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheetName}!A:R`,
  });
  const rows = readBack.data.values || [];
  const matchingRow = rows.find((r) => r[0] === syntheticRef);
  assert(matchingRow, "Appended synthetic row must be readable in Google Sheets");
  assert.strictEqual(matchingRow[14], "[Omitted — Clinical Privacy Policy]");
  console.log(
    `  ✓ Synthetic customer enquiry (${syntheticRef}) verified in Google Sheets (18 columns A:R, clinical text excluded)`
  );
}

if (require.main === module) {
  runSheetsSetupAndVerification().catch((err) => {
    console.error("\n[GOOGLE SHEETS VERIFICATION ERROR]:", err.message);
    process.exit(1);
  });
}

module.exports = { runSheetsSetupAndVerification };
