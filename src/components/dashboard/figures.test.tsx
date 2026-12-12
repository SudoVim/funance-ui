import React from "react";
import { describe, expect, it, vi } from "vitest";
import { shallow } from "test/shallow";
import { terms } from "components/terms";
import { BasisFigures } from "./BasisFigures";
import { PortfolioCard } from "./PortfolioCard";
import { ActivityFigures, AnnualizedReturn } from "./scope";

vi.mock("react-redux", () => ({
  useDispatch: () => () => undefined,
  useSelector: () => ({ isFilled: true, success: false }),
}));

vi.mock("react-router", () => ({
  useSearchParams: () => [new URLSearchParams(), () => undefined],
  useLocation: () => ({ pathname: "/app", search: "" }),
  Link: ({ children }: { children?: React.ReactNode }) => children,
}));

function figureTerms(component: ReturnType<typeof shallow>) {
  const figures = component.find("Figure");
  const found: Array<{ label: string; hint: string }> = [];
  for (let index = 0; index < figures.length; index += 1) {
    const props = figures.at(index).props();
    found.push({ label: props.label, hint: props.hint });
  }
  return found;
}

const activity = {
  purchased: "10",
  sale_amount: "4",
  net_cost_basis: "6",
  sale_profit: "1",
  sale_interest: "0.02",
  dividend_revenue: "0.5",
  dividend_cost_share: "0.08",
  total_profit: "1.5",
};

describe("displayed figure terms", () => {
  it("names the portfolio totals the way a brokerage statement does", () => {
    const component = shallow(
      <PortfolioCard
        portfolio={{
          id: "p1",
          name: "Main",
          shares: 1,
          active_version: null,
          holding_accounts: [],
          funds: [],
          available_cash: "5",
          position_value: "20",
          cost_basis: "15",
          total_value: "25",
          cash_percent: null,
          cash_shares: 0,
        }}
      />,
    );
    const summary = component.find("HoldingSummary").at(0).props();
    expect(summary.value).toEqual("20");
    expect(summary.basis).toEqual("15");
    expect(summary.held).toEqual("Shares you still hold");
    expect(summary.success).toEqual(false);
    expect(summary.before.props.label).toEqual(terms.cash.label);
    expect(summary.before.props.hint).toEqual(terms.cash.hint);
    expect(summary.afterValue.props.label).toEqual(terms.totalValue.label);
    expect(summary.afterValue.props.hint).toEqual(terms.totalValue.hint);
  });

  it("says when annualized return did not load", () => {
    const component = shallow(
      <AnnualizedReturn
        filled
        success={false}
        rate={null}
        held="Shares you still hold"
      />,
    );
    expect(component.find("UnavailableNote").at(0).props().children).toEqual([
      terms.annualizedReturn.label,
      " is unavailable.",
    ]);
  });

  it("names the gap from cost basis as unrealized gain and return", () => {
    const component = shallow(<BasisFigures value="50" basis="40" />);
    expect(figureTerms(component)).toEqual([
      terms.costBasis,
      terms.unrealizedGain,
      terms.unrealizedReturn,
    ]);
  });

  it("names lifetime trading results in statement language", () => {
    const component = shallow(<ActivityFigures activity={activity} />);
    expect(figureTerms(component)).toEqual([
      terms.purchases,
      terms.proceeds,
      terms.netInvested,
      terms.realizedGain,
      terms.saleYield,
      terms.dividends,
      terms.dividendReturn,
      terms.totalProfit,
    ]);
  });
});
