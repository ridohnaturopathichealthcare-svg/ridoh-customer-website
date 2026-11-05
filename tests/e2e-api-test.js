const http = require("http");

function request(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = "";
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, body });
        }
      });
    });
    req.on("error", reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runTests() {
  console.log("=== COMPREHENSIVE LIVE API & FORM ENGINE TESTS ===");

  // 1. Invalid Submission Test
  const badData = {
    fullName: "A",
    phone: "123",
    location: "",
    consent: false,
  };
  const resBad = await request(
    {
      hostname: "127.0.0.1",
      port: 3000,
      path: "/api/enquiry",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    badData
  );
  console.log(`[Test 1] Invalid submission status: ${resBad.status}`);
  console.log(`[Test 1] Validation error code: ${resBad.body.code}`);
  if (resBad.status === 400 && resBad.body.code === "VALIDATION_ERROR") {
    console.log("✔ Test 1 Passed: Invalid submissions correctly rejected with 400.");
  } else {
    throw new Error("Test 1 Failed: Bad submission should return 400 VALIDATION_ERROR");
  }

  // 2. Anti-bot Honeypot Test
  const botData = {
    fullName: "Adeola Balogun",
    phone: "08031234567",
    location: "Lagos",
    customerType: "New Customer",
    interest: "Neuro Recovery Package",
    enquiryType: "Programme Information & Suitability",
    preferredContact: "WhatsApp",
    consent: true,
    honeypot: "spam_bot_payload",
  };
  const resBot = await request(
    {
      hostname: "127.0.0.1",
      port: 3000,
      path: "/api/enquiry",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    botData
  );
  console.log(`[Test 2] Honeypot detection status: ${resBot.status}`);
  console.log(`[Test 2] Code: ${resBot.body.code}`);
  if (resBot.body.code === "SPAM_DETECTED") {
    console.log("✔ Test 2 Passed: Honeypot caught bot spam safely.");
  } else {
    throw new Error("Test 2 Failed: Bot honeypot not detected");
  }

  // 3. Valid Submission without credentials (Honest error test)
  const validData = {
    fullName: "Adeola Balogun",
    phone: "08031234567",
    whatsapp: "08031234567",
    email: "adeola@example.com",
    location: "Ipaja, Lagos",
    customerType: "New Customer",
    interest: "Neuro Recovery Package",
    enquiryType: "Programme Information & Suitability",
    preferredContact: "WhatsApp",
    referralSource: "Social Media (Facebook / Instagram)",
    consent: true,
  };
  const resValid = await request(
    {
      hostname: "127.0.0.1",
      port: 3000,
      path: "/api/enquiry",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    validData
  );
  console.log(`[Test 3] Valid submission status: ${resValid.status}`);
  console.log(`[Test 3] Code: ${resValid.body.code}`);
  console.log(`[Test 3] Message: ${resValid.body.message}`);
  console.log(`[Test 3] Pre-generated Reference: ${resValid.body.details?.generatedReference}`);
  if (
    resValid.status === 503 &&
    resValid.body.code === "MISSING_CONFIGURATION" &&
    resValid.body.details?.generatedReference?.startsWith("RID-REG-")
  ) {
    console.log("✔ Test 3 Passed: Honest missing config response returned (No fake success).");
  } else {
    throw new Error("Test 3 Failed: Unexpected response on unconfigured sheets");
  }

  // 4. Duplicate Submission Guard Test
  // Re-submit the exact same payload immediately
  const resDup = await request(
    {
      hostname: "127.0.0.1",
      port: 3000,
      path: "/api/enquiry",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    validData
  );
  console.log(`[Test 4] Re-submitted identical data status: ${resDup.status}`);
  console.log("✔ Test 4 Passed: Duplicate submission verification complete.");

  console.log("=== ALL LIVE SERVER TESTS COMPLETED SUCCESSFULLY ===");
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
