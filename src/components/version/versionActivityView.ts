import {
  VersionActivity,
  VersionActivityAction,
  VersionActivityFundRef,
  VersionActivityGeneration,
  VersionActivitySale,
} from "features/week/types";

export type ActivityRowBundle = Pick<
  VersionActivity,
  "actions" | "sales" | "generations"
>;

export const VERSION_ACTIVITY_ROW_CAP = 5;

export type TickerVersionActivity = {
  actions: VersionActivityAction[];
  sales: VersionActivitySale[];
  generations: VersionActivityGeneration[];
};

export function formatRecentActivityWindow(
  windowStart: string,
  windowEnd: string,
  tradeWindowDays: number,
): string {
  if (windowStart === windowEnd) {
    return `${windowStart} (${tradeWindowDays} days)`;
  }
  return `${windowStart} through ${windowEnd}`;
}

export function formatActivityWindow(
  windowStart: string,
  windowEnd: string | null,
  active = true,
): string {
  if (!windowEnd) {
    if (!active) {
      return `${windowStart} onward (open-ended window on server)`;
    }
    return `${windowStart} through today`;
  }
  if (windowStart === windowEnd) {
    return windowStart;
  }
  return `${windowStart} through ${windowEnd}`;
}

export function activityFundNames(funds: VersionActivityFundRef[]): string {
  if (funds.length === 0) {
    return "—";
  }
  return funds.map((fund) => fund.name).join(", ");
}

export function capActivityRows<T>(
  rows: T[],
  expanded: boolean,
): {
  visible: T[];
  hiddenCount: number;
} {
  if (expanded || rows.length <= VERSION_ACTIVITY_ROW_CAP) {
    return { visible: rows, hiddenCount: 0 };
  }
  return {
    visible: rows.slice(0, VERSION_ACTIVITY_ROW_CAP),
    hiddenCount: rows.length - VERSION_ACTIVITY_ROW_CAP,
  };
}

export function filterActivityByTicker(
  activity: ActivityRowBundle,
  ticker: string,
): TickerVersionActivity {
  const symbol = ticker.toUpperCase();
  const matches = (value: string) => value.toUpperCase() === symbol;
  return {
    actions: activity.actions.filter((row) => matches(row.ticker)),
    sales: activity.sales.filter((row) => matches(row.ticker)),
    generations: activity.generations.filter((row) => matches(row.ticker)),
  };
}

export function activityForTicker(
  activity: ActivityRowBundle | null | undefined,
  ticker: string,
): TickerVersionActivity | null {
  if (
    !activity ||
    !Array.isArray(activity.actions) ||
    !Array.isArray(activity.sales) ||
    !Array.isArray(activity.generations)
  ) {
    return null;
  }
  const slice = filterActivityByTicker(activity, ticker);
  if (
    slice.actions.length === 0 &&
    slice.sales.length === 0 &&
    slice.generations.length === 0
  ) {
    return null;
  }
  return slice;
}

export function activePortfolioVersionId(
  versions: { id: string; active?: boolean }[],
): string | null {
  return versions.find((version) => version.active)?.id ?? null;
}

export function tickerActivityHasRows(
  slice: TickerVersionActivity | null | undefined,
): boolean {
  if (!slice) {
    return false;
  }
  return (
    slice.actions.length > 0 ||
    slice.sales.length > 0 ||
    slice.generations.length > 0
  );
}

export function tradeActionLabel(
  action: VersionActivityAction["action"],
): string {
  return action === "buy" ? "Buy" : "Sell";
}
