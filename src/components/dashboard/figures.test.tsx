import React from "react";
import { describe, expect, it, vi } from "vitest";
import { shallow } from "test/shallow";
import { terms } from "components/terms";
import { BasisFigures } from "./BasisFigures";
import { ActivityFigures } from "./FundPage";
import { PortfolioCard } from "./PortfolioCard";

vi.mock("react-redux", () => ({
  useDispatch: () => () => undefined,
  useSelector: () => ({ isFilled: true, success: false }),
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
    expect(figureTerms(component)).toEqual([
      terms.cash,
      terms.marketValue,
      terms.totalValue,
    ]);
    const captions = component.find("Typography");
    const text = [];
    for (let index = 0; index < captions.length; index += 1) {
      const children = captions.at(index).props().children;
      text.push(Array.isArray(children) ? children.join("") : String(children));
    }
    expect(text.join(" ")).toContain("Annualized return is unavailable.");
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
