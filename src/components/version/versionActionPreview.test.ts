import { describe, expect, it } from "vitest";
import {
  allocationPreviewChanged,
  allocationPreviewOverlay,
  previewMoneyDetail,
} from "./versionActionPreview";

const allocation = {
  id: "a1",
  version_action: "HOLD",
  modify_shares: 7,
  budget: "90",
  budget_delta: "10",
  budget_delta_shares: "1.77",
};

describe("version action preview", () => {
  it("builds an overlay only when the unsaved edit differs", () => {
    expect(allocationPreviewOverlay(allocation, "HOLD", "7")).toEqual({
      overlay: null,
      invalid: false,
    });
    expect(allocationPreviewOverlay(allocation, "BUY", "10")).toEqual({
      overlay: { id: "a1", version_action: "BUY", modify_shares: 10 },
      invalid: false,
    });
    expect(allocationPreviewOverlay(allocation, "BUY", "1.5")).toEqual({
      overlay: null,
      invalid: true,
    });
  });

  it("treats matching decimal strings as unchanged", () => {
    expect(
      allocationPreviewChanged(allocation, {
        id: "a1",
        ticker: "GLDM",
        budget: "90.00000000",
        budget_delta: "10.00000000",
        budget_delta_shares: "1.77",
      }),
    ).toEqual(false);
    expect(
      allocationPreviewChanged(allocation, {
        id: "a1",
        ticker: "GLDM",
        budget: "110.00000000",
        budget_delta: "30.00000000",
        budget_delta_shares: "10.00",
      }),
    ).toEqual(true);
  });

  it("adds the preview amount beside the current detail", () => {
    expect(previewMoneyDetail("484 held", "110")).toEqual(
      "484 held\nPreview\u00a0$110.00",
    );
  });
});
