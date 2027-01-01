import React from "react";
import { describe, expect, it, vi } from "vitest";
import { shallow } from "test/shallow";
import { ShoppingListRow } from "./ShoppingListRow";

const item = {
  ticker: "AAPL",
  side: "SELL" as const,
  shares: 12,
  estimated_amount: "2400.00",
  current_price: "200.00",
  held_quantity: "15.50000000",
  target_budget: "700.00",
  current_value: "3100.00",
  budget_delta: "-2400.00",
  close_out: true,
  checked: false,
  funds: [{ fund_id: "f1", fund_name: "Core", budget: "700.00" }],
  trade_window_as_of: "2026-12-22",
  last_buy_on: "2026-12-05",
  last_sell_on: null,
};

function typographyTexts(component: ReturnType<typeof shallow>) {
  const texts: string[] = [];
  const nodes = component.find("Typography");
  for (let index = 0; index < nodes.length; index += 1) {
    texts.push(String(nodes.at(index).props().children ?? ""));
  }
  return texts;
}

describe("shopping list row", () => {
  it("shows the close-out badge and a 44px checkbox target", () => {
    const component = shallow(
      <ShoppingListRow item={item} tradeWindowDays={30} onToggle={vi.fn()} />,
    );
    expect(typographyTexts(component)).toContain("Close out");
    expect(typographyTexts(component)).toContain("Sell 12 shares");
    expect(component.find("Checkbox").props().checked).toEqual(false);
    expect(component.find("Box").at(1).props().sx.minWidth).toEqual(44);
    expect(component.find("Box").at(1).props().sx.minHeight).toEqual(44);
  });

  it("shows the recent-trade badge when the API reports activity", () => {
    const component = shallow(
      <ShoppingListRow item={item} tradeWindowDays={30} onToggle={vi.fn()} />,
    );
    expect(component.find("TradeWindowBadge").length).toEqual(1);
    expect(
      component.find("TradeWindowBadge").at(0).props().badge.label,
    ).toEqual("Recent trade");
  });

  it("omits the recent-trade badge when both trade dates are null", () => {
    const component = shallow(
      <ShoppingListRow
        item={{
          ...item,
          last_buy_on: null,
          last_sell_on: null,
        }}
        tradeWindowDays={30}
        onToggle={vi.fn()}
      />,
    );
    expect(component.find("TradeWindowBadge").length).toEqual(0);
  });

  it("strikes through a checked row", () => {
    const component = shallow(
      <ShoppingListRow
        item={{ ...item, checked: true, last_buy_on: null }}
        tradeWindowDays={30}
        onToggle={vi.fn()}
      />,
    );
    expect(component.find("Box").at(0).props()["data-checked"]).toEqual("true");
    expect(component.find("Checkbox").props().checked).toEqual(true);
  });
});
