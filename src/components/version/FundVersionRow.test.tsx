import React, { useEffect } from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { shallow } from "test/shallow";
import { FundVersionRow, parseShareInput } from "./FundVersionRow";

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
    useEffect.mockReset();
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
        portfolioId="p1"
        versionId="v-now"
        onSaved={() => undefined}
      />,
    );
    expect(component.find("TextField").length).toEqual(2);
    expect(component.find("Typography").at(0).props().to).toEqual(
      "/app/portfolios/p1/funds/f1",
    );
    expect(component.find("Typography").at(1).props().to).toEqual(
      "/app/portfolios/p1/versions/v-now/funds/fv-1",
    );
    expect(component.find("Typography").at(1).props().children).toEqual(
      "Positions",
    );
    expect(component.find("Figure").at(1).props().value).toEqual("$80.00");
    expect(component.find("Figure").at(2).props().value).toEqual("$90.00");
    expect(component.find("Figure").at(2).props().label).toEqual("Budget");
    expect(component.find("Figure").at(2).props().detail).toEqual(
      "1000 shares",
    );
    const labels: string[] = [];
    for (let index = 0; index < component.find("Figure").length; index += 1) {
      labels.push(String(component.find("Figure").at(index).props().label));
    }
    expect(labels).toEqual([
      "Start",
      "Market value",
      "Budget",
      "Budget gap",
      "Confidence",
      "Total fund shares",
      "Suggested portfolio shares",
    ]);
    expect(component.find("Figure").at(6).props().value).toEqual("1100");
    expect(component.find("Figure").at(6).props().detail).toEqual("+100");
    expect(
      component.find("Figure").at(4).props().valueCompanion.props.change,
    ).toEqual(null);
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

  it("shows rolled-up confidence delta from the fund-versions list merge", () => {
    const component = shallow(
      <FundVersionRow
        fund={{
          ...fund,
          confidence_percentage: "0.62",
          previous_confidence_percentage: "0.55",
        }}
        currentValue="80"
        editable={false}
        portfolioId="p1"
        versionId="v-now"
        onSaved={() => undefined}
      />,
    );
    const figures = component.find("Figure");
    let confidenceFigure: Record<string, unknown> | null = null;
    for (let index = 0; index < figures.length; index += 1) {
      const props = figures.at(index).props();
      if (props.marker === "fv-1-confidence") {
        confidenceFigure = props;
      }
    }
    expect(confidenceFigure?.valueCompanion.props.change).toEqual(7);
  });

  it("asks for modify shares only when the action uses them", () => {
    const component = shallow(
      <FundVersionRow
        fund={{
          ...fund,
          version_action: "HOLD_AND_ADD",
          modify_shares: 50,
        }}
        currentValue="80"
        editable
        onSaved={() => undefined}
      />,
    );
    expect(component.find("TextField").length).toEqual(3);
    expect(component.find("TextField").at(2).props().label).toEqual(
      "Modify shares",
    );
    component
      .find("TextField")
      .at(0)
      .props()
      .onChange({ target: { value: "HOLD" } });
    expect(component.find("TextField").length).toEqual(2);
  });

  it("shows add individual on an active HOLD fund that still buys", () => {
    const component = shallow(
      <FundVersionRow
        fund={{
          ...fund,
          allocationActions: [{ version_action: "BUY", modify_shares: 3 }],
        }}
        currentValue="80"
        editable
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

  it("shows total fund shares with allocated and remaining detail", () => {
    const component = shallow(
      <FundVersionRow
        fund={{
          ...fund,
          shares: 1000,
          remaining_shares: 880,
          allocationActions: [
            { version_action: "HOLD", shares: 60 },
            { version_action: "HOLD", shares: 60 },
          ],
        }}
        currentValue="80"
        editable={false}
        onSaved={() => undefined}
      />,
    );
    const figures = component.find("Figure");
    let totalFigure: Record<string, unknown> | null = null;
    for (let index = 0; index < figures.length; index += 1) {
      const props = figures.at(index).props();
      if (props.label === "Total fund shares") {
        totalFigure = props;
      }
    }
    expect(totalFigure?.value).toEqual("1000");
    expect(totalFigure?.detail).toEqual("120 allocated · 880 remaining");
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

  it("does not save blank or non-numeric share input", () => {
    expect(parseShareInput("")).toEqual(null);
    expect(parseShareInput("  ")).toEqual(null);
    expect(parseShareInput("abc")).toEqual(null);
    expect(parseShareInput("0")).toEqual(0);
    expect(parseShareInput("12")).toEqual(12);
    expect(parseShareInput("-5")).toEqual(null);
    expect(parseShareInput("12.5")).toEqual(null);
    expect(parseShareInput("1e3")).toEqual(null);
    expect(parseShareInput("0x10")).toEqual(null);

    const component = shallow(
      <FundVersionRow
        fund={{
          ...fund,
          version_action: "HOLD_AND_ADD",
          modify_shares: 50,
        }}
        currentValue="80"
        editable
        onSaved={() => undefined}
      />,
    );
    component
      .find("TextField")
      .at(1)
      .props()
      .onChange({ target: { value: "" } });
    expect(component.find("Button").at(0).props().disabled).toEqual(true);
    expect(component.find("TextField").at(1).props().error).toEqual(true);
    expect(component.find("TextField").at(1).props().helperText).toEqual(
      "Enter a whole number",
    );
    expect(
      component.find("TextField").at(1).props().slotProps.htmlInput.inputMode,
    ).toEqual("numeric");
    component.find("Button").at(0).props().onClick();
    expect(dispatch).not.toHaveBeenCalled();

    component
      .find("TextField")
      .at(1)
      .props()
      .onChange({ target: { value: "1000" } });
    component
      .find("TextField")
      .at(2)
      .props()
      .onChange({ target: { value: "abc" } });
    expect(component.find("Button").at(0).props().disabled).toEqual(true);
    expect(component.find("TextField").at(2).props().error).toEqual(true);
    component.find("Button").at(0).props().onClick();
    expect(dispatch).not.toHaveBeenCalled();

    component
      .find("TextField")
      .at(2)
      .props()
      .onChange({ target: { value: "-5" } });
    expect(component.find("Button").at(0).props().disabled).toEqual(true);
    component.find("Button").at(0).props().onClick();
    expect(dispatch).not.toHaveBeenCalled();

    component
      .find("TextField")
      .at(2)
      .props()
      .onChange({ target: { value: "12.5" } });
    expect(component.find("Button").at(0).props().disabled).toEqual(true);
    component.find("Button").at(0).props().onClick();
    expect(dispatch).not.toHaveBeenCalled();

    component
      .find("TextField")
      .at(2)
      .props()
      .onChange({ target: { value: "0" } });
    expect(component.find("Button").at(0).props().disabled).toEqual(false);
  });

  it("does not reload when remounting with a prior save success", () => {
    const onSaved = vi.fn();
    useSelector.mockReturnValue({
      isFilled: true,
      success: true,
      data: fund,
    });
    shallow(
      <FundVersionRow
        fund={fund}
        currentValue="80"
        editable
        onSaved={onSaved}
      />,
    );
    runEffects();
    expect(onSaved).not.toHaveBeenCalled();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.actions.updateFundVersion/clear",
      payload: { id: "fv-1" },
    });
  });

  it("reloads once after a save on this mount", () => {
    const onSaved = vi.fn();
    const component = shallow(
      <FundVersionRow
        fund={fund}
        currentValue="80"
        editable
        onSaved={onSaved}
      />,
    );
    component.find("Button").at(0).props().onClick();
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          id: "fv-1",
          portfolio_shares: 1000,
          modify_shares: 0,
        }),
      }),
    );

    useSelector.mockReturnValue({
      isFilled: true,
      success: true,
      data: fund,
    });
    useEffect.mockClear();
    component.update(
      <FundVersionRow
        fund={fund}
        currentValue="80"
        editable
        onSaved={onSaved}
      />,
    );
    runEffects();
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved).toHaveBeenCalledWith(fund);
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.actions.updateFundVersion/clear",
      payload: { id: "fv-1" },
    });
  });

  it("shows a failed save and does not reload a later leftover success", () => {
    const onSaved = vi.fn();
    const component = shallow(
      <FundVersionRow
        fund={fund}
        currentValue="80"
        editable
        onSaved={onSaved}
      />,
    );
    component.find("Button").at(0).props().onClick();

    useSelector.mockReturnValue({
      isFilled: true,
      success: false,
      errorData: { detail: "Shares must be a whole number." },
    });
    useEffect.mockClear();
    component.update(
      <FundVersionRow
        fund={fund}
        currentValue="80"
        editable
        onSaved={onSaved}
      />,
    );
    runEffects();
    expect(onSaved).not.toHaveBeenCalled();
    const lines = component.find("Typography");
    const texts: string[] = [];
    for (let index = 0; index < lines.length; index += 1) {
      texts.push(String(lines.at(index).props().children));
    }
    expect(texts).toContain("Shares must be a whole number.");

    useSelector.mockReturnValue({
      isFilled: true,
      success: true,
      data: fund,
    });
    useEffect.mockClear();
    component.update(
      <FundVersionRow
        fund={fund}
        currentValue="80"
        editable
        onSaved={onSaved}
      />,
    );
    runEffects();
    expect(onSaved).not.toHaveBeenCalled();
  });
});
