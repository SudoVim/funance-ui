import { describe, expect, it } from "vitest";
import {
  allocationCurrentValue,
  confidenceInteger,
  mergeAllocationRows,
  positionActionLabel,
  positionActionTone,
  positionActionUsesShares,
  budgetDeltaSharesText,
  rangeReadingText,
  sortAllocationsByShares,
  sumAllocationFundShares,
  totalFundSharesDetail,
} from "./fundVersionView";

const allocation = {
  id: "a1",
  version: "fv-1",
  ticker: "GLDM",
  current_price: "72",
  weekly_confidence: 10,
  monthly_confidence: 10,
  quarterly_confidence: 10,
  shares: 1000,
  version_action: "SELL_REMOVE_SHARES",
  modify_shares: 7,
  position_shares: 484,
  position_value: "34906",
  budget: "35033",
  budget_delta: "127",
  budget_delta_shares: "1.77",
  suggested_shares: 1000,
  suggested_change: "0",
};

describe("fund version view", () => {
  it("names position actions and the shares they change", () => {
    expect(positionActionTone("BUY")).toEqual("add");
    expect(positionActionTone("SELL_REMOVE_SHARES")).toEqual("remove");
    expect(positionActionTone("SELL_REALLOCATE_SHARES")).toEqual("remove");
    expect(positionActionTone("HOLD")).toEqual("flat");
    expect(positionActionUsesShares("BUY")).toEqual(true);
    expect(positionActionUsesShares("HOLD")).toEqual(false);
    expect(positionActionLabel("BUY", 3)).toEqual("BUY · 3 shares");
    expect(positionActionLabel("HOLD", 0)).toEqual("HOLD");
  });

  it("uses live allocation value while the version is open", () => {
    expect(
      allocationCurrentValue(
        { active: true },
        { position_value: "80", end_value: "75" },
      ),
    ).toEqual("80");
    expect(
      allocationCurrentValue(
        { active: false },
        { position_value: "200", end_value: "75" },
      ),
    ).toEqual("75");
  });

  it("copies start and end snapshots onto allocation rows", () => {
    const rows = mergeAllocationRows(
      [allocation],
      [
        {
          ticker_symbol: "GLDM",
          start_value: "70",
          end_value: "75",
          position_value: "200",
        },
      ],
    );
    expect(rows[0].start_value).toEqual("70");
    expect(rows[0].end_value).toEqual("75");
    expect(rows[0].position_value).toEqual("34906");
  });

  it("orders positions by reverse fund shares, then ticker", () => {
    const ordered = sortAllocationsByShares([
      { ...allocation, id: "a1", ticker: "GLDM", shares: 400 },
      { ...allocation, id: "a2", ticker: "SLV", shares: 900 },
      { ...allocation, id: "a3", ticker: "IAU", shares: 900 },
    ]);
    expect(ordered.map((row) => row.ticker)).toEqual(["IAU", "SLV", "GLDM"]);
  });

  it("formats signed budget delta shares to two decimals", () => {
    expect(budgetDeltaSharesText("1.77")).toEqual("+1.77");
    expect(budgetDeltaSharesText("-2.5")).toEqual("-2.50");
    expect(budgetDeltaSharesText("0")).toEqual("0.00");
    expect(budgetDeltaSharesText(null)).toEqual("—");
  });

  it("formats a range reading and a confidence integer", () => {
    expect(confidenceInteger(10)).toEqual("10");
    expect(
      rangeReadingText({
        symbol: "GLDM",
        period: "weekly",
        limit: 1,
        bars: [],
        break_levels: { high: "80.5", low: "70.25" },
        break_probabilities: {
          upside: "0.4",
          downside: "0.2",
          inside: "0.4",
          sample_count: 12,
          available: true,
        },
      }),
    ).toEqual("↑ 40% · 80.50 · ↓ 20% · 70.25 · 40% inside");
    expect(rangeReadingText(null)).toEqual("—");
  });

  it("sums allocation fund shares and formats total fund share detail", () => {
    expect(
      sumAllocationFundShares([{ shares: 1000 }, { shares: 1800 }]),
    ).toEqual(2800);
    expect(totalFundSharesDetail(1000, 50)).toEqual(
      "1000 allocated · 50 remaining",
    );
    expect(totalFundSharesDetail(2800, null)).toBeUndefined();
  });
});
