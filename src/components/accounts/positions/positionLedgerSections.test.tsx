import React from "react";
import { describe, it, expect } from "vitest";
import { shallow } from "test/shallow";
import { terms } from "components/terms";
import {
  PositionLedgerAvailableLots,
  PositionLedgerGenerations,
  PositionLedgerSales,
  PositionLedgerTrades,
} from "./positionLedgerSections";

function stackedLabels(tree: ReturnType<typeof shallow>): string[] {
  const labels: string[] = [];
  const nodes = tree.find("ActivityStackedLabel");
  for (let index = 0; index < nodes.length; index += 1) {
    labels.push((nodes.at(index).props() as { label: string }).label);
  }
  return labels;
}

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

  it("labels stacked trade fields with ledger terms", () => {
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
    expect(stackedLabels(tree)).toEqual([
      terms.tradeDate.label,
      terms.tradeType.label,
      terms.quantity.label,
      terms.remainingQuantity.label,
      terms.price.label,
      terms.amount.label,
    ]);
  });
});

describe("PositionLedgerSales", () => {
  it("labels stacked sale fields with ledger terms", () => {
    const tree = shallow(
      <PositionLedgerSales
        expanded
        sales={[
          {
            id: "sale-1",
            quantity: "2.00000000",
            purchase_date: "2026-01-01",
            purchase_price: "10.00000000",
            sale_date: "2026-01-05",
            sale_price: "12.00000000",
            profit: "4.00000000",
            created_at: "",
            updated_at: "",
          },
        ]}
      />,
    );
    expect(stackedLabels(tree)).toEqual([
      terms.purchaseDate.label,
      terms.purchasePrice.label,
      terms.saleDate.label,
      terms.price.label,
      terms.quantity.label,
      terms.realizedGain.label,
    ]);
    expect(tree.text()).toContain("$4.00");
  });
});

describe("PositionLedgerGenerations", () => {
  it("labels stacked generation fields with ledger terms", () => {
    const tree = shallow(
      <PositionLedgerGenerations
        expanded
        generations={[
          {
            id: "gen-1",
            date: "2026-01-15",
            event: "return-of-capital",
            amount: "0.50000000",
            cost_basis: "10.00000000",
            created_at: "",
            updated_at: "",
          },
          {
            id: "gen-2",
            date: "2026-01-20",
            event: "dividend",
            amount: "1.25000000",
            cost_basis: "0.00000000",
            created_at: "",
            updated_at: "",
          },
        ]}
      />,
    );
    expect(stackedLabels(tree)).toEqual([
      terms.tradeDate.label,
      terms.generationEvent.label,
      terms.amount.label,
      terms.generationCostBasis.label,
      terms.tradeDate.label,
      terms.generationEvent.label,
      terms.amount.label,
      terms.generationCostBasis.label,
    ]);
    expect(tree.text()).toContain("return-of-capital");
    expect(tree.text()).toContain("dividend");
  });
});

describe("PositionLedgerAvailableLots", () => {
  it("labels stacked lot fields with ledger terms", () => {
    const tree = shallow(
      <PositionLedgerAvailableLots
        expanded
        lots={[
          {
            id: "act-1",
            purchased_on: "2026-01-01",
            quantity: "5.00000000",
            remaining_quantity: "3.00000000",
            price: "10.00000000",
          },
        ]}
      />,
    );
    expect(stackedLabels(tree)).toEqual([
      terms.tradeDate.label,
      terms.quantity.label,
      terms.remainingQuantity.label,
      terms.price.label,
    ]);
  });
});
