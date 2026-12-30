import { Allocation, FundVersion, VersionFund } from "features/week/types";

export function allocationTickerKey(
  allocations: Array<{ ticker: string }> | undefined,
): string {
  return (allocations ?? []).map((item) => item.ticker).join("\n");
}

export function overlayAllocations(
  allocations: Allocation[],
  saved: Record<string, Allocation>,
): Allocation[] {
  if (Object.keys(saved).length === 0) {
    return allocations;
  }
  return allocations.map((item) =>
    saved[item.id] ? { ...item, ...saved[item.id] } : item,
  );
}

export function overlayFundVersions(
  funds: FundVersion[],
  saved: Record<string, FundVersion>,
): FundVersion[] {
  if (Object.keys(saved).length === 0) {
    return funds;
  }
  return funds.map((item) => (saved[item.id] ? saved[item.id] : item));
}

export function overlayNestedFunds(
  funds: VersionFund[],
  saved: Record<string, FundVersion>,
): VersionFund[] {
  if (Object.keys(saved).length === 0) {
    return funds;
  }
  return funds.map((fund) => {
    const extra = saved[fund.id];
    if (!extra) {
      return fund;
    }
    return {
      ...fund,
      portfolio_shares: extra.portfolio_shares,
      version_action: extra.version_action,
      modify_shares: extra.modify_shares,
      start_value: extra.start_value ?? fund.start_value,
      end_value: extra.end_value ?? fund.end_value,
      position_value: extra.position_value ?? fund.position_value,
      budget: extra.budget ?? fund.budget,
      budget_delta: extra.budget_delta ?? fund.budget_delta,
      suggested_portfolio_shares:
        extra.suggested_portfolio_shares ?? fund.suggested_portfolio_shares,
      suggested_portfolio_change:
        extra.suggested_portfolio_change ?? fund.suggested_portfolio_change,
      confidence_percentage:
        extra.confidence_percentage ?? fund.confidence_percentage,
      previous_confidence_percentage:
        extra.previous_confidence_percentage ??
        fund.previous_confidence_percentage,
    };
  });
}

export function dropRemovedAllocations(
  fund: FundVersion,
  removed: Record<string, Allocation>,
): FundVersion {
  const ids = Object.keys(removed);
  if (ids.length === 0) {
    return fund;
  }
  const kept = fund.allocations.filter((item) => !removed[item.id]);
  if (kept.length === fund.allocations.length) {
    return fund;
  }
  const returned = fund.allocations
    .filter((item) => removed[item.id])
    .reduce((sum, item) => sum + item.shares, 0);
  return {
    ...fund,
    remaining_shares:
      fund.remaining_shares == null
        ? fund.remaining_shares
        : fund.remaining_shares + returned,
    allocations: kept,
  };
}

export function overlayFundAllocation(
  fund: FundVersion,
  saved: Allocation | null,
): FundVersion {
  if (!saved) {
    return fund;
  }
  const allocations = fund.allocations.map((item) =>
    item.id === saved.id ? { ...item, ...saved } : item,
  );
  if (allocations.every((item, index) => item === fund.allocations[index])) {
    return fund;
  }
  return { ...fund, allocations };
}
