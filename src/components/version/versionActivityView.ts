import {
  VersionActivityAction,
  VersionActivityFundRef,
} from "features/week/types";

export const VERSION_ACTIVITY_ROW_CAP = 5;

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

export function tradeActionLabel(
  action: VersionActivityAction["action"],
): string {
  return action === "buy" ? "Buy" : "Sell";
}
