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

## Active vs closed vs locked

`versionPlanningEditable()` in `versionView.ts` is the single UI rule: `active && committed_at == null`. A **locked active** portfolio version (`committed_at` set) keeps live figures on this page but turns off every editor, apply button, reset, remove, and preview—the same surfaces as a closed version for position edits.

**Active fund version** is the working plan:

- Current market value is live `position_value` on the fund and on each allocation.
- Each position can edit `version_action`, and `modify_shares` when the selected action uses it.
- Unsaved position edits preview the budget, budget gap, and gap shares that apply would write.
- Each position can be removed from this fund version. Remove asks for confirmation, then calls `DELETE`. The brokerage holding stays in the account.
- Weekly, monthly, and quarterly confidence integers are shown. Each position links to the confidence page, which edits those integers.
- The last finished weekly, monthly, and quarterly range is shown beside those integers. The reading does not write confidence.
- Apply fund shares and apply position actions are available after the plan is saved.
- Remaining shares is the unallocated fund-share pool: `FundVersion.shares` minus the sum of allocation `shares`.

**Locked active fund version** freezes the plan without closing it:

- Current market value stays live `position_value`, like an open active version.
- Position actions, apply fund shares, apply position actions, reset positions to value, remove position, and **Glide toward template** are hidden. Allocation rows are read-only.
- **Sync targets** on the fund-template panel stays available while locked. The API does not apply the planning-lock guard to `POST /api/v1/fund_versions/{id}/sync_template_targets/`, so template `target_shares` can refresh without changing planning `shares`.
- Confidence integers stay visible; edits live on the confidence page, which is also read-only while locked.

**Closed fund version** is history:

- Current market value is the frozen `end_value` on the fund and on each allocation.
- Show the shares and actions as they were left. No editors, no apply, and no remove.
- Confidence integers stay visible as the values stored on that version.
- Live range readings stay off a closed version. Those readings are today's market, not that week's plan.

The API still allows fund-version updates on a closed version. Allocation confidence writes and allocation deletes on a closed fund version return 400. This UI does not offer those edits.

## Admin is a field inventory, not a layout

`FundVersionAdmin` currently stacks:

- Identity: fund, parent, portfolio version, active.
- Fund figures: budget, budget delta, share value, position value, rolled-up confidence, remaining shares, portfolio shares, version action, modify shares, suggested portfolio shares and change.
- Apply buttons: allocate from positions, reset portfolio to value, apply portfolio share action, apply version actions.
- Allocation inline: ticker, weekly/monthly/quarterly confidence, a range reading beside each cadence, rolled-up position confidence, position value and percent, allocation shares, budget, budget delta, budget delta shares, version action, modify shares.

The UI keeps the facts and the active-version position edits. It does not keep that stacked-table layout. Fund portfolio-share edits stay on the portfolio version page. Reset positions to value is the allocate-from-positions job. Reset-portfolio-to-value stays a later admin job unless a later page needs it.

## Page layout

Use the existing dashboard language: Figure cards, dotted `TermLabel` hints, and statement labels from `src/components/terms.ts`.

The page has two jobs, chosen by whether the portfolio version is active:

**Active: this fund's plan.** Lead with the fund name, the version label, and a link back to the portfolio version. Then Start, Market value, Budget, Budget gap, rolled-up Confidence, Total fund shares, Remaining shares, Suggested portfolio shares (confidence-driven target with share and budget change detail), and Annualized return (fund-level available interest from brokerage open lots). Total fund shares shows `FundVersion.shares` with a detail line of allocated (sum of position fund shares) and remaining (`remaining_shares`). The fund action sits beside the fund name as a bordered pill, including the HOLD individual pill when a position is still `BUY` or `SELL_REMOVE_SHARES`. Then each position. Each position shows the ticker, the planned action, start, market value, budget, held brokerage shares, budget gap, signed `budget_delta_shares`, fund `shares`, suggested fund shares (with suggested budget change detail), rolled-up `position_confidence_percentage`, and the three confidence integers with their range readings. A collapsible **Brokerage activity** section lists this fund's trades, FIFO sale lots, and generations for the version window. Each position stacks ticker, a **Confidence** link, **Ledger**, trade-window badge, and planned action, then a collapsible **Recent activity** block for the last 30 days (same `as_of` as the badge) when rows exist, then the figure rows. **Ledger** opens the synced brokerage ledger drawer for that ticker (see below). Recent rows come from one `GET /api/v1/portfolios/{id}/recent_activity/?fund=&as_of=` fetch on this page (`docs/version-activity.md`). While a position action or `modify_shares` is unsaved, the fund Budget and Budget gap cards keep the current values and add a Preview subtitle. The edited position does the same on Budget, Budget gap, and Gap shares. Another position shows that Preview subtitle only when its projected figures changed. The ticker name links to that ticker's dashboard page. Positions are ordered by reverse fund `shares`, highest first, with ticker symbol as the tie-breaker. Apply fund shares, apply position actions, and Reset positions to value sit under the fund figures. Apply uses the saved plan and does not place a brokerage order. Reset positions to value asks for confirmation, then rewrites allocation `shares` from current position values. Each active position also has Remove position. The first click asks for confirmation that names the ticker and says the brokerage holding stays. Confirm sends `DELETE`. Cancel leaves the row.

**Closed: what this fund version did.** The same figures use frozen end values, including Total fund shares and Remaining shares. Suggested portfolio shares and each position's suggested fund shares still appear when `GET /api/v1/fund_versions/{id}/` returns them—the same read-only confidence suggestions as on an active plan, without editors. Annualized return still reflects **live** open-lot yield (today's price), with a caption that version market values are frozen. Each position still shows fund `shares` and rolled-up `position_confidence_percentage`. Live budget gap and `budget_delta_shares` stay off a closed version. Position actions are read-only pills. No apply, no reset, and no remove.

Shared chrome: crumbs back to Portfolios and to the portfolio version. The fund name also links to that fund's dashboard page. The portfolio version page keeps the fund-name dashboard link and adds a Positions link to this page. Each position's **Confidence** link opens the per-ticker confidence page; authenticated route changes scroll to the top of the window so that page starts at its title, not at the scroll offset from this long list.

## Data

| Request                                                 | What it is for                                                                                                                                           |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/portfolio_versions/{id}/`                  | Active flag, dates, and nested allocation `start_value` and `end_value`.                                                                                 |
| `GET /api/v1/fund_versions/{id}/`                       | One fund version: confidence, actions, budgets, and nested allocations with the three confidence integers, position actions, brokerage share counts, and optional trade-window fields. Pass `as_of=YYYY-MM-DD` (the user's local calendar day) so `last_buy_on` / `last_sell_on` on each allocation match the server's wash-sale lookback. |
| `GET /api/v1/portfolios/{id}/available_interest/`       | Value-weighted annualized return on open lots for the portfolio and each fund (`funds[].available_interest`). One request per fund version page; no per-ticker breakdown in this payload. |
| `GET /api/v1/tickers/{symbol}/candles/?period=&limit=1` | Last finished range and break probabilities for one ticker and cadence. Active versions only.                                                            |
| `POST /api/v1/fund_versions/{id}/preview_version_actions/` | Dry-run of apply position actions. Optional unsaved allocation overlays. Active versions only.                                                         |
| `GET /api/v1/fund_templates/`                             | List templates owned by the user (paginated). This UI loads **page 1 only** to resolve attach details by `derived_fund`. There is no `derived_fund` query filter on v1. |
| `POST /api/v1/fund_holdings_snapshots/`                   | Create an external holdings snapshot (`name`, `as_of_date`, optional `holdings` array). CSV paths create metadata then `POST …/{id}/import_holdings/` with multipart `file`. |
| `GET /api/v1/fund_holdings_snapshots/{id}/`               | Snapshot metadata and `holdings_rows` for the fund-template panel source label. |
| `POST /api/v1/fund_templates/`                            | Attach a template. The panel supports **`internal_fund`** (`source_fund`) and **`external_snapshot`** (`holdings_snapshot` from create above). |
| `POST /api/v1/fund_versions/{id}/sync_template_targets/`    | Refresh read-only allocation `target_shares` from the model. Allowed while the portfolio version is locked.                                           |
| `POST /api/v1/fund_versions/{id}/advance_template_dca/`     | Fractional glide of planning `shares` toward `target_shares`. Blocked when planning is locked, same as other apply actions.                           |

- Position edits use `PATCH /api/v1/fund_version_allocations/{id}/` with `version_action` and `modify_shares`. That save leaves the confidence integers unchanged. The page writes the patch response onto that position at once.
- Unsaved edits preview with `POST /api/v1/fund_versions/{id}/preview_version_actions/`. The body lists only the rows whose action or share count differs from the saved plan.
- Remove position uses `DELETE /api/v1/fund_version_allocations/{id}/`. Success is 204. The page drops that row at once and raises Remaining shares by the deleted row's fund `shares`. A background retrieve then refreshes fund market value, confidence, and remaining shares without blanking the page.
- Apply uses `POST /api/v1/fund_versions/{id}/apply_portfolio_share_action/` and `POST /api/v1/fund_versions/{id}/apply_version_actions/`.
- Reset positions to value uses `POST /api/v1/fund_versions/{id}/allocate_from_positions/`.
- Fund-template **Sync targets** and **Glide toward template** use the detail POST actions above. Glide sits with the apply buttons and only renders when `versionPlanningEditable()` is true.
- The page does not list `GET /api/v1/fund_versions/?portfolio_version=`. That list is slow, and retrieve already returns the one fund.

Closed allocation `position_value` stays live after the version closes. Closed market value comes from the nested portfolio-version allocation `end_value`.

Allocation confidence integers are 0 to 100. Do not pass them through `percent()`. Rolled-up fund `confidence_percentage` and allocation `position_confidence_percentage` are fractions, and `percent()` is the right formatter for those figures. `budget_delta_shares` is a signed brokerage-share count with two decimal places.

## Purpose and assumptions

These are the claims this page relies on for the extra position figures, the sort, and the reset button. Challenge them here if the product meaning changes.

### `budget_delta_shares`

Purpose: show how many brokerage shares need to be bought or sold to bridge that position's budget gap, next to the dollar gap.

Assumptions:

- The API field is `budget_delta_shares` on `FundVersionAllocation`. It is `budget_delta / current_price`, quantized to two decimal places.
- A positive number is a buy. A negative number is a sell. That matches Budget gap: budget minus live market value.
- These are brokerage shares, not fund allocation units and not `modify_shares`.
- The figure is live. It belongs on an active version with Budget gap. A closed version hides both.
- Display is signed and rounded to two decimals, such as `+1.77` or `-2.50`. A missing value is an em dash.

### `position_confidence_percentage`

Purpose: show the rolled-up weekly, monthly, and quarterly confidence for that one position, the same kind of figure as fund `confidence_percentage`.

Assumptions:

- The API field is `position_confidence_percentage`. It is a fraction: confidence shares divided by max confidence shares.
- `percent()` is the formatter. The three cadence integers stay 0 to 100 and do not go through `percent()`.
- This page shows the rolled-up value and does not edit it. Cadence edits stay on the confidence page.
- A missing value is an em dash. The figure stays visible on a closed version.
- Beside the rolled-up figure, a compact delta (`+N`, `−N`, `=`, or `—`) shows the change in percentage points versus `previous_position_confidence_percentage` from the parent portfolio version (funance `FundVersionAllocationSerializer`). An em dash means there is no parent version or this ticker was not on it—not zero change. The label uses `terms.confidenceRolledUpDeltaVsPrevious` (`ConfidenceRolledUpDelta.tsx`).

### Fund `confidence_percentage` delta

Purpose: show how rolled-up fund conviction moved since the prior rebalance, the same professional signal as cadence deltas on the confidence page but on the planning row.

Assumptions:

- The API field is `previous_confidence_percentage` on `GET /api/v1/fund_versions/` retrieve (and list). It is absent on nested rows inside `GET /api/v1/portfolio_versions/`.
- The delta is `(confidence_percentage − previous_confidence_percentage) × 100`, rounded to one decimal, shown inline beside the confidence figure (`rolledUpConfidenceDeltaPoints` in `confidenceDelta.ts`).
- “Previous” means `PortfolioVersion.parent`, not the prior calendar week.
- A missing `previous_confidence_percentage` shows an em dash, not zero.

### Total fund `shares` on the fund header

Purpose: show the cap on fund allocation units for this fund version (`FundVersion.shares`), with how much is assigned to positions versus left in the unallocated pool.

Assumptions:

- The API field is `shares` on `FundVersion`. `remaining_shares` is already computed server-side as total minus the sum of allocation `shares`.
- The figure's detail line is `N allocated · M remaining`, where `N` is the client sum of allocation `shares` on the rows shown and `M` is `remaining_shares`. When `remaining_shares` is missing, the detail is omitted.
- Total fund shares, allocated units, and remaining units are fund allocation units, not `portfolio_shares` and not brokerage `position_shares`.
- The count is an integer. It stays visible on a closed version as the cap stored on that plan.
- Remaining shares stays its own figure; total fund shares does not replace it.

### Fund `shares` (per position)

Purpose: show the allocation's fund shares for that position, the units this page and apply rewrite.

Assumptions:

- The API field is `shares` on the allocation. It is already on the UI `Allocation` type.
- Fund `shares` are allocation units. `position_shares` and `budget_delta_shares` are brokerage shares. The Budget card still shows held brokerage shares as its subtitle.
- The count is an integer. It stays visible on a closed version as the shares left on that plan.

### Reverse fund-shares sort

Purpose: list the largest positions first, matching `GET /api/v1/fund_version_allocations/?version=` and the admin inline, which already order by `-shares`.

Assumptions:

- Sort key is allocation `shares`, descending.
- Equal share counts break the tie by ticker symbol, ascending, so the order stays stable when prices move.
- Budget gap is still shown. It is no longer the sort key, because a live gap jumps as prices change and hid the working mix.

### Reset positions to value

Purpose: give an active fund version the admin allocate-from-positions job, so the plan can start from the current mix.

Assumptions:

- The button calls `POST /api/v1/fund_versions/{id}/allocate_from_positions/`. That action rewrites each allocation's `shares` from current position values. It does not place a brokerage order.
- The button is on an active fund version only. A closed version is history and does not offer it.
- The first click asks for confirmation. Confirm sends the request. Cancel leaves shares unchanged.
- A failed request shows the API error and does not pretend the reset succeeded.
- After a reset started on this page succeeds, the fund version reloads. A leftover success from an earlier visit is cleared and does not reload again. The same `appliedHere` ref used by the apply buttons owns that distinction.
- Reset-portfolio-to-value is a different job. It rewrites fund `portfolio_shares` and stays off this page.

### Available interest (annualized return)

Purpose: show expected yield on brokerage open lots for this fund while planning positions, the same income figure as the fund dashboard, without one request per allocation row.

Assumptions:

- The page calls `GET /api/v1/portfolios/{id}/available_interest/` once. The fund header reads `funds[]` for `fund.fund`. Each allocation row reads that fund's `tickers[]` entry for `allocation.ticker` (batched in the same response; no per-row HTTP calls).
- The figure uses `terms.annualizedReturn` and `percent()` on the fund's `available_interest` fraction. A null rate shows an em dash and detail `No open lots`.
- On an **active** portfolio version the detail is `Fund open lots at today's price`. On a **closed** version the value is still live (income reporting for holdings today), while Start and Market value stay frozen; the detail says version values are frozen.
- Helpers live in `src/components/version/fundVersionAvailableInterest.ts`.

### Synced ledger drawer

Purpose: open parsed brokerage trades, FIFO sales, cash generations, and open buy lots for one allocation ticker without leaving fund-version planning.

Assumptions:

- Each allocation row exposes **Ledger** beside **Confidence**. The control opens a right-hand drawer on `FundVersionPage` that reuses `PositionLedgerPanel` from Accounts → Position (same accordion sections and pagination as the accounts position page).
- The drawer resolves `GET /api/v1/holding_account_positions/?portfolio={portfolioId}&ticker={symbol}` (page 1), then loads `…/{id}/actions/`, `sales/`, `generations/`, and `available_lots/` for that position id.
- When more than one holding account in the portfolio has a synced position for the same ticker symbol, the list endpoint can return multiple rows. The UI opens the **first** result and does not offer an account picker. For the full ledger of a specific account, use Accounts → that position.
- Closing the drawer returns to the fund version page with no route change.

### Trade-window badge (wash-sale awareness)

Purpose: remind the planner when a ticker had a realized buy or sell in linked brokerage accounts within the recent calendar-day window, so they can consider wash-sale rules before planning another trade.

Assumptions:

- The API accepts optional `as_of=YYYY-MM-DD` on `GET /api/v1/fund_versions/{id}/` (and list). The UI sends local today via `tradeWindowAsOfParam()` unless the fund has a planned `SELL_*` position action, in which case it sends the Monday sale session (`saleOrderSessionCalendarDay`) so the backward window ends on the day the order would go out. Matches `localCalendarDay` / `date-slice-before-dayjs`.
- `FundVersion.trade_window_as_of` and `trade_window_days` (default 30) describe the window. Each allocation may include `last_buy_on` and `last_sell_on` (`YYYY-MM-DD` or null), already limited to `[as_of − days, as_of]` inclusive. Buys include dividend reinvestments; dividends, transfers, splits, and planned `version_action` alone do not count. Closed versions still use live brokerage dates, not trades confined to the version period.
- When either date is set, `AllocationRow` and the allocation **confidence** page (`ConfidencePage`) show one compact **Recent trade** badge with a `TermLabel` tooltip naming the date(s) and stating the hint is informational and does not block saves. On the fund version page, phones show the badge on the ticker title line; from `sm` up it sits on the same row before the position action control. On the confidence page the badge sits beside the ticker title.
- Fields are optional in UI types so this app can deploy before funance ships the serializer fields; no badge appears when the API omits them.
- Trade-window badges render on this page's `AllocationRow` list and on the per-ticker confidence page for that fund version. The portfolio version page lists fund versions with the same planned-sell session `as_of` rules (list payloads include nested allocations) and refetches once when `trade_window_as_of` disagrees; that list does not show badges. Fund-version retrieve and confidence reloads share the `week.fundVersions.retrieve` cache keyed by fund version id only (`as_of` is not part of that key); navigating between confidence tickers on a mixed fund can alternate cached windows. Callers use the same planned-sell session rules on retrieve where applicable.

### Fund template panel and template share columns

Purpose: attach a **fund template** to the derived fund, show template target allocation units beside planning and brokerage counts, refresh targets from the model, and glide planning shares toward those targets in fractional steps.

Assumptions:

- The panel renders on an **active** fund version, or on a closed version that still has `has_template` on retrieve. With no template linked, choose **Another fund in portfolio** (name, source fund, glide step → `POST /api/v1/fund_templates/` with `source_type: internal_fund`) or **External holdings snapshot** (template name, snapshot name, as-of date, pasted JSON holdings or CSV upload → `POST /api/v1/fund_holdings_snapshots/` then attach with `source_type: external_snapshot`). CSV wins when both JSON and a file are provided.
- `has_template` and allocation `target_shares` come from `GET /api/v1/fund_versions/{id}/`. When `has_template` is true, each position row shows three integer share figures with tooltips in `terms.ts`: **Brokerage shares** (`position_shares`), **Planning shares** (allocation `shares`), and **Template target** (`target_shares`, read-only until sync).
- Attached template metadata (name, source, last sync) loads from `GET /api/v1/fund_templates/?page=1` by matching `derived_fund` to this fund id (`FundTemplatePanel` / `templateForDerivedFund`). For **`external_snapshot`** templates, the panel loads `GET /api/v1/fund_holdings_snapshots/{id}/` so **Source** shows the snapshot **name**, not only the uuid. v1 list has **no** `derived_fund` filter and **no** per-fund retrieve shortcut; if the account has more than one page of templates, a row on page 2+ would not show details until the API grows a filter or the client loads more pages.
- While `has_template` is true and page 1 is still loading, the panel shows a loading state instead of the attach form or stale fallback copy.
- **`template_shift_percentage`** on the fund version is editable while planning is open; glide uses `POST advance_template_dca`, which respects the planning lock.
- **Sync targets** stays on the panel while planning is locked. **Glide toward template** and the glide-step editor follow `versionPlanningEditable()` like apply and reset.
- **Partial failure on external attach:** if `POST /api/v1/fund_holdings_snapshots/` (and CSV `import_holdings` when used) succeeds but `POST /api/v1/fund_templates/` fails, the UI shows the template error and does not roll back the snapshot. The orphan snapshot remains on the account (v1; no client-side delete).

### Remove position

Purpose: drop a ticker from an active fund version without opening Django admin, so the working plan can stop tracking a name the fund no longer intends to hold.

Assumptions:

- The button calls `DELETE /api/v1/fund_version_allocations/{id}/`. Success is 204 No Content. The allocation row is gone. The brokerage holding stays on the holding account. This does not place a sell order.
- Deleting the row returns that row's fund `shares` to the unallocated pool. `remaining_shares` rises by that amount. Remaining allocations keep their stored `shares`. `FundVersion.shares` and `portfolio_shares` do not change.
- Fund `position_value`, cost basis, and confidence walk the remaining allocations. The removed ticker drops out of those live figures even while the brokerage account still holds it. The page shows Remaining shares, and a background retrieve refreshes the other fund figures.
- The button is on an active fund version only. A closed version is history. `DELETE` on a closed version returns 400 with `Cannot delete an allocation on a closed fund version.` Another owner's allocation returns 404.
- The first click asks for confirmation that names the ticker and says the remove is from this fund version, not the brokerage holding. Confirm sends the request. Cancel leaves the row.
- A failed request shows the API `detail` on that row and leaves the row in place.
- After a remove started on this page succeeds, the row disappears and Remaining shares updates in place. The page does not blank or reload as a whole. A leftover success from an earlier visit is cleared and does not remove the row again.
- `apply_version_actions` later hands the unallocated pool to remaining `FLOAT` names. If every remaining allocation is an explicit action, the pool stays unallocated until a later apply or reset.
- `create_new_versions` copies the allocations that still exist. A ticker removed from the active version is absent from the next version.
- The control is a comfortable tap target on a phone, about 44px, and sits with Save position on the row.

## Route and entry

- The page is `/app/portfolios/:portfolioId/versions/:versionId/funds/:fundVersionId`.
- Each fund row on the portfolio version page links to this page.
- The fund name on the portfolio version page still opens the fund dashboard.

## Out of scope for this first page

- Editing weekly, monthly, and quarterly confidence. That page is `docs/confidence-update.md`.
- Candlestick charts and the confidence trend. Those live on the confidence page.
- Shopping list. That page is `docs/shopping-list.md`.
- Reset portfolio to value.

## Purpose and assumptions for version-action preview

Purpose: while a position action is still unsaved, show the budget and budget gap that apply would write, including the knock-on change to the fund and to other positions. The person can judge the plan before saving.

Assumptions:

- The page asks `POST /api/v1/fund_versions/{id}/preview_version_actions/` and does not copy `apply_version_actions` math into React. One row's `BUY` or `SELL_REMOVE_SHARES` moves fund `portfolio_shares`, and `FLOAT` rows are redistributed.
- Preview runs apply position actions only. It does not run apply fund shares, so a saved fund-level `ADD` or `REMOVE` is not part of this projection.
- The request is debounced. A later edit cancels the wait and ignores a slower earlier response, so the figures on screen match the latest unsaved plan.
- The body lists only rows whose `version_action` or `modify_shares` differs from the saved allocation. Omitted rows keep their saved actions. An empty overlay list means there is nothing unsaved to preview, so the page does not call the endpoint.
- Current Budget, Budget gap, and Gap shares stay the primary figures. Preview is a subtitle, so the saved plan remains readable while the edit is in progress.
- The fund always shows the projected budget and gap while a preview is active, because those figures can move even when the edited row's own gap is the reason for the change.
- The edited row always shows its projected budget, gap, and gap shares. Another row shows those projected figures only when they differ from the current values, so unchanged `HOLD` rows stay quiet.
- A closed fund version is history. The page does not offer editors and does not call the preview endpoint.
- A failed preview shows the API `detail` when there is one, and a short fallback otherwise. Saving and editing stay available. Apply still uses the saved plan.
- An incomplete `modify_shares` value pauses the preview until the field is a whole number. The last successful preview stays on screen.
- Removing a position drops that row's unsaved draft. If no unsaved edits remain, the preview clears. If another row still has an unsaved edit, the preview continues with the remaining overlays.
- Preview does not write the database and does not place a brokerage order.

## Purpose and assumptions for refresh and loading

Purpose: saving one position should feel instant. The page updates that allocation from the patch response, keeps the current fund version on screen, and does not flash `Loading fund version…`. Apply may refresh in the background. The first load may show skeleton cards.

Assumptions:

- `PATCH /api/v1/fund_version_allocations/{id}/` returns the saved allocation. The page merges that allocation into the current fund version immediately.
- A background retrieve may still run after a save or apply. Retrieve sets `isFilled` to false while it is in flight. The page keeps the last successful version and fund version for the current ids and continues to render them.
- Candle requests for range readings are keyed by the list of ticker symbols and whether the version is active. Saving or applying does not change that key when the tickers stay the same, so the page does not fire the three candle requests per position again.
- While the first retrieve has not succeeded, the page shows MUI `Skeleton` cards that follow the crumbs, fund figures, apply buttons, and position rows. Those cards go full width on a phone.
- Position figures, position sort order, reset-to-value, and remove-position stay as they are. A successful remove drops the row from the held fund version at once, then a background retrieve refreshes the fund figures.

## Later

- Confidence editing lives on `docs/confidence-update.md`.
- Shopping list. That page is `docs/shopping-list.md`.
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
8. Later: confidence editing and reset portfolio to value. The shopping list is `docs/shopping-list.md`.
