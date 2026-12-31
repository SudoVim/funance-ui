# Ticker dashboard (`/app/portfolios/:portfolioId/funds/:fundId/tickers/:symbol`)

Scope page for one fund ticker: **Holding** and **Lifetime** figure bands from portfolio-version snapshots and lifetime aggregates, a collapsible **Brokerage activity** section for the last 30 days (`docs/version-activity.md`), and a stacked value chart (no allocation bar).

## Summary bands

**Holding:** Market value, cost basis, unrealized gain/return, annualized return on shares still held in the fund, and brokerage **Held** share count.

**Lifetime:** Purchases, proceeds, net invested, realized gain, bond equivalent yield, dividends, dividend return, and total profit from `GET …/tickers/:symbol/activity`.

| Figure | Source |
| ------ | ------ |
| Market value, cost basis, unrealized gain/return | `portfolio_versions` list (same as fund dashboard), scoped to fund + ticker |
| Held (brokerage shares) | When the active portfolio version’s nested allocation includes `position_shares`, use that integer. Otherwise, for each portfolio-linked holding account, `GET /api/v1/holding_account_positions/?open=true&holding_account=…` (all pages), then sum `quantity` for the ticker |
| Annualized return | `GET …/tickers/:symbol/interest` |
| Purchases, proceeds, … | `GET …/tickers/:symbol/activity` |
| Brokerage activity accordion | `GET /api/v1/portfolios/{id}/recent_activity/?fund=&ticker=&as_of=` with local today as `as_of` |

Brokerage **Held** is share count in the brokerage accounts, not fund allocation units (`shares` on the same nest). Prefer nested `position_shares` from `portfolio_versions` when the API provides a non-null integer; treat a missing field or JSON `null` as absent and use the open-position fallback.

Nested **Held** is an integer: funance sums brokerage `quantity` and truncates with `int(sum(…))`, the same shape as `position_shares` on fund-version allocation rows. The fallback saga sums raw decimal quantities per account and may show up to eight fraction digits. This page does not mix the two formats—when the nest is present, **Held** shows the integer only.
