import { describe, expect, it } from "vitest";
import { createTheme } from "@mui/material/styles";
import { themeOptions } from "./theme";

describe("theme", () => {
  it("keeps desktop h3 size and scales the heading down on xs", () => {
    const theme = createTheme(themeOptions);
    const xsQuery = theme.breakpoints.down("sm");

    expect(theme.typography.h3.fontSize).toEqual("3rem");
    expect(theme.typography.h3.fontWeight).toEqual(400);
    expect(theme.typography.h3[xsQuery]).toEqual({ fontSize: "1.75rem" });
  });
});
