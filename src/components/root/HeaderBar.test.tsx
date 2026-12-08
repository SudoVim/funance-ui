import React from "react";
import { describe, expect, it, vi } from "vitest";
import { useSelector } from "react-redux";
import { Link as RouterLink } from "react-router";
import { shallow } from "test/shallow";
import { HeaderBar } from "./HeaderBar";

vi.mock("react-redux", () => {
  return {
    useSelector: vi.fn(),
  };
});

describe("header", () => {
  it("links Funance back to the home page", () => {
    useSelector.mockReturnValue(true);
    const component = shallow(<HeaderBar />);
    const boxes = component.find("Box");
    let brand: ReturnType<typeof boxes.at> | undefined;
    for (let index = 0; index < boxes.length; index += 1) {
      if (boxes.at(index).props().children === "Funance") {
        brand = boxes.at(index);
      }
    }
    expect(brand?.props().component).toBe(RouterLink);
    expect(brand?.props().to).toEqual("/app");
  });
});
