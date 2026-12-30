import { describe, expect, it } from "vitest";
import { allocationBarFundSharesText } from "./allocationBarShares";

describe("allocationBarFundSharesText", () => {
  it("formats integer fund shares for a ticker slice", () => {
    expect(
      allocationBarFundSharesText({
        id: "ticker:MSFT",
        fundShares: 120,
      }),
    ).toEqual("120");
  });

  it("returns null for fund-level slices", () => {
    expect(
      allocationBarFundSharesText({ id: "fund-growth", fundShares: 10 }),
    ).toBeNull();
  });

  it("returns null when shares are absent", () => {
    expect(
      allocationBarFundSharesText({ id: "ticker:AAPL", fundShares: undefined }),
    ).toBeNull();
  });
});
