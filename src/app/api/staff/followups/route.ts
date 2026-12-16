import { NextRequest, NextResponse } from "next/server";
import {
  canViewAllFollowUpTasks,
  resolveStaffOrCrmActor,
} from "@/lib/crm-auth";
import {
  getFollowUpTaskById,
  listFollowUpTaskAudit,
  listFollowUpTasks,
  updateFollowUpTaskStatus,
} from "@/lib/crm-storage";
import {
  FollowUpStatus,
  formatLagosDateTime,
  isFollowUpOverdue,
} from "@/lib/crm-types";
import { logAuditAccess } from "@/lib/autism-intake-storage";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES: FollowUpStatus[] = ["PENDING", "IN_PROGRESS", "COMPLETED"];

/**
 * Staff & Management Follow-Up Accountability Endpoint.
 * - MANAGEMENT & CLINICAL_COORDINATOR see full accountability overview (outstanding + overdue).
 * - Individual ADMIN_STAFF see ONLY tasks assigned to them.
 * - Never exposes private clinical notes.
 */
export async function GET(req: NextRequest) {
  const { actor } = await resolveStaffOrCrmActor(req, { allowLegacySharedToken: true });
  if (!actor) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }

  const now = new Date();
  const canViewAll = canViewAllFollowUpTasks(actor);

  const rawTasks = canViewAll
    ? await listFollowUpTasks()
    : actor.authMode === "LEGACY_SHARED_TOKEN"
    ? await listFollowUpTasks()
    : await listFollowUpTasks({ assignedStaffId: actor.userId });

  const enriched = await Promise.all(
    rawTasks.map(async (t) => ({
      ...t,
      overdue: isFollowUpOverdue(t, now),
      dueLagos: formatLagosDateTime(t.dueDateUtc),
      assignedLagos: formatLagosDateTime(t.assignedAt),
      completedLagos: t.completedAt ? formatLagosDateTime(t.completedAt) : null,
      auditHistory: await listFollowUpTaskAudit(t.taskId),
    }))
  );

  const overview = {
    total: enriched.length,
    pending: enriched.filter((t) => t.status === "PENDING").length,
    inProgress: enriched.filter((t) => t.status === "IN_PROGRESS").length,
    completed: enriched.filter((t) => t.status === "COMPLETED").length,
    overdue: enriched.filter((t) => t.overdue).length,
    canViewAll,
  };

  return NextResponse.json({
    success: true,
    actor: {
      userId: actor.userId,
      fullName: actor.fullName,
      role: actor.role,
      authMode: actor.authMode,
    },
    overview,
    tasks: enriched,
  });
}

export async function POST(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;
  const { actor } = await resolveStaffOrCrmActor(req, { allowLegacySharedToken: true });
  if (!actor) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }

  // Legacy shared token cannot impersonate individual staff members to complete tasks
  if (actor.authMode === "LEGACY_SHARED_TOKEN") {
    await logAuditAccess({
      action: "FOLLOWUP_UPDATE_DENIED_LEGACY_TOKEN",
      actor: "STAFF",
      status: "DENIED",
      clientIp,
    });
    return NextResponse.json(
      {
        success: false,
        message: "Forbidden. Individual staff login is required to update follow-up task accountability records.",
        code: "LEGACY_TOKEN_FORBIDDEN",
      },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const taskId = String(body?.taskId || "").trim();
  const status = String(body?.status || "").trim() as FollowUpStatus;
  const completionNote =
    typeof body?.completionNote === "string" ? body.completionNote.trim() : "";

  if (!taskId || !ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json(
      { success: false, message: "taskId and valid status (PENDING, IN_PROGRESS, COMPLETED) are required." },
      { status: 400 }
    );
  }

  const existing = await getFollowUpTaskById(taskId);
  if (!existing) {
    return NextResponse.json({ success: false, message: "Follow-up task not found." }, { status: 404 });
  }

  // Enforce assigned-task permission for ADMIN_STAFF (cannot manipulate another staff member's task)
  const isAssignee = existing.assignedStaffId === actor.userId;
  const canOverride = canViewAllFollowUpTasks(actor);
  if (!isAssignee && !canOverride) {
    await logAuditAccess({
      intakeId: existing.customerReference,
      action: "FOLLOWUP_UPDATE_DENIED_CROSS_STAFF",
      actor: "STAFF",
      status: "DENIED",
      clientIp,
    });
    return NextResponse.json(
      {
        success: false,
        message: "Forbidden. You may only update follow-up tasks assigned to you.",
        code: "FORBIDDEN_CROSS_STAFF",
      },
      { status: 403 }
    );
  }

  const result = await updateFollowUpTaskStatus({
    taskId: existing.taskId,
    status,
    completionNote,
    actorId: actor.userId,
    actorName: actor.fullName,
    actorRole: actor.role,
  });

  if (!result.ok || !result.task) {
    return NextResponse.json(
      { success: false, message: result.error || "Unable to update task." },
      { status: 400 }
    );
  }

  await logAuditAccess({
    intakeId: existing.customerReference,
    action: `STAFF_FOLLOWUP_${status}`,
    actor: "STAFF",
    status: "SUCCESS",
    clientIp,
  });

  return NextResponse.json({
    success: true,
    message: `Follow-up task updated to ${status}.`,
    task: {
      ...result.task,
      overdue: isFollowUpOverdue(result.task),
      dueLagos: formatLagosDateTime(result.task.dueDateUtc),
    },
    audit: result.audit,
  });
}
