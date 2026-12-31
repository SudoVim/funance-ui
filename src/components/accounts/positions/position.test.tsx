import React from "react";
import { vi, describe, beforeEach, it, expect } from "vitest";
import { useSelector } from "react-redux";
import { shallow } from "test/shallow";
import { Box } from "@mui/material";

import { Position } from "./position";

vi.mock("react-redux", async (importOriginal) => {
  const reactRedux = await importOriginal();

  return {
    ...reactRedux,
    useSelector: vi.fn(),
  };
});

function mockSelector({
  position,
  account,
  resolveEndpoint = { isEmpty: true },
}) {
  let iteration = -1;
  useSelector.mockImplementation(() => {
    iteration = (iteration + 1) % 3;
    switch (iteration) {
      case 0:
        return position;
      case 1:
        return account;
      case 2:
        return resolveEndpoint;
    }
  });
}

describe("Position tests", () => {
  beforeEach(() => {
    useSelector.mockReset();
  });
  it("throws exception if the current position is not configured", () => {
    mockSelector({});
    expect(() => {
      shallow(<Position />);
    }).toThrow("cannot render Position without a current position configured");
  });
  it("renders the component as expected", () => {
    const position = {
      ticker: { symbol: "MSFT" },
    };
    const account = { id: "account%id", name: "Account Name" };
    mockSelector({ position, account });
    const component = shallow(<Position />);
    expect(component.text()).not.toEqual("");
    expect(component.find("PageCrumbs").props().links).toEqual([
      { to: "/app", label: "Portfolios" },
      { to: "/app/accounts", label: "Accounts" },
      { to: "/app/accounts/account%25id", label: "Account Name" },
    ]);
    expect(component.find(Box)).toHaveLength(2);
    expect(component.find(Box).at(1).text()).toEqual("MSFT");
    expect(component.find("PurchaseTable")).toHaveLength(1);
  });
  it("renders synced ledger when resolved", () => {
    const position = { ticker: { symbol: "MSFT" } };
    const account = { id: "account-id", name: "Account Name", portfolio: null };
    mockSelector({
      position,
      account,
      resolveEndpoint: {
        isFilled: true,
        success: true,
        data: {
          id: "pos-1",
          quantity: "5",
          cost_basis: "100",
          total_sale_profit: "0",
          total_generation_profit: "0",
        },
      },
    });
    const component = shallow(<Position />);
    expect(component.find("PositionLedgerPanel")).toHaveLength(1);
  });
});
