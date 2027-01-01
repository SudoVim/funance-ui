import { describe, expect, it } from "vitest";
import { ShoppingListItem } from "features/week/types";
import {
  overlayChecks,
  parseThreshold,
  progressLabel,
  settleCheckOverrides,
  shareActionLabel,
  skippedTickerNotice,
  splitShoppingItems,
  thresholdInputError,
} from "./shoppingListView";

const sell: ShoppingListItem = {
  ticker: "AAPL",
  side: "SELL",
  shares: 12,
  estimated_amount: "2400.00",
  current_price: "200.00",
  held_quantity: "15.50000000",
  target_budget: "700.00",
  current_value: "3100.00",
  budget_delta: "-2400.00",
  close_out: false,
  checked: false,
  funds: [{ fund_id: "f1", fund_name: "Core", budget: "700.00" }],
  trade_window_as_of: "2026-12-22",
  last_buy_on: null,
  last_sell_on: null,
};

const buy: ShoppingListItem = {
  ...sell,
  ticker: "MSFT",
  side: "BUY",
  shares: 5,
  estimated_amount: "1800.00",
  close_out: false,
};

describe("shopping list view", () => {
  it("lists sells before buys and counts progress", () => {
    const split = splitShoppingItems([buy, sell]);
    expect(split.sells.map((item) => item.ticker)).toEqual(["AAPL"]);
    expect(split.buys.map((item) => item.ticker)).toEqual(["MSFT"]);
    expect(progressLabel([sell, { ...buy, checked: true }])).toEqual(
      "1 of 2 done",
    );
    expect(shareActionLabel("SELL", 12)).toEqual("Sell 12 shares");
    expect(shareActionLabel("BUY", 1)).toEqual("Buy 1 share");
  });

  it("parses a dollar threshold and overlays a check", () => {
    expect(parseThreshold("$200")).toEqual("200");
    expect(parseThreshold("50.5")).toEqual("50.5");
    expect(parseThreshold("-1")).toBeNull();
    expect(thresholdInputError("")).toEqual("Enter a minimum dollar amount.");
    expect(thresholdInputError("-5")).toEqual("Threshold cannot be negative.");
    expect(thresholdInputError("abc")).toEqual(
      "Enter a dollar amount, such as 200.",
    );
    expect(thresholdInputError("200")).toBeNull();
    expect(overlayChecks([sell], { "AAPL:SELL": true })[0].checked).toEqual(
      true,
    );
  });

  it("reverts an in-flight check when the save fails", () => {
    const settled = settleCheckOverrides({
      overrides: { "AAPL:SELL": true },
      inFlight: { "AAPL:SELL": 1 },
      checks: {
        "p1:AAPL:SELL:1": {
          isEmpty: false,
          isLoading: false,
          isFilled: true,
          success: false,
          errorData: { detail: "Could not save the check." },
        },
      },
      portfolioId: "p1",
    });
    expect(settled.overrides).toEqual({});
    expect(settled.inFlight).toEqual({});
    expect(settled.failed?.success).toEqual(false);
  });

  it("ignores a stale save for an earlier sequence", () => {
    const settled = settleCheckOverrides({
      overrides: { "AAPL:SELL": false },
      inFlight: { "AAPL:SELL": 2 },
      checks: {
        "p1:AAPL:SELL:1": {
          isEmpty: false,
          isLoading: false,
          isFilled: true,
          success: true,
          data: {
            portfolio_version: "v-now",
            ticker: "AAPL",
            side: "SELL",
            checked: true,
          },
        },
      },
      portfolioId: "p1",
    });
    expect(settled.inFlight).toEqual({ "AAPL:SELL": 2 });
    expect(settled.overrides).toEqual({ "AAPL:SELL": false });
    expect(settled.succeeded).toEqual(false);
  });

  it("names skipped tickers", () => {
    expect(skippedTickerNotice([])).toBeNull();
    expect(
      skippedTickerNotice([{ ticker: "XYZ", reason: "missing_price" }]),
    ).toEqual("XYZ was skipped because it has no current price.");
  });
});
