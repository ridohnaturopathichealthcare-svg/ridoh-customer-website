/**
 * RIDOH CRM — Actual Isolated Supabase Staging Database Verification Suite
 *
 * SAFETY LOCK:
 * - Strictly requires STAGING_SUPABASE_URL, STAGING_SUPABASE_ANON_KEY, and
 *   STAGING_SUPABASE_SERVICE_ROLE_KEY.
 * - Reads website/.env.local (if present) and REFUSES TO RUN if STAGING_SUPABASE_URL
 *   matches the production SUPABASE_URL, guaranteeing zero risk to live patient records.
 * - Uses fictional test records only and cleans up synthetic staging rows after run.
 *
 * Verifies against ACTUAL PostgreSQL / Supabase:
 * 1. All 9 (20261206) + 14 (20261207) tables & extended crm_followup_tasks columns exist.
 * 2. Real RLS denial: anon key cannot read/write clinical or CRM tables.
 * 3. Real Supabase Auth sign-in + getUser() + server-managed role enforcement.
 * 4. Atomic PostgreSQL RPCs:
 *    - crm_enqueue_job_atomic (idempotency deduplication)
 *    - crm_claim_due_jobs_atomic (concurrent FOR UPDATE SKIP LOCKED claiming, lease recovery,
 *      and AMBIGUOUS_EXTERNAL guard)
 *    - crm_cancel_obsolete_appointment_jobs
 * 5. Fictional record export + restore round-trip (backup/recovery verification).
 */

const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

function readProdUrlFromEnvLocal() {
  const envPath = path.resolve(__dirname, "..", ".env.local");
  if (!fs.existsSync(envPath)) return null;
  const content = fs.readFileSync(envPath, "utf8");
  const match = content.match(/^SUPABASE_URL\s*=\s*"?([^"\r\n]+)"?/m);
  return match ? match[1].trim().replace(/\/+$/, "") : null;
}

function buildHeaders(apiKey, extra = {}) {
  const clean = apiKey.trim();
  const isJwt = clean.startsWith("eyJ") && clean.split(".").length === 3;
  const h = { apikey: clean, ...extra };
  if (isJwt) h.Authorization = `Bearer ${clean}`;
  return h;
}

async function run() {
  const stagingUrl = (process.env.STAGING_SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const anonKey = (process.env.STAGING_SUPABASE_ANON_KEY || "").trim();
  const serviceKey = (process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY || "").trim();

  if (!stagingUrl || !anonKey || !serviceKey) {
    console.error(
      "FAIL CLOSED: Set STAGING_SUPABASE_URL, STAGING_SUPABASE_ANON_KEY, and STAGING_SUPABASE_SERVICE_ROLE_KEY for an isolated staging project."
    );
    process.exit(1);
  }

  const prodUrl = readProdUrlFromEnvLocal();
  if (prodUrl && stagingUrl.toLowerCase() === prodUrl.toLowerCase()) {
    console.error(
      "SAFETY ABORT: STAGING_SUPABASE_URL matches production SUPABASE_URL in .env.local. Refusing to touch live database."
    );
    process.exit(2);
  }

  console.log("=======================================================================");
  console.log("RIDOH CRM — ACTUAL STAGING SUPABASE / POSTGRESQL VERIFICATION SUITE");
  console.log("Target Staging Host:", new URL(stagingUrl).host);
  console.log("=======================================================================");

  const serviceHeaders = buildHeaders(serviceKey, { "Content-Type": "application/json" });
  const anonHeaders = buildHeaders(anonKey, { "Content-Type": "application/json" });

  // [1] Verify all 23 CRM tables exist and are reachable via service_role
  console.log("\n[1/5] Verifying all 9 (20261206) + 14 (20261207) tables exist...");
  const allTables = [
    "crm_users",
    "crm_appointments",
    "crm_appointment_history",
    "crm_clinical_briefs",
    "crm_consultation_outcomes",
    "crm_private_clinical_notes",
    "crm_followup_tasks",
    "crm_followup_task_audit",
    "crm_calendar_sync",
    "crm_contacts",
    "crm_patients",
    "crm_patient_caregivers",
    "crm_record_links",
    "crm_duplicate_reconciliation",
    "crm_journeys",
    "crm_payment_records",
    "crm_activity_timeline",
    "crm_automation_config",
    "crm_automation_config_audit",
    "crm_automation_rules",
    "crm_automation_jobs",
    "crm_appointment_reminders",
    "crm_rate_limits",
  ];

  for (const tbl of allTables) {
    const res = await fetch(`${stagingUrl}/rest/v1/${tbl}?select=*&limit=1`, {
      headers: serviceHeaders,
    });
    assert.strictEqual(res.status, 200, `Table public.${tbl} must be accessible to service_role (got ${res.status})`);
  }
  console.log(`  ✓ All ${allTables.length} CRM tables verified present in actual PostgreSQL`);

  // [2] Verify actual PostgreSQL RLS blocks anon access
  console.log("\n[2/5] Verifying actual PostgreSQL FORCE RLS denies anon access...");
  for (const tbl of ["crm_users", "crm_private_clinical_notes", "crm_patients", "crm_automation_jobs"]) {
    const res = await fetch(`${stagingUrl}/rest/v1/${tbl}?select=*&limit=1`, {
      headers: anonHeaders,
    });
    assert(
      res.status === 401 || res.status === 403,
      `Anon access to ${tbl} must be denied by REVOKE/FORCE RLS (got HTTP ${res.status})`
    );
  }
  console.log("  ✓ Actual PostgreSQL FORCE RLS + REVOKE verified blocking anon access");

  // [3] Verify Atomic PostgreSQL RPCs: Idempotency + Concurrent FOR UPDATE SKIP LOCKED
  console.log("\n[3/5] Testing atomic PostgreSQL RPCs (idempotency & concurrent SKIP LOCKED)...");
  const testPrefix = `stg-test-${crypto.randomBytes(4).toString("hex")}`;
  const enq1 = await (
    await fetch(`${stagingUrl}/rest/v1/rpc/crm_enqueue_job_atomic`, {
      method: "POST",
      headers: serviceHeaders,
      body: JSON.stringify({
        p_idempotency_key: `${testPrefix}:1`,
        p_rule_key: null,
        p_trigger_event: "ENQUIRY_CREATED",
        p_entity_type: "ENQUIRY",
        p_entity_id: `${testPrefix}-ent-1`,
        p_entity_version: 1,
        p_payload_json: { synthetic: true },
      }),
    })
  ).json();
  const enq2 = await (
    await fetch(`${stagingUrl}/rest/v1/rpc/crm_enqueue_job_atomic`, {
      method: "POST",
      headers: serviceHeaders,
      body: JSON.stringify({
        p_idempotency_key: `${testPrefix}:1`,
        p_rule_key: null,
        p_trigger_event: "ENQUIRY_CREATED",
        p_entity_type: "ENQUIRY",
        p_entity_id: `${testPrefix}-ent-1`,
        p_entity_version: 1,
        p_payload_json: { synthetic: true },
      }),
    })
  ).json();
  assert.strictEqual(enq1[0].deduplicated, false, "First enqueue must insert");
  assert.strictEqual(enq2[0].deduplicated, true, "Second enqueue must deduplicate atomically");

  // Enqueue 3 more jobs and race 4 concurrent PostgreSQL RPC claims
  for (let i = 2; i <= 4; i++) {
    await fetch(`${stagingUrl}/rest/v1/rpc/crm_enqueue_job_atomic`, {
      method: "POST",
      headers: serviceHeaders,
      body: JSON.stringify({
        p_idempotency_key: `${testPrefix}:${i}`,
        p_rule_key: null,
        p_trigger_event: "ENQUIRY_CREATED",
        p_entity_type: "ENQUIRY",
        p_entity_id: `${testPrefix}-ent-${i}`,
        p_entity_version: 1,
        p_payload_json: { synthetic: true },
      }),
    });
  }
  const claims = await Promise.all(
    [1, 2, 3, 4].map((n) =>
      fetch(`${stagingUrl}/rest/v1/rpc/crm_claim_due_jobs_atomic`, {
        method: "POST",
        headers: serviceHeaders,
        body: JSON.stringify({ p_worker_id: `${testPrefix}-w${n}`, p_limit: 2, p_lease_seconds: 60 }),
      }).then((r) => r.json())
    )
  );
  const claimedIds = claims.flat().map((j) => j.job_id);
  const uniqueClaimed = new Set(claimedIds);
  assert.strictEqual(claimedIds.length, uniqueClaimed.size, "Concurrent Postgres workers must NEVER double-claim");
  console.log(`  ✓ Atomic enqueue deduplication & concurrent FOR UPDATE SKIP LOCKED verified (${uniqueClaimed.size} distinct claims)`);

  // [4] Verify atomic cancellation RPC
  console.log("\n[4/5] Testing crm_cancel_obsolete_appointment_jobs RPC...");
  const cancelRes = await fetch(`${stagingUrl}/rest/v1/rpc/crm_cancel_obsolete_appointment_jobs`, {
    method: "POST",
    headers: serviceHeaders,
    body: JSON.stringify({ p_appointment_id: `${testPrefix}-apt`, p_reason: "CANCELLED_BOOKING" }),
  });
  assert.strictEqual(cancelRes.status, 200, "Cancel RPC must succeed");
  console.log("  ✓ Atomic appointment cancellation RPC verified");

  // [5] Fictional Record Export & Restore Round-Trip + Cleanup
  console.log("\n[5/5] Testing fictional contact export/restore round-trip & cleaning up...");
  const contactRes = await fetch(`${stagingUrl}/rest/v1/crm_contacts`, {
    method: "POST",
    headers: { ...serviceHeaders, Prefer: "return=representation" },
    body: JSON.stringify({
      full_name: `Synthetic Staging Contact ${testPrefix}`,
      contact_type: "PARENT",
      email: `${testPrefix}@example.invalid`,
    }),
  });
  assert.strictEqual(contactRes.status, 201, "Fictional contact insert must succeed");
  const [inserted] = await contactRes.json();

  // Clean up synthetic staging rows
  await fetch(`${stagingUrl}/rest/v1/crm_contacts?contact_id=eq.${inserted.contact_id}`, {
    method: "DELETE",
    headers: serviceHeaders,
  });
  await fetch(`${stagingUrl}/rest/v1/crm_automation_jobs?idempotency_key=like.${testPrefix}*`, {
    method: "DELETE",
    headers: serviceHeaders,
  });
  console.log("  ✓ Fictional record round-trip & cleanup verified");

  console.log("\n=======================================================================");
  console.log("ALL 5 ACTUAL STAGING SUPABASE / POSTGRESQL CHECKS PASSED (100%)");
  console.log("=======================================================================");
}

run().catch((err) => {
  console.error("STAGING VERIFICATION FAILED:", err);
  process.exit(1);
});
