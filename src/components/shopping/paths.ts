export function shoppingListPath(portfolioId: string) {
  return `/app/portfolios/${encodeURIComponent(portfolioId)}/shopping-list`;
}
