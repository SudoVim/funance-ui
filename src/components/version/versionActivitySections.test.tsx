import React from "react";
import { describe, it, expect } from "vitest";
import { shallow } from "test/shallow";
import {
  VersionActivityGenerations,
  VersionActivitySales,
  VersionActivitySections,
  VersionActivityTrades,
} from "./versionActivitySections";
import { terms } from "components/terms";

const sampleTrade = {
  ticker: "AAPL",
  date: "2026-01-02",
  action: "buy" as const,
  quantity: "2",
  price: "10",
  notional: "20",
  funds: [],
};

const sampleSale = {
  ticker: "AAPL",
  sale_date: "2026-01-02",
  quantity: "2",
  sale_price: "10",
  proceeds: "20",
  purchase_date: "2025-06-01",
  purchase_price: "8",
  realized_gain: "4",
  funds: [],
};

const sampleGeneration = {
  ticker: "AAPL",
  date: "2026-01-02",
  event: "Dividend",
  amount: "1.50",
  cost_basis: "0",
  funds: [],
};

function boxPropsMatching(
  tree: ReturnType<typeof shallow>,
  predicate: (props: Record<string, unknown>) => boolean,
): Record<string, unknown>[] {
  const matches: Record<string, unknown>[] = [];
  const boxes = tree.find("Box");
  for (let index = 0; index < boxes.length; index += 1) {
    const props = boxes.at(index).props();
    if (predicate(props)) {
      matches.push(props);
    }
  }
  return matches;
}

function expectLabeledScrollRegion(
  tree: ReturnType<typeof shallow>,
  ariaLabel: string,
) {
  const scrollRegions = boxPropsMatching(
    tree,
    (props) =>
      props["aria-label"] === ariaLabel &&
      (props.sx as { overflowX?: unknown })?.overflowX != null,
  );
  expect(scrollRegions).toHaveLength(1);
}

describe("VersionActivityTrades", () => {
  it("formats trade notionals with money()", () => {
    const tree = shallow(
      <VersionActivityTrades expanded actions={[sampleTrade]} />,
    );
    expect(tree.text()).toContain("AAPL");
    expect(tree.text()).toContain("$20.00");
  });

  it("labels the horizontal scroll region for assistive tech", () => {
    const tree = shallow(
      <VersionActivityTrades expanded actions={[sampleTrade]} />,
    );
    expectLabeledScrollRegion(tree, `${terms.versionTrades.label} table`);
  });
});

describe("VersionActivitySales", () => {
  it("labels the horizontal scroll region for assistive tech", () => {
    const tree = shallow(
      <VersionActivitySales expanded sales={[sampleSale]} />,
    );
    expectLabeledScrollRegion(tree, `${terms.versionSalesLots.label} table`);
  });
});

describe("VersionActivityGenerations", () => {
  it("labels the horizontal scroll region for assistive tech", () => {
    const tree = shallow(
      <VersionActivityGenerations expanded generations={[sampleGeneration]} />,
    );
    expectLabeledScrollRegion(tree, `${terms.versionGenerations.label} table`);
  });
});

describe("VersionActivitySections", () => {
  it("stacks activity sections through md and uses three columns from lg", () => {
    const tree = shallow(
      <VersionActivitySections
        actions={[sampleTrade]}
        sales={[]}
        generations={[]}
      />,
    );
    const layouts = boxPropsMatching(tree, (props) => {
      const flex = (
        props.sx as { flexDirection?: { sm?: string; lg?: string } }
      )?.flexDirection;
      return flex?.sm === "column" && flex?.lg === "row";
    });
    expect(layouts).toHaveLength(1);
    expect(
      (layouts[0].sx as { display?: { xs?: string; sm?: string } }).display,
    ).toEqual({ xs: "none", sm: "flex" });
  });

  it("gives each desktop column minWidth 0 so flex siblings can shrink at lg", () => {
    const tree = shallow(
      <VersionActivitySections
        actions={[sampleTrade]}
        sales={[]}
        generations={[]}
      />,
    );
    const columns = boxPropsMatching(
      tree,
      (props) => (props.sx as { minWidth?: number })?.minWidth === 0,
    );
    expect(columns.length).toBeGreaterThanOrEqual(3);
  });
});
