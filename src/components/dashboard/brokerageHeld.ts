import { Position } from "features/week/types";

/** Sum live brokerage quantity for one ticker across portfolio-linked accounts. */
export function sumBrokerageHeld(
  positions: Position[],
  holdingAccountIds: readonly string[],
  tickerSymbol: string,
): number {
  const accounts = new Set(holdingAccountIds);
  let total = 0;
  for (const position of positions) {
    if (!accounts.has(position.holding_account)) {
      continue;
    }
    if (position.ticker_symbol !== tickerSymbol) {
      continue;
    }
    if (position.quantity == null || position.quantity === "") {
      continue;
    }
    const quantity = Number(position.quantity);
    if (!Number.isNaN(quantity)) {
      total += quantity;
    }
  }
  return total;
}

export function formatBrokerageHeldQuantity(total: number): string {
  return total.toLocaleString(undefined, { maximumFractionDigits: 8 });
}
