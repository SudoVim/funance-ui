import React, { useEffect } from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";
import { shallow } from "test/shallow";
import { ConfidencePage } from "./ConfidencePage";
import { dispatchConfidenceSave } from "./confidenceSave";
import { versionPlanningEditable } from "./versionView";

vi.mock("react", async (importOriginal) => {
  const original = await importOriginal<typeof import("react")>();
  return {
    ...original,
    useEffect: vi.fn(),
  };
});

vi.mock("react-redux", () => {
  return {
    useDispatch: vi.fn(),
    useSelector: vi.fn(),
  };
});

vi.mock("react-router", async (importOriginal) => {
  const original = await importOriginal<typeof import("react-router")>();
  return {
    ...original,
    useParams: vi.fn(),
  };
});

function filled(results) {
  return { isFilled: true, success: true, data: { results } };
}

function retrieved(data) {
  return { isFilled: true, success: true, data };
}

function runEffects() {
  const effects = useEffect.mock.calls.map(([effect]) => effect);
  effects.forEach((effect) => {
    effect();
  });
}

const portfolio = { id: "p1", name: "Main" };

const allocation = {
  id: "a1",
  version: "fv-1",
  ticker: "GLDM",
  current_price: "72",
  weekly_confidence: 10,
  monthly_confidence: 50,
  quarterly_confidence: 100,
  shares: 1000,
  version_action: "HOLD",
  modify_shares: 7,
  position_shares: 484,
  position_value: "80",
  budget: "90",
  budget_delta: "10",
  budget_delta_shares: "1.77",
  suggested_shares: 1000,
  suggested_change: "0",
};

const fundVersion = {
  id: "fv-1",
  fund: "f1",
  fund_name: "Gold",
  portfolio_version: "v-now",
  active: true,
  portfolio_shares: 505,
  version_action: "HOLD",
  modify_shares: 15,
  start_value: "70",
  end_value: null,
  position_value: "80",
  budget: "90",
  budget_delta: "10",
  confidence_percentage: "0.10",
  suggested_portfolio_change: -52,
  suggested_portfolio_change_value: "-4",
  allocations: [allocation],
};

const activeVersion = {
  id: "v-now",
  portfolio: "p1",
  parent: "v-old",
  active: true,
  started_at: "2026-12-08T06:00:00Z",
  ended_at: null,
  start_cash: "10",
  start_value: "70",
  end_cash: null,
  end_value: null,
  current_cash: "12",
  current_value: "80",
  change: null,
  change_percent: null,
  fund_versions: [],
};

const closedVersion = {
  ...activeVersion,
  id: "v-old",
  parent: null,
  active: false,
  started_at: "2026-12-01T06:00:00Z",
  ended_at: "2026-12-08T06:00:00Z",
};

const history = [
  {
    id: "a-old",
    version: "fv-old",
    ticker: "GLDM",
    weekly_confidence: 10,
    monthly_confidence: 25,
    quarterly_confidence: 50,
    version_active: false,
    portfolio_version: "v-old",
    started_at: "2026-12-01T06:00:00Z",
    ended_at: "2026-12-08T06:00:00Z",
  },
  {
    id: "a1",
    version: "fv-1",
    ticker: "GLDM",
    weekly_confidence: 10,
    monthly_confidence: 50,
    quarterly_confidence: 100,
    version_active: true,
    portfolio_version: "v-now",
    started_at: "2026-12-08T06:00:00Z",
    ended_at: null,
  },
];

const candles = {
  symbol: "GLDM",
  period: "weekly",
  limit: 26,
  bars: [
    {
      date: "2026-12-14",
      open: "70",
      high: "74",
      low: "69",
      close: "73",
      complete: false,
    },
  ],
  break_levels: { high: "74", low: "69" },
  break_probabilities: {
    upside: "0.4",
    downside: "0.2",
    inside: "0.4",
    sample_count: 12,
    available: true,
  },
};

function allocationHistoryRoot(
  results: typeof history,
  count = results.length,
) {
  return {
    isFilled: true,
    isLoading: false,
    count,
    next: "",
    previous: "",
    pages: {
      "1:f1:GLDM": filled(results),
    },
  };
}

function mockPage({
  version,
  fund,
}: {
  version: typeof activeVersion;
  fund: typeof fundVersion;
}) {
  const values = [
    filled([portfolio]),
    retrieved(version),
    retrieved(fund),
    filled(history),
    allocationHistoryRoot(history),
    retrieved(candles),
    retrieved({ ...candles, period: "monthly" }),
    retrieved({ ...candles, period: "quarterly" }),
    { isFilled: false },
  ];
  let call = 0;
  useSelector.mockImplementation(() => {
    const value = values[call % values.length];
    call += 1;
    return value;
  });
}

describe("confidence page", () => {
  const dispatch = vi.fn();

  beforeEach(() => {
    dispatch.mockReset();
    useEffect.mockReset();
    useDispatch.mockReset();
    useDispatch.mockReturnValue(dispatch);
    useSelector.mockReset();
    useParams.mockReset();
    useParams.mockReturnValue({
      portfolioId: "p1",
      versionId: "v-now",
      fundVersionId: "fv-1",
      symbol: "GLDM",
    });
  });

  it("lets an active version edit the three confidence integers", () => {
    mockPage({ version: activeVersion, fund: fundVersion });
    const component = shallow(<ConfidencePage />);
    expect(
      component.find("ScopeTitle").at(0).props().children.props.children[0]
        .props.children,
    ).toEqual("GLDM");
    expect(component.find("CandleChart").length).toEqual(3);
    expect(component.find("VersionActivityPanel").props()).toEqual(
      expect.objectContaining({
        versionId: "v-now",
        fund: "f1",
        ticker: "GLDM",
      }),
    );
    expect(component.find("Figure").at(0).props().value).toEqual("40%");
    expect(component.find("TextField").at(0).props().value).toEqual("10");
    expect(component.find("ConfidenceTrendChart").at(0).props().points).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: "a1", weekly: 10, current: true }),
      ]),
    );
    expect(
      component.find("ConfidenceCadenceDelta").at(0).props().change,
    ).toEqual(0);
    expect(
      component.find("ConfidenceCadenceDelta").at(1).props().change,
    ).toEqual(25);
    const presets = component.find("Button");
    expect(presets.at(0).props().children).toEqual(100);
    presets.at(1).props().onClick();
    expect(component.find("TextField").at(0).props().value).toEqual("75");
    component
      .find("Button")
      .at(component.find("Button").length - 1)
      .props()
      .onClick();
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: {
          id: "a1",
          weekly_confidence: 75,
          monthly_confidence: 50,
          quarterly_confidence: 100,
        },
      }),
    );
  });

  it("shows a locked active version as read-only confidence history", () => {
    mockPage({
      version: {
        ...activeVersion,
        committed_at: "2026-12-30T18:00:00Z",
      },
      fund: fundVersion,
    });
    const component = shallow(<ConfidencePage />);
    expect(component.find("CandleChart").length).toEqual(0);
    expect(component.find("TextField").length).toEqual(0);
    expect(component.find("Button").length).toEqual(0);
    expect(component.find("Figure").at(0).props().value).toEqual("10");
    expect(component.find("Figure").at(1).props().value).toEqual("50");
    expect(component.find("Figure").at(2).props().value).toEqual("100");
    expect(
      component.find("ConfidenceCadenceDelta").at(2).props().change,
    ).toEqual(50);
    expect(dispatch).not.toHaveBeenCalledWith(
      expect.objectContaining({
        type: expect.stringContaining("updateAllocation"),
      }),
    );
  });

  it("does not dispatch confidence save when save runs on a locked active version", () => {
    const lockedVersion = {
      ...activeVersion,
      committed_at: "2026-12-30T18:00:00Z",
    };
    expect(versionPlanningEditable(lockedVersion)).toEqual(false);
    const localDispatch = vi.fn();
    dispatchConfidenceSave(localDispatch, {
      planningEditable: versionPlanningEditable(lockedVersion),
      allocationId: allocation.id,
      parsed: {
        weekly: allocation.weekly_confidence,
        monthly: allocation.monthly_confidence,
        quarterly: allocation.quarterly_confidence,
      },
    });
    expect(localDispatch).not.toHaveBeenCalled();
  });

  it("shows a closed version as history", () => {
    useParams.mockReturnValue({
      portfolioId: "p1",
      versionId: "v-old",
      fundVersionId: "fv-1",
      symbol: "GLDM",
    });
    mockPage({
      version: closedVersion,
      fund: {
        ...fundVersion,
        portfolio_version: "v-old",
        active: false,
      },
    });
    const component = shallow(<ConfidencePage />);
    expect(component.find("CandleChart").length).toEqual(0);
    expect(component.find("TextField").length).toEqual(0);
    expect(component.find("Button").length).toEqual(0);
    expect(component.find("Figure").at(0).props().value).toEqual("10");
    expect(component.find("Figure").at(1).props().value).toEqual("50");
    expect(component.find("Figure").at(2).props().value).toEqual("100");
    expect(
      component.find("ConfidenceCadenceDelta").at(2).props().change,
    ).toEqual(50);
  });

  it("shows skeleton cards while confidence loads", () => {
    const values = [
      filled([portfolio]),
      { isFilled: false },
      { isFilled: false },
      filled([]),
      { isFilled: false },
      { isFilled: false },
      { isFilled: false },
      { isFilled: false },
      { isFilled: false },
    ];
    let call = 0;
    useSelector.mockImplementation(() => {
      const value = values[call % values.length];
      call += 1;
      return value;
    });
    const component = shallow(<ConfidencePage />);
    expect(component.find("ConfidencePageSkeleton").length).toEqual(1);
    expect(component.text()).not.toContain("Loading confidence");
    expect(component.find("CandleChart").length).toEqual(0);
  });

  it("corrects retrieve as_of when trade_window_as_of mismatches a planned sell", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 23));
    mockPage({
      version: activeVersion,
      fund: {
        ...fundVersion,
        trade_window_as_of: "2026-12-23",
        trade_window_days: 30,
        allocations: [{ ...allocation, version_action: "SELL_REMOVE_SHARES" }],
      },
    });
    shallow(<ConfidencePage />);
    runEffects();
    const asOfValues = dispatch.mock.calls
      .filter(
        ([action]) => action.type === "week.fundVersions.retrieve/request",
      )
      .map(([action]) => action.payload.as_of);
    expect(asOfValues.at(-1)).toEqual("2026-12-28");
    expect(asOfValues).toContain("2026-12-28");
    vi.useRealTimers();
  });

  it("does not refetch fund version in a loop after trade-window correction", () => {
    mockPage({
      version: activeVersion,
      fund: {
        ...fundVersion,
        allocations: [{ ...allocation, version_action: "SELL_REMOVE_SHARES" }],
      },
    });
    shallow(<ConfidencePage />);
    runEffects();
    const retrieves = dispatch.mock.calls.filter(
      ([action]) => action.type === "week.fundVersions.retrieve/request",
    );
    expect(retrieves.length).toBeLessThanOrEqual(2);
  });

  it("retrieves with sale-session as_of when this ticker is planned to sell", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 23));
    mockPage({
      version: activeVersion,
      fund: {
        ...fundVersion,
        allocations: [{ ...allocation, version_action: "SELL_REMOVE_SHARES" }],
      },
    });
    shallow(<ConfidencePage />);
    runEffects();
    const retrieve = dispatch.mock.calls.find(
      ([action]) => action.type === "week.fundVersions.retrieve/request",
    )?.[0];
    expect(retrieve?.payload).toEqual(
      expect.objectContaining({
        id: "fv-1",
        as_of: "2026-12-28",
      }),
    );
    vi.useRealTimers();
  });

  it("shows a recent-trade badge when last buy or sell is in the window", () => {
    mockPage({
      version: activeVersion,
      fund: {
        ...fundVersion,
        trade_window_as_of: "2026-12-20",
        trade_window_days: 30,
        allocations: [
          {
            ...allocation,
            last_buy_on: "2026-12-01",
            last_sell_on: null,
          },
        ],
      },
    });
    const component = shallow(<ConfidencePage />);
    expect(component.find("TradeWindowBadge").length).toEqual(1);
    expect(
      component.find("TradeWindowBadge").at(0).props().badge.label,
    ).toEqual("Recent trade");
    expect(
      component.find("TradeWindowBadge").at(0).props().badge.hint,
    ).toContain("2026-12-01");
  });

  it("omits the trade-window badge when trade dates are absent", () => {
    mockPage({ version: activeVersion, fund: fundVersion });
    const component = shallow(<ConfidencePage />);
    expect(component.find("TradeWindowBadge").length).toEqual(0);
  });

  it("omits the trade-window badge when last buy or sell is outside the window", () => {
    mockPage({
      version: activeVersion,
      fund: {
        ...fundVersion,
        trade_window_as_of: "2026-12-20",
        trade_window_days: 30,
        allocations: [
          {
            ...allocation,
            last_buy_on: "2026-11-01",
            last_sell_on: null,
          },
        ],
      },
    });
    const component = shallow(<ConfidencePage />);
    expect(component.find("TradeWindowBadge").length).toEqual(0);
  });

  it("keeps the trend chart on screen while history refetches", () => {
    const values = [
      filled([portfolio]),
      retrieved(activeVersion),
      retrieved(fundVersion),
      filled(history),
      allocationHistoryRoot(history),
      retrieved(candles),
      retrieved({ ...candles, period: "monthly" }),
      retrieved({ ...candles, period: "quarterly" }),
      { isFilled: false },
    ];
    let call = 0;
    useSelector.mockImplementation(() => {
      const value = values[call % values.length];
      call += 1;
      return value;
    });
    const component = shallow(<ConfidencePage />);
    expect(component.find("ConfidenceTrendChart").length).toEqual(1);

    values[3] = { isFilled: false };
    call = 0;
    component.update(<ConfidencePage />);
    expect(component.find("ConfidenceTrendChart").length).toEqual(1);
    expect(component.text()).not.toContain("Loading confidence history");
  });
});
