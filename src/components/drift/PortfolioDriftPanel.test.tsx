import React, { useEffect } from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { shallow } from "test/shallow";
import { PortfolioDriftPanel } from "./PortfolioDriftPanel";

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
  useEffect.mock.calls.forEach(([effect]) => effect());
}

describe("PortfolioDriftPanel", () => {
  let dispatch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    dispatch = vi.fn();
    useDispatch.mockReturnValue(dispatch);
    useEffect.mockReset();
    useSelector.mockReset();
  });

  it("requests drift for the portfolio on mount", () => {
    useSelector.mockReturnValue({ isFilled: false });
    shallow(<PortfolioDriftPanel portfolioId="p1" />);
    runEffects();
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "week.drift/request",
        payload: expect.objectContaining({
          id: "p1",
          basis: "holdings_vs_planning",
          absolute_band_pct: "",
        }),
      }),
    );
  });

  it("shows empty copy when tickers list is empty", () => {
    useSelector.mockReturnValue({
      isFilled: true,
      success: true,
      data: {
        portfolio_id: "p1",
        portfolio_version_id: "v1",
        basis: "holdings_vs_planning",
        absolute_band_pct: null,
        as_of: "2026-01-01",
        tickers: [],
      },
    });
    const component = shallow(<PortfolioDriftPanel portfolioId="p1" />);
    runEffects();
    expect(component.text()).toContain(
      "No actively allocated tickers on the active portfolio version",
    );
  });

  const driftWithTickers = {
    isFilled: true,
    success: true,
    data: {
      portfolio_id: "p1",
      portfolio_version_id: "v1",
      basis: "holdings_vs_planning" as const,
      absolute_band_pct: null,
      as_of: "2026-01-01",
      tickers: [
        {
          ticker: "GLDM",
          template_weight: "0.40000000",
          planning_weight: "0.50000000",
          holding_weight: "0.45000000",
          planning_vs_template: "0.10000000",
          holdings_vs_planning: "-0.05000000",
          holdings_vs_template: "0.05000000",
        },
      ],
    },
  };

  it("refetches when Compare basis changes", () => {
    useSelector.mockReturnValue(driftWithTickers);
    const tree = shallow(<PortfolioDriftPanel portfolioId="p1" />);
    runEffects();
    dispatch.mockClear();
    useEffect.mockClear();
    tree
      .find("Select")
      .props()
      .onChange({ target: { value: "planning_vs_template" } });
    runEffects();
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "week.drift/request",
        payload: expect.objectContaining({
          id: "p1",
          basis: "planning_vs_template",
        }),
      }),
    );
  });

  it("renders breach chips from API flags", () => {
    useSelector.mockReturnValue({
      ...driftWithTickers,
      data: {
        ...driftWithTickers.data,
        tickers: [
          {
            ...driftWithTickers.data.tickers[0],
            holdings_vs_planning_breach: true,
            planning_vs_template_breach: false,
          },
        ],
      },
    });
    const tree = shallow(<PortfolioDriftPanel portfolioId="p1" />);
    runEffects();
    const chips = tree.find("Chip");
    expect(chips).toHaveLength(1);
    expect(chips.props().label).toBe("Breach");
  });

  it("notes null template weights", () => {
    useSelector.mockReturnValue({
      isFilled: true,
      success: true,
      data: {
        portfolio_id: "p1",
        portfolio_version_id: "v1",
        basis: "holdings_vs_planning",
        absolute_band_pct: null,
        as_of: "2026-01-01",
        tickers: [
          {
            ticker: "AAPL",
            template_weight: null,
            planning_weight: "1.00000000",
            holding_weight: "0.50000000",
            planning_vs_template: null,
            holdings_vs_planning: "-0.50000000",
            holdings_vs_template: null,
          },
        ],
      },
    });
    const component = shallow(<PortfolioDriftPanel portfolioId="p1" />);
    runEffects();
    expect(component.text()).toContain("no template link");
    expect(component.text()).toContain("AAPL");
  });
});
