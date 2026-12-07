import {
  balanceToneFromRemaining,
  unavailable,
  type UsageDetail,
  type UsageReport,
} from "@getpaseo/plugin/server/usage";
import { z } from "zod";

export const statusResponseSchema = z.object({
  credits: z.number(),
  email: z.string().optional(),
  subscription_plan_type: z.string().nullable().optional(),
});

export type HiggsfieldStatus = z.infer<typeof statusResponseSchema>;

export function formatPlanLabel(plan: string | null | undefined): string | undefined {
  if (!plan) return undefined;
  const trimmed = plan.trim();
  if (!trimmed) return undefined;
  return trimmed
    .split(/[_-\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

export function reportFromStatus(status: HiggsfieldStatus): UsageReport {
  const planLabel = formatPlanLabel(status.subscription_plan_type);
  const details: UsageDetail[] = [];
  if (status.email) {
    details.push({ id: "account", label: "Account", value: status.email });
  }
  if (planLabel) {
    details.push({ id: "plan", label: "Plan", value: planLabel });
  }

  return {
    status: "available",
    planLabel,
    windows: [],
    balances: [
      {
        id: "credits",
        label: "Credits",
        remaining: status.credits,
        unit: "credits",
        tone: balanceToneFromRemaining(status.credits),
      },
    ],
    details,
  };
}

export function parseStatusOutput(stdout: string): UsageReport {
  const parsed: unknown = JSON.parse(stdout);
  return reportFromStatus(statusResponseSchema.parse(parsed));
}

export function classifyCliError(stderr: string, stdout: string): UsageReport {
  const combined = `${stderr}\n${stdout}`.trim();
  const lower = combined.toLowerCase();

  if (
    lower.includes("not logged in") ||
    lower.includes("unauthorized") ||
    lower.includes("expired") ||
    lower.includes("auth login") ||
    lower.includes("401") ||
    lower.includes("403")
  ) {
    return unavailable({
      kind: "expired",
      expiresAt: new Date().toISOString(),
      refreshedBy: "higgsfield auth login",
    });
  }

  if (lower.includes("no workspace selected")) {
    return unavailable({
      kind: "no_quota",
      detail: "No Higgsfield workspace selected — run: higgsfield workspace set <id>",
    });
  }

  const firstLine = combined
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);

  return {
    status: "error",
    error: firstLine ?? "higgsfield CLI failed",
  };
}
