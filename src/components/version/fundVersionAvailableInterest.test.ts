import { describe, it, expect } from "vitest";
import {
  fundAvailableInterestRate,
  fundVersionInterestDetail,
  tickerAvailableInterestRate,
} from "./fundVersionAvailableInterest";

describe("fundAvailableInterestRate", () => {
  it("reads the matching fund row", () => {
    expect(
      fundAvailableInterestRate(
        {
          available_interest: "0.05",
          funds: [
            { id: "f1", name: "Gold", available_interest: "0.12" },
            { id: "f2", name: "Silver", available_interest: null },
          ],
        },
        "f1",
      ),
    ).toEqual("0.12");
  });

  it("returns null when the fund is missing", () => {
    expect(
      fundAvailableInterestRate(
        {
          available_interest: "0.05",
          funds: [{ id: "f1", name: "Gold", available_interest: "0.12" }],
        },
        "missing",
      ),
    ).toEqual(null);
  });
});

describe("tickerAvailableInterestRate", () => {
  it("reads the matching ticker row", () => {
    expect(
      tickerAvailableInterestRate(
        {
          available_interest: "0.05",
          funds: [
            {
              id: "f1",
              name: "Gold",
              available_interest: "0.08",
              tickers: [
                { symbol: "AAPL", available_interest: "0.12" },
                { symbol: "MSFT", available_interest: null },
              ],
            },
          ],
        },
        "f1",
        "AAPL",
      ),
    ).toEqual("0.12");
  });

  it("returns null when the ticker row has no open lots", () => {
    expect(
      tickerAvailableInterestRate(
        {
          available_interest: "0.05",
          funds: [
            {
              id: "f1",
              name: "Gold",
              available_interest: "0.08",
              tickers: [
                { symbol: "AAPL", available_interest: "0.12" },
                { symbol: "MSFT", available_interest: null },
              ],
            },
          ],
        },
        "f1",
        "MSFT",
      ),
    ).toEqual(null);
  });

  it("returns undefined when tickers are omitted", () => {
    expect(
      tickerAvailableInterestRate(
        {
          available_interest: "0.05",
          funds: [{ id: "f1", name: "Gold", available_interest: "0.08" }],
        },
        "f1",
        "AAPL",
      ),
    ).toEqual(undefined);
  });
});

describe("fundVersionInterestDetail", () => {
  it("describes missing yield", () => {
    expect(fundVersionInterestDetail(null, true)).toEqual("No open lots");
  });

  it("uses a shorter caption on an active version", () => {
    expect(fundVersionInterestDetail("0.1", true)).toEqual(
      "Fund open lots at today's price",
    );
  });

  it("marks live yield on a closed version", () => {
    expect(fundVersionInterestDetail("0.1", false)).toEqual(
      "Live open lots (version values are frozen)",
    );
  });

  it("uses a position-scoped caption on an active version", () => {
    expect(fundVersionInterestDetail("0.1", true, "position")).toEqual(
      "Open lots at today's price",
    );
  });
});
