import { describe, expect, it } from "vitest";
import {
  allocationHistoryLastPage,
  allocationHistoryPagesStillNeeded,
  confidenceCadenceDeltas,
  confidenceDeltaTone,
  formatConfidenceDelta,
  formatRolledUpConfidenceDelta,
  rolledUpConfidenceDeltaPoints,
  locateAllocationInLoadedPages,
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

function filledPage(results: ReturnType<typeof row>[]) {
  return {
    isFilled: true,
    success: true,
    data: { results },
  };
}

function historyEndpoint(
  count: number,
  pages: Record<string, ReturnType<typeof filledPage>>,
) {
  return {
    isFilled: true,
    isLoading: false,
    count,
    next: "",
    previous: "",
    pages,
  };
}

describe("confidence delta", () => {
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

  it("computes rolled-up confidence deltas in percentage points", () => {
    expect(rolledUpConfidenceDeltaPoints("0.62", "0.59")).toEqual(3);
    expect(rolledUpConfidenceDeltaPoints("0.10", "0.10")).toEqual(0);
    expect(rolledUpConfidenceDeltaPoints("0.10", null)).toEqual(null);
    expect(formatRolledUpConfidenceDelta(3)).toEqual("+3");
    expect(formatRolledUpConfidenceDelta(-2.5)).toEqual("−2.5");
    expect(formatRolledUpConfidenceDelta(0)).toEqual("=");
    expect(formatRolledUpConfidenceDelta(null)).toEqual("—");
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
      historyEndpoint(2, {
        "1:f1:GLDM": filledPage([row("a", 1, 1, 1)]),
        "2:f1:GLDM": filledPage([row("b", 2, 2, 2)]),
      }),
      "f1",
      "GLDM",
    );
    expect(merged.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("resolves last page number", () => {
    expect(allocationHistoryLastPage(100)).toEqual(1);
    expect(allocationHistoryLastPage(101)).toEqual(2);
    expect(allocationHistoryLastPage(250)).toEqual(3);
  });

  it("requests the page before the current page when the current row is first on its page", () => {
    const endpoint = historyEndpoint(5, {
      "1:f1:GLDM": filledPage([row("r0", 1, 1, 1), row("r1", 1, 1, 1)]),
      "3:f1:GLDM": filledPage([row("r4", 5, 5, 5)]),
    });
    expect(
      allocationHistoryPagesStillNeeded({
        count: 5,
        fund: "f1",
        ticker: "GLDM",
        currentAllocationId: "r4",
        endpoint,
        pageSize: 2,
      }),
    ).toEqual([2]);
  });

  it("does not use a gap row as the predecessor when only pages 1 and 3 are loaded", () => {
    const endpoint = historyEndpoint(5, {
      "1:f1:GLDM": filledPage([row("r0", 10, 10, 10), row("r1", 10, 10, 10)]),
      "3:f1:GLDM": filledPage([row("r4", 50, 50, 50)]),
    });
    expect(
      previousAllocationHistoryRow(endpoint, "f1", "GLDM", "r4"),
    ).toBeNull();

    const withMiddle = historyEndpoint(5, {
      "1:f1:GLDM": filledPage([row("r0", 10, 10, 10), row("r1", 10, 10, 10)]),
      "2:f1:GLDM": filledPage([row("r2", 20, 20, 20), row("r3", 30, 30, 30)]),
      "3:f1:GLDM": filledPage([row("r4", 50, 50, 50)]),
    });
    const prior = previousAllocationHistoryRow(withMiddle, "f1", "GLDM", "r4");
    expect(prior?.id).toEqual("r3");
    const deltas = confidenceCadenceDeltas(prior, row("r4", 50, 50, 50));
    expect(deltas.weekly).toEqual(20);
    expect(
      locateAllocationInLoadedPages(withMiddle, "f1", "GLDM", "r4")?.page,
    ).toEqual(3);
  });
});
