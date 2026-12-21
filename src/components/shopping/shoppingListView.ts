import { Endpoint, IndirectEndpoint } from "features/api/endpoint";
import {
  ShoppingList,
  ShoppingListCheck,
  ShoppingListItem,
  ShoppingListSide,
} from "features/week/types";

export const DEFAULT_THRESHOLD = "200";

export type CheckOverrides = Record<string, boolean>;
export type CheckInFlight = Record<string, boolean>;

export function shoppingItemKey(
  item: Pick<ShoppingListItem, "ticker" | "side">,
) {
  return `${item.ticker}:${item.side}`;
}

export function parseThreshold(value: string): string | null {
  const trimmed = value.trim().replace(/^\$/, "");
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }
  return trimmed;
}

export function shareActionLabel(side: ShoppingListSide, shares: number) {
  const verb = side === "SELL" ? "Sell" : "Buy";
  const unit = shares === 1 ? "share" : "shares";
  return `${verb} ${shares} ${unit}`;
}

export function formatHeldQuantity(value: string | null | undefined) {
  if (value == null || value === "") {
    return "—";
  }
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return value;
  }
  return parsed.toLocaleString(undefined, { maximumFractionDigits: 8 });
}

export function fundNames(item: ShoppingListItem) {
  return item.funds.map((fund) => fund.fund_name).join(", ");
}

export function overlayChecks(
  items: ShoppingListItem[],
  overrides: CheckOverrides,
): ShoppingListItem[] {
  return items.map((item) => {
    const key = shoppingItemKey(item);
    if (!(key in overrides)) {
      return item;
    }
    return { ...item, checked: overrides[key] };
  });
}

export function splitShoppingItems(items: ShoppingListItem[]) {
  return {
    sells: items.filter((item) => item.side === "SELL"),
    buys: items.filter((item) => item.side === "BUY"),
  };
}

export function progressLabel(items: ShoppingListItem[]) {
  const done = items.filter((item) => item.checked).length;
  return `${done} of ${items.length} done`;
}

export function sectionSubtotal(items: ShoppingListItem[]) {
  return items.reduce(
    (total, item) => total + Number(item.estimated_amount || 0),
    0,
  );
}

export function skippedTickerNotice(
  skipped: ShoppingList["skipped_no_price"],
): string | null {
  if (skipped.length === 0) {
    return null;
  }
  const tickers = skipped.map((row) => row.ticker).join(", ");
  if (skipped.length === 1) {
    return `${tickers} was skipped because it has no current price.`;
  }
  return `${tickers} were skipped because they have no current price.`;
}

type CheckEndpoint = Endpoint<ShoppingListCheck>;

export function settleCheckOverrides({
  overrides,
  inFlight,
  checks,
  portfolioId,
}: {
  overrides: CheckOverrides;
  inFlight: CheckInFlight;
  checks: IndirectEndpoint<ShoppingListCheck>;
  portfolioId: string;
}): {
  overrides: CheckOverrides;
  inFlight: CheckInFlight;
  failed: CheckEndpoint | null;
} {
  let nextOverrides = overrides;
  let nextInFlight = inFlight;
  let failed: CheckEndpoint | null = null;
  let changed = false;

  for (const key of Object.keys(inFlight)) {
    const endpoint = checks[`${portfolioId}:${key}`];
    if (!endpoint?.isFilled) {
      continue;
    }
    if (!changed) {
      nextOverrides = { ...overrides };
      nextInFlight = { ...inFlight };
      changed = true;
    }
    delete nextInFlight[key];
    if (!endpoint.success) {
      delete nextOverrides[key];
      failed = endpoint;
    }
  }

  return { overrides: nextOverrides, inFlight: nextInFlight, failed };
}

export function latestFailedCheck(
  checks: IndirectEndpoint<ShoppingListCheck>,
): CheckEndpoint | null {
  for (const endpoint of Object.values(checks)) {
    if (endpoint.isFilled && !endpoint.success) {
      return endpoint;
    }
  }
  return null;
}
