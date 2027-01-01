import { FundTemplate } from "features/week/types";

export function templateForDerivedFund(
  templates: FundTemplate[] | undefined,
  fundId: string,
): FundTemplate | undefined {
  return (templates ?? []).find((row) => row.derived_fund === fundId);
}

export function sourceFundLabel(
  template: FundTemplate,
  fundNames: Map<string, string>,
  holdingsSnapshotName?: string | null,
): string {
  if (template.source_type === "internal_fund" && template.source_fund) {
    return fundNames.get(template.source_fund) ?? template.source_fund;
  }
  if (template.source_type === "external_snapshot") {
    if (holdingsSnapshotName) {
      return holdingsSnapshotName;
    }
    if (template.holdings_snapshot) {
      return template.holdings_snapshot;
    }
  }
  return "—";
}
