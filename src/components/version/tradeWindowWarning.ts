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

/**
 * Local calendar date (`YYYY-MM-DD`) to send as `as_of` on fund-version reads.
 * Matches the server default timezone intent: the user's today, not UTC midnight.
 */
export function tradeWindowAsOfParam(now = new Date()): string {
  return localCalendarDay(now);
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
