import { NextRequest, NextResponse } from "next/server";
import { requireDoctorActor } from "@/lib/crm-auth";
import {
  createFollowUpTask,
  getAppointmentById,
  getCrmUserById,
  listFollowUpTaskAudit,
  listFollowUpTasks,
} from "@/lib/crm-storage";
import {
  FollowUpPriority,
  formatLagosDateTime,
  isFollowUpOverdue,
} from "@/lib/crm-types";
import { logAuditAccess } from "@/lib/autism-intake-storage";

export const dynamic = "force-dynamic";

const ALLOWED_PRIORITIES: FollowUpPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export async function GET(req: NextRequest) {
  const auth = await requireDoctorActor(req);
  if (!auth.actor) return auth.errorResponse!;

  const now = new Date();
  const tasks = await listFollowUpTasks({ createdById: auth.actor.userId });
  const enriched = await Promise.all(
    tasks.map(async (t) => ({
      ...t,
      overdue: isFollowUpOverdue(t, now),
      dueLagos: formatLagosDateTime(t.dueDateUtc),
      assignedLagos: formatLagosDateTime(t.assignedAt),
      auditHistory: await listFollowUpTaskAudit(t.taskId),
    }))
  );

  return NextResponse.json({
    success: true,
    count: enriched.length,
    tasks: enriched,
  });
}

/**
 * Allows the authenticated doctor to issue a separate administrative follow-up instruction
 * to an authorized staff member. Never triggers customer emails or new appointments.
 */
export async function POST(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;
  const auth = await requireDoctorActor(req);
  if (!auth.actor) return auth.errorResponse!;

  const actor = auth.actor;
  const body = await req.json().catch(() => ({}));

  const appointmentId = String(body?.appointmentId || "").trim();
  const customerReference = String(body?.customerReference || "").trim();
  const instruction = String(body?.instruction || "").trim();
  const assignedStaffId = String(body?.assignedStaffId || "").trim();
  const dueDateUtc = String(body?.dueDateUtc || "").trim();
  const priority = (String(body?.priority || "MEDIUM").toUpperCase() as FollowUpPriority);

  if (!appointmentId || !instruction || !assignedStaffId || !dueDateUtc) {
    return NextResponse.json(
      {
        success: false,
        message: "appointmentId, instruction, assignedStaffId, and dueDateUtc are required.",
      },
      { status: 400 }
    );
  }

  if (!ALLOWED_PRIORITIES.includes(priority)) {
    return NextResponse.json(
      { success: false, message: "Priority must be LOW, MEDIUM, HIGH, or URGENT." },
      { status: 400 }
    );
  }

  if (Number.isNaN(Date.parse(dueDateUtc))) {
    return NextResponse.json(
      { success: false, message: "Invalid dueDateUtc timestamp." },
      { status: 400 }
    );
  }

  const appointment = await getAppointmentById(appointmentId);
  if (!appointment) {
    return NextResponse.json(
      { success: false, message: "Related appointment not found." },
      { status: 404 }
    );
  }

  // Doctor can only create follow-ups on appointments assigned to them
  if (appointment.assignedDoctorId !== actor.userId) {
    await logAuditAccess({
      intakeId: appointment.customerReference,
      action: "DOCTOR_FOLLOWUP_DENIED_UNASSIGNED",
      actor: "STAFF",
      status: "DENIED",
      clientIp,
    });
    return NextResponse.json(
      {
        success: false,
        message: "Forbidden. You may only create follow-up tasks for your assigned appointments.",
      },
      { status: 403 }
    );
  }

  // Prevent manipulated customerReference mismatch
  if (customerReference && customerReference !== appointment.customerReference) {
    return NextResponse.json(
      {
        success: false,
        message: "Customer reference does not match the linked appointment.",
      },
      { status: 400 }
    );
  }

  const assignee = await getCrmUserById(assignedStaffId);
  if (
    !assignee ||
    !assignee.isActive ||
    assignee.revokedAt ||
    (assignee.role !== "ADMIN_STAFF" && assignee.role !== "CLINICAL_COORDINATOR")
  ) {
    return NextResponse.json(
      {
        success: false,
        message: "Assigned staff member must be an active Administrative Staff or Clinical Coordinator account.",
      },
      { status: 400 }
    );
  }

  const created = await createFollowUpTask({
    customerReference: appointment.customerReference,
    appointmentId: appointment.appointmentId,
    instruction,
    assignedStaffId: assignee.userId,
    assignedStaffName: assignee.fullName,
    dueDateUtc,
    priority,
    actorId: actor.userId,
    actorName: actor.fullName,
    actorRole: actor.role,
  });

  await logAuditAccess({
    intakeId: appointment.customerReference,
    action: "DOCTOR_CREATE_FOLLOWUP_TASK",
    actor: "STAFF",
    status: "SUCCESS",
    clientIp,
  });

  return NextResponse.json({
    success: true,
    message: `Administrative follow-up task assigned to ${assignee.fullName}. No customer message or appointment was triggered.`,
    task: {
      ...created.task,
      overdue: isFollowUpOverdue(created.task),
      dueLagos: formatLagosDateTime(created.task.dueDateUtc),
    },
    audit: created.audit,
  });
}
