import { describe, expect, it } from "vitest";
import { Position } from "features/week/types";
import { formatBrokerageHeldQuantity, sumBrokerageHeld } from "./brokerageHeld";

function position(
  partial: Partial<Position> &
    Pick<Position, "holding_account" | "ticker_symbol">,
): Position {
  return {
    id: "p1",
    quantity: "10",
    cost_basis: null,
    current_price: null,
    value: null,
    ...partial,
  };
}

describe("sumBrokerageHeld", () => {
  it("adds quantity for matching ticker on portfolio accounts only", () => {
    const positions = [
      position({
        holding_account: "a1",
        ticker_symbol: "AAPL",
        quantity: "100",
      }),
      position({
        holding_account: "a2",
        ticker_symbol: "AAPL",
        quantity: "15.5",
      }),
      position({
        holding_account: "a1",
        ticker_symbol: "MSFT",
        quantity: "50",
      }),
      position({
        holding_account: "other",
        ticker_symbol: "AAPL",
        quantity: "999",
      }),
    ];
    expect(sumBrokerageHeld(positions, ["a1", "a2"], "AAPL")).toEqual(115.5);
  });

  it("ignores rows without quantity", () => {
    const positions = [
      position({
        holding_account: "a1",
        ticker_symbol: "AAPL",
        quantity: null,
      }),
    ];
    expect(sumBrokerageHeld(positions, ["a1"], "AAPL")).toEqual(0);
  });
});

describe("formatBrokerageHeldQuantity", () => {
  it("formats fractional brokerage shares", () => {
    expect(formatBrokerageHeldQuantity(484)).toEqual("484");
    expect(formatBrokerageHeldQuantity(15.5)).toEqual("15.5");
  });
});
