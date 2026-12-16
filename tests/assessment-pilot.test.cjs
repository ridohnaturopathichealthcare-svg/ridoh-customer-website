const assert = require("node:assert/strict");
const { test } = require("node:test");
const { submitPilotFixture, isAssessmentPilotEnabled } = require("../src/lib/assessment-pilot.ts");

test("the pilot defaults off and requires explicit opt-in in development", () => {
  for (const [environment, flag] of [
    ["development", undefined],
    ["development", "false"],
    ["production", "true"],
    ["test", "true"],
  ]) {
    const enabled = isAssessmentPilotEnabled(environment, flag);
    assert.equal(enabled, false);
    assert.equal(submitPilotFixture(enabled, null), null);
  }
  assert.equal(isAssessmentPilotEnabled("development", "true"), true);
});

test("a repeat submission reuses the original draft and queue entry", () => {
  const created = submitPilotFixture(true, null);
  assert.equal(created.brief.status, "Draft");
  assert.match(created.brief.caregiverGoal, /transitions/);
  assert.deepEqual(created.queueEntry, { reference: "PILOT-001", status: "Awaiting review" });
  assert.equal(submitPilotFixture(true, created), created);
});
