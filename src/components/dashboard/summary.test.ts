import { describe, expect, it } from "vitest";
import { WeeklyResult } from "features/week/types";
import { money, percent } from "components/week/format";
import { performanceSummary, weekSpan } from "./summary";

function week(total: string | null): WeeklyResult {
  return {
    id: total ?? "empty",
    portfolio: "p1",
    date: "2026-01-05",
    sale_profit: total,
    sale_interest: null,
    generation_profit: null,
    total_profit: total,
    net_cost_basis: null,
  };
}

describe("portfolio dashboard summary", () => {
  it("sums weekly profit through the latest week", () => {
    expect(performanceSummary([week("4"), week("12"), week(null)])).toEqual(
      `Up ${money(16)} across 2 weeks`,
    );
    expect(performanceSummary([week("-3")])).toEqual(
      `Down ${money(3)} across 1 week`,
    );
    expect(performanceSummary([week("0")])).toEqual(
      `Flat ${money(0)} across 1 week`,
    );
    expect(performanceSummary([])).toEqual(null);
  });

  it("names the best week, the worst week, and the latest yield", () => {
    const weeks: WeeklyResult[] = [
      {
        ...week("4"),
        id: "w1",
        date: "2026-01-05",
        sale_interest: "0.01",
      },
      {
        ...week("16"),
        id: "w2",
        date: "2026-02-02",
        sale_interest: "0.02",
      },
      {
        ...week("-3"),
        id: "w3",
        date: "2026-01-12",
        sale_interest: null,
      },
    ];
    expect(weekSpan(weeks)).toEqual(
      `Best week Feb 2, 26 at ${money(16)}. Worst week Jan 12, 26 at ${money(-3)}. Bond equivalent yield ${percent(0.02)}.`,
    );
    expect(weekSpan([])).toEqual(null);
  });
});
