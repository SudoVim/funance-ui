import React from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router";
import { shallow } from "test/shallow";
import { Week } from "./Week";
import { weekStepId, weekStepPath } from "./steps";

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
    useNavigate: vi.fn(),
    useParams: vi.fn(),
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
  const navigate = vi.fn();

  beforeEach(() => {
    navigate.mockReset();
    useDispatch.mockReset();
    useDispatch.mockReturnValue(vi.fn());
    useSelector.mockReset();
    useNavigate.mockReset();
    useNavigate.mockReturnValue(navigate);
    useParams.mockReset();
    useParams.mockReturnValue({ step: "accounts" });
    mockSelectors();
  });

  it("starts on accounts and keeps version as the last step", () => {
    const component = shallow(<Week />);
    const nav = component.find("WizardNav").at(0).props();
    expect(nav.activeId).toEqual("accounts");
    expect(nav.steps.map((step) => step.label)).toEqual([
      "Accounts",
      "Performance",
      "Version",
    ]);
    expect(nav.steps.map((step) => step.to)).toEqual([
      "/app/week/accounts",
      "/app/week/performance",
      "/app/week/version",
    ]);
    expect(panelActive(component, 0)).toEqual(true);
    expect(panelActive(component, 1)).toEqual(false);
    expect(panelActive(component, 2)).toEqual(false);
    expect(component.find("AccountCard").length).toEqual(1);
    expect(component.find("TextField").at(0).props().sx).toEqual({
      minWidth: 0,
      width: { xs: "100%", sm: 240 },
      maxWidth: { xs: "100%", sm: 360 },
    });
    expect(component.find("PerformanceChart").length).toEqual(1);
    expect(component.find("FundAdjustments").length).toEqual(0);
    expect(navigate).not.toHaveBeenCalled();
  });

  it("shows the step named in the url", () => {
    useParams.mockReturnValue({ step: "version" });
    const component = shallow(<Week />);
    expect(component.find("WizardNav").at(0).props().activeId).toEqual(
      "version",
    );
    expect(panelActive(component, 2)).toEqual(true);
    expect(panelActive(component, 0)).toEqual(false);
    expect(component.find("AccountCard").length).toEqual(1);
    const versionField = component.find("TextField").at(1).props();
    expect(versionField.label).toEqual("Version");
    expect(versionField.sx).toEqual({
      minWidth: 0,
      width: { xs: "100%", sm: 280 },
      maxWidth: "100%",
    });
    const links = [];
    const boxes = component.find("Box");
    for (let index = 0; index < boxes.length; index += 1) {
      const props = boxes.at(index).props();
      if (props.to) {
        links.push(props);
      }
    }
    expect(
      links.some((link) => link.to === "/app/portfolios/p1/versions/v1"),
    ).toEqual(true);
  });

  it("returns to the accounts url when the portfolio changes", () => {
    useParams.mockReturnValue({ step: "performance" });
    const component = shallow(<Week />);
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
    expect(navigate).toHaveBeenCalledWith("/app/week/accounts");
  });
});

describe("week step urls", () => {
  it("keeps the three week tabs and sends anything else to accounts", () => {
    expect(weekStepId("performance")).toEqual("performance");
    expect(weekStepId("version")).toEqual("version");
    expect(weekStepId(undefined)).toEqual("accounts");
    expect(weekStepId("shopping")).toEqual("accounts");
    expect(weekStepPath("version")).toEqual("/app/week/version");
  });
});
