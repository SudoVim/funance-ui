import React from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router";
import { shallow } from "test/shallow";
import { VersionPage } from "./VersionPage";
import { VersionRedirect } from "./VersionRedirect";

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

function retrieved(data) {
  return { isFilled: true, success: true, data };
}

const portfolio = { id: "p1", name: "Main" };

const closedFund = {
  id: "fv-1",
  fund: "f1",
  fund_name: "Income",
  portfolio_shares: 1000,
  version_action: "HOLD",
  modify_shares: 0,
  position_value: "200",
  start_value: "70",
  end_value: "75",
  budget: "90",
  budget_delta: "10",
  suggested_portfolio_shares: 1100,
  suggested_portfolio_change: 100,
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
  version_summary: "",
  fund_versions: [
    {
      ...closedFund,
      position_value: "80",
      end_value: null,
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
  version_summary: "Income finished the week at $75.",
  fund_versions: [closedFund],
};

function mockPage({
  version,
  versions = [closedVersion, activeVersion],
  funds = [],
}: {
  version: typeof activeVersion | { isFilled: false };
  versions?: unknown[];
  funds?: unknown[];
}) {
  const values = [
    filled([portfolio]),
    version && "id" in version ? retrieved(version) : version,
    filled(versions),
    filled(funds),
  ];
  let call = 0;
  useSelector.mockImplementation(() => {
    const value = values[call % values.length];
    call += 1;
    return value;
  });
}

function statusText(component: ReturnType<typeof shallow>) {
  const lines = component.find("Typography");
  for (let index = 0; index < lines.length; index += 1) {
    const props = lines.at(index).props();
    if (props["data-version-status"]) {
      return props;
    }
  }
  return null;
}

describe("portfolio version page", () => {
  const navigate = vi.fn();

  beforeEach(() => {
    navigate.mockReset();
    useDispatch.mockReset();
    useDispatch.mockReturnValue(vi.fn());
    useSelector.mockReset();
    useNavigate.mockReset();
    useNavigate.mockReturnValue(navigate);
    useParams.mockReset();
    useParams.mockReturnValue({ portfolioId: "p1", versionId: "v-now" });
  });

  it("shows the active plan with live values and editable funds", () => {
    mockPage({ version: activeVersion });
    const component = shallow(<VersionPage />);
    expect(component.find("ScopeTitle").at(0).props().children).toEqual(
      "This week's plan",
    );
    expect(statusText(component)?.["data-version-status"]).toEqual("active");
    expect(component.find("Figure").at(0).props().value).toEqual("$12.00");
    expect(component.find("Figure").at(1).props().value).toEqual("$80.00");
    expect(component.find("FundVersionRow").at(0).props().editable).toEqual(
      true,
    );
    expect(component.find("FundVersionRow").at(0).props().currentValue).toEqual(
      "80",
    );
    const boxes = component.find("Box");
    let summaries = 0;
    for (let index = 0; index < boxes.length; index += 1) {
      if (boxes.at(index).props()["data-version-summary"] != null) {
        summaries += 1;
      }
    }
    expect(summaries).toEqual(0);
  });

  it("shows closed history from end values and keeps funds read-only", () => {
    useParams.mockReturnValue({ portfolioId: "p1", versionId: "v-old" });
    mockPage({ version: closedVersion });
    const component = shallow(<VersionPage />);
    expect(component.find("ScopeTitle").at(0).props().children).toEqual(
      "Version history",
    );
    expect(statusText(component)?.["data-version-status"]).toEqual("closed");
    const boxes = component.find("Box");
    let summary = "";
    for (let index = 0; index < boxes.length; index += 1) {
      if (boxes.at(index).props()["data-version-summary"] != null) {
        summary = JSON.stringify(boxes.at(index).props().children);
      }
    }
    expect(summary).toContain("Income finished the week at $75.");
    expect(component.find("Figure").at(0).props().value).toEqual("$11.00");
    expect(component.find("Figure").at(1).props().value).toEqual("$75.00");
    expect(component.find("FundVersionRow").at(0).props().editable).toEqual(
      false,
    );
    expect(component.find("FundVersionRow").at(0).props().currentValue).toEqual(
      "75",
    );
  });
});

describe("portfolio versions redirect", () => {
  it("opens the active version once versions load", () => {
    useDispatch.mockReturnValue(vi.fn());
    useSelector.mockReturnValue(filled([closedVersion, activeVersion]));
    useNavigate.mockReturnValue(vi.fn());
    useParams.mockReturnValue({ portfolioId: "p1" });
    const component = shallow(<VersionRedirect />);
    expect(component.find("Typography").at(0).props().children).toEqual(
      "Opening version…",
    );
  });
});
