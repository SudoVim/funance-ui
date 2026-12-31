import React, { Children, isValidElement, useEffect } from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";
import { shallow } from "test/shallow";
import { TickerPage } from "./TickerPage";

vi.mock("react", async (importOriginal) => {
  const original = await importOriginal<typeof import("react")>();
  return { ...original, useEffect: vi.fn() };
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
    useLocation: () => ({
      pathname: "/app/portfolios/p1/funds/f1/tickers/GLDM",
    }),
    useSearchParams: () => [new URLSearchParams(), vi.fn()],
  };
});

function filled(results: unknown[]) {
  return { isFilled: true, success: true, data: { results } };
}

function retrieved(data: unknown) {
  return { isFilled: true, success: true, data };
}

function brokerageHeldFromPage(component: ReturnType<typeof shallow>) {
  const summary = component.find("HoldingPage").props().summary;
  const rows = Children.toArray(
    isValidElement(summary) ? summary.props.children : summary,
  );
  const holdingSummary = rows.find(
    (row) =>
      isValidElement(row) &&
      typeof row.type === "function" &&
      row.type.name === "HoldingSummary",
  );
  if (!isValidElement(holdingSummary)) {
    return null;
  }
  const held = holdingSummary.props.brokerageHeld;
  return isValidElement(held) ? held : null;
}

const portfolio = {
  id: "p1",
  name: "Main",
  holding_accounts: ["ha1"],
};

function activeVersion(
  allocations: Array<{
    ticker_symbol: string;
    position_value: string;
    position_shares?: number;
  }>,
) {
  return {
    id: "v-now",
    portfolio: "p1",
    active: true,
    started_at: "2026-12-08T06:00:00Z",
    ended_at: null,
    current_value: "80",
    fund_versions: [
      {
        id: "fv-1",
        fund: "f1",
        fund_name: "Gold",
        position_value: "80",
        allocations,
      },
    ],
  };
}

const version = activeVersion([
  { ticker_symbol: "GLDM", position_value: "80" },
]);

describe("ticker dashboard page", () => {
  const dispatch = vi.fn();

  beforeEach(() => {
    dispatch.mockReset();
    vi.mocked(useEffect).mockReset();
    vi.mocked(useDispatch).mockReturnValue(dispatch);
    vi.mocked(useSelector).mockReset();
    vi.mocked(useParams).mockReturnValue({
      portfolioId: "p1",
      fundId: "f1",
      symbol: "GLDM",
    });
  });

  it("uses nested position_shares for Held without requesting open positions", () => {
    const versionWithHeld = activeVersion([
      {
        ticker_symbol: "GLDM",
        position_value: "80",
        position_shares: 484,
      },
    ]);
    const values = [
      filled([portfolio]),
      filled([versionWithHeld]),
      retrieved({ available_interest: "0.08" }),
      retrieved({
        purchased: "10",
        sale_amount: "4",
        net_cost_basis: "6",
        sale_profit: "1",
        sale_interest: "0.02",
        dividend_revenue: "0.5",
        dividend_cost_share: "0.08",
        total_profit: "1.5",
      }),
      filled([]),
      { isFilled: false, success: false, data: null },
    ];
    let call = 0;
    vi.mocked(useSelector).mockImplementation(() => {
      const value = values[call % values.length];
      call += 1;
      return value;
    });
    const component = shallow(<TickerPage />);
    const heldRequests = dispatch.mock.calls.filter(
      ([action]) => action?.type === "week.tickerBrokerageHeld/request",
    );
    expect(heldRequests).toEqual([]);
    const held = brokerageHeldFromPage(component);
    expect(held?.props).toMatchObject({
      filled: true,
      success: true,
      quantity: "484",
    });
  });

  it("falls back to tickerBrokerageHeld when nested position_shares is absent", () => {
    const values = [
      filled([portfolio]),
      filled([version]),
      retrieved({ available_interest: "0.08" }),
      retrieved({
        purchased: "10",
        sale_amount: "4",
        net_cost_basis: "6",
        sale_profit: "1",
        sale_interest: "0.02",
        dividend_revenue: "0.5",
        dividend_cost_share: "0.08",
        total_profit: "1.5",
      }),
      filled([]),
      retrieved({ quantity: "120" }),
    ];
    let call = 0;
    vi.mocked(useSelector).mockImplementation(() => {
      const value = values[call % values.length];
      call += 1;
      return value;
    });
    shallow(<TickerPage />);
    useEffect.mock.calls[1][0]();
    const heldRequests = dispatch.mock.calls.filter(
      ([action]) => action?.type === "week.tickerBrokerageHeld/request",
    );
    expect(heldRequests).toHaveLength(1);
    expect(heldRequests[0][0]).toMatchObject({
      type: "week.tickerBrokerageHeld/request",
      payload: {
        portfolioId: "p1",
        fundId: "f1",
        symbol: "GLDM",
        holdingAccountIds: ["ha1"],
      },
    });
  });

  it("shows collapsible brokerage activity for the active version, fund, and ticker", () => {
    const values = [
      filled([portfolio]),
      filled([version]),
      retrieved({ available_interest: "0.08" }),
      retrieved({
        purchased: "10",
        sale_amount: "4",
        net_cost_basis: "6",
        sale_profit: "1",
        sale_interest: "0.02",
        dividend_revenue: "0.5",
        dividend_cost_share: "0.08",
        total_profit: "1.5",
      }),
      filled([]),
      retrieved({ quantity: "484" }),
    ];
    let call = 0;
    vi.mocked(useSelector).mockImplementation(() => {
      const value = values[call % values.length];
      call += 1;
      return value;
    });
    const component = shallow(<TickerPage />);
    const activity = component.find("HoldingPage").props()
      .brokerageActivity as React.ReactElement;
    expect(activity.props).toEqual(
      expect.objectContaining({
        portfolioId: "p1",
        fund: "f1",
        ticker: "GLDM",
      }),
    );
  });
});
