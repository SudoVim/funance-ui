import React from "react";
import { describe, it, expect } from "vitest";
import { shallow } from "test/shallow";
import { VersionActivityTrades } from "./versionActivitySections";

describe("VersionActivityTrades", () => {
  it("formats trade notionals with money()", () => {
    const tree = shallow(
      <VersionActivityTrades
        expanded
        actions={[
          {
            ticker: "AAPL",
            date: "2026-01-02",
            action: "buy",
            quantity: "2",
            price: "10",
            notional: "20",
            funds: [],
          },
        ]}
      />,
    );
    expect(tree.text()).toContain("AAPL");
    expect(tree.text()).toContain("$20.00");
  });
});
