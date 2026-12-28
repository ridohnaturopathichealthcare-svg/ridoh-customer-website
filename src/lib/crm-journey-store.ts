import crypto from "crypto";
import fs from "fs";
import path from "path";
import {
  buildSupabaseAuthHeaders,
  getSupabaseConfig,
  isLocalIsolationActive,
} from "./supabase-storage";
import {
  isCrmLocalTestMode,
  listAppointments,
  listCrmUsers,
  listFollowUpTasks,
} from "./crm-storage";
import { CrmRole } from "./crm-types";
import {
  ActivityActorType,
  ActivityVisibility,
  AutismSupportPhase,
  AutomationJobStatus,
  AutomationTriggerEvent,
  BusinessHoursConfig,
  CaregiverRelationship,
  CommunicationPreferences,
  ContactType,
  CrmActivityTimelineEntry,
  CrmAppointmentReminder,
  CrmAutomationConfig,
  CrmAutomationConfigAuditEntry,
  CrmAutomationJob,
  CrmAutomationRule,
  CrmContactRecord,
  CrmDuplicateReconciliationItem,
  CrmJourneyRecord,
  CrmPatientCaregiverLink,
  CrmPatientRecord,
  CrmPaymentRecord,
  CrmRecordLink,
  ExtendedTaskGovernance,
  JourneyStage,
  ManagementOverviewMetrics,
  ReconciliationStatus,
  RecordLinkReferenceType,
  ReminderStatus,
  ServicePathway,
  StaffScheduleMetadata,
  buildDefaultAutomationConfig,
  buildDefaultAutomationRules,
} from "./crm-automation-types";

// ============================================================================
// ISOLATED LOCAL ATOMIC STORE (WITH IN-PROCESS CONCURRENCY LOCK)
// ============================================================================

interface LocalAutomationDatabase {
  contacts: CrmContactRecord[];
  patients: CrmPatientRecord[];
  caregivers: CrmPatientCaregiverLink[];
  recordLinks: CrmRecordLink[];
  duplicateReconciliations: CrmDuplicateReconciliationItem[];
  journeys: CrmJourneyRecord[];
  payments: CrmPaymentRecord[];
  timeline: CrmActivityTimelineEntry[];
  config: CrmAutomationConfig;
  configAudit: CrmAutomationConfigAuditEntry[];
  rules: CrmAutomationRule[];
  jobs: CrmAutomationJob[];
  reminders: CrmAppointmentReminder[];
  staffSchedules: StaffScheduleMetadata[];
  taskGovernance: ExtendedTaskGovernance[];
}

function emptyAutomationDb(): LocalAutomationDatabase {
  const now = new Date().toISOString();
  return {
    contacts: [],
    patients: [],
    caregivers: [],
    recordLinks: [],
    duplicateReconciliations: [],
    journeys: [],
    payments: [],
    timeline: [],
    config: buildDefaultAutomationConfig(now),
    configAudit: [],
    rules: buildDefaultAutomationRules(now),
    jobs: [],
    reminders: [],
    staffSchedules: [],
    taskGovernance: [],
  };
}

function getLocalAutomationDbPath(): string {
  const custom = process.env.RIDOH_CRM_LOCAL_STORE_DIR?.trim();
  const dir = custom || path.join(process.cwd(), "storage", "crm-local");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, "crm-automation-db.json");
}

function readLocalAutoDb(): LocalAutomationDatabase {
  const filePath = getLocalAutomationDbPath();
  if (!fs.existsSync(filePath)) {
    const initial = emptyAutomationDb();
    writeLocalAutoDb(initial);
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as Partial<LocalAutomationDatabase>;
    const defaults = emptyAutomationDb();
    return {
      ...defaults,
      ...parsed,
      config: parsed.config ? { ...defaults.config, ...parsed.config } : defaults.config,
      rules: parsed.rules && parsed.rules.length > 0 ? parsed.rules : defaults.rules,
    };
  } catch {
    return emptyAutomationDb();
  }
}

function writeLocalAutoDb(db: LocalAutomationDatabase): void {
  const filePath = getLocalAutomationDbPath();
  const tmpPath = `${filePath}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, filePath);
}

// Serialized promise queue to guarantee atomic read-modify-write under concurrent local workers
let localMutationChain: Promise<unknown> = Promise.resolve();

function withLocalAtomicLock<T>(fn: (db: LocalAutomationDatabase) => T): Promise<T> {
  const next = localMutationChain.then(() => {
    const db = readLocalAutoDb();
    const result = fn(db);
    writeLocalAutoDb(db);
    return result;
  });
  localMutationChain = next.catch(() => {});
  return next;
}

function assertStorageAvailable(): "local" | "supabase" {
  if (isCrmLocalTestMode()) return "local";
  if (getSupabaseConfig()) return "supabase";
  // Fail closed when neither isolated local store nor Supabase credentials are available
  throw new Error("CRM storage unavailable: isolated local mode is inactive and Supabase is not configured.");
}

async function callSupabaseRpc<T>(fnName: string, body: Record<string, unknown>): Promise<T> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new Error("Supabase is not configured (or blocked by local isolation).");
  }
  const res = await fetch(`${cfg.url}/rest/v1/rpc/${fnName}`, {
    method: "POST",
    headers: buildSupabaseAuthHeaders(cfg.serviceRoleKey, {
      "Content-Type": "application/json",
    }),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "RPC error");
    throw new Error(`Supabase RPC ${fnName} failed (${res.status}): ${errText}`);
  }
  return (await res.json()) as T;
}

async function supabaseRest<T>(
  tableAndQuery: string,
  options: { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown; prefer?: string } = {}
): Promise<T> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new Error("Supabase is not configured (or blocked by local isolation).");
  }
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.prefer) headers["Prefer"] = options.prefer;

  const res = await fetch(`${cfg.url}/rest/v1/${tableAndQuery}`, {
    method: options.method || "GET",
    headers: buildSupabaseAuthHeaders(cfg.serviceRoleKey, headers),
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "PostgREST error");
    throw new Error(`Supabase REST ${options.method || "GET"} ${tableAndQuery} failed (${res.status}): ${errText}`);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

function normalizePhone(val?: string | null): string | null {
  if (!val) return null;
  const cleaned = val.replace(/[^\d+]/g, "");
  return cleaned.length >= 7 ? cleaned : null;
}

// ============================================================================
// 1. UNIFIED CONTACTS, PATIENTS, CAREGIVERS & EXPLICIT LINKING (NO AUTO-MERGE)
// ============================================================================

export async function createContact(input: {
  fullName: string;
  phoneE164?: string | null;
  whatsappE164?: string | null;
  email?: string | null;
  location?: string | null;
  contactType: ContactType;
  communicationPreferences?: Partial<CommunicationPreferences>;
}): Promise<{ contact: CrmContactRecord; potentialDuplicates: CrmDuplicateReconciliationItem[] }> {
  const mode = assertStorageAvailable();
  const now = new Date().toISOString();
  const normalizedPhone = normalizePhone(input.phoneE164);
  const normalizedWhatsapp = normalizePhone(input.whatsappE164 || input.phoneE164);
  const normalizedEmail = input.email?.trim().toLowerCase() || null;

  if (mode === "supabase") {
    const contact: CrmContactRecord = {
      contactId: crypto.randomUUID(),
      fullName: input.fullName.trim(),
      phoneE164: normalizedPhone,
      whatsappE164: normalizedWhatsapp,
      email: normalizedEmail,
      location: input.location?.trim() || null,
      contactType: input.contactType,
      communicationPreferences: {
        emailOptIn: input.communicationPreferences?.emailOptIn ?? true,
        whatsappOptIn: input.communicationPreferences?.whatsappOptIn ?? true,
        smsOptIn: input.communicationPreferences?.smsOptIn ?? false,
        callOptIn: input.communicationPreferences?.callOptIn ?? true,
        preferredChannel: input.communicationPreferences?.preferredChannel ?? "WHATSAPP",
        consentRecordedAt: input.communicationPreferences?.consentRecordedAt ?? now,
      },
      createdAt: now,
      updatedAt: now,
    };
    await supabaseRest("crm_contacts", {
      method: "POST",
      body: {
        contact_id: contact.contactId,
        full_name: contact.fullName,
        phone_e164: contact.phoneE164,
        whatsapp_e164: contact.whatsappE164,
        email: contact.email,
        location: contact.location,
        contact_type: contact.contactType,
        communication_preferences: contact.communicationPreferences,
        created_at: now,
        updated_at: now,
      },
    });
    return { contact, potentialDuplicates: [] };
  }

  return withLocalAtomicLock((db) => {
    const contact: CrmContactRecord = {
      contactId: crypto.randomUUID(),
      fullName: input.fullName.trim(),
      phoneE164: normalizedPhone,
      whatsappE164: normalizedWhatsapp,
      email: normalizedEmail,
      location: input.location?.trim() || null,
      contactType: input.contactType,
      communicationPreferences: {
        emailOptIn: input.communicationPreferences?.emailOptIn ?? true,
        whatsappOptIn: input.communicationPreferences?.whatsappOptIn ?? true,
        smsOptIn: input.communicationPreferences?.smsOptIn ?? false,
        callOptIn: input.communicationPreferences?.callOptIn ?? true,
        preferredChannel: input.communicationPreferences?.preferredChannel ?? "WHATSAPP",
        consentRecordedAt: input.communicationPreferences?.consentRecordedAt ?? now,
      },
      createdAt: now,
      updatedAt: now,
    };

    // Detect potential duplicates WITHOUT auto-merging!
    const potentialDuplicates: CrmDuplicateReconciliationItem[] = [];
    for (const existing of db.contacts) {
      const reasons: string[] = [];
      if (normalizedEmail && existing.email && existing.email === normalizedEmail) {
        reasons.push("MATCHING_EMAIL");
      }
      if (normalizedPhone && existing.phoneE164 && existing.phoneE164 === normalizedPhone) {
        reasons.push("MATCHING_PHONE");
      }
      if (
        existing.fullName.trim().toLowerCase() === contact.fullName.toLowerCase() &&
        reasons.length === 0
      ) {
        reasons.push("MATCHING_NAME");
      }
      if (reasons.length > 0) {
        const item: CrmDuplicateReconciliationItem = {
          reconciliationId: crypto.randomUUID(),
          entityType: "CONTACT",
          sourceEntityId: contact.contactId,
          candidateEntityId: existing.contactId,
          matchReason: reasons.join("+"),
          status: "OPEN",
          createdAt: now,
        };
        db.duplicateReconciliations.push(item);
        potentialDuplicates.push(item);
      }
    }

    db.contacts.push(contact);
    return { contact, potentialDuplicates };
  });
}

export async function createPatient(input: {
  fullName: string;
  dateOfBirth?: string | null;
  ageLabel?: string | null;
  isAdultSelfRegistered?: boolean;
  primaryContactId?: string | null;
  relationship?: CaregiverRelationship;
  canReceiveClinicalUpdates?: boolean;
  canReceiveReminders?: boolean;
  authorizedBy?: string;
}): Promise<{
  patient: CrmPatientRecord;
  caregiverLink?: CrmPatientCaregiverLink;
  potentialDuplicates: CrmDuplicateReconciliationItem[];
}> {
  const mode = assertStorageAvailable();
  const now = new Date().toISOString();

  if (mode === "supabase") {
    const patient: CrmPatientRecord = {
      patientId: crypto.randomUUID(),
      patientCode: newId("RID-PAT"),
      fullName: input.fullName.trim(),
      dateOfBirth: input.dateOfBirth || null,
      ageLabel: input.ageLabel || null,
      isAdultSelfRegistered: Boolean(input.isAdultSelfRegistered),
      primaryContactId: input.primaryContactId || null,
      clinicalNotesRestricted: true,
      createdAt: now,
      updatedAt: now,
    };
    await supabaseRest("crm_patients", {
      method: "POST",
      body: {
        patient_id: patient.patientId,
        patient_code: patient.patientCode,
        full_name: patient.fullName,
        date_of_birth: patient.dateOfBirth,
        age_label: patient.ageLabel,
        is_adult_self_registered: patient.isAdultSelfRegistered,
        primary_contact_id: patient.primaryContactId,
        clinical_notes_restricted: true,
        created_at: now,
        updated_at: now,
      },
    });
    let caregiverLink: CrmPatientCaregiverLink | undefined;
    if (input.primaryContactId) {
      caregiverLink = {
        linkId: crypto.randomUUID(),
        patientId: patient.patientId,
        contactId: input.primaryContactId,
        relationship: input.isAdultSelfRegistered ? "SELF" : input.relationship || "GUARDIAN",
        isPrimary: true,
        canReceiveClinicalUpdates: input.canReceiveClinicalUpdates ?? true,
        canReceiveReminders: input.canReceiveReminders ?? true,
        authorizedBy: input.authorizedBy || "system",
        authorizedAt: now,
        revokedAt: null,
      };
      await supabaseRest("crm_patient_caregivers?on_conflict=patient_id,contact_id", {
        method: "POST",
        prefer: "resolution=merge-duplicates",
        body: {
          link_id: caregiverLink.linkId,
          patient_id: caregiverLink.patientId,
          contact_id: caregiverLink.contactId,
          relationship: caregiverLink.relationship,
          is_primary: true,
          can_receive_clinical_updates: caregiverLink.canReceiveClinicalUpdates,
          can_receive_reminders: caregiverLink.canReceiveReminders,
          authorized_by: caregiverLink.authorizedBy,
          authorized_at: now,
        },
      });
    }
    return { patient, caregiverLink, potentialDuplicates: [] };
  }

  return withLocalAtomicLock((db) => {
    const patient: CrmPatientRecord = {
      patientId: crypto.randomUUID(),
      patientCode: newId("RID-PAT"),
      fullName: input.fullName.trim(),
      dateOfBirth: input.dateOfBirth || null,
      ageLabel: input.ageLabel || null,
      isAdultSelfRegistered: Boolean(input.isAdultSelfRegistered),
      primaryContactId: input.primaryContactId || null,
      clinicalNotesRestricted: true,
      createdAt: now,
      updatedAt: now,
    };

    // Never auto-merge patients solely because names match — flag for authorized review only
    const potentialDuplicates: CrmDuplicateReconciliationItem[] = [];
    for (const existing of db.patients) {
      if (existing.fullName.trim().toLowerCase() === patient.fullName.toLowerCase()) {
        const item: CrmDuplicateReconciliationItem = {
          reconciliationId: crypto.randomUUID(),
          entityType: "PATIENT",
          sourceEntityId: patient.patientId,
          candidateEntityId: existing.patientId,
          matchReason: "MATCHING_PATIENT_NAME",
          status: "OPEN",
          createdAt: now,
        };
        db.duplicateReconciliations.push(item);
        potentialDuplicates.push(item);
      }
    }

    db.patients.push(patient);

    let caregiverLink: CrmPatientCaregiverLink | undefined;
    if (input.primaryContactId) {
      caregiverLink = {
        linkId: crypto.randomUUID(),
        patientId: patient.patientId,
        contactId: input.primaryContactId,
        relationship: input.isAdultSelfRegistered ? "SELF" : input.relationship || "GUARDIAN",
        isPrimary: true,
        canReceiveClinicalUpdates: input.canReceiveClinicalUpdates ?? true,
        canReceiveReminders: input.canReceiveReminders ?? true,
        authorizedBy: input.authorizedBy || "system",
        authorizedAt: now,
        revokedAt: null,
      };
      db.caregivers.push(caregiverLink);
    }

    return { patient, caregiverLink, potentialDuplicates };
  });
}

export async function linkCaregiverToPatient(input: {
  patientId: string;
  contactId: string;
  relationship: CaregiverRelationship;
  isPrimary?: boolean;
  canReceiveClinicalUpdates?: boolean;
  canReceiveReminders?: boolean;
  authorizedBy: string;
}): Promise<CrmPatientCaregiverLink> {
  assertStorageAvailable();
  const now = new Date().toISOString();
  return withLocalAtomicLock((db) => {
    const existing = db.caregivers.find(
      (c) => c.patientId === input.patientId && c.contactId === input.contactId
    );
    if (existing) {
      existing.relationship = input.relationship;
      existing.isPrimary = Boolean(input.isPrimary ?? existing.isPrimary);
      existing.canReceiveClinicalUpdates = Boolean(
        input.canReceiveClinicalUpdates ?? existing.canReceiveClinicalUpdates
      );
      existing.canReceiveReminders = Boolean(
        input.canReceiveReminders ?? existing.canReceiveReminders
      );
      existing.revokedAt = null;
      return existing;
    }
    const link: CrmPatientCaregiverLink = {
      linkId: crypto.randomUUID(),
      patientId: input.patientId,
      contactId: input.contactId,
      relationship: input.relationship,
      isPrimary: Boolean(input.isPrimary),
      canReceiveClinicalUpdates: Boolean(input.canReceiveClinicalUpdates),
      canReceiveReminders: input.canReceiveReminders ?? true,
      authorizedBy: input.authorizedBy,
      authorizedAt: now,
      revokedAt: null,
    };
    db.caregivers.push(link);
    return link;
  });
}

export async function linkReferenceExplicitly(input: {
  patientId?: string | null;
  contactId?: string | null;
  referenceType: RecordLinkReferenceType;
  referenceId: string;
  reconciliationStatus?: ReconciliationStatus;
  linkedById?: string;
  linkedByName?: string;
  notes?: string;
}): Promise<CrmRecordLink> {
  const mode = assertStorageAvailable();
  const now = new Date().toISOString();
  if (mode === "supabase") {
    const defaultStatus: ReconciliationStatus =
      input.referenceType === "DIRECT_CALENDAR_BOOKING" && !input.patientId && !input.contactId
        ? "PENDING_RECONCILIATION"
        : "LINKED";
    const link: CrmRecordLink = {
      linkId: crypto.randomUUID(),
      patientId: input.patientId || null,
      contactId: input.contactId || null,
      referenceType: input.referenceType,
      referenceId: input.referenceId,
      reconciliationStatus: input.reconciliationStatus || defaultStatus,
      linkedById: input.linkedById || null,
      linkedByName: input.linkedByName || null,
      linkedAt: now,
      notes: input.notes || null,
    };
    await supabaseRest("crm_record_links?on_conflict=reference_type,reference_id", {
      method: "POST",
      prefer: "resolution=merge-duplicates",
      body: {
        link_id: link.linkId,
        patient_id: link.patientId,
        contact_id: link.contactId,
        reference_type: link.referenceType,
        reference_id: link.referenceId,
        reconciliation_status: link.reconciliationStatus,
        linked_by_id: link.linkedById,
        linked_by_name: link.linkedByName,
        linked_at: now,
        notes: link.notes,
      },
    });
    return link;
  }
  return withLocalAtomicLock((db) => {
    const existing = db.recordLinks.find(
      (l) => l.referenceType === input.referenceType && l.referenceId === input.referenceId
    );
    // Direct Google Calendar bookings default to PENDING_RECONCILIATION until explicitly linked
    const defaultStatus: ReconciliationStatus =
      input.referenceType === "DIRECT_CALENDAR_BOOKING" && !input.patientId && !input.contactId
        ? "PENDING_RECONCILIATION"
        : "LINKED";

    if (existing) {
      existing.patientId = input.patientId ?? existing.patientId;
      existing.contactId = input.contactId ?? existing.contactId;
      existing.reconciliationStatus = input.reconciliationStatus || defaultStatus;
      existing.linkedById = input.linkedById || existing.linkedById;
      existing.linkedByName = input.linkedByName || existing.linkedByName;
      existing.linkedAt = now;
      existing.notes = input.notes ?? existing.notes;
      return existing;
    }

    const link: CrmRecordLink = {
      linkId: crypto.randomUUID(),
      patientId: input.patientId || null,
      contactId: input.contactId || null,
      referenceType: input.referenceType,
      referenceId: input.referenceId,
      reconciliationStatus: input.reconciliationStatus || defaultStatus,
      linkedById: input.linkedById || null,
      linkedByName: input.linkedByName || null,
      linkedAt: now,
      notes: input.notes || null,
    };
    db.recordLinks.push(link);
    return link;
  });
}

export async function resolveDuplicateReconciliation(input: {
  reconciliationId: string;
  status: "CONFIRMED_DISTINCT" | "MERGED_BY_STAFF" | "DISMISSED";
  reviewedById: string;
  reviewedByName: string;
  resolutionNote: string;
}): Promise<CrmDuplicateReconciliationItem | null> {
  assertStorageAvailable();
  const now = new Date().toISOString();
  return withLocalAtomicLock((db) => {
    const item = db.duplicateReconciliations.find(
      (d) => d.reconciliationId === input.reconciliationId
    );
    if (!item) return null;
    item.status = input.status;
    item.reviewedById = input.reviewedById;
    item.reviewedByName = input.reviewedByName;
    item.reviewedAt = now;
    item.resolutionNote = input.resolutionNote;
    return item;
  });
}

export async function listUnifiedDirectory(): Promise<{
  contacts: CrmContactRecord[];
  patients: CrmPatientRecord[];
  caregivers: CrmPatientCaregiverLink[];
  recordLinks: CrmRecordLink[];
  duplicateReconciliations: CrmDuplicateReconciliationItem[];
}> {
  assertStorageAvailable();
  const db = readLocalAutoDb();
  return {
    contacts: db.contacts,
    patients: db.patients,
    caregivers: db.caregivers,
    recordLinks: db.recordLinks,
    duplicateReconciliations: db.duplicateReconciliations,
  };
}

// ============================================================================
// 2. PATHWAY-AWARE CUSTOMER JOURNEY TRACKER & PAYMENTS
// ============================================================================

export async function createJourney(input: {
  patientId?: string | null;
  contactId?: string | null;
  servicePathway: ServicePathway;
  programmeName: string;
  autismPhase?: AutismSupportPhase;
  overallStage?: JourneyStage;
  assessmentStatus?: CrmJourneyRecord["assessmentStatus"];
  paymentStatus?: CrmJourneyRecord["paymentStatus"];
  assignedStaffId?: string | null;
  assignedStaffName?: string | null;
}): Promise<CrmJourneyRecord> {
  const mode = assertStorageAvailable();
  const now = new Date().toISOString();
  if (mode === "supabase") {
    const journey: CrmJourneyRecord = {
      journeyId: crypto.randomUUID(),
      patientId: input.patientId || null,
      contactId: input.contactId || null,
      servicePathway: input.servicePathway,
      programmeName: input.programmeName.trim(),
      autismPhase:
        input.autismPhase ||
        (input.servicePathway === "AUTISM_CARE" ? "PHASE_1_FOUNDATION" : "NONE"),
      overallStage: input.overallStage || "NEW_ENQUIRY",
      assessmentStatus:
        input.assessmentStatus ||
        (input.servicePathway === "AUTISM_CARE" ? "PENDING" : "NOT_REQUIRED"),
      paymentStatus: input.paymentStatus || "NOT_APPLICABLE",
      appointmentStatus: "NOT_SCHEDULED",
      consultationStatus: "NOT_STARTED",
      programmeStatus: "INACTIVE",
      followupStatus: "NONE",
      assignedStaffId: input.assignedStaffId || null,
      assignedStaffName: input.assignedStaffName || null,
      nextReviewDateUtc: null,
      createdAt: now,
      updatedAt: now,
    };
    await supabaseRest("crm_journeys", {
      method: "POST",
      body: {
        journey_id: journey.journeyId,
        patient_id: journey.patientId,
        contact_id: journey.contactId,
        service_pathway: journey.servicePathway,
        programme_name: journey.programmeName,
        autism_phase: journey.autismPhase,
        overall_stage: journey.overallStage,
        assessment_status: journey.assessmentStatus,
        payment_status: journey.paymentStatus,
        appointment_status: journey.appointmentStatus,
        consultation_status: journey.consultationStatus,
        programme_status: journey.programmeStatus,
        followup_status: journey.followupStatus,
        assigned_staff_id: journey.assignedStaffId,
        assigned_staff_name: journey.assignedStaffName,
        created_at: now,
        updated_at: now,
      },
    });
    return journey;
  }
  return withLocalAtomicLock((db) => {
    const journey: CrmJourneyRecord = {
      journeyId: crypto.randomUUID(),
      patientId: input.patientId || null,
      contactId: input.contactId || null,
      servicePathway: input.servicePathway,
      programmeName: input.programmeName.trim(),
      autismPhase:
        input.autismPhase ||
        (input.servicePathway === "AUTISM_CARE" ? "PHASE_1_FOUNDATION" : "NONE"),
      overallStage: input.overallStage || "NEW_ENQUIRY",
      assessmentStatus:
        input.assessmentStatus ||
        (input.servicePathway === "AUTISM_CARE" ? "PENDING" : "NOT_REQUIRED"),
      paymentStatus: input.paymentStatus || "NOT_APPLICABLE",
      appointmentStatus: "NOT_SCHEDULED",
      consultationStatus: "NOT_STARTED",
      programmeStatus: "INACTIVE",
      followupStatus: "NONE",
      assignedStaffId: input.assignedStaffId || null,
      assignedStaffName: input.assignedStaffName || null,
      nextReviewDateUtc: null,
      createdAt: now,
      updatedAt: now,
    };
    db.journeys.push(journey);
    return journey;
  });
}

export async function updateJourneyTracks(
  journeyId: string,
  patch: Partial<
    Pick<
      CrmJourneyRecord,
      | "overallStage"
      | "autismPhase"
      | "assessmentStatus"
      | "paymentStatus"
      | "appointmentStatus"
      | "consultationStatus"
      | "programmeStatus"
      | "followupStatus"
      | "assignedStaffId"
      | "assignedStaffName"
      | "nextReviewDateUtc"
    >
  >
): Promise<CrmJourneyRecord | null> {
  assertStorageAvailable();
  const now = new Date().toISOString();
  return withLocalAtomicLock((db) => {
    const journey = db.journeys.find((j) => j.journeyId === journeyId);
    if (!journey) return null;
    Object.assign(journey, patch, { updatedAt: now });
    return journey;
  });
}

export async function listJourneys(filter?: {
  patientId?: string;
  contactId?: string;
}): Promise<CrmJourneyRecord[]> {
  const mode = assertStorageAvailable();
  if (mode === "supabase") {
    const qs: string[] = ["order=updated_at.desc"];
    if (filter?.patientId) qs.push(`patient_id=eq.${encodeURIComponent(filter.patientId)}`);
    if (filter?.contactId) qs.push(`contact_id=eq.${encodeURIComponent(filter.contactId)}`);
    const rows = await supabaseRest<Array<any>>(`crm_journeys?${qs.join("&")}`);
    return (rows || []).map((r) => ({
      journeyId: r.journey_id,
      patientId: r.patient_id || null,
      contactId: r.contact_id || null,
      servicePathway: r.service_pathway,
      programmeName: r.programme_name,
      autismPhase: r.autism_phase || "NONE",
      overallStage: r.overall_stage,
      assessmentStatus: r.assessment_status,
      paymentStatus: r.payment_status,
      appointmentStatus: r.appointment_status,
      consultationStatus: r.consultation_status,
      programmeStatus: r.programme_status,
      followupStatus: r.followup_status,
      assignedStaffId: r.assigned_staff_id || null,
      assignedStaffName: r.assigned_staff_name || null,
      nextReviewDateUtc: r.next_review_date_utc || null,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }
  const db = readLocalAutoDb();
  return db.journeys
    .filter((j) => {
      if (filter?.patientId && j.patientId !== filter.patientId) return false;
      if (filter?.contactId && j.contactId !== filter.contactId) return false;
      return true;
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function createPaymentRecord(input: {
  patientId?: string | null;
  contactId?: string | null;
  journeyId?: string | null;
  appointmentId?: string | null;
  amountMinor?: number | null;
  currency?: string;
  evidenceReference?: string | null;
}): Promise<CrmPaymentRecord> {
  assertStorageAvailable();
  const now = new Date().toISOString();
  return withLocalAtomicLock((db) => {
    const payment: CrmPaymentRecord = {
      paymentId: crypto.randomUUID(),
      paymentReference: newId("RID-PAY"),
      patientId: input.patientId || null,
      contactId: input.contactId || null,
      journeyId: input.journeyId || null,
      appointmentId: input.appointmentId || null,
      amountMinor: input.amountMinor ?? null,
      currency: input.currency || "NGN",
      status: "PENDING", // Never auto-verified on creation
      evidenceReference: input.evidenceReference || null,
      verifiedById: null,
      verifiedByName: null,
      verifiedAt: null,
      auditNote: null,
      createdAt: now,
      updatedAt: now,
    };
    db.payments.push(payment);
    return payment;
  });
}

/**
 * Financial safety gate: payments can ONLY be verified by an authorized staff/management
 * user with an explicit evidence reference and audit note.
 */
export async function verifyPaymentRecord(input: {
  paymentId: string;
  status: "VERIFIED" | "REJECTED";
  evidenceReference: string;
  verifiedById: string;
  verifiedByName: string;
  auditNote?: string;
}): Promise<CrmPaymentRecord | null> {
  assertStorageAvailable();
  if (!input.evidenceReference || input.evidenceReference.trim().length < 3) {
    throw new Error("Payment verification requires an explicit evidence reference (e.g. bank receipt ID).");
  }
  if (!input.verifiedById || input.verifiedById === "system") {
    throw new Error("Payments cannot be automatically verified by system automation.");
  }
  const now = new Date().toISOString();
  return withLocalAtomicLock((db) => {
    const payment = db.payments.find((p) => p.paymentId === input.paymentId);
    if (!payment) return null;
    payment.status = input.status;
    payment.evidenceReference = input.evidenceReference.trim();
    payment.verifiedById = input.verifiedById;
    payment.verifiedByName = input.verifiedByName;
    payment.verifiedAt = now;
    payment.auditNote = input.auditNote?.trim() || null;
    payment.updatedAt = now;

    if (payment.journeyId) {
      const journey = db.journeys.find((j) => j.journeyId === payment.journeyId);
      if (journey) {
        journey.paymentStatus = input.status === "VERIFIED" ? "VERIFIED" : "REJECTED";
        if (input.status === "VERIFIED" && journey.overallStage === "PAYMENT_PENDING") {
          journey.overallStage = "PAYMENT_VERIFIED";
        }
        journey.updatedAt = now;
      }
    }
    return payment;
  });
}

export async function listPayments(): Promise<CrmPaymentRecord[]> {
  assertStorageAvailable();
  return readLocalAutoDb().payments;
}

// ============================================================================
// 3. UNIFIED ACTIVITY TIMELINE (WITH CLINICAL VISIBILITY ISOLATION)
// ============================================================================

export async function appendActivityTimeline(input: {
  patientId?: string | null;
  contactId?: string | null;
  journeyId?: string | null;
  referenceId?: string | null;
  actorType: ActivityActorType;
  actorId?: string | null;
  actorName: string;
  eventType: string;
  visibility?: ActivityVisibility;
  summary: string;
  metadata?: Record<string, unknown>;
}): Promise<CrmActivityTimelineEntry> {
  const mode = assertStorageAvailable();
  const now = new Date().toISOString();
  if (mode === "supabase") {
    const entry: CrmActivityTimelineEntry = {
      eventId: crypto.randomUUID(),
      patientId: input.patientId || null,
      contactId: input.contactId || null,
      journeyId: input.journeyId || null,
      referenceId: input.referenceId || null,
      actorType: input.actorType,
      actorId: input.actorId || null,
      actorName: input.actorName,
      eventType: input.eventType,
      visibility: input.visibility || "OPERATIONAL",
      summary: input.summary,
      metadata: input.metadata || {},
      createdAt: now,
    };
    await supabaseRest("crm_activity_timeline", {
      method: "POST",
      body: {
        event_id: entry.eventId,
        patient_id: entry.patientId,
        contact_id: entry.contactId,
        journey_id: entry.journeyId,
        reference_id: entry.referenceId,
        actor_type: entry.actorType,
        actor_id: entry.actorId,
        actor_name: entry.actorName,
        event_type: entry.eventType,
        visibility: entry.visibility,
        summary: entry.summary,
        metadata_json: entry.metadata,
        created_at: now,
      },
    });
    return entry;
  }
  return withLocalAtomicLock((db) => {
    const entry: CrmActivityTimelineEntry = {
      eventId: crypto.randomUUID(),
      patientId: input.patientId || null,
      contactId: input.contactId || null,
      journeyId: input.journeyId || null,
      referenceId: input.referenceId || null,
      actorType: input.actorType,
      actorId: input.actorId || null,
      actorName: input.actorName,
      eventType: input.eventType,
      visibility: input.visibility || "OPERATIONAL",
      summary: input.summary,
      metadata: input.metadata || {},
      createdAt: now,
    };
    db.timeline.push(entry);
    return entry;
  });
}

export async function listActivityTimeline(params: {
  viewerRole: CrmRole;
  patientId?: string;
  journeyId?: string;
  limit?: number;
}): Promise<CrmActivityTimelineEntry[]> {
  assertStorageAvailable();
  const canSeeClinical =
    params.viewerRole === "DOCTOR" || params.viewerRole === "CLINICAL_COORDINATOR";
  const db = readLocalAutoDb();
  return db.timeline
    .filter((e) => {
      if (!canSeeClinical && e.visibility === "CLINICAL_ONLY") return false;
      if (params.patientId && e.patientId !== params.patientId) return false;
      if (params.journeyId && e.journeyId !== params.journeyId) return false;
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, params.limit || 100);
}

// ============================================================================
// 4. BUSINESS HOURS, SLA DEADLINES & SMART STAFF ASSIGNMENT
// ============================================================================

/**
 * Calculates a UTC deadline by adding `slaMinutes` within configured clinic business
 * hours (Africa/Lagos = UTC+1, no DST) while skipping non-working days and public holidays.
 */
export function calculateSlaDueDateUtc(
  startUtc: Date,
  slaMinutes: number,
  businessHours: BusinessHoursConfig,
  publicHolidays: string[] = []
): string {
  const holidaySet = new Set(publicHolidays);
  const workDays = new Set(businessHours.days.length > 0 ? businessHours.days : [1, 2, 3, 4, 5]);
  const startHour = Math.max(0, Math.min(23, businessHours.startHour));
  const endHour = Math.max(startHour + 1, Math.min(24, businessHours.endHour));

  // Africa/Lagos is fixed UTC+1 (60 minutes)
  const WAT_OFFSET_MS = 60 * 60 * 1000;
  let cursorWatMs = startUtc.getTime() + WAT_OFFSET_MS;
  let remaining = Math.max(1, Math.floor(slaMinutes));
  let guardLoops = 0;

  while (remaining > 0 && guardLoops < 1000) {
    guardLoops++;
    const d = new Date(cursorWatMs);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(d.getUTCDate()).padStart(2, "0");
    const dateKey = `${yyyy}-${mm}-${dd}`;
    const dayOfWeek = d.getUTCDay();
    const hour = d.getUTCHours();
    const minute = d.getUTCMinutes();

    if (!workDays.has(dayOfWeek) || holidaySet.has(dateKey)) {
      // Advance to next day startHour:00 WAT
      const nextDay = Date.UTC(yyyy, d.getUTCMonth(), d.getUTCDate() + 1, startHour, 0, 0);
      cursorWatMs = nextDay;
      continue;
    }

    if (hour < startHour) {
      cursorWatMs = Date.UTC(yyyy, d.getUTCMonth(), d.getUTCDate(), startHour, 0, 0);
      continue;
    }

    if (hour >= endHour) {
      cursorWatMs = Date.UTC(yyyy, d.getUTCMonth(), d.getUTCDate() + 1, startHour, 0, 0);
      continue;
    }

    const minutesUntilClose = (endHour - hour) * 60 - minute;
    if (remaining <= minutesUntilClose) {
      cursorWatMs += remaining * 60 * 1000;
      remaining = 0;
    } else {
      remaining -= minutesUntilClose;
      cursorWatMs = Date.UTC(yyyy, d.getUTCMonth(), d.getUTCDate() + 1, startHour, 0, 0);
    }
  }

  return new Date(cursorWatMs - WAT_OFFSET_MS).toISOString();
}

export async function upsertStaffSchedule(schedule: StaffScheduleMetadata): Promise<StaffScheduleMetadata> {
  assertStorageAvailable();
  return withLocalAtomicLock((db) => {
    const idx = db.staffSchedules.findIndex((s) => s.userId === schedule.userId);
    if (idx >= 0) {
      db.staffSchedules[idx] = schedule;
    } else {
      db.staffSchedules.push(schedule);
    }
    return schedule;
  });
}

export async function selectEligibleStaffForRole(
  role: CrmRole,
  nowUtc = new Date()
): Promise<{ userId: string; fullName: string } | null> {
  assertStorageAvailable();
  const db = readLocalAutoDb();
  if (db.config.assignmentPolicy.strategy === "MANUAL_ONLY") return null;

  const users = await listCrmUsers();
  const tasks = await listFollowUpTasks();
  const activeCountByUser = new Map<string, number>();
  for (const t of tasks) {
    if (t.status !== "COMPLETED" && t.assignedStaffId) {
      activeCountByUser.set(t.assignedStaffId, (activeCountByUser.get(t.assignedStaffId) || 0) + 1);
    }
  }

  const WAT_OFFSET_MS = 60 * 60 * 1000;
  const watNow = new Date(nowUtc.getTime() + WAT_OFFSET_MS);
  const watDay = watNow.getUTCDay();
  const watHour = watNow.getUTCHours();

  const eligible = users.filter((u) => {
    if (!u.isActive || u.revokedAt) return false;
    if (u.role !== role) return false;
    const sched = db.staffSchedules.find((s) => s.userId === u.userId);
    if (sched && !sched.isAvailableForAssignment) return false;
    const maxTasks = sched?.maxActiveTasks ?? 25;
    if ((activeCountByUser.get(u.userId) || 0) >= maxTasks) return false;

    if (db.config.assignmentPolicy.respectWorkingSchedule && sched) {
      const inDay = sched.workSchedule.days.includes(watDay);
      const inHour = watHour >= sched.workSchedule.startHour && watHour < sched.workSchedule.endHour;
      if (!inDay || !inHour) return false;
    }
    return true;
  });

  if (eligible.length === 0) return null;

  eligible.sort((a, b) => {
    const countA = activeCountByUser.get(a.userId) || 0;
    const countB = activeCountByUser.get(b.userId) || 0;
    if (countA !== countB) return countA - countB;
    return a.fullName.localeCompare(b.fullName);
  });

  return { userId: eligible[0].userId, fullName: eligible[0].fullName };
}

// ============================================================================
// 5. EXTENDED STAFF TASK GOVERNANCE (ON EXISTING crm_followup_tasks)
// ============================================================================

export async function upsertTaskGovernance(
  gov: Partial<ExtendedTaskGovernance> & { taskId: string }
): Promise<ExtendedTaskGovernance> {
  assertStorageAvailable();
  return withLocalAtomicLock((db) => {
    const existing = db.taskGovernance.find((g) => g.taskId === gov.taskId);
    if (existing) {
      Object.assign(existing, gov);
      return existing;
    }
    const created: ExtendedTaskGovernance = {
      taskId: gov.taskId,
      sourceType: gov.sourceType || "DOCTOR_MANUAL",
      journeyId: gov.journeyId || null,
      patientId: gov.patientId || null,
      contactId: gov.contactId || null,
      unassignedQueue: Boolean(gov.unassignedQueue),
      escalationLevel: gov.escalationLevel || 0,
      escalatedToId: gov.escalatedToId || null,
      escalatedAt: gov.escalatedAt || null,
      verifiedById: gov.verifiedById || null,
      verifiedByName: gov.verifiedByName || null,
      verifiedAt: gov.verifiedAt || null,
      qualityReviewStatus: gov.qualityReviewStatus || "NOT_REQUIRED",
      qualityReviewNote: gov.qualityReviewNote || null,
      qualityReviewedById: gov.qualityReviewedById || null,
      qualityReviewedAt: gov.qualityReviewedAt || null,
    };
    db.taskGovernance.push(created);
    return created;
  });
}

export async function listTaskGovernance(): Promise<ExtendedTaskGovernance[]> {
  assertStorageAvailable();
  return readLocalAutoDb().taskGovernance;
}

// ============================================================================
// 6. AUTOMATION CONFIG, RULES, ATOMIC JOB QUEUE & REMINDERS
// ============================================================================

export async function getAutomationConfig(): Promise<CrmAutomationConfig> {
  const mode = assertStorageAvailable();
  if (mode === "supabase") {
    const rows = await supabaseRest<Array<any>>(
      "crm_automation_config?config_key=eq.default&limit=1"
    );
    const r = rows?.[0];
    if (!r) return buildDefaultAutomationConfig();
    return {
      configKey: r.config_key,
      globalOutboundEmergencyStop: Boolean(r.global_outbound_emergency_stop),
      liveExternalCommsApproved: Boolean(r.live_external_comms_approved),
      processingIntervalMinutes: Number(r.processing_interval_minutes || 15),
      reminderTimingsHours: Array.isArray(r.reminder_timings_hours) ? r.reminder_timings_hours : [24, 1],
      businessHours: r.business_hours_json || buildDefaultAutomationConfig().businessHours,
      publicHolidays: Array.isArray(r.public_holidays_json) ? r.public_holidays_json : [],
      defaultSlaMinutes: r.default_sla_minutes_json || buildDefaultAutomationConfig().defaultSlaMinutes,
      escalationPolicy: r.escalation_policy_json || buildDefaultAutomationConfig().escalationPolicy,
      assignmentPolicy: r.assignment_policy_json || buildDefaultAutomationConfig().assignmentPolicy,
      lastWorkerRunAt: r.last_worker_run_at || null,
      lastWorkerStatus: r.last_worker_status || null,
      updatedById: r.updated_by_id || null,
      updatedByName: r.updated_by_name || null,
      updatedAt: r.updated_at || new Date().toISOString(),
    };
  }
  return readLocalAutoDb().config;
}

export async function updateAutomationConfig(input: {
  patch: Partial<
    Pick<
      CrmAutomationConfig,
      | "globalOutboundEmergencyStop"
      | "liveExternalCommsApproved"
      | "processingIntervalMinutes"
      | "reminderTimingsHours"
      | "businessHours"
      | "publicHolidays"
      | "defaultSlaMinutes"
      | "escalationPolicy"
      | "assignmentPolicy"
    >
  >;
  actorId: string;
  actorName: string;
  reason?: string;
}): Promise<CrmAutomationConfig> {
  assertStorageAvailable();
  const now = new Date().toISOString();
  return withLocalAtomicLock((db) => {
    const previous = { ...db.config };
    // Safety rule: never allow live external comms in local isolation mode
    const safePatch = { ...input.patch };
    if (isLocalIsolationActive() && safePatch.liveExternalCommsApproved === true) {
      safePatch.liveExternalCommsApproved = false;
    }

    db.config = {
      ...db.config,
      ...safePatch,
      updatedById: input.actorId,
      updatedByName: input.actorName,
      updatedAt: now,
    };
    db.configAudit.push({
      auditId: crypto.randomUUID(),
      actorId: input.actorId,
      actorName: input.actorName,
      changeType: "CONFIG_UPDATE",
      previousValue: previous,
      newValue: db.config,
      reason: input.reason || null,
      createdAt: now,
    });
    return db.config;
  });
}

export async function recordWorkerHeartbeat(status: string): Promise<void> {
  const mode = assertStorageAvailable();
  const now = new Date().toISOString();
  if (mode === "supabase") {
    await supabaseRest("crm_automation_config?on_conflict=config_key", {
      method: "POST",
      prefer: "resolution=merge-duplicates",
      body: {
        config_key: "default",
        last_worker_run_at: now,
        last_worker_status: status,
        updated_at: now,
      },
    });
    return;
  }
  await withLocalAtomicLock((db) => {
    db.config.lastWorkerRunAt = now;
    db.config.lastWorkerStatus = status;
    db.config.updatedAt = now;
  });
}

export async function listAutomationRules(): Promise<CrmAutomationRule[]> {
  const mode = assertStorageAvailable();
  if (mode === "supabase") {
    const rows = await supabaseRest<Array<any>>("crm_automation_rules?order=rule_key.asc");
    if (!rows || rows.length === 0) return buildDefaultAutomationRules();
    return rows.map((r) => ({
      ruleKey: r.rule_key,
      name: r.name,
      triggerEvent: r.trigger_event,
      enabled: Boolean(r.enabled),
      conditions: r.conditions_json || {},
      actionType: r.action_type,
      responsibleRole: r.responsible_role,
      slaMinutes: Number(r.sla_minutes || 120),
      maxAttempts: Number(r.max_attempts || 3),
      requiresOutboundComms: Boolean(r.requires_outbound_comms),
      updatedById: r.updated_by_id || null,
      updatedAt: r.updated_at || new Date().toISOString(),
    }));
  }
  return readLocalAutoDb().rules;
}

export async function listAutomationConfigAudit(limit = 50): Promise<CrmAutomationConfigAuditEntry[]> {
  assertStorageAvailable();
  return readLocalAutoDb()
    .configAudit.slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

export async function updateAutomationRule(input: {
  ruleKey: string;
  enabled?: boolean;
  slaMinutes?: number;
  responsibleRole?: string;
  actorId: string;
  actorName: string;
  reason?: string;
}): Promise<CrmAutomationRule | null> {
  assertStorageAvailable();
  const now = new Date().toISOString();
  return withLocalAtomicLock((db) => {
    const rule = db.rules.find((r) => r.ruleKey === input.ruleKey);
    if (!rule) return null;
    const prev = { ...rule };
    if (typeof input.enabled === "boolean") rule.enabled = input.enabled;
    if (typeof input.slaMinutes === "number" && input.slaMinutes >= 5) {
      rule.slaMinutes = Math.floor(input.slaMinutes);
    }
    if (input.responsibleRole) rule.responsibleRole = input.responsibleRole;
    rule.updatedById = input.actorId;
    rule.updatedAt = now;

    db.configAudit.push({
      auditId: crypto.randomUUID(),
      actorId: input.actorId,
      actorName: input.actorName,
      changeType: `RULE_UPDATE:${input.ruleKey}`,
      previousValue: prev,
      newValue: { ...rule },
      reason: input.reason || null,
      createdAt: now,
    });
    return rule;
  });
}

export async function enqueueJobAtomic(input: {
  idempotencyKey: string;
  ruleKey?: string | null;
  triggerEvent: CrmAutomationJob["triggerEvent"];
  entityType: string;
  entityId: string;
  entityVersion?: number;
  payload?: Record<string, unknown>;
  runAfterUtc?: string;
  maxAttempts?: number;
}): Promise<{ job: CrmAutomationJob; deduplicated: boolean }> {
  const mode = assertStorageAvailable();
  if (mode === "supabase") {
    const rows = await callSupabaseRpc<Array<{ job_id: string; deduplicated: boolean }>>(
      "crm_enqueue_job_atomic",
      {
        p_idempotency_key: input.idempotencyKey,
        p_rule_key: input.ruleKey || null,
        p_trigger_event: input.triggerEvent,
        p_entity_type: input.entityType,
        p_entity_id: input.entityId,
        p_entity_version: input.entityVersion ?? 1,
        p_payload_json: input.payload || {},
        p_run_after_utc: input.runAfterUtc || new Date().toISOString(),
        p_max_attempts: input.maxAttempts ?? 3,
      }
    );
    const first = rows[0];
    const now = new Date().toISOString();
    return {
      deduplicated: Boolean(first?.deduplicated),
      job: {
        jobId: first?.job_id || crypto.randomUUID(),
        idempotencyKey: input.idempotencyKey,
        ruleKey: input.ruleKey || null,
        triggerEvent: input.triggerEvent,
        entityType: input.entityType,
        entityId: input.entityId,
        entityVersion: input.entityVersion ?? 1,
        payload: input.payload || {},
        status: "PENDING",
        attempts: 0,
        maxAttempts: input.maxAttempts ?? 3,
        runAfterUtc: input.runAfterUtc || now,
        createdAt: now,
        updatedAt: now,
      },
    };
  }

  const now = new Date().toISOString();
  return withLocalAtomicLock((db) => {
    const existing = db.jobs.find((j) => j.idempotencyKey === input.idempotencyKey);
    if (existing) {
      return { job: existing, deduplicated: true };
    }
    const job: CrmAutomationJob = {
      jobId: crypto.randomUUID(),
      idempotencyKey: input.idempotencyKey,
      ruleKey: input.ruleKey || null,
      triggerEvent: input.triggerEvent,
      entityType: input.entityType,
      entityId: input.entityId,
      entityVersion: input.entityVersion ?? 1,
      payload: input.payload || {},
      status: "PENDING",
      attempts: 0,
      maxAttempts: input.maxAttempts ?? 3,
      runAfterUtc: input.runAfterUtc || now,
      leaseOwner: null,
      leaseExpiresAt: null,
      externalDispatchStartedAt: null,
      externalProviderRef: null,
      lastError: null,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    db.jobs.push(job);
    return { job, deduplicated: false };
  });
}

/**
 * Atomic lease recovery + job claim. Under concurrent workers, each job is claimed
 * by at most one worker (serialized lock locally; FOR UPDATE SKIP LOCKED in Postgres).
 */
export async function claimDueJobsAtomic(params: {
  workerId: string;
  limit?: number;
  leaseSeconds?: number;
  nowUtc?: Date;
}): Promise<CrmAutomationJob[]> {
  const mode = assertStorageAvailable();
  const limit = Math.max(1, Math.min(params.limit || 20, 100));
  const leaseSeconds = Math.max(30, params.leaseSeconds || 120);

  if (mode === "supabase") {
    return callSupabaseRpc<CrmAutomationJob[]>("crm_claim_due_jobs_atomic", {
      p_worker_id: params.workerId,
      p_limit: limit,
      p_lease_seconds: leaseSeconds,
    });
  }

  const now = params.nowUtc || new Date();
  const nowMs = now.getTime();
  const nowIso = now.toISOString();
  const leaseUntil = new Date(nowMs + leaseSeconds * 1000).toISOString();

  return withLocalAtomicLock((db) => {
    // 1. Recover abandoned leases (protecting ambiguous external dispatch!)
    for (const j of db.jobs) {
      if (j.status === "CLAIMED" && j.leaseExpiresAt && Date.parse(j.leaseExpiresAt) < nowMs) {
        if (j.externalDispatchStartedAt) {
          j.status = "AMBIGUOUS_EXTERNAL";
          j.lastError =
            "Worker lease expired during external dispatch — manual verification required before retry";
        } else if (j.attempts >= j.maxAttempts) {
          j.status = "DEAD_LETTER";
          j.lastError = "Lease expired after reaching max retry attempts";
        } else {
          j.status = "PENDING";
          j.lastError = "Recovered abandoned worker lease";
        }
        j.leaseOwner = null;
        j.leaseExpiresAt = null;
        j.updatedAt = nowIso;
      }
    }

    // 2. Claim due PENDING jobs
    const due = db.jobs
      .filter((j) => j.status === "PENDING" && Date.parse(j.runAfterUtc) <= nowMs)
      .sort((a, b) => a.runAfterUtc.localeCompare(b.runAfterUtc))
      .slice(0, limit);

    for (const j of due) {
      j.status = "CLAIMED";
      j.attempts += 1;
      j.leaseOwner = params.workerId;
      j.leaseExpiresAt = leaseUntil;
      j.updatedAt = nowIso;
    }

    return due.map((j) => ({ ...j }));
  });
}

export async function markExternalDispatchStarted(jobId: string): Promise<void> {
  const mode = assertStorageAvailable();
  const now = new Date().toISOString();
  if (mode === "supabase") {
    await supabaseRest(`crm_automation_jobs?job_id=eq.${encodeURIComponent(jobId)}`, {
      method: "PATCH",
      body: { external_dispatch_started_at: now, updated_at: now },
    });
    return;
  }
  await withLocalAtomicLock((db) => {
    const job = db.jobs.find((j) => j.jobId === jobId);
    if (job) {
      job.externalDispatchStartedAt = now;
      job.updatedAt = now;
    }
  });
}

export async function finalizeJobStatus(input: {
  jobId: string;
  status: AutomationJobStatus;
  externalProviderRef?: string | null;
  lastError?: string | null;
  retryDelaySeconds?: number;
}): Promise<CrmAutomationJob | null> {
  assertStorageAvailable();
  const now = new Date();
  const nowIso = now.toISOString();
  return withLocalAtomicLock((db) => {
    const job = db.jobs.find((j) => j.jobId === input.jobId);
    if (!job) return null;

    if (input.status === "FAILED") {
      // Never blindly retry if an external dispatch had already started!
      if (job.externalDispatchStartedAt) {
        job.status = "AMBIGUOUS_EXTERNAL";
        job.lastError =
          input.lastError ||
          "Ambiguous external delivery outcome — verify provider status before manual retry";
      } else if (job.attempts >= job.maxAttempts) {
        job.status = "DEAD_LETTER";
        job.lastError = input.lastError || "Max retry attempts reached";
      } else {
        // Exponential backoff: 2^attempts * 60s (or custom delay)
        const backoffSecs = input.retryDelaySeconds ?? Math.pow(2, job.attempts) * 60;
        job.status = "PENDING";
        job.runAfterUtc = new Date(now.getTime() + backoffSecs * 1000).toISOString();
        job.lastError = input.lastError || "Transient failure scheduled for retry";
      }
    } else {
      job.status = input.status;
      if (input.lastError !== undefined) job.lastError = input.lastError;
      if (input.status === "SUCCEEDED") job.completedAt = nowIso;
    }

    if (input.externalProviderRef !== undefined) {
      job.externalProviderRef = input.externalProviderRef;
    }
    job.leaseOwner = null;
    job.leaseExpiresAt = null;
    job.updatedAt = nowIso;
    return { ...job };
  });
}

export async function retryJobManually(input: {
  jobId: string;
  actorId: string;
  actorName: string;
  reason?: string;
}): Promise<CrmAutomationJob | null> {
  assertStorageAvailable();
  const nowIso = new Date().toISOString();
  return withLocalAtomicLock((db) => {
    const job = db.jobs.find((j) => j.jobId === input.jobId);
    if (!job) return null;
    if (!["FAILED", "DEAD_LETTER", "AMBIGUOUS_EXTERNAL"].includes(job.status)) {
      throw new Error(`Job ${job.jobId} is in status ${job.status} and cannot be manually retried.`);
    }
    job.status = "PENDING";
    job.attempts = 0;
    job.externalDispatchStartedAt = null;
    job.leaseOwner = null;
    job.leaseExpiresAt = null;
    job.runAfterUtc = nowIso;
    job.lastError = `Manually re-queued by ${input.actorName}: ${input.reason || "Management retry"}`;
    job.updatedAt = nowIso;

    db.configAudit.push({
      auditId: crypto.randomUUID(),
      actorId: input.actorId,
      actorName: input.actorName,
      changeType: `MANUAL_JOB_RETRY:${job.jobId}`,
      newValue: { jobId: job.jobId, triggerEvent: job.triggerEvent },
      reason: input.reason || "Authorized management retry",
      createdAt: nowIso,
    });
    return { ...job };
  });
}

export async function cancelObsoleteAppointmentJobs(
  appointmentId: string,
  reason: "CANCELLED_RESCHEDULED" | "CANCELLED_BOOKING" = "CANCELLED_RESCHEDULED"
): Promise<number> {
  const mode = assertStorageAvailable();
  if (mode === "supabase") {
    return callSupabaseRpc<number>("crm_cancel_obsolete_appointment_jobs", {
      p_appointment_id: appointmentId,
      p_reason: reason,
    });
  }

  const nowIso = new Date().toISOString();
  return withLocalAtomicLock((db) => {
    let cancelled = 0;
    for (const j of db.jobs) {
      if (j.entityType === "APPOINTMENT" && j.entityId === appointmentId && j.status === "PENDING") {
        j.status = "CANCELLED";
        j.lastError = reason;
        j.updatedAt = nowIso;
        cancelled++;
      }
    }
    for (const r of db.reminders) {
      if (r.appointmentId === appointmentId && r.status === "SCHEDULED") {
        r.status = reason;
        r.updatedAt = nowIso;
      }
    }
    return cancelled;
  });
}

export async function listAutomationJobs(limit = 100): Promise<CrmAutomationJob[]> {
  assertStorageAvailable();
  return readLocalAutoDb()
    .jobs.slice()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, limit);
}

export async function upsertAppointmentReminder(
  reminder: Omit<CrmAppointmentReminder, "reminderId" | "createdAt" | "updatedAt"> & {
    reminderId?: string;
  }
): Promise<CrmAppointmentReminder> {
  assertStorageAvailable();
  const nowIso = new Date().toISOString();
  return withLocalAtomicLock((db) => {
    const existing = db.reminders.find(
      (r) =>
        r.appointmentId === reminder.appointmentId &&
        r.appointmentVersion === reminder.appointmentVersion &&
        r.offsetHours === reminder.offsetHours &&
        r.channel === reminder.channel
    );
    if (existing) {
      Object.assign(existing, reminder, { updatedAt: nowIso });
      return { ...existing };
    }
    const created: CrmAppointmentReminder = {
      reminderId: reminder.reminderId || crypto.randomUUID(),
      ...reminder,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.reminders.push(created);
    return { ...created };
  });
}

export async function updateReminderStatus(
  reminderId: string,
  status: ReminderStatus,
  deliveryRef?: string | null,
  lastError?: string | null
): Promise<CrmAppointmentReminder | null> {
  assertStorageAvailable();
  const nowIso = new Date().toISOString();
  return withLocalAtomicLock((db) => {
    const r = db.reminders.find((item) => item.reminderId === reminderId);
    if (!r) return null;
    r.status = status;
    if (deliveryRef !== undefined) r.deliveryRef = deliveryRef;
    if (lastError !== undefined) r.lastError = lastError;
    r.updatedAt = nowIso;
    return { ...r };
  });
}

export async function listAppointmentReminders(appointmentId?: string): Promise<CrmAppointmentReminder[]> {
  assertStorageAvailable();
  const db = readLocalAutoDb();
  return db.reminders
    .filter((r) => (!appointmentId ? true : r.appointmentId === appointmentId))
    .sort((a, b) => a.scheduledForUtc.localeCompare(b.scheduledForUtc));
}

// ============================================================================
// 7. LIGHTWEIGHT MANAGEMENT OVERVIEW METRICS (ZERO CLINICAL NOTE EXPOSURE)
// ============================================================================

export async function getManagementOverviewMetrics(): Promise<ManagementOverviewMetrics> {
  const mode = assertStorageAvailable();
  const db = readLocalAutoDb();
  const [appointments, tasks] = await Promise.all([listAppointments(), listFollowUpTasks()]);
  const nowMs = Date.now();

  const newCustomerEnquiries = db.journeys.filter((j) => j.overallStage === "NEW_ENQUIRY").length;
  const unansweredEnquiries = db.journeys.filter(
    (j) => j.overallStage === "NEW_ENQUIRY" && j.appointmentStatus === "NOT_SCHEDULED"
  ).length;
  const outstandingAssessments = db.journeys.filter((j) => j.assessmentStatus === "PENDING").length;
  const confirmedAppointments = appointments.filter((a) => a.bookingStatus === "CONFIRMED").length;
  const pendingConsultationOutcomes = appointments.filter(
    (a) => a.bookingStatus === "CONFIRMED" && Date.parse(a.scheduledStartUtc) <= nowMs
  ).length;

  const unassignedTaskIds = new Set(
    db.taskGovernance.filter((g) => g.unassignedQueue).map((g) => g.taskId)
  );
  const assignedStaffTasks = tasks.filter(
    (t) => t.status !== "COMPLETED" && !unassignedTaskIds.has(t.taskId)
  ).length;
  const unassignedTasks = tasks.filter(
    (t) => t.status !== "COMPLETED" && unassignedTaskIds.has(t.taskId)
  ).length;
  const overdueTasks = tasks.filter(
    (t) => t.status !== "COMPLETED" && Date.parse(t.dueDateUtc) < nowMs
  ).length;
  const completedTasks = tasks.filter((t) => t.status === "COMPLETED").length;
  const totalTasks = tasks.length;
  const followUpCompletionRatePct =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 100;

  const pendingReconciliations =
    db.duplicateReconciliations.filter((d) => d.status === "OPEN").length +
    db.recordLinks.filter((l) => l.reconciliationStatus === "PENDING_RECONCILIATION").length;

  const stageCounts = new Map<JourneyStage, number>();
  for (const j of db.journeys) {
    if (j.overallStage !== "CLOSED_OR_INACTIVE") {
      stageCounts.set(j.overallStage, (stageCounts.get(j.overallStage) || 0) + 1);
    }
  }
  const journeyBottlenecks = Array.from(stageCounts.entries())
    .map(([stage, count]) => ({ stage, count }))
    .sort((a, b) => b.count - a.count);

  const failedAutomationsCount = db.jobs.filter(
    (j) => j.status === "FAILED" || j.status === "DEAD_LETTER"
  ).length;
  const ambiguousExternalJobsCount = db.jobs.filter(
    (j) => j.status === "AMBIGUOUS_EXTERNAL"
  ).length;
  const pendingJobsCount = db.jobs.filter((j) => j.status === "PENDING").length;

  return {
    newCustomerEnquiries,
    unansweredEnquiries,
    outstandingAssessments,
    confirmedAppointments,
    pendingConsultationOutcomes,
    assignedStaffTasks,
    unassignedTasks,
    overdueTasks,
    completedTasks,
    followUpCompletionRatePct,
    pendingReconciliations,
    journeyBottlenecks,
    failedAutomationsCount,
    ambiguousExternalJobsCount,
    pendingJobsCount,
    lastSuccessfulProcessingAt: db.config.lastWorkerRunAt || null,
    globalOutboundEmergencyStop: db.config.globalOutboundEmergencyStop,
    liveExternalCommsApproved: db.config.liveExternalCommsApproved,
    storageMode: mode === "local" ? "ISOLATED_LOCAL" : "SUPABASE",
  };
}
