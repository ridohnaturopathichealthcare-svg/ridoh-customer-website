import crypto from "crypto";
import fs from "fs";
import path from "path";
import { isSupabaseConfigured, isDeployedProductionRuntime } from "./supabase-storage";
import {
  AppointmentHistoryAction,
  AppointmentHistoryEntry,
  AppointmentRecord,
  AppointmentReferenceType,
  BookingStatus,
  CalendarSyncRecord,
  ClinicalBriefRecord,
  ClinicalBriefStatus,
  ConsultationOutcomeRecord,
  ConsultationOutcomeValue,
  ConsultationType,
  CrmRole,
  CrmUser,
  FollowUpPriority,
  FollowUpStatus,
  FollowUpTaskAuditEntry,
  FollowUpTaskRecord,
  MeetingSource,
  PrivateClinicalNoteRecord,
} from "./crm-types";

/**
 * Isolated test mode is strictly disabled in deployed production runtimes (`isDeployedProductionRuntime()`).
 * Locally (including local dev, automated tests, and locally executed production builds),
 * `RIDOH_CRM_TEST_MODE=true` or local isolation routes CRM reads/writes to an isolated
 * local JSON store (`RIDOH_CRM_LOCAL_STORE_DIR`) so live Supabase is never touched.
 */
export function isCrmLocalTestMode(): boolean {
  if (isDeployedProductionRuntime()) return false;
  return process.env.RIDOH_CRM_TEST_MODE === "true" || !isSupabaseConfigured();
}

function getLocalStoreDir(): string {
  const custom = process.env.RIDOH_CRM_LOCAL_STORE_DIR?.trim();
  if (custom) {
    if (!fs.existsSync(custom)) fs.mkdirSync(custom, { recursive: true });
    return custom;
  }
  const fallback = path.join(process.cwd(), "storage", "crm-local");
  if (!fs.existsSync(fallback)) fs.mkdirSync(fallback, { recursive: true });
  return fallback;
}

interface LocalCrmDatabase {
  users: CrmUser[];
  appointments: AppointmentRecord[];
  appointmentHistory: AppointmentHistoryEntry[];
  briefs: ClinicalBriefRecord[];
  outcomes: ConsultationOutcomeRecord[];
  privateNotes: PrivateClinicalNoteRecord[];
  followUpTasks: FollowUpTaskRecord[];
  followUpTaskAudit: FollowUpTaskAuditEntry[];
  calendarSync: CalendarSyncRecord[];
}

function emptyLocalDb(): LocalCrmDatabase {
  return {
    users: [],
    appointments: [],
    appointmentHistory: [],
    briefs: [],
    outcomes: [],
    privateNotes: [],
    followUpTasks: [],
    followUpTaskAudit: [],
    calendarSync: [],
  };
}

function getLocalDbPath(): string {
  return path.join(getLocalStoreDir(), "crm-db.json");
}

function readLocalDb(): LocalCrmDatabase {
  const filePath = getLocalDbPath();
  if (!fs.existsSync(filePath)) return emptyLocalDb();
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as Partial<LocalCrmDatabase>;
    return { ...emptyLocalDb(), ...parsed };
  } catch {
    return emptyLocalDb();
  }
}

function writeLocalDb(db: LocalCrmDatabase): void {
  const filePath = getLocalDbPath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(db, null, 2), "utf8");
}

// ============================================================================
// Supabase REST Helpers (server-side service_role only; supports sb_secret_ & JWT)
// ============================================================================

function getSupabaseRestConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ""), key };
}

function supabaseHeaders(key: string, extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: key,
    Accept: "application/json",
    "Content-Type": "application/json",
    ...extra,
  };
  if (key.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

async function sbFetchJson<T>(
  tablePath: string,
  init: RequestInit = {},
  extraHeaders?: Record<string, string>
): Promise<T> {
  const cfg = getSupabaseRestConfig();
  if (!cfg) throw new Error("Supabase configuration is unavailable.");
  const res = await fetch(`${cfg.url}/rest/v1/${tablePath}`, {
    ...init,
    headers: supabaseHeaders(cfg.key, extraHeaders),
    cache: "no-store",
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Supabase CRM error (${res.status}): ${txt.slice(0, 200)}`);
  }
  if (res.status === 204) return undefined as unknown as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

function generatePrefixedId(prefix: string): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${dateStr}-${rand}`;
}

export function sanitizeCrmId(raw: string): string {
  return String(raw || "").replace(/[^A-Za-z0-9_-]/g, "");
}

// ============================================================================
// 1. CRM Users & Server-Managed Roles
// ============================================================================

function mapDbUser(r: any): CrmUser {
  return {
    userId: r.user_id,
    email: r.email,
    fullName: r.full_name,
    role: r.role as CrmRole,
    canApproveBriefs: Boolean(r.can_approve_briefs),
    isActive: Boolean(r.is_active),
    revokedAt: r.revoked_at || null,
    revocationReason: r.revocation_reason || null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    personalAccessTokenHash: r.personal_access_token_hash || null,
  };
}

export async function getCrmUserById(userId: string): Promise<CrmUser | null> {
  if (!userId) return null;
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return db.users.find((u) => u.userId === userId) || null;
  }
  const rows = await sbFetchJson<any[]>(
    `crm_users?user_id=eq.${encodeURIComponent(userId)}&limit=1`
  );
  return rows[0] ? mapDbUser(rows[0]) : null;
}

export async function getCrmUserByEmail(email: string): Promise<CrmUser | null> {
  const normalized = String(email || "").trim().toLowerCase();
  if (!normalized) return null;
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return db.users.find((u) => u.email.toLowerCase() === normalized) || null;
  }
  const rows = await sbFetchJson<any[]>(
    `crm_users?email=ilike.${encodeURIComponent(normalized)}&limit=1`
  );
  return rows[0] ? mapDbUser(rows[0]) : null;
}

export async function listCrmUsers(filters?: {
  role?: CrmRole;
  activeOnly?: boolean;
}): Promise<CrmUser[]> {
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return db.users
      .filter((u) => (!filters?.role || u.role === filters.role))
      .filter((u) => (!filters?.activeOnly || (u.isActive && !u.revokedAt)))
      .map((u) => ({ ...u, localPasswordHash: undefined }));
  }
  const params: string[] = ["order=full_name.asc"];
  if (filters?.role) params.push(`role=eq.${encodeURIComponent(filters.role)}`);
  if (filters?.activeOnly) params.push("is_active=eq.true", "revoked_at=is.null");
  const rows = await sbFetchJson<any[]>(`crm_users?${params.join("&")}`);
  return rows.map(mapDbUser);
}

/** Local test helper ONLY — persists a test user into isolated local CRM store. */
export function upsertLocalTestUser(user: CrmUser): CrmUser {
  if (!isCrmLocalTestMode()) {
    throw new Error("Local test users can only be written in isolated local test mode.");
  }
  const db = readLocalDb();
  const idx = db.users.findIndex(
    (u) => u.userId === user.userId || u.email.toLowerCase() === user.email.toLowerCase()
  );
  if (idx >= 0) db.users[idx] = user;
  else db.users.push(user);
  writeLocalDb(db);
  return user;
}

export async function revokeCrmUser(
  userId: string,
  reason: string
): Promise<CrmUser | null> {
  const now = new Date().toISOString();
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    const user = db.users.find((u) => u.userId === userId);
    if (!user) return null;
    user.isActive = false;
    user.revokedAt = now;
    user.revocationReason = reason;
    user.updatedAt = now;
    writeLocalDb(db);
    return { ...user, localPasswordHash: undefined };
  }
  const rows = await sbFetchJson<any[]>(
    `crm_users?user_id=eq.${encodeURIComponent(userId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        is_active: false,
        revoked_at: now,
        revocation_reason: reason,
        updated_at: now,
      }),
    },
    { Prefer: "return=representation" }
  );
  return rows[0] ? mapDbUser(rows[0]) : null;
}

// ============================================================================
// 2. Appointments & Immutable Booking History
// ============================================================================

function mapDbAppointment(r: any): AppointmentRecord {
  return {
    appointmentId: r.appointment_id,
    customerReference: r.customer_reference,
    referenceType: r.reference_type as AppointmentReferenceType,
    patientName: r.patient_name,
    caregiverName: r.caregiver_name || undefined,
    caregiverRelationship: r.caregiver_relationship || undefined,
    contactPhone: r.contact_phone,
    contactWhatsapp: r.contact_whatsapp || undefined,
    contactEmail: r.contact_email || undefined,
    programme: r.programme,
    consultationType: r.consultation_type as ConsultationType,
    scheduledStartUtc: r.scheduled_start_utc,
    scheduledEndUtc: r.scheduled_end_utc,
    bookingStatus: r.booking_status as BookingStatus,
    assignedDoctorId: r.assigned_doctor_id,
    assignedDoctorName: r.assigned_doctor_name,
    meetingUrl: r.meeting_url || undefined,
    meetingSource: (r.meeting_source || "NONE") as MeetingSource,
    version: Number(r.version || 1),
    createdById: r.created_by_id,
    createdByName: r.created_by_name,
    updatedById: r.updated_by_id,
    updatedByName: r.updated_by_name,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapDbHistory(r: any): AppointmentHistoryEntry {
  return {
    historyId: r.history_id,
    appointmentId: r.appointment_id,
    action: r.action as AppointmentHistoryAction,
    previousStartUtc: r.previous_start_utc || null,
    newStartUtc: r.new_start_utc || null,
    previousStatus: r.previous_status || null,
    newStatus: r.new_status || null,
    note: r.note || null,
    actorId: r.actor_id,
    actorName: r.actor_name,
    actorRole: r.actor_role,
    createdAt: r.created_at,
  };
}

export async function createAppointment(input: {
  customerReference: string;
  referenceType: AppointmentReferenceType;
  patientName: string;
  caregiverName?: string;
  caregiverRelationship?: string;
  contactPhone: string;
  contactWhatsapp?: string;
  contactEmail?: string;
  programme: string;
  consultationType: ConsultationType;
  scheduledStartUtc: string;
  scheduledEndUtc: string;
  bookingStatus?: BookingStatus;
  assignedDoctorId: string;
  assignedDoctorName: string;
  meetingUrl?: string;
  meetingSource?: MeetingSource;
  actorId: string;
  actorName: string;
  actorRole: string;
  note?: string;
}): Promise<{ appointment: AppointmentRecord; history: AppointmentHistoryEntry }> {
  const now = new Date().toISOString();
  const appointmentId = generatePrefixedId("RID-APT");
  const bookingStatus: BookingStatus = input.bookingStatus || "SCHEDULED";
  const meetingSource: MeetingSource = input.meetingUrl
    ? input.meetingSource || "MANUAL"
    : "NONE";

  const appointment: AppointmentRecord = {
    appointmentId,
    customerReference: sanitizeCrmId(input.customerReference),
    referenceType: input.referenceType,
    patientName: input.patientName.trim(),
    caregiverName: input.caregiverName?.trim() || undefined,
    caregiverRelationship: input.caregiverRelationship?.trim() || undefined,
    contactPhone: input.contactPhone.trim(),
    contactWhatsapp: input.contactWhatsapp?.trim() || undefined,
    contactEmail: input.contactEmail?.trim() || undefined,
    programme: input.programme.trim(),
    consultationType: input.consultationType,
    scheduledStartUtc: new Date(input.scheduledStartUtc).toISOString(),
    scheduledEndUtc: new Date(input.scheduledEndUtc).toISOString(),
    bookingStatus,
    assignedDoctorId: input.assignedDoctorId,
    assignedDoctorName: input.assignedDoctorName,
    meetingUrl: input.meetingUrl?.trim() || undefined,
    meetingSource,
    version: 1,
    createdById: input.actorId,
    createdByName: input.actorName,
    updatedById: input.actorId,
    updatedByName: input.actorName,
    createdAt: now,
    updatedAt: now,
  };

  const history: AppointmentHistoryEntry = {
    historyId: generatePrefixedId("HIS"),
    appointmentId,
    action: bookingStatus === "CONFIRMED" ? "CONFIRMED" : "SCHEDULED",
    previousStartUtc: null,
    newStartUtc: appointment.scheduledStartUtc,
    previousStatus: null,
    newStatus: bookingStatus,
    note: input.note?.trim() || "Appointment created in CRM.",
    actorId: input.actorId,
    actorName: input.actorName,
    actorRole: input.actorRole,
    createdAt: now,
  };

  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    db.appointments.push(appointment);
    db.appointmentHistory.push(history);
    writeLocalDb(db);
    return { appointment, history };
  }

  await sbFetchJson("crm_appointments", {
    method: "POST",
    body: JSON.stringify({
      appointment_id: appointment.appointmentId,
      customer_reference: appointment.customerReference,
      reference_type: appointment.referenceType,
      patient_name: appointment.patientName,
      caregiver_name: appointment.caregiverName || null,
      caregiver_relationship: appointment.caregiverRelationship || null,
      contact_phone: appointment.contactPhone,
      contact_whatsapp: appointment.contactWhatsapp || null,
      contact_email: appointment.contactEmail || null,
      programme: appointment.programme,
      consultation_type: appointment.consultationType,
      scheduled_start_utc: appointment.scheduledStartUtc,
      scheduled_end_utc: appointment.scheduledEndUtc,
      booking_status: appointment.bookingStatus,
      assigned_doctor_id: appointment.assignedDoctorId,
      assigned_doctor_name: appointment.assignedDoctorName,
      meeting_url: appointment.meetingUrl || null,
      meeting_source: appointment.meetingSource,
      version: appointment.version,
      created_by_id: appointment.createdById,
      created_by_name: appointment.createdByName,
      updated_by_id: appointment.updatedById,
      updated_by_name: appointment.updatedByName,
      created_at: appointment.createdAt,
      updated_at: appointment.updatedAt,
    }),
  });

  await sbFetchJson("crm_appointment_history", {
    method: "POST",
    body: JSON.stringify({
      history_id: history.historyId,
      appointment_id: history.appointmentId,
      action: history.action,
      previous_start_utc: history.previousStartUtc,
      new_start_utc: history.newStartUtc,
      previous_status: history.previousStatus,
      new_status: history.newStatus,
      note: history.note,
      actor_id: history.actorId,
      actor_name: history.actorName,
      actor_role: history.actorRole,
      created_at: history.createdAt,
    }),
  });

  return { appointment, history };
}

export async function getAppointmentById(appointmentId: string): Promise<AppointmentRecord | null> {
  const cleanId = sanitizeCrmId(appointmentId);
  if (!cleanId) return null;
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return db.appointments.find((a) => a.appointmentId === cleanId) || null;
  }
  const rows = await sbFetchJson<any[]>(
    `crm_appointments?appointment_id=eq.${encodeURIComponent(cleanId)}&limit=1`
  );
  return rows[0] ? mapDbAppointment(rows[0]) : null;
}

export async function listAppointments(filters?: {
  assignedDoctorId?: string;
  customerReference?: string;
}): Promise<AppointmentRecord[]> {
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return db.appointments
      .filter((a) => !filters?.assignedDoctorId || a.assignedDoctorId === filters.assignedDoctorId)
      .filter((a) => !filters?.customerReference || a.customerReference === filters.customerReference)
      .sort((a, b) => Date.parse(a.scheduledStartUtc) - Date.parse(b.scheduledStartUtc));
  }
  const params: string[] = ["order=scheduled_start_utc.asc"];
  if (filters?.assignedDoctorId) {
    params.push(`assigned_doctor_id=eq.${encodeURIComponent(filters.assignedDoctorId)}`);
  }
  if (filters?.customerReference) {
    params.push(`customer_reference=eq.${encodeURIComponent(sanitizeCrmId(filters.customerReference))}`);
  }
  const rows = await sbFetchJson<any[]>(`crm_appointments?${params.join("&")}`);
  return rows.map(mapDbAppointment);
}

export async function listAppointmentHistory(appointmentId: string): Promise<AppointmentHistoryEntry[]> {
  const cleanId = sanitizeCrmId(appointmentId);
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return db.appointmentHistory
      .filter((h) => h.appointmentId === cleanId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }
  const rows = await sbFetchJson<any[]>(
    `crm_appointment_history?appointment_id=eq.${encodeURIComponent(cleanId)}&order=created_at.desc`
  );
  return rows.map(mapDbHistory);
}

export async function updateAppointmentBooking(input: {
  appointmentId: string;
  expectedVersion?: number;
  action: AppointmentHistoryAction;
  scheduledStartUtc?: string;
  scheduledEndUtc?: string;
  bookingStatus?: BookingStatus;
  assignedDoctorId?: string;
  assignedDoctorName?: string;
  meetingUrl?: string | null;
  meetingSource?: MeetingSource;
  note?: string;
  actorId: string;
  actorName: string;
  actorRole: string;
}): Promise<{
  ok: boolean;
  conflict?: boolean;
  appointment?: AppointmentRecord;
  history?: AppointmentHistoryEntry;
  error?: string;
}> {
  const cleanId = sanitizeCrmId(input.appointmentId);
  const existing = await getAppointmentById(cleanId);
  if (!existing) return { ok: false, error: "Appointment not found." };

  if (
    typeof input.expectedVersion === "number" &&
    existing.version !== input.expectedVersion
  ) {
    return {
      ok: false,
      conflict: true,
      appointment: existing,
      error: "Appointment was modified by another user. Refresh and retry.",
    };
  }

  const now = new Date().toISOString();
  const nextStatus: BookingStatus = input.bookingStatus || existing.bookingStatus;
  const nextStart = input.scheduledStartUtc
    ? new Date(input.scheduledStartUtc).toISOString()
    : existing.scheduledStartUtc;
  const nextEnd = input.scheduledEndUtc
    ? new Date(input.scheduledEndUtc).toISOString()
    : existing.scheduledEndUtc;

  if (Date.parse(nextEnd) <= Date.parse(nextStart)) {
    return { ok: false, error: "Scheduled end time must be after start time." };
  }

  const nextMeetingUrl =
    input.meetingUrl === null
      ? undefined
      : input.meetingUrl !== undefined
      ? input.meetingUrl.trim() || undefined
      : existing.meetingUrl;
  const nextMeetingSource: MeetingSource = nextMeetingUrl
    ? input.meetingSource || (existing.meetingSource === "NONE" ? "MANUAL" : existing.meetingSource)
    : "NONE";

  const updated: AppointmentRecord = {
    ...existing,
    scheduledStartUtc: nextStart,
    scheduledEndUtc: nextEnd,
    bookingStatus: nextStatus,
    assignedDoctorId: input.assignedDoctorId || existing.assignedDoctorId,
    assignedDoctorName: input.assignedDoctorName || existing.assignedDoctorName,
    meetingUrl: nextMeetingUrl,
    meetingSource: nextMeetingSource,
    version: existing.version + 1,
    updatedById: input.actorId,
    updatedByName: input.actorName,
    updatedAt: now,
  };

  const history: AppointmentHistoryEntry = {
    historyId: generatePrefixedId("HIS"),
    appointmentId: cleanId,
    action: input.action,
    previousStartUtc: existing.scheduledStartUtc,
    newStartUtc: updated.scheduledStartUtc,
    previousStatus: existing.bookingStatus,
    newStatus: updated.bookingStatus,
    note: input.note?.trim() || null,
    actorId: input.actorId,
    actorName: input.actorName,
    actorRole: input.actorRole,
    createdAt: now,
  };

  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    const idx = db.appointments.findIndex((a) => a.appointmentId === cleanId);
    if (idx === -1) return { ok: false, error: "Appointment not found." };
    db.appointments[idx] = updated;
    db.appointmentHistory.push(history);
    writeLocalDb(db);
    return { ok: true, appointment: updated, history };
  }

  const patched = await sbFetchJson<any[]>(
    `crm_appointments?appointment_id=eq.${encodeURIComponent(cleanId)}&version=eq.${existing.version}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        scheduled_start_utc: updated.scheduledStartUtc,
        scheduled_end_utc: updated.scheduledEndUtc,
        booking_status: updated.bookingStatus,
        assigned_doctor_id: updated.assignedDoctorId,
        assigned_doctor_name: updated.assignedDoctorName,
        meeting_url: updated.meetingUrl || null,
        meeting_source: updated.meetingSource,
        version: updated.version,
        updated_by_id: updated.updatedById,
        updated_by_name: updated.updatedByName,
        updated_at: updated.updatedAt,
      }),
    },
    { Prefer: "return=representation" }
  );

  if (!patched || patched.length === 0) {
    return {
      ok: false,
      conflict: true,
      error: "Concurrent update detected. Please refresh and retry.",
    };
  }

  await sbFetchJson("crm_appointment_history", {
    method: "POST",
    body: JSON.stringify({
      history_id: history.historyId,
      appointment_id: history.appointmentId,
      action: history.action,
      previous_start_utc: history.previousStartUtc,
      new_start_utc: history.newStartUtc,
      previous_status: history.previousStatus,
      new_status: history.newStatus,
      note: history.note,
      actor_id: history.actorId,
      actor_name: history.actorName,
      actor_role: history.actorRole,
      created_at: history.createdAt,
    }),
  });

  return { ok: true, appointment: mapDbAppointment(patched[0]), history };
}

// ============================================================================
// 3. Versioned Clinical Briefs & Approval History
// ============================================================================

function mapDbBrief(r: any): ClinicalBriefRecord {
  return {
    briefId: r.brief_id,
    appointmentId: r.appointment_id,
    customerReference: r.customer_reference,
    version: Number(r.version),
    status: r.status as ClinicalBriefStatus,
    summary: r.summary,
    keyConcerns: r.key_concerns || undefined,
    caregiverGoals: r.caregiver_goals || undefined,
    clinicalFlags: r.clinical_flags || undefined,
    authorId: r.author_id,
    authorName: r.author_name,
    reviewerId: r.reviewer_id || null,
    reviewerName: r.reviewer_name || null,
    reviewNote: r.review_note || null,
    submittedAt: r.submitted_at || null,
    reviewedAt: r.reviewed_at || null,
    approvedAt: r.approved_at || null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function listBriefsForAppointment(
  appointmentId: string
): Promise<ClinicalBriefRecord[]> {
  const cleanId = sanitizeCrmId(appointmentId);
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return db.briefs
      .filter((b) => b.appointmentId === cleanId)
      .sort((a, b) => b.version - a.version);
  }
  const rows = await sbFetchJson<any[]>(
    `crm_clinical_briefs?appointment_id=eq.${encodeURIComponent(cleanId)}&order=version.desc`
  );
  return rows.map(mapDbBrief);
}

export async function listAllBriefs(filters?: {
  status?: ClinicalBriefStatus;
}): Promise<ClinicalBriefRecord[]> {
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return db.briefs
      .filter((b) => !filters?.status || b.status === filters.status)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  }
  const params: string[] = ["order=updated_at.desc"];
  if (filters?.status) params.push(`status=eq.${encodeURIComponent(filters.status)}`);
  const rows = await sbFetchJson<any[]>(`crm_clinical_briefs?${params.join("&")}`);
  return rows.map(mapDbBrief);
}

export async function getBriefById(briefId: string): Promise<ClinicalBriefRecord | null> {
  const cleanId = sanitizeCrmId(briefId);
  if (!cleanId) return null;
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return db.briefs.find((b) => b.briefId === cleanId) || null;
  }
  const rows = await sbFetchJson<any[]>(
    `crm_clinical_briefs?brief_id=eq.${encodeURIComponent(cleanId)}&limit=1`
  );
  return rows[0] ? mapDbBrief(rows[0]) : null;
}

/**
 * Creates a new draft or revises an existing brief.
 * CRITICAL RULE: If the latest version is APPROVED (or AWAITING_APPROVAL),
 * this ALWAYS inserts a brand-new row (`version + 1`) so approved versions are
 * never silently mutated or replaced.
 */
export async function saveClinicalBriefDraft(input: {
  appointmentId: string;
  customerReference: string;
  summary: string;
  keyConcerns?: string;
  caregiverGoals?: string;
  clinicalFlags?: string;
  submitForApproval?: boolean;
  authorId: string;
  authorName: string;
}): Promise<ClinicalBriefRecord> {
  const cleanAptId = sanitizeCrmId(input.appointmentId);
  const existingVersions = await listBriefsForAppointment(cleanAptId);
  const latest = existingVersions[0];
  const now = new Date().toISOString();
  const targetStatus: ClinicalBriefStatus = input.submitForApproval
    ? "AWAITING_APPROVAL"
    : "DRAFT";

  // Can only edit in-place if the latest version is still an unsubmitted DRAFT or RETURNED_FOR_CORRECTION
  const canUpdateInPlace =
    latest &&
    (latest.status === "DRAFT" || latest.status === "RETURNED_FOR_CORRECTION");

  if (canUpdateInPlace && latest) {
    const updated: ClinicalBriefRecord = {
      ...latest,
      summary: input.summary.trim(),
      keyConcerns: input.keyConcerns?.trim() || undefined,
      caregiverGoals: input.caregiverGoals?.trim() || undefined,
      clinicalFlags: input.clinicalFlags?.trim() || undefined,
      status: targetStatus,
      authorId: input.authorId,
      authorName: input.authorName,
      submittedAt: input.submitForApproval ? now : latest.submittedAt || null,
      updatedAt: now,
    };

    if (isCrmLocalTestMode()) {
      const db = readLocalDb();
      const idx = db.briefs.findIndex((b) => b.briefId === latest.briefId);
      db.briefs[idx] = updated;
      writeLocalDb(db);
      return updated;
    }

    const rows = await sbFetchJson<any[]>(
      `crm_clinical_briefs?brief_id=eq.${encodeURIComponent(latest.briefId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          summary: updated.summary,
          key_concerns: updated.keyConcerns || null,
          caregiver_goals: updated.caregiverGoals || null,
          clinical_flags: updated.clinicalFlags || null,
          status: updated.status,
          author_id: updated.authorId,
          author_name: updated.authorName,
          submitted_at: updated.submittedAt,
          updated_at: updated.updatedAt,
        }),
      },
      { Prefer: "return=representation" }
    );
    return mapDbBrief(rows[0]);
  }

  // Otherwise insert a brand-new immutable version (version + 1)
  const nextVersion = latest ? latest.version + 1 : 1;
  const created: ClinicalBriefRecord = {
    briefId: generatePrefixedId("RID-BRF"),
    appointmentId: cleanAptId,
    customerReference: sanitizeCrmId(input.customerReference),
    version: nextVersion,
    status: targetStatus,
    summary: input.summary.trim(),
    keyConcerns: input.keyConcerns?.trim() || undefined,
    caregiverGoals: input.caregiverGoals?.trim() || undefined,
    clinicalFlags: input.clinicalFlags?.trim() || undefined,
    authorId: input.authorId,
    authorName: input.authorName,
    reviewerId: null,
    reviewerName: null,
    reviewNote: null,
    submittedAt: input.submitForApproval ? now : null,
    reviewedAt: null,
    approvedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    db.briefs.push(created);
    writeLocalDb(db);
    return created;
  }

  const rows = await sbFetchJson<any[]>(
    "crm_clinical_briefs",
    {
      method: "POST",
      body: JSON.stringify({
        brief_id: created.briefId,
        appointment_id: created.appointmentId,
        customer_reference: created.customerReference,
        version: created.version,
        status: created.status,
        summary: created.summary,
        key_concerns: created.keyConcerns || null,
        caregiver_goals: created.caregiverGoals || null,
        clinical_flags: created.clinicalFlags || null,
        author_id: created.authorId,
        author_name: created.authorName,
        submitted_at: created.submittedAt,
        created_at: created.createdAt,
        updated_at: created.updatedAt,
      }),
    },
    { Prefer: "return=representation" }
  );
  return mapDbBrief(rows[0]);
}

export async function reviewClinicalBrief(input: {
  briefId: string;
  decision: "APPROVED" | "RETURNED_FOR_CORRECTION";
  reviewNote?: string;
  reviewerId: string;
  reviewerName: string;
}): Promise<{ ok: boolean; brief?: ClinicalBriefRecord; error?: string }> {
  const existing = await getBriefById(input.briefId);
  if (!existing) return { ok: false, error: "Clinical brief not found." };
  if (existing.status !== "AWAITING_APPROVAL") {
    return {
      ok: false,
      error: `Only briefs in AWAITING_APPROVAL can be reviewed (current status: ${existing.status}).`,
    };
  }
  if (input.decision === "RETURNED_FOR_CORRECTION" && !input.reviewNote?.trim()) {
    return {
      ok: false,
      error: "A review note explaining required corrections is mandatory when returning a brief.",
    };
  }

  const now = new Date().toISOString();
  const updated: ClinicalBriefRecord = {
    ...existing,
    status: input.decision,
    reviewerId: input.reviewerId,
    reviewerName: input.reviewerName,
    reviewNote: input.reviewNote?.trim() || null,
    reviewedAt: now,
    approvedAt: input.decision === "APPROVED" ? now : existing.approvedAt || null,
    updatedAt: now,
  };

  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    const idx = db.briefs.findIndex((b) => b.briefId === existing.briefId);
    db.briefs[idx] = updated;
    writeLocalDb(db);
    return { ok: true, brief: updated };
  }

  const rows = await sbFetchJson<any[]>(
    `crm_clinical_briefs?brief_id=eq.${encodeURIComponent(existing.briefId)}&status=eq.AWAITING_APPROVAL`,
    {
      method: "PATCH",
      body: JSON.stringify({
        status: updated.status,
        reviewer_id: updated.reviewerId,
        reviewer_name: updated.reviewerName,
        review_note: updated.reviewNote,
        reviewed_at: updated.reviewedAt,
        approved_at: updated.approvedAt,
        updated_at: updated.updatedAt,
      }),
    },
    { Prefer: "return=representation" }
  );
  if (!rows || !rows[0]) {
    return { ok: false, error: "Brief status changed before review completed." };
  }
  return { ok: true, brief: mapDbBrief(rows[0]) };
}

// ============================================================================
// 4. Consultation Outcomes & Private Clinical Notes (Strictly Separate from Booking Status)
// ============================================================================

function mapDbOutcome(r: any): ConsultationOutcomeRecord {
  return {
    outcomeId: r.outcome_id,
    appointmentId: r.appointment_id,
    customerReference: r.customer_reference,
    outcome: r.outcome as ConsultationOutcomeValue,
    updatedById: r.updated_by_id,
    updatedByName: r.updated_by_name,
    recordedAt: r.recorded_at,
  };
}

function mapDbPrivateNote(r: any): PrivateClinicalNoteRecord {
  return {
    noteId: r.note_id,
    appointmentId: r.appointment_id,
    outcomeId: r.outcome_id || null,
    customerReference: r.customer_reference,
    noteBody: r.note_body,
    authorId: r.author_id,
    authorName: r.author_name,
    createdAt: r.created_at,
  };
}

export async function recordConsultationOutcome(input: {
  appointmentId: string;
  customerReference: string;
  outcome: ConsultationOutcomeValue;
  privateNote?: string;
  doctorId: string;
  doctorName: string;
}): Promise<{
  outcomeRecord: ConsultationOutcomeRecord;
  privateNoteRecord?: PrivateClinicalNoteRecord;
}> {
  const now = new Date().toISOString();
  const outcomeRecord: ConsultationOutcomeRecord = {
    outcomeId: generatePrefixedId("RID-OUT"),
    appointmentId: sanitizeCrmId(input.appointmentId),
    customerReference: sanitizeCrmId(input.customerReference),
    outcome: input.outcome,
    updatedById: input.doctorId,
    updatedByName: input.doctorName,
    recordedAt: now,
  };

  let privateNoteRecord: PrivateClinicalNoteRecord | undefined;
  if (input.privateNote && input.privateNote.trim().length > 0) {
    privateNoteRecord = {
      noteId: generatePrefixedId("RID-NOT"),
      appointmentId: outcomeRecord.appointmentId,
      outcomeId: outcomeRecord.outcomeId,
      customerReference: outcomeRecord.customerReference,
      noteBody: input.privateNote.trim(),
      authorId: input.doctorId,
      authorName: input.doctorName,
      createdAt: now,
    };
  }

  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    db.outcomes.push(outcomeRecord);
    if (privateNoteRecord) db.privateNotes.push(privateNoteRecord);
    writeLocalDb(db);
    return { outcomeRecord, privateNoteRecord };
  }

  await sbFetchJson("crm_consultation_outcomes", {
    method: "POST",
    body: JSON.stringify({
      outcome_id: outcomeRecord.outcomeId,
      appointment_id: outcomeRecord.appointmentId,
      customer_reference: outcomeRecord.customerReference,
      outcome: outcomeRecord.outcome,
      updated_by_id: outcomeRecord.updatedById,
      updated_by_name: outcomeRecord.updatedByName,
      recorded_at: outcomeRecord.recordedAt,
    }),
  });

  if (privateNoteRecord) {
    await sbFetchJson("crm_private_clinical_notes", {
      method: "POST",
      body: JSON.stringify({
        note_id: privateNoteRecord.noteId,
        appointment_id: privateNoteRecord.appointmentId,
        outcome_id: privateNoteRecord.outcomeId,
        customer_reference: privateNoteRecord.customerReference,
        note_body: privateNoteRecord.noteBody,
        author_id: privateNoteRecord.authorId,
        author_name: privateNoteRecord.authorName,
        created_at: privateNoteRecord.createdAt,
      }),
    });
  }

  return { outcomeRecord, privateNoteRecord };
}

export async function listOutcomesForAppointment(
  appointmentId: string
): Promise<ConsultationOutcomeRecord[]> {
  const cleanId = sanitizeCrmId(appointmentId);
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return db.outcomes
      .filter((o) => o.appointmentId === cleanId)
      .sort((a, b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt));
  }
  const rows = await sbFetchJson<any[]>(
    `crm_consultation_outcomes?appointment_id=eq.${encodeURIComponent(cleanId)}&order=recorded_at.desc`
  );
  return rows.map(mapDbOutcome);
}

export async function listPrivateNotesForAppointment(
  appointmentId: string
): Promise<PrivateClinicalNoteRecord[]> {
  const cleanId = sanitizeCrmId(appointmentId);
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return db.privateNotes
      .filter((n) => n.appointmentId === cleanId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }
  const rows = await sbFetchJson<any[]>(
    `crm_private_clinical_notes?appointment_id=eq.${encodeURIComponent(cleanId)}&order=created_at.desc`
  );
  return rows.map(mapDbPrivateNote);
}

// ============================================================================
// 5. Staff Accountability & Administrative Follow-Up Tasks
// ============================================================================

function mapDbTask(r: any): FollowUpTaskRecord {
  return {
    taskId: r.task_id,
    customerReference: r.customer_reference,
    appointmentId: r.appointment_id,
    instruction: r.instruction,
    assignedStaffId: r.assigned_staff_id,
    assignedStaffName: r.assigned_staff_name,
    createdById: r.created_by_id,
    createdByName: r.created_by_name,
    assignedAt: r.assigned_at,
    dueDateUtc: r.due_date_utc,
    priority: r.priority as FollowUpPriority,
    status: r.status as FollowUpStatus,
    completionNote: r.completion_note || null,
    completedAt: r.completed_at || null,
    completedById: r.completed_by_id || null,
    completedByName: r.completed_by_name || null,
    updatedAt: r.updated_at,
  };
}

function mapDbTaskAudit(r: any): FollowUpTaskAuditEntry {
  return {
    auditId: r.audit_id,
    taskId: r.task_id,
    action: r.action,
    previousStatus: r.previous_status || null,
    newStatus: r.new_status || null,
    note: r.note || null,
    actorId: r.actor_id,
    actorName: r.actor_name,
    actorRole: r.actor_role,
    createdAt: r.created_at,
  };
}

export async function createFollowUpTask(input: {
  customerReference: string;
  appointmentId: string;
  instruction: string;
  assignedStaffId: string;
  assignedStaffName: string;
  dueDateUtc: string;
  priority: FollowUpPriority;
  actorId: string;
  actorName: string;
  actorRole: string;
}): Promise<{ task: FollowUpTaskRecord; audit: FollowUpTaskAuditEntry }> {
  const now = new Date().toISOString();
  const task: FollowUpTaskRecord = {
    taskId: generatePrefixedId("RID-TSK"),
    customerReference: sanitizeCrmId(input.customerReference),
    appointmentId: sanitizeCrmId(input.appointmentId),
    instruction: input.instruction.trim(),
    assignedStaffId: input.assignedStaffId,
    assignedStaffName: input.assignedStaffName,
    createdById: input.actorId,
    createdByName: input.actorName,
    assignedAt: now,
    dueDateUtc: new Date(input.dueDateUtc).toISOString(),
    priority: input.priority,
    status: "PENDING",
    completionNote: null,
    completedAt: null,
    completedById: null,
    completedByName: null,
    updatedAt: now,
  };

  const audit: FollowUpTaskAuditEntry = {
    auditId: generatePrefixedId("TAUD"),
    taskId: task.taskId,
    action: "CREATED",
    previousStatus: null,
    newStatus: "PENDING",
    note: `Assigned to ${task.assignedStaffName} (${task.priority}).`,
    actorId: input.actorId,
    actorName: input.actorName,
    actorRole: input.actorRole,
    createdAt: now,
  };

  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    db.followUpTasks.push(task);
    db.followUpTaskAudit.push(audit);
    writeLocalDb(db);
    return { task, audit };
  }

  await sbFetchJson("crm_followup_tasks", {
    method: "POST",
    body: JSON.stringify({
      task_id: task.taskId,
      customer_reference: task.customerReference,
      appointment_id: task.appointmentId,
      instruction: task.instruction,
      assigned_staff_id: task.assignedStaffId,
      assigned_staff_name: task.assignedStaffName,
      created_by_id: task.createdById,
      created_by_name: task.createdByName,
      assigned_at: task.assignedAt,
      due_date_utc: task.dueDateUtc,
      priority: task.priority,
      status: task.status,
      updated_at: task.updatedAt,
    }),
  });

  await sbFetchJson("crm_followup_task_audit", {
    method: "POST",
    body: JSON.stringify({
      audit_id: audit.auditId,
      task_id: audit.taskId,
      action: audit.action,
      previous_status: audit.previousStatus,
      new_status: audit.newStatus,
      note: audit.note,
      actor_id: audit.actorId,
      actor_name: audit.actorName,
      actor_role: audit.actorRole,
      created_at: audit.createdAt,
    }),
  });

  return { task, audit };
}

export async function getFollowUpTaskById(taskId: string): Promise<FollowUpTaskRecord | null> {
  const cleanId = sanitizeCrmId(taskId);
  if (!cleanId) return null;
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return db.followUpTasks.find((t) => t.taskId === cleanId) || null;
  }
  const rows = await sbFetchJson<any[]>(
    `crm_followup_tasks?task_id=eq.${encodeURIComponent(cleanId)}&limit=1`
  );
  return rows[0] ? mapDbTask(rows[0]) : null;
}

export async function listFollowUpTasks(filters?: {
  assignedStaffId?: string;
  createdById?: string;
  appointmentId?: string;
}): Promise<FollowUpTaskRecord[]> {
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return db.followUpTasks
      .filter((t) => !filters?.assignedStaffId || t.assignedStaffId === filters.assignedStaffId)
      .filter((t) => !filters?.createdById || t.createdById === filters.createdById)
      .filter((t) => !filters?.appointmentId || t.appointmentId === filters.appointmentId)
      .sort((a, b) => Date.parse(a.dueDateUtc) - Date.parse(b.dueDateUtc));
  }
  const params: string[] = ["order=due_date_utc.asc"];
  if (filters?.assignedStaffId) {
    params.push(`assigned_staff_id=eq.${encodeURIComponent(filters.assignedStaffId)}`);
  }
  if (filters?.createdById) {
    params.push(`created_by_id=eq.${encodeURIComponent(filters.createdById)}`);
  }
  if (filters?.appointmentId) {
    params.push(`appointment_id=eq.${encodeURIComponent(sanitizeCrmId(filters.appointmentId))}`);
  }
  const rows = await sbFetchJson<any[]>(`crm_followup_tasks?${params.join("&")}`);
  return rows.map(mapDbTask);
}

export async function listFollowUpTaskAudit(taskId: string): Promise<FollowUpTaskAuditEntry[]> {
  const cleanId = sanitizeCrmId(taskId);
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return db.followUpTaskAudit
      .filter((a) => a.taskId === cleanId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }
  const rows = await sbFetchJson<any[]>(
    `crm_followup_task_audit?task_id=eq.${encodeURIComponent(cleanId)}&order=created_at.desc`
  );
  return rows.map(mapDbTaskAudit);
}

export async function updateFollowUpTaskStatus(input: {
  taskId: string;
  status: FollowUpStatus;
  completionNote?: string;
  actorId: string;
  actorName: string;
  actorRole: string;
}): Promise<{ ok: boolean; task?: FollowUpTaskRecord; audit?: FollowUpTaskAuditEntry; error?: string }> {
  const existing = await getFollowUpTaskById(input.taskId);
  if (!existing) return { ok: false, error: "Follow-up task not found." };

  if (input.status === "COMPLETED" && (!input.completionNote || !input.completionNote.trim())) {
    return { ok: false, error: "A completion note is required when marking a task Completed." };
  }

  const now = new Date().toISOString();
  const updated: FollowUpTaskRecord = {
    ...existing,
    status: input.status,
    completionNote:
      input.completionNote?.trim() || existing.completionNote || null,
    completedAt: input.status === "COMPLETED" ? now : existing.completedAt || null,
    completedById: input.status === "COMPLETED" ? input.actorId : existing.completedById || null,
    completedByName:
      input.status === "COMPLETED" ? input.actorName : existing.completedByName || null,
    updatedAt: now,
  };

  const audit: FollowUpTaskAuditEntry = {
    auditId: generatePrefixedId("TAUD"),
    taskId: existing.taskId,
    action: input.status === "COMPLETED" ? "COMPLETED" : "STATUS_CHANGED",
    previousStatus: existing.status,
    newStatus: input.status,
    note: input.completionNote?.trim() || null,
    actorId: input.actorId,
    actorName: input.actorName,
    actorRole: input.actorRole,
    createdAt: now,
  };

  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    const idx = db.followUpTasks.findIndex((t) => t.taskId === existing.taskId);
    db.followUpTasks[idx] = updated;
    db.followUpTaskAudit.push(audit);
    writeLocalDb(db);
    return { ok: true, task: updated, audit };
  }

  const rows = await sbFetchJson<any[]>(
    `crm_followup_tasks?task_id=eq.${encodeURIComponent(existing.taskId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        status: updated.status,
        completion_note: updated.completionNote,
        completed_at: updated.completedAt,
        completed_by_id: updated.completedById,
        completed_by_name: updated.completedByName,
        updated_at: updated.updatedAt,
      }),
    },
    { Prefer: "return=representation" }
  );

  await sbFetchJson("crm_followup_task_audit", {
    method: "POST",
    body: JSON.stringify({
      audit_id: audit.auditId,
      task_id: audit.taskId,
      action: audit.action,
      previous_status: audit.previousStatus,
      new_status: audit.newStatus,
      note: audit.note,
      actor_id: audit.actorId,
      actor_name: audit.actorName,
      actor_role: audit.actorRole,
      created_at: audit.createdAt,
    }),
  });

  return { ok: true, task: mapDbTask(rows[0]), audit };
}

// ============================================================================
// 6. Calendar Sync Metadata Storage
// ============================================================================

function mapDbCalendarSync(r: any): CalendarSyncRecord {
  return {
    syncId: r.sync_id,
    appointmentId: r.appointment_id || null,
    calendarId: r.calendar_id,
    googleEventId: r.google_event_id || null,
    recurringEventId: r.recurring_event_id || null,
    originalStartTimeUtc: r.original_start_time_utc || null,
    syncStatus: r.sync_status,
    idempotencyKey: r.idempotency_key,
    lastSyncError: r.last_sync_error || null,
    lastSyncedAt: r.last_synced_at || null,
    rawExternalSummary: r.raw_external_summary || null,
    updatedAt: r.updated_at,
  };
}

export async function getCalendarSyncByAppointment(
  appointmentId: string
): Promise<CalendarSyncRecord | null> {
  const cleanId = sanitizeCrmId(appointmentId);
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return db.calendarSync.find((c) => c.appointmentId === cleanId) || null;
  }
  const rows = await sbFetchJson<any[]>(
    `crm_calendar_sync?appointment_id=eq.${encodeURIComponent(cleanId)}&limit=1`
  );
  return rows[0] ? mapDbCalendarSync(rows[0]) : null;
}

export async function listCalendarSyncRecords(): Promise<CalendarSyncRecord[]> {
  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    return [...db.calendarSync].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  }
  const rows = await sbFetchJson<any[]>("crm_calendar_sync?order=updated_at.desc");
  return rows.map(mapDbCalendarSync);
}

export async function upsertCalendarSyncRecord(
  record: Omit<CalendarSyncRecord, "syncId" | "updatedAt"> & { syncId?: string }
): Promise<CalendarSyncRecord> {
  const now = new Date().toISOString();
  const full: CalendarSyncRecord = {
    syncId: record.syncId || generatePrefixedId("CSYNC"),
    appointmentId: record.appointmentId ? sanitizeCrmId(record.appointmentId) : null,
    calendarId: record.calendarId,
    googleEventId: record.googleEventId || null,
    recurringEventId: record.recurringEventId || null,
    originalStartTimeUtc: record.originalStartTimeUtc || null,
    syncStatus: record.syncStatus,
    idempotencyKey: record.idempotencyKey,
    lastSyncError: record.lastSyncError || null,
    lastSyncedAt: record.lastSyncedAt || null,
    rawExternalSummary: record.rawExternalSummary || null,
    updatedAt: now,
  };

  if (isCrmLocalTestMode()) {
    const db = readLocalDb();
    const idx = db.calendarSync.findIndex(
      (c) =>
        (full.appointmentId && c.appointmentId === full.appointmentId) ||
        c.idempotencyKey === full.idempotencyKey
    );
    if (idx >= 0) {
      db.calendarSync[idx] = { ...full, syncId: db.calendarSync[idx].syncId };
      writeLocalDb(db);
      return db.calendarSync[idx];
    }
    db.calendarSync.push(full);
    writeLocalDb(db);
    return full;
  }

  const rows = await sbFetchJson<any[]>(
    "crm_calendar_sync?on_conflict=idempotency_key",
    {
      method: "POST",
      body: JSON.stringify({
        sync_id: full.syncId,
        appointment_id: full.appointmentId,
        calendar_id: full.calendarId,
        google_event_id: full.googleEventId,
        recurring_event_id: full.recurringEventId,
        original_start_time_utc: full.originalStartTimeUtc,
        sync_status: full.syncStatus,
        idempotency_key: full.idempotencyKey,
        last_sync_error: full.lastSyncError,
        last_synced_at: full.lastSyncedAt,
        raw_external_summary: full.rawExternalSummary,
        updated_at: full.updatedAt,
      }),
    },
    { Prefer: "resolution=merge-duplicates,return=representation" }
  );
  return mapDbCalendarSync(rows[0]);
}
