import { afterEach, describe, expect, it, vi } from "vitest";
import { previewVersionActions } from "./previewVersionActions";

const preview = {
  id: "fv-1",
  budget: "5100.00000000",
  budget_delta: "100.00000000",
  allocations: [
    {
      id: "a1",
      ticker: "BUY",
      budget: "1100.00000000",
      budget_delta: "100.00000000",
      budget_delta_shares: "10.00",
    },
  ],
};

describe("preview version actions", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("posts unsaved overlays and returns the projected budgets", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => preview,
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await previewVersionActions("fv-1", [
      { id: "a1", version_action: "BUY", modify_shares: 10 },
    ]);

    expect(result).toEqual({ success: true, data: preview });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8005/api/v1/fund_versions/fv-1/preview_version_actions/",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          allocations: [{ id: "a1", version_action: "BUY", modify_shares: 10 }],
        }),
      }),
    );
  });

  it("returns the API detail when preview fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 400,
        json: async () => ({
          detail: "Cannot preview version actions on a closed fund version.",
        }),
      }),
    );

    const result = await previewVersionActions("fv-1", [
      { id: "a1", version_action: "HOLD" },
    ]);
    expect(result).toEqual({
      success: false,
      error: "Cannot preview version actions on a closed fund version.",
    });
  });
});
