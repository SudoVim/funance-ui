---
schema: 1
id: portfolio-value-from-versions
title: Chart value from portfolio-version snapshots
non_obvious: true
status: proposed
verified_by: ""
verified_at: ""
areas:
  - src/components/dashboard/valueHistory.ts
  - src/components/dashboard/ValueChart.tsx
  - src/components/dashboard/scope.tsx
  - src/components/dashboard/range.ts
---

## Pattern

Portfolio value is not a daily mark. `portfolioValuePoints` builds the series from portfolio-version snapshots:

- `start_value` / `start_cash` at `started_at`
- `end_value` / `end_cash` at `ended_at`
- active version only: a today point of `current_value` + `current_cash`, with each fund's live `position_value`

Same calendar day collapses; a later priority wins. Do not use live `position_value` for a past date.

The chart stacks each fund and cash from zero so the bands add up to the total. A leftover gap becomes an Other band. Ranges are 1M, 3M, YTD, 1Y, 2Y, 5Y, and All. The default is 1Y, stored as the `range` query on the portfolio, fund, and ticker pages. Each window carries the previous snapshot forward to the window start. Links between those pages keep the selected range.

Weekly realized profit, the best and worst weeks, the weekly yield, and the weekly chart use weeks inside that window. Cash, market value, total value, cost basis, unrealized gain, annualized return, and the allocation are the latest snapshot. Fund and ticker purchases, proceeds, and the other activity figures stay all-history totals.

Ticker bands use each allocation's `start_value`, `end_value`, and live `position_value` from the portfolio-version payload. A fund with no allocation values stays one band. The portfolio chart does not expand those allocations.

On the fund dashboard, allocation-bar ticker labels show optional integer `shares` (fund allocation units) when the portfolio-version payload includes them on nested `fund_versions[].allocations[]`. When `shares` is absent, the label stays name and percent only.

## Seen in

`valueHistory.ts` (`portfolioValuePoints`, `valueLayers`, `fundSeries`, `tickerSeries`), `ValueChart.tsx`, shared scope layout in `scope.tsx`, and `range.ts` for the query param.

## Do / Don't

- Do: build history from version start/end points, and from live values only for the active version's today point.
- Don't: invent daily closes from live `position_value` for past dates.
- Do: preserve `range` when linking between portfolio, fund, and ticker pages.
- Don't: filter lifetime purchases, proceeds, or other activity figures by the chart window.
