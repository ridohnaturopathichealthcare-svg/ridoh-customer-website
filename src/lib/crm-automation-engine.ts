import crypto from "crypto";
import { isLocalIsolationActive } from "./supabase-storage";
import {
  createAppointment,
  createFollowUpTask,
  getAppointmentById,
  listAppointments,
  listCrmUsers,
  listFollowUpTasks,
  saveClinicalBriefDraft,
} from "./crm-storage";
import { CrmRole, formatLagosDateTime } from "./crm-types";
import { sendCustomerAcknowledgementEmail } from "./email-notifications";
import { AutismIntakeData } from "./autism-intake-types";
import {
  AutomationTriggerEvent,
  CrmAppointmentReminder,
  CrmAutomationJob,
} from "./crm-automation-types";
import {
  appendActivityTimeline,
  calculateSlaDueDateUtc,
  cancelObsoleteAppointmentJobs,
  claimDueJobsAtomic,
  createContact,
  createJourney,
  createPatient,
  enqueueJobAtomic,
  finalizeJobStatus,
  getAutomationConfig,
  linkReferenceExplicitly,
  listAppointmentReminders,
  listAutomationRules,
  listUnifiedDirectory,
  markExternalDispatchStarted,
  recordWorkerHeartbeat,
  selectEligibleStaffForRole,
  updateJourneyTracks,
  updateReminderStatus,
  upsertAppointmentReminder,
  upsertTaskGovernance,
} from "./crm-journey-store";

export interface EmitEventInput {
  triggerEvent: AutomationTriggerEvent;
  entityType: string;
  entityId: string;
  entityVersion?: number;
  payload?: Record<string, unknown>;
  runAfterUtc?: string;
}

export interface WorkerRunResult {
  workerId: string;
  claimedCount: number;
  succeededCount: number;
  failedCount: number;
  ambiguousCount: number;
  skippedEmergencyStopCount: number;
  processedJobIds: string[];
}

export interface SimulatedOutboundDispatchLog {
  dispatchId: string;
  channel: "EMAIL" | "WHATSAPP" | "SMS" | "CALENDAR";
  mode: "SIMULATED";
  appointmentId?: string;
  summary: string;
  dispatchedAt: string;
}

const simulatedDispatches: SimulatedOutboundDispatchLog[] = [];

export function getSimulatedOutboundDispatches(): SimulatedOutboundDispatchLog[] {
  return simulatedDispatches.slice(-100);
}

/**
 * Enqueues a durable, idempotent automation job for any of the 13 approved triggers.
 * Respects individual rule enable/disable toggles without failing the caller.
 */
export async function emitAutomationEvent(
  input: EmitEventInput
): Promise<{ enqueued: boolean; deduplicated: boolean; job?: CrmAutomationJob; reason?: string }> {
  const rules = await listAutomationRules();
  const matchingRule = rules.find((r) => r.triggerEvent === input.triggerEvent);

  if (!matchingRule) {
    return { enqueued: false, deduplicated: false, reason: "NO_MATCHING_RULE" };
  }
  if (!matchingRule.enabled) {
    return { enqueued: false, deduplicated: false, reason: "RULE_DISABLED" };
  }

  const version = input.entityVersion ?? 1;
  const idempotencyKey = `${matchingRule.ruleKey}:${input.entityId}:v${version}`;

  const result = await enqueueJobAtomic({
    idempotencyKey,
    ruleKey: matchingRule.ruleKey,
    triggerEvent: input.triggerEvent,
    entityType: input.entityType,
    entityId: input.entityId,
    entityVersion: version,
    payload: input.payload || {},
    runAfterUtc: input.runAfterUtc || new Date().toISOString(),
    maxAttempts: matchingRule.maxAttempts || 3,
  });

  return {
    enqueued: !result.deduplicated,
    deduplicated: result.deduplicated,
    job: result.job,
  };
}

/**
 * Schedules configurable appointment reminders (default: 24h & 1h before consultation).
 * - Suppresses reminders that would fire in the past (short-lead bookings).
 * - Links each reminder to the authoritative appointmentId + appointmentVersion.
 * - Never sends live messages during local isolation or emergency stop.
 */
export async function scheduleAppointmentReminders(params: {
  appointmentId: string;
  appointmentVersion: number;
  scheduledStartUtc: string;
  patientId?: string | null;
  contactId?: string | null;
  channel?: "EMAIL" | "WHATSAPP" | "SMS";
  nowUtc?: Date;
}): Promise<CrmAppointmentReminder[]> {
  const config = await getAutomationConfig();
  const now = params.nowUtc || new Date();
  const startMs = Date.parse(params.scheduledStartUtc);
  if (Number.isNaN(startMs)) return [];

  const offsets =
    config.reminderTimingsHours.length > 0 ? config.reminderTimingsHours : [24, 1];
  const channel = params.channel || "EMAIL";
  const results: CrmAppointmentReminder[] = [];

  for (const offsetHours of offsets) {
    const fireMs = startMs - offsetHours * 3600 * 1000;
    const scheduledForUtc = new Date(fireMs).toISOString();

    // Prevent obsolete reminders when booked close to the scheduled start time
    if (fireMs <= now.getTime()) {
      const suppressed = await upsertAppointmentReminder({
        appointmentId: params.appointmentId,
        appointmentVersion: params.appointmentVersion,
        patientId: params.patientId || null,
        contactId: params.contactId || null,
        offsetHours,
        scheduledForUtc,
        channel,
        status: "SUPPRESSED_SHORT_LEAD",
        jobId: null,
        deliveryRef: null,
        lastError: `Booked with less than ${offsetHours}h lead time — reminder suppressed`,
      });
      results.push(suppressed);
      continue;
    }

    const idempotencyKey = `reminder:${params.appointmentId}:v${params.appointmentVersion}:${offsetHours}h:${channel}`;
    const enqueued = await enqueueJobAtomic({
      idempotencyKey,
      ruleKey: "rule_appointment_confirmed",
      triggerEvent: "APPOINTMENT_REMINDER_DISPATCH",
      entityType: "APPOINTMENT",
      entityId: params.appointmentId,
      entityVersion: params.appointmentVersion,
      payload: {
        appointmentId: params.appointmentId,
        appointmentVersion: params.appointmentVersion,
        offsetHours,
        channel,
        patientId: params.patientId || null,
        contactId: params.contactId || null,
      },
      runAfterUtc: scheduledForUtc,
      maxAttempts: 2,
    });

    const reminder = await upsertAppointmentReminder({
      appointmentId: params.appointmentId,
      appointmentVersion: params.appointmentVersion,
      patientId: params.patientId || null,
      contactId: params.contactId || null,
      offsetHours,
      scheduledForUtc,
      channel,
      status: "SCHEDULED",
      jobId: enqueued.job.jobId,
      deliveryRef: null,
      lastError: null,
    });
    results.push(reminder);
  }

  return results;
}

/**
 * Helper: creates an automated administrative task inside the EXISTING `crm_followup_tasks`
 * table, applying smart role/schedule/workload assignment (or falling back to the
 * visible unassigned management queue).
 */
async function createAutomatedAdminTask(params: {
  customerReference: string;
  appointmentId?: string | null;
  instruction: string;
  targetRole: CrmRole;
  slaKey: string;
  fallbackSlaMinutes: number;
  priority: "LOW" | "MEDIUM" | "HIGH";
  journeyId?: string | null;
  patientId?: string | null;
  contactId?: string | null;
}): Promise<string> {
  const config = await getAutomationConfig();
  const slaMinutes = config.defaultSlaMinutes[params.slaKey] ?? params.fallbackSlaMinutes;
  const dueDateUtc = calculateSlaDueDateUtc(
    new Date(),
    slaMinutes,
    config.businessHours,
    config.publicHolidays
  );

  const assignee = await selectEligibleStaffForRole(params.targetRole);
  const assignedStaffId = assignee ? assignee.userId : "UNASSIGNED_MANAGEMENT_QUEUE";
  const assignedStaffName = assignee ? assignee.fullName : "Unassigned (Management Queue)";

  const { task } = await createFollowUpTask({
    customerReference: params.customerReference,
    appointmentId: params.appointmentId || "",
    instruction: params.instruction,
    assignedStaffId,
    assignedStaffName,
    actorId: "system-automation",
    actorName: "RIDOH Automation Engine",
    actorRole: "SYSTEM_AUTOMATION",
    dueDateUtc,
    priority: params.priority,
  });

  await upsertTaskGovernance({
    taskId: task.taskId,
    sourceType: "AUTOMATION",
    journeyId: params.journeyId || null,
    patientId: params.patientId || null,
    contactId: params.contactId || null,
    unassignedQueue: !assignee,
    qualityReviewStatus: params.priority === "HIGH" ? "PENDING_REVIEW" : "NOT_REQUIRED",
  });

  await appendActivityTimeline({
    patientId: params.patientId || null,
    contactId: params.contactId || null,
    journeyId: params.journeyId || null,
    referenceId: params.customerReference,
    actorType: "SYSTEM_AUTOMATION",
    actorId: "system-automation",
    actorName: "RIDOH Automation Engine",
    eventType: "AUTOMATED_TASK_CREATED",
    visibility: "OPERATIONAL",
    summary: assignee
      ? `Auto-assigned task ${task.taskId} to ${assignee.fullName} (due ${dueDateUtc})`
      : `Task ${task.taskId} placed in Unassigned Management Queue (no eligible ${params.targetRole} available)`,
    metadata: { taskId: task.taskId, assignedStaffId, unassignedQueue: !assignee },
  });

  return task.taskId;
}

/**
 * Executes a single claimed job with strict safety boundaries:
 * - Never auto-approves clinical briefs, care plans, consultations, or payments.
 * - Rechecks appointment version & booking status immediately before reminder dispatch.
 * - Marks external dispatch started before outbound calls to prevent blind duplicate retries.
 */
async function executeClaimedJob(
  job: CrmAutomationJob,
  options?: { simulateAmbiguousExternalFailure?: boolean }
): Promise<{ outcome: "SUCCEEDED" | "FAILED" | "AMBIGUOUS" | "EMERGENCY_STOPPED" }> {
  const config = await getAutomationConfig();
  const payload = job.payload || {};
  const journeyId = (payload.journeyId as string) || null;
  const patientId = (payload.patientId as string) || null;
  const contactId = (payload.contactId as string) || null;
  const customerReference = (payload.customerReference as string) || job.entityId;

  // Test hook for verifying ambiguous external failure handling
  if (
    options?.simulateAmbiguousExternalFailure &&
    job.triggerEvent === "APPOINTMENT_REMINDER_DISPATCH"
  ) {
    await markExternalDispatchStarted(job.jobId);
    await finalizeJobStatus({
      jobId: job.jobId,
      status: "FAILED",
      lastError: "Simulated network timeout after outbound request started",
    });
    return { outcome: "AMBIGUOUS" };
  }

  switch (job.triggerEvent) {
    case "ENQUIRY_CREATED": {
      await createAutomatedAdminTask({
        customerReference,
        instruction: `Contact new enquirer (${customerReference}) and confirm service suitability.`,
        targetRole: "ADMIN_STAFF",
        slaKey: "ENQUIRY_CREATED",
        fallbackSlaMinutes: 120,
        priority: "MEDIUM",
        journeyId,
        patientId,
        contactId,
      });
      await finalizeJobStatus({ jobId: job.jobId, status: "SUCCEEDED" });
      return { outcome: "SUCCEEDED" };
    }

    case "ASSESSMENT_SUBMITTED": {
      if (journeyId) {
        await updateJourneyTracks(journeyId, {
          overallStage: "ASSESSMENT_RECEIVED",
          assessmentStatus: "RECEIVED",
        });
      }
      await createAutomatedAdminTask({
        customerReference,
        instruction: `Prepare clinical brief draft for submitted assessment ${customerReference} and submit for Lead Clinician review.`,
        targetRole: "CLINICAL_COORDINATOR",
        slaKey: "ASSESSMENT_SUBMITTED",
        fallbackSlaMinutes: 1440,
        priority: "HIGH",
        journeyId,
        patientId,
        contactId,
      });
      await finalizeJobStatus({ jobId: job.jobId, status: "SUCCEEDED" });
      return { outcome: "SUCCEEDED" };
    }

    case "STAFF_ASSIGNED": {
      await appendActivityTimeline({
        patientId,
        contactId,
        journeyId,
        referenceId: customerReference,
        actorType: "SYSTEM_AUTOMATION",
        actorName: "RIDOH Automation Engine",
        eventType: "STAFF_ASSIGNED",
        visibility: "OPERATIONAL",
        summary: `Assigned to ${(payload.assignedStaffName as string) || "staff member"}.`,
      });
      await finalizeJobStatus({ jobId: job.jobId, status: "SUCCEEDED" });
      return { outcome: "SUCCEEDED" };
    }

    case "PAYMENT_VERIFIED": {
      // Financial safety: only reacts AFTER an authorized human has verified payment!
      if (journeyId) {
        await updateJourneyTracks(journeyId, {
          overallStage: "PAYMENT_VERIFIED",
          paymentStatus: "VERIFIED",
        });
      }
      await createAutomatedAdminTask({
        customerReference,
        instruction: `Payment verified (${(payload.paymentReference as string) || job.entityId}). Schedule consultation appointment with patient/caregiver.`,
        targetRole: "ADMIN_STAFF",
        slaKey: "PAYMENT_VERIFIED",
        fallbackSlaMinutes: 240,
        priority: "HIGH",
        journeyId,
        patientId,
        contactId,
      });
      await finalizeJobStatus({ jobId: job.jobId, status: "SUCCEEDED" });
      return { outcome: "SUCCEEDED" };
    }

    case "APPOINTMENT_CONFIRMED": {
      const apt = await getAppointmentById(job.entityId);
      if (apt && apt.bookingStatus === "CONFIRMED") {
        if (journeyId) {
          await updateJourneyTracks(journeyId, {
            overallStage: "APPOINTMENT_CONFIRMED",
            appointmentStatus: "CONFIRMED",
          });
        }
        await scheduleAppointmentReminders({
          appointmentId: apt.appointmentId,
          appointmentVersion: apt.version,
          scheduledStartUtc: apt.scheduledStartUtc,
          patientId,
          contactId,
        });
      }
      await finalizeJobStatus({ jobId: job.jobId, status: "SUCCEEDED" });
      return { outcome: "SUCCEEDED" };
    }

    case "APPOINTMENT_RESCHEDULED": {
      await cancelObsoleteAppointmentJobs(job.entityId, "CANCELLED_RESCHEDULED");
      const apt = await getAppointmentById(job.entityId);
      if (apt && apt.bookingStatus === "CONFIRMED") {
        if (journeyId) {
          await updateJourneyTracks(journeyId, { appointmentStatus: "RESCHEDULED" });
        }
        await scheduleAppointmentReminders({
          appointmentId: apt.appointmentId,
          appointmentVersion: apt.version,
          scheduledStartUtc: apt.scheduledStartUtc,
          patientId,
          contactId,
        });
      }
      await appendActivityTimeline({
        patientId,
        contactId,
        journeyId,
        referenceId: job.entityId,
        actorType: "SYSTEM_AUTOMATION",
        actorName: "RIDOH Automation Engine",
        eventType: "APPOINTMENT_RESCHEDULED_REMINDERS_REFRESHED",
        visibility: "OPERATIONAL",
        summary: `Invalidated obsolete reminders and rescheduled fresh reminders for ${job.entityId}.`,
      });
      await finalizeJobStatus({ jobId: job.jobId, status: "SUCCEEDED" });
      return { outcome: "SUCCEEDED" };
    }

    case "APPOINTMENT_CANCELLED": {
      await cancelObsoleteAppointmentJobs(job.entityId, "CANCELLED_BOOKING");
      if (journeyId) {
        await updateJourneyTracks(journeyId, { appointmentStatus: "CANCELLED" });
      }
      await createAutomatedAdminTask({
        customerReference,
        appointmentId: job.entityId,
        instruction: `Appointment ${job.entityId} was cancelled. Contact customer to offer rebooking if appropriate.`,
        targetRole: "ADMIN_STAFF",
        slaKey: "APPOINTMENT_CANCELLED",
        fallbackSlaMinutes: 1440,
        priority: "MEDIUM",
        journeyId,
        patientId,
        contactId,
      });
      await finalizeJobStatus({ jobId: job.jobId, status: "SUCCEEDED" });
      return { outcome: "SUCCEEDED" };
    }

    case "BRIEF_SUBMITTED":
    case "BRIEF_APPROVED": {
      await appendActivityTimeline({
        patientId,
        contactId,
        journeyId,
        referenceId: job.entityId,
        actorType: "SYSTEM_AUTOMATION",
        actorName: "RIDOH Automation Engine",
        eventType: job.triggerEvent,
        visibility: "CLINICAL_ONLY",
        summary:
          job.triggerEvent === "BRIEF_SUBMITTED"
            ? `Clinical brief ${job.entityId} queued for authorized Lead Clinician review.`
            : `Clinical brief ${job.entityId} approved by Lead Clinician and published to schedule.`,
      });
      await finalizeJobStatus({ jobId: job.jobId, status: "SUCCEEDED" });
      return { outcome: "SUCCEEDED" };
    }

    case "CONSULTATION_OUTCOME": {
      const outcome = String(payload.outcome || "");
      if (journeyId) {
        if (outcome === "COMPLETED") {
          await updateJourneyTracks(journeyId, {
            overallStage: "CONSULTATION_COMPLETED",
            consultationStatus: "COMPLETED",
          });
        } else if (outcome === "FOLLOW_UP_NEEDED" || outcome === "NO_ANSWER") {
          await updateJourneyTracks(journeyId, {
            overallStage: "FOLLOW_UP_REQUIRED",
            consultationStatus: outcome as "NO_ANSWER" | "FOLLOW_UP_NEEDED",
            followupStatus: "PENDING",
          });
        }
      }
      if (outcome === "NO_ANSWER") {
        await createAutomatedAdminTask({
          customerReference,
          appointmentId: job.entityId,
          instruction: `Consultation outcome recorded as No Answer for ${job.entityId}. Follow up administratively to reschedule.`,
          targetRole: "ADMIN_STAFF",
          slaKey: "CONSULTATION_NO_ANSWER",
          fallbackSlaMinutes: 1440,
          priority: "HIGH",
          journeyId,
          patientId,
          contactId,
        });
      }
      await finalizeJobStatus({ jobId: job.jobId, status: "SUCCEEDED" });
      return { outcome: "SUCCEEDED" };
    }

    case "FOLLOWUP_ASSIGNED":
    case "TASK_COMPLETED": {
      await appendActivityTimeline({
        patientId,
        contactId,
        journeyId,
        referenceId: job.entityId,
        actorType: "SYSTEM_AUTOMATION",
        actorName: "RIDOH Automation Engine",
        eventType: job.triggerEvent,
        visibility: "OPERATIONAL",
        summary:
          job.triggerEvent === "FOLLOWUP_ASSIGNED"
            ? `SLA tracking active for follow-up task ${job.entityId}.`
            : `Follow-up task ${job.entityId} marked completed; audit recorded.`,
      });
      await finalizeJobStatus({ jobId: job.jobId, status: "SUCCEEDED" });
      return { outcome: "SUCCEEDED" };
    }

    case "TASK_OVERDUE": {
      const escalationRole = config.escalationPolicy.escalateToRole;
      await upsertTaskGovernance({
        taskId: job.entityId,
        escalationLevel: 1,
        escalatedToId: escalationRole,
        escalatedAt: new Date().toISOString(),
      });
      await appendActivityTimeline({
        patientId,
        contactId,
        journeyId,
        referenceId: job.entityId,
        actorType: "SYSTEM_AUTOMATION",
        actorName: "RIDOH Automation Engine",
        eventType: "TASK_OVERDUE_ESCALATED",
        visibility: "OPERATIONAL",
        summary: `Overdue task ${job.entityId} escalated to ${escalationRole}.`,
      });
      await finalizeJobStatus({ jobId: job.jobId, status: "SUCCEEDED" });
      return { outcome: "SUCCEEDED" };
    }

    case "APPOINTMENT_REMINDER_DISPATCH": {
      const appointmentId = String(payload.appointmentId || job.entityId);
      const expectedVersion = Number(payload.appointmentVersion || job.entityVersion || 1);
      const offsetHours = Number(payload.offsetHours || 24);
      const channel = (payload.channel as "EMAIL" | "WHATSAPP" | "SMS") || "EMAIL";

      const reminders = await listAppointmentReminders(appointmentId);
      const reminder = reminders.find(
        (r) =>
          r.appointmentVersion === expectedVersion &&
          r.offsetHours === offsetHours &&
          r.channel === channel
      );

      // 1. Authoritative pre-send recheck of appointment booking status & version!
      const apt = await getAppointmentById(appointmentId);
      if (!apt || apt.bookingStatus === "CANCELLED") {
        if (reminder) await updateReminderStatus(reminder.reminderId, "CANCELLED_BOOKING");
        await finalizeJobStatus({
          jobId: job.jobId,
          status: "CANCELLED",
          lastError: "Pre-send check: appointment is cancelled",
        });
        return { outcome: "SUCCEEDED" };
      }
      if (apt.version !== expectedVersion) {
        if (reminder) await updateReminderStatus(reminder.reminderId, "CANCELLED_RESCHEDULED");
        await finalizeJobStatus({
          jobId: job.jobId,
          status: "CANCELLED",
          lastError: `Pre-send check: appointment version changed (${expectedVersion} -> ${apt.version})`,
        });
        return { outcome: "SUCCEEDED" };
      }

      // 2. Respect contact communication preferences & consent!
      if (contactId) {
        const dir = await listUnifiedDirectory();
        const contact = dir.contacts.find((c) => c.contactId === contactId);
        if (contact) {
          const prefs = contact.communicationPreferences;
          const optedIn =
            (channel === "EMAIL" && prefs.emailOptIn) ||
            (channel === "WHATSAPP" && prefs.whatsappOptIn) ||
            (channel === "SMS" && prefs.smsOptIn);
          if (!optedIn) {
            if (reminder) await updateReminderStatus(reminder.reminderId, "SUPPRESSED_NO_CONSENT");
            await finalizeJobStatus({
              jobId: job.jobId,
              status: "CANCELLED",
              lastError: `Customer opted out of ${channel} reminders`,
            });
            return { outcome: "SUCCEEDED" };
          }
        }
      }

      // 3. Respect Global Outbound Emergency Stop!
      if (config.globalOutboundEmergencyStop) {
        if (reminder) await updateReminderStatus(reminder.reminderId, "SUPPRESSED_EMERGENCY_STOP");
        await finalizeJobStatus({
          jobId: job.jobId,
          status: "CANCELLED",
          lastError: "Suspended by Global Outbound Automation Emergency Stop",
        });
        return { outcome: "EMERGENCY_STOPPED" };
      }

      // 4. Mark external dispatch started BEFORE sending (prevents blind retries on crash)
      await markExternalDispatchStarted(job.jobId);

      // 5. Strictly SIMULATED during local isolation or until management approves live comms
      const isSimulated = isLocalIsolationActive() || !config.liveExternalCommsApproved;
      let dispatchRef = `${isSimulated ? "SIM" : "LIVE"}-REM-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

      if (isSimulated) {
        simulatedDispatches.push({
          dispatchId: dispatchRef,
          channel,
          mode: "SIMULATED",
          appointmentId,
          summary: `[SIMULATED ${offsetHours}h reminder] Appointment ${appointmentId} (v${expectedVersion}) via ${channel}`,
          dispatchedAt: new Date().toISOString(),
        });
      } else if (channel === "EMAIL" && apt.contactEmail) {
        // Deployed production + explicitly approved live comms: dispatch zero-PII reminder via Gmail
        const liveRes = await sendCustomerAcknowledgementEmail({
          customerEmail: apt.contactEmail,
          reference: `${apt.appointmentId}-REM-${offsetHours}H`,
          submissionDate: `${formatLagosDateTime(apt.scheduledStartUtc)} (${apt.consultationType})`,
        });
        if (!liveRes.sent && liveRes.reason !== "DUPLICATE_PREVENTED") {
          throw new Error(`Live Gmail reminder dispatch failed: ${liveRes.reason || "unknown"}`);
        }
        if (liveRes.messageId) {
          dispatchRef = liveRes.messageId;
        }
      }

      if (reminder) {
        await updateReminderStatus(
          reminder.reminderId,
          isSimulated ? "SENT_SIMULATED" : "SENT_LIVE",
          dispatchRef
        );
      }

      await appendActivityTimeline({
        patientId,
        contactId,
        journeyId,
        referenceId: appointmentId,
        actorType: "SYSTEM_AUTOMATION",
        actorName: "RIDOH Automation Engine",
        eventType: isSimulated ? "REMINDER_SENT_SIMULATED" : "REMINDER_SENT_LIVE",
        visibility: "OPERATIONAL",
        summary: `${isSimulated ? "[SIMULATED] " : ""}${offsetHours}h ${channel} reminder dispatched for ${appointmentId} (${dispatchRef}).`,
      });

      await finalizeJobStatus({
        jobId: job.jobId,
        status: "SUCCEEDED",
        externalProviderRef: dispatchRef,
      });
      return { outcome: "SUCCEEDED" };
    }

    default: {
      await finalizeJobStatus({
        jobId: job.jobId,
        status: "FAILED",
        lastError: `Unsupported trigger event: ${job.triggerEvent}`,
      });
      return { outcome: "FAILED" };
    }
  }
}

/**
 * Scans open tasks past due + overdueGraceMinutes and enqueues idempotent TASK_OVERDUE
 * escalation jobs (without duplicating escalations).
 */
export async function scanAndEnqueueOverdueTasks(nowUtc = new Date()): Promise<number> {
  const config = await getAutomationConfig();
  const graceMs = (config.escalationPolicy.overdueGraceMinutes || 60) * 60 * 1000;
  const tasks = await listFollowUpTasks();
  let enqueuedCount = 0;

  for (const t of tasks) {
    if (t.status === "COMPLETED") continue;
    const dueMs = Date.parse(t.dueDateUtc);
    if (!Number.isNaN(dueMs) && nowUtc.getTime() > dueMs + graceMs) {
      const res = await emitAutomationEvent({
        triggerEvent: "TASK_OVERDUE",
        entityType: "FOLLOWUP_TASK",
        entityId: t.taskId,
        entityVersion: 1,
        payload: {
          customerReference: t.customerReference,
          assignedStaffId: t.assignedStaffId,
          dueDateUtc: t.dueDateUtc,
        },
      });
      if (res.enqueued) enqueuedCount++;
    }
  }
  return enqueuedCount;
}

/**
 * Runs one atomic worker batch (safe to call concurrently from multiple workers or cron).
 */
export async function processAutomationQueueBatch(params?: {
  workerId?: string;
  limit?: number;
  leaseSeconds?: number;
  nowUtc?: Date;
  simulateAmbiguousExternalFailure?: boolean;
}): Promise<WorkerRunResult> {
  const workerId = params?.workerId || `worker-${crypto.randomBytes(3).toString("hex")}`;
  const claimed = await claimDueJobsAtomic({
    workerId,
    limit: params?.limit || 20,
    leaseSeconds: params?.leaseSeconds || 120,
    nowUtc: params?.nowUtc,
  });

  let succeededCount = 0;
  let failedCount = 0;
  let ambiguousCount = 0;
  let skippedEmergencyStopCount = 0;
  const processedJobIds: string[] = [];

  for (const job of claimed) {
    processedJobIds.push(job.jobId);
    try {
      const res = await executeClaimedJob(job, {
        simulateAmbiguousExternalFailure: params?.simulateAmbiguousExternalFailure,
      });
      if (res.outcome === "SUCCEEDED") succeededCount++;
      else if (res.outcome === "AMBIGUOUS") ambiguousCount++;
      else if (res.outcome === "EMERGENCY_STOPPED") skippedEmergencyStopCount++;
      else failedCount++;
    } catch (err: any) {
      failedCount++;
      await finalizeJobStatus({
        jobId: job.jobId,
        status: "FAILED",
        lastError: err?.message || "Unhandled worker exception",
      });
    }
  }

  await recordWorkerHeartbeat(
    `OK (claimed=${claimed.length}, succeeded=${succeededCount}, failed=${failedCount}, ambiguous=${ambiguousCount})`
  );

  return {
    workerId,
    claimedCount: claimed.length,
    succeededCount,
    failedCount,
    ambiguousCount,
    skippedEmergencyStopCount,
    processedJobIds,
  };
}

/**
 * Automatic Assessment-to-Consultation Onboarding Workflow:
 * Triggered immediately after a clinical assessment (`RID-AUT-*`) is saved.
 * 1. Creates unified contact + patient + explicit CLINICAL_INTAKE link (no auto-merge).
 * 2. Opens pathway-aware Customer Journey at ASSESSMENT_RECEIVED.
 * 3. Automatically creates a pending consultation appointment (`bookingStatus: "SCHEDULED"`)
 *    awaiting Admin Staff to finalize the exact date, time, doctor, and Google Meet link.
 * 4. Emits durable `ASSESSMENT_SUBMITTED` automation job.
 */
export async function onboardSubmittedAssessmentToCrm(
  intakeId: string,
  data: AutismIntakeData
): Promise<{
  contactId: string;
  patientId: string;
  journeyId: string;
  appointmentId: string | null;
  briefId: string | null;
  deduplicated: boolean;
}> {
  // Idempotency guard: if this intakeId was already onboarded (or partially onboarded before
  // a transient failure), reuse existing contact/patient/appointment instead of duplicating!
  const existingDir = await listUnifiedDirectory();
  const existingIntakeLink = existingDir.recordLinks.find(
    (l) => l.referenceType === "CLINICAL_INTAKE" && l.referenceId === intakeId
  );
  const existingAppointments = await listAppointments();
  const existingApt = existingAppointments.find(
    (a) => a.referenceType === "CLINICAL_INTAKE" && a.customerReference === intakeId
  );

  let contactId = existingIntakeLink?.contactId || "";
  let patientId = existingIntakeLink?.patientId || "";
  let deduplicated = Boolean(existingIntakeLink && existingApt);

  if (!contactId) {
    const { contact } = await createContact({
      fullName: data.parentFullName || "Parent / Guardian",
      phoneE164: data.whatsappNumber || null,
      whatsappE164: data.whatsappNumber || null,
      email: data.emailAddress || null,
      contactType: "PARENT",
    });
    contactId = contact.contactId;
  }

  if (!patientId) {
    const { patient } = await createPatient({
      fullName: data.childFullName || "Patient",
      ageLabel: data.currentAge || null,
      primaryContactId: contactId,
      relationship:
        data.relationshipToChild?.toLowerCase() === "mother"
          ? "MOTHER"
          : data.relationshipToChild?.toLowerCase() === "father"
          ? "FATHER"
          : "GUARDIAN",
      authorizedBy: "Assessment Submission",
    });
    patientId = patient.patientId;
  }

  await linkReferenceExplicitly({
    patientId,
    contactId,
    referenceType: "CLINICAL_INTAKE",
    referenceId: intakeId,
    linkedById: "system-automation",
    linkedByName: "RIDOH Assessment Onboarding",
    notes: "Auto-linked upon clinical assessment submission",
  });

  const programmeName =
    data.selectedProgram || "Premium Personalized Autism Care Program";
  const isCoreHolistic = programmeName.toLowerCase().includes("core holistic");
  const isCerebralPalsy = programmeName.toLowerCase().includes("cerebral palsy");

  const existingJourneys = await (await import("./crm-journey-store")).listJourneys({ patientId });
  const existingJourney = existingJourneys.find((j) => j.programmeName === programmeName);
  const journey =
    existingJourney ||
    (await createJourney({
      patientId,
      contactId,
      servicePathway: isCerebralPalsy
        ? "OTHER"
        : isCoreHolistic
        ? "CORE_HOLISTIC"
        : "AUTISM_CARE",
      programmeName,
      autismPhase: isCerebralPalsy || isCoreHolistic ? "NONE" : "PHASE_1_FOUNDATION",
      overallStage: "ASSESSMENT_RECEIVED",
      assessmentStatus: "RECEIVED",
    }));

  // Automatically create a pending consultation slot for Admin to set exact date & time
  let appointmentId: string | null = existingApt?.appointmentId || null;
  if (!appointmentId) {
    const users = await listCrmUsers();
    const leadDoctor =
      users.find((u) => u.isActive && !u.revokedAt && u.role === "DOCTOR" && u.canApproveBriefs) ||
      users.find((u) => u.isActive && !u.revokedAt && u.role === "DOCTOR");

    const defaultStartMs = Date.now() + 24 * 3600 * 1000;
    const defaultStartUtc = new Date(defaultStartMs).toISOString();
    const defaultEndUtc = new Date(defaultStartMs + 45 * 60 * 1000).toISOString();

    const createdApt = await createAppointment({
      customerReference: intakeId,
      referenceType: "CLINICAL_INTAKE",
      patientName: data.childFullName || "Patient",
      caregiverName: data.parentFullName || undefined,
      caregiverRelationship: data.relationshipToChild || undefined,
      contactPhone: data.whatsappNumber || "N/A",
      contactWhatsapp: data.whatsappNumber || undefined,
      contactEmail: data.emailAddress || undefined,
      programme: programmeName,
      consultationType:
        data.preferredConsultation?.toLowerCase().includes("physical") ||
        data.preferredConsultation?.toLowerCase().includes("clinic")
          ? "Physical"
          : "Online",
      scheduledStartUtc: defaultStartUtc,
      scheduledEndUtc: defaultEndUtc,
      bookingStatus: "SCHEDULED", // Pending Admin confirmation of final date & time
      assignedDoctorId: leadDoctor?.userId || "PENDING_DOCTOR_ASSIGNMENT",
      assignedDoctorName: leadDoctor?.fullName || "Dr Ridoh (Pending Confirmation)",
      actorId: "system-automation",
      actorName: "RIDOH Assessment Onboarding",
      actorRole: "SYSTEM_AUTOMATION",
      note: "Auto-created on assessment submission — awaiting Admin to set final consultation date/time and confirm.",
    });

    appointmentId = createdApt.appointment.appointmentId;
  }

  // Generate structured Doctor's Brief DRAFT (strictly DRAFT — requires clinical review & approval)
  let briefId: string | null = null;
  if (appointmentId) {
    const flags: string[] = [];
    if (isCerebralPalsy) {
      const concerns = data.cpHealthConcerns || [];
      const urgentCpFlags = concerns.filter((c) =>
        /choking|chest|weight loss|swallowing/i.test(c)
      );
      if (urgentCpFlags.length > 0) {
        flags.push(`Feeding/Airway flags: ${urgentCpFlags.join(", ")}`);
      }
      if (data.cpSeizureDetails && data.cpSeizureDetails.trim().toLowerCase() !== "none") {
        flags.push(`Seizures: ${data.cpSeizureDetails.trim()}`);
      }
      if (data.cpHospitalHistory && /kidney|liver|surgery|operation|hospital/i.test(data.cpHospitalHistory)) {
        flags.push(`Medical/Organ history: ${data.cpHospitalHistory.trim()}`);
      }
      if (data.vaccinationStatus && data.vaccinationStatus !== "Up to date") {
        flags.push(`Vaccination status: ${data.vaccinationStatus}`);
      }
    } else {
      if (data.lostSkills === "Yes") {
        flags.push(`Developmental regression reported${data.lostSkillsExplanation ? `: ${data.lostSkillsExplanation}` : ""}`);
      }
      if ((data.medicalConditions || []).some((m) => m.toLowerCase().includes("seizure"))) {
        flags.push("Seizure / epilepsy history flagged");
      }
    }
    if (data.knownAllergies && data.knownAllergies.trim().toLowerCase() !== "none") {
      flags.push(`Allergies: ${data.knownAllergies.trim()}`);
    }
    if (data.currentMedications && data.currentMedications.trim().toLowerCase() !== "none") {
      flags.push(`Current meds/herbals: ${data.currentMedications.trim()}`);
    }

    const summaryText = isCerebralPalsy
      ? `${data.childFullName || "Patient"} (${data.currentAge || "Age N/A"}${data.currentWeight ? `, ${data.currentWeight}` : ""}) — ${programmeName}. CP Diagnosis: ${data.cpDiagnosisStatus || "Not specified"}${data.cpDiagnosisDetails ? ` (${data.cpDiagnosisDetails})` : ""}. Independent skills: ${(data.cpIndependentSkills || []).join(", ") || "Not specified"}. Communication: ${(data.cpCommunicationMethods || []).join(", ") || "Not specified"}. Feeding: ${(data.cpFeedingMethods || []).join(", ") || "Not specified"}. Vaccination: ${data.vaccinationStatus || "Not specified"}.`
      : `${data.childFullName || "Patient"} (${data.currentAge || "Age N/A"}) — ${programmeName}. Diagnosis: ${data.autismDiagnosis || "Not specified"}${data.supportLevelCommunicated ? ` (${data.supportLevelCommunicated})` : ""}. Speech: ${(data.speechPatterns || []).join(", ") || "Not specified"}. Therapies: ${(data.interventionsReceived || []).join(", ") || "None listed"}.`;

    const keyConcernsText = isCerebralPalsy
      ? [
          data.greatestConcern || "",
          data.cpStiffnessSpasmsPain ? `Tone/Spasms/Pain: ${data.cpStiffnessSpasmsPain}` : "",
          (data.cpBirthHistory || []).length > 0 ? `Birth history: ${(data.cpBirthHistory || []).join(", ")}` : "",
          data.cpCurrentCare ? `Current care: ${data.cpCurrentCare}` : "",
        ]
          .filter(Boolean)
          .join(" | ")
      : [
          (data.behaviourPatterns || []).join(", "),
          data.behaviourDetails || "",
          data.medicalDetails || "",
        ]
          .filter(Boolean)
          .join(" | ");

    const briefDraft = await saveClinicalBriefDraft({
      appointmentId,
      customerReference: intakeId,
      summary: summaryText,
      keyConcerns: keyConcernsText,
      caregiverGoals: [
        (data.priorityAreas || []).join(", "),
        data.threeMonthGoals || data.greatestConcern || "",
      ]
        .filter(Boolean)
        .join(" — "),
      clinicalFlags: flags.join(" ; ") || "No acute clinical red flags reported in intake",
      submitForApproval: false, // Strictly DRAFT — clinical review & approval required
      authorId: "system-automation",
      authorName: "RIDOH Structured Brief Draft",
    });
    briefId = briefDraft.briefId;

    await linkReferenceExplicitly({
      patientId,
      contactId,
      referenceType: "APPOINTMENT",
      referenceId: appointmentId,
      linkedById: "system-automation",
      linkedByName: "RIDOH Assessment Onboarding",
      notes: "Auto-booked pending consultation slot",
    });
  }

  await updateJourneyTracks(journey.journeyId, {
    appointmentStatus: "PENDING",
  });

  if (!deduplicated) {
    await appendActivityTimeline({
      patientId,
      contactId,
      journeyId: journey.journeyId,
      referenceId: intakeId,
      actorType: "SYSTEM_AUTOMATION",
      actorId: "system-automation",
      actorName: "RIDOH Assessment Onboarding",
      eventType: "ASSESSMENT_AUTO_BOOKED_CONSULTATION",
      visibility: "OPERATIONAL",
      summary: `Assessment ${intakeId} received; structured brief draft (${briefId || "N/A"}) and pending consultation (${appointmentId || "N/A"}) created for review.`,
      metadata: { intakeId, appointmentId, briefId },
    });
  }

  await emitAutomationEvent({
    triggerEvent: "ASSESSMENT_SUBMITTED",
    entityType: "CLINICAL_INTAKE",
    entityId: intakeId,
    entityVersion: 1,
    payload: {
      customerReference: intakeId,
      journeyId: journey.journeyId,
      patientId,
      contactId,
      appointmentId,
      briefId,
    },
  });

  return {
    contactId,
    patientId,
    journeyId: journey.journeyId,
    appointmentId,
    briefId,
    deduplicated,
  };
}
