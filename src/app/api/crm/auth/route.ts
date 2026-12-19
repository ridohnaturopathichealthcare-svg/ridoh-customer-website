import { NextRequest, NextResponse } from "next/server";
import {
  attachCrmSessionCookie,
  authenticateByPersonalAccessToken,
  authenticateIndividualCrmUser,
  clearCrmSessionCookie,
  resolveIndividualCrmActor,
} from "@/lib/crm-auth";
import { listCrmUsers } from "@/lib/crm-storage";
import { logAuditAccess } from "@/lib/autism-intake-storage";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { actor, reason } = await resolveIndividualCrmActor(req);
  if (!actor) {
    return NextResponse.json(
      {
        success: false,
        authenticated: false,
        reason: reason || "UNAUTHENTICATED",
      },
      { status: reason === "REVOKED" ? 403 : 401 }
    );
  }

  const allActiveUsers = await listCrmUsers({ activeOnly: true });
  const doctors = allActiveUsers
    .filter((u) => u.role === "DOCTOR")
    .map((u) => ({
      userId: u.userId,
      fullName: u.fullName,
      email: u.email,
      canApproveBriefs: u.canApproveBriefs,
    }));
  const assignableStaff = allActiveUsers
    .filter((u) => u.role === "ADMIN_STAFF" || u.role === "CLINICAL_COORDINATOR")
    .map((u) => ({
      userId: u.userId,
      fullName: u.fullName,
      email: u.email,
      role: u.role,
    }));

  return NextResponse.json({
    success: true,
    authenticated: true,
    actor,
    directory: {
      doctors,
      assignableStaff,
    },
  });
}

export async function POST(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for") || undefined;
  const body = await req.json().catch(() => ({}));
  const action = String(body?.action || "");

  // Strictly block unrestricted public staff/doctor registration
  if (action === "register" || action === "signup") {
    await logAuditAccess({
      action: "CRM_PUBLIC_REGISTRATION_BLOCKED",
      actor: "UNAUTHENTICATED",
      status: "DENIED",
      clientIp,
    });
    return NextResponse.json(
      {
        success: false,
        message: "Public registration is disabled. Accounts are provisioned by RIDOH administration.",
        code: "REGISTRATION_DISABLED",
      },
      { status: 403 }
    );
  }

  if (action === "logout") {
    const { actor } = await resolveIndividualCrmActor(req);
    await logAuditAccess({
      action: actor ? `CRM_LOGOUT_${actor.role}` : "CRM_LOGOUT",
      actor: actor ? "STAFF" : "UNAUTHENTICATED",
      status: "SUCCESS",
      clientIp,
    });
    const res = NextResponse.json({ success: true, message: "Signed out successfully." });
    clearCrmSessionCookie(res);
    return res;
  }

  if (action === "login" || action === "login_token") {
    const result =
      action === "login_token"
        ? await authenticateByPersonalAccessToken({
            accessCode: String(body?.accessCode || ""),
            clientIp,
          })
        : await authenticateIndividualCrmUser({
            email: String(body?.email || ""),
            password: String(body?.password || ""),
            clientIp,
          });

    if (!result.success || !result.actor || !result.sessionToken) {
      return NextResponse.json(
        {
          success: false,
          message: result.message,
          code: result.code,
        },
        {
          status: result.statusCode,
          headers: result.retryAfterSeconds
            ? { "Retry-After": String(result.retryAfterSeconds) }
            : undefined,
        }
      );
    }

    const res = NextResponse.json({
      success: true,
      message: result.message,
      actor: result.actor,
    });
    attachCrmSessionCookie(res, result.sessionToken);
    return res;
  }

  return NextResponse.json(
    { success: false, message: "Unsupported authentication action." },
    { status: 400 }
  );
}
