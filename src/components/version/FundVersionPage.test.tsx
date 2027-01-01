import React, { useEffect } from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";
import { shallow } from "test/shallow";
import { FundVersionPage } from "./FundVersionPage";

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

function runEffects() {
  const effects = useEffect.mock.calls.map(([effect]) => effect);
  effects.forEach((effect) => {
    effect();
  });
}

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

const portfolio = { id: "p1", name: "Main" };

const allocation = {
  id: "a1",
  version: "fv-1",
  ticker: "GLDM",
  current_price: "72",
  weekly_confidence: 10,
  monthly_confidence: 10,
  quarterly_confidence: 10,
  shares: 1000,
  version_action: "SELL_REMOVE_SHARES",
  modify_shares: 7,
  position_shares: 484,
  position_value: "80",
  budget: "90",
  budget_delta: "10",
  budget_delta_shares: "1.77",
  position_confidence_percentage: "0.42",
  suggested_shares: 1000,
  suggested_change: "0",
};

const silverAllocation = {
  ...allocation,
  id: "a2",
  ticker: "SLV",
  shares: 1800,
  budget_delta: "40",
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
  previous_confidence_percentage: "0.07",
  shares: 1050,
  remaining_shares: 50,
  suggested_portfolio_shares: 453,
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
  fund_versions: [
    {
      id: "fv-1",
      fund: "f1",
      fund_name: "Gold",
      portfolio_shares: 505,
      version_action: "HOLD",
      modify_shares: 15,
      position_value: "80",
      start_value: "70",
      end_value: null,
      budget: "90",
      budget_delta: "10",
      suggested_portfolio_shares: 453,
      suggested_portfolio_change: -52,
      allocations: [
        {
          ticker_symbol: "GLDM",
          start_value: "70",
          end_value: null,
          position_value: "80",
        },
      ],
    },
  ],
};

const closedVersion = {
  ...activeVersion,
  id: "v-old",
  parent: null,
  active: false,
  started_at: "2026-12-01T06:00:00Z",
  ended_at: "2026-12-08T06:00:00Z",
  end_cash: "11",
  end_value: "75",
  current_cash: "99",
  current_value: "200",
  fund_versions: [
    {
      ...activeVersion.fund_versions[0],
      position_value: "200",
      end_value: "75",
      allocations: [
        {
          ticker_symbol: "GLDM",
          start_value: "70",
          end_value: "75",
          position_value: "200",
        },
      ],
    },
  ],
};

function mockPage({
  version,
  fund,
  shareAction = { isFilled: false },
  versionActions = { isFilled: false },
  allocatePositions = { isFilled: false },
  syncTemplateTargets = { isFilled: false },
  advanceTemplateDca = { isFilled: false },
  updateFundVersion = { isFilled: false },
  interest = { isFilled: false },
}: {
  version: typeof activeVersion;
  fund: typeof fundVersion;
  shareAction?: Record<string, unknown>;
  versionActions?: Record<string, unknown>;
  allocatePositions?: Record<string, unknown>;
  syncTemplateTargets?: Record<string, unknown>;
  advanceTemplateDca?: Record<string, unknown>;
  updateFundVersion?: Record<string, unknown>;
  interest?: Record<string, unknown>;
}) {
  const values = [
    filled([portfolio]),
    retrieved(version),
    retrieved(fund),
    shareAction,
    versionActions,
    allocatePositions,
    syncTemplateTargets,
    advanceTemplateDca,
    updateFundVersion,
    interest,
    { isFilled: false },
  ];
  let call = 0;
  useSelector.mockImplementation(() => {
    const value = values[call % values.length];
    call += 1;
    return value;
  });
}

describe("fund version page", () => {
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
    });
  });

  function recentActivityDispatches() {
    return dispatch.mock.calls
      .map((call) => call[0])
      .filter((action) => action?.type === "week.recentActivity/request");
  }

  it("does not refetch fund version in a loop after trade-window correction", () => {
    mockPage({ version: activeVersion, fund: fundVersion });
    shallow(<FundVersionPage />);
    runEffects();
    const retrieves = dispatch.mock.calls.filter(
      ([action]) => action.type === "week.fundVersions.retrieve/request",
    );
    expect(retrieves.length).toBeLessThanOrEqual(2);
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
    shallow(<FundVersionPage />);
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

  it("retrieves with sale-session as_of when a position is planned to sell", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 23));
    mockPage({ version: activeVersion, fund: fundVersion });
    shallow(<FundVersionPage />);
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

  it("requests recent activity once with the fund entity id", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 23));
    mockPage({ version: activeVersion, fund: fundVersion });
    const component = shallow(<FundVersionPage />);
    expect(component.find("AllocationRow").length).toEqual(1);
    expect(component.find("VersionActivityPanel").props()).toEqual(
      expect.objectContaining({ versionId: "v-now", fund: "f1" }),
    );
    runEffects();
    const activityCalls = recentActivityDispatches();
    expect(activityCalls.length).toEqual(1);
    expect(activityCalls[0]).toEqual({
      type: "week.recentActivity/request",
      payload: {
        portfolioId: "p1",
        fund: "f1",
        as_of: "2026-12-28",
      },
    });
    vi.useRealTimers();
  });

  it("loads portfolio interest once and shows fund annualized return", () => {
    mockPage({
      version: activeVersion,
      fund: fundVersion,
      interest: {
        isFilled: true,
        success: true,
        data: {
          available_interest: "0.05",
          funds: [
            {
              id: "f1",
              name: "Gold",
              available_interest: "0.08",
              tickers: [{ symbol: "GLDM", available_interest: "0.11" }],
            },
          ],
        },
      },
    });
    const component = shallow(<FundVersionPage />);
    runEffects();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.interest/request",
      payload: { id: "p1" },
    });
    const figures = component.find("Figure");
    let interest: Record<string, unknown> | null = null;
    for (let index = 0; index < figures.length; index += 1) {
      const props = figures.at(index).props();
      if (props.marker === "fund-interest") {
        interest = props;
      }
    }
    expect(interest?.label).toEqual("Annualized return");
    expect(interest?.value).toEqual("8.00%");
    expect(interest?.detail).toEqual("Fund open lots at today's price");
    expect(
      component.find("AllocationRow").at(0).props().availableInterestRate,
    ).toEqual("0.11");
  });

  it("shows the active fund plan with live values and apply", () => {
    mockPage({ version: activeVersion, fund: fundVersion });
    const component = shallow(<FundVersionPage />);
    expect(
      component.find("ScopeTitle").at(0).props().children.props.children,
    ).toEqual("Gold");
    expect(component.find("Figure").at(1).props().value).toEqual("$80.00");
    expect(component.find("Figure").at(4).props().value).toEqual("10.00%");
    expect(
      component.find("Figure").at(4).props().valueCompanion.props.change,
    ).toEqual(3);
    expect(component.find("Figure").at(5).props().label).toEqual(
      "Total fund shares",
    );
    expect(component.find("Figure").at(5).props().value).toEqual("1050");
    expect(component.find("Figure").at(5).props().detail).toEqual(
      "1000 allocated · 50 remaining",
    );
    expect(component.find("Figure").at(6).props().label).toEqual(
      "Remaining shares",
    );
    expect(component.find("Figure").at(6).props().value).toEqual("50");
    expect(component.find("Figure").at(7).props().label).toEqual(
      "Suggested portfolio shares",
    );
    expect(component.find("Figure").at(7).props().value).toEqual("453");
    expect(component.find("Figure").at(7).props().detail).toEqual(
      "-52 · -$4.00",
    );
    expect(component.find("Button").at(0).props().children).toEqual(
      "Apply fund shares",
    );
    expect(component.find("Button").at(1).props().children).toEqual(
      "Apply position actions",
    );
    expect(component.find("Button").at(2).props().children).toEqual(
      "Reset positions to value",
    );
    expect(component.find("Button").at(2).props().sx).toEqual({
      minHeight: { xs: 44, sm: 36 },
    });
    expect(component.find("AllocationRow").at(0).props().editable).toEqual(
      true,
    );
    expect(component.find("AllocationRow").at(0).props().currentValue).toEqual(
      "80",
    );
    const lines = component.find("Typography");
    let action: Record<string, unknown> | null = null;
    for (let index = 0; index < lines.length; index += 1) {
      const props = lines.at(index).props();
      if (props["data-fund-action"] === "HOLD") {
        action = props;
      }
    }
    expect(action?.children).toEqual("remove individual");
  });

  it("keeps a locked active version read-only and hides apply", () => {
    mockPage({
      version: {
        ...activeVersion,
        committed_at: "2026-12-30T18:00:00Z",
      },
      fund: fundVersion,
    });
    const component = shallow(<FundVersionPage />);
    expect(component.find("Figure").at(1).props().value).toEqual("$80.00");
    expect(component.find("Button").length).toEqual(0);
    expect(component.find("AllocationRow").at(0).props().editable).toEqual(
      false,
    );
    expect(
      component.find("AllocationRow").at(0).props().onDraftChange,
    ).toBeUndefined();
  });

  it("shows closed history from end values and hides apply", () => {
    useParams.mockReturnValue({
      portfolioId: "p1",
      versionId: "v-old",
      fundVersionId: "fv-1",
    });
    mockPage({
      version: closedVersion,
      fund: {
        ...fundVersion,
        portfolio_version: "v-old",
        active: false,
        end_value: "75",
        position_value: "200",
        allocations: [{ ...allocation, position_value: "200" }],
      },
    });
    const component = shallow(<FundVersionPage />);
    expect(component.find("Figure").at(1).props().value).toEqual("$75.00");
    expect(component.find("Button").length).toEqual(0);
    expect(component.find("AllocationRow").at(0).props().editable).toEqual(
      false,
    );
    expect(component.find("AllocationRow").at(0).props().currentValue).toEqual(
      "75",
    );
    expect(
      component.find("AllocationRow").at(0).props().onDraftChange,
    ).toBeUndefined();
    expect(component.find("Figure").at(2).props().detail).toEqual("505 shares");
    expect(component.find("Figure").at(4).props().label).toEqual(
      "Total fund shares",
    );
    expect(component.find("Figure").at(5).props().label).toEqual(
      "Remaining shares",
    );
    let suggested: Record<string, unknown> | null = null;
    const figures = component.find("Figure");
    for (let index = 0; index < figures.length; index += 1) {
      const props = figures.at(index).props();
      if (props.marker === "fund-suggested-portfolio-shares") {
        suggested = props;
      }
    }
    expect(suggested?.label).toEqual("Suggested portfolio shares");
    expect(suggested?.value).toEqual("453");
  });

  it("shows skeleton cards while the fund version loads", () => {
    const values = [
      filled([portfolio]),
      { isFilled: false },
      { isFilled: false },
      { isFilled: false },
      { isFilled: false },
      { isFilled: false },
      { isFilled: false },
    ];
    let call = 0;
    useSelector.mockImplementation(() => {
      const value = values[Math.min(call, values.length - 1)];
      call += 1;
      return value;
    });
    const component = shallow(<FundVersionPage />);
    expect(component.find("FundVersionPageSkeleton").length).toEqual(1);
    expect(component.text()).not.toContain("Loading fund version");
    expect(component.find("AllocationRow").length).toEqual(0);
  });

  it("updates a saved position in place from the patch response", () => {
    mockPage({ version: activeVersion, fund: fundVersion });
    const component = shallow(<FundVersionPage />);
    component
      .find("AllocationRow")
      .at(0)
      .props()
      .onSaved({
        ...allocation,
        version_action: "BUY",
        modify_shares: 4,
      });
    expect(
      component.find("AllocationRow").at(0).props().allocation.version_action,
    ).toEqual("BUY");
    expect(
      component.find("AllocationRow").at(0).props().allocation.modify_shares,
    ).toEqual(4);
    expect(component.find("Skeleton").length).toEqual(0);
  });

  it("clears a removed position's unsaved preview draft", () => {
    mockPage({
      version: activeVersion,
      fund: {
        ...fundVersion,
        remaining_shares: 50,
        allocations: [allocation, silverAllocation],
      },
    });
    const component = shallow(<FundVersionPage />);
    component
      .find("AllocationRow")
      .at(1)
      .props()
      .onDraftChange("a1", {
        overlay: { id: "a1", version_action: "BUY", modify_shares: 7 },
        invalid: false,
      });
    expect(component.find("AllocationRow").at(1).props().previewEdited).toEqual(
      true,
    );
    component.find("AllocationRow").at(1).props().onRemoved(allocation);
    expect(component.find("AllocationRow").length).toEqual(1);
    expect(
      component.find("AllocationRow").at(0).props().allocation.ticker,
    ).toEqual("SLV");
    expect(component.find("AllocationRow").at(0).props().previewEdited).toEqual(
      false,
    );
  });

  it("removes a position in place and raises remaining shares", () => {
    mockPage({
      version: activeVersion,
      fund: {
        ...fundVersion,
        shares: 2850,
        remaining_shares: 50,
        allocations: [allocation, silverAllocation],
      },
    });
    const component = shallow(<FundVersionPage />);
    expect(component.find("Figure").at(6).props().value).toEqual("50");
    expect(
      component.find("AllocationRow").at(0).props().allocation.ticker,
    ).toEqual("SLV");
    component.find("AllocationRow").at(1).props().onRemoved(allocation);
    expect(component.find("AllocationRow").length).toEqual(1);
    expect(
      component.find("AllocationRow").at(0).props().allocation.ticker,
    ).toEqual("SLV");
    expect(component.find("Figure").at(6).props().value).toEqual("1050");
    expect(component.find("Skeleton").length).toEqual(0);
    expect(component.find("ScopeTitle").length).toEqual(1);
  });

  it("orders positions by reverse fund shares", () => {
    mockPage({
      version: activeVersion,
      fund: {
        ...fundVersion,
        allocations: [allocation, silverAllocation],
      },
    });
    const component = shallow(<FundVersionPage />);
    expect(
      component.find("AllocationRow").at(0).props().allocation.ticker,
    ).toEqual("SLV");
    expect(
      component.find("AllocationRow").at(1).props().allocation.ticker,
    ).toEqual("GLDM");
  });

  it("asks for confirmation before resetting positions to value", () => {
    mockPage({ version: activeVersion, fund: fundVersion });
    const component = shallow(<FundVersionPage />);
    component.find("Button").at(2).props().onClick();
    expect(component.find("Button").at(2).props().children).toEqual(
      "Confirm reset",
    );
    expect(component.find("Button").at(3).props().children).toEqual("Cancel");
    expect(dispatch).not.toHaveBeenCalledWith(
      expect.objectContaining({
        type: "week.actions.allocateFromPositions/request",
      }),
    );
    component.find("Button").at(3).props().onClick();
    expect(component.find("Button").at(2).props().children).toEqual(
      "Reset positions to value",
    );
    component.find("Button").at(2).props().onClick();
    component.find("Button").at(2).props().onClick();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.actions.allocateFromPositions/request",
      payload: { id: "fv-1" },
    });
  });

  it("shows a failed reset and does not hide the confirm step", () => {
    mockPage({
      version: activeVersion,
      fund: fundVersion,
      allocatePositions: {
        isFilled: true,
        success: false,
        errorData: { detail: "Cannot apply this action." },
      },
    });
    const component = shallow(<FundVersionPage />);
    const lines = component.find("Typography");
    let error: unknown = null;
    for (let index = 0; index < lines.length; index += 1) {
      const props = lines.at(index).props();
      if (props.color === "error") {
        error = props.children;
      }
    }
    expect(error).toEqual("Cannot apply this action.");
  });

  it("does not reload when remounting with a prior reset success", () => {
    mockPage({
      version: activeVersion,
      fund: fundVersion,
      allocatePositions: { isFilled: true, success: true },
    });
    shallow(<FundVersionPage />);
    runEffects();
    const retrieves = dispatch.mock.calls.filter(
      ([action]) => action.type === "week.fundVersions.retrieve/request",
    );
    expect(retrieves.length).toEqual(1);
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.actions.allocateFromPositions/clear",
      payload: { id: "fv-1" },
    });
  });

  it("reloads once after a reset on this mount", () => {
    mockPage({ version: activeVersion, fund: fundVersion });
    const component = shallow(<FundVersionPage />);
    component.find("Button").at(2).props().onClick();
    component.find("Button").at(2).props().onClick();
    mockPage({
      version: activeVersion,
      fund: fundVersion,
      allocatePositions: { isFilled: true, success: true },
    });
    useEffect.mockClear();
    component.update(<FundVersionPage />);
    runEffects();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.fundVersions.retrieve/request",
      payload: expect.objectContaining({
        id: "fv-1",
        as_of: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      }),
    });
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.actions.allocateFromPositions/clear",
      payload: { id: "fv-1" },
    });
  });

  it("hides glide toward template when the portfolio version is locked", () => {
    mockPage({
      version: {
        ...activeVersion,
        committed_at: "2026-12-31T12:00:00Z",
      },
      fund: {
        ...fundVersion,
        has_template: true,
        template_shift_percentage: 20,
        allocations: [{ ...allocation, target_shares: 900 }],
      },
    });
    const component = shallow(<FundVersionPage />);
    const buttons = component.find("Button");
    for (let index = 0; index < buttons.length; index += 1) {
      expect(buttons.at(index).props().children).not.toBe(
        "Glide toward template",
      );
    }
  });

  it("offers glide toward template when the fund has a template", () => {
    mockPage({
      version: activeVersion,
      fund: {
        ...fundVersion,
        has_template: true,
        template_shift_percentage: 25,
        allocations: [{ ...allocation, target_shares: 900 }],
      },
    });
    const component = shallow(<FundVersionPage />);
    const buttons = component.find("Button");
    let glideButton = null;
    for (let index = 0; index < buttons.length; index += 1) {
      if (buttons.at(index).props().children === "Glide toward template") {
        glideButton = buttons.at(index);
        break;
      }
    }
    expect(glideButton).not.toBeNull();
    glideButton?.props().onClick();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.actions.advanceTemplateDca/request",
      payload: { id: "fv-1" },
    });
  });
});
