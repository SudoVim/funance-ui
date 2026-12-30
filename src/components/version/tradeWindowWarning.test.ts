import { describe, expect, it } from "vitest";
import {
  DEFAULT_TRADE_WINDOW_DAYS,
  allocationShowsTradeWindowBadge,
  isCalendarDayInTradeWindow,
  shiftCalendarDay,
  tradeWindowAsOfParam,
  tradeWindowBadgeModel,
  tradeWindowStart,
} from "./tradeWindowWarning";

describe("tradeWindowWarning", () => {
  it("uses local calendar day for as_of", () => {
    expect(tradeWindowAsOfParam(new Date(2026, 11, 20))).toEqual("2026-12-20");
  });

  it("computes inclusive backward window bounds", () => {
    expect(tradeWindowStart("2026-12-20", 30)).toEqual("2026-11-20");
    expect(shiftCalendarDay("2026-03-01", -1)).toEqual("2026-02-28");
  });

  it("tests membership with sliced ISO timestamps", () => {
    expect(
      isCalendarDayInTradeWindow(
        "2026-12-01T18:00:00Z",
        "2026-12-20",
        DEFAULT_TRADE_WINDOW_DAYS,
      ),
    ).toEqual(true);
    expect(
      isCalendarDayInTradeWindow(
        "2026-11-19T12:00:00Z",
        "2026-12-20",
        DEFAULT_TRADE_WINDOW_DAYS,
      ),
    ).toEqual(false);
    expect(isCalendarDayInTradeWindow("2026-12-21", "2026-12-20", 30)).toEqual(
      false,
    );
  });

  it("shows a badge only when buy or sell dates are present", () => {
    const context = {
      trade_window_as_of: "2026-12-20",
      trade_window_days: 30,
    };
    expect(
      allocationShowsTradeWindowBadge(
        { last_buy_on: null, last_sell_on: null },
        context,
      ),
    ).toEqual(false);
    expect(
      allocationShowsTradeWindowBadge(
        { last_buy_on: "2026-12-01", last_sell_on: null },
        context,
      ),
    ).toEqual(true);
    expect(
      tradeWindowBadgeModel(
        { last_buy_on: "2026-11-01", last_sell_on: null },
        context,
      ),
    ).toEqual(null);
  });

  it("builds tooltip text with window metadata", () => {
    const model = tradeWindowBadgeModel(
      {
        last_buy_on: "2026-12-05",
        last_sell_on: "2026-12-10",
      },
      {
        trade_window_as_of: "2026-12-20",
        trade_window_days: 30,
      },
    );
    expect(model?.label).toEqual("Recent trade");
    expect(model?.hint).toContain("last buy on 2026-12-05");
    expect(model?.hint).toContain("last sell on 2026-12-10");
    expect(model?.hint).toContain("through 2026-12-20");
    expect(model?.hint).toContain("does not block saves");
  });
});
