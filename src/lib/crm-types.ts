/**
 * Shared types and Africa/Lagos timezone utilities for RIDOH Integrated Doctor's Portal,
 * Role-Based Access Control (RBAC), Appointment Management, Clinical Briefs,
 * Consultation Outcomes, Private Clinical Notes, Follow-Up Tasks, and Calendar Sync.
 */

export type CrmRole =
  | "DOCTOR"
  | "CLINICAL_COORDINATOR"
  | "ADMIN_STAFF"
  | "MANAGEMENT";

export type AuthMode =
  | "SUPABASE_AUTH"
  | "LOCAL_TEST_AUTH"
  | "LEGACY_SHARED_TOKEN";

export interface CrmUser {
  userId: string;
  email: string;
  fullName: string;
  role: CrmRole;
  canApproveBriefs: boolean;
  isActive: boolean;
  revokedAt?: string | null;
  revocationReason?: string | null;
  createdAt: string;
  updatedAt: string;
  /** Used ONLY in isolated local test mode (scrypt hash); never stored in Supabase crm_users. */
  localPasswordHash?: string;
  /** SHA-256 hash of an individual per-staff personal access token code (revocable per user). */
  personalAccessTokenHash?: string | null;
}

export interface AuthenticatedCrmActor {
  userId: string;
  email: string;
  fullName: string;
  role: CrmRole;
  canApproveBriefs: boolean;
  authMode: AuthMode;
}

export type AppointmentReferenceType = "CLINICAL_INTAKE" | "GENERAL_ENQUIRY";
export type ConsultationType = "Physical" | "Online";
export type BookingStatus = "SCHEDULED" | "CONFIRMED" | "RESCHEDULED" | "CANCELLED";
export type MeetingSource = "NONE" | "MANUAL" | "GOOGLE_CALENDAR";

export interface AppointmentRecord {
  appointmentId: string;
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
  bookingStatus: BookingStatus;
  assignedDoctorId: string;
  assignedDoctorName: string;
  meetingUrl?: string;
  meetingSource: MeetingSource;
  version: number;
  createdById: string;
  createdByName: string;
  updatedById: string;
  updatedByName: string;
  createdAt: string;
  updatedAt: string;
}

export type AppointmentHistoryAction =
  | "SCHEDULED"
  | "CONFIRMED"
  | "RESCHEDULED"
  | "CANCELLED"
  | "DOCTOR_REASSIGNED"
  | "MEET_LINK_UPDATED";

export interface AppointmentHistoryEntry {
  historyId: string;
  appointmentId: string;
  action: AppointmentHistoryAction;
  previousStartUtc?: string | null;
  newStartUtc?: string | null;
  previousStatus?: string | null;
  newStatus?: string | null;
  note?: string | null;
  actorId: string;
  actorName: string;
  actorRole: string;
  createdAt: string;
}

export type ClinicalBriefStatus =
  | "DRAFT"
  | "AWAITING_APPROVAL"
  | "APPROVED"
  | "RETURNED_FOR_CORRECTION";

export interface ClinicalBriefRecord {
  briefId: string;
  appointmentId: string;
  customerReference: string;
  version: number;
  status: ClinicalBriefStatus;
  summary: string;
  keyConcerns?: string;
  caregiverGoals?: string;
  clinicalFlags?: string;
  authorId: string;
  authorName: string;
  reviewerId?: string | null;
  reviewerName?: string | null;
  reviewNote?: string | null;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  approvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ConsultationOutcomeValue =
  | "COMPLETED"
  | "NO_ANSWER"
  | "FOLLOW_UP_NEEDED";

export interface ConsultationOutcomeRecord {
  outcomeId: string;
  appointmentId: string;
  customerReference: string;
  outcome: ConsultationOutcomeValue;
  updatedById: string;
  updatedByName: string;
  recordedAt: string;
}

export interface PrivateClinicalNoteRecord {
  noteId: string;
  appointmentId: string;
  outcomeId?: string | null;
  customerReference: string;
  noteBody: string;
  authorId: string;
  authorName: string;
  createdAt: string;
}

export type FollowUpPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type FollowUpStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED";

export interface FollowUpTaskRecord {
  taskId: string;
  customerReference: string;
  appointmentId: string;
  instruction: string;
  assignedStaffId: string;
  assignedStaffName: string;
  createdById: string;
  createdByName: string;
  assignedAt: string;
  dueDateUtc: string;
  priority: FollowUpPriority;
  status: FollowUpStatus;
  completionNote?: string | null;
  completedAt?: string | null;
  completedById?: string | null;
  completedByName?: string | null;
  updatedAt: string;
}

export interface FollowUpTaskAuditEntry {
  auditId: string;
  taskId: string;
  action: "CREATED" | "STATUS_CHANGED" | "REASSIGNED" | "COMPLETED";
  previousStatus?: string | null;
  newStatus?: string | null;
  note?: string | null;
  actorId: string;
  actorName: string;
  actorRole: string;
  createdAt: string;
}

export type CalendarSyncStatus =
  | "NOT_SYNCED"
  | "SIMULATED"
  | "SYNCED"
  | "ERROR"
  | "NEEDS_RECONCILIATION";

export interface CalendarSyncRecord {
  syncId: string;
  appointmentId?: string | null;
  calendarId: string;
  googleEventId?: string | null;
  recurringEventId?: string | null;
  originalStartTimeUtc?: string | null;
  syncStatus: CalendarSyncStatus;
  idempotencyKey: string;
  lastSyncError?: string | null;
  lastSyncedAt?: string | null;
  rawExternalSummary?: string | null;
  updatedAt: string;
}

// ============================================================================
// Africa/Lagos Timezone & Action Link Helpers
// ============================================================================

export const LAGOS_TIMEZONE = "Africa/Lagos";

/** Returns YYYY-MM-DD in Africa/Lagos (WAT, UTC+1). */
export function getLagosDateKey(dateOrIso: Date | string): string {
  const date = typeof dateOrIso === "string" ? new Date(dateOrIso) : dateOrIso;
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: LAGOS_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value || "0000";
  const month = parts.find((p) => p.type === "month")?.value || "01";
  const day = parts.find((p) => p.type === "day")?.value || "01";
  return `${year}-${month}-${day}`;
}

/** Formats a UTC ISO timestamp for Africa/Lagos display (e.g., "Sun, 06 Dec 2026, 10:30 WAT"). */
export function formatLagosDateTime(isoUtc: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return isoUtc;
  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: LAGOS_TIMEZONE,
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return `${formatted} WAT`;
}

/** Formats only the time window in Africa/Lagos (e.g., "10:00 – 10:45 WAT"). */
export function formatLagosTimeRange(startUtc: string, endUtc: string): string {
  const start = new Date(startUtc);
  const end = new Date(endUtc);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "";
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: LAGOS_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${fmt.format(start)} – ${fmt.format(end)} WAT`;
}

export type ScheduleBucket = "TODAY" | "UPCOMING" | "PAST";

/**
 * Classifies an appointment into TODAY, UPCOMING, or PAST using Africa/Lagos calendar day.
 * Never alters booking_status or consultation outcome.
 */
export function classifyAppointmentBucket(
  scheduledStartUtc: string,
  now: Date = new Date()
): ScheduleBucket {
  const aptKey = getLagosDateKey(scheduledStartUtc);
  const todayKey = getLagosDateKey(now);
  if (!aptKey || !todayKey) return "UPCOMING";
  if (aptKey === todayKey) return "TODAY";
  return aptKey > todayKey ? "UPCOMING" : "PAST";
}

export function isFollowUpOverdue(
  task: Pick<FollowUpTaskRecord, "status" | "dueDateUtc">,
  now: Date = new Date()
): boolean {
  if (task.status === "COMPLETED") return false;
  const dueMs = Date.parse(task.dueDateUtc);
  if (Number.isNaN(dueMs)) return false;
  return dueMs < now.getTime();
}

export function buildTelHref(phone?: string | null): string | null {
  if (!phone) return null;
  const cleaned = phone.replace(/[^\d+]/g, "");
  if (cleaned.length < 8) return null;
  return `tel:${cleaned}`;
}

export function buildWhatsAppHref(phone?: string | null): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `234${digits.slice(1)}`;
  }
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}`;
}

export function isValidMeetingUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}
