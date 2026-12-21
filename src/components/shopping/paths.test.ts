import { describe, expect, it } from "vitest";
import { shoppingListPath } from "./paths";

describe("shopping list path", () => {
  it("opens one portfolio shopping list", () => {
    expect(shoppingListPath("p1")).toEqual("/app/portfolios/p1/shopping-list");
  });
});
