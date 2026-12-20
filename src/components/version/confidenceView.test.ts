import { describe, expect, it } from "vitest";
import {
  cadencePrompt,
  cadenceRecommended,
  candleBars,
  localCalendarDay,
  nearestIndex,
  parseConfidenceInput,
  trendPoints,
} from "./confidenceView";

describe("confidence view", () => {
  it("accepts a confidence integer from 0 to 100", () => {
    expect(parseConfidenceInput("0")).toEqual(0);
    expect(parseConfidenceInput("75")).toEqual(75);
    expect(parseConfidenceInput("100")).toEqual(100);
    expect(parseConfidenceInput("")).toBeNull();
    expect(parseConfidenceInput("101")).toBeNull();
    expect(parseConfidenceInput("10.5")).toBeNull();
    expect(parseConfidenceInput("-1")).toBeNull();
  });

  it("recommends each cadence on a local calendar day", () => {
    expect(localCalendarDay(new Date(2026, 11, 20))).toEqual("2026-12-20");
    expect(cadenceRecommended("weekly", "2026-12-20")).toEqual(true);
    expect(cadenceRecommended("monthly", "2026-12-01")).toEqual(true);
    expect(cadenceRecommended("quarterly", "2026-10-01")).toEqual(true);
    expect(cadenceRecommended("weekly", "not-a-day")).toEqual(false);
    expect(cadencePrompt("weekly")).toEqual("Recommended this week");
    expect(cadencePrompt("monthly")).toEqual("Recommended this month");
    expect(cadencePrompt("quarterly")).toEqual("Recommended this quarter");
  });

  it("plots confidence history oldest to newest", () => {
    const points = trendPoints(
      [
        {
          id: "a-old",
          version: "fv-old",
          ticker: "GLDM",
          weekly_confidence: 10,
          monthly_confidence: 25,
          quarterly_confidence: 50,
          version_active: false,
          portfolio_version: "v-old",
          started_at: "2026-12-01T06:00:00Z",
          ended_at: "2026-12-08T06:00:00Z",
        },
        {
          id: "a-now",
          version: "fv-now",
          ticker: "GLDM",
          weekly_confidence: 75,
          monthly_confidence: 50,
          quarterly_confidence: 25,
          version_active: true,
          portfolio_version: "v-now",
          started_at: "2026-12-08T06:00:00Z",
          ended_at: null,
        },
      ],
      "a-now",
    );
    expect(points.map((point) => point.date)).toEqual([
      "2026-12-01",
      "2026-12-08",
    ]);
    expect(points[1].current).toEqual(true);
    expect(points[1].weekly).toEqual(75);
  });

  it("keeps complete and open candles that have prices", () => {
    const bars = candleBars({
      symbol: "GLDM",
      period: "weekly",
      limit: 26,
      bars: [
        {
          date: "2026-12-07",
          open: "70",
          high: "74",
          low: "69",
          close: "73",
          complete: true,
        },
        {
          date: "2026-12-14",
          open: "73",
          high: "75",
          low: "71",
          close: "72",
          complete: false,
        },
        {
          date: "2026-12-21",
          open: null,
          high: null,
          low: null,
          close: null,
          complete: false,
        },
      ],
      break_levels: { high: "74", low: "69" },
      break_probabilities: {
        upside: "0.4",
        downside: "0.2",
        inside: "0.4",
        sample_count: 12,
        available: true,
      },
    });
    expect(bars).toHaveLength(2);
    expect(bars[1].complete).toEqual(false);
    expect(nearestIndex(50, 3, 0, 100)).toEqual(1);
  });
});
