import { describe, expect, it } from "vitest";
import { FundVersion, WeeklyResult } from "features/week/types";
import { money, percent } from "components/week/format";
import { latestAction, performanceSummary, weekSpan } from "./summary";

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

function fund(overrides: Partial<FundVersion> = {}): FundVersion {
  return {
    id: "f1",
    fund: "fund-1",
    fund_name: "Growth",
    portfolio_version: "v1",
    active: true,
    portfolio_shares: 10,
    version_action: "HOLD",
    modify_shares: 0,
    suggested_portfolio_change: null,
    suggested_portfolio_change_value: null,
    allocations: [],
    ...overrides,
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

  it("picks the newest action and skips holds", () => {
    const older = fund({
      allocations: [
        {
          id: "a1",
          version: "f1",
          ticker: "AAPL",
          current_price: null,
          weekly_confidence: 0,
          monthly_confidence: 0,
          quarterly_confidence: 0,
          shares: 1,
          version_action: "BUY",
          modify_shares: 2,
          position_shares: 1,
          budget_delta_shares: null,
          suggested_shares: null,
          suggested_change: null,
          updated_at: "2026-01-01T00:00:00Z",
        },
      ],
    });
    const newer = fund({
      id: "f2",
      fund_name: "Income",
      updated_at: "2026-03-02T00:00:00Z",
      version_action: "ADD",
      modify_shares: 4,
      allocations: [
        {
          id: "a2",
          version: "f2",
          ticker: "SGOV",
          current_price: null,
          weekly_confidence: 0,
          monthly_confidence: 0,
          quarterly_confidence: 0,
          shares: 1,
          version_action: "HOLD",
          modify_shares: 0,
          position_shares: 1,
          budget_delta_shares: null,
          suggested_shares: null,
          suggested_change: null,
          updated_at: "2026-04-01T00:00:00Z",
        },
      ],
    });
    expect(latestAction([older, newer])).toEqual(
      "Income · Add · 4 shares · Mar 2, 26",
    );
    expect(latestAction([fund()])).toEqual(null);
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
      `Best week Feb 2, 26 at ${money(16)}. Worst week Jan 12, 26 at ${money(-3)}. Latest yield ${percent(0.02)}.`,
    );
    expect(weekSpan([])).toEqual(null);
  });
});
