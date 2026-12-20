import { describe, expect, it } from "vitest";
import { PortfolioVersion, VersionFund } from "features/week/types";
import {
  calendarDay,
  fundCurrentValue,
  mergeFundRows,
  moneyDelta,
  pickOpenVersion,
  startTotal,
  versionCash,
  versionMarketValue,
  versionTotal,
} from "./versionView";

const fund = (overrides: Partial<VersionFund> = {}): VersionFund => ({
  id: "fv-1",
  fund: "f1",
  fund_name: "Income",
  portfolio_shares: 1000,
  version_action: "HOLD",
  modify_shares: 0,
  position_value: "80",
  start_value: "70",
  end_value: "75",
  budget: "90",
  budget_delta: "10",
  suggested_portfolio_shares: 1100,
  suggested_portfolio_change: 100,
  ...overrides,
});

const version = (
  overrides: Partial<PortfolioVersion> = {},
): PortfolioVersion => ({
  id: "v1",
  portfolio: "p1",
  parent: null,
  active: true,
  started_at: "2026-12-01T06:00:00Z",
  ended_at: null,
  start_cash: "10",
  start_value: "70",
  end_cash: null,
  end_value: null,
  current_cash: "12",
  current_value: "80",
  change: null,
  change_percent: null,
  fund_versions: [fund()],
  ...overrides,
});

describe("version view values", () => {
  it("slices timestamps to a calendar day", () => {
    expect(calendarDay("2026-12-01T06:00:00Z")).toEqual("2026-12-01");
    expect(calendarDay(null)).toEqual(null);
  });

  it("uses live cash and market value on the active version", () => {
    const active = version();
    expect(versionCash(active)).toEqual("12");
    expect(versionMarketValue(active)).toEqual("80");
    expect(versionTotal("12", "80")).toEqual(92);
    expect(startTotal(active)).toEqual(80);
    expect(fundCurrentValue(active, fund())).toEqual("80");
  });

  it("uses frozen end values on a closed version", () => {
    const closed = version({
      active: false,
      ended_at: "2026-12-08T06:00:00Z",
      end_cash: "11",
      end_value: "75",
      current_cash: "99",
      current_value: "200",
    });
    expect(versionCash(closed)).toEqual("11");
    expect(versionMarketValue(closed)).toEqual("75");
    expect(fundCurrentValue(closed, fund())).toEqual("75");
    expect(fundCurrentValue(closed, fund({ end_value: null }))).toEqual(null);
  });

  it("computes a start-to-current delta", () => {
    expect(moneyDelta("80", "70")).toEqual(10);
    expect(moneyDelta(null, "70")).toEqual(null);
  });

  it("fills nested fund rows from the fund-version list", () => {
    const merged = mergeFundRows(
      [fund()],
      [
        {
          id: "fv-1",
          fund: "f1",
          fund_name: "Income",
          portfolio_version: "v1",
          active: true,
          portfolio_shares: 1200,
          version_action: "ADD",
          modify_shares: 50,
          suggested_portfolio_change: 80,
          suggested_portfolio_change_value: "12",
          confidence_percentage: "0.62",
          allocations: [],
        },
      ],
    );
    expect(merged[0].portfolio_shares).toEqual(1200);
    expect(merged[0].version_action).toEqual("ADD");
    expect(merged[0].confidence_percentage).toEqual("0.62");
    expect(merged[0].fund_name).toEqual("Income");
  });

  it("opens the active version, or the newest when none is active", () => {
    const closed = version({ id: "old", active: false });
    const active = version({ id: "now", active: true });
    expect(pickOpenVersion([closed, active])?.id).toEqual("now");
    expect(pickOpenVersion([closed])?.id).toEqual("old");
  });
});
