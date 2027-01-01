# Shopping list

Living document for the Funance UI page that turns the active portfolio version into a brokerage checklist. Update this file whenever a requirement changes.

The old This week page could copy a tab-separated list of fund rows. That copy step left the week wizard on purpose. This page is the later shopping list.

## What this page is

A checklist of whole-share buys and sells for one portfolio. Michael works the list at the brokerage, checks a row when the order is placed, and can uncheck it if he needs to.

The page is `/app/portfolios/:portfolioId/shopping-list`. Each dashboard portfolio card links here from the heading row beside Active version. The active portfolio version page links here as well. Crumbs return to Portfolios and, when an active version exists, to that version.

## Purpose and assumptions

These are the claims this page relies on. Challenge them here if the product meaning changes.

Purpose: show the trades that move the live brokerage holdings toward the active version's fund budgets, in an order Michael can execute, and remember which rows he has already done.

Assumptions:

- The list is netted per ticker across the active funds. One ticker is one sell row or one buy row, not one row per fund. When more than one fund contributes, the row names those funds.
- Sells come first. The page lists the Sells section before Buys, even if the API returns the items in another order. Michael raises cash before he spends it.
- Share counts are whole shares, rounded toward zero. The page shows the integer `shares` from the API. It does not invent a fractional order.
- The default minimum threshold is `$200`. A trade whose budget gap is below that threshold stays off the list. The gap is the absolute value of `budget_delta`, not the rounded estimated amount. The threshold is editable. Changing it refetches `GET /api/v1/portfolios/{id}/shopping_list/?threshold=&as_of=` after a short pause (`as_of` is the local calendar day fixed for that visit, usually unchanged while Michael edits the threshold), so typing `250` does not fire a request for `2`, then `25`, then `250`. An empty, negative, or non-numeric threshold stays on the last valid list and shows a field error.
- Close-out is the exception to that threshold. An active allocation whose budget is 0 still appears as a sell of the held shares, even when the budget gap is under `$200`. Those rows show a Close out badge.
- Share counts and dollar amounts are clamped so they stay non-negative. The page displays the API figures and does not show a negative share quantity.
- Checks are stored on the server. A check is keyed by the active portfolio version, the ticker, and the side. `PUT /api/v1/portfolios/{id}/shopping_list/checks/` writes `{portfolio_version, ticker, side, checked}`. A later visit to the same active version still shows those checks.
- Checking a row updates the page immediately. If the save fails, the checkbox returns to the last saved value and the page shows the error.
- A row's checkbox stays disabled while that row's save is in flight. Each save also carries a sequence number, and only the latest in-flight save for that ticker and side can settle the row. Two overlapping PUTs for the same row can finish out of order, and an older response would otherwise undo the later check. Leaving the page drops local check overrides so a later visit starts from the server.
- The save error stays until a later save succeeds, the user dismisses it, or the page is left. An older failed save does not keep showing after a later save succeeds.
- If a threshold refetch fails, the page keeps the last successful list and shows that refresh error.
- Checked rows stay on the list, struck through and dimmed, so a finished trade can be unchecked.
- A ticker with no current price is omitted from the trades and listed in `skipped_no_price`. The page shows a notice naming those tickers.
- No active version means there is no working plan to shop. The page says so and does not offer checks.
- A **locked** active version (`committed_at` set) still has a shopping list, but checkboxes stay disabled until Michael creates a new version with `committed_at = null`. The page loads the active version retrieve to apply the same `versionPlanningEditable()` rule as the portfolio version page. Until that retrieve succeeds, checks stay disabled (fail-closed, not a lock bypass).
- The shopping list does not place a brokerage order. Apply on the fund version page still only rewrites allocation shares.

## Data

| Request                                                        | What it is for                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/portfolios/{id}/shopping_list/?threshold=&as_of=` | Active version id, threshold (`trade_window_days` is 30), netted items, skipped tickers, and sell, buy, and net cash totals. The UI passes `as_of` as the user's local calendar day. Each item includes `trade_window_as_of`, `last_buy_on`, and `last_sell_on` for the same backward trade-window rules as fund-version planning (`holdings/trade_window.py`). Sell rows anchor the window on the Monday sale session derived from that `as_of`; buy rows use `as_of` directly. |
| `PUT /api/v1/portfolios/{id}/shopping_list/checks/`            | Save one check for the active version, ticker, and side.                                                                                                                                                                                                                                                                                                                                                                                                                         |

Each item carries the ticker, side, whole shares, estimated amount, current price, held quantity, target budget, current value, budget delta, close-out flag, checked flag, the funds that contribute, and optional recent-trade dates. When a ticker had a realized buy or sell in that row's window, the row shows the same compact **Recent trade** badge as fund-version planning pages (dotted label, informational only).

## Page layout

Use the existing dashboard language: Figure cards, crumbs, and a phone tap target of about 44px.

Lead with progress, such as `3 of 7 done`, then Total sells, Total buys, and Net cash delta. The minimum threshold sits beside that progress and compares against the absolute budget gap. Then the skipped-price notice when there is one. Then Sells, with a count and subtotal, then Buys.

Desktop rows stay on one line: checkbox, ticker and badges, share action, estimated amount, and the price, held, budget, and fund context. A phone stacks that same row as a card. The page does not use a horizontal scroll.

While the first load has not succeeded, the page shows skeleton cards. An empty list says that no trades meet the threshold.

## Later

- Fund adjustments still need their own page. `FundAdjustments.tsx` is the leftover component.
