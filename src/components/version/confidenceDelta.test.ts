import { describe, expect, it } from "vitest";
import {
  allocationHistoryTailPage,
  confidenceCadenceDeltas,
  confidenceDeltaTone,
  formatConfidenceDelta,
  mergeAllocationHistoryPages,
  previousAllocationHistoryRow,
} from "./confidenceDelta";

const row = (
  id: string,
  weekly: number,
  monthly: number,
  quarterly: number,
) => ({
  id,
  version: `fv-${id}`,
  ticker: "GLDM",
  weekly_confidence: weekly,
  monthly_confidence: monthly,
  quarterly_confidence: quarterly,
  version_active: false,
  portfolio_version: `pv-${id}`,
  started_at: "2026-12-01T06:00:00Z",
  ended_at: "2026-12-08T06:00:00Z",
});

describe("confidence delta", () => {
  it("finds the row before the current allocation", () => {
    const history = [row("a", 10, 20, 30), row("b", 13, 18, 30)];
    expect(previousAllocationHistoryRow(history, "b")?.id).toEqual("a");
    expect(previousAllocationHistoryRow(history, "a")).toBeNull();
    expect(previousAllocationHistoryRow(history, "missing")).toBeNull();
  });

  it("computes integer deltas per cadence", () => {
    const deltas = confidenceCadenceDeltas(row("a", 10, 50, 100), {
      weekly_confidence: 13,
      monthly_confidence: 50,
      quarterly_confidence: 75,
    });
    expect(deltas).toEqual({
      weekly: 3,
      monthly: 0,
      quarterly: -25,
    });
    expect(
      confidenceCadenceDeltas(null, {
        weekly_confidence: 1,
        monthly_confidence: 1,
        quarterly_confidence: 1,
      }),
    ).toEqual({
      weekly: null,
      monthly: null,
      quarterly: null,
    });
  });

  it("formats deltas with sign, equals, and missing prior", () => {
    expect(formatConfidenceDelta(3)).toEqual("+3");
    expect(formatConfidenceDelta(-2)).toEqual("−2");
    expect(formatConfidenceDelta(0)).toEqual("=");
    expect(formatConfidenceDelta(null)).toEqual("—");
    expect(confidenceDeltaTone(3)).toEqual("up");
    expect(confidenceDeltaTone(-1)).toEqual("down");
    expect(confidenceDeltaTone(0)).toEqual("flat");
    expect(confidenceDeltaTone(null)).toEqual("flat");
  });

  it("merges paged history for one fund and ticker", () => {
    const merged = mergeAllocationHistoryPages(
      {
        isFilled: true,
        isLoading: false,
        count: 2,
        next: "",
        previous: "",
        pages: {
          "1:f1:GLDM": {
            isFilled: true,
            success: true,
            data: { results: [row("a", 1, 1, 1)] },
          },
          "2:f1:GLDM": {
            isFilled: true,
            success: true,
            data: { results: [row("b", 2, 2, 2)] },
          },
        },
      },
      "f1",
      "GLDM",
    );
    expect(merged.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("requests the last page when count exceeds the page size", () => {
    expect(allocationHistoryTailPage(100)).toBeNull();
    expect(allocationHistoryTailPage(101)).toEqual(2);
    expect(allocationHistoryTailPage(250)).toEqual(3);
  });
});
