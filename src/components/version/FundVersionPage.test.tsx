import React from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";
import { shallow } from "test/shallow";
import { FundVersionPage } from "./FundVersionPage";

vi.mock("react-redux", () => {
  return {
    useDispatch: vi.fn(),
    useSelector: vi.fn(),
  };
});

vi.mock("react-router", async (importOriginal) => {
  const original = await importOriginal<typeof import("react-router")>();
  return {
    ...original,
    useParams: vi.fn(),
  };
});

function filled(results) {
  return { isFilled: true, success: true, data: { results } };
}

function retrieved(data) {
  return { isFilled: true, success: true, data };
}

const portfolio = { id: "p1", name: "Main" };

const allocation = {
  id: "a1",
  version: "fv-1",
  ticker: "GLDM",
  current_price: "72",
  weekly_confidence: 10,
  monthly_confidence: 10,
  quarterly_confidence: 10,
  shares: 1000,
  version_action: "SELL_REMOVE_SHARES",
  modify_shares: 7,
  position_shares: 484,
  position_value: "80",
  budget: "90",
  budget_delta: "10",
  budget_delta_shares: "1.77",
  suggested_shares: 1000,
  suggested_change: "0",
};

const fundVersion = {
  id: "fv-1",
  fund: "f1",
  fund_name: "Gold",
  portfolio_version: "v-now",
  active: true,
  portfolio_shares: 505,
  version_action: "HOLD",
  modify_shares: 15,
  start_value: "70",
  end_value: null,
  position_value: "80",
  budget: "90",
  budget_delta: "10",
  confidence_percentage: "0.10",
  suggested_portfolio_change: -52,
  suggested_portfolio_change_value: "-4",
  allocations: [allocation],
};

const activeVersion = {
  id: "v-now",
  portfolio: "p1",
  parent: "v-old",
  active: true,
  started_at: "2026-12-08T06:00:00Z",
  ended_at: null,
  start_cash: "10",
  start_value: "70",
  end_cash: null,
  end_value: null,
  current_cash: "12",
  current_value: "80",
  change: null,
  change_percent: null,
  fund_versions: [
    {
      id: "fv-1",
      fund: "f1",
      fund_name: "Gold",
      portfolio_shares: 505,
      version_action: "HOLD",
      modify_shares: 15,
      position_value: "80",
      start_value: "70",
      end_value: null,
      budget: "90",
      budget_delta: "10",
      suggested_portfolio_shares: 453,
      suggested_portfolio_change: -52,
      allocations: [
        {
          ticker_symbol: "GLDM",
          start_value: "70",
          end_value: null,
          position_value: "80",
        },
      ],
    },
  ],
};

const closedVersion = {
  ...activeVersion,
  id: "v-old",
  parent: null,
  active: false,
  started_at: "2026-12-01T06:00:00Z",
  ended_at: "2026-12-08T06:00:00Z",
  end_cash: "11",
  end_value: "75",
  current_cash: "99",
  current_value: "200",
  fund_versions: [
    {
      ...activeVersion.fund_versions[0],
      position_value: "200",
      end_value: "75",
      allocations: [
        {
          ticker_symbol: "GLDM",
          start_value: "70",
          end_value: "75",
          position_value: "200",
        },
      ],
    },
  ],
};

function mockPage({
  version,
  fund,
}: {
  version: typeof activeVersion;
  fund: typeof fundVersion;
}) {
  const values = [
    filled([portfolio]),
    retrieved(version),
    retrieved(fund),
    { isFilled: false },
    { isFilled: false },
  ];
  let call = 0;
  useSelector.mockImplementation(() => {
    const value = values[Math.min(call, values.length - 1)];
    call += 1;
    return value;
  });
}

describe("fund version page", () => {
  beforeEach(() => {
    useDispatch.mockReset();
    useDispatch.mockReturnValue(vi.fn());
    useSelector.mockReset();
    useParams.mockReset();
    useParams.mockReturnValue({
      portfolioId: "p1",
      versionId: "v-now",
      fundVersionId: "fv-1",
    });
  });

  it("shows the active fund plan with live values and apply", () => {
    mockPage({ version: activeVersion, fund: fundVersion });
    const component = shallow(<FundVersionPage />);
    expect(
      component.find("ScopeTitle").at(0).props().children.props.children,
    ).toEqual("Gold");
    expect(component.find("Figure").at(1).props().value).toEqual("$80.00");
    expect(component.find("Figure").at(4).props().value).toEqual("10.00%");
    expect(component.find("Button").at(0).props().children).toEqual(
      "Apply fund shares",
    );
    expect(component.find("Button").at(1).props().children).toEqual(
      "Apply position actions",
    );
    expect(component.find("AllocationRow").at(0).props().editable).toEqual(
      true,
    );
    expect(component.find("AllocationRow").at(0).props().currentValue).toEqual(
      "80",
    );
    const lines = component.find("Typography");
    let action: Record<string, unknown> | null = null;
    for (let index = 0; index < lines.length; index += 1) {
      const props = lines.at(index).props();
      if (props["data-fund-action"] === "HOLD") {
        action = props;
      }
    }
    expect(action?.children).toEqual("remove individual");
  });

  it("shows closed history from end values and hides apply", () => {
    useParams.mockReturnValue({
      portfolioId: "p1",
      versionId: "v-old",
      fundVersionId: "fv-1",
    });
    mockPage({
      version: closedVersion,
      fund: {
        ...fundVersion,
        portfolio_version: "v-old",
        active: false,
        end_value: "75",
        position_value: "200",
        allocations: [{ ...allocation, position_value: "200" }],
      },
    });
    const component = shallow(<FundVersionPage />);
    expect(component.find("Figure").at(1).props().value).toEqual("$75.00");
    expect(component.find("Button").length).toEqual(0);
    expect(component.find("AllocationRow").at(0).props().editable).toEqual(
      false,
    );
    expect(component.find("AllocationRow").at(0).props().currentValue).toEqual(
      "75",
    );
  });

  it("shows skeleton cards while the fund version loads", () => {
    const values = [
      filled([portfolio]),
      { isFilled: false },
      { isFilled: false },
      { isFilled: false },
      { isFilled: false },
    ];
    let call = 0;
    useSelector.mockImplementation(() => {
      const value = values[Math.min(call, values.length - 1)];
      call += 1;
      return value;
    });
    const component = shallow(<FundVersionPage />);
    expect(component.find("FundVersionPageSkeleton").length).toEqual(1);
    expect(component.text()).not.toContain("Loading fund version");
    expect(component.find("AllocationRow").length).toEqual(0);
  });

  it("updates a saved position in place from the patch response", () => {
    mockPage({ version: activeVersion, fund: fundVersion });
    const component = shallow(<FundVersionPage />);
    component
      .find("AllocationRow")
      .at(0)
      .props()
      .onSaved({
        ...allocation,
        version_action: "BUY",
        modify_shares: 4,
      });
    expect(
      component.find("AllocationRow").at(0).props().allocation.version_action,
    ).toEqual("BUY");
    expect(
      component.find("AllocationRow").at(0).props().allocation.modify_shares,
    ).toEqual(4);
    expect(component.find("Skeleton").length).toEqual(0);
  });
});
