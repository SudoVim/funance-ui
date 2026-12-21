# Fund version view

Living document for the Funance UI page that shows one fund version. Update this file whenever a requirement changes. It starts as the shared picture of the page and later is the documentation for the functionality.

The Django admin change page is the current working tool. It is practical and complete enough to edit a fund version, and it is a poor design to copy. This note inventories the facts and actions that page exposes, then describes the Funance UI layout that does the same jobs more clearly.

The portfolio version page is `docs/portfolio-version-view.md`. That page plans each fund's portfolio shares. This page plans that fund's positions.

## What this page is

A view of one `FundVersion`, replacing the Django admin change page (`FundVersionAdmin` in `~/projects/funance/funds/admin.py`).

A fund version belongs to one portfolio version. The active fund version is the working plan for that fund while the portfolio version is open. A closed fund version is history.

Shares on this page are two different counts. Fund `portfolio_shares` and allocation `shares` are allocation units. Allocation `modify_shares` and `position_shares` are brokerage shares.

## Two action vocabularies

A fund and a position do not share one action list. Mixing the names is the usual mistake.

**Fund `version_action`** plans a change to that fund's `portfolio_shares`: `FLOAT`, `HOLD`, `ADD`, `HOLD_AND_ADD`, `REMOVE`, `HOLD_AND_REMOVE`. The portfolio version page edits that action. This page shows it.

**Position `version_action`** plans a trade on one ticker:

| Action                   | Planned trade                                                              | Changes fund `portfolio_shares` on apply |
| ------------------------ | -------------------------------------------------------------------------- | ---------------------------------------- |
| `FLOAT`                  | None. Apply skips the row.                                                 | No                                       |
| `HOLD`                   | Keep the position.                                                         | No                                       |
| `SELL_REALLOCATE_SHARES` | Sell `modify_shares` brokerage shares and keep the proceeds in the fund.   | No                                       |
| `SELL_REMOVE_SHARES`     | Sell `modify_shares` brokerage shares and take that value out of the fund. | Yes                                      |
| `BUY`                    | Buy `modify_shares` brokerage shares.                                      | Yes                                      |

`BUY` and `SELL_REMOVE_SHARES` still change `portfolio_shares` when the fund action is `HOLD`. Apply does not place the brokerage order. It rewrites allocation `shares`, and for those two actions it also rewrites fund `portfolio_shares`. Backend detail is `~/projects/funance/docs/funds.rst`.

`modify_shares` is used by `BUY`, `SELL_REMOVE_SHARES`, and `SELL_REALLOCATE_SHARES`. `HOLD` and `FLOAT` hide that field and keep the stored count.

## Active vs closed

**Active fund version** is the working plan:

- Current market value is live `position_value` on the fund and on each allocation.
- Each position can edit `version_action`, and `modify_shares` when the selected action uses it.
- Weekly, monthly, and quarterly confidence integers are shown. Each position links to the confidence page, which edits those integers.
- The last finished weekly, monthly, and quarterly range is shown beside those integers. The reading does not write confidence.
- Apply fund shares and apply position actions are available after the plan is saved.

**Closed fund version** is history:

- Current market value is the frozen `end_value` on the fund and on each allocation.
- Show the shares and actions as they were left. No editors and no apply.
- Confidence integers stay visible as the values stored on that version.
- Live range readings stay off a closed version. Those readings are today's market, not that week's plan.

The API still allows fund-version updates on a closed version. Allocation confidence writes on a closed fund version return 400. This UI does not offer those edits.

## Admin is a field inventory, not a layout

`FundVersionAdmin` currently stacks:

- Identity: fund, parent, portfolio version, active.
- Fund figures: budget, budget delta, share value, position value, rolled-up confidence, remaining shares, portfolio shares, version action, modify shares, suggested portfolio shares and change.
- Apply buttons: allocate from positions, reset portfolio to value, apply portfolio share action, apply version actions.
- Allocation inline: ticker, weekly/monthly/quarterly confidence, a range reading beside each cadence, rolled-up position confidence, position value and percent, allocation shares, budget, budget delta, budget delta shares, version action, modify shares.

The UI keeps the facts and the active-version position edits. It does not keep that stacked-table layout. Fund portfolio-share edits stay on the portfolio version page. Allocate-from-positions and reset-portfolio-to-value stay later admin jobs unless a later page needs them.

## Page layout

Use the existing dashboard language: Figure cards, dotted `TermLabel` hints, and statement labels from `src/components/terms.ts`.

The page has two jobs, chosen by whether the portfolio version is active:

**Active: this fund's plan.** Lead with the fund name, the version label, and a link back to the portfolio version. Then Start, Market value, Budget, Budget gap, and rolled-up Confidence. The fund action sits beside the fund name as a bordered pill, including the HOLD individual pill when a position is still `BUY` or `SELL_REMOVE_SHARES`. Then each position. Each position shows the ticker, the planned action, start, market value, budget, held brokerage shares, and the three confidence integers with their range readings. The ticker name links to that ticker's dashboard page. Positions are ordered by the largest absolute budget gap. Apply fund shares and apply position actions sit under the fund figures. Apply uses the saved plan and does not place a brokerage order.

**Closed: what this fund version did.** The same figures use frozen end values. Position actions are read-only pills. No apply.

Shared chrome: crumbs back to Portfolios and to the portfolio version. The fund name also links to that fund's dashboard page. The portfolio version page keeps the fund-name dashboard link and adds a Positions link to this page.

## Data

| Request                                                 | What it is for                                                                                                                                           |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/portfolio_versions/{id}/`                  | Active flag, dates, and nested allocation `start_value` and `end_value`.                                                                                 |
| `GET /api/v1/fund_versions/{id}/`                       | One fund version: confidence, actions, budgets, and nested allocations with the three confidence integers, position actions, and brokerage share counts. |
| `GET /api/v1/tickers/{symbol}/candles/?period=&limit=1` | Last finished range and break probabilities for one ticker and cadence. Active versions only.                                                            |

- Position edits use `PATCH /api/v1/fund_version_allocations/{id}/` with `version_action` and `modify_shares`. That save leaves the confidence integers unchanged. The page writes the patch response onto that position at once.
- Apply uses `POST /api/v1/fund_versions/{id}/apply_portfolio_share_action/` and `POST /api/v1/fund_versions/{id}/apply_version_actions/`.
- The page does not list `GET /api/v1/fund_versions/?portfolio_version=`. That list is slow, and retrieve already returns the one fund.

Closed allocation `position_value` stays live after the version closes. Closed market value comes from the nested portfolio-version allocation `end_value`.

Allocation confidence integers are 0 to 100. Do not pass them through `percent()`. Rolled-up fund `confidence_percentage` is a fraction, and `percent()` is the right formatter for that figure.

## Route and entry

- The page is `/app/portfolios/:portfolioId/versions/:versionId/funds/:fundVersionId`.
- Each fund row on the portfolio version page links to this page.
- The fund name on the portfolio version page still opens the fund dashboard.

## Out of scope for this first page

- Editing weekly, monthly, and quarterly confidence. That page is `docs/confidence-update.md`.
- Candlestick charts and the confidence trend. Those live on the confidence page.
- Shopping list.
- Allocate from positions, and reset portfolio to value.

## Purpose and assumptions for refresh and loading

Purpose: saving one position should feel instant. The page updates that allocation from the patch response, keeps the current fund version on screen, and does not flash `Loading fund version…`. Apply may refresh in the background. The first load may show skeleton cards.

Assumptions:

- `PATCH /api/v1/fund_version_allocations/{id}/` returns the saved allocation. The page merges that allocation into the current fund version immediately.
- A background retrieve may still run after a save or apply. Retrieve sets `isFilled` to false while it is in flight. The page keeps the last successful version and fund version for the current ids and continues to render them.
- Candle requests for range readings are keyed by the list of ticker symbols and whether the version is active. Saving or applying does not change that key when the tickers stay the same, so the page does not fire the three candle requests per position again.
- While the first retrieve has not succeeded, the page shows MUI `Skeleton` cards that follow the crumbs, fund figures, apply buttons, and position rows. Those cards go full width on a phone.
- Position figures, position sort order, and reset-to-value stay as they are.

## Later

- Confidence editing lives on `docs/confidence-update.md`.
- Shopping list.
- Optional API refusal of fund-version writes on a closed version.
- Putting range readings on the fund-version retrieve would drop the per-ticker candle requests.

## Ordered steps

1. Save this understanding document.
2. Settle route and entry, and record them here.
3. Load one fund version, including the allocation fields the page needs.
4. Closed fund version page.
5. Active fund version plan view.
6. Active position edits and apply.
7. Entry from the portfolio version page.
8. Later: confidence editing, shopping list, and the leftover admin apply jobs.
