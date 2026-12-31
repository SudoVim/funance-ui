import React from "react";
import { describe, expect, it } from "vitest";
import { shallow } from "test/shallow";
import { terms } from "components/terms";
import { Figure } from "./Figure";
import {
  AnnualizedReturn,
  BrokerageHeldFigure,
  HoldingPage,
  HoldingSummary,
  MarketValueFigure,
  ScopeCharts,
} from "./scope";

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

function childNames(component: ReturnType<typeof shallow>) {
  const names: string[] = [];
  const children = component.children();
  for (let index = 0; index < children.length; index += 1) {
    names.push(children.at(index).name());
  }
  return names;
}

describe("shared holding layout", () => {
  it("splits holding and lifetime bands when activity is set", () => {
    const component = shallow(
      <HoldingSummary
        before={<Figure {...terms.cash} value="$1" />}
        value="20"
        afterValue={<Figure {...terms.totalValue} value="$25" />}
        basis="15"
        filled
        success
        rate="0.04"
        held="Shares you still hold"
        lifetimeBand
        activity={activity}
        after={<Figure {...terms.realizedProfit} value="Up $1" />}
      />,
    );
    const rows = component.find("FigureRow");
    expect(childNames(rows.at(0))).toEqual([
      "Figure",
      "MarketValueFigure",
      "Figure",
      "BasisFigures",
      "AnnualizedReturn",
    ]);
    expect(childNames(rows.at(1))).toEqual(["ActivityFigures", "Figure"]);
    const interest = component.find("AnnualizedReturn").at(0).props();
    expect(interest.held).toEqual("Shares you still hold");
    expect(interest.rate).toEqual("0.04");
  });

  it("shows lifetime band error when activity failed", () => {
    const component = shallow(
      <HoldingSummary
        value="20"
        basis="15"
        filled
        success
        rate="0.04"
        held="Shares in this fund"
        lifetimeBand
        activity={null}
        activityError="Fund activity is unavailable."
      />,
    );
    expect(component.find("UnavailableNote").at(0).props().children).toEqual(
      "Fund activity is unavailable.",
    );
  });

  it("labels the holding band before lifetime activity loads", () => {
    const component = shallow(
      <HoldingSummary
        value="20"
        basis="15"
        filled
        success
        rate="0.04"
        held="Shares in this fund"
        lifetimeBand
        activity={null}
      />,
    );
    expect(component.find("TermLabel").length).toEqual(1);
    expect(component.find("FigureRow").length).toEqual(1);
  });

  it("can show brokerage held before annualized return", () => {
    const component = shallow(
      <HoldingSummary
        value="20"
        basis="15"
        filled
        success
        rate="0.04"
        held="Shares of this ticker"
        brokerageHeld={<BrokerageHeldFigure filled success quantity="484" />}
      />,
    );
    expect(childNames(component.find("FigureRow"))).toEqual([
      "MarketValueFigure",
      "BasisFigures",
      "BrokerageHeldFigure",
      "AnnualizedReturn",
    ]);
  });

  it("formats the held-shares label for brokerage quantity", () => {
    const component = shallow(
      <BrokerageHeldFigure filled success quantity="484" />,
    );
    const figure = component.find("Figure").at(0).props();
    expect(figure.label).toEqual(terms.heldShares.label);
    expect(figure.value).toEqual("484");
    expect(figure.detail).toEqual("Brokerage shares");
  });

  it("names annualized return and market value with the shared figures", () => {
    const interest = shallow(
      <AnnualizedReturn
        filled
        success
        rate="0.04"
        held="Shares in this fund"
      />,
    );
    expect(interest.find("Figure").at(0).props().label).toEqual(
      terms.annualizedReturn.label,
    );
    expect(interest.find("Figure").at(0).props().detail).toEqual(
      "Shares in this fund",
    );
    const market = shallow(<MarketValueFigure value="20" />);
    expect(market.find("Figure").at(0).props().marker).toEqual("positions");
    expect(
      shallow(<MarketValueFigure value={null} />).find("Figure").length,
    ).toEqual(0);
  });

  it("draws the allocation bar with the value chart", () => {
    const component = shallow(
      <ScopeCharts
        versions={[]}
        fundId="g"
        fundName="Growth"
        links={[{ id: "g", name: "Growth", href: "/g" }]}
      />,
    );
    expect(component.find("AllocationBar").at(0).props().fundId).toEqual("g");
    expect(component.find("ValueChart").at(0).props().fundName).toEqual(
      "Growth",
    );
  });

  it("leaves the allocation bar off a single ticker", () => {
    const component = shallow(
      <ScopeCharts
        versions={[]}
        fundId="g"
        fundName="AAPL"
        tickerSymbol="AAPL"
        allocation={false}
      />,
    );
    expect(component.find("AllocationBar").length).toEqual(0);
    expect(component.find("ValueChart").at(0).props().tickerSymbol).toEqual(
      "AAPL",
    );
  });

  it("shows a status in place of the holding", () => {
    const component = shallow(
      <HoldingPage
        crumbs={[{ to: "/app", label: "Portfolios" }]}
        portfolioName="Main"
        status="Loading fund…"
        title="Growth"
        summary={<Figure {...terms.marketValue} value="$1" />}
        charts={<span>chart</span>}
      />,
    );
    expect(component.find("ScopeTitle").length).toEqual(0);
    expect(component.find("Typography").at(0).props().children).toEqual(
      "Loading fund…",
    );
  });

  it("places brokerage activity between the summary and the charts", () => {
    const component = shallow(
      <HoldingPage
        crumbs={[{ to: "/app", label: "Portfolios" }]}
        portfolioName="Main"
        status={null}
        title="Growth"
        summary={<Figure {...terms.marketValue} value="$1" />}
        brokerageActivity={<span>activity</span>}
        charts={<span>chart</span>}
      />,
    );
    expect(component.find("span").at(0).props().children).toEqual("activity");
    expect(component.find("span").at(1).props().children).toEqual("chart");
  });
});
