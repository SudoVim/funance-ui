export type FundLink = {
  id: string;
  name: string;
  href: string;
};

export function fundDashboardPath(portfolioId: string, fundId: string) {
  return `/app/portfolios/${encodeURIComponent(portfolioId)}/funds/${encodeURIComponent(fundId)}`;
}
