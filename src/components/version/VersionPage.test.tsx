import React, { useEffect } from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router";
import { shallow } from "test/shallow";
import { VersionPage } from "./VersionPage";
import { VersionRedirect } from "./VersionRedirect";
import { FundVersionRow } from "./FundVersionRow";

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
    useNavigate: vi.fn(),
    useParams: vi.fn(),
  };
});

function filled(results) {
  return { isFilled: true, success: true, data: { results } };
}

function retrieved(data) {
  return { isFilled: true, success: true, data };
}

function emptyEndpoint() {
  return { isFilled: false };
}

function runEffects() {
  const effects = useEffect.mock.calls.map(([effect]) => effect);
  effects.forEach((effect) => {
    effect();
  });
}

const portfolio = { id: "p1", name: "Main" };

const closedFund = {
  id: "fv-1",
  fund: "f1",
  fund_name: "Income",
  portfolio_shares: 1000,
  version_action: "HOLD",
  modify_shares: 0,
  position_value: "200",
  start_value: "70",
  end_value: "75",
  budget: "90",
  budget_delta: "10",
  suggested_portfolio_shares: 1100,
  suggested_portfolio_change: 100,
};

const activeVersion = {
  id: "v-now",
  portfolio: "p1",
  parent: "v-old",
  active: true,
  committed_at: null,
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
  sale_revenue: "13",
  dividend_revenue: "1.25",
  start_cost_basis: "60",
  current_cost_basis: "70",
  cost_basis_change: "10",
  value_change_ex_basis: "0",
  version_summary: "",
  fund_versions: [
    {
      ...closedFund,
      position_value: "80",
      end_value: null,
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
  version_summary: "Income finished the week at $75.",
  fund_versions: [closedFund],
};

function mockPage({
  version,
  versions = [closedVersion, activeVersion],
  funds = [],
}: {
  version: typeof activeVersion | { isFilled: false };
  versions?: unknown[];
  funds?: unknown[];
}) {
  const values = [
    filled([portfolio]),
    version && "id" in version ? retrieved(version) : version,
    filled(versions),
    filled(funds),
    emptyEndpoint(),
  ];
  let call = 0;
  useSelector.mockImplementation(() => {
    const value = values[call % values.length];
    call += 1;
    return value;
  });
}

function buttonByLabel(component: ReturnType<typeof shallow>, label: string) {
  const buttons = component.find("Button");
  for (let index = 0; index < buttons.length; index += 1) {
    const node = buttons.at(index);
    if (node.props().children === label) {
      return node;
    }
  }
  return null;
}

function versionButtons(component: ReturnType<typeof shallow>) {
  const buttons = component.find("Button");
  const found: Array<{
    label: unknown;
    to: unknown;
    disabled: unknown;
  }> = [];
  for (let index = 0; index < buttons.length; index += 1) {
    const props = buttons.at(index).props();
    found.push({
      label: props.children,
      to: props.to,
      disabled: props.disabled,
    });
  }
  return found;
}

const listAllocation = {
  id: "a1",
  version: "fv-sell",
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
  suggested_shares: 1000,
  suggested_change: "0",
};

const fundWithPlannedSell = {
  id: "fv-sell",
  fund: "f1",
  fund_name: "Gold",
  portfolio_version: "v-now",
  active: true,
  portfolio_shares: 505,
  version_action: "HOLD",
  modify_shares: 0,
  position_value: "80",
  trade_window_as_of: "2026-12-23",
  trade_window_days: 30,
  allocations: [listAllocation],
};

describe("portfolio version page", () => {
  const dispatch = vi.fn();

  beforeEach(() => {
    dispatch.mockReset();
    useEffect.mockReset();
    useDispatch.mockReset();
    useDispatch.mockReturnValue(dispatch);
    useSelector.mockReset();
    useNavigate.mockReset();
    useNavigate.mockReturnValue(vi.fn());
    useParams.mockReset();
    useParams.mockReturnValue({ portfolioId: "p1", versionId: "v-now" });
  });

  it("corrects fund-versions list as_of when trade_window_as_of mismatches a planned sell", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 23));
    mockPage({ version: activeVersion, funds: [fundWithPlannedSell] });
    shallow(<VersionPage />);
    runEffects();
    const lists = dispatch.mock.calls
      .filter(([action]) => action.type === "week.fundVersions.list/fetchPage")
      .map(([action]) => action.payload.as_of);
    expect(lists.at(-1)).toEqual("2026-12-28");
    expect(lists).toContain("2026-12-28");
    vi.useRealTimers();
  });

  it("shows the active plan with live values and editable funds", () => {
    mockPage({ version: activeVersion });
    const component = shallow(<VersionPage />);
    expect(component.find("ScopeTitle").at(0).props().children).toEqual(
      "Active 2026-12-08",
    );
    expect(component.find("TextField").length).toEqual(0);
    const buttons = versionButtons(component);
    expect(buttons.map((button) => button.label)).toEqual(
      expect.arrayContaining(["Lock version", "Previous", "Next"]),
    );
    expect(buttons.find((button) => button.label === "Previous")).toEqual({
      label: "Previous",
      to: "/app/portfolios/p1/versions/v-old",
      disabled: undefined,
    });
    expect(buttons.find((button) => button.label === "Next")).toEqual({
      label: "Next",
      to: undefined,
      disabled: true,
    });
    expect(component.find("Figure").at(0).props().value).toEqual("$12.00");
    expect(component.find("Figure").at(1).props().value).toEqual("$80.00");
    expect(component.find("Figure").at(3).props().label).toEqual(
      "Sale revenue",
    );
    expect(component.find("Figure").at(3).props().hint).toContain(
      "every position in the portfolio's holding accounts",
    );
    expect(component.find("Figure").at(3).props().value).toEqual("$13.00");
    expect(component.find("Figure").at(4).props().label).toEqual(
      "Dividend revenue",
    );
    expect(component.find("Figure").at(4).props().hint).toContain(
      "every position in the portfolio's holding accounts",
    );
    expect(component.find("Figure").at(4).props().value).toEqual("$1.25");
    expect(component.find("VersionActivityPanel")).toHaveLength(1);
    expect(component.find("Figure").at(5).props().label).toEqual(
      "Cost basis change",
    );
    expect(component.find("Figure").at(5).props().hint).toContain(
      "only the tickers allocated to this version",
    );
    expect(component.find("Figure").at(5).props().value).toEqual("$10.00");
    expect(component.find("Figure").at(6).props().label).toEqual(
      "Value change",
    );
    expect(component.find("Figure").at(6).props().value).toEqual("$0.00");
    const shopping = [];
    const boxes = component.find("Box");
    for (let index = 0; index < boxes.length; index += 1) {
      const props = boxes.at(index).props();
      if (props.to === "/app/portfolios/p1/shopping-list") {
        shopping.push(props);
      }
    }
    expect(shopping).toHaveLength(1);
    expect(shopping[0].children).toEqual("Shopping list");
    expect(component.find("FundVersionRow").at(0).props().editable).toEqual(
      true,
    );
    expect(component.find("FundVersionRow").at(0).props().currentValue).toEqual(
      "80",
    );
    expect(component.find("VersionSummary").length).toEqual(0);
    expect(buttonByLabel(component, "Lock version")).not.toEqual(null);
  });

  it("shows suggested portfolio shares on fund rows when the list returns them", () => {
    const listedFund = {
      id: "fv-1",
      fund: "f1",
      fund_name: "Income",
      portfolio_version: "v-now",
      active: true,
      portfolio_shares: 1000,
      version_action: "HOLD",
      modify_shares: 0,
      position_value: "80",
      start_value: "70",
      end_value: null,
      budget: "90",
      budget_delta: "10",
      suggested_portfolio_shares: 1100,
      suggested_portfolio_change: 100,
      suggested_portfolio_change_value: "-4",
      confidence_percentage: "0.62",
      allocations: [],
    };
    mockPage({ version: activeVersion, funds: [listedFund] });
    const component = shallow(<VersionPage />);
    const rowProps = component.find("FundVersionRow").at(0).props();
    const fundRow = shallow(<FundVersionRow {...rowProps} />);
    const labels: string[] = [];
    for (let index = 0; index < fundRow.find("Figure").length; index += 1) {
      labels.push(String(fundRow.find("Figure").at(index).props().label));
    }
    expect(labels).toContain("Suggested portfolio shares");
    let suggestedValue: unknown;
    for (let index = 0; index < fundRow.find("Figure").length; index += 1) {
      const props = fundRow.find("Figure").at(index).props();
      if (props.label === "Suggested portfolio shares") {
        suggestedValue = props.value;
      }
    }
    expect(suggestedValue).toEqual("1100");
  });

  it("keeps a locked active version read-only and hides lock", () => {
    mockPage({
      version: {
        ...activeVersion,
        committed_at: "2026-12-30T18:00:00Z",
      },
    });
    const component = shallow(<VersionPage />);
    expect(component.find("ScopeTitle").at(0).props().children).toContain(
      "Locked",
    );
    expect(component.find("Chip").at(0).props().label).toEqual("Locked");
    expect(component.find("FundVersionRow").at(0).props().editable).toEqual(
      false,
    );
    expect(buttonByLabel(component, "Lock version")).toEqual(null);
  });

  it("dispatches commit when Lock version is clicked", () => {
    const dispatch = vi.fn();
    useDispatch.mockReturnValue(dispatch);
    mockPage({ version: activeVersion });
    const component = shallow(<VersionPage />);
    const lock = buttonByLabel(component, "Lock version");
    expect(lock).not.toEqual(null);
    lock?.props().onClick({});
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.actions.commitPortfolioVersion/request",
      payload: { id: "v-now" },
    });
  });

  it("shows closed history from end values and keeps funds read-only", () => {
    useParams.mockReturnValue({ portfolioId: "p1", versionId: "v-old" });
    mockPage({ version: closedVersion });
    const component = shallow(<VersionPage />);
    expect(component.find("ScopeTitle").at(0).props().children).toEqual(
      "Closed 2026-12-01 – 2026-12-08 · 7 days",
    );
    expect(component.find("TextField").length).toEqual(0);
    expect(versionButtons(component)).toEqual([
      { label: "Previous", to: undefined, disabled: true },
      {
        label: "Next",
        to: "/app/portfolios/p1/versions/v-now",
        disabled: undefined,
      },
    ]);
    expect(component.find("VersionSummary").at(0).props().text).toEqual(
      "Income finished the week at $75.",
    );
    expect(component.find("VersionSummary").at(0).props().tone).toEqual("up");
    expect(component.find("Figure").at(0).props().value).toEqual("$11.00");
    expect(component.find("Figure").at(1).props().value).toEqual("$75.00");
    expect(component.find("Figure").at(2).props().tone).toEqual("up");
    expect(component.find("Figure").at(3).props().value).toEqual("$13.00");
    expect(component.find("Figure").at(4).props().value).toEqual("$1.25");
    expect(component.find("Figure").at(5).props().tone).toEqual("up");
    expect(component.find("Figure").at(6).props().tone).toEqual("flat");
    const closedShopping = [];
    const closedBoxes = component.find("Box");
    for (let index = 0; index < closedBoxes.length; index += 1) {
      const props = closedBoxes.at(index).props();
      if (props.to === "/app/portfolios/p1/shopping-list") {
        closedShopping.push(props);
      }
    }
    expect(closedShopping).toHaveLength(0);
    expect(component.find("FundVersionRow").at(0).props().editable).toEqual(
      false,
    );
    expect(component.find("FundVersionRow").at(0).props().currentValue).toEqual(
      "75",
    );
  });

  it("lists funds by the largest change first", () => {
    useParams.mockReturnValue({ portfolioId: "p1", versionId: "v-old" });
    mockPage({
      version: {
        ...closedVersion,
        fund_versions: [
          closedFund,
          {
            ...closedFund,
            id: "fv-2",
            fund: "f2",
            fund_name: "Growth",
            start_value: "40",
            end_value: "20",
            position_value: "200",
          },
        ],
      },
    });
    const component = shallow(<VersionPage />);
    expect(
      component.find("FundVersionRow").at(0).props().fund.fund_name,
    ).toEqual("Growth");
    expect(
      component.find("FundVersionRow").at(1).props().fund.fund_name,
    ).toEqual("Income");
  });

  it("paints a closed summary with the same down tone as total value", () => {
    useParams.mockReturnValue({ portfolioId: "p1", versionId: "v-old" });
    mockPage({
      version: {
        ...closedVersion,
        end_cash: "8",
        end_value: "60",
        version_summary: "Main finished the week down.",
      },
    });
    const component = shallow(<VersionPage />);
    expect(component.find("Figure").at(2).props().value).toEqual("$68.00");
    expect(component.find("Figure").at(2).props().tone).toEqual("down");
    expect(component.find("VersionSummary").at(0).props().tone).toEqual("down");
  });

  it("shows skeleton cards while the version loads", () => {
    mockPage({ version: { isFilled: false } });
    const component = shallow(<VersionPage />);
    expect(component.find("VersionPageSkeleton").length).toEqual(1);
    expect(component.text()).not.toContain("Loading version");
    expect(component.find("FundVersionRow").length).toEqual(0);
  });

  it("updates a saved fund row in place from the patch response", () => {
    mockPage({ version: activeVersion });
    const component = shallow(<VersionPage />);
    component.find("FundVersionRow").at(0).props().onSaved({
      id: "fv-1",
      fund: "f1",
      fund_name: "Income",
      portfolio_version: "v-now",
      active: true,
      portfolio_shares: 12,
      version_action: "ADD",
      modify_shares: 2,
      start_value: "70",
      end_value: null,
      position_value: "80",
      budget: "90",
      budget_delta: "10",
      suggested_portfolio_change: 100,
      suggested_portfolio_change_value: "-4",
      allocations: [],
    });
    expect(
      component.find("FundVersionRow").at(0).props().fund.portfolio_shares,
    ).toEqual(12);
    expect(
      component.find("FundVersionRow").at(0).props().fund.version_action,
    ).toEqual("ADD");
    expect(component.find("Skeleton").length).toEqual(0);
    expect(component.find("ScopeTitle").at(0).props().children).toEqual(
      "Active 2026-12-08",
    );
  });

  it("keeps fund confidence and the HOLD pill while the fund list refetches", () => {
    const listedFund = {
      id: "fv-1",
      fund: "f1",
      fund_name: "Income",
      portfolio_version: "v-now",
      active: true,
      portfolio_shares: 1000,
      version_action: "HOLD",
      modify_shares: 0,
      position_value: "80",
      start_value: "70",
      end_value: null,
      budget: "90",
      budget_delta: "10",
      suggested_portfolio_shares: 1100,
      suggested_portfolio_change: 100,
      suggested_portfolio_change_value: "-4",
      confidence_percentage: "0.62",
      allocations: [{ version_action: "BUY", modify_shares: 3 }],
    };
    const values = [
      filled([portfolio]),
      retrieved(activeVersion),
      filled([closedVersion, activeVersion]),
      filled([listedFund]),
    ];
    let call = 0;
    useSelector.mockImplementation(() => {
      const value = values[call % values.length];
      call += 1;
      return value;
    });
    const component = shallow(<VersionPage />);
    expect(
      component.find("FundVersionRow").at(0).props().fund.confidence_percentage,
    ).toEqual("0.62");
    expect(
      component.find("FundVersionRow").at(0).props().fund.allocationActions[0]
        .version_action,
    ).toEqual("BUY");

    values[3] = { isFilled: false };
    call = 0;
    component.update(<VersionPage />);
    expect(
      component.find("FundVersionRow").at(0).props().fund.confidence_percentage,
    ).toEqual("0.62");
    expect(
      component.find("FundVersionRow").at(0).props().fund.allocationActions[0]
        .version_action,
    ).toEqual("BUY");
  });
});

describe("portfolio versions redirect", () => {
  it("opens the active version once versions load", () => {
    useDispatch.mockReturnValue(vi.fn());
    useSelector.mockReturnValue(filled([closedVersion, activeVersion]));
    useParams.mockReturnValue({ portfolioId: "p1" });
    const component = shallow(<VersionRedirect />);
    expect(component.find("Typography").at(0).props().children).toEqual(
      "Opening version…",
    );
  });
});
