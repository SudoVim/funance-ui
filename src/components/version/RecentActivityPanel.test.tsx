import React, { useEffect } from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { shallow } from "test/shallow";
import { RecentActivityPanel } from "./RecentActivityPanel";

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
  useEffect.mock.calls.forEach(([effect]) => {
    effect();
  });
}

function expandPanel(tree: ReturnType<typeof shallow>) {
  tree.find("Accordion").props().onChange({}, true);
}

describe("RecentActivityPanel", () => {
  const dispatch = vi.fn();

  beforeEach(() => {
    dispatch.mockReset();
    vi.mocked(useEffect).mockReset();
    vi.mocked(useDispatch).mockReturnValue(dispatch);
    vi.mocked(useSelector).mockReturnValue({ isFilled: false });
  });

  it("requests recent activity when expanded", () => {
    const tree = shallow(
      <RecentActivityPanel portfolioId="p1" asOf="2025-12-31" fund="f1" />,
    );
    expandPanel(tree);
    runEffects();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.recentActivity/request",
      payload: {
        portfolioId: "p1",
        as_of: "2025-12-31",
        fund: "f1",
        ticker: undefined,
      },
    });
  });
});
