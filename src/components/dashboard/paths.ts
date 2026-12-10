import { ValueRange } from "./valueHistory";

export type FundLink = {
  id: string;
  name: string;
  href: string;
};

export function fundDashboardPath(portfolioId: string, fundId: string) {
  return `/app/portfolios/${encodeURIComponent(portfolioId)}/funds/${encodeURIComponent(fundId)}`;
}

export function tickerDashboardPath(
  portfolioId: string,
  fundId: string,
  symbol: string,
) {
  return `${fundDashboardPath(portfolioId, fundId)}/tickers/${encodeURIComponent(symbol)}`;
}

export function withRange(path: string, range: ValueRange) {
  const pathname = path.split(/[?#]/)[0];
  if (range === "1y") {
    return pathname;
  }
  return `${pathname}?range=${range}`;
}
