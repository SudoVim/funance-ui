import React from "react";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { actions } from "features";
import { shallow } from "test/shallow";
import { AccountCard } from "./AccountCard";

vi.mock("react-redux", () => {
  return {
    useDispatch: vi.fn(),
    useSelector: vi.fn(),
  };
});

const account = {
  id: "a1",
  name: "Fidelity",
  currency: "US",
  available_cash: "10",
};

const documents = {
  isFilled: true,
  success: true,
  data: {
    results: [
      {
        id: "old",
        holding_account: "a1",
        document: "data/holding_account_documents/a1b2c3d4-history-2025.csv",
        document_type: "activity",
        created_at: "2025-01-02T00:00:00Z",
      },
      {
        id: "statement",
        holding_account: "a1",
        document: "data/holding_account_documents/bbbbbbbb-statement.pdf",
        document_type: "statement",
        created_at: "2026-06-01T00:00:00Z",
      },
      {
        id: "latest",
        holding_account: "a1",
        document: "data/holding_account_documents/ffffeeee-history-2026.csv",
        document_type: "activity",
        created_at: "2026-01-03T00:00:00Z",
      },
    ],
  },
};

const idle = { isFilled: false };

function mockSelectors(pages) {
  let call = 0;
  useSelector.mockImplementation(() => {
    const value = pages[call % pages.length];
    call += 1;
    return value;
  });
}

function buttonLabels(component) {
  const labels = [];
  const buttons = component.find("Button");
  for (let index = 0; index < buttons.length; index += 1) {
    const children = buttons.at(index).props().children;
    labels.push(Array.isArray(children) ? children[0] : children);
  }
  return labels;
}

function buttonLabeled(component, label) {
  const buttons = component.find("Button");
  for (let index = 0; index < buttons.length; index += 1) {
    const children = buttons.at(index).props().children;
    const text = Array.isArray(children) ? children[0] : children;
    if (text === label) {
      return buttons.at(index);
    }
  }
  return undefined;
}

describe("account activity files", () => {
  beforeEach(() => {
    useDispatch.mockReset();
    useDispatch.mockReturnValue(vi.fn());
    useSelector.mockReset();
  });

  it("selects the latest activity file by name", () => {
    mockSelectors([documents, idle, idle, idle]);
    const component = shallow(
      <AccountCard account={account} cashRows={[]} onRefresh={vi.fn()} />,
    );
    const field = component.find("TextField").at(0).props();
    expect(field.label).toEqual("Activity file");
    expect(field.value).toEqual("latest");
    expect(field.sx).toEqual({
      minWidth: 0,
      width: { xs: "100%", sm: 280 },
      maxWidth: { xs: "100%", sm: 480 },
    });
    const names = [];
    const items = component.find("MenuItem");
    for (let index = 0; index < items.length; index += 1) {
      names.push(items.at(index).props().children);
    }
    expect(names).toEqual(["history-2026.csv", "history-2025.csv"]);
  });

  it("offers a way to add the first activity file", () => {
    mockSelectors([
      { isFilled: true, success: true, data: { results: [] } },
      idle,
      idle,
      idle,
    ]);
    const component = shallow(
      <AccountCard account={account} cashRows={[]} onRefresh={vi.fn()} />,
    );
    const labels = buttonLabels(component);
    expect(labels).toContain("Add activity file");
    expect(labels).toContain("Save and parse positions");
    expect(component.find("TextField").length).toEqual(0);
  });

  it("saves every cash field and then parses positions", () => {
    const dispatch = vi.fn();
    useDispatch.mockReturnValue(dispatch);
    mockSelectors([documents, idle, idle, idle]);
    const refresh = vi.fn();
    const component = shallow(
      <AccountCard
        account={account}
        cashRows={[
          { id: "c1", holding_account: "a1", name: "Core", total: "10" },
          { id: "c2", holding_account: "a1", name: "Sweep", total: "4" },
        ]}
        onRefresh={refresh}
      />,
    );
    const cashFields = component.find("TextField");
    expect(cashFields.at(0).props().label).toEqual("Core");
    expect(cashFields.at(0).props().slotProps).toEqual({
      htmlInput: { inputMode: "decimal" },
    });
    expect(cashFields.at(1).props().label).toEqual("Sweep");
    expect(cashFields.at(1).props().slotProps).toEqual({
      htmlInput: { inputMode: "decimal" },
    });
    const labels = buttonLabels(component);
    expect(labels).toContain("Save and parse positions");
    expect(labels).not.toContain("Save cash");
    expect(labels).not.toContain("Parse positions");
    expect(labels).not.toContain("Refresh positions");

    buttonLabeled(component, "Save and parse positions").props().onClick();
    const calls = dispatch.mock.calls.map((call) => call[0]);
    expect(calls.map((action) => action.type)).toEqual([
      actions.week.updateCash.request({ id: "c1", total: "10" }).type,
      actions.week.updateCash.request({ id: "c2", total: "4" }).type,
    ]);
    expect(calls[0].payload).toMatchObject({ id: "c1", total: "10" });
    expect(calls[1].payload).toMatchObject({ id: "c2", total: "4" });

    calls[0].payload.callback({ success: true });
    expect(refresh).not.toHaveBeenCalled();
    calls[1].payload.callback({ success: true });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(dispatch.mock.calls.map((call) => call[0].type)).toContain(
      actions.week.parsePositions.request({ id: "a1" }).type,
    );
  });

  it("parses after the chosen activity file is saved", async () => {
    const dispatch = vi.fn();
    useDispatch.mockReturnValue(dispatch);
    mockSelectors([documents, idle, idle, idle]);
    const component = shallow(
      <AccountCard account={account} cashRows={[]} onRefresh={vi.fn()} />,
    );
    const file = {
      name: "history-2026.csv",
      text: () => Promise.resolve("Run Date,Action\n"),
    };
    component
      .find("input")
      .at(0)
      .props()
      .onChange({ target: { files: [file] } });
    await Promise.resolve();

    dispatch.mockClear();
    buttonLabeled(component, "Save and parse positions").props().onClick();
    const saved = dispatch.mock.calls.map((call) => call[0]);
    expect(saved.map((action) => action.type)).toEqual([
      actions.week.updateDocument.request({
        id: "latest",
        filename: "history-2026.csv",
        content: "Run Date,Action\n",
      }).type,
    ]);
    expect(saved[0].payload).toMatchObject({
      id: "latest",
      filename: "history-2026.csv",
      content: "Run Date,Action\n",
    });

    saved[0].payload.callback({ success: false, status: 400 });
    expect(dispatch.mock.calls.map((call) => call[0].type)).not.toContain(
      actions.week.parsePositions.request({ id: "a1" }).type,
    );

    dispatch.mockClear();
    buttonLabeled(component, "Save and parse positions").props().onClick();
    dispatch.mock.calls[0][0].payload.callback({ success: true, status: 200 });
    expect(dispatch.mock.calls.map((call) => call[0].type)).toContain(
      actions.week.parsePositions.request({ id: "a1" }).type,
    );
  });
});
