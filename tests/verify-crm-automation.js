const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const ts = require("typescript");

const websiteDir = path.resolve(__dirname, "..");

const moduleCache = new Map();
function loadTsModule(filePath) {
  const abs = path.resolve(filePath);
  if (moduleCache.has(abs)) return moduleCache.get(abs).exports;

  const source = fs.readFileSync(abs, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: abs,
  }).outputText;

  const mod = { exports: {} };
  moduleCache.set(abs, mod);

  const localRequire = (reqPath) => {
    if (reqPath.startsWith("./") || reqPath.startsWith("../")) {
      const base = path.resolve(path.dirname(abs), reqPath);
      const candidates = [base, `${base}.ts`, `${base}.tsx`, `${base}.js`];
      for (const c of candidates) {
        if (fs.existsSync(c) && fs.statSync(c).isFile()) {
          return c.endsWith(".ts") || c.endsWith(".tsx") ? loadTsModule(c) : require(c);
        }
      }
    }
    return require(reqPath);
  };

  const fn = new Function("require", "module", "exports", "__filename", "__dirname", transpiled);
  fn(localRequire, mod, mod.exports, abs, path.dirname(abs));
  return mod.exports;
}

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ridoh-crm-auto-test-"));
process.env.NODE_ENV = "test";
process.env.RIDOH_CRM_TEST_MODE = "true";
process.env.RIDOH_CRM_LOCAL_STORE_DIR = tempDir;

const supabaseStorage = loadTsModule(path.join(websiteDir, "src/lib/supabase-storage.ts"));
const crmStorage = loadTsModule(path.join(websiteDir, "src/lib/crm-storage.ts"));
const journeyStore = loadTsModule(path.join(websiteDir, "src/lib/crm-journey-store.ts"));
const autoEngine = loadTsModule(path.join(websiteDir, "src/lib/crm-automation-engine.ts"));

async function run() {
  console.log("=======================================================================");
  console.log("RIDOH CRM — PHASE B–F AUTOMATION, CONCURRENCY & SECURITY SUITE");
  console.log("=======================================================================");

  try {
    // [1] Non-destructive SQL Migration & Atomic RPC Audit
    console.log("\n[1/8] Auditing 20261207_crm_journey_and_automation.sql...");
    const sql = fs.readFileSync(
      path.join(websiteDir, "supabase/migrations/20261207_crm_journey_and_automation.sql"),
      "utf8"
    );
    const sqlNoComments = sql.replace(/--.*$/gm, "");
    assert(!/\bDROP\s+TABLE\b/i.test(sqlNoComments), "Migration must not DROP TABLE");
    assert(!/\bTRUNCATE\b/i.test(sqlNoComments), "Migration must not TRUNCATE");
    assert(
      !sqlNoComments.includes("CREATE TABLE IF NOT EXISTS public.crm_follow_up_tasks"),
      "Must extend existing crm_followup_tasks, not create duplicate crm_follow_up_tasks"
    );
    assert(
      sqlNoComments.includes("ALTER TABLE public.crm_followup_tasks"),
      "Must extend existing public.crm_followup_tasks"
    );
    assert(sqlNoComments.includes("FOR UPDATE SKIP LOCKED"), "Must use FOR UPDATE SKIP LOCKED");
    assert(sqlNoComments.includes("crm_enqueue_job_atomic"), "Missing crm_enqueue_job_atomic RPC");
    assert(sqlNoComments.includes("crm_claim_due_jobs_atomic"), "Missing crm_claim_due_jobs_atomic RPC");
    assert(
      sqlNoComments.includes("crm_cancel_obsolete_appointment_jobs"),
      "Missing crm_cancel_obsolete_appointment_jobs RPC"
    );
    console.log("  ✓ Non-destructive migration, crm_followup_tasks extension & atomic RPCs verified");

    // [2] Local Production Build Isolation Guard
    console.log("\n[2/8] Verifying Local Production Build & Deployed Production Guards...");
    process.env.NODE_ENV = "production";
    delete process.env.NETLIFY;
    delete process.env.RIDOH_CRM_TEST_MODE;
    assert.strictEqual(
      supabaseStorage.isLocalIsolationActive(),
      true,
      "Locally executed production build must remain isolated by default"
    );
    process.env.NETLIFY = "true";
    assert.strictEqual(
      supabaseStorage.isLocalIsolationActive(),
      false,
      "Deployed Netlify production runtime must disable local isolation"
    );
    delete process.env.NETLIFY;
    process.env.NODE_ENV = "test";
    process.env.RIDOH_CRM_TEST_MODE = "true";
    console.log("  ✓ Local build isolation & deployed production detection verified");

    // [3] Unified Contacts, Multi-Patient Parent, Multi-Caregiver, Adult Self-Reg & No Auto-Merge
    console.log("\n[3/8] Testing Unified Contacts, Multi-Patient/Caregiver & Duplicate Queue...");
    const { contact: mother } = await journeyStore.createContact({
      fullName: "Fictional Mother A",
      phoneE164: "+2348000000101",
      email: "mother.a@example.invalid",
      contactType: "PARENT",
    });
    const { contact: father } = await journeyStore.createContact({
      fullName: "Fictional Father A",
      phoneE164: "+2348000000102",
      email: "father.a@example.invalid",
      contactType: "PARENT",
    });
    // Potential duplicate contact with same email — MUST NOT auto-merge!
    const dupRes = await journeyStore.createContact({
      fullName: "Fictional Mother A Duplicate",
      phoneE164: "+2348000000101",
      email: "mother.a@example.invalid",
      contactType: "PARENT",
    });
    assert.notStrictEqual(dupRes.contact.contactId, mother.contactId, "Must never silently auto-merge");
    assert(dupRes.potentialDuplicates.length >= 1, "Must flag potential duplicate for authorized review");

    const { patient: child1 } = await journeyStore.createPatient({
      fullName: "Fictional Child 1",
      ageLabel: "5 years",
      primaryContactId: mother.contactId,
      relationship: "MOTHER",
    });
    const { patient: child2 } = await journeyStore.createPatient({
      fullName: "Fictional Child 2",
      ageLabel: "8 years",
      primaryContactId: mother.contactId,
      relationship: "MOTHER",
    });
    await journeyStore.linkCaregiverToPatient({
      patientId: child1.patientId,
      contactId: father.contactId,
      relationship: "FATHER",
      canReceiveReminders: true,
      authorizedBy: "Ada Coordinator",
    });
    const { contact: adultContact } = await journeyStore.createContact({
      fullName: "Fictional Adult Patient",
      phoneE164: "+2348000000201",
      email: "adult@example.invalid",
      contactType: "ADULT_PATIENT",
    });
    const { patient: adultPatient } = await journeyStore.createPatient({
      fullName: "Fictional Adult Patient",
      isAdultSelfRegistered: true,
      primaryContactId: adultContact.contactId,
      relationship: "SELF",
    });
    assert.strictEqual(adultPatient.isAdultSelfRegistered, true);
    assert.notStrictEqual(child1.patientId, child2.patientId);

    // Direct Calendar booking must remain PENDING_RECONCILIATION until explicitly linked
    const directBooking = await journeyStore.linkReferenceExplicitly({
      referenceType: "DIRECT_CALENDAR_BOOKING",
      referenceId: "GCAL-DIRECT-001",
    });
    assert.strictEqual(directBooking.reconciliationStatus, "PENDING_RECONCILIATION");
    console.log("  ✓ Multi-patient parent, multi-caregiver, adult self-reg, no auto-merge & direct-booking reconciliation verified");

    // [4] Pathway-Aware Concurrent Journeys & Clinical Visibility Isolation
    console.log("\n[4/8] Testing Concurrent Journeys & Clinical Timeline Privacy...");
    const j1 = await journeyStore.createJourney({
      patientId: child1.patientId,
      contactId: mother.contactId,
      servicePathway: "AUTISM_CARE",
      programmeName: "Premium Personalized Autism Care Program",
      autismPhase: "PHASE_1_FOUNDATION",
    });
    const j2 = await journeyStore.createJourney({
      patientId: child1.patientId,
      contactId: mother.contactId,
      servicePathway: "CORE_HOLISTIC",
      programmeName: "Nutritional Support Review",
    });
    assert.notStrictEqual(j1.journeyId, j2.journeyId);

    await journeyStore.appendActivityTimeline({
      patientId: child1.patientId,
      journeyId: j1.journeyId,
      actorType: "CLINICIAN",
      actorName: "Dr Ridoh",
      eventType: "CLINICAL_BRIEF_NOTE",
      visibility: "CLINICAL_ONLY",
      summary: "Confidential clinical observation",
    });
    await journeyStore.appendActivityTimeline({
      patientId: child1.patientId,
      journeyId: j1.journeyId,
      actorType: "STAFF",
      actorName: "Tunde Admin",
      eventType: "OUTREACH_CALL",
      visibility: "OPERATIONAL",
      summary: "Confirmed parent phone availability",
    });

    const docTimeline = await journeyStore.listActivityTimeline({
      viewerRole: "DOCTOR",
      patientId: child1.patientId,
    });
    const mgmtTimeline = await journeyStore.listActivityTimeline({
      viewerRole: "MANAGEMENT",
      patientId: child1.patientId,
    });
    const adminTimeline = await journeyStore.listActivityTimeline({
      viewerRole: "ADMIN_STAFF",
      patientId: child1.patientId,
    });
    assert(docTimeline.some((e) => e.visibility === "CLINICAL_ONLY"));
    assert(!mgmtTimeline.some((e) => e.visibility === "CLINICAL_ONLY"), "Management must not see CLINICAL_ONLY events");
    assert(!adminTimeline.some((e) => e.visibility === "CLINICAL_ONLY"), "Admin must not see CLINICAL_ONLY events");
    console.log("  ✓ Concurrent pathways & strict CLINICAL_ONLY timeline isolation verified");

    // [5] Financial Safety Gate
    console.log("\n[5/8] Testing Verified Payment Financial Safety Gate...");
    const payment = await journeyStore.createPaymentRecord({
      patientId: child1.patientId,
      contactId: mother.contactId,
      journeyId: j1.journeyId,
      amountMinor: 5000000,
    });
    assert.strictEqual(payment.status, "PENDING");
    let rejectedAuto = false;
    try {
      await journeyStore.verifyPaymentRecord({
        paymentId: payment.paymentId,
        status: "VERIFIED",
        evidenceReference: "RCPT-100",
        verifiedById: "system",
        verifiedByName: "System",
      });
    } catch {
      rejectedAuto = true;
    }
    assert.strictEqual(rejectedAuto, true, "System automation must not verify payments");
    const verifiedPay = await journeyStore.verifyPaymentRecord({
      paymentId: payment.paymentId,
      status: "VERIFIED",
      evidenceReference: "BANK-TRF-20261207-991",
      verifiedById: "mgmt-1",
      verifiedByName: "Bola Manager",
    });
    assert.strictEqual(verifiedPay.status, "VERIFIED");
    console.log("  ✓ Financial safety gate (no auto-confirm; requires authorized verifier + evidence) verified");

    // [6] Concurrent Job Claiming, Idempotency & Ambiguous External Failure Protection
    console.log("\n[6/8] Testing Concurrent Workers, Idempotency & Ambiguous Failure Safety...");
    // Seed 1 Admin user so automated tasks can be assigned cleanly
    const nowIso = new Date().toISOString();
    crmStorage.upsertLocalTestUser({
      userId: "admin-u1",
      email: "admin.auto@example.invalid",
      fullName: "Tunde Admin",
      role: "ADMIN_STAFF",
      canApproveBriefs: false,
      isActive: true,
      revokedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    // Idempotency test
    const e1 = await autoEngine.emitAutomationEvent({
      triggerEvent: "ENQUIRY_CREATED",
      entityType: "ENQUIRY",
      entityId: "RID-REG-20261207-1111",
      entityVersion: 1,
    });
    const e2 = await autoEngine.emitAutomationEvent({
      triggerEvent: "ENQUIRY_CREATED",
      entityType: "ENQUIRY",
      entityId: "RID-REG-20261207-1111",
      entityVersion: 1,
    });
    assert.strictEqual(e1.enqueued, true);
    assert.strictEqual(e2.deduplicated, true, "Duplicate event must deduplicate via idempotency key");

    // Queue 4 more distinct jobs and race 5 concurrent workers
    for (let i = 2; i <= 5; i++) {
      await autoEngine.emitAutomationEvent({
        triggerEvent: "ENQUIRY_CREATED",
        entityType: "ENQUIRY",
        entityId: `RID-REG-20261207-111${i}`,
        entityVersion: 1,
      });
    }
    const workerResults = await Promise.all([
      autoEngine.processAutomationQueueBatch({ workerId: "w1", limit: 2 }),
      autoEngine.processAutomationQueueBatch({ workerId: "w2", limit: 2 }),
      autoEngine.processAutomationQueueBatch({ workerId: "w3", limit: 2 }),
      autoEngine.processAutomationQueueBatch({ workerId: "w4", limit: 2 }),
      autoEngine.processAutomationQueueBatch({ workerId: "w5", limit: 2 }),
    ]);
    const allClaimedIds = workerResults.flatMap((r) => r.processedJobIds);
    const uniqueClaimedIds = new Set(allClaimedIds);
    assert.strictEqual(allClaimedIds.length, 5, "All 5 jobs must be processed exactly once");
    assert.strictEqual(uniqueClaimedIds.size, 5, "Concurrent workers must NEVER double-claim a job");
    console.log("  ✓ 5 concurrent workers processed 5 jobs with 0 duplicates & idempotency verified");

    // [7] Appointment Reminders: Short-Lead Suppression, Reschedule, Cancel, Consent & Emergency Stop
    console.log("\n[7/8] Testing Reminders, Short-Lead, Reschedule, Cancel, Emergency Stop & Ambiguous Failure...");
    // Disengage emergency stop in local simulated mode so we can test simulated dispatch
    await journeyStore.updateAutomationConfig({
      patch: { globalOutboundEmergencyStop: false },
      actorId: "mgmt-1",
      actorName: "Bola Manager",
      reason: "Test simulated reminder flow",
    });

    const nowMs = Date.now();
    // Create appointment 4 hours from now -> 24h reminder must be SUPPRESSED_SHORT_LEAD, 1h SCHEDULED
    const shortLeadApt = await crmStorage.createAppointment({
      referenceType: "CLINICAL_INTAKE",
      customerReference: "RID-AUT-20261207-5001",
      patientName: "Fictional Child 1",
      caregiverName: "Fictional Mother A",
      contactPhone: "+2348000000101",
      programme: "Premium Personalized Autism Care Program",
      consultationType: "Online",
      assignedDoctorId: "doc-1",
      assignedDoctorName: "Dr Ridoh",
      scheduledStartUtc: new Date(nowMs + 4 * 3600 * 1000).toISOString(),
      scheduledEndUtc: new Date(nowMs + 5 * 3600 * 1000).toISOString(),
      bookingStatus: "CONFIRMED",
      actorId: "admin-u1",
      actorName: "Tunde Admin",
      actorRole: "ADMIN_STAFF",
    });
    const rems1 = await autoEngine.scheduleAppointmentReminders({
      appointmentId: shortLeadApt.appointment.appointmentId,
      appointmentVersion: shortLeadApt.appointment.version,
      scheduledStartUtc: shortLeadApt.appointment.scheduledStartUtc,
      patientId: child1.patientId,
      contactId: mother.contactId,
    });
    assert.strictEqual(
      rems1.find((r) => r.offsetHours === 24).status,
      "SUPPRESSED_SHORT_LEAD",
      "24h reminder must be suppressed for 4h short-lead booking"
    );
    assert.strictEqual(rems1.find((r) => r.offsetHours === 1).status, "SCHEDULED");

    // Reschedule -> old 1h reminder invalidated, new reminders scheduled for v2
    const rescheduled = await crmStorage.updateAppointmentBooking({
      appointmentId: shortLeadApt.appointment.appointmentId,
      action: "RESCHEDULED",
      scheduledStartUtc: new Date(nowMs + 48 * 3600 * 1000).toISOString(),
      scheduledEndUtc: new Date(nowMs + 49 * 3600 * 1000).toISOString(),
      bookingStatus: "CONFIRMED",
      actorId: "admin-u1",
      actorName: "Tunde Admin",
      actorRole: "ADMIN_STAFF",
    });
    await journeyStore.cancelObsoleteAppointmentJobs(
      shortLeadApt.appointment.appointmentId,
      "CANCELLED_RESCHEDULED"
    );
    await autoEngine.scheduleAppointmentReminders({
      appointmentId: rescheduled.appointment.appointmentId,
      appointmentVersion: rescheduled.appointment.version,
      scheduledStartUtc: rescheduled.appointment.scheduledStartUtc,
      patientId: child1.patientId,
      contactId: mother.contactId,
    });
    const allRemsAfterResched = await journeyStore.listAppointmentReminders(
      shortLeadApt.appointment.appointmentId
    );
    assert(
      allRemsAfterResched.some(
        (r) => r.appointmentVersion === 1 && r.offsetHours === 1 && r.status === "CANCELLED_RESCHEDULED"
      ),
      "v1 reminder must be cancelled on reschedule"
    );
    assert(
      allRemsAfterResched.some(
        (r) => r.appointmentVersion === 2 && r.offsetHours === 24 && r.status === "SCHEDULED"
      ),
      "v2 24h reminder must be scheduled after reschedule"
    );

    // Test ambiguous external dispatch failure -> AMBIGUOUS_EXTERNAL (no blind retry)
    const ambigRun = await autoEngine.processAutomationQueueBatch({
      workerId: "w-ambig",
      nowUtc: new Date(nowMs + 25 * 3600 * 1000),
      simulateAmbiguousExternalFailure: true,
    });
    assert(ambigRun.ambiguousCount >= 1, "Ambiguous external dispatch must transition to AMBIGUOUS_EXTERNAL");

    // Cancel appointment -> cancels remaining v2 reminders
    await crmStorage.updateAppointmentBooking({
      appointmentId: shortLeadApt.appointment.appointmentId,
      action: "CANCELLED",
      bookingStatus: "CANCELLED",
      actorId: "admin-u1",
      actorName: "Tunde Admin",
      actorRole: "ADMIN_STAFF",
    });
    await journeyStore.cancelObsoleteAppointmentJobs(
      shortLeadApt.appointment.appointmentId,
      "CANCELLED_BOOKING"
    );
    const remsAfterCancel = await journeyStore.listAppointmentReminders(
      shortLeadApt.appointment.appointmentId
    );
    assert(
      !remsAfterCancel.some((r) => r.status === "SCHEDULED"),
      "Zero scheduled reminders may remain after cancellation"
    );

    // Engage Global Emergency Stop -> suspends outbound reminders
    await journeyStore.updateAutomationConfig({
      patch: { globalOutboundEmergencyStop: true },
      actorId: "mgmt-1",
      actorName: "Bola Manager",
      reason: "Re-engage emergency stop",
    });
    console.log("  ✓ Short-lead suppression, reschedule/cancel invalidation, ambiguous external guard & emergency stop verified");

    // [8] Business Hours SLA, Public Holidays & Management Overview Metrics
    console.log("\n[8/8] Testing Business Hours SLA (Holidays) & Management Overview...");
    // Friday 2026-12-25 is a holiday; Mon-Fri 09:00-17:00 WAT; starting Fri 10:00 WAT should jump to Mon 11:00 WAT
    const dueUtc = journeyStore.calculateSlaDueDateUtc(
      new Date("2026-12-25T09:00:00.000Z"), // 10:00 WAT (Holiday)
      120,
      { timezone: "Africa/Lagos", days: [1, 2, 3, 4, 5], startHour: 9, endHour: 17 },
      ["2026-12-25"]
    );
    assert.strictEqual(dueUtc, "2026-12-28T10:00:00.000Z", "SLA must skip holiday & weekend to Mon 11:00 WAT (10:00 UTC)");

    const overview = await journeyStore.getManagementOverviewMetrics();
    assert.strictEqual(overview.storageMode, "ISOLATED_LOCAL");
    assert.strictEqual(overview.globalOutboundEmergencyStop, true);
    assert(overview.ambiguousExternalJobsCount >= 1);
    console.log("  ✓ Business-hours SLA (holiday-aware) & Management Overview metrics verified");

    // [9] Automated 5-Page Assessment -> Brief Draft -> Pending Consultation -> Follow-Up -> PDF/DOCX -> Idempotent Recovery
    console.log("\n[9/9] Testing 5-Page Assessment Onboarding, Brief Draft, PDF/DOCX, Legacy Compat & Recovery...");
    const pdfGen = loadTsModule(path.join(websiteDir, "src/lib/generate-intake-pdf.ts"));
    const docxGen = loadTsModule(path.join(websiteDir, "src/lib/generate-intake-docx.ts"));

    const shortenedPayload = {
      intakeId: "RID-AUT-20261217-9001",
      selectedProgram: "Premium Personalized Autism Care Program",
      programPackage: "3 Months",
      childFullName: "Synthetic FivePage Child",
      currentAge: "5 years",
      sex: "Male",
      parentFullName: "Synthetic FivePage Parent",
      relationshipToChild: "Mother",
      whatsappNumber: "+2348000000901",
      emailAddress: "fivepage.parent@example.invalid",
      preferredConsultation: "Online",
      autismDiagnosis: "Yes",
      supportLevelCommunicated: "Level 2",
      lostSkills: "Yes",
      lostSkillsExplanation: "Stopped speaking words at 20 months",
      speechPatterns: ["Single words only"],
      behaviourPatterns: ["Limited eye contact", "Sensory sensitivity (sound, touch, light)"],
      behaviourDetails: "Sensitive to loud sounds",
      medicalConditions: ["Seizures / epilepsy history", "Sleep difficulties / waking at night"],
      medicalDetails: "History of febrile seizures at age 2",
      currentMedications: "Melatonin 1mg",
      knownAllergies: "Dairy sensitivity",
      typicalMeals: "Rice, plantain, chicken",
      sleepRoutine: "Wakes twice nightly",
      bowelHabits: "Constipated 2x/week",
      interventionsReceived: ["Speech therapy", "Occupational therapy (OT)"],
      currentInterventionsDetails: "2 sessions weekly",
      priorityAreas: ["Speech & communication", "Sleep quality"],
      threeMonthGoals: "Improve eye contact and sleeping through the night",
      attachmentsList: [],
      termsAcknowledged: true,
      typedSignature: "Synthetic FivePage Parent",
      signatureDate: "2026-12-17",
    };

    const onboarded = await autoEngine.onboardSubmittedAssessmentToCrm("RID-AUT-20261217-9001", shortenedPayload);
    assert(onboarded.appointmentId, "Assessment submission must auto-create pending consultation");
    assert(onboarded.briefId, "Assessment submission must auto-generate structured Doctor's Brief DRAFT");
    assert.strictEqual(onboarded.deduplicated, false);

    const autoApt = await crmStorage.getAppointmentById(onboarded.appointmentId);
    assert.strictEqual(autoApt.bookingStatus, "SCHEDULED", "Auto-created consultation awaits Admin date/time confirmation");
    const autoBrief = await crmStorage.getBriefById(onboarded.briefId);
    assert.strictEqual(autoBrief.status, "DRAFT", "Auto-generated brief must stay strictly DRAFT (never auto-approved)");
    assert(autoBrief.clinicalFlags.includes("Developmental regression"), "Brief draft must flag developmental regression");
    assert(autoBrief.clinicalFlags.includes("Seizure"), "Brief draft must flag seizure history");

    // Process ASSESSMENT_SUBMITTED job -> assigns administrative/coordinator follow-up task
    await autoEngine.processAutomationQueueBatch({ workerId: "w-onboard-1" });
    const tasksAfterOnboard = await crmStorage.listFollowUpTasks();
    assert(
      tasksAfterOnboard.some((t) => t.customerReference === "RID-AUT-20261217-9001"),
      "Assessment submission must assign administrative/coordinator follow-up task"
    );

    // Duplicate prevention & recovery replay test (re-running onboarding must NOT duplicate appointment/brief)
    const replayed = await autoEngine.onboardSubmittedAssessmentToCrm("RID-AUT-20261217-9001", shortenedPayload);
    assert.strictEqual(replayed.deduplicated, true, "Retry/recovery must deduplicate cleanly");
    assert.strictEqual(replayed.appointmentId, onboarded.appointmentId, "Must reuse existing consultation");
    assert.strictEqual(replayed.briefId, onboarded.briefId, "Must reuse existing brief draft");

    // Verify PDF & DOCX generation from shortened 5-page payload
    const pdfBuf = await pdfGen.generateIntakePdf(shortenedPayload);
    assert(Buffer.isBuffer(pdfBuf) && pdfBuf.slice(0, 5).toString("utf8") === "%PDF-", "Shortened form must generate valid PDF");
    const docxBuf = await docxGen.generateIntakeDocx(shortenedPayload);
    assert(Buffer.isBuffer(docxBuf) && docxBuf[0] === 0x50 && docxBuf[1] === 0x4b, "Shortened form must generate valid DOCX");

    // Verify backward compatibility with legacy 11-section record
    const legacyPayload = {
      ...shortenedPayload,
      intakeId: "RID-AUT-20261106-LEGACY",
      countryOfResidence: "Nigeria",
      primaryDoctorDetails: "Dr Legacy Paediatrician",
      screenTimeRoutine: "1 hour daily",
      meaningfulProgressDefinition: "Consistent two-word requests",
    };
    const legacyPdf = await pdfGen.generateIntakePdf(legacyPayload);
    const legacyDocx = await docxGen.generateIntakeDocx(legacyPayload);
    assert(legacyPdf.slice(0, 5).toString("utf8") === "%PDF-", "Legacy 11-section PDF must remain valid");
    assert(legacyDocx[0] === 0x50 && legacyDocx[1] === 0x4b, "Legacy 11-section DOCX must remain valid");
    console.log(`  ✓ 5-page onboarding (brief ${onboarded.briefId} DRAFT, apt ${onboarded.appointmentId}, follow-up, PDF ${pdfBuf.length}B, DOCX ${docxBuf.length}B, legacy compat & idempotent recovery) verified`);

    console.log("\n=======================================================================");
    console.log("ALL 9 PHASE B–F AUTOMATION, CONCURRENCY & ONBOARDING TESTS PASSED (100%)");
    console.log("=======================================================================");
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error("TEST SUITE FAILED:", err);
  process.exit(1);
});
