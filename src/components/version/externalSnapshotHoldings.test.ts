import { describe, expect, it } from "vitest";
import { parseHoldingsJson } from "./externalSnapshotHoldings";

describe("parseHoldingsJson", () => {
  it("accepts a top-level array", () => {
    const result = parseHoldingsJson(
      '[{"symbol":"AAPL","weight":"0.5"},{"symbol":"MSFT","weight":0.5}]',
    );
    expect(result).toEqual({
      ok: true,
      holdings: [
        { symbol: "AAPL", weight: "0.5" },
        { symbol: "MSFT", weight: "0.5" },
      ],
    });
  });

  it("accepts an object with holdings", () => {
    const result = parseHoldingsJson(
      '{"holdings":[{"symbol":"NVDA","weight":"1"}]}',
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.holdings).toEqual([{ symbol: "NVDA", weight: "1" }]);
    }
  });

  it("rejects invalid JSON", () => {
    expect(parseHoldingsJson("{").ok).toBe(false);
  });
});
