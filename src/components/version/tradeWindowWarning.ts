import { Allocation, FundVersion } from "features/week/types";
import { localCalendarDay } from "./confidenceView";
import { calendarDay } from "./versionView";

/** Default wash-sale lookback when the API omits `trade_window_days`. */
export const DEFAULT_TRADE_WINDOW_DAYS = 30;

export type TradeWindowContext = Pick<
  FundVersion,
  "trade_window_as_of" | "trade_window_days"
>;

export type TradeWindowBadgeModel = {
  label: string;
  hint: string;
};

export function isPlannedPositionSell(
  action: string | null | undefined,
): boolean {
  return (
    action === "SELL_REMOVE_SHARES" || action === "SELL_REALLOCATE_SHARES"
  );
}

/**
 * Monday session date when the next brokerage order would go out (local calendar).
 * On Monday, that session is today; otherwise the next Monday.
 */
export function saleOrderSessionCalendarDay(now = new Date()): string {
  const weekday = now.getDay();
  let daysUntilMonday: number;
  if (weekday === 1) {
    daysUntilMonday = 0;
  } else if (weekday === 0) {
    daysUntilMonday = 1;
  } else {
    daysUntilMonday = 8 - weekday;
  }
  const session = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysUntilMonday,
  );
  return localCalendarDay(session);
}

export type TradeWindowAsOfOptions = {
  /** Anchor the wash-sale lookback on the Monday sale session, not local today. */
  plannedSell?: boolean;
};

/**
 * Calendar date (`YYYY-MM-DD`) to send as `as_of` on fund-version reads.
 * Uses the sale session when warning on a planned sell; otherwise local today.
 */
export function tradeWindowAsOfParam(
  now = new Date(),
  options?: TradeWindowAsOfOptions,
): string {
  if (options?.plannedSell) {
    return saleOrderSessionCalendarDay(now);
  }
  return localCalendarDay(now);
}

export function allocationsIncludePlannedSell(
  allocations: ReadonlyArray<{ version_action?: string | null }>,
): boolean {
  return allocations.some((allocation) =>
    isPlannedPositionSell(allocation.version_action),
  );
}

export function tradeWindowAsOfForAllocations(
  allocations: ReadonlyArray<{ version_action?: string | null }>,
  now = new Date(),
): string {
  return tradeWindowAsOfParam(now, {
    plannedSell: allocationsIncludePlannedSell(allocations),
  });
}

export function tradeWindowAsOfForFundVersions(
  funds: ReadonlyArray<{
    allocations?: ReadonlyArray<{ version_action?: string | null }>;
  }>,
  now = new Date(),
): string {
  const plannedSell = funds.some((fund) =>
    allocationsIncludePlannedSell(fund.allocations ?? []),
  );
  return tradeWindowAsOfParam(now, { plannedSell });
}

function parseCalendarDay(
  day: string,
): { year: number; month: number; date: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) {
    return null;
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    date: Number(match[3]),
  };
}

/**
 * Add or subtract whole calendar days in local time. Returns `YYYY-MM-DD`.
 */
export function shiftCalendarDay(
  day: string,
  deltaDays: number,
): string | null {
  const parts = parseCalendarDay(day);
  if (!parts) {
    return null;
  }
  const date = new Date(parts.year, parts.month - 1, parts.date);
  date.setDate(date.getDate() + deltaDays);
  return localCalendarDay(date);
}

/**
 * Inclusive backward window start: `asOf` minus `windowDays` calendar days.
 */
export function tradeWindowStart(
  asOf: string,
  windowDays: number,
): string | null {
  if (windowDays < 0) {
    return null;
  }
  return shiftCalendarDay(asOf, -windowDays);
}

/**
 * Whether `tradeDay` falls in `[asOf - windowDays, asOf]` (inclusive), using
 * `YYYY-MM-DD` strings sliced from API timestamps.
 */
export function isCalendarDayInTradeWindow(
  tradeDay: string,
  asOf: string,
  windowDays: number,
): boolean {
  const day = calendarDay(tradeDay);
  if (!day) {
    return false;
  }
  const start = tradeWindowStart(asOf, windowDays);
  if (!start) {
    return false;
  }
  return day >= start && day <= asOf;
}

function resolvedWindowDays(context?: TradeWindowContext | null): number {
  const days = context?.trade_window_days;
  if (days == null || days < 0) {
    return DEFAULT_TRADE_WINDOW_DAYS;
  }
  return days;
}

function resolvedWindowAsOf(context?: TradeWindowContext | null): string {
  const fromApi = context?.trade_window_as_of;
  if (fromApi) {
    return fromApi;
  }
  return tradeWindowAsOfParam();
}

function effectiveTradeWindowDates(
  allocation: Pick<Allocation, "last_buy_on" | "last_sell_on">,
  context?: TradeWindowContext | null,
): Pick<Allocation, "last_buy_on" | "last_sell_on"> {
  const days = resolvedWindowDays(context);
  const asOf = resolvedWindowAsOf(context);
  const inWindow = (day: string | null | undefined) =>
    day != null && isCalendarDayInTradeWindow(day, asOf, days);
  return {
    last_buy_on: inWindow(allocation.last_buy_on)
      ? (allocation.last_buy_on ?? null)
      : null,
    last_sell_on: inWindow(allocation.last_sell_on)
      ? (allocation.last_sell_on ?? null)
      : null,
  };
}

/**
 * True when the allocation has buy or sell dates inside the resolved window
 * (client re-checks dates the API already filtered).
 */
export function allocationShowsTradeWindowBadge(
  allocation: Pick<Allocation, "last_buy_on" | "last_sell_on">,
  context?: TradeWindowContext | null,
): boolean {
  const effective = effectiveTradeWindowDates(allocation, context);
  return Boolean(effective.last_buy_on || effective.last_sell_on);
}

/**
 * Dotted-label tooltip for a position with recent buys or sells in the window.
 */
export function tradeWindowBadgeModel(
  allocation: Pick<Allocation, "last_buy_on" | "last_sell_on">,
  context?: TradeWindowContext | null,
  terms?: { label: string; hintLead: string; hintTail: string },
): TradeWindowBadgeModel | null {
  const effective = effectiveTradeWindowDates(allocation, context);
  if (!effective.last_buy_on && !effective.last_sell_on) {
    return null;
  }
  const days = resolvedWindowDays(context);
  const asOf = resolvedWindowAsOf(context);
  const events: string[] = [];
  if (effective.last_buy_on) {
    events.push(`last buy on ${effective.last_buy_on}`);
  }
  if (effective.last_sell_on) {
    events.push(`last sell on ${effective.last_sell_on}`);
  }
  const lead =
    terms?.hintLead ??
    "Recent realized activity in linked brokerage accounts for this ticker:";
  const tail =
    terms?.hintTail ??
    "Wash-sale awareness: trading again within this window can affect tax treatment. This is informational only and does not block saves.";
  const label = terms?.label ?? "Recent trade";
  const eventText =
    events.length === 1 ? events[0] : `${events[0]} and ${events[1]}`;
  return {
    label,
    hint: `${lead} ${eventText}. Window: ${days} calendar days through ${asOf} (inclusive). ${tail}`,
  };
}
