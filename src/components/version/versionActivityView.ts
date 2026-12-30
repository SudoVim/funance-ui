import {
  VersionActivity,
  VersionActivityAction,
  VersionActivityFundRef,
  VersionActivityGeneration,
  VersionActivitySale,
} from "features/week/types";

export const VERSION_ACTIVITY_ROW_CAP = 5;

export type TickerVersionActivity = {
  actions: VersionActivityAction[];
  sales: VersionActivitySale[];
  generations: VersionActivityGeneration[];
};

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

export function activityForTicker(
  activity: VersionActivity | null | undefined,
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
  const symbol = ticker.toUpperCase();
  const matches = (value: string) => value.toUpperCase() === symbol;
  const actions = activity.actions.filter((row) => matches(row.ticker));
  const sales = activity.sales.filter((row) => matches(row.ticker));
  const generations = activity.generations.filter((row) => matches(row.ticker));
  if (actions.length === 0 && sales.length === 0 && generations.length === 0) {
    return null;
  }
  return { actions, sales, generations };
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
