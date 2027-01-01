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

describe("PositionDetailDrawer", () => {
  const dispatch = vi.fn();

  beforeEach(() => {
    dispatch.mockReset();
    useEffect.mockReset();
    useDispatch.mockReset();
    useDispatch.mockReturnValue(dispatch);
    useSelector.mockReset();
    useSelector.mockReturnValue({ isEmpty: true });
  });

  it("opens a drawer and requests portfolio position resolve", () => {
    shallow(
      <PositionDetailDrawer
        open
        portfolioId="port-1"
        tickerSymbol="AAPL"
        onClose={vi.fn()}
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
});
