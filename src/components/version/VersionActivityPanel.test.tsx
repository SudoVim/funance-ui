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

function expandPanel(tree: ReturnType<typeof shallow>) {
  tree.find("Accordion").props().onChange({}, true);
}

const filledActivity = {
  isFilled: true,
  success: true,
  data: {
    portfolio_version_id: "v1",
    active: true,
    started_at: "2026-01-01T00:00:00Z",
    ended_at: null,
    window_start: "2026-01-01",
    window_end: "2026-01-31",
    actions: [
      {
        ticker: "AAPL",
        date: "2026-01-02",
        action: "buy",
        quantity: "1",
        price: "10",
        notional: "10",
        funds: [],
      },
      {
        ticker: "MSFT",
        date: "2026-01-03",
        action: "sell",
        quantity: "2",
        price: "20",
        notional: "40",
        funds: [],
      },
    ],
    sales: [],
    generations: [],
  },
};

const emptyActivity = {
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
};

describe("VersionActivityPanel", () => {
  const dispatch = vi.fn();

  beforeEach(() => {
    dispatch.mockReset();
    vi.mocked(useEffect).mockReset();
    vi.mocked(useDispatch).mockReturnValue(dispatch);
    vi.mocked(useSelector).mockReturnValue({ isFilled: false });
  });

  it("starts collapsed and expands on the accordion change", () => {
    const tree = shallow(<VersionActivityPanel versionId="v1" funds={[]} />);
    expect(tree.find("Accordion").props().expanded).toEqual(false);
    expandPanel(tree);
    expect(tree.find("Accordion").props().expanded).toEqual(true);
  });

  it("does not request activity while collapsed", () => {
    shallow(
      <VersionActivityPanel
        versionId="v1"
        funds={[{ fundId: "f1", fundName: "Growth" }]}
      />,
    );
    runEffects();
    expect(dispatch).not.toHaveBeenCalled();
  });

  it("requests version activity on first expand", () => {
    const tree = shallow(
      <VersionActivityPanel
        versionId="v1"
        funds={[{ fundId: "f1", fundName: "Growth" }]}
      />,
    );
    expandPanel(tree);
    runEffects();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.versionActivity/request",
      payload: { versionId: "v1", fund: undefined, ticker: undefined },
    });
  });

  it("requests scoped fund activity without a fund filter", () => {
    const tree = shallow(<VersionActivityPanel versionId="v1" fund="f1" />);
    expandPanel(tree);
    runEffects();
    expect(tree.find("Select")).toHaveLength(0);
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.versionActivity/request",
      payload: { versionId: "v1", fund: "f1", ticker: undefined },
    });
  });

  it("requests ticker-scoped activity", () => {
    const tree = shallow(
      <VersionActivityPanel versionId="v1" fund="f1" ticker="AAPL" />,
    );
    expandPanel(tree);
    runEffects();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.versionActivity/request",
      payload: { versionId: "v1", fund: "f1", ticker: "AAPL" },
    });
  });

  it("shows loading copy only after expand", () => {
    const tree = shallow(<VersionActivityPanel versionId="v1" funds={[]} />);
    runEffects();
    expect(tree.text()).not.toContain("Loading activity…");
    expandPanel(tree);
    const labels = Array.from(
      { length: tree.find("Typography").length },
      (_, index) => tree.find("Typography").at(index).props().children,
    );
    expect(labels).toContain("Loading activity…");
  });

  it("refetches when the fund filter changes while expanded", () => {
    const tree = shallow(
      <VersionActivityPanel
        versionId="v1"
        funds={[{ fundId: "f1", fundName: "Growth" }]}
      />,
    );
    expandPanel(tree);
    runEffects();
    dispatch.mockClear();
    useEffect.mockClear();
    tree
      .find("Select")
      .props()
      .onChange({ target: { value: "f1" } });
    runEffects();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.versionActivity/request",
      payload: { versionId: "v1", fund: "f1", ticker: undefined },
    });
  });

  it("resets the fund filter when versionId changes", () => {
    const tree = shallow(
      <VersionActivityPanel
        versionId="v1"
        funds={[{ fundId: "f1", fundName: "Growth" }]}
      />,
    );
    expandPanel(tree);
    runEffects();
    tree
      .find("Select")
      .props()
      .onChange({ target: { value: "f1" } });
    dispatch.mockClear();
    useEffect.mockClear();
    tree.update(
      <VersionActivityPanel
        versionId="v2"
        funds={[{ fundId: "f1", fundName: "Growth" }]}
      />,
    );
    runEffects();
    expect(tree.find("Select").props().value).toEqual("");
  });

  it("passes activity rows into VersionActivitySections", () => {
    vi.mocked(useSelector).mockReturnValue(filledActivity);
    const tree = shallow(<VersionActivityPanel versionId="v1" funds={[]} />);
    expandPanel(tree);
    const sections = tree.find("VersionActivitySections");
    expect(sections.props().actions).toHaveLength(2);
    expect(sections.props().actions[0].ticker).toEqual("AAPL");
    expect(sections.props().compact).toEqual(false);
  });

  it("passes only the scoped ticker rows and compact sections", () => {
    vi.mocked(useSelector).mockReturnValue(filledActivity);
    const tree = shallow(
      <VersionActivityPanel versionId="v1" fund="f1" ticker="AAPL" />,
    );
    expandPanel(tree);
    const sections = tree.find("VersionActivitySections");
    expect(sections.props().actions).toHaveLength(1);
    expect(sections.props().actions[0].ticker).toEqual("AAPL");
    expect(sections.props().compact).toEqual(true);
  });

  it("shows a short message when the ticker scope has no rows", () => {
    vi.mocked(useSelector).mockReturnValue(filledActivity);
    const tree = shallow(
      <VersionActivityPanel versionId="v1" fund="f1" ticker="ZZZZ" />,
    );
    expandPanel(tree);
    expect(tree.find("VersionActivitySections")).toHaveLength(0);
    expect(tree.text()).toContain("No activity in this window");
  });

  it("shows a short message when activity returns no rows", () => {
    vi.mocked(useSelector).mockReturnValue(emptyActivity);
    const tree = shallow(<VersionActivityPanel versionId="v1" funds={[]} />);
    expandPanel(tree);
    expect(tree.find("VersionActivitySections")).toHaveLength(0);
    expect(tree.text()).toContain("No activity in this window");
  });

  it("shows an error when the activity request fails", () => {
    vi.mocked(useSelector).mockReturnValue({
      isFilled: true,
      success: false,
    });
    const tree = shallow(<VersionActivityPanel versionId="v1" funds={[]} />);
    expandPanel(tree);
    expect(tree.text()).toContain(
      "Could not load brokerage activity for this version.",
    );
  });
});
