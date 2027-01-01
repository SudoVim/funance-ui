import React from "react";
import { describe, it, expect, vi } from "vitest";
import { shallow } from "test/shallow";
import { VersionStepPanel } from "./VersionStepPanel";

const baseVersion = {
  id: "v1",
  portfolio: "p1",
  parent: null,
  active: true,
  committed_at: null as string | null,
  started_at: "2026-01-01T00:00:00Z",
  ended_at: null,
  start_cash: "0",
  start_value: "0",
  end_cash: null,
  end_value: null,
  current_cash: "0",
  current_value: "0",
  change: null,
  change_percent: null,
  fund_versions: [],
};

describe("VersionStepPanel", () => {
  it("shows planning open and locks without a rollover dialog", () => {
    const onRollover = vi.fn();
    const component = shallow(
      <VersionStepPanel
        portfolioId="p1"
        activeVersion={baseVersion}
        versions={[baseVersion]}
        selectedVersionId="v1"
        onSelectedVersionIdChange={vi.fn()}
        rolloverDisabled={false}
        onRollover={onRollover}
        onLockVersion={vi.fn()}
        locking={false}
        lockError={null}
      />,
    );
    expect(component.text()).toContain("Planning open");
    const boxes = component.find("Box");
    let openHref = null;
    for (let index = 0; index < boxes.length; index += 1) {
      if (boxes.at(index).props().to === "/app/portfolios/p1/versions/v1") {
        openHref = boxes.at(index).props().to;
        break;
      }
    }
    expect(openHref).toEqual("/app/portfolios/p1/versions/v1");
    expect(component.text()).toContain("closes the current version");
    const buttons = component.find("Button");
    let rollover = null;
    for (let index = 0; index < buttons.length; index += 1) {
      if (buttons.at(index).props().children === "Create new version") {
        rollover = buttons.at(index);
        break;
      }
    }
    expect(rollover).not.toEqual(null);
    rollover!.props().onClick();
    expect(onRollover).toHaveBeenCalledTimes(1);
    expect(component.find("Dialog").at(0).props().open).toEqual(false);
  });

  it("asks for confirmation before rollover when the plan is locked", () => {
    const onRollover = vi.fn();
    const locked = {
      ...baseVersion,
      committed_at: "2026-12-30T18:00:00Z",
    };
    const component = shallow(
      <VersionStepPanel
        portfolioId="p1"
        activeVersion={locked}
        versions={[locked]}
        selectedVersionId="v1"
        onSelectedVersionIdChange={vi.fn()}
        rolloverDisabled={false}
        onRollover={onRollover}
        onLockVersion={vi.fn()}
        locking={false}
        lockError={null}
      />,
    );
    expect(component.text()).toContain("Plan locked");
    expect(component.text()).toContain("2026-12-30");
    const buttons = component.find("Button");
    let startNext = null;
    for (let index = 0; index < buttons.length; index += 1) {
      const label = buttons.at(index).props().children;
      if (label === "Start next portfolio version") {
        startNext = buttons.at(index);
        break;
      }
    }
    expect(startNext).not.toEqual(null);
    startNext!.props().onClick();
    expect(onRollover).not.toHaveBeenCalled();
    const dialog = component.find("Dialog").at(0);
    expect(dialog.props().open).toEqual(true);

    let confirm = null;
    for (let index = 0; index < buttons.length; index += 1) {
      if (buttons.at(index).props().children === "Start next version") {
        confirm = buttons.at(index);
        break;
      }
    }
    expect(confirm).not.toEqual(null);
    confirm!.props().onClick();
    expect(onRollover).toHaveBeenCalledTimes(1);
  });
});
