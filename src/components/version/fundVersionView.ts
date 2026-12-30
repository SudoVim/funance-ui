import {
  Allocation,
  CandlePeriod,
  FundVersion,
  PortfolioVersion,
  TickerCandles,
  VersionAllocation,
} from "features/week/types";
import { ActionTone } from "./versionView";

export const POSITION_ACTIONS = [
  "FLOAT",
  "HOLD",
  "SELL_REALLOCATE_SHARES",
  "SELL_REMOVE_SHARES",
  "BUY",
] as const;

export const CANDLE_PERIODS: CandlePeriod[] = [
  "weekly",
  "monthly",
  "quarterly",
];

export type AllocationRowData = Allocation & {
  start_value?: string | null;
  end_value?: string | null;
};

export function positionActionTone(
  action: string | null | undefined,
): ActionTone {
  if (action === "BUY") {
    return "add";
  }
  if (action === "SELL_REMOVE_SHARES" || action === "SELL_REALLOCATE_SHARES") {
    return "remove";
  }
  return "flat";
}

export function positionActionUsesShares(
  action: string | null | undefined,
): boolean {
  return (
    action === "BUY" ||
    action === "SELL_REMOVE_SHARES" ||
    action === "SELL_REALLOCATE_SHARES"
  );
}

export function positionActionLabel(
  action: string | null | undefined,
  shares: number | null | undefined,
): string {
  const name = action?.trim() || "—";
  if (!positionActionUsesShares(action) || shares == null) {
    return name;
  }
  return `${name} · ${shares} ${shares === 1 ? "share" : "shares"}`;
}

export function allocationCurrentValue(
  version: Pick<PortfolioVersion, "active">,
  allocation: Pick<AllocationRowData, "position_value" | "end_value">,
): string | null {
  if (version.active) {
    return allocation.position_value ?? null;
  }
  return allocation.end_value ?? null;
}

export function mergeAllocationRows(
  allocations: Allocation[],
  snapshots: VersionAllocation[] | undefined,
): AllocationRowData[] {
  const byTicker = new Map(
    (snapshots ?? []).map((snapshot) => [snapshot.ticker_symbol, snapshot]),
  );
  return allocations.map((allocation) => {
    const snapshot = byTicker.get(allocation.ticker);
    if (!snapshot) {
      return allocation;
    }
    return {
      ...allocation,
      start_value: snapshot.start_value ?? allocation.start_value,
      end_value: snapshot.end_value ?? allocation.end_value,
      position_value: allocation.position_value ?? snapshot.position_value,
    };
  });
}

export function sortAllocationsByShares(
  allocations: AllocationRowData[],
): AllocationRowData[] {
  return [...allocations].sort((left, right) => {
    const byShares = right.shares - left.shares;
    if (byShares !== 0) {
      return byShares;
    }
    return left.ticker.localeCompare(right.ticker);
  });
}

export function budgetDeltaSharesText(
  value: string | number | null | undefined,
): string {
  if (value == null || value === "") {
    return "—";
  }
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return String(value);
  }
  const rounded = parsed.toFixed(2);
  return parsed > 0 ? `+${rounded}` : rounded;
}

export function fundVersionCurrentValue(
  version: Pick<PortfolioVersion, "active">,
  fund: Pick<FundVersion, "position_value" | "end_value">,
): string | null {
  if (version.active) {
    return fund.position_value ?? null;
  }
  return fund.end_value ?? null;
}

function odds(share: string | null | undefined): string {
  if (share == null || share === "") {
    return "unseen";
  }
  const parsed = Number(share);
  if (Number.isNaN(parsed)) {
    return "unseen";
  }
  return `${Math.round(parsed * 100)}%`;
}

function level(value: string | null | undefined): string {
  if (value == null || value === "") {
    return "—";
  }
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return value;
  }
  const places = Math.abs(parsed) >= 1 ? 2 : 4;
  return parsed.toFixed(places);
}

export function rangeReadingText(
  candles: TickerCandles | null | undefined,
): string {
  if (!candles) {
    return "—";
  }
  const high = candles.break_levels?.high;
  const low = candles.break_levels?.low;
  if (high == null || low == null) {
    return "—";
  }
  const probabilities = candles.break_probabilities;
  const upside = probabilities?.available
    ? odds(probabilities.upside)
    : "unseen";
  const downside = probabilities?.available
    ? odds(probabilities.downside)
    : "unseen";
  const inside = probabilities?.available
    ? odds(probabilities.inside)
    : "unseen";
  return `↑ ${upside} · ${level(high)} · ↓ ${downside} · ${level(low)} · ${inside} inside`;
}

export function confidenceInteger(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) {
    return "—";
  }
  return String(value);
}

/** Sum allocation `shares` across positions (fund allocation units, not brokerage). */
export function sumAllocationFundShares(
  allocations: Array<{ shares?: number }>,
): number {
  return allocations.reduce(
    (total, allocation) => total + (allocation.shares ?? 0),
    0,
  );
}

/** Subtitle for the total fund shares figure: allocated pool vs unallocated remainder. */
export function totalFundSharesDetail(
  allocated: number,
  remaining: number | null | undefined,
): string | undefined {
  if (remaining == null) {
    return undefined;
  }
  const allocatedLabel = `${allocated} allocated`;
  const remainingLabel = `${remaining} remaining`;
  return `${allocatedLabel} · ${remainingLabel}`;
}
