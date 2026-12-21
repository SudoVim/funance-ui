import React from "react";
import { describe, expect, it } from "vitest";
import { shallow } from "test/shallow";
import {
  ConfidencePageSkeleton,
  FundVersionPageSkeleton,
  VersionPageSkeleton,
} from "./PageSkeletons";

describe("page skeletons", () => {
  it("renders version, fund version, and confidence skeleton cards", () => {
    expect(
      shallow(<VersionPageSkeleton />).find("Skeleton").length,
    ).toBeGreaterThan(0);
    expect(
      shallow(<FundVersionPageSkeleton />).find("Skeleton").length,
    ).toBeGreaterThan(0);
    expect(
      shallow(<ConfidencePageSkeleton />).find("Skeleton").length,
    ).toBeGreaterThan(0);
  });
});
