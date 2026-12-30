import React from "react";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isAppRoute, useScrollToTop } from "./useScrollToTop";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let pathname = "/app";

vi.mock("react-router", () => ({
  useLocation: () => ({ pathname }),
}));

function Harness() {
  useScrollToTop();
  return null;
}

describe("isAppRoute", () => {
  it("matches /app and descendants only", () => {
    expect(isAppRoute("/app")).toBe(true);
    expect(isAppRoute("/app/week/accounts")).toBe(true);
    expect(isAppRoute("/login")).toBe(false);
    expect(isAppRoute("/apple")).toBe(false);
  });
});

describe("useScrollToTop", () => {
  let root: Root | undefined;
  let container: HTMLDivElement | undefined;
  const scrollTo = vi.fn();

  beforeEach(() => {
    scrollTo.mockClear();
    pathname = "/app/portfolios/1/versions/2/funds/3";
    vi.spyOn(window, "scrollTo").mockImplementation(scrollTo);
  });

  afterEach(() => {
    act(() => {
      root?.unmount();
    });
    container?.remove();
    vi.restoreAllMocks();
  });

  async function renderHarness() {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
      root?.render(<Harness />);
    });
  }

  it("scrolls to top on mount for app routes", async () => {
    await renderHarness();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("scrolls again when pathname changes", async () => {
    await renderHarness();
    scrollTo.mockClear();

    await act(async () => {
      pathname = "/app/portfolios/1/versions/2/funds/3/tickers/AAPL";
      root?.render(<Harness />);
    });

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("does not scroll outside /app", async () => {
    pathname = "/login";
    await renderHarness();
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
