import dayjs from "dayjs";
import { WeeklyResult } from "features/week/types";
import { terms } from "components/terms";
import { money, percent } from "components/week/format";

export type PerformanceResult = {
  direction: "up" | "down" | "flat";
  amount: number;
  count: number;
};

export function performanceResult(
  weeks: WeeklyResult[],
): PerformanceResult | null {
  let total = 0;
  let count = 0;
  for (const week of weeks) {
    const value = numeric(week.total_profit);
    if (value == null) {
      continue;
    }
    total += value;
    count += 1;
  }
  if (count === 0) {
    return null;
  }
  return {
    direction: total > 0 ? "up" : total < 0 ? "down" : "flat",
    amount: Math.abs(total),
    count,
  };
}

export function performanceSummary(weeks: WeeklyResult[]): string | null {
  const result = performanceResult(weeks);
  if (!result) {
    return null;
  }
  const amount = money(result.amount);
  const weeksLabel = result.count === 1 ? "1 week" : `${result.count} weeks`;
  const word =
    result.direction === "up"
      ? "Up"
      : result.direction === "down"
        ? "Down"
        : "Flat";
  return `${word} ${amount} across ${weeksLabel}`;
}

function numeric(value: string | null | undefined): number | null {
  if (value == null || value === "") {
    return null;
  }
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

export type WeekHighlights = {
  best: { date: string; profit: number } | null;
  worst: { date: string; profit: number } | null;
  yieldRate: number | null;
};

export function weekHighlights(weeks: WeeklyResult[]): WeekHighlights | null {
  const scored = weeks.flatMap((week) => {
    const profit = numeric(week.total_profit);
    if (profit == null) {
      return [];
    }
    return [{ date: week.date.slice(0, 10), profit }];
  });
  const yields = weeks.flatMap((week) => {
    const rate = numeric(week.sale_interest);
    if (rate == null) {
      return [];
    }
    return [{ date: week.date.slice(0, 10), rate }];
  });
  yields.sort((left, right) => right.date.localeCompare(left.date));
  if (scored.length === 0 && yields.length === 0) {
    return null;
  }
  if (scored.length === 0) {
    return { best: null, worst: null, yieldRate: yields[0].rate };
  }
  const best = scored.reduce((left, right) =>
    right.profit > left.profit ? right : left,
  );
  const worst = scored.reduce((left, right) =>
    right.profit < left.profit ? right : left,
  );
  return {
    best,
    worst: worst.profit === best.profit ? null : worst,
    yieldRate: yields[0]?.rate ?? null,
  };
}

export function weekSpan(weeks: WeeklyResult[]): string | null {
  const highlights = weekHighlights(weeks);
  if (!highlights) {
    return null;
  }
  const dated = (day: string) => dayjs(day).format("MMM D, YY");
  const parts: string[] = [];
  if (highlights.best) {
    parts.push(
      `Best week ${dated(highlights.best.date)} at ${money(highlights.best.profit)}`,
    );
  }
  if (highlights.worst) {
    parts.push(
      `Worst week ${dated(highlights.worst.date)} at ${money(highlights.worst.profit)}`,
    );
  }
  if (highlights.yieldRate != null) {
    parts.push(`${terms.weekYield.label} ${percent(highlights.yieldRate)}`);
  }
  return `${parts.join(". ")}.`;
}
