import React from "react";
import { describe, it, expect } from "vitest";
import { shallow } from "test/shallow";
import { money, percent } from "./format";
import { PerformanceChart } from "./PerformanceChart";

const older = {
  id: "w1",
  portfolio: "p1",
  date: "2026-01-05",
  sale_profit: "4",
  sale_interest: "0.01",
  generation_profit: "2",
  total_profit: "6",
  net_cost_basis: "10",
};

const newer = {
  id: "w2",
  portfolio: "p1",
  date: "2026-02-02",
  sale_profit: "-3",
  sale_interest: "0.005",
  generation_profit: "-7",
  total_profit: "-10",
  net_cost_basis: "8",
};

function datedBars(component) {
  const bars = [];
  const rects = component.find("rect");
  for (let index = 0; index < rects.length; index += 1) {
    const props = rects.at(index).props();
    if (props["data-date"]) {
      bars.push(props);
    }
  }
  return bars;
}

function seriesNames(component) {
  const names = [];
  for (const kind of ["path", "circle"]) {
    const marks = component.find(kind);
    for (let index = 0; index < marks.length; index += 1) {
      names.push(marks.at(index).props()["data-series"]);
    }
  }
  return names;
}

function clickButton(component, label) {
  const buttons = component.find("Button");
  for (let index = 0; index < buttons.length; index += 1) {
    if (buttons.at(index).props().children === label) {
      buttons.at(index).props().onClick();
      return;
    }
  }
  throw new Error(label);
}

function overlay(component) {
  const boxes = component.find("Box");
  for (let index = 0; index < boxes.length; index += 1) {
    const props = boxes.at(index).props();
    if (props["data-overlay"]) {
      return props.children;
    }
  }
  return undefined;
}

describe("performance chart", () => {
  it("draws weekly profit from oldest to newest", () => {
    const component = shallow(<PerformanceChart weeks={[newer, older]} />);
    const bars = datedBars(component);
    expect(bars[0]["data-date"]).toEqual("2026-01-05");
    expect(bars[1]["data-date"]).toEqual("2026-02-02");
    expect(component.find("title").length).toEqual(0);
    expect(overlay(component)).toBeUndefined();

    const zero = Number(component.find("line").at(0).props().y1);
    const gain = bars[0];
    const loss = bars[1];
    expect(Number(gain.y) + Number(gain.height)).toBeCloseTo(zero);
    expect(Number(gain.y)).toBeLessThan(zero);
    expect(Number(loss.y)).toBeCloseTo(zero);
    expect(Number(loss.height)).toBeGreaterThan(1);

    const hits = component.find("rect");
    for (let index = 0; index < hits.length; index += 1) {
      const props = hits.at(index).props();
      if (props["data-hit"] === "2026-01-05") {
        props.onMouseEnter();
      }
    }
    expect(overlay(component)).toContain("Jan 5, 26");
    const highlighted = datedBars(component);
    expect(highlighted[0]["data-selected"]).toEqual("true");
    expect(highlighted[0].opacity).toEqual(1);
    expect(highlighted[0].strokeWidth).toEqual(2);
    expect(highlighted[1]["data-selected"]).toEqual("false");
    expect(highlighted[1].opacity).toEqual(0.35);
    expect(overlay(component)).toContain("Realized gain");
    expect(overlay(component)).toContain(
      `Bond equivalent yield ${percent("0.01")}`,
    );
    expect(overlay(component)).not.toContain("Bond equivalent yield $");
  });

  it("layers interest and a four-week average", () => {
    const weeks = [
      ["2026-01-05", "4", "0.01"],
      ["2026-01-12", "8", "0.02"],
      ["2026-01-19", "4", "0.03"],
      ["2026-01-26", "8", "0.04"],
      ["2026-02-02", "16", "0.02"],
    ].map(([date, profit, interest], index) => ({
      id: `w${index}`,
      portfolio: "p1",
      date,
      sale_profit: profit,
      sale_interest: interest,
      generation_profit: "0",
      total_profit: profit,
      net_cost_basis: "10",
    }));
    const component = shallow(<PerformanceChart weeks={weeks} />);
    expect(seriesNames(component)).toEqual(["profit-average"]);

    clickButton(component, "Yield");
    expect(seriesNames(component)).toContain("interest");
    expect(seriesNames(component)).toContain("interest-average");

    const hits = component.find("rect");
    for (let index = 0; index < hits.length; index += 1) {
      const props = hits.at(index).props();
      if (props["data-hit"] === "2026-02-02") {
        props.onMouseEnter();
      }
    }
    expect(overlay(component)).toContain(`4-week average ${money(9)}`);
    expect(overlay(component)).toContain(`4-week yield ${percent(0.0275)}`);
    expect(overlay(component)).toContain(percent("0.02"));

    clickButton(component, "4-week average");
    expect(seriesNames(component)).toEqual(["interest"]);
    expect(overlay(component)).not.toContain("4-week");
  });

  it("explains when there is nothing to plot", () => {
    const empty = shallow(<PerformanceChart weeks={[]} />);
    expect(empty.find("Typography").at(0).props().children).toEqual(
      "No weekly performance yet.",
    );
    const loading = shallow(<PerformanceChart weeks={[]} loading />);
    expect(loading.find("Typography").at(0).props().children).toEqual(
      "Loading performance…",
    );
    const missing = shallow(
      <PerformanceChart
        weeks={[{ ...older, total_profit: null, sale_profit: null }]}
      />,
    );
    expect(missing.find("Typography").at(0).props().children).toEqual(
      "No realized profit recorded yet.",
    );
  });
});
