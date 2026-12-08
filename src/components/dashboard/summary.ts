import dayjs from "dayjs";
import { FundVersion, WeeklyResult } from "features/week/types";
import { money } from "components/week/format";

const QUIET_ACTIONS = new Set(["", "FLOAT", "HOLD"]);

const ACTION_LABELS: Record<string, string> = {
  BUY: "Buy",
  SELL_REALLOCATE_SHARES: "Sell and reallocate",
  SELL_REMOVE_SHARES: "Sell and remove",
  ADD: "Add",
  REMOVE: "Remove",
  HOLD_AND_ADD: "Hold and add",
  HOLD_AND_REMOVE: "Hold and remove",
};

function actionLabel(action: string) {
  return ACTION_LABELS[action] ?? action;
}

export function performanceSummary(weeks: WeeklyResult[]): string | null {
  let total = 0;
  let count = 0;
  for (const week of weeks) {
    if (week.total_profit == null || week.total_profit === "") {
      continue;
    }
    const value = Number(week.total_profit);
    if (Number.isNaN(value)) {
      continue;
    }
    total += value;
    count += 1;
  }
  if (count === 0) {
    return null;
  }
  const amount = money(Math.abs(total));
  const weeksLabel = count === 1 ? "1 week" : `${count} weeks`;
  if (total > 0) {
    return `Up ${amount} across ${weeksLabel}`;
  }
  if (total < 0) {
    return `Down ${amount} across ${weeksLabel}`;
  }
  return `Flat ${amount} across ${weeksLabel}`;
}

export function latestAction(fundVersions: FundVersion[]): string | null {
  const candidates: Array<{ at: string; label: string }> = [];
  for (const fundVersion of fundVersions) {
    for (const allocation of fundVersion.allocations) {
      if (QUIET_ACTIONS.has(allocation.version_action)) {
        continue;
      }
      const shares =
        allocation.modify_shares > 0
          ? ` · ${allocation.modify_shares} shares`
          : "";
      candidates.push({
        at: allocation.updated_at ?? "",
        label: `${fundVersion.fund_name} · ${allocation.ticker} · ${actionLabel(allocation.version_action)}${shares}`,
      });
    }
    if (
      fundVersion.version_action &&
      !QUIET_ACTIONS.has(fundVersion.version_action)
    ) {
      const shares =
        fundVersion.modify_shares > 0
          ? ` · ${fundVersion.modify_shares} shares`
          : "";
      candidates.push({
        at: fundVersion.updated_at ?? "",
        label: `${fundVersion.fund_name} · ${actionLabel(fundVersion.version_action)}${shares}`,
      });
    }
  }
  candidates.sort((left, right) => right.at.localeCompare(left.at));
  const latest = candidates[0];
  if (!latest) {
    return null;
  }
  const day = latest.at.slice(0, 10);
  const dated = dayjs(day);
  if (!dated.isValid()) {
    return latest.label;
  }
  return `${latest.label} · ${dated.format("MMM D, YY")}`;
}
