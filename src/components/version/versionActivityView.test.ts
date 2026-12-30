import { describe, expect, it } from "vitest";
import {
  VERSION_ACTIVITY_ROW_CAP,
  capActivityRows,
  formatActivityWindow,
} from "./versionActivityView";

describe("versionActivityView", () => {
  it("formats inclusive window dates", () => {
    expect(formatActivityWindow("2026-01-01", "2026-01-31")).toEqual(
      "2026-01-01 through 2026-01-31",
    );
    expect(formatActivityWindow("2026-01-01", null)).toEqual(
      "2026-01-01 through today",
    );
    expect(formatActivityWindow("2026-01-01", "2026-01-01")).toEqual(
      "2026-01-01",
    );
    expect(formatActivityWindow("2026-01-01", null, false)).toContain(
      "open-ended",
    );
  });

  it("caps visible rows until expanded", () => {
    const rows = Array.from(
      { length: VERSION_ACTIVITY_ROW_CAP + 2 },
      (_, i) => i,
    );
    const capped = capActivityRows(rows, false);
    expect(capped.visible).toHaveLength(VERSION_ACTIVITY_ROW_CAP);
    expect(capped.hiddenCount).toEqual(2);
    expect(capActivityRows(rows, true).visible).toHaveLength(rows.length);
  });
});
