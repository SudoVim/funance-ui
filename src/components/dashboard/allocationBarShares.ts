import { MixSlice } from "./valueHistory";

/**
 * Caption text for fund allocation units on a dashboard allocation-bar ticker
 * label. Returns null when the slice is not a ticker row or the portfolio-version
 * payload omitted `shares` (pre-backend or legacy data).
 */
export function allocationBarFundSharesText(
  slice: Pick<MixSlice, "id" | "fundShares">,
): string | null {
  if (!slice.id.startsWith("ticker:") || slice.fundShares == null) {
    return null;
  }
  return String(slice.fundShares);
}
