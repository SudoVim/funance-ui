export const ACCOUNTS = "accounts";
export const PERFORMANCE = "performance";
export const VERSION = "version";

export const WEEK_STEPS = [
  { id: ACCOUNTS, label: "Accounts", to: "/app/week/accounts" },
  { id: PERFORMANCE, label: "Performance", to: "/app/week/performance" },
  { id: VERSION, label: "Version", to: "/app/week/version" },
] as const;

export type WeekStepId = (typeof WEEK_STEPS)[number]["id"];

const WEEK_STEP_IDS = new Set<string>(WEEK_STEPS.map((step) => step.id));

export function weekStepId(step: string | undefined): WeekStepId {
  if (step && WEEK_STEP_IDS.has(step)) {
    return step as WeekStepId;
  }
  return ACCOUNTS;
}

export function weekStepPath(id: WeekStepId): string {
  return `/app/week/${id}`;
}
