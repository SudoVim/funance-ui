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
    const lines = component.find("Typography");
    const body = lines.at(lines.length - 1).props().children;
    expect(JSON.stringify(body)).toContain("1000");
    expect(JSON.stringify(body)).toContain("HOLD");
  });
});
