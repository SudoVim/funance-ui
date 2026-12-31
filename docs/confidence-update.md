# Confidence update

Living document for updating weekly, monthly, and quarterly confidence from the Funance UI. Update this file whenever a requirement changes. It starts as the shared picture of the page and later is the documentation for the functionality.

GitHub issue: [funance-ui #69](https://github.com/SudoVim/funance-ui/issues/69). Related backend investigation: [funance #125](https://github.com/SudoVim/funance/issues/125). Challenge the purpose and the assumptions below if the product meaning changes.

The portfolio version page is a different job. Its living note is `docs/portfolio-version-view.md`. That page shows rolled-up fund confidence and does not edit it. The fund version page is `docs/fund-version-view.md`. That page plans positions and shows the three confidence integers, including the **Recent trade** badge when applicable (see the trade-window badge section there). This note owns per-ticker confidence edits, cadence recommendations, candlesticks, break probabilities, presets, and the past-version trend. The confidence page shows the same trade-window badge beside the ticker title.

The Django admin allocation pages are the current working tool for those integers. They are practical and complete enough to edit them, and they are a poor design to copy.

## Purpose

Give Michael one place to set `weekly_confidence`, `monthly_confidence`, and `quarterly_confidence` for one ticker in one fund, with the cadence recommendation, the candlesticks, the break probabilities, the preset values, and the past-version trend on the same page.

Those three integers are a position-size opinion. `funds/confidence.py` rolls them into suggested share changes. Price forecasts, break probabilities, and interest stay separate figures. The page helps the review. The person still writes the integers.

## What this page is

A view and editor for one `FundVersionAllocation` on one fund version: one ticker inside one fund.

Each allocation stores:

- `weekly_confidence`
- `monthly_confidence`
- `quarterly_confidence`

Each value is an integer. The backend `Confidence` helper treats it as a percent from 0 to 100. Default on a new allocation is 0.

The version page label **Confidence** is a different figure: fund `confidence_percentage`, a rolled-up fraction. `percent()` expects that fraction (`0.62` renders as `62.00%`). Do not pass an allocation integer through `percent()`.

`create_new_version` copies the three allocation integers onto the next fund version. A later save on the active allocation leaves the closed parent unchanged. History therefore lives on the parent chain of allocations for that fund and ticker.

The unused `FundAdjustments.tsx` component can already `PATCH` those three fields, together with `version_action` and `modify_shares`. That leftover week-page editor is a field inventory. It is not this page.

## Active vs closed vs locked

The version page already splits one `PortfolioVersion` into a working plan and history. Confidence edits follow the same `versionPlanningEditable()` rule as fund rows and the shopping list: `active && committed_at == null`.

**Active version** is the working plan. The allocation being edited belongs to the active fund version of the chosen fund. Saving writes that live allocation.

**Locked active version** keeps the active fund version but turns off editors, preset buttons, candlesticks, and save. Read-only Figure cards and cadence-vs-prior deltas render only when `cadenceDeltas` is available—the same pattern as a closed version.

**Closed version** is history. The three integers stored on that version's allocation are a point on the trend graph. This UI does not offer confidence edits on a closed version. Live candlesticks stay off a closed version. Those bars are today's market, not that week's plan.

`PATCH` and `PUT` of an allocation on a closed fund version return 400. This UI does not offer those edits.

## Requirements

### Recommended cadences with manual override

Recommend the relevant confidence updates from the cadence:

- **Weekly:** recommended every week.
- **Monthly:** recommended only after the 1st of the month.
- **Quarterly:** recommended only after the 1st of the quarter.

The user must still be able to update any cadence manually, including a cadence that is not currently recommended. Recommendation is a prompt. It leaves the other cadences editable.

### Candlesticks with break probabilities

For each cadence (weekly, monthly, quarterly), show the relevant candlesticks so the user can make a decision.

On the current incomplete candle, show the probabilities of breaking up and breaking down.

### Confidence value input

Provide preset buttons for `100`, `75`, `50`, `25`, and `10`.

Also allow entering a custom value.

### Scope and history

Focus on only one fund at a time and only one ticker at a time.

Show the confidence trend across past versions in a graph.

### Mobile alongside desktop

Keep mobile in mind alongside desktop: touch-friendly preset buttons, and candlesticks and the trend graph that stay readable on a phone and on a desktop.

## Assumptions

Challenge these directly. They are the current reading of the requirements, the calendar, the version page, and the stored data.

### Cadence windows and "after the 1st"

- Calendar days use the user's local date. API timestamps are sliced to `YYYY-MM-DD` before any day comparison, matching `date-slice-before-dayjs`. The version page already does this with `calendarDay`.
- A week is an ISO week, Monday through Sunday. That matches backend week alignment (`align_week_start`) and `tickers/luongo.py` `period_key`.
- A month is the calendar month. A quarter is the calendar quarter: January–March, April–June, July–September, October–December.
- "After the 1st of the month" means the local calendar day is the 1st or a later day of that same month. The 1st itself counts. The last day of the previous month does not.
- "After the 1st of the quarter" means the local calendar day is 1 January, 1 April, 1 July, 1 October, or a later day of that same quarter.
- Weekly is recommended on every day of the current ISO week.
- Monthly is recommended on every day from the 1st through the last day of the current month.
- Quarterly is recommended on every day from the 1st of the current quarter through the last day of that quarter.
- On every local calendar day, today already sits inside the current week, the current month, and the current quarter. All three prompts therefore stay visible on an active version. Challenge this if a cadence should be recommended only on the first day of its window.
- Recommendation stays on for the rest of that window even after a save in this UI. A save leaves the prompt visible until the next window. Challenge this if a cadence should stop being recommended once it has been saved in the current week, month, or quarter.
- The allocation stores one `updated_at` for the whole row. It stores no last-save time per cadence. A later "already updated this period" rule would need a per-cadence timestamp, or a weaker stand-in that this note does not currently assume.
- Manual override means the three inputs stay editable on every day of an active version. A cadence that is not recommended is still savable.

### Candlesticks and break probabilities

- Candlesticks are OHLC bars for that ticker. Daily bars live in Elasticsearch through `funance_data`. Weekly, monthly, and quarterly bars are those daily bars aggregated with the same open, high, low, and close rules as `tickers/luongo.py` `aggregate_bars`.
- Each cadence chart includes recent finished bars and the current incomplete bar.
- The current incomplete candle is the week, month, or quarter that contains today. Its high, low, and close can still change.
- "Breaking up" means a finished bar closes above the prior finished bar's high. "Breaking down" means it closes below the prior finished bar's low. A wick through the level does not count. That is the same close-through-extreme test as `tickers/luongo.py`.
- `GET /api/v1/tickers/{symbol}/candles/?period=&limit=` returns those bars, the last finished range, and the historical shares of following bars that closed through that range. Default `limit` is 26 finished bars. Maximum is 120. The incomplete bar is appended after that limit.
- The probabilities on that payload are last-finished-range shares. They are not a second model conditioned on the open bar. This page shows those API probabilities beside the incomplete bar. Challenge this if the page later needs probabilities recomputed from the incomplete candle.
- The two probabilities Michael asked for are `upside` and `downside`. The payload also includes `inside`, and the three shares sum to 1. This page shows inside beside up and down.
- The fund version page already uses `limit=1` for the range reading. This page asks for 26 finished bars so the chart has enough history to judge the current candle.
- The dashboard value chart and the week performance chart are a different series: portfolio, fund, or ticker value over versions or weeks. They are not these candlesticks.
- Hover-only detail is not enough on a phone. A tap or click selects a bar and shows its open, high, low, close, and whether it is still open.

### Confidence input

- Preset buttons write `100`, `75`, `50`, `25`, or `10` into the cadence being edited.
- A custom value is an integer from 0 to 100, matching the backend percent. A blank or out-of-range value is rejected instead of coerced to `0`.
- Each cadence has its own value. Changing weekly leaves monthly and quarterly unchanged.
- Saving writes the active allocation. The existing write is `PATCH /api/v1/fund_version_allocations/{id}/`.
- A confidence save sends only the three confidence integers. It leaves `version_action` and `modify_shares` as they already are.
- After a save started on this page, write the patch response onto the allocation, then reload the fund version and the history in the background. Clear leftover save success from earlier in the session, matching `FundVersionRow`. A failed save shows the error on the page. The reload does not blank the page.

### Scope and history

- Each cadence shows how its confidence integer changed versus the **prior portfolio version** that held this ticker (`+N`, `−N`, `=`, or `—`). The em dash means there is no earlier version, the current allocation is not on any loaded page yet, or the true predecessor sits on a page this view did not load (for example a **closed** version on a middle page when the chain spans three or more API pages). Deltas resolve the predecessor from **per-page** order, not from a naive merge across a gap (`confidenceDelta.ts`, `ConfidenceCadenceDelta.tsx`).
- Page size is 100. The page always loads page 1 (oldest rows). When the current allocation is not on page 1, it also loads the **last** page (where the active allocation usually lives). When the current row is the **first** row on its page, it also loads the **page before** that page so the immediate predecessor is present even for three-or-more-page chains. Middle pages are still not loaded; those versions are omitted from the trend graph and from delta math until a future pass loads them.

- One page shows one fund and one ticker. It edits one allocation, not every allocation in the fund on one grid.
- The ticker is identified by symbol inside that fund, matching the existing ticker dashboard route `/app/portfolios/:portfolioId/funds/:fundId/tickers/:symbol`.
- Past-version confidence is the `weekly_confidence`, `monthly_confidence`, and `quarterly_confidence` stored on each `FundVersionAllocation` in that fund's version chain for that ticker.
- The trend graph plots those three series against the parent chain, oldest to newest. The date is the portfolio version `started_at`, sliced to `YYYY-MM-DD`.
- Because `create_new_version` copies the three integers forward, a flat stretch means the value was carried onto the next version. A flat stretch is not by itself evidence that the value was reviewed again.
- A version that did not allocate that ticker has no point for that ticker.
- Nested allocations on `GET /api/v1/portfolio_versions/{id}/` are value snapshots. They omit the three confidence integers.
- History uses `GET /api/v1/fund_version_allocations/?fund=&ticker=`. That list is the lighter confidence-history serializer: `id`, `version`, `ticker`, the three confidence integers, `version_active`, `portfolio_version`, `started_at`, and `ended_at`. Rows are ordered by portfolio-version `started_at`, then fund-version `created_at`, then allocation `created_at`.
- After a confidence save, the same page-fetch pass runs again (page 1 plus any extra pages the delta logic needs).
- Closed-version allocation `position_value` stays live after the version closes. The trend graph plots confidence integers, not that live value.
- A tap or click on the trend graph selects one version and shows its three integers.

### Navigation and scroll

- Entry from a fund version position row uses the **Confidence** link on `AllocationRow.tsx`. The route is under `/app/…/tickers/:symbol`.
- The app shell (`useScrollToTop` in `Top.tsx`) resets `window` scroll on every `/app` pathname change with instant behavior, so a long fund version page does not leave this view mid-page. Breadcrumbs and the ticker title are the first things visible on phone and desktop.

### Mobile and desktop

- Preset buttons on a phone use a 44px tap target, matching `tapTargetSx` and the version-page Save fund button (`minHeight` 44 on `xs`).
- Custom input can use a numeric keypad (`inputMode: "numeric"`), matching the version-page share fields.
- Candlesticks and the trend graph stay readable at phone width and at desktop width.
- Version-page fund fields already go full width on a phone. Confidence presets and the custom field wrap the same way.
- While the first retrieve has not succeeded, the page shows MUI `Skeleton` cards for the crumbs, each cadence chart, the presets, and the trend graph. Those cards stay readable at phone width and at desktop width.

## Purpose and assumptions for refresh and loading

Purpose: saving confidence should update the three integers immediately and leave the candlesticks and trend on screen. A background refresh may follow. The first load may show skeleton cards. A save must not blank the page to `Loading confidence…`.

Assumptions:

- `PATCH /api/v1/fund_version_allocations/{id}/` returns the saved allocation. The page writes those confidence integers onto the current allocation at once.
- Retrieve sets `isFilled` to false while a refresh is in flight. The page keeps the last successful version and fund version for the current ids and continues to render them.
- Candle requests stay keyed by ticker symbol and whether the version is active. A save does not refetch the three cadence charts when those stay the same.
- Refetching allocation history sets that list page to loading. The page keeps the last filled history for this fund and ticker, so the trend chart stays on screen until the list returns.

## Current tools

The Funance UI version page (`src/components/version/`) shows rolled-up fund confidence on each `FundVersionRow`. `terms.confidence` says that page shows the figure and does not edit it.

The fund version page shows the three allocation integers and, on an active version, the last finished range. It does not edit confidence.

Django admin remains an operational editor for the three allocation integers:

- `FundVersionAdmin` lists each allocation with weekly, monthly, and quarterly confidence, and a range reading beside each cadence.
- `FundVersionAllocationAdmin` edits one allocation, including the three confidence integers and the same range readings.

Those range readings leave confidence unchanged. Issue #125 asked whether confidence should update automatically or be proposed. The 18 Dec 2026 note on that issue recommends leaving the integers to the review.

## Out of scope for this first page

- Editing more than one fund or more than one ticker at once.
- Writing confidence from break probabilities or from the Monday look note.
- Fund `portfolio_shares`, fund or allocation `version_action`, `modify_shares`, and apply. Those stay on the portfolio version page or the fund version page.
- Fund adjustments. The shopping list is `docs/shopping-list.md`.
- Rolled-up fund `confidence_percentage` as an editable field. That figure is computed from the allocations.
- Portfolio-version cash, sale revenue, dividend revenue, cost-basis change, and value change. Those figures stay on the version page.

## Data

| Request | What it is for |
| --- | --- |
| `GET /api/v1/portfolio_versions/{id}/` | Active flag and dates for the version that owns this fund version. |
| `GET /api/v1/fund_versions/{id}/` | One fund version and the nested allocation for this ticker, including the three confidence integers. |
| `GET /api/v1/fund_version_allocations/?fund=&ticker=` | Past-version confidence for this fund and ticker. |
| `GET /api/v1/tickers/{symbol}/candles/?period=&limit=26` | Finished bars, the incomplete bar, last finished range, and break probabilities. Active versions only. |
| `PATCH /api/v1/fund_version_allocations/{id}/` | Save `weekly_confidence`, `monthly_confidence`, and `quarterly_confidence`. |

The page does not list `GET /api/v1/fund_versions/?portfolio_version=` or `GET /api/v1/fund_versions/?fund=`. Those lists are slower than retrieve plus the history list.

No API change is required for the reads and the confidence write already deployed.

## Route and entry

- The page is `/app/portfolios/:portfolioId/versions/:versionId/funds/:fundVersionId/tickers/:symbol`.
- Each position on the fund version page links to this page. The ticker name still opens the ticker dashboard.
- The ticker dashboard links to the active allocation's confidence page when that fund and ticker have an active history row.

Edits apply to the active fund version's allocation. A closed version's page shows that version's stored integers and the trend, and it does not edit.

## What is built

- The page lives in `src/components/version/`.
- An active page shows the cadence prompts, candlesticks, break probabilities, presets, custom 0–100 input, and save.
- The allocation page has a collapsible **Brokerage activity** section for this ticker in the **last 30 days** (same `as_of` as the trade-window badge), placed under the title before the cadence blocks (`docs/version-activity.md`).
- A closed page shows the stored integers and the trend, with no editors and no live candles.
- The fund version page and the ticker dashboard open this page.

## Later

- Decide whether recommendation should turn off after a save in the current period, and add a per-cadence timestamp if it should.
- Decide whether a cadence should be recommended only on the first day of its window.
- History longer than the first page of 100 allocations.
- Automatic or proposed confidence updates, if issue #125 changes the review.

## Ordered steps

1. Save this understanding document.
2. Settle route and entry, and record them here.
3. Load one allocation, its past-version confidence, and the cadence recommendation.
4. Show weekly, monthly, and quarterly candlesticks and the break probabilities.
5. Add preset buttons, custom input, and save.
6. Add the past-version confidence trend graph.
7. Check the page on a phone and on a desktop.
8. Later: automatic or proposed confidence updates, if issue #125 changes the review.
