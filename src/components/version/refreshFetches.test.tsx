import React, { useEffect } from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";
import { shallow } from "test/shallow";
import { ConfidencePage } from "./ConfidencePage";
import { FundVersionPage } from "./FundVersionPage";
import { VersionPage } from "./VersionPage";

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

function candleEffectDeps() {
  return useEffect.mock.calls
    .map(([, deps]) => deps)
    .filter(
      (deps) => typeof deps?.[0] === "string" && deps[0].includes("GLDM"),
    );
}

function versionsListEffectDeps() {
  return useEffect.mock.calls
    .map(([, deps]) => deps)
    .filter(
      (deps) =>
        Array.isArray(deps) &&
        deps.length === 3 &&
        deps[1] === "p1" &&
        typeof deps[2] === "boolean",
    );
}

function expectStableDeps(actual, expected) {
  expect(actual.length).toBeGreaterThan(0);
  actual.forEach((deps) => {
    expect(deps).toEqual(expected);
  });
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

const emptyEndpoint = () => ({ isFilled: false });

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

describe("fund version refresh fetches", () => {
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

  it("does not refetch candles when the same tickers reload", () => {
    const values = [
      filled([portfolio]),
      retrieved(activeVersion),
      retrieved(fundVersion),
      { isFilled: false },
      { isFilled: false },
      { isFilled: false },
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
    const component = shallow(<FundVersionPage />);
    expectStableDeps(candleEffectDeps(), ["GLDM", dispatch, true]);

    const reloadedFund = {
      ...fundVersion,
      allocations: [{ ...allocation, version_action: "BUY", modify_shares: 4 }],
    };
    const reloadedVersion = { ...activeVersion };
    values[1] = retrieved(reloadedVersion);
    values[2] = retrieved(reloadedFund);
    call = 0;
    useEffect.mockClear();
    component.update(<FundVersionPage />);
    expectStableDeps(candleEffectDeps(), ["GLDM", dispatch, true]);
    expect(
      component.find("ScopeTitle").at(0).props().children.props.children,
    ).toEqual("Gold");
  });

  it("keeps the fund version on screen while a refresh is in flight", () => {
    const values = [
      filled([portfolio]),
      retrieved(activeVersion),
      retrieved(fundVersion),
      { isFilled: false },
      { isFilled: false },
      { isFilled: false },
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
    const component = shallow(<FundVersionPage />);
    expect(
      component.find("ScopeTitle").at(0).props().children.props.children,
    ).toEqual("Gold");

    values[1] = { isFilled: false };
    values[2] = { isFilled: false };
    call = 0;
    component.update(<FundVersionPage />);
    expect(component.find("Skeleton").length).toEqual(0);
    expect(
      component.find("ScopeTitle").at(0).props().children.props.children,
    ).toEqual("Gold");
    expect(component.find("AllocationRow").length).toEqual(1);
  });
});

describe("portfolio version refresh fetches", () => {
  const dispatch = vi.fn();

  beforeEach(() => {
    dispatch.mockReset();
    useEffect.mockReset();
    useDispatch.mockReset();
    useDispatch.mockReturnValue(dispatch);
    useSelector.mockReset();
    useParams.mockReset();
    useParams.mockReturnValue({ portfolioId: "p1", versionId: "v-now" });
  });

  it("does not refetch the versions list when the version reloads", () => {
    const values = [
      filled([portfolio]),
      retrieved(activeVersion),
      filled([activeVersion]),
      filled([]),
      emptyEndpoint(),
    ];
    let call = 0;
    useSelector.mockImplementation(() => {
      const value = values[call % values.length];
      call += 1;
      return value;
    });
    const component = shallow(<VersionPage />);
    expectStableDeps(versionsListEffectDeps(), [dispatch, "p1", true]);

    values[1] = retrieved({ ...activeVersion });
    call = 0;
    useEffect.mockClear();
    component.update(<VersionPage />);
    expectStableDeps(versionsListEffectDeps(), [dispatch, "p1", true]);
  });

  it("keeps the version on screen while a refresh is in flight", () => {
    const values = [
      filled([portfolio]),
      retrieved(activeVersion),
      filled([activeVersion]),
      filled([]),
      emptyEndpoint(),
    ];
    let call = 0;
    useSelector.mockImplementation(() => {
      const value = values[call % values.length];
      call += 1;
      return value;
    });
    const component = shallow(<VersionPage />);
    expect(component.find("ScopeTitle").at(0).props().children).toEqual(
      "Active 2026-12-08",
    );

    values[1] = { isFilled: false };
    call = 0;
    component.update(<VersionPage />);
    expect(component.find("Skeleton").length).toEqual(0);
    expect(component.find("ScopeTitle").at(0).props().children).toEqual(
      "Active 2026-12-08",
    );
    expect(component.find("FundVersionRow").length).toEqual(1);
  });
});

describe("confidence refresh", () => {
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

  it("keeps confidence on screen while a refresh is in flight", () => {
    const values = [
      filled([portfolio]),
      retrieved(activeVersion),
      retrieved(fundVersion),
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
    expect(
      component.find("ScopeTitle").at(0).props().children.props.children[0]
        .props.children,
    ).toEqual("GLDM");

    values[1] = { isFilled: false };
    values[2] = { isFilled: false };
    call = 0;
    component.update(<ConfidencePage />);
    expect(component.find("Skeleton").length).toEqual(0);
    expect(
      component.find("ScopeTitle").at(0).props().children.props.children[0]
        .props.children,
    ).toEqual("GLDM");
  });
});
