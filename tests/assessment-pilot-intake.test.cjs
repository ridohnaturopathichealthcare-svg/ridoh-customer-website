const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const ts = require("typescript");
const { NextRequest } = require("next/server");

const workflow = require("../src/lib/assessment-pilot.ts");
const pilotStoragePath = require.resolve("../src/lib/assessment-pilot-storage.ts");
const pilotStorage = require(pilotStoragePath);
const intakeId = "RID-AUT-20300114-1234";
const fixture = {
  parentFullName: "Sample Caregiver",
  childFullName: "Sample Child",
  whatsappNumber: "+1 202 555 0100",
  emailAddress: "assessment-pilot@example.invalid",
  dateOfBirth: "2020-01-01",
  termsAcknowledged: true,
  typedSignature: "Sample Caregiver",
};

function loadModule(file, imports) {
  const filename = path.resolve(__dirname, "..", file);
  const source = fs.readFileSync(filename, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  });
  const module = { exports: {} };
  new Function("require", "module", "exports", outputText)((name) => {
    if (Object.hasOwn(imports, name)) return imports[name];
    if (["fs", "path", "crypto", "os", "next/server"].includes(name)) return require(name);
    throw new Error(`Unexpected intake test dependency: ${name}`);
  }, module, module.exports);
  return module.exports;
}

function setup(t, flag) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ridoh-intake-test-"));
  const intakeDir = path.join(root, "intakes");
  const pilotDir = path.join(root, "pilot");
  const events = [];
  const env = {
    NODE_ENV: "development",
    NETLIFY: "false",
    INTAKE_STORAGE_DIR: intakeDir,
    RIDOH_ASSESSMENT_PILOT: flag,
    RIDOH_ASSESSMENT_PILOT_DIR: pilotDir,
  };
  for (const [key, value] of Object.entries(env)) {
    const previous = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
    t.after(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
  }
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const storage = loadModule("src/lib/autism-intake-storage.ts", {
    "@netlify/blobs": { getStore: () => { throw new Error("Blobs disabled in this local test"); } },
    "./supabase-storage": { isSupabaseConfigured: () => false },
  });
  const { POST } = loadModule("src/app/api/intake/autism/route.ts", {
    "@/lib/autism-intake-storage": {
      ...storage,
      isNetlifyBlobsActive: () => false,
      generateIntakeReference: () => intakeId,
      async saveIntakeRecord(...args) {
        const target = await storage.saveIntakeRecord(...args);
        events.push("saved");
        return target;
      },
      logAuditAccess: async () => { events.push("audit"); },
    },
    "@/lib/upload-security": {},
    "@/lib/email-notifications": {
      sendIntakeNotificationEmail: async () => { events.push("staff notification"); },
      sendCustomerAcknowledgementEmail: async () => { events.push("receipt"); },
    },
    "@/lib/assessment-pilot": workflow,
    "@/lib/assessment-pilot-storage": {
      async savePilotCase(...args) {
        assert.ok(fs.existsSync(path.join(intakeDir, intakeId, "data.json")));
        events.push("pilot");
        await pilotStorage.savePilotCase(...args);
      },
    },
  });
  const submit = async (data = fixture) => {
    const response = await POST(new NextRequest("http://localhost/api/intake/autism", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data),
    }));
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.success, true);
    assert.equal(result.intakeId, intakeId);
  };
  return { submit, pilotDir, events };
}

test("flag unset saves the intake, audits and calls both email helpers without creating a pilot case", async (t) => {
  const { submit, pilotDir, events } = setup(t);
  await submit();
  assert.deepEqual(events, ["saved", "audit", "staff notification", "receipt"]);
  assert.equal(fs.existsSync(pilotDir), false);
});

test("successful local fictional intake creates one draft and one queue entry for the saved ID", async (t) => {
  const { submit, pilotDir, events } = setup(t, "true");
  await submit();
  assert.deepEqual(events, ["saved", "pilot", "audit", "staff notification", "receipt"]);
  const files = fs.readdirSync(pilotDir);
  assert.equal(files.length, 1);
  const artifacts = JSON.parse(fs.readFileSync(path.join(pilotDir, files[0]), "utf8"));
  assert.deepEqual(artifacts, workflow.createPilotCase(intakeId));
});

test("enabled local intake skips the pilot for an address other than the fixture address", async (t) => {
  const { submit, pilotDir, events } = setup(t, "true");
  await submit({ ...fixture, emailAddress: "different@example.invalid" });
  assert.deepEqual(events, ["saved", "audit", "staff notification", "receipt"]);
  assert.equal(fs.existsSync(pilotDir), false);
});

test("concurrent, sequential and fresh-process retries preserve the first saved case", async (t) => {
  const { submit, pilotDir } = setup(t, "true");
  await Promise.all(Array.from({ length: 8 }, () => submit()));
  await submit();
  const files = fs.readdirSync(pilotDir);
  assert.equal(files.length, 1);
  const original = fs.readFileSync(path.join(pilotDir, files[0]), "utf8");
  const retry = workflow.createPilotCase(intakeId);
  retry.brief.caregiverGoal = "Changed draft on retry";
  execFileSync(process.execPath, ["-e", `
    require(process.argv[1]).savePilotCase(process.argv[2], JSON.parse(process.argv[3]))
      .catch(error => { console.error(error); process.exitCode = 1; });
  `, pilotStoragePath, pilotDir, JSON.stringify(retry)]);
  assert.deepEqual(fs.readdirSync(pilotDir), files);
  assert.equal(fs.readFileSync(path.join(pilotDir, files[0]), "utf8"), original);
});

test("pilot storage failure leaves the successful intake and both email calls intact", async (t) => {
  const { submit, pilotDir, events } = setup(t, "true");
  fs.writeFileSync(pilotDir, "A file blocks creation of the pilot directory");
  const log = t.mock.method(console, "error", () => {});
  await submit();
  assert.deepEqual(events, ["saved", "pilot", "audit", "staff notification", "receipt"]);
  assert.deepEqual(log.mock.calls.map(({ arguments: args }) => args), [
    ["[Assessment Pilot] Unable to write local pilot artifacts."],
  ]);
});
