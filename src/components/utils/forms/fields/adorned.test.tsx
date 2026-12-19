import React from "react";
import { describe, expect, it, vi } from "vitest";
import { shallow } from "test/shallow";
import { OutlinedInput } from "@mui/material";

import { AdornedField } from "./adorned";

describe("AdornedField", () => {
  it("asks phones for a decimal keypad", () => {
    const component = shallow(
      <AdornedField
        id="shares"
        label="Total Shares"
        adornment="#"
        value="1000"
        onChange={vi.fn()}
      />,
    );
    expect(component.find(OutlinedInput).props().inputProps).toEqual({
      inputMode: "decimal",
    });
  });
});
