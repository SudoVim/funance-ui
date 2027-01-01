import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { shallow } from "test/shallow";
import { AllocationRow } from "./AllocationRow";

vi.mock("react-redux", () => ({
  useDispatch: () => vi.fn(),
  useSelector: () => ({ isFilled: false }),
}));

const baseAllocation = {
  id: "a1",
  version: "fv-1",
  ticker: "AAPL",
  current_price: "100",
  weekly_confidence: 50,
  monthly_confidence: 50,
  quarterly_confidence: 50,
  shares: 400,
  target_shares: 500,
  version_action: "HOLD",
  modify_shares: 0,
  position_shares: 12,
  budget: "1000",
  budget_delta: "0",
  budget_delta_shares: null,
  suggested_shares: null,
  suggested_change: null,
};

describe("AllocationRow template columns", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows planning, target, and brokerage share figures when enabled", () => {
    const component = shallow(
      <AllocationRow
        allocation={baseAllocation}
        currentValue="1000"
        editable={false}
        portfolioId="p1"
        fundId="f1"
        versionId="v1"
        fundVersionId="fv-1"
        showTemplateShares
        onSaved={() => {}}
        onRemoved={() => {}}
      />,
    );
    const figures = component.find("Figure");
    const markers: string[] = [];
    for (let index = 0; index < figures.length; index += 1) {
      markers.push(figures.at(index).props().marker);
    }
    expect(markers).toContain("a1-brokerage-shares");
    expect(markers).toContain("a1-shares");
    expect(markers).toContain("a1-target-shares");
    let planningLabel: string | undefined;
    let targetValue: string | undefined;
    for (let index = 0; index < figures.length; index += 1) {
      const props = figures.at(index).props();
      if (props.marker === "a1-shares") {
        planningLabel = props.label;
      }
      if (props.marker === "a1-target-shares") {
        targetValue = props.value;
      }
    }
    expect(planningLabel).toBe("Planning shares");
    expect(targetValue).toBe("500");
  });
});
