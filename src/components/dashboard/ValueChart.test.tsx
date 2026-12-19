import React from "react";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { shallow } from "test/shallow";
import { PortfolioVersion } from "features/week/types";
import { money, percent } from "components/week/format";
import { ValueChart, axisMoney, chartFrame } from "./ValueChart";

const versions: PortfolioVersion[] = [
  {
    id: "v0",
    portfolio: "p1",
    parent: null,
    active: false,
    started_at: "2024-06-01",
    ended_at: "2025-06-01",
    start_cash: "20",
    start_value: "100",
    end_cash: "10",
    end_value: "150",
    current_cash: "10",
    current_value: "150",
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
        position_value: "90",
        start_value: "60",
        end_value: "90",
        budget: "0",
        budget_delta: "0",
        suggested_portfolio_shares: null,
        suggested_portfolio_change: null,
      },
    ],
  },
  {
    id: "v1",
    portfolio: "p1",
    parent: "v0",
    active: true,
    started_at: "2025-06-01",
    ended_at: null,
    start_cash: "10",
    start_value: "150",
    end_cash: null,
    end_value: null,
    current_cash: "15",
    current_value: "180",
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
        position_value: "180",
        start_value: "150",
        budget: "0",
        budget_delta: "0",
        suggested_portfolio_shares: null,
        suggested_portfolio_change: null,
      },
    ],
  },
];

function chartCount(component: ReturnType<typeof shallow>) {
  const boxes = component.find("Box");
  for (let index = 0; index < boxes.length; index += 1) {
    const count = boxes.at(index).props()["data-count"];
    if (count != null) {
      return count;
    }
  }
  return null;
}

function figure(component: ReturnType<typeof shallow>, marker: string) {
  const nodes = component.find("Figure");
  for (let index = 0; index < nodes.length; index += 1) {
    const props = nodes.at(index).props();
    if (props.marker === marker) {
      return props;
    }
  }
  return null;
}

function changeFor(component: ReturnType<typeof shallow>, id: string) {
  const nodes = component.find("Typography");
  for (let index = 0; index < nodes.length; index += 1) {
    const props = nodes.at(index).props();
    if (props["data-change"] === id) {
      return String(props.children);
    }
  }
  return null;
}

function seriesNames(component: ReturnType<typeof shallow>) {
  const names: string[] = [];
  for (const type of ["path", "circle"]) {
    const marks = component.find(type);
    for (let index = 0; index < marks.length; index += 1) {
      const name = marks.at(index).props()["data-series"];
      if (typeof name === "string") {
        names.push(name);
      }
    }
  }
  return names;
}

function chartSvg(component: ReturnType<typeof shallow>) {
  const boxes = component.find("Box");
  for (let index = 0; index < boxes.length; index += 1) {
    const props = boxes.at(index).props();
    if (props["data-count"] != null) {
      return props;
    }
  }
  return null;
}

function plotRect(component: ReturnType<typeof shallow>) {
  const rects = component.find("rect");
  for (let index = 0; index < rects.length; index += 1) {
    if (rects.at(index).props()["data-plot"] === "value") {
      return rects.at(index).props();
    }
  }
  return null;
}

function axisLabels(component: ReturnType<typeof shallow>) {
  const labels: string[] = [];
  const texts = component.find("text");
  for (let index = 0; index < texts.length; index += 1) {
    const props = texts.at(index).props();
    if (props["data-label"] == null) {
      labels.push(String(props.children));
    }
  }
  return labels;
}

function dateLabels(component: ReturnType<typeof shallow>) {
  const labels: string[] = [];
  const texts = component.find("text");
  for (let index = 0; index < texts.length; index += 1) {
    const props = texts.at(index).props();
    if (props["data-label"] != null) {
      labels.push(String(props.children));
    }
  }
  return labels;
}

function seriesPath(component: ReturnType<typeof shallow>, series: string) {
  const paths = component.find("path");
  for (let index = 0; index < paths.length; index += 1) {
    const props = paths.at(index).props();
    if (props["data-series"] === series) {
      return String(props.d);
    }
  }
  return "";
}

function pathCorners(description: string) {
  return [...description.matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map((match) => ({
    x: Number(match[1]),
    y: Number(match[2]),
  }));
}

function hoverPlot(
  component: ReturnType<typeof shallow>,
  clientX: number,
  clientY: number,
  width: number,
  height: number,
) {
  const plot = plotRect(component);
  plot?.onMouseMove({
    clientX,
    clientY,
    currentTarget: {
      ownerSVGElement: {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width,
          height,
        }),
      },
    },
  });
}

function overlayText(component: ReturnType<typeof shallow>) {
  const boxes = component.find("Box");
  for (let index = 0; index < boxes.length; index += 1) {
    const props = boxes.at(index).props();
    if (props["data-overlay"]) {
      return String(props.children);
    }
  }
  return "";
}

describe("portfolio value chart", () => {
  it("defaults to the last year and can show the whole history", () => {
    const component = shallow(
      <ValueChart versions={versions} today="2026-12-07" />,
    );
    const buttons = component.find("Button");
    const labels = [];
    for (let index = 0; index < buttons.length; index += 1) {
      labels.push(buttons.at(index).props().children);
    }
    expect(labels).toEqual(["1M", "3M", "YTD", "1Y", "2Y", "5Y", "All"]);
    expect(buttons.at(3).props().variant).toEqual("contained");
    expect(chartCount(component)).toEqual(2);
    expect(figure(component, "return")?.value).toEqual(`Up ${money(35)}`);
    expect(figure(component, "return")?.detail).toEqual(
      `${percent(35 / 160)} in this range`,
    );
    expect(figure(component, "return")?.tone).toEqual("up");
    expect(figure(component, "drawdown")?.value).toEqual("At the high");
    expect(figure(component, "drawdown")?.detail).toEqual(money(195));
    expect(changeFor(component, "g")).toEqual(`+${money(30)}`);
    expect(changeFor(component, "cash")).toEqual(`+${money(5)}`);

    buttons.at(6).props().onClick();
    expect(component.find("Button").at(6).props().variant).toEqual("contained");
    expect(chartCount(component)).toEqual(3);
    expect(figure(component, "return")?.value).toEqual(`Up ${money(75)}`);
    expect(figure(component, "return")?.detail).toEqual(
      `${percent(75 / 120)} in this range`,
    );
    expect(seriesNames(component)).toEqual(["g", "cash", "other"]);
    const paths = component.find("path");
    const coordinates = (series: string) => {
      let description = "";
      for (let index = 0; index < paths.length; index += 1) {
        const props = paths.at(index).props();
        if (props["data-series"] === series) {
          description = props.d;
        }
      }
      return [...description.matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map(
        (match) => ({ x: Number(match[1]), y: Number(match[2]) }),
      );
    };
    const growth = coordinates("g");
    const cash = coordinates("cash");
    const other = coordinates("other");
    expect(cash[0].y).toBeLessThan(growth[0].y);
    expect(other[0].y).toBeLessThan(cash[0].y);
    expect(cash[cash.length - 1].y).toBeCloseTo(growth[0].y);
    expect(other[other.length - 1].y).toBeCloseTo(cash[0].y);
    expect(growth[growth.length - 1].y).toBeGreaterThan(growth[0].y);
  });

  it("links each range button to that same period", () => {
    const component = shallow(
      <ValueChart
        versions={versions}
        today="2026-12-07"
        range="all"
        rangeHref={(choice) => `/app?range=${choice}`}
      />,
    );
    const buttons = component.find("Button");
    expect(buttons.at(0).props().to).toEqual("/app?range=1m");
    expect(buttons.at(6).props().variant).toEqual("contained");
    expect(buttons.at(6).props().to).toEqual("/app?range=all");
    expect(chartCount(component)).toEqual(3);
  });

  it("describes only the band under the pointer", () => {
    const component = shallow(
      <ValueChart versions={versions} today="2026-12-07" />,
    );
    const corners = pathCorners(seriesPath(component, "g"));
    hoverPlot(
      component,
      corners[0].x,
      (corners[0].y + corners[corners.length - 1].y) / 2,
      760,
      280,
    );
    const overlay = overlayText(component);
    expect(overlay).toContain(`Growth ${money(150)} (${percent(150 / 160)})`);
    expect(overlay).toContain(`Total value ${money(160)}`);
    expect(overlay).not.toContain("Cash");
    const boxes = component.find("Box");
    for (let index = 0; index < boxes.length; index += 1) {
      const props = boxes.at(index).props();
      if (props["data-overlay"]) {
        expect(props.sx.whiteSpace).toEqual("pre-line");
        expect(props.sx.maxWidth).toEqual("min(16rem, calc(100% - 8px))");
      }
    }
  });

  it("describes the band under a tap and keeps it after the pointer leaves", () => {
    const component = shallow(
      <ValueChart versions={versions} today="2026-12-07" />,
    );
    const corners = pathCorners(seriesPath(component, "g"));
    const plot = plotRect(component);
    plot?.onPointerDown({
      pointerType: "touch",
      clientX: corners[0].x,
      clientY: (corners[0].y + corners[corners.length - 1].y) / 2,
      currentTarget: {
        ownerSVGElement: {
          getBoundingClientRect: () => ({
            left: 0,
            top: 0,
            width: 760,
            height: 280,
          }),
        },
      },
    });
    expect(overlayText(component)).toContain(
      `Growth ${money(150)} (${percent(150 / 160)})`,
    );
    chartSvg(component)?.onPointerLeave();
    expect(overlayText(component)).toContain(`Total value ${money(160)}`);
  });

  it("keeps the desktop chart at the original viewBox and money labels", () => {
    const component = shallow(
      <ValueChart versions={versions} today="2026-12-07" />,
    );
    expect(chartFrame(760)).toEqual({
      width: 760,
      height: 280,
      padTop: 16,
      padBottom: 36,
      padLeft: 108,
      padRight: 16,
      compact: false,
      fontSize: 12,
      labelGap: 88,
    });
    expect(chartSvg(component)?.viewBox).toEqual("0 0 760 280");
    expect(chartSvg(component)?.["data-compact"]).toEqual("false");
    expect(plotRect(component)?.x).toEqual(108);
    expect(axisLabels(component)).toEqual([money(0), money(195)]);
    expect(axisMoney(12500, false)).toEqual(money(12500));
  });

  it("keeps a readable height and compact labels on a narrow screen", () => {
    const component = shallow(
      <ValueChart versions={versions} today="2026-12-07" width={375} />,
    );
    const frame = chartFrame(375);
    expect(frame.width).toEqual(375);
    expect(frame.height).toEqual(280);
    expect(frame.compact).toEqual(true);
    expect(frame.padLeft).toBeLessThan(108);
    expect(chartSvg(component)?.viewBox).toEqual("0 0 375 280");
    expect(chartSvg(component)?.["data-compact"]).toEqual("true");
    expect(plotRect(component)?.x).toEqual(frame.padLeft);
    expect(Number(plotRect(component)?.width)).toBeGreaterThan(375 * 0.7);
    expect(axisLabels(component)).toEqual(["$0", "$195"]);
    expect(axisMoney(12500, true)).toEqual("$12.5k");
    expect(axisMoney(1_500_000, true)).toEqual("$1.5M");
    expect(dateLabels(component).length).toBeGreaterThan(0);
    expect(dateLabels(component).length).toBeLessThanOrEqual(3);
    const corners = pathCorners(seriesPath(component, "g"));
    hoverPlot(
      component,
      corners[0].x,
      (corners[0].y + corners[corners.length - 1].y) / 2,
      375,
      280,
    );
    const overlay = overlayText(component);
    expect(overlay).toContain(`Growth ${money(150)} (${percent(150 / 160)})`);
    expect(overlay).toContain(`Total value ${money(160)}`);
    expect(overlay).not.toContain("Cash");
  });

  it("stacks the fund's tickers instead of one fund band", () => {
    const component = shallow(
      <ValueChart
        versions={[
          {
            ...versions[1],
            fund_versions: [
              {
                ...versions[1].fund_versions[0],
                position_value: "180",
                start_value: "150",
                allocations: [
                  {
                    ticker_symbol: "MSFT",
                    start_value: "60",
                    position_value: "80",
                  },
                  {
                    ticker_symbol: "AAPL",
                    start_value: "90",
                    position_value: "100",
                  },
                ],
              },
            ],
          },
        ]}
        today="2026-12-07"
        fundId="g"
        fundName="Growth"
      />,
    );
    expect(seriesNames(component)).toEqual(["ticker:AAPL", "ticker:MSFT"]);
    expect(changeFor(component, "ticker:AAPL")).toEqual(`+${money(10)}`);
    expect(component.find("a")).toHaveLength(0);
  });

  it("links each ticker and can follow one ticker", () => {
    const href = "/app/portfolios/p1/funds/g/tickers/AAPL";
    const versionsWithTickers: PortfolioVersion[] = [
      {
        ...versions[1],
        fund_versions: [
          {
            ...versions[1].fund_versions[0],
            position_value: "180",
            start_value: "150",
            allocations: [
              {
                ticker_symbol: "MSFT",
                start_value: "60",
                position_value: "80",
              },
              {
                ticker_symbol: "AAPL",
                start_value: "90",
                position_value: "100",
              },
            ],
          },
        ],
      },
    ];
    const linked = shallow(
      <ValueChart
        versions={versionsWithTickers}
        today="2026-12-07"
        fundId="g"
        fundName="Growth"
        fundLinks={[{ id: "ticker:AAPL", name: "AAPL", href }]}
      />,
    );
    const band = linked.find("a");
    expect(band).toHaveLength(1);
    expect(band.at(0).props().href).toEqual(href);
    expect(band.at(0).props()["data-fund-link"]).toEqual("ticker:AAPL");
    const one = shallow(
      <ValueChart
        versions={versionsWithTickers}
        today="2026-12-07"
        fundId="g"
        tickerSymbol="AAPL"
      />,
    );
    expect(one.find("Typography").at(0).props().children).toEqual("AAPL");
    expect(seriesNames(one)).toEqual(["ticker:AAPL"]);
  });

  it("follows one fund instead of the stacked portfolio", () => {
    const component = shallow(
      <ValueChart
        versions={versions}
        today="2026-12-07"
        fundId="g"
        fundName="Growth"
      />,
    );
    expect(component.find("Typography").at(0).props().children).toEqual(
      "Growth",
    );
    expect(seriesNames(component)).toEqual(["g"]);
    expect(figure(component, "return")?.value).toEqual(`Up ${money(30)}`);
    expect(figure(component, "return")?.detail).toEqual(
      `${percent(30 / 150)} in this range`,
    );
  });

  it("links each fund from the rows above the chart and from its band", () => {
    const href = "/app/portfolios/p1/funds/g";
    const component = shallow(
      <ValueChart
        versions={versions}
        today="2026-12-07"
        fundLinks={[{ id: "g", name: "Growth", href }]}
      />,
    );
    const links = component.find("Link");
    expect(links).toHaveLength(1);
    expect(links.at(0).props().to).toEqual(href);
    expect(links.at(0).props().children).toEqual("Growth");
    expect(links.at(0).props().style).toEqual({
      color: "inherit",
      textDecoration: "none",
    });
    const band = component.find("a");
    expect(band).toHaveLength(1);
    expect(band.at(0).props().href).toEqual(href);
    expect(band.at(0).props()["data-fund-link"]).toEqual("g");
  });
});

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("portfolio value chart measurement", () => {
  let root: Root | undefined;
  let container: HTMLDivElement | undefined;
  const originalRect = Element.prototype.getBoundingClientRect;

  afterEach(() => {
    act(() => {
      root?.unmount();
    });
    container?.remove();
    Element.prototype.getBoundingClientRect = originalRect;
  });

  it("measures a narrow container and keeps hover aligned to that viewBox", async () => {
    Element.prototype.getBoundingClientRect = function () {
      return {
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 390,
        bottom: 280,
        width: 390,
        height: 280,
        toJSON: () => ({}),
      };
    };
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
      root?.render(
        <ThemeProvider theme={createTheme()}>
          <ValueChart versions={versions} today="2026-12-07" />
        </ThemeProvider>,
      );
    });
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("viewBox")).toEqual("0 0 390 280");
    expect(svg?.getAttribute("data-compact")).toEqual("true");
    expect(svg?.textContent).toContain("$0");
    expect(svg?.textContent).toContain("$195");
    const path = container.querySelector('path[data-series="g"]');
    const description = path?.getAttribute("d") ?? "";
    const corners = pathCorners(description);
    const plot = container.querySelector('rect[data-plot="value"]');
    await act(async () => {
      plot?.dispatchEvent(
        new MouseEvent("mousemove", {
          bubbles: true,
          clientX: corners[0].x,
          clientY: (corners[0].y + corners[corners.length - 1].y) / 2,
        }),
      );
    });
    expect(container.textContent).toContain(
      `Growth ${money(150)} (${percent(150 / 160)})`,
    );
    expect(container.textContent).toContain(`Total value ${money(160)}`);
  });

  it("keeps a tapped band visible until an outside tap", async () => {
    Element.prototype.getBoundingClientRect = function () {
      return {
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 390,
        bottom: 280,
        width: 390,
        height: 280,
        toJSON: () => ({}),
      };
    };
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
      root?.render(
        <ThemeProvider theme={createTheme()}>
          <ValueChart versions={versions} today="2026-12-07" />
        </ThemeProvider>,
      );
    });
    const path = container.querySelector('path[data-series="g"]');
    const corners = pathCorners(path?.getAttribute("d") ?? "");
    const plot = container.querySelector('rect[data-plot="value"]');
    await act(async () => {
      plot?.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          pointerType: "touch",
          clientX: corners[0].x,
          clientY: (corners[0].y + corners[corners.length - 1].y) / 2,
        }),
      );
    });
    expect(container.querySelector("[data-overlay]")).toBeTruthy();
    await act(async () => {
      plot?.dispatchEvent(
        new PointerEvent("pointerleave", {
          bubbles: true,
          pointerType: "touch",
        }),
      );
    });
    expect(container.querySelector("[data-overlay]")).toBeTruthy();
    await act(async () => {
      document.body.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          pointerType: "touch",
        }),
      );
    });
    expect(container.querySelector("[data-overlay]")).toBeNull();
  });

  it("lets the first tap inspect a linked band before it navigates", async () => {
    const href = "/app/portfolios/p1/funds/g";
    Element.prototype.getBoundingClientRect = function () {
      return {
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 760,
        bottom: 280,
        width: 760,
        height: 280,
        toJSON: () => ({}),
      };
    };
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
      root?.render(
        <MemoryRouter>
          <ThemeProvider theme={createTheme()}>
            <ValueChart
              versions={versions}
              today="2026-12-07"
              fundLinks={[{ id: "g", name: "Growth", href }]}
            />
          </ThemeProvider>
        </MemoryRouter>,
      );
    });
    const link = container.querySelector('a[data-fund-link="g"]');
    const path = link?.querySelector("path");
    const corners = pathCorners(path?.getAttribute("d") ?? "");
    const point = {
      bubbles: true,
      cancelable: true,
      pointerType: "touch",
      clientX: corners[0].x,
      clientY: (corners[0].y + corners[corners.length - 1].y) / 2,
    };
    await act(async () => {
      link?.dispatchEvent(new PointerEvent("pointerdown", point));
    });
    const firstClick = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
    });
    await act(async () => {
      link?.dispatchEvent(firstClick);
    });
    expect(firstClick.defaultPrevented).toEqual(true);
    expect(container.querySelector("[data-overlay='g']")).toBeTruthy();
    await act(async () => {
      link?.dispatchEvent(new PointerEvent("pointerdown", point));
    });
    const secondClick = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
    });
    await act(async () => {
      link?.dispatchEvent(secondClick);
    });
    expect(secondClick.defaultPrevented).toEqual(false);
  });
});
