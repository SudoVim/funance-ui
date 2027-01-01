import { AvailableInterest } from "features/week/types";

/**
 * Annualized return for one fund from {@link AvailableInterest.funds}, matching
 * `GET /api/v1/portfolios/{id}/available_interest/`.
 */
export function fundAvailableInterestRate(
  interest: AvailableInterest | null | undefined,
  fundId: string,
): string | null {
  if (!interest) {
    return null;
  }
  return (
    interest.funds.find((fund) => fund.id === fundId)?.available_interest ??
    null
  );
}

export function tickerAvailableInterestRate(
  interest: AvailableInterest | null | undefined,
  fundId: string,
  symbol: string,
): string | null | undefined {
  if (!interest) {
    return undefined;
  }
  const fund = interest.funds.find((entry) => entry.id === fundId);
  if (!fund) {
    return null;
  }
  const tickers = fund.tickers;
  if (!tickers) {
    return undefined;
  }
  return (
    tickers.find((row) => row.symbol === symbol)?.available_interest ?? null
  );
}

/**
 * Caption under annualized return on the fund version page (fund or position).
 */
export function fundVersionInterestDetail(
  rate: string | null,
  versionActive: boolean,
  scope: "fund" | "position" = "fund",
): string {
  if (rate == null) {
    return "No open lots";
  }
  if (versionActive) {
    return scope === "fund"
      ? "Fund open lots at today's price"
      : "Open lots at today's price";
  }
  return "Live open lots (version values are frozen)";
}
