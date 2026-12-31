import { describe, expect, it } from "vitest";
import { PortfolioVersion, VersionFund } from "features/week/types";
import {
  bandAt,
  contributionLines,
  drawdownLabel,
  fundCostBasis,
  fundPositionValue,
  fundSeries,
  tickerChoices,
  tickerCostBasis,
  tickerNestedBrokerageHeld,
  tickerPositionValue,
  tickerSeries,
  portfolioValuePoints,
  rangeChangeLabel,
  weeksInRange,
  spacedLabelIndexes,
  valueGap,
  valueLayers,
} from "./valueHistory";
import { money, percent } from "components/week/format";
import { withRange } from "./paths";
import { parseRange } from "./range";

function fund(
  fields: Partial<VersionFund> & { fund: string; fund_name: string },
): VersionFund {
  return {
    id: fields.fund,
    portfolio_shares: 1,
    version_action: "HOLD",
    modify_shares: 0,
    position_value: "0",
    budget: "0",
    budget_delta: "0",
    suggested_portfolio_shares: null,
    suggested_portfolio_change: null,
    ...fields,
  };
}

function version(fields: Partial<PortfolioVersion>): PortfolioVersion {
  return {
    id: "v",
    portfolio: "p1",
    parent: null,
    active: false,
    started_at: null,
    ended_at: null,
    start_cash: null,
    start_value: null,
    end_cash: null,
    end_value: null,
    current_cash: "0",
    current_value: "0",
    change: null,
    change_percent: null,
    fund_versions: [],
    ...fields,
  };
}

const closed = version({
  id: "v0",
  started_at: "2024-06-01T12:00:00Z",
  ended_at: "2025-06-01T12:00:00Z",
  start_value: "100",
  start_cash: "20",
  end_value: "150",
  end_cash: "10",
  fund_versions: [
    fund({
      fund: "g",
      fund_name: "Growth",
      start_value: "60",
      end_value: "90",
    }),
    fund({
      fund: "i",
      fund_name: "Income",
      start_value: "40",
      end_value: "60",
    }),
  ],
});

const active = version({
  id: "v1",
  active: true,
  started_at: "2025-06-01T12:00:00Z",
  start_value: "150",
  start_cash: "10",
  current_value: "180",
  current_cash: "15",
  fund_versions: [
    fund({
      fund: "g",
      fund_name: "Growth",
      start_value: "90",
      position_value: "100",
    }),
    fund({
      fund: "i",
      fund_name: "Income",
      start_value: "60",
      position_value: "80",
    }),
  ],
});

describe("portfolio value history", () => {
  it("keeps each fund and carries the last year forward", () => {
    const year = portfolioValuePoints([closed, active], "1y", "2026-12-07");
    expect(year.map((point) => point.date)).toEqual([
      "2025-12-07",
      "2026-12-07",
    ]);
    expect(year[0].total).toEqual(160);
    expect(year[0].funds.map((item) => [item.name, item.value])).toEqual([
      ["Growth", 90],
      ["Income", 60],
    ]);
    expect(year[0].cash).toEqual(10);
    expect(year[1].total).toEqual(195);
    expect(year[1].funds.map((item) => item.value)).toEqual([100, 80]);
    expect(year[1].cash).toEqual(15);
  });

  it("follows one fund and leaves cash out", () => {
    const year = portfolioValuePoints([closed, active], "1y", "2026-12-07");
    const growth = fundSeries(year, "g");
    expect(growth.map((point) => point.total)).toEqual([90, 100]);
    expect(growth[0].cash).toEqual(0);
    expect(growth[0].funds).toEqual([{ id: "g", name: "Growth", value: 90 }]);
    expect(rangeChangeLabel(growth)).toEqual(
      `Up ${money(10)} (${percent(10 / 90)}) in this range`,
    );
  });

  it("reads the active fund's position value", () => {
    expect(fundPositionValue([closed, active], "i")).toEqual("80");
    expect(fundPositionValue([closed], "i")).toEqual(null);
  });

  it("compares position value with cost basis", () => {
    expect(valueGap("80", "64")).toEqual({
      basis: 64,
      delta: 16,
      share: 0.25,
    });
    expect(valueGap("40", "50")?.delta).toEqual(-10);
    expect(valueGap("10", "0")?.share).toEqual(null);
    expect(valueGap("10", null)).toEqual(null);
    const priced = version({
      ...active,
      fund_versions: [
        fund({
          fund: "i",
          fund_name: "Income",
          position_value: "80",
          cost_basis: "64",
          allocations: [
            {
              ticker_symbol: "SGOV",
              position_value: "48",
              cost_basis: "40",
            },
          ],
        }),
      ],
    });
    expect(fundCostBasis([priced], "i")).toEqual("64");
    expect(tickerCostBasis([priced], "i", "SGOV")).toEqual("40");
    expect(fundCostBasis([active], "i")).toEqual(null);
  });

  it("stacks a fund's tickers and keeps the fund total", () => {
    const withTickers = version({
      ...active,
      fund_versions: [
        fund({
          fund: "g",
          fund_name: "Growth",
          start_value: "90",
          position_value: "100",
          allocations: [
            {
              ticker_symbol: "MSFT",
              start_value: "40",
              position_value: "30",
            },
            {
              ticker_symbol: "AAPL",
              start_value: "50",
              position_value: "70",
            },
          ],
        }),
      ],
    });
    const history = portfolioValuePoints([withTickers], "all", "2026-12-07");
    const growth = fundSeries(history, "g");
    expect(growth.map((point) => point.total)).toEqual([90, 100]);
    expect(growth[0].funds.map((item) => [item.name, item.value])).toEqual([
      ["MSFT", 40],
      ["AAPL", 50],
    ]);
    expect(valueLayers(growth).map((layer) => layer.name)).toEqual([
      "AAPL",
      "MSFT",
    ]);
    expect(contributionLines(growth)).toEqual([
      `AAPL +${money(20)}`,
      `MSFT ${money(-10)}`,
    ]);
    const aapl = tickerSeries(history, "g", "AAPL");
    expect(aapl.map((point) => point.total)).toEqual([50, 70]);
    expect(aapl[1].funds).toEqual([
      { id: "ticker:AAPL", name: "AAPL", value: 70 },
    ]);
    expect(tickerChoices(history, "g").map((ticker) => ticker.name)).toEqual([
      "AAPL",
      "MSFT",
    ]);
    expect(tickerPositionValue([withTickers], "g", "AAPL")).toEqual("70");
    expect(tickerPositionValue([withTickers], "g", "CASH")).toEqual(null);
  });

  it("formats nested position_shares for brokerage held on the active version", () => {
    const active = version({
      id: "v-active",
      active: true,
      fund_versions: [
        fund({
          fund: "g",
          fund_name: "Growth",
          position_value: "100",
          allocations: [
            {
              ticker_symbol: "AAPL",
              position_value: "100",
              position_shares: 484,
            },
          ],
        }),
      ],
    });
    expect(tickerNestedBrokerageHeld([active], "g", "AAPL")).toEqual("484");
    expect(tickerNestedBrokerageHeld([active], "g", "MSFT")).toEqual(undefined);
    expect(tickerNestedBrokerageHeld([closed], "g", "AAPL")).toEqual(undefined);
    const nullShares = version({
      id: "v-null",
      active: true,
      fund_versions: [
        fund({
          fund: "g",
          fund_name: "Growth",
          position_value: "100",
          allocations: [
            {
              ticker_symbol: "AAPL",
              position_value: "100",
              position_shares: null,
            },
          ],
        }),
      ],
    });
    expect(tickerNestedBrokerageHeld([nullShares], "g", "AAPL")).toEqual(
      undefined,
    );
  });

  it("carries the previous snapshot forward for each window", () => {
    const today = "2026-12-07";
    const dates = (range: "1m" | "3m" | "ytd" | "2y" | "5y") =>
      portfolioValuePoints([closed, active], range, today).map(
        (point) => point.date,
      );
    expect(dates("1m")).toEqual(["2026-11-07", "2026-12-07"]);
    expect(dates("3m")).toEqual(["2026-09-07", "2026-12-07"]);
    expect(dates("ytd")).toEqual(["2026-01-01", "2026-12-07"]);
    expect(dates("2y")).toEqual(["2024-12-07", "2025-06-01", "2026-12-07"]);
    expect(
      portfolioValuePoints([closed, active], "2y", today)[0].total,
    ).toEqual(120);
    expect(dates("5y")).toEqual(["2024-06-01", "2025-06-01", "2026-12-07"]);
    expect(portfolioValuePoints([closed], "1m", today)).toEqual([]);
  });

  it("keeps weekly results that fall inside the selected range", () => {
    const weeks = [
      { date: "2026-01-05" },
      { date: "2026-11-20" },
      { date: "2026-12-01" },
    ];
    expect(
      weeksInRange(weeks, "1m", "2026-12-07").map((week) => week.date),
    ).toEqual(["2026-11-20", "2026-12-01"]);
    expect(weeksInRange(weeks, "ytd", "2026-12-07")).toEqual(weeks);
    expect(
      weeksInRange(weeks, "3m", "2026-12-07").map((week) => week.date),
    ).toEqual(["2026-11-20", "2026-12-01"]);
    expect(weeksInRange(weeks, "all", "2026-12-07")).toEqual(weeks);
    expect(withRange("/app/portfolios/p1/funds/i", "3m")).toEqual(
      "/app/portfolios/p1/funds/i?range=3m",
    );
    expect(withRange("/app?range=all", "1y")).toEqual("/app");
    expect(parseRange("5y")).toEqual("5y");
    expect(parseRange("nope")).toEqual("1y");
  });

  it("keeps older snapshots when the range is all", () => {
    const all = portfolioValuePoints([closed, active], "all", "2026-12-07");
    expect(all.map((point) => point.date)).toEqual([
      "2024-06-01",
      "2025-06-01",
      "2026-12-07",
    ]);
    expect(all[0].total).toEqual(120);
    expect(all[1].funds.map((item) => item.value)).toEqual([90, 60]);
  });

  it("keeps bottom dates far enough apart to read", () => {
    const crowded = [0, 20, 40, 70, 200, 230, 400, 430, 460];
    expect(spacedLabelIndexes(crowded, 88)).toEqual([0, 4, 8]);
    expect(spacedLabelIndexes([0, 30], 88)).toEqual([1]);
    expect(spacedLabelIndexes([10], 88)).toEqual([0]);
  });

  it("stacks each fund and cash up to the total", () => {
    const year = portfolioValuePoints([closed, active], "1y", "2026-12-07");
    const layers = valueLayers(year);
    expect(layers.map((layer) => layer.name)).toEqual([
      "Growth",
      "Income",
      "Cash",
    ]);
    for (const [index, point] of year.entries()) {
      const stacked = layers.reduce(
        (sum, layer) => sum + layer.amounts[index],
        0,
      );
      expect(stacked).toEqual(point.total);
    }
  });

  it("states the gain or loss across the visible range", () => {
    const year = portfolioValuePoints([closed, active], "1y", "2026-12-07");
    expect(rangeChangeLabel(year)).toEqual(
      `Up ${money(35)} (${percent(35 / 160)}) in this range`,
    );
    expect(rangeChangeLabel(year.slice(0, 1))).toEqual(null);
  });

  it("measures how far the latest value sits below the high", () => {
    const year = portfolioValuePoints([closed, active], "1y", "2026-12-07");
    expect(drawdownLabel(year)).toEqual(`At the high of ${money(195)}`);
    const fallen = [
      { ...year[0], total: 200 },
      { ...year[1], total: 150 },
    ];
    expect(drawdownLabel(fallen)).toEqual(
      `Off the high by ${money(50)} (${percent(50 / 200)})`,
    );
    expect(drawdownLabel([])).toEqual(null);
  });

  it("names the funds and cash that moved across the range", () => {
    const year = portfolioValuePoints([closed, active], "1y", "2026-12-07");
    expect(contributionLines(year)).toEqual([
      `Income +${money(20)}`,
      `Growth +${money(10)}`,
      `Cash +${money(5)}`,
    ]);
    expect(contributionLines(year.slice(0, 1))).toEqual([]);
  });

  it("picks the band under the pointer", () => {
    const vertex = (top: number, bottom: number, value: number) => ({
      x: 0,
      x0: 0,
      x1: 100,
      top,
      bottom,
      date: "2026-01-01",
      value,
    });
    const end = (top: number, bottom: number, value: number) => ({
      ...vertex(top, bottom, value),
      x: 100,
    });
    const growth = {
      id: "g",
      points: [vertex(20, 40, 90), end(18, 42, 100)],
    };
    const cash = {
      id: "cash",
      points: [vertex(8, 20, 10), end(6, 18, 15)],
    };
    expect(bandAt([growth, cash], { x: 40, y: 30 })?.id).toEqual("g");
    expect(bandAt([growth, cash], { x: -2, y: 30 })?.id).toEqual("g");
    expect(bandAt([growth, cash], { x: 40, y: 12 })?.id).toEqual("cash");
    expect(bandAt([growth, cash], { x: 40, y: 4 })).toEqual(null);
  });
});
