import React, { useEffect } from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { shallow } from "test/shallow";
import { terms } from "components/terms";
import { AllocationRow } from "./AllocationRow";

vi.mock("react", async (importOriginal) => {
  const original = await importOriginal<typeof import("react")>();
  return {
    ...original,
    useEffect: vi.fn(),
  };
});

vi.mock("react-redux", () => {
  return {
    useDispatch: vi.fn(),
    useSelector: vi.fn(),
  };
});

function runEffects() {
  const effects = useEffect.mock.calls.map(([effect]) => effect);
  effects.forEach((effect) => {
    effect();
  });
}

const allocation = {
  id: "a1",
  version: "fv-1",
  ticker: "GLDM",
  current_price: "72",
  weekly_confidence: 10,
  monthly_confidence: 50,
  quarterly_confidence: 100,
  shares: 1000,
  version_action: "HOLD",
  modify_shares: 7,
  position_shares: 484,
  position_value: "80",
  budget: "90",
  budget_delta: "10",
  budget_delta_shares: "1.77",
  position_confidence_percentage: "0.42",
  previous_position_confidence_percentage: "0.38",
  suggested_shares: 1000,
  suggested_change: "0",
  start_value: "70",
  end_value: "75",
};

describe("allocation row trade window badge", () => {
  const dispatch = vi.fn();

  beforeEach(() => {
    dispatch.mockReset();
    useEffect.mockReset();
    useDispatch.mockReset();
    useDispatch.mockReturnValue(dispatch);
    useSelector.mockReset();
    useSelector.mockImplementation(() => ({ isFilled: false }));
  });

  it("shows a recent-trade badge when last buy or sell is in the window", () => {
    const component = shallow(
      <AllocationRow
        allocation={{
          ...allocation,
          last_buy_on: "2026-12-01",
          last_sell_on: null,
        }}
        currentValue="80"
        editable={false}
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        tradeWindow={{
          trade_window_as_of: "2026-12-20",
          trade_window_days: 30,
        }}
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    expect(component.find("TradeWindowBadge").length).toEqual(2);
    expect(
      component.find("TradeWindowBadge").at(0).props().badge.label,
    ).toEqual("Recent trade");
    expect(
      component.find("TradeWindowBadge").at(0).props().badge.hint,
    ).toContain("2026-12-01");
  });

  it("omits the badge when trade dates are absent", () => {
    const component = shallow(
      <AllocationRow
        allocation={allocation}
        currentValue="80"
        editable={false}
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    expect(component.find("TradeWindowBadge").length).toEqual(0);
  });
});

describe("allocation row", () => {
  const dispatch = vi.fn();

  beforeEach(() => {
    dispatch.mockReset();
    useEffect.mockReset();
    useDispatch.mockReset();
    useDispatch.mockReturnValue(dispatch);
    useSelector.mockReset();
    useSelector.mockImplementation(() => ({ isFilled: false }));
  });

  it("shows annualized return when interest is loaded for the ticker", () => {
    const component = shallow(
      <AllocationRow
        allocation={allocation}
        currentValue="80"
        editable={false}
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        availableInterestFilled
        availableInterestSuccess
        availableInterestRate="0.12"
        versionActive
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    const figures = component.find("Figure");
    let interest: Record<string, unknown> | null = null;
    for (let index = 0; index < figures.length; index += 1) {
      const props = figures.at(index).props();
      if (props.marker === `${allocation.id}-interest`) {
        interest = props;
      }
    }
    expect(interest?.label).toEqual("Annualized return");
    expect(interest?.value).toEqual("12.00%");
    expect(interest?.detail).toEqual("Open lots at today's price");
  });

  it("shows no open lots when the ticker rate is null", () => {
    const component = shallow(
      <AllocationRow
        allocation={allocation}
        currentValue="80"
        editable={false}
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        availableInterestFilled
        availableInterestSuccess
        availableInterestRate={null}
        versionActive
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    const figures = component.find("Figure");
    let interest: Record<string, unknown> | null = null;
    for (let index = 0; index < figures.length; index += 1) {
      const props = figures.at(index).props();
      if (props.marker === `${allocation.id}-interest`) {
        interest = props;
      }
    }
    expect(interest?.value).toEqual("—");
    expect(interest?.detail).toEqual("No open lots");
  });

  it("shows rolled-up position confidence delta versus the parent version", () => {
    const component = shallow(
      <AllocationRow
        allocation={allocation}
        currentValue="80"
        editable={false}
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    const figures = component.find("Figure");
    let confidenceFigure: Record<string, unknown> | null = null;
    for (let index = 0; index < figures.length; index += 1) {
      const props = figures.at(index).props();
      if (props.marker === "a1-confidence") {
        confidenceFigure = props;
      }
    }
    expect(confidenceFigure?.valueCompanion.props.change).toEqual(4);
  });

  it("shows an em-dash delta when previous position confidence is absent", () => {
    const component = shallow(
      <AllocationRow
        allocation={{
          ...allocation,
          position_confidence_percentage: "0.42",
          previous_position_confidence_percentage: null,
        }}
        currentValue="80"
        editable={false}
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    const figures = component.find("Figure");
    let confidenceFigure: Record<string, unknown> | null = null;
    for (let index = 0; index < figures.length; index += 1) {
      const props = figures.at(index).props();
      if (props.marker === "a1-confidence") {
        confidenceFigure = props;
      }
    }
    expect(confidenceFigure?.valueCompanion.props.change).toEqual(null);
  });

  it("shows a fractional rolled-up position confidence delta", () => {
    const component = shallow(
      <AllocationRow
        allocation={{
          ...allocation,
          position_confidence_percentage: "0.423",
          previous_position_confidence_percentage: "0.420",
        }}
        currentValue="80"
        editable={false}
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    const figures = component.find("Figure");
    let confidenceFigure: Record<string, unknown> | null = null;
    for (let index = 0; index < figures.length; index += 1) {
      const props = figures.at(index).props();
      if (props.marker === "a1-confidence") {
        confidenceFigure = props;
      }
    }
    expect(confidenceFigure?.valueCompanion.props.change).toEqual(0.3);
  });

  it("lets an active version edit the position action", () => {
    const component = shallow(
      <AllocationRow
        allocation={allocation}
        currentValue="80"
        editable
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        ranges={{
          weekly: {
            symbol: "GLDM",
            period: "weekly",
            limit: 1,
            bars: [],
            break_levels: { high: "80.5", low: "70.25" },
            break_probabilities: {
              upside: "0.4",
              downside: "0.2",
              inside: "0.4",
              sample_count: 12,
              available: true,
            },
          },
        }}
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    expect(component.find("Typography").at(0).props().to).toEqual(
      "/app/portfolios/p1/funds/f1/tickers/GLDM",
    );
    expect(component.find("Typography").at(1).props().to).toEqual(
      "/app/portfolios/p1/versions/v-now/funds/fv-1/tickers/GLDM",
    );
    expect(component.find("Typography").at(1).props().children).toEqual(
      "Confidence",
    );
    expect(component.find("TextField").length).toEqual(1);
    expect(component.find("Figure").at(1).props().value).toEqual("$80.00");
    expect(component.find("Figure").at(3).props().marker).toEqual("a1-gap");
    expect(component.find("Figure").at(4).props().label).toEqual("Gap shares");
    expect(component.find("Figure").at(4).props().value).toEqual("+1.77");
    expect(component.find("Figure").at(5).props().label).toEqual("Fund shares");
    expect(component.find("Figure").at(5).props().value).toEqual("1000");
    expect(component.find("Figure").at(6).props().label).toEqual(
      "Suggested fund shares",
    );
    expect(component.find("Figure").at(6).props().value).toEqual("1000");
    expect(component.find("Figure").at(7).props().label).toEqual("Confidence");
    expect(component.find("Figure").at(7).props().value).toEqual("42.00%");
    expect(component.find("Figure").at(8).props().label).toEqual("Week");
    expect(component.find("Figure").at(8).props().value).toEqual("10");
    expect(component.find("Figure").at(8).props().detail).toEqual(
      "↑ 40% · 80.50 · ↓ 20% · 70.25 · 40% inside",
    );
    component.find("Button").at(0).props().onClick();
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          id: "a1",
          version_action: "HOLD",
          modify_shares: 7,
        }),
      }),
    );
    expect(dispatch.mock.calls[0][0].payload.weekly_confidence).toBeUndefined();
    expect(component.find("Button").at(1).props().children).toEqual(
      "Remove position",
    );
    expect(component.find("Button").at(1).props().sx).toEqual({
      minHeight: { xs: 44, sm: 36 },
      width: { xs: "100%", sm: "auto" },
    });
  });

  it("asks for modify shares only when the action uses them", () => {
    const component = shallow(
      <AllocationRow
        allocation={{
          ...allocation,
          version_action: "BUY",
          modify_shares: 3,
        }}
        currentValue="80"
        editable
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    expect(component.find("TextField").length).toEqual(2);
    expect(component.find("TextField").at(1).props().label).toEqual(
      "Modify shares",
    );
    component
      .find("TextField")
      .at(0)
      .props()
      .onChange({ target: { value: "HOLD" } });
    expect(component.find("TextField").length).toEqual(1);
  });

  it("shows a closed position as a read-only pill", () => {
    const component = shallow(
      <AllocationRow
        allocation={{
          ...allocation,
          version_action: "SELL_REMOVE_SHARES",
        }}
        currentValue="75"
        editable={false}
        portfolioId="p1"
        fundId="f1"
        versionId="v-old"
        fundVersionId="fv-1"
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    expect(component.find("TextField").length).toEqual(0);
    expect(component.find("Typography").at(1).props().children).toEqual(
      "Confidence",
    );
    expect(component.find("Button").length).toEqual(0);
    expect(component.text()).not.toContain("Remove position");
    expect(component.find("Figure").at(1).props().value).toEqual("$75.00");
    expect(component.find("Figure").at(3).props().label).toEqual("Fund shares");
    expect(component.find("Figure").at(3).props().value).toEqual("1000");
    expect(component.find("Figure").at(4).props().label).toEqual(
      "Suggested fund shares",
    );
    expect(component.find("Figure").at(5).props().label).toEqual("Confidence");
    expect(component.find("Figure").at(5).props().value).toEqual("42.00%");
    expect(component.find("Figure").at(6).props().label).toEqual("Week");
    const closedLabels = [];
    const closedFigures = component.find("Figure");
    for (let index = 0; index < closedFigures.length; index += 1) {
      closedLabels.push(closedFigures.at(index).props().label);
    }
    expect(closedLabels).not.toContain("Gap shares");
    expect(closedLabels).not.toContain("Budget gap");
    const lines = component.find("Typography");
    let action: Record<string, unknown> | null = null;
    for (let index = 0; index < lines.length; index += 1) {
      const props = lines.at(index).props();
      if (props["data-position-action"] === "SELL_REMOVE_SHARES") {
        action = props;
      }
    }
    expect(action?.children).toEqual("SELL_REMOVE_SHARES · 7 shares");
    expect(action?.["data-action-tone"]).toEqual("remove");
  });

  it("shows a negative gap-share count and a missing rolled-up confidence", () => {
    const component = shallow(
      <AllocationRow
        allocation={{
          ...allocation,
          budget_delta_shares: "-2.5",
          position_confidence_percentage: null,
        }}
        currentValue="80"
        editable
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    expect(component.find("Figure").at(4).props().value).toEqual("-2.50");
    expect(component.find("Figure").at(7).props().value).toEqual("—");
  });

  it("shows projected budget figures beside the current values", () => {
    const component = shallow(
      <AllocationRow
        allocation={allocation}
        currentValue="80"
        editable
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        preview={{
          id: "a1",
          ticker: "GLDM",
          budget: "110",
          budget_delta: "30",
          budget_delta_shares: "10.00",
        }}
        previewEdited
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    expect(component.find("Figure").at(2).props().value).toEqual("$90.00");
    expect(component.find("Figure").at(2).props().detail).toEqual(
      "484 held\nPreview\u00a0$110.00",
    );
    expect(component.find("Figure").at(3).props().value).toEqual("$10.00");
    expect(component.find("Figure").at(3).props().detail).toEqual(
      "Preview\u00a0$30.00",
    );
    expect(component.find("Figure").at(4).props().value).toEqual("+1.77");
    expect(component.find("Figure").at(4).props().detail).toEqual(
      "Preview\u00a0+10.00",
    );
  });

  it("keeps an unchanged knock-on row quiet", () => {
    const component = shallow(
      <AllocationRow
        allocation={allocation}
        currentValue="80"
        editable
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        preview={{
          id: "a1",
          ticker: "GLDM",
          budget: "90.00000000",
          budget_delta: "10.00000000",
          budget_delta_shares: "1.77",
        }}
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    expect(component.find("Figure").at(2).props().detail).toEqual("484 held");
    expect(component.find("Figure").at(3).props().detail).toBeUndefined();
  });

  it("does not show preview figures on a closed position", () => {
    const component = shallow(
      <AllocationRow
        allocation={allocation}
        currentValue="75"
        editable={false}
        portfolioId="p1"
        fundId="f1"
        versionId="v-old"
        fundVersionId="fv-1"
        preview={{
          id: "a1",
          ticker: "GLDM",
          budget: "110",
          budget_delta: "30",
          budget_delta_shares: "10.00",
        }}
        previewEdited
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    expect(component.find("Figure").at(2).props().detail).toEqual("484 held");
    expect(component.find("TextField").length).toEqual(0);
  });

  it("does not reload when remounting with a prior save success", () => {
    const onSaved = vi.fn();
    useSelector.mockImplementation(() => ({
      isFilled: true,
      success: true,
      data: allocation,
    }));
    shallow(
      <AllocationRow
        allocation={allocation}
        currentValue="80"
        editable
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        onSaved={onSaved}
        onRemoved={() => undefined}
      />,
    );
    runEffects();
    expect(onSaved).not.toHaveBeenCalled();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.actions.updateAllocation/clear",
      payload: { id: "a1" },
    });
  });

  it("asks for confirmation before removing a position", () => {
    const component = shallow(
      <AllocationRow
        allocation={allocation}
        currentValue="80"
        editable
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    component.find("Button").at(1).props().onClick();
    expect(component.find("Button").at(1).props().children).toEqual(
      "Confirm remove",
    );
    expect(component.find("Button").at(2).props().children).toEqual("Cancel");
    const confirmLines = component.find("Typography");
    let confirmText: unknown = null;
    for (let index = 0; index < confirmLines.length; index += 1) {
      const children = confirmLines.at(index).props().children;
      if (
        typeof children === "string" &&
        children.includes("from this fund version")
      ) {
        confirmText = children;
      }
    }
    expect(confirmText).toEqual(
      "Remove GLDM from this fund version? The brokerage holding stays in the account.",
    );
    expect(dispatch).not.toHaveBeenCalledWith(
      expect.objectContaining({
        type: "week.actions.deleteAllocation/request",
      }),
    );
    component.find("Button").at(2).props().onClick();
    expect(component.find("Button").at(1).props().children).toEqual(
      "Remove position",
    );
    component.find("Button").at(1).props().onClick();
    component.find("Button").at(1).props().onClick();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.actions.deleteAllocation/request",
      payload: { id: "a1" },
    });
  });

  it("shows a failed remove and leaves the row in place", () => {
    const values = [
      { isFilled: false },
      {
        isFilled: true,
        success: false,
        errorData: {
          detail: "Cannot delete an allocation on a closed fund version.",
        },
      },
      { isFilled: false },
      { isFilled: false },
      { isFilled: false },
    ];
    let call = 0;
    useSelector.mockImplementation(() => {
      const value = values[call % values.length];
      call += 1;
      return value;
    });
    const onRemoved = vi.fn();
    const component = shallow(
      <AllocationRow
        allocation={allocation}
        currentValue="80"
        editable
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        onSaved={() => undefined}
        onRemoved={onRemoved}
      />,
    );
    runEffects();
    expect(onRemoved).not.toHaveBeenCalled();
    const lines = component.find("Typography");
    let error: unknown = null;
    for (let index = 0; index < lines.length; index += 1) {
      const props = lines.at(index).props();
      if (props.color === "error") {
        error = props.children;
      }
    }
    expect(error).toEqual(
      "Cannot delete an allocation on a closed fund version.",
    );
    expect(component.find("Typography").at(0).props().children).toEqual("GLDM");
  });

  it("reports a successful remove started on this mount", () => {
    const onRemoved = vi.fn();
    const component = shallow(
      <AllocationRow
        allocation={allocation}
        currentValue="80"
        editable
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        onSaved={() => undefined}
        onRemoved={onRemoved}
      />,
    );
    component.find("Button").at(1).props().onClick();
    component.find("Button").at(1).props().onClick();
    const values = [
      { isFilled: false },
      { isFilled: true, success: true },
      { isFilled: false },
      { isFilled: false },
      { isFilled: false },
    ];
    let call = 0;
    useSelector.mockImplementation(() => {
      const value = values[call % values.length];
      call += 1;
      return value;
    });
    useEffect.mockClear();
    component.update(
      <AllocationRow
        allocation={allocation}
        currentValue="80"
        editable
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        onSaved={() => undefined}
        onRemoved={onRemoved}
      />,
    );
    runEffects();
    expect(onRemoved).toHaveBeenCalledWith(allocation);
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.actions.deleteAllocation/clear",
      payload: { id: "a1" },
    });
  });

  it("does not remove when remounting with a prior delete success", () => {
    const onRemoved = vi.fn();
    const values = [
      { isFilled: false },
      { isFilled: true, success: true },
      { isFilled: false },
      { isFilled: false },
      { isFilled: false },
    ];
    let call = 0;
    useSelector.mockImplementation(() => {
      const value = values[call % values.length];
      call += 1;
      return value;
    });
    shallow(
      <AllocationRow
        allocation={allocation}
        currentValue="80"
        editable
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        onSaved={() => undefined}
        onRemoved={onRemoved}
      />,
    );
    runEffects();
    expect(onRemoved).not.toHaveBeenCalled();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.actions.deleteAllocation/clear",
      payload: { id: "a1" },
    });
  });
});

describe("allocation row recent activity", () => {
  beforeEach(() => {
    useEffect.mockReset();
    useDispatch.mockReturnValue(vi.fn());
    useSelector.mockReturnValue({ isFilled: false });
  });

  it("shows recent activity when ticker rows exist", () => {
    const component = shallow(
      <AllocationRow
        allocation={allocation}
        currentValue="80"
        editable={false}
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        onSaved={() => undefined}
        onRemoved={() => undefined}
        recentActivity={{
          actions: [
            {
              ticker: "GLDM",
              date: "2026-01-02",
              action: "buy",
              quantity: "1",
              price: "70",
              notional: "70",
              funds: [],
            },
          ],
          sales: [],
          generations: [],
        }}
      />,
    );
    expect(component.find("AllocationRecentActivity")).toHaveLength(1);
  });
});

describe("allocation row ledger entry", () => {
  beforeEach(() => {
    useEffect.mockReset();
    useDispatch.mockReturnValue(vi.fn());
    useSelector.mockReturnValue({ isFilled: false });
  });

  it("shows a ledger control that calls onOpenLedger", () => {
    const onOpenLedger = vi.fn();
    const component = shallow(
      <AllocationRow
        allocation={allocation}
        currentValue="80"
        editable={false}
        portfolioId="p1"
        fundId="f1"
        versionId="v-now"
        fundVersionId="fv-1"
        onOpenLedger={onOpenLedger}
        onSaved={() => undefined}
        onRemoved={() => undefined}
      />,
    );
    const buttons = component.find("Button");
    let ledgerButton: ReturnType<typeof buttons.at> | null = null;
    for (let i = 0; i < buttons.length; i++) {
      if (
        buttons.at(i).props()["aria-label"] === terms.positionLedgerDrawer.label
      ) {
        ledgerButton = buttons.at(i);
        break;
      }
    }
    expect(ledgerButton).toBeTruthy();
    ledgerButton!.props().onClick?.({} as React.MouseEvent);
    expect(onOpenLedger).toHaveBeenCalledTimes(1);
  });
});
