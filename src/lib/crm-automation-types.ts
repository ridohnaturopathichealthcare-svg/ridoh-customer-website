// ============================================================================
// RIDOH CRM — Unified Customer/Patient Journey, Automation & Accountability Types
// ============================================================================

export type ContactType = "PARENT" | "GUARDIAN" | "CAREGIVER" | "ADULT_PATIENT" | "ENQUIRER";

export type CaregiverRelationship =
  | "MOTHER"
  | "FATHER"
  | "GUARDIAN"
  | "AUTHORIZED_CAREGIVER"
  | "SELF";

export interface CommunicationPreferences {
  emailOptIn: boolean;
  whatsappOptIn: boolean;
  smsOptIn: boolean;
  callOptIn: boolean;
  preferredChannel: "WHATSAPP" | "EMAIL" | "PHONE" | "SMS";
  consentRecordedAt?: string | null;
}

export interface CrmContactRecord {
  contactId: string;
  fullName: string;
  phoneE164?: string | null;
  whatsappE164?: string | null;
  email?: string | null;
  location?: string | null;
  contactType: ContactType;
  communicationPreferences: CommunicationPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface CrmPatientRecord {
  patientId: string;
  patientCode: string;
  fullName: string;
  dateOfBirth?: string | null;
  ageLabel?: string | null;
  isAdultSelfRegistered: boolean;
  primaryContactId?: string | null;
  clinicalNotesRestricted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CrmPatientCaregiverLink {
  linkId: string;
  patientId: string;
  contactId: string;
  relationship: CaregiverRelationship;
  isPrimary: boolean;
  canReceiveClinicalUpdates: boolean;
  canReceiveReminders: boolean;
  authorizedBy?: string | null;
  authorizedAt: string;
  revokedAt?: string | null;
}

export type RecordLinkReferenceType =
  | "ENQUIRY"
  | "CLINICAL_INTAKE"
  | "APPOINTMENT"
  | "PAYMENT"
  | "DIRECT_CALENDAR_BOOKING";

export type ReconciliationStatus =
  | "LINKED"
  | "PENDING_RECONCILIATION"
  | "DUPLICATE_FLAGGED"
  | "RESOLVED";

export interface CrmRecordLink {
  linkId: string;
  patientId?: string | null;
  contactId?: string | null;
  referenceType: RecordLinkReferenceType;
  referenceId: string;
  reconciliationStatus: ReconciliationStatus;
  linkedById?: string | null;
  linkedByName?: string | null;
  linkedAt: string;
  notes?: string | null;
}

export interface CrmDuplicateReconciliationItem {
  reconciliationId: string;
  entityType: "CONTACT" | "PATIENT";
  sourceEntityId: string;
  candidateEntityId: string;
  matchReason: string;
  status: "OPEN" | "CONFIRMED_DISTINCT" | "MERGED_BY_STAFF" | "DISMISSED";
  reviewedById?: string | null;
  reviewedByName?: string | null;
  reviewedAt?: string | null;
  resolutionNote?: string | null;
  createdAt: string;
}

export type ServicePathway =
  | "AUTISM_CARE"
  | "CORE_HOLISTIC"
  | "GENERAL_CONSULTATION"
  | "OTHER";

export type AutismSupportPhase =
  | "NONE"
  | "PHASE_1_FOUNDATION"
  | "PHASE_2_TARGETED"
  | "PHASE_3_INTEGRATION";

export type JourneyStage =
  | "NEW_ENQUIRY"
  | "CUSTOMER_CONTACTED"
  | "ASSESSMENT_PENDING"
  | "ASSESSMENT_RECEIVED"
  | "PAYMENT_PENDING"
  | "PAYMENT_VERIFIED"
  | "APPOINTMENT_PENDING"
  | "APPOINTMENT_CONFIRMED"
  | "CONSULTATION_COMPLETED"
  | "ACTIVE_CARE_PROGRAMME"
  | "FOLLOW_UP_REQUIRED"
  | "REVIEW_AND_MAINTENANCE"
  | "CLOSED_OR_INACTIVE";

export interface CrmJourneyRecord {
  journeyId: string;
  patientId?: string | null;
  contactId?: string | null;
  servicePathway: ServicePathway;
  programmeName: string;
  autismPhase: AutismSupportPhase;
  overallStage: JourneyStage;
  assessmentStatus: "NOT_REQUIRED" | "PENDING" | "RECEIVED" | "REVIEWED";
  paymentStatus: "NOT_APPLICABLE" | "PENDING" | "VERIFIED" | "REJECTED";
  appointmentStatus:
    | "NOT_SCHEDULED"
    | "PENDING"
    | "CONFIRMED"
    | "RESCHEDULED"
    | "CANCELLED"
    | "COMPLETED";
  consultationStatus: "NOT_STARTED" | "COMPLETED" | "NO_ANSWER" | "FOLLOW_UP_NEEDED";
  programmeStatus: "INACTIVE" | "ACTIVE" | "REVIEW_AND_MAINTENANCE" | "COMPLETED" | "PAUSED";
  followupStatus: "NONE" | "PENDING" | "OVERDUE" | "COMPLETED";
  assignedStaffId?: string | null;
  assignedStaffName?: string | null;
  nextReviewDateUtc?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CrmPaymentRecord {
  paymentId: string;
  paymentReference: string;
  patientId?: string | null;
  contactId?: string | null;
  journeyId?: string | null;
  appointmentId?: string | null;
  amountMinor?: number | null;
  currency: string;
  status: "PENDING" | "VERIFIED" | "REJECTED" | "REFUNDED";
  evidenceReference?: string | null;
  verifiedById?: string | null;
  verifiedByName?: string | null;
  verifiedAt?: string | null;
  auditNote?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ActivityActorType = "SYSTEM_AUTOMATION" | "STAFF" | "CLINICIAN" | "CUSTOMER";
export type ActivityVisibility = "OPERATIONAL" | "CLINICAL_ONLY";

export interface CrmActivityTimelineEntry {
  eventId: string;
  patientId?: string | null;
  contactId?: string | null;
  journeyId?: string | null;
  referenceId?: string | null;
  actorType: ActivityActorType;
  actorId?: string | null;
  actorName: string;
  eventType: string;
  visibility: ActivityVisibility;
  summary: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

// ============================================================================
// DURABLE AUTOMATION ENGINE, REMINDERS & CONFIG
// ============================================================================

export type AutomationTriggerEvent =
  | "ENQUIRY_CREATED"
  | "ASSESSMENT_SUBMITTED"
  | "STAFF_ASSIGNED"
  | "PAYMENT_VERIFIED"
  | "APPOINTMENT_CONFIRMED"
  | "APPOINTMENT_RESCHEDULED"
  | "APPOINTMENT_CANCELLED"
  | "BRIEF_SUBMITTED"
  | "BRIEF_APPROVED"
  | "CONSULTATION_OUTCOME"
  | "FOLLOWUP_ASSIGNED"
  | "TASK_COMPLETED"
  | "TASK_OVERDUE";

export interface BusinessHoursConfig {
  timezone: string; // Africa/Lagos
  days: number[]; // 0=Sun..6=Sat
  startHour: number;
  endHour: number;
}

export interface EscalationPolicyConfig {
  overdueGraceMinutes: number;
  escalateToRole: "MANAGEMENT" | "CLINICAL_COORDINATOR";
  maxEscalationLevel: number;
}

export interface AssignmentPolicyConfig {
  strategy: "LEAST_LOADED_ELIGIBLE" | "MANUAL_ONLY";
  respectWorkingSchedule: boolean;
  fallbackToUnassignedQueue: boolean;
}

export interface CrmAutomationConfig {
  configKey: string;
  globalOutboundEmergencyStop: boolean;
  liveExternalCommsApproved: boolean;
  processingIntervalMinutes: number;
  reminderTimingsHours: number[];
  businessHours: BusinessHoursConfig;
  publicHolidays: string[]; // YYYY-MM-DD in Africa/Lagos
  defaultSlaMinutes: Record<string, number>;
  escalationPolicy: EscalationPolicyConfig;
  assignmentPolicy: AssignmentPolicyConfig;
  lastWorkerRunAt?: string | null;
  lastWorkerStatus?: string | null;
  updatedById?: string | null;
  updatedByName?: string | null;
  updatedAt: string;
}

export interface CrmAutomationConfigAuditEntry {
  auditId: string;
  actorId: string;
  actorName: string;
  changeType: string;
  previousValue?: unknown;
  newValue?: unknown;
  reason?: string | null;
  createdAt: string;
}

export interface CrmAutomationRule {
  ruleKey: string;
  name: string;
  triggerEvent: AutomationTriggerEvent;
  enabled: boolean;
  conditions: Record<string, unknown>;
  actionType: string;
  responsibleRole: string;
  slaMinutes: number;
  maxAttempts: number;
  requiresOutboundComms: boolean;
  updatedById?: string | null;
  updatedAt: string;
}

export type AutomationJobStatus =
  | "PENDING"
  | "CLAIMED"
  | "SUCCEEDED"
  | "FAILED"
  | "DEAD_LETTER"
  | "CANCELLED"
  | "AMBIGUOUS_EXTERNAL";

export interface CrmAutomationJob {
  jobId: string;
  idempotencyKey: string;
  ruleKey?: string | null;
  triggerEvent: AutomationTriggerEvent | "APPOINTMENT_REMINDER_DISPATCH";
  entityType: string;
  entityId: string;
  entityVersion: number;
  payload: Record<string, unknown>;
  status: AutomationJobStatus;
  attempts: number;
  maxAttempts: number;
  runAfterUtc: string;
  leaseOwner?: string | null;
  leaseExpiresAt?: string | null;
  externalDispatchStartedAt?: string | null;
  externalProviderRef?: string | null;
  lastError?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ReminderStatus =
  | "SCHEDULED"
  | "SENT_SIMULATED"
  | "SENT_LIVE"
  | "CANCELLED_RESCHEDULED"
  | "CANCELLED_BOOKING"
  | "SUPPRESSED_SHORT_LEAD"
  | "SUPPRESSED_NO_CONSENT"
  | "SUPPRESSED_EMERGENCY_STOP"
  | "FAILED"
  | "AMBIGUOUS_DELIVERY";

export interface CrmAppointmentReminder {
  reminderId: string;
  appointmentId: string;
  appointmentVersion: number;
  patientId?: string | null;
  contactId?: string | null;
  offsetHours: number;
  scheduledForUtc: string;
  channel: "EMAIL" | "WHATSAPP" | "SMS";
  status: ReminderStatus;
  jobId?: string | null;
  deliveryRef?: string | null;
  lastError?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StaffScheduleMetadata {
  userId: string;
  isAvailableForAssignment: boolean;
  workSchedule: BusinessHoursConfig;
  maxActiveTasks: number;
}

export interface ExtendedTaskGovernance {
  taskId: string;
  sourceType: "DOCTOR_MANUAL" | "STAFF_MANUAL" | "AUTOMATION";
  journeyId?: string | null;
  patientId?: string | null;
  contactId?: string | null;
  unassignedQueue: boolean;
  escalationLevel: number;
  escalatedToId?: string | null;
  escalatedAt?: string | null;
  verifiedById?: string | null;
  verifiedByName?: string | null;
  verifiedAt?: string | null;
  qualityReviewStatus: "NOT_REQUIRED" | "PENDING_REVIEW" | "APPROVED" | "NEEDS_CORRECTION";
  qualityReviewNote?: string | null;
  qualityReviewedById?: string | null;
  qualityReviewedAt?: string | null;
}

export interface ManagementOverviewMetrics {
  newCustomerEnquiries: number;
  unansweredEnquiries: number;
  outstandingAssessments: number;
  confirmedAppointments: number;
  pendingConsultationOutcomes: number;
  assignedStaffTasks: number;
  unassignedTasks: number;
  overdueTasks: number;
  completedTasks: number;
  followUpCompletionRatePct: number;
  pendingReconciliations: number;
  journeyBottlenecks: Array<{ stage: JourneyStage; count: number }>;
  failedAutomationsCount: number;
  ambiguousExternalJobsCount: number;
  pendingJobsCount: number;
  lastSuccessfulProcessingAt?: string | null;
  globalOutboundEmergencyStop: boolean;
  liveExternalCommsApproved: boolean;
  storageMode: "ISOLATED_LOCAL" | "SUPABASE";
}

// ============================================================================
// SAFE DEFAULTS (EDITABLE BY MANAGEMENT WITHOUT REBUILD)
// ============================================================================

export function buildDefaultAutomationConfig(nowIso = new Date().toISOString()): CrmAutomationConfig {
  return {
    configKey: "default",
    globalOutboundEmergencyStop: true, // Safe by default until management explicitly enables
    liveExternalCommsApproved: false,
    processingIntervalMinutes: 15,
    reminderTimingsHours: [24, 1],
    businessHours: {
      timezone: "Africa/Lagos",
      days: [1, 2, 3, 4, 5, 6], // Mon-Sat
      startHour: 9,
      endHour: 17,
    },
    publicHolidays: [],
    defaultSlaMinutes: {
      ENQUIRY_CREATED: 120,
      ASSESSMENT_SUBMITTED: 1440,
      PAYMENT_VERIFIED: 240,
      APPOINTMENT_CANCELLED: 1440,
      CONSULTATION_NO_ANSWER: 1440,
      QUALITY_REVIEW: 2880,
    },
    escalationPolicy: {
      overdueGraceMinutes: 60,
      escalateToRole: "MANAGEMENT",
      maxEscalationLevel: 2,
    },
    assignmentPolicy: {
      strategy: "LEAST_LOADED_ELIGIBLE",
      respectWorkingSchedule: true,
      fallbackToUnassignedQueue: true,
    },
    lastWorkerRunAt: null,
    lastWorkerStatus: null,
    updatedById: "system",
    updatedByName: "System Defaults",
    updatedAt: nowIso,
  };
}

export function buildDefaultAutomationRules(nowIso = new Date().toISOString()): CrmAutomationRule[] {
  const mk = (
    ruleKey: string,
    name: string,
    triggerEvent: AutomationTriggerEvent,
    actionType: string,
    responsibleRole: string,
    slaMinutes: number,
    requiresOutboundComms = false
  ): CrmAutomationRule => ({
    ruleKey,
    name,
    triggerEvent,
    enabled: true,
    conditions: {},
    actionType,
    responsibleRole,
    slaMinutes,
    maxAttempts: 3,
    requiresOutboundComms,
    updatedById: "system",
    updatedAt: nowIso,
  });

  return [
    mk("rule_enquiry_created", "New Enquiry Outreach Assignment", "ENQUIRY_CREATED", "CREATE_ASSIGNED_OUTREACH_TASK", "ADMIN_STAFF", 120, false),
    mk("rule_assessment_submitted", "Assessment Received Brief Prep Task", "ASSESSMENT_SUBMITTED", "ADVANCE_JOURNEY_AND_BRIEF_TASK", "CLINICAL_COORDINATOR", 1440, false),
    mk("rule_staff_assigned", "Staff Assignment Timeline Audit", "STAFF_ASSIGNED", "LOG_ASSIGNMENT_TIMELINE", "ADMIN_STAFF", 60, false),
    mk("rule_payment_verified", "Verified Payment Booking Unlock", "PAYMENT_VERIFIED", "ADVANCE_PAYMENT_AND_BOOKING_TASK", "ADMIN_STAFF", 240, false),
    mk("rule_appointment_confirmed", "Appointment Confirmation Reminders & Sync", "APPOINTMENT_CONFIRMED", "SCHEDULE_REMINDERS_AND_CALENDAR", "SYSTEM", 60, true),
    mk("rule_appointment_rescheduled", "Appointment Reschedule Reminder Refresh", "APPOINTMENT_RESCHEDULED", "INVALIDATE_AND_RESCHEDULE_REMINDERS", "SYSTEM", 60, true),
    mk("rule_appointment_cancelled", "Appointment Cancellation Cleanup & Re-Engage", "APPOINTMENT_CANCELLED", "CANCEL_REMINDERS_AND_REENGAGE_TASK", "ADMIN_STAFF", 1440, true),
    mk("rule_brief_submitted", "Clinical Brief Review Queue Notice", "BRIEF_SUBMITTED", "LOG_CLINICIAN_REVIEW_PENDING", "DOCTOR", 240, false),
    mk("rule_brief_approved", "Clinical Brief Approved Publication Log", "BRIEF_APPROVED", "LOG_APPROVED_BRIEF_PUBLISHED", "CLINICAL_COORDINATOR", 60, false),
    mk("rule_consultation_outcome", "Consultation Outcome Journey & Follow-Up", "CONSULTATION_OUTCOME", "UPDATE_JOURNEY_FROM_OUTCOME", "ADMIN_STAFF", 1440, false),
    mk("rule_followup_assigned", "Follow-Up SLA Deadline Tracking", "FOLLOWUP_ASSIGNED", "SCHEDULE_OVERDUE_WATCH", "ADMIN_STAFF", 1440, false),
    mk("rule_task_completed", "Task Completion Quality Review Check", "TASK_COMPLETED", "FLAG_QUALITY_REVIEW_IF_HIGH_PRIORITY", "MANAGEMENT", 2880, false),
    mk("rule_task_overdue", "Overdue Task Management Escalation", "TASK_OVERDUE", "ESCALATE_OVERDUE_TASK", "MANAGEMENT", 60, false),
  ];
}
