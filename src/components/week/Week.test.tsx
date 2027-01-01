import React, { useEffect } from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router";
import { shallow } from "test/shallow";
import { Week } from "./Week";
import { weekStepId, weekStepPath } from "./steps";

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

const createdVersion = {
  isFilled: true,
  success: true,
  data: { id: "v2" },
};

function mockSelectors({
  created = { isFilled: false },
  commit = { isFilled: false },
} = {}) {
  const pages = [
    filled([portfolio]),
    filled([{ id: "a1", name: "Brokerage", portfolio: "p1" }]),
    filled([]),
    filled([
      {
        id: "v1",
        portfolio: "p1",
        active: true,
        started_at: "2026-01-01",
        committed_at: null,
      },
    ]),
    filled([]),
    { isFilled: false },
    created,
    { isFilled: false },
    commit,
  ];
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

function runEffects() {
  const effects = useEffect.mock.calls.map(([effect]) => effect);
  effects.forEach((effect) => {
    effect();
  });
}

function versionPanel(component) {
  const panels = component.find("VersionStepPanel");
  if (panels.length === 0) {
    throw new Error("VersionStepPanel was not rendered");
  }
  return panels.at(0);
}

describe("This week wizard", () => {
  const navigate = vi.fn();

  beforeEach(() => {
    navigate.mockReset();
    useEffect.mockReset();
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
    const panel = versionPanel(component).props();
    expect(panel.portfolioId).toEqual("p1");
    expect(panel.activeVersion.id).toEqual("v1");
    expect(panel.selectedVersionId).toEqual("v1");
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

  it("navigates to the new version after creating one", () => {
    const dispatch = vi.fn();
    useDispatch.mockReturnValue(dispatch);
    useParams.mockReturnValue({ step: "version" });
    const component = shallow(<Week />);

    versionPanel(component).props().onRollover();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.actions.createNewVersions/request",
      payload: { id: "p1" },
    });

    mockSelectors({ created: createdVersion });
    useEffect.mockClear();
    component.update(<Week />);
    runEffects();

    expect(navigate).toHaveBeenCalledWith("/app/portfolios/p1/versions/v2");
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.actions.createNewVersions/clear",
      payload: { id: "p1" },
    });
  });

  it("does not redirect when remounting with a prior create success", () => {
    mockSelectors({ created: createdVersion });
    shallow(<Week />);
    runEffects();
    expect(navigate).not.toHaveBeenCalledWith("/app/portfolios/p1/versions/v2");
  });

  it("refetches versions after a successful lock commit", () => {
    const dispatch = vi.fn();
    useDispatch.mockReturnValue(dispatch);
    useParams.mockReturnValue({ step: "version" });
    const component = shallow(<Week />);

    versionPanel(component).props().onLockVersion();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.actions.commitPortfolioVersion/request",
      payload: { id: "v1" },
    });

    mockSelectors({
      commit: {
        isFilled: true,
        success: true,
        data: { id: "v1", committed_at: "2026-12-30T12:00:00Z" },
      },
    });
    useEffect.mockClear();
    component.update(<Week />);
    runEffects();

    expect(dispatch).toHaveBeenCalledWith({
      type: "week.versions.list/fetchPage",
      payload: { page: 1, portfolio: "p1" },
    });
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.actions.commitPortfolioVersion/clear",
      payload: { id: "v1" },
    });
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
