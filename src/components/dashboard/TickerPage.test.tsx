import React from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";
import { shallow } from "test/shallow";
import { TickerPage } from "./TickerPage";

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

const portfolio = {
  id: "p1",
  name: "Main",
  holding_accounts: ["ha1"],
};

const version = {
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
      allocations: [{ ticker_symbol: "GLDM", position_value: "80" }],
    },
  ],
};

describe("ticker dashboard page", () => {
  const dispatch = vi.fn();

  beforeEach(() => {
    dispatch.mockReset();
    vi.mocked(useDispatch).mockReturnValue(dispatch);
    vi.mocked(useSelector).mockReset();
    vi.mocked(useParams).mockReturnValue({
      portfolioId: "p1",
      fundId: "f1",
      symbol: "GLDM",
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
    expect(activity.props).toEqual({
      versionId: "v-now",
      fund: "f1",
      ticker: "GLDM",
    });
  });
});
