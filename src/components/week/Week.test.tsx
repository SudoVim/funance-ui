import React from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { shallow } from "test/shallow";
import { Week } from "./Week";

vi.mock("react-redux", () => {
  return {
    useDispatch: vi.fn(),
    useSelector: vi.fn(),
  };
});

function filled(results) {
  return { isFilled: true, success: true, data: { results } };
}

const portfolio = {
  id: "p1",
  name: "Main",
  holding_accounts: ["a1"],
  available_cash: "10",
  position_value: "20",
  total_value: "30",
};

const pages = [
  filled([portfolio]),
  filled([{ id: "a1", name: "Brokerage", portfolio: "p1" }]),
  filled([]),
  filled([
    { id: "v1", portfolio: "p1", active: true, started_at: "2026-01-01" },
  ]),
  filled([]),
  filled([
    {
      id: "f1",
      fund_name: "Growth",
      allocations: [
        {
          id: "alloc-1",
          ticker: "AAPL",
          version_action: "BUY",
          modify_shares: 2,
          budget_delta_shares: "1",
          suggested_change: "4",
        },
      ],
    },
  ]),
  { isFilled: false },
  { isFilled: false },
  { isFilled: false },
];

function mockSelectors() {
  let call = 0;
  useSelector.mockImplementation(() => {
    const value = pages[call % pages.length];
    call += 1;
    return value;
  });
}

function panelActive(component, index) {
  return component.find("StepPanel").at(index).props().active;
}

describe("This week wizard", () => {
  beforeEach(() => {
    useDispatch.mockReset();
    useDispatch.mockReturnValue(vi.fn());
    useSelector.mockReset();
    mockSelectors();
  });

  it("starts on accounts and shows one step at a time", () => {
    const component = shallow(<Week />);
    const nav = component.find("WizardNav").at(0).props();
    expect(nav.activeId).toEqual("accounts");
    expect(nav.steps.map((step) => step.label)).toEqual([
      "Accounts",
      "Performance",
      "Version",
      "Growth",
      "Shopping list",
    ]);
    expect(panelActive(component, 0)).toEqual(true);
    expect(panelActive(component, 1)).toEqual(false);
    expect(component.find("AccountCard").length).toEqual(1);
    expect(component.find("PerformanceChart").length).toEqual(1);
    expect(component.find("FundAdjustments").length).toEqual(1);

    nav.onSelect("fund:f1");
    expect(component.find("WizardNav").at(0).props().activeId).toEqual(
      "fund:f1",
    );
    expect(panelActive(component, 0)).toEqual(false);
    expect(panelActive(component, 3)).toEqual(true);

    component.find("StepLinks").at(0).props().onSelect("shopping");
    expect(component.find("WizardNav").at(0).props().activeId).toEqual(
      "shopping",
    );
    expect(panelActive(component, 4)).toEqual(true);
    expect(panelActive(component, 3)).toEqual(false);
  });

  it("returns to accounts when the portfolio changes", () => {
    const component = shallow(<Week />);
    component.find("WizardNav").at(0).props().onSelect("performance");
    expect(component.find("WizardNav").at(0).props().activeId).toEqual(
      "performance",
    );

    component
      .find("TextField")
      .at(0)
      .props()
      .onChange({
        target: { value: "p1" },
      });
    expect(component.find("WizardNav").at(0).props().activeId).toEqual(
      "accounts",
    );
  });
});
