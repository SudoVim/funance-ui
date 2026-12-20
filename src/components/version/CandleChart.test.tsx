import React from "react";
import { describe, expect, it } from "vitest";
import { shallow } from "test/shallow";
import { TickerCandles } from "features/week/types";
import { CandleChart } from "./CandleChart";

const incompleteBar = {
  date: "2026-12-14",
  open: "70",
  high: "74",
  low: "69",
  close: "73",
  complete: false,
};

function candles(breakLevels: TickerCandles["break_levels"]): TickerCandles {
  return {
    symbol: "GLDM",
    period: "weekly",
    limit: 26,
    bars: [incompleteBar],
    break_levels: breakLevels,
    break_probabilities: {
      upside: null,
      downside: null,
      inside: null,
      sample_count: 0,
      available: false,
    },
  };
}

function breakLines(component: ReturnType<typeof shallow>) {
  const lines = [];
  const found = component.find("line");
  for (let index = 0; index < found.length; index += 1) {
    const props = found.at(index).props();
    if (props["data-break"]) {
      lines.push(props);
    }
  }
  return lines;
}

function axisLabels(component: ReturnType<typeof shallow>) {
  const labels = [];
  const texts = component.find("text");
  for (let index = 0; index < texts.length; index += 1) {
    labels.push(String(texts.at(index).props().children));
  }
  return labels;
}

describe("candle chart", () => {
  it("omits null break levels so the axis stays around the open bar", () => {
    const component = shallow(
      <CandleChart
        candles={candles({ high: null, low: null })}
        label="Week"
        width={390}
      />,
    );
    expect(breakLines(component)).toEqual([]);
    const labels = axisLabels(component).map(Number);
    expect(labels).toHaveLength(3);
    expect(Math.min(...labels)).toBeGreaterThan(60);
    expect(Math.max(...labels)).toBeLessThan(80);
    expect(labels.some((label) => Math.abs(label) < 1)).toEqual(false);
  });

  it("draws valid string break levels on the chart", () => {
    const component = shallow(
      <CandleChart
        candles={candles({ high: "80.5", low: "70.25" })}
        label="Week"
        width={390}
      />,
    );
    const lines = breakLines(component);
    expect(lines.map((line) => line["data-break"])).toEqual(["high", "low"]);
    expect(Number(lines[0].y1)).toBeLessThan(Number(lines[1].y1));
    const labels = axisLabels(component).map(Number);
    expect(Math.min(...labels)).toBeLessThan(70.25);
    expect(Math.max(...labels)).toBeGreaterThan(80.5);
  });
});
