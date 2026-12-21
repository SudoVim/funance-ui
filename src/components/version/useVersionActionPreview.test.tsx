import React, { useState } from "react";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PreviewAllocationOverlay } from "features/week/previewVersionActions";
import { PREVIEW_DEBOUNCE_MS } from "./versionActionPreview";
import { useVersionActionPreview } from "./useVersionActionPreview";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const firstPreview = {
  id: "fv-1",
  budget: "5100.00000000",
  budget_delta: "100.00000000",
  allocations: [],
};

const secondPreview = {
  id: "fv-1",
  budget: "5200.00000000",
  budget_delta: "200.00000000",
  allocations: [],
};

function Harness({
  active,
  overlays,
}: {
  active: boolean;
  overlays: PreviewAllocationOverlay[];
}) {
  const { preview, error, pending } = useVersionActionPreview({
    fundVersionId: "fv-1",
    active,
    overlays,
  });
  return (
    <div>
      <span data-budget>{preview?.budget ?? ""}</span>
      <span data-error>{error ?? ""}</span>
      <span data-pending>{pending ? "yes" : "no"}</span>
    </div>
  );
}

function ControlledHarness() {
  const [shares, setShares] = useState(10);
  return (
    <div>
      <button type="button" onClick={() => setShares(12)}>
        Change shares
      </button>
      <Harness
        active
        overlays={[{ id: "a1", version_action: "BUY", modify_shares: shares }]}
      />
    </div>
  );
}

describe("version action preview hook", () => {
  let root: Root | undefined;
  let container: HTMLDivElement | undefined;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    act(() => {
      root?.unmount();
    });
    container?.remove();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  async function render(element: React.ReactElement) {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
      root?.render(element);
    });
  }

  it("debounces the preview request and updates when shares change", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        status: 200,
        json: async () => firstPreview,
      })
      .mockResolvedValueOnce({
        status: 200,
        json: async () => secondPreview,
      });
    vi.stubGlobal("fetch", fetchMock);

    await render(<ControlledHarness />);
    expect(fetchMock).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(PREVIEW_DEBOUNCE_MS - 1);
    });
    expect(fetchMock).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(container?.querySelector("[data-budget]")?.textContent).toEqual(
      "5100.00000000",
    );

    await act(async () => {
      container?.querySelector("button")?.click();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PREVIEW_DEBOUNCE_MS);
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
      allocations: [{ id: "a1", version_action: "BUY", modify_shares: 12 }],
    });
    expect(container?.querySelector("[data-budget]")?.textContent).toEqual(
      "5200.00000000",
    );
  });

  it("does not preview a closed fund version", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await render(
      <Harness
        active={false}
        overlays={[{ id: "a1", version_action: "BUY", modify_shares: 10 }]}
      />,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PREVIEW_DEBOUNCE_MS);
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ignores a stale preview that finishes after a newer edit", async () => {
    let resolveFirst: ((value: unknown) => void) | undefined;
    const fetchMock = vi.fn().mockImplementation((_url, init) => {
      const body = JSON.parse(init.body);
      if (body.allocations[0].modify_shares === 10) {
        return new Promise((resolve) => {
          resolveFirst = resolve;
        });
      }
      return Promise.resolve({
        status: 200,
        json: async () => secondPreview,
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    await render(<ControlledHarness />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PREVIEW_DEBOUNCE_MS);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      container?.querySelector("button")?.click();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PREVIEW_DEBOUNCE_MS);
    });
    expect(container?.querySelector("[data-budget]")?.textContent).toEqual(
      "5200.00000000",
    );

    await act(async () => {
      resolveFirst?.({
        status: 200,
        json: async () => firstPreview,
      });
    });
    expect(container?.querySelector("[data-budget]")?.textContent).toEqual(
      "5200.00000000",
    );
  });

  it("shows a preview error without keeping a pending state", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 400,
        json: async () => ({ detail: "Cannot preview this action." }),
      }),
    );
    await render(
      <Harness
        active
        overlays={[{ id: "a1", version_action: "BUY", modify_shares: 10 }]}
      />,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PREVIEW_DEBOUNCE_MS);
    });
    expect(container?.querySelector("[data-error]")?.textContent).toEqual(
      "Cannot preview this action.",
    );
    expect(container?.querySelector("[data-pending]")?.textContent).toEqual(
      "no",
    );
  });
});
