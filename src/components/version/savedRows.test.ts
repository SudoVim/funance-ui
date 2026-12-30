import { describe, expect, it } from "vitest";
import {
  allocationTickerKey,
  dropRemovedAllocations,
  overlayAllocations,
  overlayFundAllocation,
  overlayFundVersions,
  overlayNestedFunds,
} from "./savedRows";

const allocation = {
  id: "a1",
  version: "fv-1",
  ticker: "GLDM",
  current_price: "72",
  weekly_confidence: 10,
  monthly_confidence: 10,
  quarterly_confidence: 10,
  shares: 1000,
  version_action: "HOLD",
  modify_shares: 7,
  position_shares: 484,
  budget_delta_shares: "1.77",
  suggested_shares: 1000,
  suggested_change: "0",
};

const fund = {
  id: "fv-1",
  fund: "f1",
  fund_name: "Gold",
  portfolio_version: "v-now",
  active: true,
  portfolio_shares: 505,
  version_action: "HOLD",
  modify_shares: 15,
  suggested_portfolio_change: -52,
  suggested_portfolio_change_value: "-4",
  allocations: [allocation],
};

describe("saved rows", () => {
  it("keys candle fetches by ticker symbols", () => {
    expect(
      allocationTickerKey([{ ticker: "GLDM" }, { ticker: "IAU" }]),
    ).toEqual("GLDM\nIAU");
    expect(allocationTickerKey(undefined)).toEqual("");
  });

  it("replaces one allocation from a patch response", () => {
    const saved = { ...allocation, version_action: "BUY", modify_shares: 4 };
    expect(overlayAllocations([allocation], { a1: saved })[0]).toEqual(saved);
    expect(overlayAllocations([allocation], {})).toEqual([allocation]);
    expect(
      overlayFundAllocation(fund, saved).allocations[0].version_action,
    ).toEqual("BUY");
  });

  it("drops a removed allocation and returns its fund shares", () => {
    const withPool = { ...fund, remaining_shares: 50 };
    expect(dropRemovedAllocations(withPool, { a1: allocation })).toEqual({
      ...withPool,
      remaining_shares: 1050,
      allocations: [],
    });
    expect(dropRemovedAllocations(withPool, {})).toEqual(withPool);
    expect(
      dropRemovedAllocations(
        { ...withPool, allocations: [] },
        { a1: allocation },
      ),
    ).toEqual({ ...withPool, allocations: [] });
  });

  it("replaces one fund row from a patch response", () => {
    const saved = {
      ...fund,
      portfolio_shares: 12,
      version_action: "ADD",
      modify_shares: 2,
      confidence_percentage: "0.62",
      previous_confidence_percentage: "0.55",
    };
    expect(overlayFundVersions([fund], { "fv-1": saved })[0]).toEqual(saved);
    const nested = overlayNestedFunds(
      [
        {
          id: "fv-1",
          fund: "f1",
          fund_name: "Gold",
          portfolio_shares: 505,
          version_action: "HOLD",
          modify_shares: 15,
          position_value: "80",
          budget: "90",
          budget_delta: "10",
          suggested_portfolio_shares: 453,
          suggested_portfolio_change: -52,
          confidence_percentage: "0.10",
        },
      ],
      { "fv-1": saved },
    )[0];
    expect(nested.portfolio_shares).toEqual(12);
    expect(nested.confidence_percentage).toEqual("0.62");
    expect(nested.previous_confidence_percentage).toEqual("0.55");
  });
});
