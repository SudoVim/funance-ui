import React from "react";
import { describe, it, expect, vi } from "vitest";
import { shallow } from "test/shallow";
import { StepLinks, WizardNav, WizardStep } from "./WizardNav";

const steps: WizardStep[] = [
  { id: "accounts", label: "Accounts" },
  { id: "performance", label: "Performance" },
  { id: "shopping", label: "Shopping list" },
];

function linkLabel(wrapper: ReturnType<typeof shallow>, label: string) {
  const links = wrapper.find("Link");
  for (let index = 0; index < links.length; index += 1) {
    if (links.at(index).props().children === label) {
      return links.at(index);
    }
  }
  return undefined;
}

describe("week wizard navigation", () => {
  it("renders a tab for each step and moves one step at a time", () => {
    const onSelect = vi.fn();
    const nav = shallow(
      <WizardNav steps={steps} activeId="performance" onSelect={onSelect} />,
    );

    const tabs = nav.find("Tab");
    expect(tabs.length).toEqual(3);
    expect(tabs.at(0).props().label).toEqual("Accounts");
    expect(tabs.at(1).props().label).toEqual("Performance");
    expect(tabs.at(2).props().label).toEqual("Shopping list");
    expect(nav.find("Tabs").at(0).props().value).toEqual("performance");

    nav.find("Tabs").at(0).props().onChange({}, "accounts");
    expect(onSelect).toHaveBeenLastCalledWith("accounts");

    const links = shallow(
      <StepLinks steps={steps} activeId="performance" onSelect={onSelect} />,
    );
    linkLabel(links, "Prev")?.props().onClick();
    expect(onSelect).toHaveBeenLastCalledWith("accounts");
    linkLabel(links, "Next")?.props().onClick();
    expect(onSelect).toHaveBeenLastCalledWith("shopping");
  });

  it("hides Prev on the first step and Next on the last", () => {
    const onSelect = vi.fn();
    const first = shallow(
      <StepLinks steps={steps} activeId="accounts" onSelect={onSelect} />,
    );
    expect(linkLabel(first, "Prev")).toBeUndefined();
    linkLabel(first, "Next")?.props().onClick();
    expect(onSelect).toHaveBeenLastCalledWith("performance");

    const last = shallow(
      <StepLinks steps={steps} activeId="shopping" onSelect={onSelect} />,
    );
    expect(linkLabel(last, "Next")).toBeUndefined();
    linkLabel(last, "Prev")?.props().onClick();
    expect(onSelect).toHaveBeenLastCalledWith("performance");
  });
});
