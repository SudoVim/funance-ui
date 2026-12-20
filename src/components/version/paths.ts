export function portfolioVersionsPath(portfolioId: string) {
  return `/app/portfolios/${encodeURIComponent(portfolioId)}/versions`;
}

export function portfolioVersionPath(portfolioId: string, versionId: string) {
  return `${portfolioVersionsPath(portfolioId)}/${encodeURIComponent(versionId)}`;
}

export function fundVersionPath(
  portfolioId: string,
  versionId: string,
  fundVersionId: string,
) {
  return `${portfolioVersionPath(portfolioId, versionId)}/funds/${encodeURIComponent(fundVersionId)}`;
}

export function allocationConfidencePath(
  portfolioId: string,
  versionId: string,
  fundVersionId: string,
  symbol: string,
) {
  return `${fundVersionPath(portfolioId, versionId, fundVersionId)}/tickers/${encodeURIComponent(symbol)}`;
}
