import React, { useEffect } from "react";
import { vi, describe, beforeEach, it, expect } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { shallow } from "test/shallow";
import { PositionDetailDrawer } from "./PositionDetailDrawer";

vi.mock("react", async (importOriginal) => {
  const original = await importOriginal<typeof import("react")>();
  return {
    ...original,
    useEffect: vi.fn(),
  };
});

vi.mock("react-redux", () => ({
  useDispatch: vi.fn(),
  useSelector: vi.fn(),
}));

function runEffects() {
  const effects = useEffect.mock.calls.map(([effect]) => effect);
  effects.forEach((effect) => {
    effect();
  });
}

function runEffectCleanups() {
  for (const [effect] of useEffect.mock.calls) {
    const cleanup = effect();
    if (typeof cleanup === "function") {
      cleanup();
    }
  }
}

describe("PositionDetailDrawer", () => {
  const dispatch = vi.fn();
  const onClose = vi.fn();

  beforeEach(() => {
    dispatch.mockReset();
    useEffect.mockReset();
    useDispatch.mockReset();
    useDispatch.mockReturnValue(dispatch);
    useSelector.mockReset();
    useSelector.mockReturnValue({ isEmpty: true });
  });

  it("requests portfolio position resolve while open", () => {
    shallow(
      <PositionDetailDrawer
        open
        portfolioId="port-1"
        tickerSymbol="AAPL"
        onClose={onClose}
      />,
    );
    runEffects();
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "holdings.holdingAccountPositions.resolve/request",
        payload: { tickerSymbol: "AAPL", portfolioId: "port-1" },
      }),
    );
  });

  it("loads the ledger after resolve fills", () => {
    useSelector.mockReturnValue({
      isFilled: true,
      success: true,
      data: { id: "pos-9" },
    });
    shallow(
      <PositionDetailDrawer
        open
        portfolioId="port-1"
        tickerSymbol="AAPL"
        onClose={onClose}
      />,
    );
    runEffects();
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "holdings.holdingAccountPositions/loadLedger",
        payload: "pos-9",
      }),
    );
  });

  it("clears resolve and ledger on effect cleanup", () => {
    shallow(
      <PositionDetailDrawer
        open
        portfolioId="port-1"
        tickerSymbol="AAPL"
        onClose={onClose}
      />,
    );
    runEffectCleanups();
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "holdings.holdingAccountPositions.resolve/clear",
        payload: { tickerSymbol: "AAPL", portfolioId: "port-1" },
      }),
    );
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "holdings.holdingAccountPositions/clearLedger",
      }),
    );
  });
});
