import {
  AllocationHistory,
  CandlePeriod,
  TickerCandles,
} from "features/week/types";
import { calendarDay } from "./versionView";

export const CONFIDENCE_PRESETS = [100, 75, 50, 25, 10] as const;

export const CANDLE_CHART_LIMIT = 26;

export const CADENCE_LABELS: Record<CandlePeriod, string> = {
  weekly: "Week",
  monthly: "Month",
  quarterly: "Quarter",
};

export function parseConfidenceInput(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 0 || parsed > 100) {
    return null;
  }
  return parsed;
}

export function localCalendarDay(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parts(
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

export function cadenceRecommended(period: CandlePeriod, day: string): boolean {
  const parsed = parts(day);
  if (!parsed) {
    return false;
  }
  if (period === "weekly") {
    return true;
  }
  if (period === "monthly") {
    return parsed.date >= 1;
  }
  return parsed.date >= 1;
}

export function cadencePrompt(period: CandlePeriod): string {
  if (period === "weekly") {
    return "Recommended this week";
  }
  if (period === "monthly") {
    return "Recommended this month";
  }
  return "Recommended this quarter";
}

export type TrendPoint = {
  id: string;
  date: string;
  weekly: number;
  monthly: number;
  quarterly: number;
  current: boolean;
};

export function trendPoints(
  history: AllocationHistory[],
  currentId: string,
): TrendPoint[] {
  return history
    .map((row) => {
      const date = calendarDay(row.started_at);
      if (!date) {
        return null;
      }
      return {
        id: row.id,
        date,
        weekly: row.weekly_confidence,
        monthly: row.monthly_confidence,
        quarterly: row.quarterly_confidence,
        current: row.id === currentId,
      };
    })
    .filter((point): point is TrendPoint => point != null);
}

export type CandleBar = {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  complete: boolean;
};

export function candleBars(
  candles: TickerCandles | null | undefined,
): CandleBar[] {
  if (!candles) {
    return [];
  }
  return candles.bars
    .map((bar) => {
      const open = Number(bar.open);
      const high = Number(bar.high);
      const low = Number(bar.low);
      const close = Number(bar.close);
      if (
        bar.open == null ||
        bar.high == null ||
        bar.low == null ||
        bar.close == null ||
        [open, high, low, close].some((value) => Number.isNaN(value))
      ) {
        return null;
      }
      return {
        date: bar.date.slice(0, 10),
        open,
        high,
        low,
        close,
        complete: bar.complete,
      };
    })
    .filter((bar): bar is CandleBar => bar != null);
}

export function nearestIndex(
  x: number,
  count: number,
  left: number,
  width: number,
): number {
  if (count <= 1 || width <= 0) {
    return 0;
  }
  const ratio = Math.min(1, Math.max(0, (x - left) / width));
  return Math.round(ratio * (count - 1));
}

export function breakShare(value: string | null | undefined): string {
  if (value == null || value === "") {
    return "unseen";
  }
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return "unseen";
  }
  return `${Math.round(parsed * 100)}%`;
}
