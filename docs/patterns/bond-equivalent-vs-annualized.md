---
schema: 1
id: bond-equivalent-vs-annualized
title: Bond equivalent yield vs annualized return
non_obvious: true
status: proposed
verified_by: ""
verified_at: ""
areas:
  - src/components/dashboard
  - src/components/terms.ts
  - src/components/week/format.ts
---

## Pattern

Two different rates are easy to swap:

1. `sale_interest` — a semiannual bond-equivalent yield fraction, not dollars. The cards and the weekly chart call it bond equivalent yield. `percent()` expects that fraction (`0.01` renders as `1.00%`).
2. `available_interest` — the value-weighted annualized gain of lots still held, marked to today's price, from `GET /portfolios/{id}/available_interest/`. The UI label is annualized return; the API field name stays `available_interest`.

Realized profit is sale gains plus dividends, interest, and other income. It is not a change in market value. Realized profit, the best and worst weeks, and the bond equivalent yield stay on the portfolio.

A fund page shows that fund's market value, annualized return, and lifetime purchases, proceeds, net invested, realized gain, bond equivalent yield, and dividends. Net invested is purchase dollars minus the dollars recorded on sales, not the cost basis of shares still held. Dividend return is dividend revenue divided by net invested. Total profit is realized gain plus dividend revenue.

A ticker page uses `GET /portfolios/{id}/funds/{fund_id}/tickers/{symbol}/activity/` and `.../available_interest/` for that same row of figures.

Cost basis is what was paid for the shares behind Market value. Unrealized gain is market value minus that cost. Unrealized return is that gain divided by cost basis, and it is blank when the cost basis is zero.

## Seen in

Dashboard figures, `terms.ts` tooltips, and week formatting helpers.

## Do / Don't

- Do: pass `sale_interest` through `percent()` as a fraction.
- Don't: treat `sale_interest` as dollars or as annualized return.
- Do: keep the `available_interest` API field name in clients even when the label says annualized return.
- Don't: relabel realized profit as a mark-to-market change.
