import {
  FundVersion,
  PortfolioVersion,
  VersionFund,
} from "features/week/types";

export const FUND_ACTIONS = [
  "FLOAT",
  "HOLD",
  "ADD",
  "HOLD_AND_ADD",
  "REMOVE",
  "HOLD_AND_REMOVE",
] as const;

export type VersionFundRow = VersionFund & {
  confidence_percentage?: string | null;
  suggested_portfolio_change_percent?: string | null;
  suggested_portfolio_change_value?: string | null;
};

export function calendarDay(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  return value.slice(0, 10);
}

export function versionCash(version: PortfolioVersion): string | null {
  if (version.active) {
    return version.current_cash;
  }
  return version.end_cash;
}

export function versionMarketValue(version: PortfolioVersion): string | null {
  if (version.active) {
    return version.current_value;
  }
  return version.end_value;
}

export function versionTotal(
  cash: string | null,
  market: string | null,
): number | null {
  if (cash == null || market == null || cash === "" || market === "") {
    return null;
  }
  const total = Number(cash) + Number(market);
  return Number.isNaN(total) ? null : total;
}

export function startTotal(version: PortfolioVersion): number | null {
  return versionTotal(version.start_cash, version.start_value);
}

export function fundCurrentValue(
  version: PortfolioVersion,
  fund: Pick<VersionFund, "position_value" | "end_value">,
): string | null {
  if (version.active) {
    return fund.position_value ?? null;
  }
  return fund.end_value ?? null;
}

export function moneyDelta(
  current: string | number | null | undefined,
  start: string | number | null | undefined,
): number | null {
  if (current == null || start == null || current === "" || start === "") {
    return null;
  }
  const delta = Number(current) - Number(start);
  return Number.isNaN(delta) ? null : delta;
}

export function mergeFundRows(
  nested: VersionFund[],
  listed: FundVersion[],
): VersionFundRow[] {
  const byId = new Map(listed.map((fund) => [fund.id, fund]));
  return nested.map((fund) => {
    const extra = byId.get(fund.id);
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
      suggested_portfolio_change_percent:
        extra.suggested_portfolio_change_percent ??
        fund.suggested_portfolio_change_percent,
      suggested_portfolio_change_value:
        extra.suggested_portfolio_change_value ??
        fund.suggested_portfolio_change_value,
    };
  });
}

export function pickOpenVersion(
  versions: PortfolioVersion[],
): PortfolioVersion | undefined {
  return versions.find((version) => version.active) ?? versions[0];
}

export function versionLabel(version: PortfolioVersion): string {
  const day = calendarDay(version.started_at) ?? version.id;
  return `${version.active ? "Active" : "Closed"} ${day}`;
}
