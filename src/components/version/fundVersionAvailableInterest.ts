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

/**
 * Figure detail under annualized return on the fund version page. Per-ticker
 * yields are not available in one batched call (only per-ticker endpoints), so
 * this caption explains what the fund-level figure covers.
 */
export function fundVersionInterestDetail(
  rate: string | null,
  versionActive: boolean,
): string {
  if (rate == null) {
    return "No open lots";
  }
  if (versionActive) {
    return "Fund open lots at today's price";
  }
  return "Live open lots (version values are frozen)";
}
