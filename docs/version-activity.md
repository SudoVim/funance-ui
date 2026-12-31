# Portfolio version brokerage activity

Living note for structured ledger rows on portfolio version, fund version, allocation, and dashboard fund/ticker pages.

## Purpose

Fund managers reviewing a period want a **trade blotter** (buys and sells), **FIFO sale lots** (proceeds and realized gain per lot), and **cash generations** (dividends and similar) for the same calendar window as the portfolio version—not prose parsed from `version_summary`.

The UI loads `GET /api/v1/portfolio_versions/{id}/activity/` (funance #169). Optional query `fund` narrows all three arrays to tickers allocated on that fund. Optional `ticker` narrows further on the server; the fund version page filters client-side from one `fund=` fetch so allocation rows do not N+1.

Analysis surfaces (fund and ticker dashboards, confidence page, fund-version **Recent activity** on allocation rows) use `GET /api/v1/portfolios/{id}/recent_activity/?fund=&ticker=&as_of=` (funance #177). That window is the backward **30 calendar days** through `as_of` (local today, or the Monday sale session when a position on the fund version is a planned sell). It does not require an active portfolio version.

## Assumptions

- **Version window:** `window_start` through `window_end` (inclusive calendar dates). Active versions without `ended_at` use `window_end` through today on the server. Display uses these fields, not `started_at` / `ended_at` offsets. Inactive versions with no `ended_at` may return `window_end: null`; the panel shows an open-ended label instead of “through today”.
- **Recent window:** `window_start`, `window_end`, and `trade_window_days` from the recent-activity response; copy labels the range as **Last 30 days**.
- **Complementary views:** A sell may appear in `actions` and as one or more `sales` lots. They are not summed together in the UI.
- **Decimals:** API amounts are strings; the UI uses existing `money()` formatting.
- **Prose summary:** Closed versions still show `version_summary`; this panel does not parse or replace it.
- **Sale / dividend revenue figures** on the portfolio version page remain portfolio-wide totals from `PortfolioVersionSerializer`; activity rows are line items.

## Surfaces

**Version window** surfaces use a collapsible **Brokerage activity** accordion (`VersionActivityPanel`), closed until opened. The panel requests activity on first expand. After a successful load with no rows, the body shows **No activity in this window**.

**Last 30 days** surfaces use `RecentActivityPanel` (same accordion title **Brokerage activity** on dashboards and confidence) or **Recent activity** on fund-version allocation rows (`AllocationRecentActivity`). Those panels load on first expand except allocation rows, which prefetch one `recent_activity` fetch per fund version page (`fund=` only) and slice per ticker. Empty recent scopes show **No activity in the last 30 days**.

| Surface            | Component                    | Fetch                                                                                                  |
| ------------------ | ---------------------------- | ------------------------------------------------------------------------------------------------------ |
| Portfolio version  | `VersionActivityPanel`       | `versionActivity.request({ versionId, fund? })`; fund dropdown                                         |
| Fund dashboard     | `RecentActivityPanel`        | `recentActivity.request({ portfolioId, fund, as_of: local today })`                                    |
| Ticker dashboard   | `RecentActivityPanel`        | `recentActivity.request({ portfolioId, fund, ticker, as_of: local today })`                            |
| Fund version blotter | `VersionActivityPanel`     | This version, `fund=` this fund                                                                        |
| Allocation row     | `AllocationRecentActivity`   | Parent `recentActivity.request({ portfolioId, fund, as_of })` once; per-ticker slice via `activityForTicker` |
| Confidence         | `RecentActivityPanel`        | `recentActivity.request` with same `as_of` as the trade-window badge                                 |

Fund and ticker dashboards split summary figures into **Holding** and **Lifetime** bands; see `docs/ticker-dashboard.md`.

Mobile (`xs`): accordion sections. Desktop column headers hide below `sm`, and each stacked value uses the same header term (`Symbol`, `Date`, `Event`, `Amount`, `Cost basis`, and the matching trade and sale headers). `Funds` stays a labeled line on every width. From `sm` through `md`, Trades, Sales, and Generations stack as full-width tables. From `lg` up they sit in three columns; each column scrolls horizontally when the card is narrower than the table needs. Lists cap at five rows per section with **Show all**. Ticker-scoped panels use the compact layout (no ticker column).
