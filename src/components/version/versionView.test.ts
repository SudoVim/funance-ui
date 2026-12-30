import { describe, expect, it } from "vitest";
import { PortfolioVersion, VersionFund } from "features/week/types";
import {
  actionLabel,
  actionTone,
  actionUsesShares,
  calendarDay,
  formatVersionSummary,
  fundActionPill,
  fundCurrentValue,
  holdIndividualPill,
  mergeFundRows,
  moneyDelta,
  neighborVersions,
  pickOpenVersion,
  sortFundsByChange,
  startTotal,
  versionDays,
  versionLabel,
  versionCash,
  versionCommitted,
  versionMarketValue,
  versionPlanningEditable,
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
  committed_at: null,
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

describe("version commit and editability", () => {
  it("treats committed active versions as not planning-editable", () => {
    const locked = version({
      committed_at: "2026-12-30T12:00:00Z",
    });
    expect(versionCommitted(locked)).toEqual(true);
    expect(versionPlanningEditable(locked)).toEqual(false);
    expect(versionLabel(locked)).toContain("Locked");
  });

  it("keeps uncommitted active versions editable", () => {
    const open = version({ committed_at: null });
    expect(versionCommitted(open)).toEqual(false);
    expect(versionPlanningEditable(open)).toEqual(true);
  });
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
          shares: 1000,
          remaining_shares: 990,
          portfolio_shares: 1200,
          version_action: "ADD",
          modify_shares: 50,
          suggested_portfolio_change: 80,
          suggested_portfolio_change_value: "12",
          confidence_percentage: "0.62",
          previous_confidence_percentage: "0.55",
          allocations: [
            {
              id: "a1",
              version: "fv-1",
              ticker: "AAPL",
              current_price: "10",
              weekly_confidence: 50,
              monthly_confidence: 50,
              quarterly_confidence: 50,
              shares: 10,
              version_action: "BUY",
              modify_shares: 3,
              position_shares: 10,
              budget_delta_shares: null,
              suggested_shares: null,
              suggested_change: null,
            },
          ],
        },
      ],
    );
    expect(merged[0].shares).toEqual(1000);
    expect(merged[0].remaining_shares).toEqual(990);
    expect(merged[0].portfolio_shares).toEqual(1200);
    expect(merged[0].version_action).toEqual("ADD");
    expect(merged[0].confidence_percentage).toEqual("0.62");
    expect(merged[0].previous_confidence_percentage).toEqual("0.55");
    expect(merged[0].fund_name).toEqual("Income");
    expect(merged[0].allocationActions?.[0].version_action).toEqual("BUY");
  });

  it("colors add and remove actions and names shares only when they change", () => {
    expect(actionTone("HOLD")).toEqual("flat");
    expect(actionTone("FLOAT")).toEqual("flat");
    expect(actionTone("HOLD_AND_ADD")).toEqual("add");
    expect(actionTone("REMOVE")).toEqual("remove");
    expect(actionUsesShares("HOLD")).toEqual(false);
    expect(actionLabel("HOLD", 0)).toEqual("HOLD");
    expect(actionLabel("HOLD_AND_ADD", 50)).toEqual("HOLD_AND_ADD · 50 shares");
    expect(actionLabel("REMOVE", 1)).toEqual("REMOVE · 1 share");
  });

  it("relabels a HOLD fund when positions still change portfolio shares", () => {
    expect(holdIndividualPill("HOLD", [{ version_action: "BUY" }])).toEqual({
      label: "add individual",
      tone: "add",
    });
    expect(
      holdIndividualPill("HOLD", [{ version_action: "SELL_REMOVE_SHARES" }]),
    ).toEqual({ label: "remove individual", tone: "remove" });
    expect(
      holdIndividualPill("HOLD", [
        { version_action: "BUY" },
        { version_action: "SELL_REMOVE_SHARES" },
      ]),
    ).toEqual({ label: "adjust mixed", tone: "flat" });
    expect(
      holdIndividualPill("HOLD", [
        { version_action: "FLOAT" },
        { version_action: "HOLD" },
        { version_action: "SELL_REALLOCATE_SHARES" },
      ]),
    ).toEqual(null);
    expect(
      holdIndividualPill("HOLD_AND_ADD", [{ version_action: "BUY" }]),
    ).toEqual(null);
    expect(
      fundActionPill({
        ...fund(),
        allocationActions: [{ version_action: "BUY" }],
      }),
    ).toEqual({ label: "add individual", tone: "add" });
    expect(fundActionPill(fund())).toEqual({ label: "HOLD", tone: "flat" });
  });

  it("labels a closed version with its end date and day count", () => {
    const closed = version({
      active: false,
      started_at: "2026-12-01T06:00:00Z",
      ended_at: "2026-12-08T06:00:00Z",
    });
    expect(versionDays(closed.started_at, closed.ended_at)).toEqual(7);
    expect(versionLabel(closed)).toEqual(
      "Closed 2026-12-01 – 2026-12-08 · 7 days",
    );
    expect(versionLabel(version())).toEqual("Active 2026-12-01");
  });

  it("finds the older and newer neighbor versions", () => {
    const older = version({
      id: "old",
      active: false,
      started_at: "2026-12-01T06:00:00Z",
      ended_at: "2026-12-08T06:00:00Z",
    });
    const newer = version({
      id: "now",
      parent: "old",
      active: true,
      started_at: "2026-12-08T06:00:00Z",
    });
    expect(neighborVersions([newer, older], older)).toEqual({
      previous: undefined,
      next: newer,
    });
    expect(neighborVersions([newer, older], newer)).toEqual({
      previous: older,
      next: undefined,
    });
  });

  it("opens the active version, or the newest when none is active", () => {
    const closed = version({ id: "old", active: false });
    const active = version({ id: "now", active: true });
    expect(pickOpenVersion([closed, active])?.id).toEqual("now");
    expect(pickOpenVersion([closed])?.id).toEqual("old");
  });

  it("sorts funds by the largest absolute change", () => {
    const closed = version({
      active: false,
      ended_at: "2026-12-08T06:00:00Z",
      end_cash: "11",
      end_value: "75",
    });
    const income = {
      ...fund({
        id: "income",
        fund_name: "Income",
        start_value: "70",
        end_value: "75",
      }),
    };
    const growth = {
      ...fund({
        id: "growth",
        fund_name: "Growth",
        start_value: "40",
        end_value: "20",
      }),
    };
    const cash = {
      ...fund({
        id: "cash",
        fund_name: "Cash buffer",
        start_value: "10",
        end_value: "10",
      }),
    };
    expect(
      sortFundsByChange(closed, [income, cash, growth]).map((row) => row.id),
    ).toEqual(["growth", "income", "cash"]);
  });
});

describe("version summary formatting", () => {
  it("says when a closed version has no stored summary", () => {
    expect(formatVersionSummary("")).toEqual([
      { kind: "paragraph", text: "No summary stored for this version." },
    ]);
    expect(formatVersionSummary(null)).toEqual([
      { kind: "paragraph", text: "No summary stored for this version." },
    ]);
  });

  it("keeps AI prose as its own paragraphs", () => {
    expect(
      formatVersionSummary(
        "Main finished the week down.\n\nIncome fell after a sale.",
      ),
    ).toEqual([
      { kind: "paragraph", text: "Main finished the week down." },
      { kind: "paragraph", text: "Income fell after a sale." },
    ]);
  });

  it("splits a deterministic summary into the value line and lists", () => {
    expect(
      formatVersionSummary(
        "Portfolio version for Main started 2026-12-01 ended 2026-12-08 start value 70.00, end value 60.00, start cash 10.00, end cash 8.00, change -12.00. Funds: Income: 70.00 -> 60.00 (1000 shares, HOLD, delta 0); Growth: 20.00 -> 18.00 (200 shares, HOLD, delta -10). Actions: sell 1 AAPL @ 10.00 (10.00) on 2026-12-02. Generations: dividend 1.25 on AAPL (2026-12-03). Allocation actions: Income AAPL HOLD 0.",
      ),
    ).toEqual([
      { kind: "paragraph", text: "Portfolio version for Main" },
      { kind: "paragraph", text: "started 2026-12-01 · ended 2026-12-08" },
      {
        kind: "paragraph",
        text: "start value 70.00, end value 60.00, start cash 10.00, end cash 8.00, change -12.00.",
      },
      {
        kind: "section",
        title: "Funds",
        items: [
          "Income: 70.00 -> 60.00 (1000 shares, HOLD, delta 0)",
          "Growth: 20.00 -> 18.00 (200 shares, HOLD, delta -10)",
        ],
      },
      {
        kind: "section",
        title: "Actions",
        items: ["sell 1 AAPL @ 10.00 (10.00) on 2026-12-02"],
      },
      {
        kind: "section",
        title: "Generations",
        items: ["dividend 1.25 on AAPL (2026-12-03)"],
      },
      {
        kind: "section",
        title: "Allocation actions",
        items: ["Income AAPL HOLD 0"],
      },
    ]);
  });
});
