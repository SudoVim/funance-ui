import React, { useEffect } from "react";
import { vi, describe, beforeEach, it, expect } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { shallow } from "test/shallow";
import { useNavigate } from "react-router";
import { tapTargetSx } from "components/utils/tapTarget";

import { Dashboard } from "./index";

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
  const original = await importOriginal();
  return {
    ...original,
    useNavigate: vi.fn(),
  };
});

function mockSelector({ hasAuth, accountEndpoint, portfolios }) {
  const values = [
    hasAuth ?? false,
    accountEndpoint ?? { isFilled: false },
    portfolios ?? { isFilled: false },
  ];
  let iteration = -1;
  useSelector.mockImplementation(() => {
    iteration = (iteration + 1) % values.length;
    return values[iteration];
  });
}

describe("Dashboard tests", () => {
  let dispatch = null;
  let navigate = null;
  beforeEach(() => {
    dispatch = vi.fn();
    navigate = vi.fn();
    useEffect.mockReset();
    useDispatch.mockReset();
    useDispatch.mockReturnValue(dispatch);
    useNavigate.mockReset();
    useNavigate.mockReturnValue(navigate);
    useSelector.mockReset();
    mockSelector({});
  });
  it("renders nothing if account is not populated", () => {
    const component = shallow(<Dashboard />);
    expect(component.text()).toEqual("");
  });
  it("renders dashboard if account is populated", () => {
    mockSelector({ accountEndpoint: { isFilled: true } });
    const component = shallow(<Dashboard />);
    expect(component.text()).not.toEqual("");
  });
  it("gives dashboard nav links a phone tap target", () => {
    mockSelector({
      hasAuth: true,
      accountEndpoint: { isFilled: true },
    });
    const component = shallow(<Dashboard />);
    const links = [];
    const boxes = component.find("Box");
    for (let index = 0; index < boxes.length; index += 1) {
      const props = boxes.at(index).props();
      if (props.to) {
        links.push(props);
      }
    }
    expect(links.map((link) => link.to)).toEqual([
      "/app/accounts",
      "/app/funds",
      "/app/week/accounts",
    ]);
    links.forEach((link) => {
      expect(link.sx).toEqual(tapTargetSx);
    });
  });
  it("navigates to login if authentication is not configured", () => {
    const component = shallow(<Dashboard />);
    expect(useEffect).toHaveBeenCalledTimes(3);
    useEffect.mock.calls[0][0]();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenLastCalledWith("/login");
  });
  it("does not navigate to login if authentication is configured", () => {
    mockSelector({ hasAuth: true });
    const component = shallow(<Dashboard />);
    expect(useEffect).toHaveBeenCalledTimes(3);
    useEffect.mock.calls[0][0]();
    expect(navigate).toHaveBeenCalledTimes(0);
  });
  it("shows one card per portfolio", () => {
    mockSelector({
      hasAuth: true,
      accountEndpoint: { isFilled: true },
      portfolios: {
        isFilled: true,
        success: true,
        data: {
          results: [
            {
              id: "p1",
              name: "Main",
              available_cash: "10",
              position_value: "20",
              total_value: "30",
            },
          ],
        },
      },
    });
    const component = shallow(<Dashboard />);
    expect(component.find("PortfolioCard").length).toEqual(1);
    expect(
      component.find("PortfolioCard").at(0).props().portfolio.name,
    ).toEqual("Main");
  });
  it("loads portfolios after sign-in", () => {
    mockSelector({ hasAuth: true, accountEndpoint: { isFilled: true } });
    shallow(<Dashboard />);
    expect(useEffect).toHaveBeenCalledTimes(3);
    useEffect.mock.calls[2][0]();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.portfolios.list/fetchPage",
      payload: { page: 1 },
    });
  });
  it("requires account on mount", () => {
    const component = shallow(<Dashboard />);
    expect(useEffect).toHaveBeenCalledTimes(3);
    useEffect.mock.calls[1][0]();
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenLastCalledWith({
      type: "account.requireAccount",
    });
  });
});
