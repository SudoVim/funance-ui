import React, { useEffect } from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { shallow } from "test/shallow";
import { VersionActivityPanel } from "./VersionActivityPanel";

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

describe("VersionActivityPanel", () => {
  const dispatch = vi.fn();

  beforeEach(() => {
    dispatch.mockReset();
    vi.mocked(useEffect).mockReset();
    vi.mocked(useDispatch).mockReturnValue(dispatch);
    vi.mocked(useSelector).mockReturnValue({ isFilled: false });
  });

  it("requests version activity for the version", () => {
    shallow(
      <VersionActivityPanel
        versionId="v1"
        funds={[{ fundId: "f1", fundName: "Growth" }]}
      />,
    );
    runEffects();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.versionActivity/request",
      payload: { versionId: "v1", fund: undefined },
    });
  });

  it("shows an error when the activity request fails", () => {
    vi.mocked(useSelector).mockReturnValue({
      isFilled: true,
      success: false,
    });
    const tree = shallow(<VersionActivityPanel versionId="v1" funds={[]} />);
    expect(tree.text()).toContain(
      "Could not load brokerage activity for this version.",
    );
  });

  it("renders activity sections when data is filled", () => {
    vi.mocked(useSelector).mockReturnValue({
      isFilled: true,
      success: true,
      data: {
        portfolio_version_id: "v1",
        active: true,
        started_at: "2026-01-01T00:00:00Z",
        ended_at: null,
        window_start: "2026-01-01",
        window_end: "2026-01-31",
        actions: [],
        sales: [],
        generations: [],
      },
    });
    const tree = shallow(<VersionActivityPanel versionId="v1" funds={[]} />);
    expect(tree.find("VersionActivitySections")).toHaveLength(1);
  });
});
