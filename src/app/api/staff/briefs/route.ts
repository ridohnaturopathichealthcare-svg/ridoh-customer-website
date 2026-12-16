import { NextRequest, NextResponse } from "next/server";
import {
  canPrepareClinicalBrief,
  resolveStaffOrCrmActor,
} from "@/lib/crm-auth";
import {
  getAppointmentById,
  listAllBriefs,
  listBriefsForAppointment,
  saveClinicalBriefDraft,
} from "@/lib/crm-storage";
import { logAuditAccess } from "@/lib/autism-intake-storage";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { actor } = await resolveStaffOrCrmActor(req, { allowLegacySharedToken: true });
  if (!actor) {
    return NextResponse.json(
      { success: false, message: "Unauthorized." },
      { status: 401 }
    );
  }

  // Admin staff & legacy shared token cannot read full clinical brief bodies;
  // only Clinical Coordinators and Doctors may view brief draft contents here.
  if (!canPrepareClinicalBrief(actor)) {
    return NextResponse.json(
      {
        success: false,
        message: "Forbidden. Clinical Coordinator or Doctor credentials are required to access clinical briefs.",
        code: "FORBIDDEN_CLINICAL_BRIEF",
      },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const appointmentId = searchParams.get("appointmentId");
  const briefs = appointmentId
    ? await listBriefsForAppointment(appointmentId)
    : await listAllBriefs();

  return NextResponse.json({
    success: true,
    count: briefs.length,
    briefs,
  });
}

/**
 * Allows authorized Clinical Coordinators to prepare, revise, and submit clinical brief drafts
 * for Dr Ridoh / lead clinician approval.
 * - Never allows approving a brief from this endpoint (approval is /api/doctor/briefs only).
 * - Never allows LEGACY_SHARED_TOKEN, ADMIN_STAFF, or MANAGEMENT to author/submit briefs.
 * - Revising an APPROVED brief automatically creates a new version (version + 1) requiring approval.
 */
export async function POST(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;
  const { actor } = await resolveStaffOrCrmActor(req, { allowLegacySharedToken: true });
  if (!actor) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const action = String(body?.action || "save_draft");

  // Explicitly forbid brief approval via staff endpoint
  if (action === "approve" || body?.status === "APPROVED") {
    await logAuditAccess({
      action: "STAFF_BRIEF_APPROVAL_BLOCKED",
      actor: "STAFF",
      status: "DENIED",
      clientIp,
    });
    return NextResponse.json(
      {
        success: false,
        message: "Forbidden. Clinical briefs may only be approved by an authorized lead clinician in /doctor.",
        code: "FORBIDDEN_BRIEF_APPROVAL",
      },
      { status: 403 }
    );
  }

  if (!canPrepareClinicalBrief(actor)) {
    await logAuditAccess({
      action: "STAFF_BRIEF_WRITE_FORBIDDEN",
      actor: "STAFF",
      status: "DENIED",
      clientIp,
    });
    return NextResponse.json(
      {
        success: false,
        message: "Forbidden. Individual Clinical Coordinator authentication is required to prepare briefs.",
        code: "FORBIDDEN_ROLE",
      },
      { status: 403 }
    );
  }

  const appointmentId = String(body?.appointmentId || "").trim();
  const summary = String(body?.summary || "").trim();
  if (!appointmentId || summary.length < 10) {
    return NextResponse.json(
      {
        success: false,
        message: "appointmentId and a clinical summary (at least 10 characters) are required.",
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

  const submitForApproval = action === "submit_for_approval" || Boolean(body?.submitForApproval);
  const saved = await saveClinicalBriefDraft({
    appointmentId: appointment.appointmentId,
    customerReference: appointment.customerReference,
    summary,
    keyConcerns: typeof body?.keyConcerns === "string" ? body.keyConcerns : undefined,
    caregiverGoals: typeof body?.caregiverGoals === "string" ? body.caregiverGoals : undefined,
    clinicalFlags: typeof body?.clinicalFlags === "string" ? body.clinicalFlags : undefined,
    submitForApproval,
    authorId: actor.userId,
    authorName: actor.fullName,
  });

  await logAuditAccess({
    intakeId: appointment.customerReference,
    action: submitForApproval ? "COORDINATOR_SUBMIT_BRIEF" : "COORDINATOR_SAVE_BRIEF_DRAFT",
    actor: "STAFF",
    status: "SUCCESS",
    clientIp,
  });

  return NextResponse.json({
    success: true,
    message: submitForApproval
      ? `Clinical brief v${saved.version} submitted for lead clinician approval.`
      : `Clinical brief v${saved.version} saved as Draft.`,
    brief: saved,
  });
}
