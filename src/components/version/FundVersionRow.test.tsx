import React from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { shallow } from "test/shallow";
import { FundVersionRow } from "./FundVersionRow";

vi.mock("react-redux", () => {
  return {
    useDispatch: vi.fn(),
    useSelector: vi.fn(),
  };
});

const fund = {
  id: "fv-1",
  fund: "f1",
  fund_name: "Income",
  portfolio_shares: 1000,
  version_action: "HOLD",
  modify_shares: 0,
  position_value: "80",
  start_value: "70",
  end_value: "75",
  budget: "90",
  budget_delta: "10",
  suggested_portfolio_shares: 1100,
  suggested_portfolio_change: 100,
  confidence_percentage: "0.62",
};

describe("fund version row", () => {
  const dispatch = vi.fn();

  beforeEach(() => {
    dispatch.mockReset();
    useDispatch.mockReset();
    useDispatch.mockReturnValue(dispatch);
    useSelector.mockReset();
    useSelector.mockReturnValue({ isFilled: false });
  });

  it("lets an active version edit shares and actions", () => {
    const component = shallow(
      <FundVersionRow
        fund={fund}
        currentValue="80"
        editable
        onSaved={() => undefined}
      />,
    );
    expect(component.find("TextField").length).toEqual(3);
    expect(component.find("Figure").at(1).props().value).toEqual("$80.00");
    expect(component.find("Figure").at(2).props().value).toEqual("$90.00");
    expect(component.find("Figure").at(2).props().label).toEqual("Budget");
    expect(component.find("Figure").at(2).props().detail).toEqual(
      "1000 shares",
    );
    component.find("Button").at(0).props().onClick();
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          id: "fv-1",
          portfolio_shares: 1000,
          version_action: "HOLD",
          modify_shares: 0,
        }),
      }),
    );
  });

  it("shows a closed version's shares and actions as text", () => {
    const component = shallow(
      <FundVersionRow
        fund={fund}
        currentValue="75"
        editable={false}
        onSaved={() => undefined}
      />,
    );
    expect(component.find("TextField").length).toEqual(0);
    expect(component.find("Button").length).toEqual(0);
    expect(component.find("Figure").at(1).props().value).toEqual("$75.00");
    expect(component.find("Figure").at(2).props().value).toEqual("$90.00");
    expect(component.find("Figure").at(2).props().label).toEqual("Budget");
    expect(component.find("Figure").at(2).props().detail).toEqual(
      "1000 shares",
    );
    const lines = component.find("Typography");
    const texts: string[] = [];
    for (let index = 0; index < lines.length; index += 1) {
      texts.push(JSON.stringify(lines.at(index).props().children));
    }
    expect(texts.join(" ")).toContain("Income");
    expect(texts.join(" ")).toContain("HOLD");
    expect(texts.join(" ")).not.toContain("0 shares");
    expect(texts.join(" ")).not.toContain("Portfolio shares");
    expect(texts.join(" ")).not.toContain("Version action");
    expect(texts.join(" ")).not.toContain("Modify shares");
  });

  it("colors an add action and names the shares it changes", () => {
    const component = shallow(
      <FundVersionRow
        fund={{
          ...fund,
          version_action: "HOLD_AND_ADD",
          modify_shares: 50,
        }}
        currentValue="75"
        editable={false}
        onSaved={() => undefined}
      />,
    );
    const lines = component.find("Typography");
    let action: Record<string, unknown> | null = null;
    for (let index = 0; index < lines.length; index += 1) {
      const props = lines.at(index).props();
      if (props["data-fund-action"] === "HOLD_AND_ADD") {
        action = props;
      }
    }
    expect(action?.children).toEqual("HOLD_AND_ADD · 50 shares");
    expect(action?.["data-action-tone"]).toEqual("add");
    expect(action?.sx).toEqual(
      expect.objectContaining({
        color: "secondary.main",
        borderColor: "secondary.main",
        borderRadius: 999,
      }),
    );
  });

  it("shows add individual when a HOLD fund still buys a position", () => {
    const component = shallow(
      <FundVersionRow
        fund={{
          ...fund,
          allocationActions: [{ version_action: "BUY", modify_shares: 3 }],
        }}
        currentValue="75"
        editable={false}
        onSaved={() => undefined}
      />,
    );
    const lines = component.find("Typography");
    let action: Record<string, unknown> | null = null;
    for (let index = 0; index < lines.length; index += 1) {
      const props = lines.at(index).props();
      if (props["data-fund-action"] === "HOLD") {
        action = props;
      }
    }
    expect(action?.children).toEqual("add individual");
    expect(action?.["data-action-tone"]).toEqual("add");
    expect(action?.sx).toEqual(
      expect.objectContaining({
        color: "secondary.main",
        borderColor: "secondary.main",
      }),
    );
  });
});
