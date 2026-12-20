export function portfolioVersionsPath(portfolioId: string) {
  return `/app/portfolios/${encodeURIComponent(portfolioId)}/versions`;
}

export function portfolioVersionPath(portfolioId: string, versionId: string) {
  return `${portfolioVersionsPath(portfolioId)}/${encodeURIComponent(versionId)}`;
}
