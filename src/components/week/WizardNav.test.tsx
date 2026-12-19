import React from "react";
import { describe, it, expect } from "vitest";
import { shallow } from "test/shallow";
import { tapTargetSx } from "components/utils/tapTarget";
import { StepLinks, WizardNav, WizardStep } from "./WizardNav";

const steps: WizardStep[] = [
  { id: "accounts", label: "Accounts", to: "/app/week/accounts" },
  { id: "performance", label: "Performance", to: "/app/week/performance" },
  { id: "version", label: "Version", to: "/app/week/version" },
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
  it("links each step so the browser can open and revisit it", () => {
    const nav = shallow(<WizardNav steps={steps} activeId="performance" />);

    const tabs = nav.find("Tab");
    expect(tabs.length).toEqual(3);
    expect(tabs.at(0).props().label).toEqual("Accounts");
    expect(tabs.at(0).props().to).toEqual("/app/week/accounts");
    expect(tabs.at(1).props().label).toEqual("Performance");
    expect(tabs.at(1).props().to).toEqual("/app/week/performance");
    expect(tabs.at(2).props().label).toEqual("Version");
    expect(tabs.at(2).props().to).toEqual("/app/week/version");
    expect(nav.find("Tabs").at(0).props().value).toEqual("performance");

    const links = shallow(<StepLinks steps={steps} activeId="performance" />);
    expect(linkLabel(links, "Prev")?.props().to).toEqual("/app/week/accounts");
    expect(linkLabel(links, "Next")?.props().to).toEqual("/app/week/version");
    expect(linkLabel(links, "Prev")?.props().sx).toEqual(tapTargetSx);
    expect(linkLabel(links, "Next")?.props().sx).toEqual(tapTargetSx);
  });

  it("hides Prev on the first step and Next on the last", () => {
    const first = shallow(<StepLinks steps={steps} activeId="accounts" />);
    expect(linkLabel(first, "Prev")).toBeUndefined();
    expect(linkLabel(first, "Next")?.props().to).toEqual(
      "/app/week/performance",
    );

    const last = shallow(<StepLinks steps={steps} activeId="version" />);
    expect(linkLabel(last, "Next")).toBeUndefined();
    expect(linkLabel(last, "Prev")?.props().to).toEqual(
      "/app/week/performance",
    );
  });
});
