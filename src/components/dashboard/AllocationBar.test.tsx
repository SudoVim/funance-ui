import React from "react";
import { describe, expect, it } from "vitest";
import { shallow } from "test/shallow";
import { percent } from "components/week/format";
import { AllocationBar } from "./AllocationBar";
import { PortfolioVersion } from "features/week/types";

const versions: PortfolioVersion[] = [
  {
    id: "v1",
    portfolio: "p1",
    parent: null,
    active: true,
    started_at: "2026-01-01",
    ended_at: null,
    start_cash: "10",
    start_value: "90",
    end_cash: null,
    end_value: null,
    current_cash: "20",
    current_value: "80",
    change: null,
    change_percent: null,
    fund_versions: [
      {
        id: "g",
        fund: "g",
        fund_name: "Growth",
        portfolio_shares: 1,
        version_action: "HOLD",
        modify_shares: 0,
        position_value: "50",
        start_value: "60",
        budget: "0",
        budget_delta: "0",
        suggested_portfolio_shares: null,
        suggested_portfolio_change: null,
      },
      {
        id: "i",
        fund: "i",
        fund_name: "Income",
        portfolio_shares: 1,
        version_action: "HOLD",
        modify_shares: 0,
        position_value: "30",
        start_value: "30",
        budget: "0",
        budget_delta: "0",
        suggested_portfolio_shares: null,
        suggested_portfolio_change: null,
      },
    ],
  },
];

describe("current mix", () => {
  it("shows each fund and cash as a share of the latest total", () => {
    const component = shallow(
      <AllocationBar versions={versions} today="2026-06-01" />,
    );
    const bars = component.find("Box");
    const ids: string[] = [];
    for (let index = 0; index < bars.length; index += 1) {
      const id = bars.at(index).props()["data-mix"];
      if (typeof id === "string") {
        ids.push(id);
      }
    }
    expect(ids).toEqual(["g", "i", "cash"]);
    const labels: string[] = [];
    const captions = component.find("Typography");
    for (let index = 0; index < captions.length; index += 1) {
      const children = captions.at(index).props().children;
      if (typeof children === "string") {
        labels.push(children);
      }
    }
    const caption = labels.join(" ");
    expect(caption).toContain("Growth");
    expect(caption).toContain(percent(50 / 100));
    expect(caption).toContain(percent(20 / 100));
    expect(caption).not.toContain("Other");
  });
});
