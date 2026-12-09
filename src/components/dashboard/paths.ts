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
