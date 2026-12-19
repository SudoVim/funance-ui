import React from "react";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { afterEach, describe, it, expect } from "vitest";
import { shallow } from "test/shallow";
import { money, percent } from "./format";
import { PerformanceChart, chartFrame, compactMoney } from "./PerformanceChart";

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

function overlayBox(component) {
  const boxes = component.find("Box");
  for (let index = 0; index < boxes.length; index += 1) {
    const props = boxes.at(index).props();
    if (props["data-overlay"]) {
      return props;
    }
  }
  return undefined;
}

function chartSvg(component) {
  const boxes = component.find("Box");
  for (let index = 0; index < boxes.length; index += 1) {
    const props = boxes.at(index).props();
    if (typeof props.viewBox === "string") {
      return props;
    }
  }
  throw new Error("chart svg");
}

function axisLabels(component) {
  const labels = [];
  const texts = component.find("text");
  for (let index = 0; index < texts.length; index += 1) {
    labels.push(String(texts.at(index).props().children));
  }
  return labels;
}

function hoverDate(component, date) {
  const hits = component.find("rect");
  for (let index = 0; index < hits.length; index += 1) {
    const props = hits.at(index).props();
    if (props["data-hit"] === date) {
      props.onMouseEnter();
      return;
    }
  }
  throw new Error(date);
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

  it("keeps the desktop viewBox and axis labels", () => {
    const component = shallow(
      <PerformanceChart weeks={[newer, older]} width={960} />,
    );
    const svg = chartSvg(component);
    expect(svg.viewBox).toEqual("0 0 760 300");
    expect(svg.sx).toEqual({
      width: "100%",
      height: "auto",
      display: "block",
      touchAction: "pan-y",
    });
    expect(component.find("text").at(0).props().fontSize).toEqual(12);
    expect(component.find("text").at(0).props().x).toEqual(80);
    expect(axisLabels(component)).toContain(money(6));
    expect(axisLabels(component)).toContain("Jan 5, 26");
    expect(chartFrame(960, false).padLeft).toEqual(88);
  });

  it("draws a readable chart on a narrow screen", () => {
    const weeks = [
      ["2026-01-05", "1200"],
      ["2026-01-12", "800"],
      ["2026-01-19", "400"],
      ["2026-01-26", "-200"],
      ["2026-02-02", "1600"],
      ["2026-02-09", "900"],
      ["2026-02-16", "300"],
    ].map(([date, profit], index) => ({
      id: `n${index}`,
      portfolio: "p1",
      date,
      sale_profit: profit,
      sale_interest: "0.01",
      generation_profit: "0",
      total_profit: profit,
      net_cost_basis: "10",
    }));
    const component = shallow(<PerformanceChart weeks={weeks} width={375} />);
    const svg = chartSvg(component);
    expect(svg.viewBox).toEqual("0 0 375 280");
    expect(svg.sx).toEqual({
      width: "100%",
      height: "280px",
      display: "block",
      touchAction: "pan-y",
    });
    const frame = chartFrame(375, false);
    expect(frame.padLeft).toEqual(56);
    expect(frame.compact).toEqual(true);
    expect(component.find("text").at(0).props().fontSize).toEqual(12);
    expect(component.find("text").at(0).props().x).toEqual(48);
    expect(Number(component.find("line").at(0).props().x1)).toEqual(56);
    expect(axisLabels(component).some((label) => label.includes("k"))).toEqual(
      true,
    );
    expect(axisLabels(component)).not.toContain("Jan 5, 26");
    expect(
      axisLabels(component).filter(
        (label) => label.startsWith("Jan") || label.startsWith("Feb"),
      ).length,
    ).toBeLessThanOrEqual(4);
    expect(compactMoney(1600)).toEqual("$1.6k");

    clickButton(component, "Yield");
    const yielded = chartSvg(component);
    expect(yielded.viewBox).toEqual("0 0 375 280");
    expect(chartFrame(375, true).padRight).toEqual(60);
    const yieldLabels = [];
    const texts = component.find("text");
    for (let index = 0; index < texts.length; index += 1) {
      const props = texts.at(index).props();
      if (String(props.children).includes("%")) {
        yieldLabels.push(props);
      }
    }
    expect(yieldLabels.length).toBeGreaterThan(0);
    expect(yieldLabels[0].x).toEqual(375 - 60 + 8);

    hoverDate(component, "2026-01-05");
    const tip = overlayBox(component);
    const bars = datedBars(component);
    const center = Number(bars[0].x) + Number(bars[0].width) / 2;
    expect(Number.parseFloat(String(tip.sx.left))).toBeCloseTo(
      (center / 375) * 100,
    );
    expect(tip.sx.transform).toContain("0");
    expect(tip.sx.whiteSpace).toEqual("pre-line");
    expect(tip.sx.maxWidth).toEqual("min(16rem, calc(100% - 8px))");
    expect(overlay(component)).toContain("Jan 5, 26");
  });

  it("shows the week details from a tap and keeps them until dismissed", () => {
    const component = shallow(<PerformanceChart weeks={[newer, older]} />);
    const hits = component.find("rect");
    for (let index = 0; index < hits.length; index += 1) {
      const props = hits.at(index).props();
      if (props["data-hit"] === "2026-01-05") {
        props.onPointerDown({ pointerType: "touch" });
      }
    }
    expect(overlay(component)).toContain("Jan 5, 26");
    const svg = chartSvg(component);
    svg.onPointerLeave();
    expect(overlay(component)).toContain("Jan 5, 26");
    svg.onMouseLeave();
    expect(overlay(component)).toContain("Jan 5, 26");
  });
});

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("performance chart width", () => {
  let root: Root | undefined;
  let container: HTMLDivElement | undefined;
  const originalRect = HTMLElement.prototype.getBoundingClientRect;
  const originalObserver = globalThis.ResizeObserver;

  afterEach(() => {
    act(() => {
      root?.unmount();
    });
    container?.remove();
    HTMLElement.prototype.getBoundingClientRect = originalRect;
    globalThis.ResizeObserver = originalObserver;
  });

  it("measures the container and keeps hover math on that width", async () => {
    let notify: (() => void) | undefined;
    HTMLElement.prototype.getBoundingClientRect = function () {
      return {
        width: 390,
        height: 280,
        top: 0,
        left: 0,
        bottom: 280,
        right: 390,
        x: 0,
        y: 0,
        toJSON() {
          return {};
        },
      };
    };
    globalThis.ResizeObserver = class {
      constructor(callback: ResizeObserverCallback) {
        notify = () =>
          callback([] as unknown as ResizeObserverEntry[], this as never);
      }
      observe() {
        notify?.();
      }
      unobserve() {}
      disconnect() {}
    } as typeof ResizeObserver;

    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
      root?.render(
        <ThemeProvider theme={createTheme()}>
          <PerformanceChart weeks={[newer, older]} />
        </ThemeProvider>,
      );
    });
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("viewBox")).toEqual("0 0 390 280");
    expect(getComputedStyle(svg as Element).height).toEqual("280px");
    const hit = container.querySelector('[data-hit="2026-01-05"]');
    await act(async () => {
      hit?.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
      hit?.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
    });
    const overlayNode = container.querySelector("[data-overlay='2026-01-05']");
    expect(overlayNode).toBeTruthy();
    expect(overlayNode?.textContent).toContain("Jan 5, 26");
    expect(getComputedStyle(overlayNode as Element).left).toMatch(/%$/);
  });

  it("keeps a tapped week visible until an outside tap", async () => {
    HTMLElement.prototype.getBoundingClientRect = function () {
      return {
        width: 390,
        height: 280,
        top: 0,
        left: 0,
        bottom: 280,
        right: 390,
        x: 0,
        y: 0,
        toJSON() {
          return {};
        },
      };
    };
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
      root?.render(
        <ThemeProvider theme={createTheme()}>
          <PerformanceChart weeks={[newer, older]} />
        </ThemeProvider>,
      );
    });
    const hit = container.querySelector('[data-hit="2026-01-05"]');
    await act(async () => {
      hit?.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          pointerType: "touch",
        }),
      );
    });
    expect(container.querySelector("[data-overlay='2026-01-05']")).toBeTruthy();
    await act(async () => {
      document.body.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          pointerType: "touch",
        }),
      );
    });
    expect(container.querySelector("[data-overlay='2026-01-05']")).toBeNull();
  });
});
