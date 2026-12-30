import React from "react";
import { describe, expect, it } from "vitest";
import { Link as RouterLink } from "react-router";
import { shallow } from "test/shallow";
import { terms } from "components/terms";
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
    expect(component.find("TermLabel").at(0).props().children).toEqual(
      terms.allocation.label,
    );
    expect(component.find("TermLabel").at(0).props().hint).toEqual(
      terms.allocation.hint,
    );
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

  it("links a fund's mix bar and leaves cash as a slice", () => {
    const href = "/app/portfolios/p1/funds/g";
    const component = shallow(
      <AllocationBar
        versions={versions}
        today="2026-06-01"
        fundLinks={[{ id: "g", name: "Growth", href }]}
      />,
    );
    const bars = component.find("Box");
    let growth: Record<string, unknown> | undefined;
    let cash: Record<string, unknown> | undefined;
    for (let index = 0; index < bars.length; index += 1) {
      const props = bars.at(index).props();
      if (props["data-mix"] === "g") {
        growth = props;
      }
      if (props["data-mix"] === "cash") {
        cash = props;
      }
    }
    expect(growth?.component).toBe(RouterLink);
    expect(growth?.to).toEqual(href);
    expect(growth?.["aria-label"]).toEqual("Growth");
    expect(cash?.component).toBeUndefined();
    let growthLabel: Record<string, unknown> | undefined;
    let cashLabel: Record<string, unknown> | undefined;
    for (let index = 0; index < bars.length; index += 1) {
      const props = bars.at(index).props();
      if (props["data-mix-label"] === "g") {
        growthLabel = props;
      }
      if (props["data-mix-label"] === "cash") {
        cashLabel = props;
      }
    }
    expect(growthLabel?.component).toBe(RouterLink);
    expect(growthLabel?.to).toEqual(href);
    expect(growthLabel?.sx.textDecoration).toEqual("none");
    expect(cashLabel?.component).toBeUndefined();
  });

  it("shows the fund's tickers as shares of that fund", () => {
    const component = shallow(
      <AllocationBar
        versions={[
          {
            ...versions[0],
            fund_versions: [
              {
                ...versions[0].fund_versions[0],
                position_value: "50",
                allocations: [
                  {
                    ticker_symbol: "MSFT",
                    position_value: "20",
                    start_value: "10",
                  },
                  {
                    ticker_symbol: "AAPL",
                    position_value: "30",
                    start_value: "20",
                  },
                ],
              },
            ],
          },
        ]}
        today="2026-06-01"
        fundId="g"
      />,
    );
    const bars = component.find("Box");
    const ids: string[] = [];
    for (let index = 0; index < bars.length; index += 1) {
      const id = bars.at(index).props()["data-mix"];
      if (typeof id === "string") {
        ids.push(id);
      }
    }
    expect(ids).toEqual(["ticker:AAPL", "ticker:MSFT"]);
    const labels: string[] = [];
    const captions = component.find("Typography");
    for (let index = 0; index < captions.length; index += 1) {
      const children = captions.at(index).props().children;
      if (typeof children === "string") {
        labels.push(children);
      }
    }
    const caption = labels.join(" ");
    expect(caption).toContain("AAPL");
    expect(caption).toContain(percent(30 / 50));
    expect(caption).not.toContain("Cash");
    expect(caption).not.toContain("Growth");
    expect(caption).not.toContain(terms.fundShares.label.toLowerCase());

    const withShares = shallow(
      <AllocationBar
        versions={[
          {
            ...versions[0],
            fund_versions: [
              {
                ...versions[0].fund_versions[0],
                position_value: "50",
                allocations: [
                  {
                    ticker_symbol: "MSFT",
                    position_value: "20",
                    start_value: "10",
                    shares: 80,
                  },
                  {
                    ticker_symbol: "AAPL",
                    position_value: "30",
                    start_value: "20",
                    shares: 120,
                  },
                ],
              },
            ],
          },
        ]}
        today="2026-06-01"
        fundId="g"
      />,
    );
    const shareLabels = withShares.find("TermLabel");
    const shareParts: string[] = [];
    for (let index = 0; index < shareLabels.length; index += 1) {
      const props = shareLabels.at(index).props();
      if (props.hint !== terms.fundShares.hint) {
        continue;
      }
      shareParts.push(String(props.children));
    }
    expect(shareParts.sort()).toEqual(["120 fund shares", "80 fund shares"]);

    const href = "/app/portfolios/p1/funds/g/tickers/AAPL";
    const linked = shallow(
      <AllocationBar
        versions={[
          {
            ...versions[0],
            fund_versions: [
              {
                ...versions[0].fund_versions[0],
                position_value: "50",
                allocations: [
                  {
                    ticker_symbol: "AAPL",
                    position_value: "30",
                    start_value: "20",
                  },
                  {
                    ticker_symbol: "MSFT",
                    position_value: "20",
                    start_value: "10",
                  },
                ],
              },
            ],
          },
        ]}
        today="2026-06-01"
        fundId="g"
        fundLinks={[{ id: "ticker:AAPL", name: "AAPL", href }]}
      />,
    );
    const slices = linked.find("Box");
    let apple: Record<string, unknown> | undefined;
    for (let index = 0; index < slices.length; index += 1) {
      const props = slices.at(index).props();
      if (props["data-mix"] === "ticker:AAPL") {
        apple = props;
      }
    }
    expect(apple?.component).toBe(RouterLink);
    expect(apple?.to).toEqual(href);
    let appleLabel: Record<string, unknown> | undefined;
    let microsoftLabel: Record<string, unknown> | undefined;
    for (let index = 0; index < slices.length; index += 1) {
      const props = slices.at(index).props();
      if (props["data-mix-label"] === "ticker:AAPL") {
        appleLabel = props;
      }
      if (props["data-mix-label"] === "ticker:MSFT") {
        microsoftLabel = props;
      }
    }
    expect(appleLabel?.component).toBe(RouterLink);
    expect(appleLabel?.to).toEqual(href);
    expect(microsoftLabel?.component).toBeUndefined();
  });

  it("highlights the label for the slice under the pointer", () => {
    const component = shallow(
      <AllocationBar versions={versions} today="2026-06-01" />,
    );
    const bars = component.find("Box");
    let enter: (() => void) | undefined;
    for (let index = 0; index < bars.length; index += 1) {
      const props = bars.at(index).props();
      if (props["data-mix"] === "g") {
        enter = props.onMouseEnter;
      }
    }
    enter?.();
    const labels = component.find("Box");
    const selected: Record<string, boolean> = {};
    for (let index = 0; index < labels.length; index += 1) {
      const props = labels.at(index).props();
      const id = props["data-mix-label"];
      if (typeof id === "string") {
        selected[id] = props["data-selected"];
      }
    }
    expect(selected).toEqual({ g: true, i: false, cash: false });
  });

  it("uses a taller mix bar on a narrow screen", () => {
    const component = shallow(
      <AllocationBar versions={versions} today="2026-06-01" />,
    );
    const bars = component.find("Box");
    let mixBar: Record<string, unknown> | undefined;
    let growthLabel: { sx?: { minHeight?: unknown; py?: unknown } } | undefined;
    for (let index = 0; index < bars.length; index += 1) {
      const props = bars.at(index).props();
      if (props["data-mix-bar"] === "") {
        mixBar = props;
      }
      if (props["data-mix-label"] === "g") {
        growthLabel = props;
      }
    }
    expect(mixBar?.sx).toEqual({
      display: "flex",
      height: { xs: 44, sm: 18 },
      gap: 0.5,
    });
    expect(growthLabel?.sx?.minHeight).toEqual({ xs: 44, sm: 0 });
    expect(growthLabel?.sx?.py).toEqual({ xs: 1, sm: 0.25 });
  });

  it("highlights the slice under a tap", () => {
    const component = shallow(
      <AllocationBar versions={versions} today="2026-06-01" />,
    );
    const bars = component.find("Box");
    for (let index = 0; index < bars.length; index += 1) {
      const props = bars.at(index).props();
      if (props["data-mix"] === "g") {
        props.onPointerDown({ pointerType: "touch" });
      }
    }
    const labels = component.find("Box");
    const selected: Record<string, boolean> = {};
    for (let index = 0; index < labels.length; index += 1) {
      const props = labels.at(index).props();
      const id = props["data-mix-label"];
      if (typeof id === "string") {
        selected[id] = props["data-selected"];
      }
    }
    expect(selected).toEqual({ g: true, i: false, cash: false });
    const growth = component.find("Box");
    for (let index = 0; index < growth.length; index += 1) {
      const props = growth.at(index).props();
      if (props["data-mix"] === "g") {
        props.onMouseLeave();
      }
    }
    const afterLeave = component.find("Box");
    const stillSelected: Record<string, boolean> = {};
    for (let index = 0; index < afterLeave.length; index += 1) {
      const props = afterLeave.at(index).props();
      const id = props["data-mix-label"];
      if (typeof id === "string") {
        stillSelected[id] = props["data-selected"];
      }
    }
    expect(stillSelected).toEqual({ g: true, i: false, cash: false });
  });
});
