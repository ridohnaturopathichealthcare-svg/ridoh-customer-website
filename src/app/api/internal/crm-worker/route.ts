import { NextRequest, NextResponse } from "next/server";
import { secureTimingSafeCompare } from "@/lib/autism-intake-storage";
import { isLocalIsolationActive } from "@/lib/supabase-storage";
import {
  processAutomationQueueBatch,
  scanAndEnqueueOverdueTasks,
} from "@/lib/crm-automation-engine";
import { getAutomationConfig } from "@/lib/crm-journey-store";

/**
 * Secure, unattended background worker endpoint for Supabase pg_cron / Edge Function
 * or Netlify Scheduled Function execution.
 *
 * Security guarantees:
 * - Requires NO logged-in staff user session.
 * - Authenticated strictly via dedicated `CRM_WORKER_SECRET` (minimum 32 chars) using
 *   timing-safe comparison (`Authorization: Bearer <secret>` or `X-CRM-Worker-Secret`).
 * - Fails closed (HTTP 503) if `CRM_WORKER_SECRET` is unset or shorter than 32 characters.
 * - Never sends live external emails/WhatsApp/Calendar in local isolation mode or while
 *   `globalOutboundEmergencyStop` is active.
 */
function getWorkerSecret(): string | null {
  const secret = process.env.CRM_WORKER_SECRET?.trim();
  if (!secret || secret.length < 32) {
    return null;
  }
  return secret;
}

function extractProvidedSecret(req: NextRequest): string {
  const authHeader = req.headers.get("authorization") || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  return (req.headers.get("x-crm-worker-secret") || "").trim();
}

export async function POST(req: NextRequest) {
  const expectedSecret = getWorkerSecret();
  if (!expectedSecret) {
    return NextResponse.json(
      {
        success: false,
        code: "WORKER_SECRET_NOT_CONFIGURED",
        message: "CRM worker endpoint is disabled: CRM_WORKER_SECRET (>=32 chars) is not configured.",
      },
      { status: 503 }
    );
  }

  const providedSecret = extractProvidedSecret(req);
  if (!providedSecret || !secureTimingSafeCompare(providedSecret, expectedSecret)) {
    return NextResponse.json(
      {
        success: false,
        code: "UNAUTHORIZED_WORKER",
        message: "Unauthorized. Valid CRM worker secret is required.",
      },
      { status: 401 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const workerId =
      typeof body?.workerId === "string" && body.workerId.trim()
        ? body.workerId.trim().slice(0, 64)
        : `cron-worker-${Date.now()}`;
    const limit =
      typeof body?.limit === "number" ? Math.max(1, Math.min(body.limit, 100)) : 25;
    const leaseSeconds =
      typeof body?.leaseSeconds === "number"
        ? Math.max(30, Math.min(body.leaseSeconds, 600))
        : 120;

    const config = await getAutomationConfig();
    const overdueEnqueued = await scanAndEnqueueOverdueTasks();
    const batch = await processAutomationQueueBatch({
      workerId,
      limit,
      leaseSeconds,
    });

    return NextResponse.json({
      success: true,
      mode: isLocalIsolationActive() ? "ISOLATED_LOCAL_SIMULATED" : "DEPLOYED_RUNTIME",
      emergencyStopActive: config.globalOutboundEmergencyStop,
      liveExternalCommsApproved: config.liveExternalCommsApproved,
      overdueEnqueued,
      batch,
      processedAtUtc: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("[CRM Worker] Batch execution error:", err?.message || "Unknown error");
    return NextResponse.json(
      {
        success: false,
        code: "WORKER_EXECUTION_FAILED",
        message: err?.message || "CRM worker execution failed.",
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json(
    {
      success: false,
      message: "Method not allowed. Use authenticated POST with CRM_WORKER_SECRET.",
    },
    { status: 405 }
  );
}
