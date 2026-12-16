import { NextRequest, NextResponse } from "next/server";
import { emitAutomationEvent } from "@/lib/crm-automation-engine";
import {
  canAccessPrivateClinicalNotes,
  canApproveClinicalBrief,
  generateScopedDownloadTicket,
  requireDoctorActor,
} from "@/lib/crm-auth";
import {
  getAppointmentById,
  listAllBriefs,
  listAppointmentHistory,
  listAppointments,
  listBriefsForAppointment,
  listCrmUsers,
  listFollowUpTasks,
  listOutcomesForAppointment,
  listPrivateNotesForAppointment,
  recordConsultationOutcome,
} from "@/lib/crm-storage";
import {
  buildTelHref,
  buildWhatsAppHref,
  classifyAppointmentBucket,
  ConsultationOutcomeValue,
  formatLagosDateTime,
  formatLagosTimeRange,
  isFollowUpOverdue,
  isValidMeetingUrl,
  LAGOS_TIMEZONE,
} from "@/lib/crm-types";
import { getIntakeRecord, logAuditAccess } from "@/lib/autism-intake-storage";
import { getCalendarIntegrationStatus } from "@/lib/google-calendar-sync";

export const dynamic = "force-dynamic";

const ALLOWED_OUTCOMES: ConsultationOutcomeValue[] = [
  "COMPLETED",
  "NO_ANSWER",
  "FOLLOW_UP_NEEDED",
];

export async function GET(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;
  const auth = await requireDoctorActor(req);
  if (!auth.actor) {
    await logAuditAccess({
      action: "DOCTOR_PORTAL_ACCESS_DENIED",
      actor: "UNAUTHENTICATED",
      status: "DENIED",
      clientIp,
    });
    return auth.errorResponse!;
  }

  const actor = auth.actor;
  const now = new Date();

  try {
    // Strictly load ONLY appointments assigned to this authenticated doctor
    const assignedAppointments = await listAppointments({
      assignedDoctorId: actor.userId,
    });

    const enriched = await Promise.all(
      assignedAppointments.map(async (apt) => {
        const [briefs, outcomes, privateNotes, history, tasks] = await Promise.all([
          listBriefsForAppointment(apt.appointmentId),
          listOutcomesForAppointment(apt.appointmentId),
          canAccessPrivateClinicalNotes(actor, apt)
            ? listPrivateNotesForAppointment(apt.appointmentId)
            : Promise.resolve([]),
          listAppointmentHistory(apt.appointmentId),
          listFollowUpTasks({ appointmentId: apt.appointmentId }),
        ]);

        // Normal consultation schedule displays APPROVED clinical briefs ONLY
        const approvedBrief = briefs.find((b) => b.status === "APPROVED") || null;
        const latestBrief = briefs[0] || null;
        const briefAwaitingApproval = Boolean(
          latestBrief && latestBrief.status === "AWAITING_APPROVAL"
        );
        const briefReturnedForCorrection = Boolean(
          latestBrief && latestBrief.status === "RETURNED_FOR_CORRECTION"
        );

        const latestOutcome = outcomes[0] || null;
        const bucket = classifyAppointmentBucket(apt.scheduledStartUtc, now);
        // Never auto-mark completed when scheduled time passes!
        const hasStartedOrPassed = Date.parse(apt.scheduledStartUtc) <= now.getTime();
        const isOutstandingOutcome =
          apt.bookingStatus !== "CANCELLED" &&
          hasStartedOrPassed &&
          !latestOutcome;

        // Private authorized attachment links for CLINICAL_INTAKE references
        let attachments: { name: string; size: number; url: string }[] = [];
        let intakeDownloads: { pdf: string; docx: string } | null = null;

        if (apt.referenceType === "CLINICAL_INTAKE") {
          const intake = await getIntakeRecord(apt.customerReference);
          if (intake) {
            const ticket = generateScopedDownloadTicket(
              apt.customerReference,
              actor.userId,
              "DOCTOR"
            );
            if (ticket) {
              intakeDownloads = {
                pdf: `/api/intake/download?id=${encodeURIComponent(apt.customerReference)}&staffTicket=${encodeURIComponent(ticket)}&format=pdf`,
                docx: `/api/intake/download?id=${encodeURIComponent(apt.customerReference)}&staffTicket=${encodeURIComponent(ticket)}&format=docx`,
              };
              attachments = (intake.data.attachmentsList || []).map((att) => ({
                name: att.originalName,
                size: att.size,
                url: `/api/intake/download?id=${encodeURIComponent(apt.customerReference)}&staffTicket=${encodeURIComponent(ticket)}&format=attachment&file=${encodeURIComponent(att.savedName)}`,
              }));
            }
          }
        }

        return {
          ...apt,
          scheduleBucket: bucket,
          lagosDateTime: formatLagosDateTime(apt.scheduledStartUtc),
          lagosTimeRange: formatLagosTimeRange(apt.scheduledStartUtc, apt.scheduledEndUtc),
          timeZone: LAGOS_TIMEZONE,
          actions: {
            callHref: buildTelHref(apt.contactPhone),
            whatsappHref: buildWhatsAppHref(apt.contactWhatsapp || apt.contactPhone),
            meetHref: isValidMeetingUrl(apt.meetingUrl) ? apt.meetingUrl : null,
          },
          approvedBrief,
          briefAwaitingApproval,
          briefReturnedForCorrection,
          latestBriefVersion: latestBrief?.version || 0,
          latestOutcome,
          outcomes,
          isOutstandingOutcome,
          privateNotes,
          bookingHistory: history,
          attachments,
          intakeDownloads,
          followUpTasks: tasks.map((t) => ({
            ...t,
            overdue: isFollowUpOverdue(t, now),
            dueLagos: formatLagosDateTime(t.dueDateUtc),
          })),
        };
      })
    );

    const pendingReviewCount = canApproveClinicalBrief(actor)
      ? (await listAllBriefs({ status: "AWAITING_APPROVAL" })).length
      : 0;

    const doctorFollowUps = (await listFollowUpTasks({ createdById: actor.userId })).map((t) => ({
      ...t,
      overdue: isFollowUpOverdue(t, now),
      dueLagos: formatLagosDateTime(t.dueDateUtc),
    }));

    const assignableStaff = (await listCrmUsers({ activeOnly: true }))
      .filter((u) => u.role === "ADMIN_STAFF" || u.role === "CLINICAL_COORDINATOR")
      .map((u) => ({
        userId: u.userId,
        fullName: u.fullName,
        role: u.role,
      }));

    await logAuditAccess({
      action: "DOCTOR_VIEW_SCHEDULE",
      actor: "STAFF",
      status: "SUCCESS",
      clientIp,
    });

    return NextResponse.json({
      success: true,
      doctor: {
        userId: actor.userId,
        fullName: actor.fullName,
        email: actor.email,
        canApproveBriefs: actor.canApproveBriefs,
      },
      timeZone: LAGOS_TIMEZONE,
      summary: {
        todayCount: enriched.filter((a) => a.scheduleBucket === "TODAY").length,
        upcomingCount: enriched.filter((a) => a.scheduleBucket === "UPCOMING").length,
        pastCount: enriched.filter((a) => a.scheduleBucket === "PAST").length,
        outstandingOutcomesCount: enriched.filter((a) => a.isOutstandingOutcome).length,
        briefsAwaitingApprovalCount: pendingReviewCount,
        openFollowUpsCount: doctorFollowUps.filter((t) => t.status !== "COMPLETED").length,
        overdueFollowUpsCount: doctorFollowUps.filter((t) => t.overdue).length,
      },
      appointments: enriched,
      followUps: doctorFollowUps,
      assignableStaff,
      calendarStatus: getCalendarIntegrationStatus(),
    });
  } catch (err: any) {
    console.error("Doctor appointments GET error:", err?.message || "Unknown error");
    return NextResponse.json(
      { success: false, message: "Unable to load doctor schedule." },
      { status: 500 }
    );
  }
}

/**
 * Records a consultation outcome (COMPLETED, NO_ANSWER, FOLLOW_UP_NEEDED) and optional
 * private clinical notes for an appointment assigned to the authenticated doctor.
 *
 * Strictly does NOT modify bookingStatus, does NOT trigger emails/reminders, and
 * does NOT write to Google Calendar.
 */
export async function POST(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;
  const auth = await requireDoctorActor(req);
  if (!auth.actor) {
    await logAuditAccess({
      action: "DOCTOR_OUTCOME_DENIED_UNAUTH",
      actor: "UNAUTHENTICATED",
      status: "DENIED",
      clientIp,
    });
    return auth.errorResponse!;
  }

  const actor = auth.actor;
  const body = await req.json().catch(() => ({}));
  const appointmentId = String(body?.appointmentId || "").trim();
  const outcome = String(body?.outcome || "").trim() as ConsultationOutcomeValue;
  const privateNote =
    typeof body?.privateNote === "string" ? body.privateNote.trim() : "";

  if (!appointmentId) {
    return NextResponse.json(
      { success: false, message: "Appointment reference ID is required." },
      { status: 400 }
    );
  }

  if (!ALLOWED_OUTCOMES.includes(outcome)) {
    return NextResponse.json(
      {
        success: false,
        message: "Outcome must be COMPLETED, NO_ANSWER, or FOLLOW_UP_NEEDED.",
      },
      { status: 400 }
    );
  }

  const appointment = await getAppointmentById(appointmentId);
  if (!appointment) {
    return NextResponse.json(
      { success: false, message: "Appointment not found." },
      { status: 404 }
    );
  }

  // Server-enforced assigned-record authorization (prevents manipulated record IDs)
  if (appointment.assignedDoctorId !== actor.userId) {
    await logAuditAccess({
      intakeId: appointment.customerReference,
      action: "DOCTOR_OUTCOME_DENIED_UNASSIGNED",
      actor: "STAFF",
      status: "DENIED",
      clientIp,
    });
    return NextResponse.json(
      {
        success: false,
        message: "Forbidden. You may only record outcomes on appointments assigned to you.",
        code: "FORBIDDEN_UNASSIGNED_RECORD",
      },
      { status: 403 }
    );
  }

  const saved = await recordConsultationOutcome({
    appointmentId: appointment.appointmentId,
    customerReference: appointment.customerReference,
    outcome,
    privateNote,
    doctorId: actor.userId,
    doctorName: actor.fullName,
  });

  await logAuditAccess({
    intakeId: appointment.customerReference,
    action: `DOCTOR_RECORD_OUTCOME_${outcome}`,
    actor: "STAFF",
    status: "SUCCESS",
    clientIp,
  });

  await emitAutomationEvent({
    triggerEvent: "CONSULTATION_OUTCOME",
    entityType: "APPOINTMENT",
    entityId: appointment.appointmentId,
    entityVersion: appointment.version,
    payload: {
      customerReference: appointment.customerReference,
      outcome,
    },
  }).catch(() => {});

  return NextResponse.json({
    success: true,
    message: "Consultation outcome saved. Booking status, emails, and calendar were not altered.",
    bookingStatusPreserved: appointment.bookingStatus,
    outcomeRecord: saved.outcomeRecord,
    privateNoteRecord: saved.privateNoteRecord || null,
  });
}
