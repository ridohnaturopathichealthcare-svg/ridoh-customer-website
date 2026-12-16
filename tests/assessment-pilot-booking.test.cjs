const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const { registerHooks } = require("node:module");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { NextRequest } = require("next/server");

const lib = path.resolve(__dirname, "../src/lib");
const bookingPath = path.join(lib, "assessment-pilot-booking-storage.ts");
const resolveHook = `({ resolve(specifier, context, next) {
  const file = (filename) => next(require("node:url").pathToFileURL(filename).href, context);
  if (specifier === "./assessment-pilot-booking") return file(${JSON.stringify(path.join(lib, "assessment-pilot-booking.ts"))});
  if (specifier.startsWith("@/lib/")) return file(${JSON.stringify(lib + path.sep)} + specifier.slice(6) + ".ts");
  if (specifier === "next/server") return file(${JSON.stringify(require.resolve("next/server"))});
  return next(specifier, context);
} })`;
const hooks = registerHooks(eval(resolveHook));
const { readBooking, updateBooking } = require(bookingPath);
const { GET, POST } = require("../src/app/api/assessment-pilot/booking/route.ts");
hooks.deregister();

const confirm = { action: "confirm", version: 0, slotId: "slot-1" };

function setup(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ridoh-booking-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

function enableRoute(t, root, flag, calendarFailure) {
  const values = {
    NODE_ENV: "development",
    RIDOH_ASSESSMENT_PILOT: flag,
    RIDOH_ASSESSMENT_PILOT_DIR: root,
    RIDOH_ASSESSMENT_PILOT_FAKE_CALENDAR_FAIL: calendarFailure,
  };
  for (const [key, value] of Object.entries(values)) {
    const old = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
    t.after(() => {
      if (old === undefined) delete process.env[key];
      else process.env[key] = old;
    });
  }
}

function post(command) {
  return POST(new NextRequest("http://localhost/api/assessment-pilot/booking", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(command),
  }));
}

test("booking endpoint is unavailable with the flag unset", async (t) => {
  const root = setup(t);
  enableRoute(t, root);
  assert.equal((await GET()).status, 404);
  assert.equal((await post(confirm)).status, 404);
  assert.deepEqual(fs.readdirSync(root), []);
});

test("double-click, concurrent conflicts and fresh-process retries create one event and confirmation", async (t) => {
  const root = setup(t);
  enableRoute(t, root, "true");
  const requests = await Promise.all([post(confirm), post(confirm), post(confirm), post(confirm)]);
  assert.ok(requests.every((response) => response.status === 200));
  const results = await Promise.all(requests.map((response) => response.json()));
  assert.equal(results.filter(({ outcome }) => outcome === "updated").length, 1);
  assert.equal(results.filter(({ outcome }) => outcome === "replayed").length, 3);
  const booked = results[0].snapshot;
  assert.ok(results.every(({ snapshot }) => snapshot.appointment.calendarEvent.id === booked.appointment.calendarEvent.id &&
    snapshot.appointment.confirmation.id === booked.appointment.confirmation.id));
  assert.equal((await post({ ...confirm, slotId: "slot-2" })).status, 409);

  const retried = JSON.parse(execFileSync(process.execPath, ["-e", `
    require("node:module").registerHooks(${resolveHook});
    require(process.argv[1]).updateBooking(process.argv[2], JSON.parse(process.argv[3]))
      .then(result => console.log(JSON.stringify(result)))
      .catch(error => { console.error(error); process.exitCode = 1; });
  `, bookingPath, root, JSON.stringify(confirm)], { encoding: "utf8" }));
  assert.deepEqual(retried, { snapshot: booked, outcome: "replayed" });
  assert.deepEqual(fs.readdirSync(path.join(root, "booking")), ["1.json"]);
});

test("unavailable slot returns alternatives without reserving or generating previews", async (t) => {
  const root = setup(t);
  enableRoute(t, root, "true");
  const initial = await (await GET()).json();
  assert.deepEqual(initial.available.map(({ id }) => id), ["slot-1", "slot-2"]);
  const response = await post({ ...confirm, slotId: "slot-3" });
  assert.equal(response.status, 409);
  assert.deepEqual(await response.json(), { snapshot: initial, outcome: "unavailable" });
  assert.deepEqual(fs.readdirSync(path.join(root, "booking")), []);
});

test("calendar failure returns a failure response and produces no event, confirmation or reminders", async (t) => {
  const root = setup(t);
  enableRoute(t, root, "true", "true");
  const response = await post(confirm);
  assert.equal(response.status, 503);
  const result = await response.json();
  assert.equal(result.outcome, "calendar-failed");
  assert.equal(result.snapshot.appointment, null);
  assert.deepEqual(fs.readdirSync(path.join(root, "booking")), []);
});

test("rescheduling replaces reminders and cancellation clears them and releases the slot", async (t) => {
  const root = setup(t);
  const original = (await updateBooking(root, confirm)).snapshot.appointment;
  const previews = JSON.stringify([original.calendarEvent, original.confirmation]);
  assert.doesNotMatch(previews, /Sample Child|caregiver|transitions|PILOT-001|Dr\. Sample/);
  const reschedule = { action: "reschedule", version: 1, slotId: "slot-2" };
  const failed = await updateBooking(root, reschedule, true);
  assert.equal(failed.outcome, "calendar-failed");
  assert.deepEqual(failed.snapshot.appointment, original);
  const moved = (await updateBooking(root, reschedule)).snapshot;
  assert.equal(moved.appointment.calendarEvent.id, original.calendarEvent.id);
  assert.equal(moved.appointment.calendarEvent.startsAt, "2030-01-14T13:00:00Z");
  assert.deepEqual(moved.appointment.reminders, ["2030-01-13T13:00:00.000Z", "2030-01-14T12:00:00.000Z"]);
  assert.ok(moved.appointment.reminders.every((time) => !original.reminders.includes(time)));
  assert.deepEqual(await updateBooking(root, reschedule), { snapshot: moved, outcome: "replayed" });
  assert.equal((await updateBooking(root, confirm)).outcome, "stale");
  const cancel = { action: "cancel", version: 2 };
  const cancelled = (await updateBooking(root, cancel)).snapshot;
  assert.equal(cancelled.appointment, null);
  assert.deepEqual(cancelled.available.map(({ id }) => id), ["slot-1", "slot-2"]);
  assert.deepEqual(await updateBooking(root, cancel), { snapshot: cancelled, outcome: "replayed" });
  assert.deepEqual(await readBooking(root), cancelled);
});
