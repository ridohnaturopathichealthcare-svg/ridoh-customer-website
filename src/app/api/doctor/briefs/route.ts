import { NextRequest, NextResponse } from "next/server";
import { canApproveClinicalBrief, requireDoctorActor } from "@/lib/crm-auth";
import {
  getAppointmentById,
  listAllBriefs,
  listBriefsForAppointment,
  reviewClinicalBrief,
} from "@/lib/crm-storage";
import { formatLagosDateTime } from "@/lib/crm-types";
import { logAuditAccess } from "@/lib/autism-intake-storage";

export const dynamic = "force-dynamic";

/**
 * Protected Brief Review Queue for Dr Ridoh and explicitly authorized lead clinicians.
 * Separate from the normal consultation schedule (which shows Approved briefs only).
 */
export async function GET(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;
  const auth = await requireDoctorActor(req);
  if (!auth.actor) {
    return auth.errorResponse!;
  }

  if (!canApproveClinicalBrief(auth.actor)) {
    await logAuditAccess({
      action: "DOCTOR_BRIEF_QUEUE_FORBIDDEN",
      actor: "STAFF",
      status: "DENIED",
      clientIp,
    });
    return NextResponse.json(
      {
        success: false,
        message: "Forbidden. Only Dr Ridoh or an explicitly authorized lead clinician may review clinical briefs.",
        code: "FORBIDDEN_BRIEF_APPROVER",
      },
      { status: 403 }
    );
  }

  const pendingBriefs = await listAllBriefs({ status: "AWAITING_APPROVAL" });
  const enriched = await Promise.all(
    pendingBriefs.map(async (brief) => {
      const [apt, revisions] = await Promise.all([
        getAppointmentById(brief.appointmentId),
        listBriefsForAppointment(brief.appointmentId),
      ]);
      return {
        ...brief,
        appointment: apt
          ? {
              appointmentId: apt.appointmentId,
              patientName: apt.patientName,
              caregiverName: apt.caregiverName,
              programme: apt.programme,
              consultationType: apt.consultationType,
              bookingStatus: apt.bookingStatus,
              assignedDoctorName: apt.assignedDoctorName,
              scheduledStartUtc: apt.scheduledStartUtc,
              lagosDateTime: formatLagosDateTime(apt.scheduledStartUtc),
            }
          : null,
        revisionHistory: revisions.map((r) => ({
          briefId: r.briefId,
          version: r.version,
          status: r.status,
          authorName: r.authorName,
          reviewerName: r.reviewerName,
          reviewNote: r.reviewNote,
          approvedAt: r.approvedAt,
          updatedAt: r.updatedAt,
        })),
      };
    })
  );

  return NextResponse.json({
    success: true,
    count: enriched.length,
    briefs: enriched,
  });
}

export async function POST(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;
  const auth = await requireDoctorActor(req);
  if (!auth.actor) {
    return auth.errorResponse!;
  }

  if (!canApproveClinicalBrief(auth.actor)) {
    await logAuditAccess({
      action: "DOCTOR_BRIEF_APPROVAL_FORBIDDEN",
      actor: "STAFF",
      status: "DENIED",
      clientIp,
    });
    return NextResponse.json(
      {
        success: false,
        message: "Forbidden. Explicit lead clinician brief approval authority is required.",
        code: "FORBIDDEN_BRIEF_APPROVER",
      },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const briefId = String(body?.briefId || "").trim();
  const decision = String(body?.decision || "").trim();
  const reviewNote = typeof body?.reviewNote === "string" ? body.reviewNote.trim() : "";

  if (!briefId || (decision !== "APPROVED" && decision !== "RETURNED_FOR_CORRECTION")) {
    return NextResponse.json(
      {
        success: false,
        message: "briefId and decision ('APPROVED' or 'RETURNED_FOR_CORRECTION') are required.",
      },
      { status: 400 }
    );
  }

  const result = await reviewClinicalBrief({
    briefId,
    decision,
    reviewNote,
    reviewerId: auth.actor.userId,
    reviewerName: auth.actor.fullName,
  });

  if (!result.ok || !result.brief) {
    return NextResponse.json(
      { success: false, message: result.error || "Unable to review clinical brief." },
      { status: 400 }
    );
  }

  await logAuditAccess({
    intakeId: result.brief.customerReference,
    action: `DOCTOR_BRIEF_${decision}`,
    actor: "STAFF",
    status: "SUCCESS",
    clientIp,
  });

  return NextResponse.json({
    success: true,
    message:
      decision === "APPROVED"
        ? `Clinical brief v${result.brief.version} approved and published to the consultation schedule.`
        : `Clinical brief v${result.brief.version} returned to coordinator for correction.`,
    brief: result.brief,
  });
}
