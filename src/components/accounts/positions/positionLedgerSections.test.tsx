import React from "react";
import { describe, it, expect } from "vitest";
import { shallow } from "test/shallow";
import { PositionLedgerTrades } from "./positionLedgerSections";

describe("PositionLedgerTrades", () => {
  it("formats buy rows and notionals", () => {
    const tree = shallow(
      <PositionLedgerTrades
        expanded
        actions={[
          {
            id: "1",
            purchased_on: "2026-01-02",
            action: "buy",
            quantity: "2",
            remaining_quantity: "2",
            price: "10",
            created_at: "",
            updated_at: "",
          },
        ]}
      />,
    );
    expect(tree.text()).toContain("Buy");
    expect(tree.text()).toContain("$20.00");
  });
});
