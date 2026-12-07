import assert from "node:assert/strict";
import {
  classifyCliError,
  formatPlanLabel,
  parseStatusOutput,
} from "../server/parse.ts";

let failures = 0;
const check = (name, fn) => {
  try {
    fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`, error);
    failures++;
  }
};

check("parses status JSON into credit balance and details", () => {
  const report = parseStatusOutput(
    JSON.stringify({
      credits: 1029,
      email: "user@example.com",
      subscription_plan_type: "standby",
    }),
  );
  assert.equal(report.status, "available");
  assert.equal(report.planLabel, "Standby");
  assert.deepEqual(report.windows, []);
  assert.deepEqual(report.balances, [
    {
      id: "credits",
      label: "Credits",
      remaining: 1029,
      unit: "credits",
      tone: "ok",
    },
  ]);
  assert.deepEqual(report.details, [
    { id: "account", label: "Account", value: "user@example.com" },
    { id: "plan", label: "Plan", value: "Standby" },
  ]);
});

check("marks zero credits as danger tone", () => {
  const report = parseStatusOutput(
    JSON.stringify({
      credits: 0,
      subscription_plan_type: "pro_max",
    }),
  );
  assert.equal(report.status, "available");
  assert.equal(report.planLabel, "Pro Max");
  assert.equal(report.balances?.[0]?.tone, "danger");
});

check("formats plan labels cleanly", () => {
  assert.equal(formatPlanLabel("standby"), "Standby");
  assert.equal(formatPlanLabel("creator_pro"), "Creator Pro");
  assert.equal(formatPlanLabel(null), undefined);
  assert.equal(formatPlanLabel("  "), undefined);
});

check("classifies missing workspace error", () => {
  const report = classifyCliError("Error: No workspace selected.\nHint: Run: hf workspace set <id>", "");
  assert.equal(report.status, "unavailable");
  if (report.status === "unavailable") {
    assert.equal(report.problem.kind, "no_quota");
  }
});

check("classifies auth error as expired", () => {
  const report = classifyCliError("Error: Not logged in. Run higgsfield auth login", "");
  assert.equal(report.status, "unavailable");
  if (report.status === "unavailable") {
    assert.equal(report.problem.kind, "expired");
    assert.equal(report.problem.refreshedBy, "higgsfield auth login");
  }
});

check("classifies generic CLI error", () => {
  const report = classifyCliError("network timeout", "");
  assert.deepEqual(report, { status: "error", error: "network timeout" });
});

process.exit(failures ? 1 : 0);
