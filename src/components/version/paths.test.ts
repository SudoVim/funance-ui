import { describe, expect, it } from "vitest";
import {
  fundVersionPath,
  portfolioVersionPath,
  portfolioVersionsPath,
} from "./paths";

describe("portfolio version paths", () => {
  it("builds the versions list and one version", () => {
    expect(portfolioVersionsPath("p1")).toEqual("/app/portfolios/p1/versions");
    expect(portfolioVersionPath("p1", "v1")).toEqual(
      "/app/portfolios/p1/versions/v1",
    );
    expect(fundVersionPath("p1", "v1", "fv1")).toEqual(
      "/app/portfolios/p1/versions/v1/funds/fv1",
    );
  });
});
