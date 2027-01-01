import { describe, it, expect } from "vitest";
import {
  positionLedgerPageKey,
  resolveHoldingAccountPositionKey,
} from "./endpoints";

describe("positionLedgerPageKey", () => {
  it("uses the page query from a next URL", () => {
    expect(
      positionLedgerPageKey({
        positionId: "pos-1",
        page: 1,
        url: "http://127.0.0.1:8005/api/v1/holding_account_positions/pos-1/actions/?page=2",
      }),
    ).toEqual("pos-1:2");
  });
});

describe("resolveHoldingAccountPositionKey", () => {
  it("includes portfolio id in the cache key", () => {
    expect(
      resolveHoldingAccountPositionKey({
        holdingAccountId: "a1",
        tickerSymbol: "AAPL",
        portfolioId: "p1",
      }),
    ).toEqual("a1:AAPL:p1");
  });

  it("keys portfolio-wide resolve without a holding account", () => {
    expect(
      resolveHoldingAccountPositionKey({
        tickerSymbol: "AAPL",
        portfolioId: "p1",
      }),
    ).toEqual("portfolio:p1:AAPL");
  });
});
