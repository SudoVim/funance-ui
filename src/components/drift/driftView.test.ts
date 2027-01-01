import { describe, expect, it } from "vitest";
import { percent } from "components/week/format";
import {
  parseDriftBand,
  signedPercent,
  sortDriftRows,
  hasNullTemplate,
} from "./driftView";
import { DriftTickerRow } from "features/week/types";

const row = (partial: Partial<DriftTickerRow>): DriftTickerRow => ({
  ticker: "AAA",
  template_weight: "0.50000000",
  planning_weight: "0.40000000",
  holding_weight: "0.35000000",
  planning_vs_template: "-0.10000000",
  holdings_vs_planning: "-0.05000000",
  holdings_vs_template: "-0.15000000",
  ...partial,
});

describe("signedPercent", () => {
  it("prefixes positive deltas", () => {
    expect(signedPercent("0.05")).toBe(`+${percent("0.05")}`);
  });

  it("shows em dash for null", () => {
    expect(signedPercent(null)).toBe("—");
  });
});

describe("sortDriftRows", () => {
  it("orders by absolute primary gap", () => {
    const rows = [
      row({ ticker: "SMALL", holdings_vs_planning: "0.01000000" }),
      row({ ticker: "BIG", holdings_vs_planning: "-0.20000000" }),
    ];
    const sorted = sortDriftRows(rows, "holdings_vs_planning");
    expect(sorted.map((item) => item.ticker)).toEqual(["BIG", "SMALL"]);
  });
});

describe("hasNullTemplate", () => {
  it("detects missing template weights", () => {
    expect(hasNullTemplate([row({ template_weight: null })])).toBe(true);
    expect(hasNullTemplate([row({ template_weight: "0.1" })])).toBe(false);
  });
});

describe("parseDriftBand", () => {
  it("accepts blank band", () => {
    expect(parseDriftBand("")).toEqual({ valid: "", error: null });
  });

  it("rejects negative band", () => {
    expect(parseDriftBand("-1").error).not.toBeNull();
  });
});
