import React from "react";
import { vi, describe, beforeEach, it, expect } from "vitest";
import { useSelector } from "react-redux";
import { shallow } from "test/shallow";
import { Box } from "@mui/material";

import { Fund } from "./fund";

vi.mock("react-redux", async (importOriginal) => {
  const reactRedux = await importOriginal();

  return {
    ...reactRedux,
    useSelector: vi.fn(),
  };
});

function mockSelector({ fund }) {
  let iteration = -1;
  useSelector.mockImplementation(() => {
    iteration = (iteration + 1) % 1;
    switch (iteration) {
      case 0:
        return fund;
    }
  });
}

describe("Fund tests", () => {
  let props = null;
  beforeEach(() => {
    props = {};
    useSelector.mockReset();
  });
  it("renders nothing if the fund is not found", () => {
    mockSelector({});
    const component = shallow(<Fund {...props} />);
    expect(component.text()).toEqual("");
  });
  it("renders the page if the fund is found", () => {
    const fund = {
      name: "fund-name",
      shares: 1000,
      remaining_shares: 175,
    };
    mockSelector({ fund });
    const component = shallow(<Fund {...props} />);
    expect(component.text()).not.toEqual("");
    expect(component.find("PageCrumbs").props().links).toEqual([
      { to: "/app", label: "Portfolios" },
      { to: "/app/funds", label: "Funds" },
    ]);
    expect(component.find(Box)).toHaveLength(2);
    expect(component.find(Box).at(1).text()).toEqual("fund-name");
    expect(component.find("Figure")).toHaveLength(2);
    expect(component.find("Figure").at(0).props().value).toEqual("1000");
    expect(component.find("Figure").at(1).props().value).toEqual("175");
  });
  it("shows an em dash when share fields are missing", () => {
    const fund = {
      name: "fund-name",
      shares: null,
      remaining_shares: undefined,
    };
    mockSelector({ fund });
    const component = shallow(<Fund {...props} />);
    expect(component.find("Figure").at(0).props().value).toEqual("—");
    expect(component.find("Figure").at(1).props().value).toEqual("—");
  });
});
