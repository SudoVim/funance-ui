# Ticker dashboard (`/app/portfolios/:portfolioId/funds/:fundId/tickers/:symbol`)

Scope page for one fund ticker: market value and cost basis from portfolio-version snapshots, annualized return for shares still held in the fund, lifetime brokerage activity aggregates, a collapsible **Brokerage activity** section for the active portfolio version window (`docs/version-activity.md`), and a stacked value chart (no allocation bar).

## Summary row

| Figure | Source |
| ------ | ------ |
| Market value, cost basis, unrealized gain/return | `portfolio_versions` list (same as fund dashboard), scoped to fund + ticker |
| Held (brokerage shares) | For each portfolio-linked holding account, `GET /api/v1/holding_account_positions/?open=true&holding_account=…` (all pages), then sum `quantity` for the ticker |
| Annualized return | `GET …/tickers/:symbol/interest` |
| Purchases, proceeds, … | `GET …/tickers/:symbol/activity` |

Brokerage **Held** is share count in the brokerage accounts, not fund allocation units. Fund-version pages show per-position `position_shares` on the planning row; this dashboard totals live open positions across the portfolio’s accounts.