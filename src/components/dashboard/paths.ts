export function fundDashboardPath(portfolioId: string, fundId: string) {
  return `/app/portfolios/${encodeURIComponent(portfolioId)}/funds/${encodeURIComponent(fundId)}`;
}
