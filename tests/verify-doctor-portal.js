/**
 * RIDOH CRM — Integrated Doctor's Portal, RBAC, Brief Approval, Follow-Up &
 * Simulated Google Calendar Security Verification Suite (Fictional Data Only)
 */

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const Module = require("module");

const websiteDir = path.join(__dirname, "..");
const ts = require(path.join(websiteDir, "node_modules/typescript"));

// Configure isolated local test storage (NEVER touches live Supabase, Gmail, or Calendar)
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ridoh-crm-doctor-test-"));
process.env.NODE_ENV = "test";
process.env.RIDOH_CRM_TEST_MODE = "true";
process.env.RIDOH_CRM_LOCAL_STORE_DIR = tempDir;
process.env.CRM_SESSION_SECRET = "test-crm-session-secret-0123456789abcdef";
process.env.STAFF_INTAKE_TOKEN = "test-staff-intake-token-0123456789abcdef";

// Lightweight TS module loader for src/lib/*.ts
const tsCache = new Map();
const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "next/server") {
    return {
      NextResponse: {
        json: (body, init) => ({ status: init?.status || 200, body }),
      },
    };
  }
  if (parent && parent.filename && request.startsWith(".")) {
    const base = path.resolve(path.dirname(parent.filename), request);
    const tsFile = fs.existsSync(`${base}.ts`) ? `${base}.ts` : null;
    if (tsFile) return loadTsModule(tsFile);
  }
  return origLoad.apply(this, arguments);
};

function loadTsModule(tsPath) {
  const normalized = path.resolve(tsPath);
  if (tsCache.has(normalized)) return tsCache.get(normalized).exports;
  const source = fs.readFileSync(normalized, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  }).outputText;
  const mod = new Module(normalized);
  mod.filename = normalized;
  mod.paths = Module._nodeModulePaths(path.dirname(normalized));
  tsCache.set(normalized, mod);
  mod._compile(transpiled, normalized);
  return mod.exports;
}

const crmTypes = loadTsModule(path.join(websiteDir, "src/lib/crm-types.ts"));
const crmStorage = loadTsModule(path.join(websiteDir, "src/lib/crm-storage.ts"));
const crmAuth = loadTsModule(path.join(websiteDir, "src/lib/crm-auth.ts"));
const calSync = loadTsModule(path.join(websiteDir, "src/lib/google-calendar-sync.ts"));

async function runSuite() {
  console.log("=======================================================================");
  console.log("RIDOH INTEGRATED DOCTOR'S PORTAL & RBAC SECURITY VERIFICATION SUITE");
  console.log("=======================================================================");

  try {
    // -------------------------------------------------------------------------
    // [1] Non-Destructive Supabase Migration & RLS Audit
    // -------------------------------------------------------------------------
    console.log("\n[1/9] Auditing Supabase Migration SQL & RLS Hardening...");
    const migrationSql = fs.readFileSync(
      path.join(websiteDir, "supabase/migrations/20261206_doctor_portal_and_rbac.sql"),
      "utf8"
    );
    const migrationNoComments = migrationSql.replace(/--.*$/gm, "");
    assert(!/\bDROP\s+TABLE\b/i.test(migrationNoComments), "Migration must never DROP TABLE");
    assert(!/\bTRUNCATE\b/i.test(migrationNoComments), "Migration must never TRUNCATE");
    const requiredTables = [
      "public.crm_users",
      "public.crm_appointments",
      "public.crm_appointment_history",
      "public.crm_clinical_briefs",
      "public.crm_consultation_outcomes",
      "public.crm_private_clinical_notes",
      "public.crm_followup_tasks",
      "public.crm_followup_task_audit",
      "public.crm_calendar_sync",
    ];
    for (const tbl of requiredTables) {
      assert(migrationSql.includes(`CREATE TABLE IF NOT EXISTS ${tbl}`), `Missing table ${tbl}`);
      assert(
        migrationSql.includes(`ALTER TABLE ${tbl} FORCE ROW LEVEL SECURITY`),
        `Missing FORCE RLS on ${tbl}`
      );
      assert(
        migrationSql.includes(`REVOKE ALL ON TABLE ${tbl} FROM PUBLIC, anon, authenticated`),
        `Missing REVOKE on ${tbl}`
      );
    }
    console.log("  ✓ All 9 CRM tables verified non-destructive with FORCE RLS & zero anon/public grants");

    // -------------------------------------------------------------------------
    // [2] Production Test Mode & Local Production Build Isolation Guards
    // -------------------------------------------------------------------------
    console.log("\n[2/9] Verifying Deployed Production & Local Production Build Isolation...");
    const prevNodeEnv = process.env.NODE_ENV;
    const prevNetlify = process.env.NETLIFY;
    process.env.NODE_ENV = "production";
    process.env.NETLIFY = "true";
    assert.strictEqual(crmStorage.isCrmLocalTestMode(), false, "Test mode MUST be false in deployed production");
    delete process.env.NETLIFY;
    assert.strictEqual(crmStorage.isCrmLocalTestMode(), true, "Locally executed production build MUST remain isolated by default");
    process.env.NODE_ENV = prevNodeEnv || "test";
    if (prevNetlify !== undefined) process.env.NETLIFY = prevNetlify;
    assert.strictEqual(crmStorage.isCrmLocalTestMode(), true);
    console.log("  ✓ Deployed production disables Test Mode; local production builds remain isolated");

    // -------------------------------------------------------------------------
    // [3] Provision Fictional RBAC Users & Test Auth / Revocation / Expiry
    // -------------------------------------------------------------------------
    console.log("\n[3/9] Testing Individual Auth, Session Expiry & Account Revocation...");
    const nowIso = new Date().toISOString();
    const mkUser = (id, email, fullName, role, canApproveBriefs, password) =>
      crmStorage.upsertLocalTestUser({
        userId: id,
        email,
        fullName,
        role,
        canApproveBriefs,
        isActive: true,
        revokedAt: null,
        createdAt: nowIso,
        updatedAt: nowIso,
        localPasswordHash: crmAuth.hashLocalTestPassword(password),
      });

    const drRidoh = mkUser("00000000-0000-4000-8000-000000000001", "dr.ridoh@example.invalid", "Dr Ridoh", "DOCTOR", true, "DoctorPass!2026");
    const drOther = mkUser("00000000-0000-4000-8000-000000000002", "dr.other@example.invalid", "Dr Sample Associate", "DOCTOR", false, "AssocPass!2026");
    const coordinator = mkUser("00000000-0000-4000-8000-000000000003", "coord@example.invalid", "Ada Coordinator", "CLINICAL_COORDINATOR", false, "CoordPass!2026");
    const adminStaff = mkUser("00000000-0000-4000-8000-000000000004", "admin@example.invalid", "Tunde Admin", "ADMIN_STAFF", false, "AdminPass!2026");
    const manager = mkUser("00000000-0000-4000-8000-000000000005", "mgmt@example.invalid", "Bola Manager", "MANAGEMENT", false, "MgmtPass!2026");

    const badLogin = await crmAuth.authenticateIndividualCrmUser({
      email: drRidoh.email,
      password: "WrongPassword",
      clientIp: "127.0.0.1",
    });
    assert.strictEqual(badLogin.success, false);
    assert.strictEqual(badLogin.statusCode, 401);

    const goodLogin = await crmAuth.authenticateIndividualCrmUser({
      email: drRidoh.email,
      password: "DoctorPass!2026",
      clientIp: "127.0.0.1",
    });
    assert.strictEqual(goodLogin.success, true);
    assert.strictEqual(goodLogin.actor.role, "DOCTOR");
    assert.strictEqual(goodLogin.actor.canApproveBriefs, true);

    // Session expiry test
    const expiredToken = crmAuth.createCrmSessionToken(drRidoh.userId, "LOCAL_TEST_AUTH", -1000);
    const expiredCheck = crmAuth.parseAndVerifyCrmSessionToken(expiredToken);
    assert.strictEqual(expiredCheck.valid, false);
    assert.strictEqual(expiredCheck.expired, true);

    // Account revocation test (temporary user)
    const tempStaff = mkUser("00000000-0000-4000-8000-000000000099", "temp@example.invalid", "Temp Staff", "ADMIN_STAFF", false, "TempPass!2026");
    await crmStorage.revokeCrmUser(tempStaff.userId, "Left organization");
    const revokedLogin = await crmAuth.authenticateIndividualCrmUser({
      email: tempStaff.email,
      password: "TempPass!2026",
      clientIp: "127.0.0.2",
    });
    assert.strictEqual(revokedLogin.success, false);
    assert.strictEqual(revokedLogin.statusCode, 403);
    assert.strictEqual(revokedLogin.code, "ACCOUNT_REVOKED");
    console.log("  ✓ Individual login, invalid password denial, session expiry & instant revocation verified");

    // -------------------------------------------------------------------------
    // [4] RBAC Matrix, Privilege Escalation & Scoped Download Tickets
    // -------------------------------------------------------------------------
    console.log("\n[4/9] Verifying RBAC Matrix, Legacy Token Isolation & Scoped Download Tickets...");
    const legacyActor = {
      userId: "LEGACY_SHARED_TOKEN",
      email: "legacy@ridoh.local",
      fullName: "Legacy Shared Staff Token",
      role: "ADMIN_STAFF",
      canApproveBriefs: false,
      authMode: "LEGACY_SHARED_TOKEN",
    };
    const drRidohActor = { ...goodLogin.actor };
    const drOtherActor = { userId: drOther.userId, email: drOther.email, fullName: drOther.fullName, role: "DOCTOR", canApproveBriefs: false, authMode: "LOCAL_TEST_AUTH" };
    const coordActor = { userId: coordinator.userId, email: coordinator.email, fullName: coordinator.fullName, role: "CLINICAL_COORDINATOR", canApproveBriefs: false, authMode: "LOCAL_TEST_AUTH" };
    const adminActor = { userId: adminStaff.userId, email: adminStaff.email, fullName: adminStaff.fullName, role: "ADMIN_STAFF", canApproveBriefs: false, authMode: "LOCAL_TEST_AUTH" };
    const mgmtActor = { userId: manager.userId, email: manager.email, fullName: manager.fullName, role: "MANAGEMENT", canApproveBriefs: false, authMode: "LOCAL_TEST_AUTH" };

    // Brief approval authority: ONLY Dr Ridoh (canApproveBriefs === true)
    assert.strictEqual(crmAuth.canApproveClinicalBrief(drRidohActor), true);
    assert.strictEqual(crmAuth.canApproveClinicalBrief(drOtherActor), false);
    assert.strictEqual(crmAuth.canApproveClinicalBrief(coordActor), false);
    assert.strictEqual(crmAuth.canApproveClinicalBrief(adminActor), false);
    assert.strictEqual(crmAuth.canApproveClinicalBrief(mgmtActor), false);
    assert.strictEqual(crmAuth.canApproveClinicalBrief(legacyActor), false);

    // Private clinical notes: ONLY assigned doctor (Management NEVER overrides!)
    const drRidohAptStub = { assignedDoctorId: drRidoh.userId };
    assert.strictEqual(crmAuth.canAccessPrivateClinicalNotes(drRidohActor, drRidohAptStub), true);
    assert.strictEqual(crmAuth.canAccessPrivateClinicalNotes(drOtherActor, drRidohAptStub), false);
    assert.strictEqual(crmAuth.canAccessPrivateClinicalNotes(coordActor, drRidohAptStub), false);
    assert.strictEqual(crmAuth.canAccessPrivateClinicalNotes(adminActor, drRidohAptStub), false);
    assert.strictEqual(crmAuth.canAccessPrivateClinicalNotes(mgmtActor, drRidohAptStub), false);
    assert.strictEqual(crmAuth.canAccessPrivateClinicalNotes(legacyActor, drRidohAptStub), false);

    // Scoped download ticket: bound to intakeId + actor + role
    const ticket = crmAuth.generateScopedDownloadTicket("RID-AUT-20261206-1001", drRidoh.userId, "DOCTOR");
    const validTkt = crmAuth.verifyScopedDownloadTicket("RID-AUT-20261206-1001", ticket);
    assert.strictEqual(validTkt.valid, true);
    assert.strictEqual(validTkt.actorUserId, drRidoh.userId);
    const manipulatedTkt = crmAuth.verifyScopedDownloadTicket("RID-AUT-20261206-9999", ticket);
    assert.strictEqual(manipulatedTkt.valid, false, "Ticket must reject manipulated record ID");
    console.log("  ✓ Role matrix, Management confidentiality boundary, legacy token limits & scoped tickets verified");

    // -------------------------------------------------------------------------
    // [5] Appointments, Africa/Lagos Timezone, Optimistic Locking & History
    // -------------------------------------------------------------------------
    console.log("\n[5/9] Testing Appointments, Africa/Lagos Buckets, Links & Optimistic Locking...");
    const startToday = new Date(Date.now() - 30 * 60 * 1000).toISOString(); // started 30m ago
    const endToday = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const { appointment: apt1 } = await crmStorage.createAppointment({
      customerReference: "RID-AUT-20261206-1001",
      referenceType: "CLINICAL_INTAKE",
      patientName: "Fictional Child One",
      caregiverName: "Fictional Parent One",
      caregiverRelationship: "Mother",
      contactPhone: "+234 800 000 0101",
      contactWhatsapp: "08000000101",
      programme: "Premium Personalized Autism Care Program",
      consultationType: "Online",
      scheduledStartUtc: startToday,
      scheduledEndUtc: endToday,
      bookingStatus: "CONFIRMED",
      assignedDoctorId: drRidoh.userId,
      assignedDoctorName: drRidoh.fullName,
      meetingUrl: "https://meet.google.com/abc-defg-hij",
      meetingSource: "MANUAL",
      actorId: coordinator.userId,
      actorName: coordinator.fullName,
      actorRole: coordinator.role,
    });
    assert.strictEqual(apt1.bookingStatus, "CONFIRMED");
    assert.strictEqual(crmTypes.buildTelHref(apt1.contactPhone), "tel:+2348000000101");
    assert.strictEqual(crmTypes.buildWhatsAppHref(apt1.contactWhatsapp), "https://wa.me/2348000000101");
    assert(crmTypes.formatLagosDateTime(apt1.scheduledStartUtc).endsWith("WAT"));

    // Stale version conflict test
    const staleUpdate = await crmStorage.updateAppointmentBooking({
      appointmentId: apt1.appointmentId,
      expectedVersion: 99,
      action: "RESCHEDULED",
      scheduledStartUtc: new Date(Date.now() + 3600000).toISOString(),
      scheduledEndUtc: new Date(Date.now() + 5400000).toISOString(),
      bookingStatus: "RESCHEDULED",
      actorId: coordinator.userId,
      actorName: coordinator.fullName,
      actorRole: coordinator.role,
    });
    assert.strictEqual(staleUpdate.ok, false);
    assert.strictEqual(staleUpdate.conflict, true);
    console.log("  ✓ Appointments, Africa/Lagos WAT formatting, Call/WhatsApp links & optimistic lock verified");

    // -------------------------------------------------------------------------
    // [6] Versioned Clinical Brief Approval Workflow
    // -------------------------------------------------------------------------
    console.log("\n[6/9] Testing Clinical Brief Workflow (Draft -> Awaiting -> Returned -> Approved -> v2)...");
    const v1Draft = await crmStorage.saveClinicalBriefDraft({
      appointmentId: apt1.appointmentId,
      customerReference: apt1.customerReference,
      summary: "Initial fictional assessment brief prepared for review.",
      submitForApproval: true,
      authorId: coordinator.userId,
      authorName: coordinator.fullName,
    });
    assert.strictEqual(v1Draft.version, 1);
    assert.strictEqual(v1Draft.status, "AWAITING_APPROVAL");

    // Returning without note must fail
    const badReturn = await crmStorage.reviewClinicalBrief({
      briefId: v1Draft.briefId,
      decision: "RETURNED_FOR_CORRECTION",
      reviewNote: "",
      reviewerId: drRidoh.userId,
      reviewerName: drRidoh.fullName,
    });
    assert.strictEqual(badReturn.ok, false);

    // Return with note
    const returned = await crmStorage.reviewClinicalBrief({
      briefId: v1Draft.briefId,
      decision: "RETURNED_FOR_CORRECTION",
      reviewNote: "Please include dietary allergy summary.",
      reviewerId: drRidoh.userId,
      reviewerName: drRidoh.fullName,
    });
    assert.strictEqual(returned.ok, true);
    assert.strictEqual(returned.brief.status, "RETURNED_FOR_CORRECTION");

    // Coordinator revises and resubmits v1, then Dr Ridoh approves v1
    const resubmitted = await crmStorage.saveClinicalBriefDraft({
      appointmentId: apt1.appointmentId,
      customerReference: apt1.customerReference,
      summary: "Updated fictional assessment brief including allergy summary.",
      clinicalFlags: "No known drug allergies (fictional).",
      submitForApproval: true,
      authorId: coordinator.userId,
      authorName: coordinator.fullName,
    });
    assert.strictEqual(resubmitted.version, 1);
    const approvedV1 = await crmStorage.reviewClinicalBrief({
      briefId: resubmitted.briefId,
      decision: "APPROVED",
      reviewerId: drRidoh.userId,
      reviewerName: drRidoh.fullName,
    });
    assert.strictEqual(approvedV1.ok, true);
    assert.strictEqual(approvedV1.brief.status, "APPROVED");

    // Editing an APPROVED brief MUST create v2 (never mutating approved v1!)
    const v2Brief = await crmStorage.saveClinicalBriefDraft({
      appointmentId: apt1.appointmentId,
      customerReference: apt1.customerReference,
      summary: "Revised brief v2 with additional sleep log note.",
      submitForApproval: true,
      authorId: coordinator.userId,
      authorName: coordinator.fullName,
    });
    assert.strictEqual(v2Brief.version, 2);
    assert.strictEqual(v2Brief.status, "AWAITING_APPROVAL");
    const allVersions = await crmStorage.listBriefsForAppointment(apt1.appointmentId);
    assert.strictEqual(allVersions.length, 2);
    assert.strictEqual(allVersions.find((b) => b.version === 1).status, "APPROVED");
    console.log("  ✓ Immutable brief versioning (v1 APPROVED preserved while v2 AWAITING_APPROVAL) verified");

    // -------------------------------------------------------------------------
    // [7] Consultation Outcomes Separate From Booking Status & Private Clinical Notes
    // -------------------------------------------------------------------------
    console.log("\n[7/9] Testing Consultation Outcomes & Private Notes Persistence...");
    const outRes = await crmStorage.recordConsultationOutcome({
      appointmentId: apt1.appointmentId,
      customerReference: apt1.customerReference,
      outcome: "FOLLOW_UP_NEEDED",
      privateNote: "Confidential fictional clinician observation — doctor only.",
      doctorId: drRidoh.userId,
      doctorName: drRidoh.fullName,
    });
    assert.strictEqual(outRes.outcomeRecord.outcome, "FOLLOW_UP_NEEDED");
    assert.ok(outRes.privateNoteRecord);

    // Booking status MUST remain CONFIRMED (never altered by outcome!)
    const reloadedApt = await crmStorage.getAppointmentById(apt1.appointmentId);
    assert.strictEqual(reloadedApt.bookingStatus, "CONFIRMED");
    const reloadedOutcomes = await crmStorage.listOutcomesForAppointment(apt1.appointmentId);
    assert.strictEqual(reloadedOutcomes.length, 1);
    const reloadedNotes = await crmStorage.listPrivateNotesForAppointment(apt1.appointmentId);
    assert.strictEqual(reloadedNotes.length, 1);
    console.log("  ✓ Outcome persisted separately from booking_status with private clinical note audit");

    // -------------------------------------------------------------------------
    // [8] Staff Accountability Follow-Up Tasks & Overdue Detection
    // -------------------------------------------------------------------------
    console.log("\n[8/9] Testing Staff Follow-Up Accountability, Overdue Indicator & Audit...");
    const pastDue = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
    const { task } = await crmStorage.createFollowUpTask({
      customerReference: apt1.customerReference,
      appointmentId: apt1.appointmentId,
      instruction: "Call caregiver to confirm 2-week follow-up preference.",
      assignedStaffId: adminStaff.userId,
      assignedStaffName: adminStaff.fullName,
      dueDateUtc: pastDue,
      priority: "HIGH",
      actorId: drRidoh.userId,
      actorName: drRidoh.fullName,
      actorRole: drRidoh.role,
    });
    assert.strictEqual(crmTypes.isFollowUpOverdue(task), true);

    // Completing without completionNote must fail
    const badComplete = await crmStorage.updateFollowUpTaskStatus({
      taskId: task.taskId,
      status: "COMPLETED",
      completionNote: "",
      actorId: adminStaff.userId,
      actorName: adminStaff.fullName,
      actorRole: adminStaff.role,
    });
    assert.strictEqual(badComplete.ok, false);

    // Completing with completionNote succeeds & clears overdue
    const goodComplete = await crmStorage.updateFollowUpTaskStatus({
      taskId: task.taskId,
      status: "COMPLETED",
      completionNote: "Spoke with caregiver; confirmed Friday morning callback.",
      actorId: adminStaff.userId,
      actorName: adminStaff.fullName,
      actorRole: adminStaff.role,
    });
    assert.strictEqual(goodComplete.ok, true);
    assert.strictEqual(crmTypes.isFollowUpOverdue(goodComplete.task), false);
    const taskAudit = await crmStorage.listFollowUpTaskAudit(task.taskId);
    assert.strictEqual(taskAudit.length, 2);
    console.log("  ✓ Follow-up task creation, overdue flag, completion note requirement & audit verified");

    // -------------------------------------------------------------------------
    // [9] Isolated Simulated Google Calendar Sync, Duplicate Prevention & Reconciliation
    // -------------------------------------------------------------------------
    console.log("\n[9/9] Testing Isolated Simulated Google Calendar & Direct Booking Reconciliation...");
    const simAdapter = new calSync.SimulatedGoogleCalendarAdapter();
    const firstSync = await calSync.syncAppointmentWithCalendar({
      appointment: apt1,
      adapter: simAdapter,
      calendarId: "sim-cal@group.calendar.google.com",
      generateMeetLink: true,
    });
    assert.strictEqual(firstSync.syncRecord.syncStatus, "SIMULATED");
    assert.ok(firstSync.syncRecord.googleEventId);

    // Duplicate prevention: syncing same appointment again reuses same event ID
    const secondSync = await calSync.syncAppointmentWithCalendar({
      appointment: apt1,
      adapter: simAdapter,
      calendarId: "sim-cal@group.calendar.google.com",
    });
    assert.strictEqual(secondSync.syncRecord.googleEventId, firstSync.syncRecord.googleEventId);
    assert.strictEqual(simAdapter.getStoredEvents().length, 1);

    // Simulated Calendar error records ERROR without throwing or altering CRM appointment
    simAdapter.simulateFailureMessage = "Simulated 503 Calendar outage";
    const errSync = await calSync.syncAppointmentWithCalendar({
      appointment: apt1,
      adapter: simAdapter,
      calendarId: "sim-cal@group.calendar.google.com",
    });
    assert.strictEqual(errSync.syncRecord.syncStatus, "ERROR");
    assert(errSync.syncRecord.lastSyncError.includes("Simulated 503"));
    simAdapter.simulateFailureMessage = null;

    // Direct Calendar booking + recurring event instance flagged NEEDS_RECONCILIATION
    simAdapter.seedExternalEvent({
      eventId: "ext_direct_1",
      calendarId: "sim-cal@group.calendar.google.com",
      summary: "Direct Walk-In Calendar Booking",
      startsAtUtc: new Date(Date.now() + 86400000).toISOString(),
      endsAtUtc: new Date(Date.now() + 90000000).toISOString(),
      status: "confirmed",
      recurringEventId: "rec_series_99",
      originalStartTimeUtc: new Date(Date.now() + 86400000).toISOString(),
    });
    const recon = await calSync.reconcileExternalCalendarBookings({
      adapter: simAdapter,
      calendarId: "sim-cal@group.calendar.google.com",
      timeMinUtc: new Date(Date.now() - 86400000).toISOString(),
      timeMaxUtc: new Date(Date.now() + 7 * 86400000).toISOString(),
    });
    assert.strictEqual(recon.flaggedForReconciliation.length, 1);
    assert.strictEqual(recon.flaggedForReconciliation[0].syncStatus, "NEEDS_RECONCILIATION");
    assert.strictEqual(recon.flaggedForReconciliation[0].recurringEventId, "rec_series_99");
    console.log("  ✓ Simulated Calendar upsert, duplicate prevention, error logging & direct-booking reconciliation verified");

    console.log("\n=======================================================================");
    console.log("ALL 9 DOCTOR'S PORTAL, RBAC & CALENDAR SECURITY CHECKS PASSED (100%)");
    console.log("=======================================================================\n");
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

runSuite().catch((err) => {
  console.error("\n[DOCTOR PORTAL VERIFICATION FAILED]:", err);
  process.exit(1);
});
