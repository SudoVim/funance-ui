import { money } from "components/week/format";

export function toneForShareChange(
  change: number | null | undefined,
): "up" | "down" | "flat" {
  if (change == null || change === 0) {
    return "flat";
  }
  return change > 0 ? "up" : "down";
}

export function signedShareCount(change: number | null | undefined): string {
  if (change == null) {
    return "—";
  }
  if (change === 0) {
    return "0";
  }
  return `${change > 0 ? "+" : ""}${change}`;
}

export function suggestedPortfolioShareDetail(options: {
  suggested_portfolio_change: number | null | undefined;
  suggested_portfolio_change_value?: string | null;
}): string | undefined {
  const { suggested_portfolio_change, suggested_portfolio_change_value } =
    options;
  if (
    suggested_portfolio_change == null &&
    (suggested_portfolio_change_value == null ||
      suggested_portfolio_change_value === "")
  ) {
    return undefined;
  }
  const sharePart = signedShareCount(suggested_portfolio_change ?? null);
  const valuePart =
    suggested_portfolio_change_value == null ||
    suggested_portfolio_change_value === ""
      ? null
      : money(suggested_portfolio_change_value);
  if (valuePart == null) {
    return sharePart === "—" ? undefined : sharePart;
  }
  if (sharePart === "—") {
    return valuePart;
  }
  return `${sharePart} · ${valuePart}`;
}

export function suggestedFundShareDetail(
  suggested_change: string | null | undefined,
): string | undefined {
  if (suggested_change == null || suggested_change === "") {
    return undefined;
  }
  return money(suggested_change);
}
