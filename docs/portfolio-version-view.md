# Portfolio version view

Living document for the Funance UI page that shows one portfolio version. Update this file whenever a requirement changes. It starts as the shared picture of the page and later is the documentation for the functionality.

The Django admin change page is the current working tool. It is practical and complete enough to edit a version, and it is a poor design to copy. This note inventories the facts and actions that page exposes, then describes the Funance UI layout that does the same jobs more clearly.

## What this page is

A view of one `PortfolioVersion`, replacing the Django admin change page (`PortfolioVersionAdmin` in `~/projects/funance/funds/portfolio/admin.py`).

A portfolio has one active version. `create_new_versions` opens a new active version, snapshots start cash and start value, and closes the previous version with end cash, end value, and `ended_at`. Closed versions keep `version_summary` prose. The active version leaves that field empty.

Shares on this page are allocation units, not brokerage quantities.

## Two action vocabularies

A fund and a position do not share one action list. Mixing the names is the usual mistake.

**Fund `version_action`** plans a change to that fund's `portfolio_shares`:

| Action            | Effect on portfolio shares                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `FLOAT`           | No change. Apply returns without writing.                                                                                |
| `HOLD`            | `reset_portfolio_to_value` first, then add 0. A leftover `modify_shares` does not add or remove shares after that reset. |
| `ADD`             | Add `modify_shares`.                                                                                                     |
| `HOLD_AND_ADD`    | `reset_portfolio_to_value` first, then add `modify_shares`.                                                              |
| `REMOVE`          | Subtract `modify_shares`.                                                                                                |
| `HOLD_AND_REMOVE` | `reset_portfolio_to_value` first, then subtract `modify_shares`.                                                         |

On this page, "the portfolio action" means this fund action. It is the pill beside the fund name.

**Position `version_action`** plans a trade on one ticker. The names are `FLOAT`, `HOLD`, `SELL_REALLOCATE_SHARES`, `SELL_REMOVE_SHARES`, and `BUY`. They are not `HOLD_AND_ADD` or `HOLD_AND_REMOVE`.

Apply does not place the brokerage order. It rewrites allocation `shares`, and for two of these actions it also rewrites fund `portfolio_shares`.

| Position action          | Planned trade                                                              | Changes fund `portfolio_shares` on apply |
| ------------------------ | -------------------------------------------------------------------------- | ---------------------------------------- |
| `FLOAT`                  | None. Apply skips the row.                                                 | No                                       |
| `HOLD`                   | Keep the position.                                                         | No                                       |
| `SELL_REALLOCATE_SHARES` | Sell `modify_shares` brokerage shares and keep the proceeds in the fund.   | No                                       |
| `SELL_REMOVE_SHARES`     | Sell `modify_shares` brokerage shares and take that value out of the fund. | Yes                                      |
| `BUY`                    | Buy `modify_shares` brokerage shares.                                      | Yes                                      |

`BUY` and `SELL_REMOVE_SHARES` still change `portfolio_shares` when the fund action is `HOLD`. That is why a HOLD pill can still mean the portfolio is being adjusted. Backend detail is `~/projects/funance/docs/funds.rst` and pattern `sell-remove-changes-portfolio-shares`.

Fund `modify_shares` counts portfolio allocation units. Position `modify_shares` counts brokerage shares.

## Active vs closed vs locked

The admin page is the same for both. The UI page is not.

**Active version** is the working plan:

- Current cash and current market value are live (`current_cash`, `current_value`).
- Each fund’s current value is live `position_value`.
- You can edit each fund row’s `portfolio_shares`, `version_action`, and `modify_shares`.
- Rolled-up fund confidence is shown, not edited.
- Apply buttons and per-ticker position actions wait for the fund version page. Per-ticker confidence edits live on the confidence page.

**Locked active version** (`committed_at` set) freezes that plan without starting the next version:

- The portfolio version page shows **Lock version** only while the active version is uncommitted. **Lock version** calls `POST /api/v1/portfolio_versions/{id}/commit/` (idempotent).
- The title and an outlined **Locked** chip show the state. `versionPlanningEditable()` in `versionView.ts` is the single rule: `active && committed_at == null`. The same helper drives fund rows, fund version apply and preview, allocation edits, confidence saves, and shopping-list check toggles.
- **Create new versions** on the week wizard still rolls forward; the new active version starts with `committed_at = null`.

**Closed version** is history:

- Current cash and current market value are the frozen end snapshot (`end_cash`, `end_value`). Fund current value is `end_value`, not live `position_value`.
- Show start versus end, plus the stored `version_summary`.
- Do not edit shares or actions, and do not apply.

The API still allows fund-version updates on a closed version. This UI does not offer those edits. Whether the API should reject them is a later backend question.

## Admin is a field inventory, not a layout

`PortfolioVersionAdmin` currently stacks:

- Identity: created, updated, portfolio, parent, active, started, ended, `version_summary`.
- Values table: Cash, Positions, Total, each with Start, Current, End, Change %, Change $.
- Fund values table: each fund’s Start, Current, End, Change %, Change $.
- Change table: Cash and Positions against Value %, Budget, Change %, Confidence, suggested change %, suggested change $, total change $.
- Fund inline: start value, current value, budget, budget %, change %, change $, portfolio shares, confidence, version action, modify shares.
- A link to the fund-version list.

Those three tables repeat the same cash, position, and fund numbers in different shapes. The change table uses admin shorthand. The fund inline mixes snapshot figures with the weekly plan. Active and closed versions share one form.

The UI keeps the facts and the active-version edits. It does not keep that stacked-table layout.

## Page layout

Use the existing dashboard language: Figure cards, dotted `TermLabel` hints, and statement labels from `src/components/terms.ts` (Cash, Market value, Total value).

The page has two jobs, chosen by `active`:

**Active: this week’s plan.** Lead with live Cash, Market value, and Total value, then Sale revenue, Dividend revenue, Cost basis change, and Value change. Value change is market-value change minus cost-basis change. **Brokerage activity** (`VersionActivityPanel`) follows as a collapsible section: Trades, Sales (FIFO lots), and Generations for the version window, filterable by fund. See `docs/version-activity.md`. Then the gap between each fund’s budget and its live market value. The fund list is the working surface: each fund name links to that fund’s dashboard page, then shows start, market value, and budget with the portfolio-share count as its subtitle, confidence, total fund shares with allocated and remaining as the figure detail when the list fetch has returned, suggested portfolio shares (from confidence, with share and budget change detail), and the editable `portfolio_shares` and `version_action`. `modify_shares` is editable only when the selected action uses it: `ADD`, `HOLD_AND_ADD`, `REMOVE`, and `HOLD_AND_REMOVE`. `HOLD` and `FLOAT` hide that field and keep the stored count. The version action sits on the same line as the fund name and uses the same add and remove colors as the closed pill. If the selected action is `HOLD` and a position is still `BUY` or `SELL_REMOVE_SHARES`, the same add individual, remove individual, or adjust mixed pill sits beside the select. Funds are ordered by the largest absolute change from start. Start values stay available as context. End figures stay hidden while the version is open. The page loads the version first. The versions list used by Previous and Next starts after that retrieve succeeds, so the working plan is not waiting on the slow list.

**Closed: what this version did.** Lead with `version_summary`, then start versus end for cash, market value, and total value. The next row is Sale revenue, Dividend revenue, Cost basis change, and Value change for that version window. The same collapsible **Brokerage activity** panel shows structured Actions, Sales, and Generations; the prose summary is not parsed for those lists. Value change is market-value change minus cost-basis change. Then each fund. Each fund shows start, end market value, and budget, with the portfolio-share count as the Budget card subtitle, confidence, total fund shares with allocated and remaining detail when available, suggested portfolio shares when the fund-versions list returns them (same confidence-driven figures as on an active plan, read-only here), and the version action on the same line as the fund name. Funds are ordered by the largest absolute change from start to end. The summary sits in a card whose color matches the Total value figure: green when total value rose, pink when it fell, grey when it was flat. A stored deterministic summary is one paragraph; the page splits the opening value line from the Funds, Actions, Generations, and Allocation actions lists. AI prose keeps its own paragraphs. Show the shares and actions as they were left. No editors.

The closed fund action is a bordered pill:

- `HOLD` and `FLOAT` stay uncolored. `HOLD` does not show `modify_shares`.
- `ADD` and `HOLD_AND_ADD` are pink and show the modify-share count.
- `REMOVE` and `HOLD_AND_REMOVE` are green and show the modify-share count.
- If the fund action is `HOLD` and any position is `BUY`, the pill reads `add individual` and is pink.
- If the fund action is `HOLD` and any position is `SELL_REMOVE_SHARES`, the pill reads `remove individual` and is green.
- If both of those position actions are present, the pill reads `adjust mixed` and stays uncolored.
- `SELL_REALLOCATE_SHARES`, position `HOLD`, and `FLOAT` do not change this pill. A HOLD fund with only those position actions still reads `HOLD`.
- The active plan uses that same HOLD individual pill beside the action select.

The pill reads position actions from `GET /api/v1/fund_versions/?portfolio_version=`. Nested allocations on the portfolio-version payload do not include `version_action`.

Shared chrome: the version label is the title, then the portfolio name, then Previous and Next links to the older and newer versions of the same portfolio. The title is Active or Closed, the start date, and for a closed version the end date and the number of days from start to end. Previous and Next are anchors, so they can open in a new tab.

The fund version page owns allocation actions, range readings used while planning those actions, and apply. The living note is `docs/fund-version-view.md`. Per-ticker confidence edits live on `docs/confidence-update.md`.

## Out of scope for this first page

- Fund version page: allocation actions, range readings, apply. Confidence edits stay issue #69.
- Shopping list. That page is `docs/shopping-list.md`.
- Creating a new version (already on the week wizard Version step).
- Dashboard charts.

## Data

The page loads two fund payloads and merges them by fund-version id.

| Request                                         | What it is for                                                                                                                                                                                                                                | What it leaves out                                                                                                                                                                                       |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/portfolio_versions/{id}/`          | Version cash, value, summary, `committed_at`, sale revenue, dividend revenue, cost-basis change, value change separate from cost basis, and nested `fund_versions` with shares, fund action, start/end/position value, budget, and allocation value snapshots | Nested fund `confidence_percentage`. Nested allocation `version_action` and `modify_shares`. Nested allocation rows are `ticker_symbol`, `start_value`, `end_value`, `position_value`, and `cost_basis`. |
| `GET /api/v1/fund_versions/?portfolio_version=` | Confidence, `shares`, `remaining_shares`, each allocation's `version_action`, `modify_shares`, and allocation `shares`                                                                                                                        | Nothing else this page merges into a fund row today.                                                                                                                                                     |
| `GET /api/v1/portfolio_versions/{id}/activity/` | Trade blotter, FIFO sales, and generations for the version window; optional `fund` filter                                                                                                                                                     | Used by `VersionActivityPanel`; optional on fund version via `fund=` and per-ticker client filter.                                                                                                         |

- Fund-row edits use `PATCH /api/v1/fund_versions/{id}/` with `portfolio_shares`, `version_action`, and `modify_shares`. When the active version is committed, the API returns 400; the UI does not offer those editors.
- Lock uses `POST /api/v1/portfolio_versions/{id}/commit/` for the portfolio’s active version only.
- The week wizard lists versions and can create a new one. `FundAdjustments.tsx` is unused leftover from the old week page.

Closed-version fund rows must use `end_value`. Live `position_value` on a nested fund version is today’s holding value, even after the portfolio version has closed. The same is true of nested allocation `position_value`.

Sale revenue is `HoldingAccountSale` proceeds (`quantity` times `sale_price`) whose sale date falls on or between the version's start and end calendar days. Dividend revenue is dividend generations in that same window. Sale revenue and dividend revenue cover every position in the portfolio's holding accounts. Cost basis change is remaining purchase cost at the end minus remaining purchase cost before the start day. Cost basis covers only the tickers allocated to that version. Both ends FIFO-replay synced Postgres actions, the same dollars as `holdings.account.cost_basis_as_of`. Start cost is the day before `started_at`. A closed version's current cost is through `ended_at`. An open version uses the stored book. Tickers match by `ticker_symbol`, and a renamed ticker is resolved through `HoldingAccountSymbolRename`. Value change is that version's market-value change minus the cost-basis change. Those four fields are `sale_revenue`, `dividend_revenue`, `cost_basis_change`, and `value_change_ex_basis` on the portfolio-version payload. The backend computation is `~/projects/funance/funds/portfolio/version_figures.py`. The live API returns those fields, and the cards show the numbers.

The page does not need another API change to show those four cards. Nested `confidence_percentage` and allocation `version_action` stay on the second `fund_versions` request. That second request is slow: about 21 seconds for one closed version, so confidence stays a dash until it returns. `GET /api/v1/portfolio_versions/?page=1&portfolio=` now computes the figure fields for every listed version. That list is about 23 seconds and 769KB for 83 versions. While those list and fund-version requests are in flight, other API calls can wait, and the proxy can return 502.

## Route and entry

- The page is `/app/portfolios/:portfolioId/versions/:versionId`.
- `/app/portfolios/:portfolioId/versions` opens that portfolio’s active version, or the newest version when none is active.
- Each dashboard portfolio card links to the active version when `active_version` is set, and otherwise to `/versions`.
- The week wizard Version step links to the selected version. After Create new version succeeds, the wizard opens the new version page.
- The version page itself can open the previous or next version of the same portfolio, and the portfolio dashboard.

Whether a later backend change should refuse writes to a closed version is still open.

## What is built

- The page lives in `src/components/version/`.
- `GET /api/v1/portfolio_versions/{id}/` loads the version. `GET /api/v1/fund_versions/?portfolio_version=` fills confidence, total and remaining fund shares, allocation actions, and the other fund-version fields.
- `mergeFundRows()` copies `shares`, `remaining_shares`, and allocation rows from that list into each `FundVersionRow`. The row shows **Total fund shares** (`terms.totalFundShares`) with detail `N allocated · M remaining` using `sumAllocationFundShares` and `totalFundSharesDetail` from `fundVersionView.ts`, matching the fund version page figure.
- Rolled-up confidence change since the parent version (`previous_confidence_percentage`) is **not** on the nested portfolio-version payload. `mergeFundRows()` copies it from the fund-versions list response into each `FundVersionRow`, so the portfolio version page shows the delta without per-row fetches. If the list has not returned yet, confidence and the delta may be missing until that request completes.
- Active fund rows save through `PATCH /api/v1/fund_versions/{id}/`.
- `FundVersionRow` accepts only non-negative whole numbers for portfolio shares and modify shares. Those fields match the backend `PositiveIntegerField`s, and the client check stops a blank or invalid value from being coerced to `0` or `null`. The row reloads the version only after a save started on the current page. Leftover save success from earlier in the session is cleared without an extra reload. A failed save shows an inline error and does not leave that row waiting to reload.
- The dashboard card and the week wizard Version step open this page.
- Sale revenue, dividend revenue, cost-basis change, and value change read `sale_revenue`, `dividend_revenue`, `cost_basis_change`, and `value_change_ex_basis` from the portfolio-version payload. Backend PR #147 is merged and deployed.

## Later

- The versions list and the fund-versions list both request page 1 only. Page size is 100. Previous and Next, and the HOLD pill, use that first page.
- The versions list now starts after the version retrieve succeeds. It is still the slow list, so Next on a closed version can stay disabled until that list returns. Saving a fund row refreshes the version retrieve and the fund-versions list. It does not fetch the versions list again.
- Putting `confidence_percentage` and allocation `version_action` on the nested portfolio-version payload would drop the second request. The page works without that change.
- Computing the new figures on every row of `GET /api/v1/portfolio_versions/` is already slow. The version page only needs them on retrieve. Leaving them off the list would keep Previous and Next from waiting on that list.
- `GET /api/v1/fund_versions/?portfolio_version=` is also slow, so confidence and the HOLD individual pill appear after the figure cards.
- Fund version page: `docs/fund-version-view.md`.
- Fund adjustments. The shopping list is `docs/shopping-list.md`.
- Optional API refusal of fund-version writes on a closed version.
- Confidence editing: `docs/confidence-update.md`.

## Purpose and assumptions for refresh and loading

Purpose: saving one fund row should update that row immediately and leave the rest of the version page on screen. A later refresh may run in the background. The first load may show skeleton cards. A save must not blank the page.

Assumptions:

- `PATCH /api/v1/fund_versions/{id}/` returns the saved fund version. The page writes that payload onto the matching fund row at once.
- Retrieve still goes empty of `isFilled` while a refresh is in flight. The page keeps the last successful retrieve for this version id and continues to render it.
- Refetching `GET /api/v1/fund_versions/?portfolio_version=` sets that list page to loading. The page keeps the last filled fund-versions list for this version id, so confidence and the HOLD pill stay on the fund rows until the list returns.
- Saved fund overlays clear when that background refresh lands, and whenever the version id changes.
- The versions list used by Previous and Next loads after this version is ready. Readiness is a boolean for the current version, not the retrieve endpoint object, so a save does not start that slow list again.
- While the first retrieve has not succeeded, the page shows MUI `Skeleton` cards that follow the title, Previous and Next, figure rows, and fund rows. Those cards wrap on a phone the same way the real figures do.
- Position figures, fund sort order, and reset-to-value stay as they are.

## Ordered steps

1. Save this understanding document.
2. Settle route and entry, and record them here.
3. Load one version, including the fund fields the page needs.
4. Closed version page.
5. Active version plan view.
6. Active version edits.
7. Entry points from the dashboard and the week wizard.
8. Later: fund version page and an optional API refusal of writes to a closed version. The shopping list is `docs/shopping-list.md`.

Steps 1 through 7 are on the portfolio version page. The fund version page is `docs/fund-version-view.md`. The four figure cards read the deployed portfolio-version fields.
