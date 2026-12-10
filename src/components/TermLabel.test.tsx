import React from "react";
import { describe, expect, it } from "vitest";
import { shallow } from "test/shallow";
import { TermLabel } from "./TermLabel";

describe("term label", () => {
  it("explains the word on hover and focus", () => {
    const component = shallow(
      <TermLabel hint="Cash that is not invested.">Cash</TermLabel>,
    );
    expect(component.find("Tooltip").at(0).props().title).toEqual(
      "Cash that is not invested.",
    );
    expect(component.find("Box").at(0).props().tabIndex).toEqual(0);
    expect(component.find("Box").at(0).props().children).toEqual("Cash");
  });
});
