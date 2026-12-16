const stagingAccount = "ridohhealthcare.ads@gmail.com";
const officeAccount = "ridohnaturopathichealthcare@gmail.com";

export const bookingGoogleScopes = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
  "https://www.googleapis.com/auth/calendar.events.owned",
  "https://www.googleapis.com/auth/gmail.send",
] as const;

type Environment = Record<string, string | undefined>;
type OAuthConfig = {
  mode: "staging" | "production";
  account: string;
  calendarId: string;
  clientId: string;
  clientSecret: string;
  refreshToken: string;
};

function loadConfig(env: Environment): OAuthConfig | null {
  const mode = env.RIDOH_GOOGLE_BOOKING_MODE ?? "simulation";
  if (mode === "simulation") return null;
  if (mode !== "staging" && mode !== "production") throw new Error("Invalid Google booking mode.");

  const prefix = mode === "staging" ? "RIDOH_BOOKING_STAGING_" : "RIDOH_BOOKING_PRODUCTION_";
  const other = mode === "staging" ? "RIDOH_BOOKING_PRODUCTION_" : "RIDOH_BOOKING_STAGING_";
  const clientId = env[prefix + "CLIENT_ID"]?.trim();
  const clientSecret = env[prefix + "CLIENT_SECRET"]?.trim();
  const refreshToken = env[prefix + "REFRESH_TOKEN"]?.trim();
  const calendarId = env[prefix + "CALENDAR_ID"]?.trim();
  if (!clientId || !clientSecret || !refreshToken || !calendarId) {
    throw new Error("Google booking configuration is incomplete.");
  }
  if (clientId === env[other + "CLIENT_ID"]?.trim() ||
      refreshToken === env[other + "REFRESH_TOKEN"]?.trim() ||
      calendarId === env[other + "CALENDAR_ID"]?.trim()) {
    throw new Error("Staging and production Google booking configuration must be separate.");
  }
  const account = mode === "staging" ? stagingAccount : officeAccount;
  const secondary = /^[^\s@]+@group\.calendar\.google\.com$/.test(calendarId);
  if (!secondary && !(mode === "production" && calendarId === account)) {
    throw new Error("Invalid configured booking calendar.");
  }
  return { mode, account, calendarId, clientId, clientSecret, refreshToken };
}

async function googleJson<T>(request: typeof fetch, url: string, init: RequestInit): Promise<T> {
  try {
    const response = await request(url, { ...init, redirect: "error", signal: AbortSignal.timeout(10000) });
    if (response.ok) return await response.json() as T;
  } catch {
    // Provider errors can contain request details. Report a fixed error.
  }
  throw new Error("Google booking verification request failed.");
}

async function checkGoogleBooking(env: Environment, request: typeof fetch) {
  const config = loadConfig(env);
  if (!config) return null;

  const grant = await googleJson<{ access_token?: string; scope?: string }>(
    request, "https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: config.clientId,
        client_secret: config.clientSecret,
        refresh_token: config.refreshToken,
      }),
    },
  );
  const grantedScopes = new Set(grant?.scope?.split(/\s+/));
  if (!grant?.access_token || bookingGoogleScopes.slice(2).some((scope) => !grantedScopes.has(scope))) {
    throw new Error("Google booking grant is missing required permissions.");
  }
  const headers = { Authorization: `Bearer ${grant.access_token}` };
  const identity = await googleJson<{ email?: string; email_verified?: boolean }>(
    request, "https://openidconnect.googleapis.com/v1/userinfo", { headers },
  );
  if (identity?.email_verified !== true || identity?.email?.toLowerCase() !== config.account) {
    throw new Error("Google booking sender is not authorized.");
  }
  const calendar = await googleJson<{
    id?: string; primary?: boolean; deleted?: boolean; accessRole?: string; dataOwner?: string;
  }>(
    request,
    `https://www.googleapis.com/calendar/v3/users/me/calendarList/${encodeURIComponent(config.calendarId)}`,
    { headers },
  );
  const owned = calendar?.primary === true
    ? config.mode === "production" && calendar.id === config.account
    : calendar?.dataOwner?.toLowerCase() === config.account;
  if (calendar?.id !== config.calendarId || calendar.deleted || calendar.accessRole !== "owner" || !owned) {
    throw new Error("The authorized Google account does not own the configured booking calendar.");
  }
  return {
    authorization: {
      mode: config.mode,
      calendarId: config.calendarId,
      from: config.account,
      replyTo: config.account,
    },
    headers,
  };
}

export async function verifyGoogleBooking(env: Environment, request: typeof fetch = fetch) {
  return (await checkGoogleBooking(env, request))?.authorization ?? { mode: "simulation" } as const;
}

type VerifiedSession = NonNullable<Awaited<ReturnType<typeof checkGoogleBooking>>>;

export async function withVerifiedGoogleBooking<T>(
  env: Environment,
  operation: (session: VerifiedSession) => Promise<T>,
  request: typeof fetch = fetch,
) {
  const session = await checkGoogleBooking(env, request);
  if (!session) return { mode: "simulation" } as const;
  return operation(session);
}

export function previewStagingInvitation(recipient = officeAccount) {
  if (recipient !== stagingAccount && recipient !== officeAccount) {
    throw new Error("Staging invitation recipient is not authorized.");
  }
  return {
    from: stagingAccount,
    to: recipient,
    replyTo: stagingAccount,
    subject: "[TEST] RIDOH appointment",
    startsAt: "2030-01-14T09:00:00Z",
    endsAt: "2030-01-14T09:30:00Z",
    timeZone: "Africa/Lagos",
    text: "This is a fictional RIDOH booking test. Monday, 14 January 2030, 10:00–10:30 WAT.",
  };
}
