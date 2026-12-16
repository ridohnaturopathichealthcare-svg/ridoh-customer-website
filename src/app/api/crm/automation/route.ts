import { NextRequest, NextResponse } from "next/server";
import { requireCrmSession } from "@/lib/crm-auth";
import {
  getAutomationConfig,
  getManagementOverviewMetrics,
  listAppointmentReminders,
  listAutomationConfigAudit,
  listAutomationJobs,
  listAutomationRules,
  listTaskGovernance,
  retryJobManually,
  updateAutomationConfig,
  updateAutomationRule,
  upsertTaskGovernance,
} from "@/lib/crm-journey-store";
import {
  getSimulatedOutboundDispatches,
  processAutomationQueueBatch,
  scanAndEnqueueOverdueTasks,
} from "@/lib/crm-automation-engine";

export async function GET(req: NextRequest) {
  const auth = await requireCrmSession(req, ["MANAGEMENT", "CLINICAL_COORDINATOR"]);
  if (!auth.ok || !auth.actor) {
    return NextResponse.json(
      { success: false, message: auth.message || "Management or Clinical Coordinator access required." },
      { status: auth.statusCode }
    );
  }

  try {
    const [overview, config, rules, jobs, reminders, configAudit, taskGovernance] =
      await Promise.all([
        getManagementOverviewMetrics(),
        getAutomationConfig(),
        listAutomationRules(),
        listAutomationJobs(100),
        listAppointmentReminders(),
        listAutomationConfigAudit(50),
        listTaskGovernance(),
      ]);

    return NextResponse.json({
      success: true,
      actor: {
        role: auth.actor.role,
        fullName: auth.actor.fullName,
        canModifyConfig: auth.actor.role === "MANAGEMENT",
      },
      overview,
      config,
      rules,
      jobs,
      reminders,
      configAudit,
      taskGovernance,
      simulatedDispatches: getSimulatedOutboundDispatches(),
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Failed to load Automation Centre." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireCrmSession(req, ["MANAGEMENT", "CLINICAL_COORDINATOR"]);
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

    // Task verification & quality review allowed for Management & Clinical Coordinator
    if (action === "verify_task") {
      const gov = await upsertTaskGovernance({
        taskId: String(body.taskId || ""),
        verifiedById: actor.userId,
        verifiedByName: actor.fullName,
        verifiedAt: new Date().toISOString(),
      });
      return NextResponse.json({ success: true, taskGovernance: gov });
    }

    if (action === "review_task_quality") {
      const status = body.qualityReviewStatus;
      if (!["APPROVED", "NEEDS_CORRECTION", "PENDING_REVIEW"].includes(status)) {
        return NextResponse.json({ success: false, message: "Invalid quality review status." }, { status: 400 });
      }
      const gov = await upsertTaskGovernance({
        taskId: String(body.taskId || ""),
        qualityReviewStatus: status,
        qualityReviewNote: String(body.qualityReviewNote || "").trim() || null,
        qualityReviewedById: actor.userId,
        qualityReviewedAt: new Date().toISOString(),
      });
      return NextResponse.json({ success: true, taskGovernance: gov });
    }

    // All automation configuration, emergency stop, rule toggle, retry & worker actions are strictly MANAGEMENT-only!
    if (actor.role !== "MANAGEMENT") {
      return NextResponse.json(
        {
          success: false,
          message: "Management authorization is required to modify automation settings or retry jobs.",
        },
        { status: 403 }
      );
    }

    if (action === "update_config") {
      const config = await updateAutomationConfig({
        patch: body.patch || {},
        actorId: actor.userId,
        actorName: actor.fullName,
        reason: body.reason,
      });
      return NextResponse.json({ success: true, config });
    }

    if (action === "update_rule") {
      const rule = await updateAutomationRule({
        ruleKey: String(body.ruleKey || ""),
        enabled: typeof body.enabled === "boolean" ? body.enabled : undefined,
        slaMinutes: typeof body.slaMinutes === "number" ? body.slaMinutes : undefined,
        responsibleRole: body.responsibleRole,
        actorId: actor.userId,
        actorName: actor.fullName,
        reason: body.reason,
      });
      if (!rule) {
        return NextResponse.json({ success: false, message: "Automation rule not found." }, { status: 404 });
      }
      return NextResponse.json({ success: true, rule });
    }

    if (action === "retry_job") {
      const job = await retryJobManually({
        jobId: String(body.jobId || ""),
        actorId: actor.userId,
        actorName: actor.fullName,
        reason: body.reason,
      });
      if (!job) {
        return NextResponse.json({ success: false, message: "Automation job not found." }, { status: 404 });
      }
      return NextResponse.json({ success: true, job });
    }

    if (action === "run_worker_now") {
      const overdueEnqueued = await scanAndEnqueueOverdueTasks();
      const workerResult = await processAutomationQueueBatch({
        workerId: `mgmt-manual-${actor.userId.slice(0, 8)}`,
      });
      return NextResponse.json({
        success: true,
        overdueEnqueued,
        workerResult,
      });
    }

    return NextResponse.json({ success: false, message: "Unsupported automation action." }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Automation action failed." },
      { status: 400 }
    );
  }
}
