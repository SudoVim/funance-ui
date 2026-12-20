import React from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useTheme } from "@mui/material/styles";
import { shallow } from "test/shallow";
import { VersionSummary } from "./VersionSummary";

vi.mock("@mui/material/styles", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@mui/material/styles")>();
  return {
    ...original,
    useTheme: vi.fn(),
  };
});

describe("version summary card", () => {
  beforeEach(() => {
    useTheme.mockReset();
    useTheme.mockReturnValue({
      palette: {
        primary: { main: "#169231", dark: "#0f6b24" },
        secondary: { main: "#d42769", dark: "#9b1c4c" },
        grey: { 100: "#f5f5f5" },
        divider: "#e0e0e0",
      },
    });
  });

  it("uses the down tone and lists deterministic sections", () => {
    const component = shallow(
      <VersionSummary
        tone="down"
        text="Portfolio version for Main started 2026-12-01 ended 2026-12-08 start value 70.00, end value 60.00, start cash 10.00, end cash 8.00, change -12.00. Funds: Income: 70.00 -> 60.00 (1000 shares, HOLD, delta 0)."
      />,
    );
    const card = component.find("Box").at(0).props();
    expect(card["data-version-summary"]).toEqual("");
    expect(card["data-tone"]).toEqual("down");
    expect(card.sx.bgcolor).not.toEqual("#f5f5f5");
    const titles = component.find("Typography");
    const found: string[] = [];
    for (let index = 0; index < titles.length; index += 1) {
      const children = titles.at(index).props().children;
      if (typeof children === "string") {
        found.push(children);
      }
    }
    expect(found).toContain("Portfolio version for Main");
    expect(found).toContain("started 2026-12-01 · ended 2026-12-08");
    expect(found).toContain("Funds");
    expect(found).toContain(
      "Income: 70.00 -> 60.00 (1000 shares, HOLD, delta 0)",
    );
  });

  it("keeps a flat grey card when total value did not move", () => {
    const component = shallow(
      <VersionSummary tone="flat" text="Income finished the week unchanged." />,
    );
    const card = component.find("Box").at(0).props();
    expect(card["data-tone"]).toEqual("flat");
    expect(card.sx.bgcolor).toEqual("#f5f5f5");
  });
});
