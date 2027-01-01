import { describe, expect, it } from "vitest";
import { FundTemplate } from "features/week/types";
import { sourceFundLabel, templateForDerivedFund } from "./fundTemplateView";

const template = (partial: Partial<FundTemplate>): FundTemplate => ({
  id: "t1",
  name: "Model",
  derived_fund: "derived-1",
  source_type: "internal_fund",
  source_fund: "source-1",
  holdings_snapshot: null,
  weight_basis: "allocation",
  renormalize_mode: "proportional_100",
  target_invested_percent: 100,
  filter_rules: {},
  template_shift_percentage: 20,
  last_targets_synced_at: null,
  auto_sync_targets: false,
  ...partial,
});

describe("templateForDerivedFund", () => {
  it("returns the template row for the derived fund id", () => {
    const rows = [
      template({ derived_fund: "other" }),
      template({ id: "t2", derived_fund: "derived-1", name: "ETF sleeve" }),
    ];
    expect(templateForDerivedFund(rows, "derived-1")?.name).toBe("ETF sleeve");
  });
});

describe("sourceFundLabel", () => {
  it("uses fund names for internal sources", () => {
    const names = new Map([["source-1", "US Equity"]]);
    expect(
      sourceFundLabel(
        template({ source_type: "internal_fund", source_fund: "source-1" }),
        names,
      ),
    ).toBe("US Equity");
  });

  it("uses the holdings snapshot name for external sources", () => {
    expect(
      sourceFundLabel(
        template({
          source_type: "external_snapshot",
          source_fund: null,
          holdings_snapshot: "snap-1",
        }),
        new Map(),
        "QQQ weights",
      ),
    ).toBe("QQQ weights");
  });
});
