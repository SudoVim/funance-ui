import { describe, expect, it } from "vitest";
import {
  VERSION_ACTIVITY_ROW_CAP,
  activePortfolioVersionId,
  activityForTicker,
  capActivityRows,
  filterActivityByTicker,
  formatActivityWindow,
  formatRecentActivityWindow,
  tickerActivityHasRows,
} from "./versionActivityView";
import { VersionActivity } from "features/week/types";

const sample: VersionActivity = {
  portfolio_version_id: "v1",
  active: true,
  started_at: "2026-01-01T00:00:00Z",
  ended_at: null,
  window_start: "2026-01-01",
  window_end: "2026-01-31",
  actions: [
    {
      ticker: "aapl",
      date: "2026-01-02",
      action: "buy",
      quantity: "1",
      price: "10",
      notional: "10",
      funds: [{ id: "f1", name: "Growth" }],
    },
    {
      ticker: "MSFT",
      date: "2026-01-03",
      action: "sell",
      quantity: "2",
      price: "20",
      notional: "40",
      funds: [],
    },
  ],
  sales: [],
  generations: [
    {
      ticker: "AAPL",
      date: "2026-01-15",
      event: "Dividend",
      amount: "1",
      cost_basis: "0",
      funds: [{ id: "f1", name: "Growth" }],
    },
  ],
};

describe("versionActivityView", () => {
  it("formats recent activity window dates", () => {
    expect(formatRecentActivityWindow("2026-01-01", "2026-01-31", 30)).toEqual(
      "2026-01-01 through 2026-01-31",
    );
    expect(formatRecentActivityWindow("2026-12-31", "2026-12-31", 30)).toEqual(
      "2026-12-31 (30 days)",
    );
  });

  it("formats inclusive window dates", () => {
    expect(formatActivityWindow("2026-01-01", "2026-01-31")).toEqual(
      "2026-01-01 through 2026-01-31",
    );
    expect(formatActivityWindow("2026-01-01", null)).toEqual(
      "2026-01-01 through today",
    );
    expect(formatActivityWindow("2026-01-01", "2026-01-01")).toEqual(
      "2026-01-01",
    );
    expect(formatActivityWindow("2026-01-01", null, false)).toContain(
      "open-ended",
    );
  });

  it("filters rows for one ticker case-insensitively", () => {
    const slice = activityForTicker(sample, "AAPL");
    expect(slice?.actions).toHaveLength(1);
    expect(slice?.actions[0]?.ticker).toEqual("aapl");
    expect(slice?.generations).toHaveLength(1);
    expect(activityForTicker(sample, "ZZZ")).toBeNull();
  });

  it("caps visible rows until expanded", () => {
    const rows = Array.from(
      { length: VERSION_ACTIVITY_ROW_CAP + 2 },
      (_, i) => i,
    );
    const capped = capActivityRows(rows, false);
    expect(capped.visible).toHaveLength(VERSION_ACTIVITY_ROW_CAP);
    expect(capped.hiddenCount).toEqual(2);
    expect(capActivityRows(rows, true).visible).toHaveLength(rows.length);
  });

  it("detects whether a ticker slice has rows", () => {
    expect(tickerActivityHasRows(activityForTicker(sample, "AAPL"))).toBe(true);
    expect(tickerActivityHasRows(activityForTicker(sample, "MSFT"))).toBe(true);
    expect(tickerActivityHasRows(null)).toBe(false);
  });

  it("keeps empty arrays when filtering a ticker with no rows", () => {
    expect(filterActivityByTicker(sample, "NONE")).toEqual({
      actions: [],
      sales: [],
      generations: [],
    });
  });

  it("picks the active portfolio version id", () => {
    expect(
      activePortfolioVersionId([
        { id: "old", active: false },
        { id: "now", active: true },
      ]),
    ).toEqual("now");
    expect(activePortfolioVersionId([{ id: "old", active: false }])).toBeNull();
  });
});
