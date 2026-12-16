const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  bookingGoogleScopes,
  previewStagingInvitation,
  verifyGoogleBooking,
  withVerifiedGoogleBooking,
} = require("../src/lib/google-booking-authorization.ts");

const staging = "ridohhealthcare.ads@gmail.com";
const office = "ridohnaturopathichealthcare@gmail.com";
const stagingCalendar = "fictional-stage@group.calendar.google.com";
const productionCalendar = "fictional-office@group.calendar.google.com";
const settings = {
  RIDOH_BOOKING_STAGING_CLIENT_ID: "fake-stage-client",
  RIDOH_BOOKING_STAGING_CLIENT_SECRET: "fake-stage-secret",
  RIDOH_BOOKING_STAGING_REFRESH_TOKEN: "fake-stage-token",
  RIDOH_BOOKING_STAGING_CALENDAR_ID: stagingCalendar,
  RIDOH_BOOKING_PRODUCTION_CLIENT_ID: "fake-office-client",
  RIDOH_BOOKING_PRODUCTION_CLIENT_SECRET: "fake-office-secret",
  RIDOH_BOOKING_PRODUCTION_REFRESH_TOKEN: "fake-office-token",
  RIDOH_BOOKING_PRODUCTION_CALENDAR_ID: productionCalendar,
};
const config = (mode, overrides) => ({ ...settings, RIDOH_GOOGLE_BOOKING_MODE: mode, ...overrides });

function mockGoogle({ account, calendar, prefix = "office", verified = true, scopes = bookingGoogleScopes }) {
  const calls = [];
  const request = async (url, options) => {
    calls.push(url);
    assert.equal(options.redirect, "error");
    switch (new URL(url).hostname) {
      case "oauth2.googleapis.com":
        assert.equal(options.body.get("client_id"), `fake-${prefix}-client`);
        assert.equal(options.body.get("client_secret"), `fake-${prefix}-secret`);
        assert.equal(options.body.get("refresh_token"), `fake-${prefix}-token`);
        return Response.json({ access_token: "fake-access", scope: scopes.join(" ") });
      case "openidconnect.googleapis.com":
        assert.equal(options.headers.Authorization, "Bearer fake-access");
        return Response.json({ email: account, email_verified: verified });
      case "www.googleapis.com":
        assert.equal(options.headers.Authorization, "Bearer fake-access");
        assert.ok(url.endsWith(encodeURIComponent(prefix === "office" ? productionCalendar : stagingCalendar)));
        return Response.json(calendar);
      default:
        assert.fail("Unexpected request");
    }
  };
  return { request, calls };
}

test("simulation is the default and does not contact Google even with both credential sets present", async () => {
  let calls = 0;
  const request = async () => { calls++; };
  assert.deepEqual(await verifyGoogleBooking(settings, request), { mode: "simulation" });
  assert.deepEqual(await verifyGoogleBooking(config("simulation"), request), { mode: "simulation" });
  assert.equal(calls, 0);
});

test("missing selected config, shared settings and invalid modes fail before requesting Google", async () => {
  let calls = 0;
  const request = async () => { calls++; };
  await assert.rejects(verifyGoogleBooking(config("production", {
    RIDOH_BOOKING_PRODUCTION_REFRESH_TOKEN: undefined,
  }), request), /incomplete/);
  await assert.rejects(verifyGoogleBooking(config("production", {
    RIDOH_BOOKING_PRODUCTION_CALENDAR_ID: stagingCalendar,
  }), request), /must be separate/);
  await assert.rejects(verifyGoogleBooking(config("staging", {
    RIDOH_BOOKING_STAGING_CALENDAR_ID: staging,
  }), request), /Invalid configured booking calendar/);
  await assert.rejects(verifyGoogleBooking(config("auto"), request), /Invalid Google booking mode/);
  assert.equal(calls, 0);
});

test("swapped Google identities and unverified senders are refused with no fallback", async () => {
  for (const [mode, account, prefix, verified] of [
    ["production", staging, "office", true],
    ["staging", office, "stage", true],
    ["production", office, "office", false],
  ]) {
    const { request, calls } = mockGoogle({ account, prefix, verified });
    await assert.rejects(verifyGoogleBooking(config(mode), request), /sender is not authorized/);
    assert.equal(calls.length, 2);
  }
});

test("wrong, deleted, shared and unverified calendars are refused", async () => {
  const owned = { id: productionCalendar, dataOwner: office, accessRole: "owner" };
  for (const override of [
    { id: "different@group.calendar.google.com" },
    { deleted: true },
    { dataOwner: staging },
    { dataOwner: undefined },
    { accessRole: "writer" },
  ]) {
    const { request, calls } = mockGoogle({ account: office, calendar: { ...owned, ...override } });
    await assert.rejects(verifyGoogleBooking(config("production"), request), /does not own/);
    assert.equal(calls.length, 3);
  }
});

test("only the selected account becomes the verified sender and reply address", async () => {
  for (const [mode, account, calendarId, prefix] of [
    ["production", office, productionCalendar, "office"],
    ["staging", staging, stagingCalendar, "stage"],
  ]) {
    const { request } = mockGoogle({ account, prefix, calendar: {
      id: calendarId, dataOwner: account, accessRole: "owner",
    } });
    assert.deepEqual(await verifyGoogleBooking(config(mode), request), {
      mode, calendarId, from: account, replyTo: account,
    });
  }
});

test("a grant without Gmail send permission cannot authorize booking", async () => {
  const { request, calls } = mockGoogle({ account: office, scopes: bookingGoogleScopes.slice(0, -1) });
  await assert.rejects(verifyGoogleBooking(config("production"), request), /missing required permissions/);
  assert.equal(calls.length, 1);
});

test("the provider operation runs only after both checks and gets the same verified grant", async () => {
  const operation = async ({ authorization, headers }) => {
    assert.equal(authorization.from, office);
    assert.equal(authorization.replyTo, office);
    assert.equal(authorization.calendarId, productionCalendar);
    assert.deepEqual(headers, { Authorization: "Bearer fake-access" });
    return "verified operation";
  };
  const allowed = mockGoogle({ account: office, calendar: {
    id: productionCalendar, dataOwner: office, accessRole: "owner",
  } });
  const wrongSender = mockGoogle({ account: staging });
  const wrongCalendar = mockGoogle({ account: office, calendar: {
    id: productionCalendar, dataOwner: staging, accessRole: "owner",
  } });
  const blocked = () => assert.fail("Provider operation must not run");
  assert.deepEqual(await withVerifiedGoogleBooking(settings, blocked), { mode: "simulation" });
  await assert.rejects(withVerifiedGoogleBooking(config("production"), blocked, wrongSender.request), /sender/);
  await assert.rejects(withVerifiedGoogleBooking(config("production"), blocked, wrongCalendar.request), /does not own/);
  assert.equal(await withVerifiedGoogleBooking(config("production"), operation, allowed.request), "verified operation");
});

test("staging preview is logistics-only with a strict recipient allowlist", () => {
  assert.deepEqual(previewStagingInvitation(), {
    from: staging, to: office, replyTo: staging,
    subject: "[TEST] RIDOH appointment",
    startsAt: "2030-01-14T09:00:00Z", endsAt: "2030-01-14T09:30:00Z", timeZone: "Africa/Lagos",
    text: "This is a fictional RIDOH booking test. Monday, 14 January 2030, 10:00–10:30 WAT.",
  });
  assert.equal(previewStagingInvitation(staging).to, staging);
  assert.throws(() => previewStagingInvitation("different@example.invalid"), /recipient is not authorized/);
});
