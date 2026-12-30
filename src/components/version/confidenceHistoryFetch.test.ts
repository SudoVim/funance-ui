import { describe, expect, it, vi } from "vitest";
import { dispatchMissingAllocationHistoryPages } from "./confidenceHistoryFetch";

const row = (id: string) => ({
  id,
  version: `fv-${id}`,
  ticker: "GLDM",
  weekly_confidence: 10,
  monthly_confidence: 10,
  quarterly_confidence: 10,
  version_active: true,
  portfolio_version: "pv",
  started_at: "2026-12-08T06:00:00Z",
  ended_at: null,
});

describe("dispatchMissingAllocationHistoryPages", () => {
  it("dispatches the last page when the current allocation is not on page 1", () => {
    const dispatch = vi.fn();
    dispatchMissingAllocationHistoryPages(dispatch, {
      fund: "f1",
      ticker: "GLDM",
      currentAllocationId: "a1",
      endpoint: {
        isFilled: true,
        isLoading: false,
        count: 205,
        next: "",
        previous: "",
        pages: {
          "1:f1:GLDM": {
            isFilled: true,
            success: true,
            data: { results: [row("a-old")] },
          },
        },
      },
    });
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          page: 3,
          fund: "f1",
          ticker: "GLDM",
        }),
      }),
    );
  });

  it("dispatches the page before the last when the current row is first on the last page", () => {
    const dispatch = vi.fn();
    dispatchMissingAllocationHistoryPages(dispatch, {
      fund: "f1",
      ticker: "GLDM",
      currentAllocationId: "r4",
      endpoint: {
        isFilled: true,
        isLoading: false,
        count: 205,
        next: "",
        previous: "",
        pages: {
          "1:f1:GLDM": {
            isFilled: true,
            success: true,
            data: { results: [row("a-old")] },
          },
          "3:f1:GLDM": {
            isFilled: true,
            success: true,
            data: { results: [row("r4")] },
          },
        },
      },
    });
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({ page: 2 }),
      }),
    );
  });
});
