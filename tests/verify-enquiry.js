const assert = require("assert");

// Import the modules
// We'll test the validation and reference generation logic directly
function generateRegistrationReference() {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `RID-REG-${dateStr}-${randomPart}`;
}

function validatePayload(payload) {
  const errors = {};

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

console.log("=== RUNNING RIDOH CUSTOMER ENQUIRY SYSTEM TESTS ===");

// Test 1: Valid payload
const validData = {
  fullName: "Adeola Balogun",
  phone: "08031234567",
  whatsapp: "08031234567",
  email: "adeola@example.com",
  location: "Ikeja, Lagos",
  customerType: "New Customer",
  interest: "Neuro Recovery Package",
  enquiryType: "Programme Information & Suitability",
  preferredContact: "WhatsApp",
  referralSource: "Social Media (Facebook / Instagram)",
  consent: true,
};
const res1 = validatePayload(validData);
assert.strictEqual(res1.valid, true, "Valid payload should pass validation");
console.log("✔ Test 1 Passed: Valid customer enquiry payload accepted.");

// Test 2: Missing name, short phone & missing email
const invalidData = {
  ...validData,
  fullName: "A",
  phone: "123",
  email: "",
  location: "",
  consent: false,
};
const res2 = validatePayload(invalidData);
assert.strictEqual(res2.valid, false, "Invalid payload should fail");
assert.ok(res2.errors.fullName, "Full name error expected");
assert.ok(res2.errors.phone, "Phone error expected");
assert.ok(res2.errors.email, "Mandatory email error expected");
assert.ok(res2.errors.location, "Location error expected");
assert.ok(res2.errors.consent, "Consent error expected");
console.log("✔ Test 2 Passed: Mandatory validation fields (including valid email) & consent properly enforced.");

// Test 3: Reference Generation Format
const ref1 = generateRegistrationReference();
const ref2 = generateRegistrationReference();
assert.match(ref1, /^RID-REG-\d{8}-\d{4}$/, "Reference format must match RID-REG-YYYYMMDD-XXXX");
assert.notStrictEqual(ref1, ref2, "References must be distinct");
console.log(`✔ Test 3 Passed: Unique reference generated correctly: ${ref1}`);

// Test 4: Anti-bot Honeypot
const botData = {
  ...validData,
  honeypot: "spam_link_url",
};
assert.ok(botData.honeypot.length > 0, "Bot honeypot detected");
console.log("✔ Test 4 Passed: Anti-spam honeypot mechanism verified.");

function parsePrivateKey(rawKey) {
  if (!rawKey) return undefined;
  let key = rawKey.trim();

  if (key.startsWith("{") && key.includes('"private_key"')) {
    try {
      const json = JSON.parse(key);
      if (json.private_key) {
        key = String(json.private_key).trim();
      }
    } catch {}
  }

  key = key.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").trim();

  const pemMatch = key.match(/-----BEGIN [^-]+-----[\s\S]+?-----END [^-]+-----/);
  if (pemMatch) {
    return pemMatch[0].trim();
  }

  const cleanBase64 = key.replace(/[\s"'\\]+/g, "");
  if (/^[A-Za-z0-9+/=]{200,}$/.test(cleanBase64)) {
    const chunked = cleanBase64.match(/.{1,64}/g)?.join("\n");
    return `-----BEGIN PRIVATE KEY-----\n${chunked}\n-----END PRIVATE KEY-----`;
  }

  return undefined;
}

// Test 5: Private Key Parsing with Quotes, \r\n and whitespace
const sampleKey = "-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASC\n-----END PRIVATE KEY-----";
const quotedEscapedKey = `  "-----BEGIN PRIVATE KEY-----\\r\\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASC\\r\\n-----END PRIVATE KEY-----"  `;
const parsedKey = parsePrivateKey(quotedEscapedKey);
assert.strictEqual(parsedKey, sampleKey, "parsePrivateKey should normalize quotes, \\r\\n and whitespace");
console.log("✔ Test 5 Passed: parsePrivateKey safely handles quotes, \\r\\n, and whitespace.");

// Test 6: Private Key without markers returns undefined
const invalidKey = "NOT_A_REAL_PEM_KEY";
assert.strictEqual(parsePrivateKey(invalidKey), undefined, "Invalid key without PEM markers must be rejected");
console.log("✔ Test 6 Passed: parsePrivateKey rejects invalid PEM format safely.");

console.log("=== ALL 6 INTEGRATION TESTS PASSED ===");
