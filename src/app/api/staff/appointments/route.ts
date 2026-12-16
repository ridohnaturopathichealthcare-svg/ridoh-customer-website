import { NextRequest, NextResponse } from "next/server";
import { emitAutomationEvent } from "@/lib/crm-automation-engine";
import {
  canManageAppointments,
  resolveStaffOrCrmActor,
} from "@/lib/crm-auth";
import {
  createAppointment,
  getAppointmentById,
  getCalendarSyncByAppointment,
  getCrmUserById,
  listAppointmentHistory,
  listAppointments,
  listBriefsForAppointment,
  listCrmUsers,
  listOutcomesForAppointment,
  updateAppointmentBooking,
} from "@/lib/crm-storage";
import {
  AppointmentReferenceType,
  BookingStatus,
  ConsultationType,
  formatLagosDateTime,
  formatLagosTimeRange,
  isValidMeetingUrl,
  LAGOS_TIMEZONE,
} from "@/lib/crm-types";
import {
  getIntakeRecord,
  logAuditAccess,
  updateIntakeWorkflowStatus,
} from "@/lib/autism-intake-storage";
import {
  getCalendarIntegrationStatus,
  SimulatedGoogleCalendarAdapter,
  syncAppointmentWithCalendar,
} from "@/lib/google-calendar-sync";

export const dynamic = "force-dynamic";

const simulatedCalendarAdapter = new SimulatedGoogleCalendarAdapter();

export async function GET(req: NextRequest) {
  const { actor } = await resolveStaffOrCrmActor(req, { allowLegacySharedToken: true });
  if (!actor) {
    return NextResponse.json(
      { success: false, message: "Unauthorized. Staff authentication required." },
      { status: 401 }
    );
  }
  if (!canManageAppointments(actor)) {
    return NextResponse.json(
      { success: false, message: "Forbidden. Staff appointment permission required." },
      { status: 403 }
    );
  }

  const appointments = await listAppointments();
  const enriched = await Promise.all(
    appointments.map(async (apt) => {
      const [history, briefs, outcomes, sync] = await Promise.all([
        listAppointmentHistory(apt.appointmentId),
        listBriefsForAppointment(apt.appointmentId),
        listOutcomesForAppointment(apt.appointmentId),
        getCalendarSyncByAppointment(apt.appointmentId),
      ]);
      const latestBrief = briefs[0] || null;
      const latestApprovedBrief = briefs.find((b) => b.status === "APPROVED") || null;
      const latestOutcome = outcomes[0] || null;

      // Never return private clinical notes to staff/management endpoints!
      return {
        ...apt,
        lagosDateTime: formatLagosDateTime(apt.scheduledStartUtc),
        lagosTimeRange: formatLagosTimeRange(apt.scheduledStartUtc, apt.scheduledEndUtc),
        timeZone: LAGOS_TIMEZONE,
        briefSummaryStatus: latestBrief?.status || "NONE",
        latestBriefVersion: latestBrief?.version || 0,
        approvedBriefVersion: latestApprovedBrief?.version || null,
        latestOutcome: latestOutcome
          ? {
              outcome: latestOutcome.outcome,
              updatedByName: latestOutcome.updatedByName,
              recordedAt: latestOutcome.recordedAt,
            }
          : null,
        calendarSync: sync,
        history,
      };
    })
  );

  const doctors = (await listCrmUsers({ role: "DOCTOR", activeOnly: true })).map((d) => ({
    userId: d.userId,
    fullName: d.fullName,
    email: d.email,
    canApproveBriefs: d.canApproveBriefs,
  }));

  return NextResponse.json({
    success: true,
    actor: {
      userId: actor.userId,
      fullName: actor.fullName,
      role: actor.role,
      authMode: actor.authMode,
    },
    count: enriched.length,
    appointments: enriched,
    doctors,
    calendarStatus: getCalendarIntegrationStatus(),
  });
}

export async function POST(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;
  const { actor } = await resolveStaffOrCrmActor(req, { allowLegacySharedToken: true });
  if (!actor) {
    return NextResponse.json(
      { success: false, message: "Unauthorized. Staff authentication required." },
      { status: 401 }
    );
  }
  if (!canManageAppointments(actor)) {
    return NextResponse.json(
      { success: false, message: "Forbidden. Staff appointment permission required." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const action = String(body?.action || "").trim();

  // 1. Schedule a new appointment linked explicitly to a Clinical Intake or General Enquiry
  if (action === "schedule") {
    const referenceType = String(body?.referenceType || "") as AppointmentReferenceType;
    const customerReference = String(body?.customerReference || "").trim();
    const assignedDoctorId = String(body?.assignedDoctorId || "").trim();
    const scheduledStartUtc = String(body?.scheduledStartUtc || "").trim();
    const scheduledEndUtc = String(body?.scheduledEndUtc || "").trim();
    const consultationType = (String(body?.consultationType || "Online") as ConsultationType);
    const meetingUrl = typeof body?.meetingUrl === "string" ? body.meetingUrl.trim() : "";
    const confirmImmediately = Boolean(body?.confirmImmediately);

    if (referenceType !== "CLINICAL_INTAKE" && referenceType !== "GENERAL_ENQUIRY") {
      return NextResponse.json(
        { success: false, message: "referenceType must be CLINICAL_INTAKE or GENERAL_ENQUIRY." },
        { status: 400 }
      );
    }

    if (!customerReference || !assignedDoctorId || !scheduledStartUtc || !scheduledEndUtc) {
      return NextResponse.json(
        {
          success: false,
          message: "customerReference, assignedDoctorId, scheduledStartUtc, and scheduledEndUtc are required.",
        },
        { status: 400 }
      );
    }

    if (referenceType === "CLINICAL_INTAKE" && !customerReference.startsWith("RID-AUT-")) {
      return NextResponse.json(
        { success: false, message: "Clinical intake reference must start with RID-AUT-." },
        { status: 400 }
      );
    }
    if (referenceType === "GENERAL_ENQUIRY" && !customerReference.startsWith("RID-REG-")) {
      return NextResponse.json(
        {
          success: false,
          message: "General enquiry reference must explicitly start with RID-REG-.",
        },
        { status: 400 }
      );
    }

    if (
      Number.isNaN(Date.parse(scheduledStartUtc)) ||
      Number.isNaN(Date.parse(scheduledEndUtc)) ||
      Date.parse(scheduledEndUtc) <= Date.parse(scheduledStartUtc)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid appointment time window (end must be after start)." },
        { status: 400 }
      );
    }

    if (meetingUrl && !isValidMeetingUrl(meetingUrl)) {
      return NextResponse.json(
        { success: false, message: "Meeting link must be a valid https:// URL." },
        { status: 400 }
      );
    }

    const doctor = await getCrmUserById(assignedDoctorId);
    if (!doctor || !doctor.isActive || doctor.revokedAt || doctor.role !== "DOCTOR") {
      return NextResponse.json(
        { success: false, message: "Assigned doctor must be an active Doctor account." },
        { status: 400 }
      );
    }

    // Reuse existing clinical intake metadata without duplicating records
    let patientName = String(body?.patientName || "").trim();
    let caregiverName = String(body?.caregiverName || "").trim() || undefined;
    let caregiverRelationship = String(body?.caregiverRelationship || "").trim() || undefined;
    let contactPhone = String(body?.contactPhone || "").trim();
    let contactWhatsapp = String(body?.contactWhatsapp || "").trim() || undefined;
    let contactEmail = String(body?.contactEmail || "").trim() || undefined;
    let programme = String(body?.programme || "").trim();

    if (referenceType === "CLINICAL_INTAKE") {
      const intake = await getIntakeRecord(customerReference);
      if (intake?.data) {
        patientName = patientName || intake.data.childFullName || "Patient";
        caregiverName = caregiverName || intake.data.parentFullName;
        caregiverRelationship = caregiverRelationship || intake.data.relationshipToChild;
        contactPhone = contactPhone || intake.data.whatsappNumber;
        contactWhatsapp = contactWhatsapp || intake.data.whatsappNumber;
        contactEmail = contactEmail || intake.data.emailAddress;
        programme =
          programme ||
          intake.data.selectedProgram ||
          "Premium Personalized Autism Care Program";
      }
    }

    if (!patientName || !contactPhone || !programme) {
      return NextResponse.json(
        {
          success: false,
          message: "patientName, contactPhone, and programme are required (or must exist on linked clinical intake).",
        },
        { status: 400 }
      );
    }

    const created = await createAppointment({
      customerReference,
      referenceType,
      patientName,
      caregiverName,
      caregiverRelationship,
      contactPhone,
      contactWhatsapp,
      contactEmail,
      programme,
      consultationType: consultationType === "Physical" ? "Physical" : "Online",
      scheduledStartUtc,
      scheduledEndUtc,
      bookingStatus: confirmImmediately ? "CONFIRMED" : "SCHEDULED",
      assignedDoctorId: doctor.userId,
      assignedDoctorName: doctor.fullName,
      meetingUrl: meetingUrl || undefined,
      meetingSource: meetingUrl ? "MANUAL" : "NONE",
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.role,
      note: typeof body?.note === "string" ? body.note : undefined,
    });

    // Isolated simulated calendar sync ONLY when confirmed (live Calendar never executed here)
    let calendarSync = null;
    if (created.appointment.bookingStatus === "CONFIRMED") {
      const synced = await syncAppointmentWithCalendar({
        appointment: created.appointment,
        adapter: simulatedCalendarAdapter,
      });
      calendarSync = synced.syncRecord;

      if (created.appointment.referenceType === "CLINICAL_INTAKE") {
        await updateIntakeWorkflowStatus(
          created.appointment.customerReference,
          "CARE_BOOKED",
          `Consultation confirmed for ${formatLagosDateTime(created.appointment.scheduledStartUtc)} with ${created.appointment.assignedDoctorName}`,
          actor.fullName
        ).catch(() => {});
      }

      await emitAutomationEvent({
        triggerEvent: "APPOINTMENT_CONFIRMED",
        entityType: "APPOINTMENT",
        entityId: created.appointment.appointmentId,
        entityVersion: created.appointment.version,
        payload: {
          customerReference: created.appointment.customerReference,
          bookingStatus: created.appointment.bookingStatus,
          scheduledStartUtc: created.appointment.scheduledStartUtc,
        },
      }).catch(() => {});
    }

    await logAuditAccess({
      intakeId: customerReference,
      action: "STAFF_SCHEDULE_APPOINTMENT",
      actor: "STAFF",
      status: "SUCCESS",
      clientIp,
    });

    return NextResponse.json({
      success: true,
      message: "Appointment scheduled in CRM.",
      appointment: {
        ...created.appointment,
        lagosDateTime: formatLagosDateTime(created.appointment.scheduledStartUtc),
        lagosTimeRange: formatLagosTimeRange(
          created.appointment.scheduledStartUtc,
          created.appointment.scheduledEndUtc
        ),
      },
      history: created.history,
      calendarSync,
    });
  }

  // 2. Confirm, Reschedule, Cancel, Reassign Doctor, or Update Manual Meet Link
  if (
    action === "confirm" ||
    action === "reschedule" ||
    action === "cancel" ||
    action === "update_meet_link" ||
    action === "reassign_doctor"
  ) {
    const appointmentId = String(body?.appointmentId || "").trim();
    if (!appointmentId) {
      return NextResponse.json(
        { success: false, message: "appointmentId is required." },
        { status: 400 }
      );
    }

    const existing = await getAppointmentById(appointmentId);
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Appointment not found." },
        { status: 404 }
      );
    }

    let nextStatus: BookingStatus = existing.bookingStatus;
    let historyAction:
      | "CONFIRMED"
      | "RESCHEDULED"
      | "CANCELLED"
      | "MEET_LINK_UPDATED"
      | "DOCTOR_REASSIGNED" = "CONFIRMED";
    let nextDoctorId = existing.assignedDoctorId;
    let nextDoctorName = existing.assignedDoctorName;
    let nextMeetingUrl: string | null | undefined = undefined;

    if (action === "confirm") {
      nextStatus = "CONFIRMED";
      historyAction = "CONFIRMED";
    } else if (action === "reschedule") {
      if (!body?.scheduledStartUtc || !body?.scheduledEndUtc) {
        return NextResponse.json(
          { success: false, message: "scheduledStartUtc and scheduledEndUtc are required to reschedule." },
          { status: 400 }
        );
      }
      nextStatus = "RESCHEDULED";
      historyAction = "RESCHEDULED";
    } else if (action === "cancel") {
      nextStatus = "CANCELLED";
      historyAction = "CANCELLED";
    } else if (action === "update_meet_link") {
      const rawUrl = typeof body?.meetingUrl === "string" ? body.meetingUrl.trim() : "";
      if (rawUrl && !isValidMeetingUrl(rawUrl)) {
        return NextResponse.json(
          { success: false, message: "Meeting URL must be a valid https:// link." },
          { status: 400 }
        );
      }
      nextMeetingUrl = rawUrl || null;
      historyAction = "MEET_LINK_UPDATED";
    } else if (action === "reassign_doctor") {
      const newDoc = await getCrmUserById(String(body?.assignedDoctorId || ""));
      if (!newDoc || !newDoc.isActive || newDoc.revokedAt || newDoc.role !== "DOCTOR") {
        return NextResponse.json(
          { success: false, message: "Target doctor must be an active Doctor account." },
          { status: 400 }
        );
      }
      nextDoctorId = newDoc.userId;
      nextDoctorName = newDoc.fullName;
      historyAction = "DOCTOR_REASSIGNED";
    }

    const updated = await updateAppointmentBooking({
      appointmentId,
      expectedVersion:
        typeof body?.expectedVersion === "number" ? body.expectedVersion : undefined,
      action: historyAction,
      scheduledStartUtc: body?.scheduledStartUtc,
      scheduledEndUtc: body?.scheduledEndUtc,
      bookingStatus: nextStatus,
      assignedDoctorId: nextDoctorId,
      assignedDoctorName: nextDoctorName,
      meetingUrl: nextMeetingUrl,
      meetingSource: nextMeetingUrl ? "MANUAL" : undefined,
      note: typeof body?.note === "string" ? body.note : undefined,
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.role,
    });

    if (!updated.ok || !updated.appointment) {
      return NextResponse.json(
        { success: false, message: updated.error || "Unable to update appointment." },
        { status: updated.conflict ? 409 : 400 }
      );
    }

    let calendarSync = null;
    if (
      action === "confirm" ||
      action === "reschedule" ||
      action === "cancel"
    ) {
      const synced = await syncAppointmentWithCalendar({
        appointment: updated.appointment,
        adapter: simulatedCalendarAdapter,
      });
      calendarSync = synced.syncRecord;

      const triggerEvent =
        action === "confirm"
          ? "APPOINTMENT_CONFIRMED"
          : action === "reschedule"
          ? "APPOINTMENT_RESCHEDULED"
          : "APPOINTMENT_CANCELLED";

      if (
        action === "confirm" &&
        updated.appointment.referenceType === "CLINICAL_INTAKE"
      ) {
        await updateIntakeWorkflowStatus(
          updated.appointment.customerReference,
          "CARE_BOOKED",
          `Consultation confirmed for ${formatLagosDateTime(updated.appointment.scheduledStartUtc)} with ${updated.appointment.assignedDoctorName}`,
          actor.fullName
        ).catch(() => {});
      }

      await emitAutomationEvent({
        triggerEvent,
        entityType: "APPOINTMENT",
        entityId: updated.appointment.appointmentId,
        entityVersion: updated.appointment.version,
        payload: {
          customerReference: updated.appointment.customerReference,
          bookingStatus: updated.appointment.bookingStatus,
          scheduledStartUtc: updated.appointment.scheduledStartUtc,
        },
      }).catch(() => {});
    }

    await logAuditAccess({
      intakeId: updated.appointment.customerReference,
      action: `STAFF_APPOINTMENT_${historyAction}`,
      actor: "STAFF",
      status: "SUCCESS",
      clientIp,
    });

    return NextResponse.json({
      success: true,
      message: `Appointment ${historyAction.toLowerCase().replace(/_/g, " ")} successfully.`,
      appointment: {
        ...updated.appointment,
        lagosDateTime: formatLagosDateTime(updated.appointment.scheduledStartUtc),
        lagosTimeRange: formatLagosTimeRange(
          updated.appointment.scheduledStartUtc,
          updated.appointment.scheduledEndUtc
        ),
      },
      history: updated.history,
      calendarSync,
    });
  }

  return NextResponse.json(
    { success: false, message: `Unsupported appointment action '${action}'.` },
    { status: 400 }
  );
}
