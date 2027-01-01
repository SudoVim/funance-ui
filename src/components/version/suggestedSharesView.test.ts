import { describe, expect, it } from "vitest";
import {
  signedShareCount,
  suggestedFundShareDetail,
  suggestedPortfolioShareDetail,
  toneForShareChange,
} from "./suggestedSharesView";

describe("suggestedSharesView", () => {
  it("formats signed share changes", () => {
    expect(signedShareCount(null)).toEqual("—");
    expect(signedShareCount(0)).toEqual("0");
    expect(signedShareCount(100)).toEqual("+100");
    expect(signedShareCount(-52)).toEqual("-52");
  });

  it("tones share change direction", () => {
    expect(toneForShareChange(null)).toEqual("flat");
    expect(toneForShareChange(0)).toEqual("flat");
    expect(toneForShareChange(3)).toEqual("up");
    expect(toneForShareChange(-1)).toEqual("down");
  });

  it("builds portfolio suggested detail", () => {
    expect(
      suggestedPortfolioShareDetail({
        suggested_portfolio_change: -52,
        suggested_portfolio_change_value: "-4",
      }),
    ).toEqual("-52 · -$4.00");
    expect(
      suggestedPortfolioShareDetail({
        suggested_portfolio_change: null,
        suggested_portfolio_change_value: null,
      }),
    ).toEqual(undefined);
  });

  it("builds allocation suggested budget detail", () => {
    expect(suggestedFundShareDetail(null)).toEqual(undefined);
    expect(suggestedFundShareDetail("12.5")).toEqual("$12.50");
  });
});
