import { NextRequest, NextResponse } from "next/server";
import { requireCrmSession } from "@/lib/crm-auth";
import {
  appendActivityTimeline,
  createContact,
  createJourney,
  createPatient,
  createPaymentRecord,
  linkCaregiverToPatient,
  linkReferenceExplicitly,
  listActivityTimeline,
  listJourneys,
  listPayments,
  listUnifiedDirectory,
  resolveDuplicateReconciliation,
  updateJourneyTracks,
  verifyPaymentRecord,
} from "@/lib/crm-journey-store";
import { emitAutomationEvent } from "@/lib/crm-automation-engine";

export async function GET(req: NextRequest) {
  const auth = await requireCrmSession(req, [
    "CLINICAL_COORDINATOR",
    "ADMIN_STAFF",
    "MANAGEMENT",
    "DOCTOR",
  ]);
  if (!auth.ok || !auth.actor) {
    return NextResponse.json(
      { success: false, message: auth.message || "Unauthorized" },
      { status: auth.statusCode }
    );
  }

  try {
    const patientId = req.nextUrl.searchParams.get("patientId") || undefined;
    const journeyId = req.nextUrl.searchParams.get("journeyId") || undefined;

    const [directory, journeys, payments, timeline] = await Promise.all([
      listUnifiedDirectory(),
      listJourneys({ patientId }),
      listPayments(),
      listActivityTimeline({
        viewerRole: auth.actor.role,
        patientId,
        journeyId,
        limit: 100,
      }),
    ]);

    return NextResponse.json({
      success: true,
      actor: {
        role: auth.actor.role,
        fullName: auth.actor.fullName,
      },
      directory,
      journeys,
      payments,
      timeline,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Failed to load unified customer journeys." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireCrmSession(req, [
    "CLINICAL_COORDINATOR",
    "ADMIN_STAFF",
    "MANAGEMENT",
    "DOCTOR",
  ]);
  if (!auth.ok || !auth.actor) {
    return NextResponse.json(
      { success: false, message: auth.message || "Unauthorized" },
      { status: auth.statusCode }
    );
  }

  const actor = auth.actor;

  try {
    const body = await req.json();
    const action = String(body.action || "");

    if (action === "create_contact") {
      const res = await createContact({
        fullName: String(body.fullName || ""),
        phoneE164: body.phoneE164,
        whatsappE164: body.whatsappE164,
        email: body.email,
        location: body.location,
        contactType: body.contactType || "PARENT",
        communicationPreferences: body.communicationPreferences,
      });
      await appendActivityTimeline({
        contactId: res.contact.contactId,
        actorType: actor.role === "DOCTOR" ? "CLINICIAN" : "STAFF",
        actorId: actor.userId,
        actorName: actor.fullName,
        eventType: "CONTACT_CREATED",
        visibility: "OPERATIONAL",
        summary: `Created contact ${res.contact.fullName} (${res.contact.contactType}).`,
      });
      return NextResponse.json({ success: true, ...res });
    }

    if (action === "create_patient") {
      const res = await createPatient({
        fullName: String(body.fullName || ""),
        dateOfBirth: body.dateOfBirth,
        ageLabel: body.ageLabel,
        isAdultSelfRegistered: Boolean(body.isAdultSelfRegistered),
        primaryContactId: body.primaryContactId,
        relationship: body.relationship,
        authorizedBy: actor.fullName,
      });
      await appendActivityTimeline({
        patientId: res.patient.patientId,
        contactId: res.patient.primaryContactId,
        actorType: actor.role === "DOCTOR" ? "CLINICIAN" : "STAFF",
        actorId: actor.userId,
        actorName: actor.fullName,
        eventType: "PATIENT_CREATED",
        visibility: "OPERATIONAL",
        summary: `Registered patient ${res.patient.fullName} (${res.patient.patientCode}).`,
      });
      return NextResponse.json({ success: true, ...res });
    }

    if (action === "link_caregiver") {
      const link = await linkCaregiverToPatient({
        patientId: String(body.patientId || ""),
        contactId: String(body.contactId || ""),
        relationship: body.relationship || "AUTHORIZED_CAREGIVER",
        isPrimary: Boolean(body.isPrimary),
        canReceiveClinicalUpdates: Boolean(body.canReceiveClinicalUpdates),
        canReceiveReminders: body.canReceiveReminders ?? true,
        authorizedBy: actor.fullName,
      });
      return NextResponse.json({ success: true, link });
    }

    if (action === "link_reference") {
      const link = await linkReferenceExplicitly({
        patientId: body.patientId || null,
        contactId: body.contactId || null,
        referenceType: body.referenceType,
        referenceId: String(body.referenceId || ""),
        reconciliationStatus: body.reconciliationStatus,
        linkedById: actor.userId,
        linkedByName: actor.fullName,
        notes: body.notes,
      });
      return NextResponse.json({ success: true, link });
    }

    if (action === "resolve_duplicate") {
      const resolved = await resolveDuplicateReconciliation({
        reconciliationId: String(body.reconciliationId || ""),
        status: body.status,
        reviewedById: actor.userId,
        reviewedByName: actor.fullName,
        resolutionNote: String(body.resolutionNote || ""),
      });
      if (!resolved) {
        return NextResponse.json({ success: false, message: "Reconciliation item not found." }, { status: 404 });
      }
      return NextResponse.json({ success: true, resolved });
    }

    if (action === "create_journey") {
      const journey = await createJourney({
        patientId: body.patientId || null,
        contactId: body.contactId || null,
        servicePathway: body.servicePathway || "AUTISM_CARE",
        programmeName: String(body.programmeName || "Personalized Care Programme"),
        autismPhase: body.autismPhase,
        overallStage: body.overallStage,
        assessmentStatus: body.assessmentStatus,
        paymentStatus: body.paymentStatus,
        assignedStaffId: body.assignedStaffId || null,
        assignedStaffName: body.assignedStaffName || null,
      });
      await appendActivityTimeline({
        patientId: journey.patientId,
        contactId: journey.contactId,
        journeyId: journey.journeyId,
        actorType: actor.role === "DOCTOR" ? "CLINICIAN" : "STAFF",
        actorId: actor.userId,
        actorName: actor.fullName,
        eventType: "JOURNEY_CREATED",
        visibility: "OPERATIONAL",
        summary: `Opened ${journey.servicePathway} journey (${journey.programmeName}) at stage ${journey.overallStage}.`,
      });
      return NextResponse.json({ success: true, journey });
    }

    if (action === "update_journey") {
      const updated = await updateJourneyTracks(String(body.journeyId || ""), body.patch || {});
      if (!updated) {
        return NextResponse.json({ success: false, message: "Journey not found." }, { status: 404 });
      }
      await appendActivityTimeline({
        patientId: updated.patientId,
        contactId: updated.contactId,
        journeyId: updated.journeyId,
        actorType: actor.role === "DOCTOR" ? "CLINICIAN" : "STAFF",
        actorId: actor.userId,
        actorName: actor.fullName,
        eventType: "JOURNEY_UPDATED",
        visibility: "OPERATIONAL",
        summary: `Updated journey stage to ${updated.overallStage}.`,
      });
      return NextResponse.json({ success: true, journey: updated });
    }

    if (action === "create_payment") {
      const payment = await createPaymentRecord({
        patientId: body.patientId || null,
        contactId: body.contactId || null,
        journeyId: body.journeyId || null,
        appointmentId: body.appointmentId || null,
        amountMinor: body.amountMinor ?? null,
        currency: body.currency || "NGN",
        evidenceReference: body.evidenceReference || null,
      });
      return NextResponse.json({ success: true, payment });
    }

    if (action === "verify_payment") {
      if (!["MANAGEMENT", "ADMIN_STAFF", "CLINICAL_COORDINATOR"].includes(actor.role)) {
        return NextResponse.json(
          { success: false, message: "Only authorized staff or management may verify payments." },
          { status: 403 }
        );
      }
      const verified = await verifyPaymentRecord({
        paymentId: String(body.paymentId || ""),
        status: body.status === "REJECTED" ? "REJECTED" : "VERIFIED",
        evidenceReference: String(body.evidenceReference || ""),
        verifiedById: actor.userId,
        verifiedByName: actor.fullName,
        auditNote: body.auditNote,
      });
      if (!verified) {
        return NextResponse.json({ success: false, message: "Payment record not found." }, { status: 404 });
      }
      if (verified.status === "VERIFIED") {
        await emitAutomationEvent({
          triggerEvent: "PAYMENT_VERIFIED",
          entityType: "PAYMENT",
          entityId: verified.paymentId,
          entityVersion: 1,
          payload: {
            paymentReference: verified.paymentReference,
            customerReference: verified.paymentReference,
            journeyId: verified.journeyId,
            patientId: verified.patientId,
            contactId: verified.contactId,
          },
        });
      }
      return NextResponse.json({ success: true, payment: verified });
    }

    return NextResponse.json({ success: false, message: "Unsupported journey action." }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Journey action failed." },
      { status: 400 }
    );
  }
}
