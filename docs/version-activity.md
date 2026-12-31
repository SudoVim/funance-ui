# Portfolio version brokerage activity

Living note for structured ledger rows on portfolio and fund version pages.

## Purpose

Fund managers reviewing a period want a **trade blotter** (buys and sells), **FIFO sale lots** (proceeds and realized gain per lot), and **cash generations** (dividends and similar) for the same calendar window as the portfolio version—not prose parsed from `version_summary`.

The UI loads `GET /api/v1/portfolio_versions/{id}/activity/` (funance #169). Optional query `fund` narrows all three arrays to tickers allocated on that fund. Optional `ticker` narrows further on the server; the fund version page filters client-side from one `fund=` fetch so allocation rows do not N+1.

## Assumptions

- **Window:** `window_start` through `window_end` (inclusive calendar dates). Active versions without `ended_at` use `window_end` through today on the server. Display uses these fields, not `started_at` / `ended_at` offsets. Inactive versions with no `ended_at` may return `window_end: null`; the panel shows an open-ended label instead of “through today”.
- **Complementary views:** A sell may appear in `actions` and as one or more `sales` lots. They are not summed together in the UI.
- **Decimals:** API amounts are strings; the UI uses existing `money()` formatting.
- **Prose summary:** Closed versions still show `version_summary`; this panel does not parse or replace it.
- **Sale / dividend revenue figures** on the portfolio version page remain portfolio-wide totals from `PortfolioVersionSerializer`; activity rows are line items.

## Surfaces

| Surface           | Component                  | Fetch                                                                                                |
| ----------------- | -------------------------- | ---------------------------------------------------------------------------------------------------- |
| Portfolio version | `VersionActivityPanel`     | `versionActivity.request({ versionId, fund? })`                                                      |
| Fund version row  | `AllocationRecentActivity` | Parent `versionActivity.request({ versionId, fund })` once; per-ticker slice via `activityForTicker` |

Mobile (`xs`): accordion sections. Desktop column headers hide below `sm`, and each stacked value uses the same header term (`Symbol`, `Date`, `Event`, `Amount`, `Cost basis`, and the matching trade and sale headers). `Funds` stays a labeled line on every width. From `sm` through `md`, Trades, Sales, and Generations stack as full-width tables. From `lg` up they sit in three columns; each column scrolls horizontally when the card is narrower than the table needs. Lists cap at five rows per section with **Show all**.
