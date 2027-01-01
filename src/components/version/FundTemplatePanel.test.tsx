import React from "react";
import { Box, TextField } from "@mui/material";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { shallow } from "test/shallow";
import { emptyEndpoint } from "features/api/endpoint";
import { actions } from "features";
import { FundTemplatePanel } from "./FundTemplatePanel";

const dispatch = vi.fn();

vi.mock("react-redux", () => ({
  useDispatch: () => dispatch,
  useSelector: (selector: unknown) =>
    typeof selector === "function" ? selector({}) : selector,
}));

vi.mock("features", () => ({
  actions: {
    week: {
      fundTemplates: { list: { fetchPage: vi.fn() } },
      createFundTemplate: { request: vi.fn(), clear: vi.fn() },
      createFundHoldingsSnapshot: { request: vi.fn(), clear: vi.fn() },
      syncTemplateTargets: { request: vi.fn(), clear: vi.fn() },
      fundHoldingsSnapshots: { retrieve: { request: vi.fn() } },
    },
  },
  selectors: {
    week: {
      fundTemplates: () => ({
        isFilled: true,
        success: true,
        data: { results: [] },
      }),
      createFundTemplate: () => emptyEndpoint,
      createFundHoldingsSnapshot: () => emptyEndpoint,
      syncTemplateTargets: () => emptyEndpoint,
      fundHoldingsSnapshot: () => emptyEndpoint,
    },
  },
}));

const baseProps = {
  fundId: "f1",
  fundVersionId: "fv-1",
  fundVersionActive: true,
  hasTemplate: false,
  templateShiftPercentage: 20,
  portfolioFunds: [
    { fund: "f1", fund_name: "Growth" },
    { fund: "f2", fund_name: "Income" },
  ],
  planningEditable: true,
  templateBusy: false,
  onTemplateShiftSave: vi.fn(),
  onReloadFundVersion: vi.fn(),
};

describe("FundTemplatePanel attach sources", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("offers external snapshot attach alongside internal fund", () => {
    const component = shallow(<FundTemplatePanel {...baseProps} />);
    const fields = component.find(TextField);
    let sourceField: ReturnType<typeof fields.at> | undefined;
    for (let index = 0; index < fields.length; index += 1) {
      if (fields.at(index).props().label === "Template source") {
        sourceField = fields.at(index);
        break;
      }
    }
    expect(sourceField).toBeDefined();
    const items = sourceField!.props().children as React.ReactElement[];
    const labels = items.map((child) => child.props.children);
    expect(labels).toContain("External holdings snapshot");
    expect(labels).toContain("Another fund in portfolio");
  });

  it("submits internal attach with source_fund", () => {
    const component = shallow(<FundTemplatePanel {...baseProps} />);
    const fields = component.find(TextField);
    for (let index = 0; index < fields.length; index += 1) {
      const field = fields.at(index);
      const label = field.props().label;
      if (label === "Template name") {
        field.props().onChange({ target: { value: "Income sleeve" } });
      }
      if (label === "Source fund") {
        field.props().onChange({ target: { value: "f2" } });
      }
    }
    const boxes = component.find(Box);
    let internalForm: ReturnType<typeof boxes.at> | undefined;
    for (let index = 0; index < boxes.length; index += 1) {
      if (boxes.at(index).props().component === "form") {
        internalForm = boxes.at(index);
        break;
      }
    }
    expect(internalForm).toBeDefined();
    const preventDefault = vi.fn();
    internalForm!.props().onSubmit({ preventDefault });
    expect(actions.week.createFundTemplate.request).toHaveBeenCalledWith({
      name: "Income sleeve",
      derived_fund: "f1",
      source_type: "internal_fund",
      source_fund: "f2",
      template_shift_percentage: 20,
    });
  });
});
