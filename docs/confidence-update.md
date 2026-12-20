# Confidence update

Living document for updating weekly, monthly, and quarterly confidence from the Funance UI. Update this file whenever a requirement changes. It starts as the shared picture of the page and later is the documentation for the functionality.

GitHub issue: [funance-ui #69](https://github.com/SudoVim/funance-ui/issues/69). Related backend investigation: [funance #125](https://github.com/SudoVim/funance/issues/125). Challenge the purpose and the assumptions below if the product meaning changes.

The portfolio version page is a different job. Its living note is `docs/portfolio-version-view.md`. That page shows rolled-up fund confidence and does not edit it. This note owns per-ticker confidence edits, cadence recommendations, candlesticks, break probabilities, presets, and the past-version trend.

The Django admin allocation pages are the current working tool for those integers. They are practical and complete enough to edit them, and they are a poor design to copy.

## Purpose

Give Michael one place to set `weekly_confidence`, `monthly_confidence`, and `quarterly_confidence` for one ticker in one fund, with the cadence recommendation, the candlesticks, the break probabilities, the preset values, and the past-version trend on the same page.

Those three integers are a position-size opinion. `funds/confidence.py` rolls them into suggested share changes. Price forecasts, break probabilities, and interest stay separate figures. The page helps the review. The person still writes the integers.

## What this page is

A view and editor for one `FundVersionAllocation` on the active fund version: one ticker inside one fund.

Each allocation stores:

- `weekly_confidence`
- `monthly_confidence`
- `quarterly_confidence`

Each value is an integer. The backend `Confidence` helper treats it as a percent from 0 to 100. Default on a new allocation is 0.

The version page label **Confidence** is a different figure: fund `confidence_percentage`, a rolled-up fraction. `percent()` expects that fraction (`0.62` renders as `62.00%`). Do not pass an allocation integer through `percent()`.

`create_new_version` copies the three allocation integers onto the next fund version. A later save on the active allocation leaves the closed parent unchanged. History therefore lives on the parent chain of allocations for that fund and ticker.

The unused `FundAdjustments.tsx` component can already `PATCH` those three fields, together with `version_action` and `modify_shares`. That leftover week-page editor is a field inventory. It is not this page.

## Active vs closed

The version page already splits one `PortfolioVersion` into a working plan and history. Confidence edits follow that same split.

**Active version** is the working plan. The allocation being edited belongs to the active fund version of the chosen fund. Saving writes that live allocation.

**Closed version** is history. The three integers stored on that version's allocation are a point on the trend graph. This UI does not offer confidence edits on a closed version.

The API still allows allocation updates on a closed version. Whether the API should reject them is a later backend question, the same open question as fund-version writes on the version page.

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
- Recommendation stays on for the rest of that window even after a save in this UI. A save leaves the prompt visible until the next window. Challenge this if a cadence should stop being recommended once it has been saved in the current week, month, or quarter.
- The allocation stores one `updated_at` for the whole row. It stores no last-save time per cadence. A later "already updated this period" rule would need a per-cadence timestamp, or a weaker stand-in that this note does not currently assume.
- Manual override means the three inputs stay editable on every day of an active version. A cadence that is not recommended is still savable.

### Candlesticks and break probabilities

- Candlesticks are OHLC bars for that ticker. Daily bars live in Elasticsearch through `funance_data`. Weekly, monthly, and quarterly bars are those daily bars aggregated with the same open, high, low, and close rules as `tickers/luongo.py` `aggregate_bars`.
- Each cadence chart includes recent finished bars and the current incomplete bar.
- The current incomplete candle is the week, month, or quarter that contains today. Its high, low, and close can still change.
- "Breaking up" means the current incomplete bar closes above the last finished bar's high. "Breaking down" means it closes below the last finished bar's low. A wick through the level does not count. That is the same close-through-extreme test as `tickers/luongo.py`.
- The two probabilities are the historical shares of following bars that closed through that prior high or prior low after the same setup. They are counts on this ticker's stored series. They leave confidence unchanged.
- The current admin cells (`tickers/admin_break_note.py`, `range_readings`) show the last finished range and how often the next bar left that finished range. This page asks for probabilities on the current incomplete candle. Those are related readings. They are a different cell from the admin range reading.
- The public API documented in `~/projects/funance/docs/api.rst` currently returns neither daily bars, aggregated candles, nor break probabilities. This page assumes a backend read will expose them. Until that read exists, the UI cannot honestly draw the charts or the probabilities.
- Show the up and down probabilities Michael asked for. The backend rates also include a neither / inside share, and the three shares sum to 1. Showing neither is optional unless a later requirement asks for it.
- How many finished bars to draw is still open. The chart needs enough history to judge the current candle.
- The dashboard value chart and the week performance chart are a different series: portfolio, fund, or ticker value over versions or weeks. They are not these candlesticks.

### Confidence input

- Preset buttons write `100`, `75`, `50`, `25`, or `10` into the cadence being edited.
- A custom value is an integer from 0 to 100, matching the backend percent. The version-page fund row already rejects a blank or non-integer share field instead of coercing it to `0`. Confidence input should reject a blank or out-of-range value the same way.
- Each cadence has its own value. Changing weekly leaves monthly and quarterly unchanged.
- Saving writes the active allocation. The existing write is `PATCH /api/v1/fund_version_allocations/{id}/`.
- The current UI saga for that PATCH also sends `version_action` and `modify_shares`. A confidence save should leave those planned-trade fields as they already are, unless a later page owns allocation actions.
- After a save started on this page, reload the allocation. Clear leftover save success from earlier in the session, matching `FundVersionRow`. A failed save shows the error on the page.

### Scope and history

- One page shows one fund and one ticker. It edits one allocation, not every allocation in the fund on one grid.
- The ticker is identified by symbol inside that fund, matching the existing ticker dashboard route `/app/portfolios/:portfolioId/funds/:fundId/tickers/:symbol`.
- Past-version confidence is the `weekly_confidence`, `monthly_confidence`, and `quarterly_confidence` stored on each `FundVersionAllocation` in that fund's version chain for that ticker.
- The trend graph plots those three series against the parent chain, oldest to newest. A useful date is the portfolio version `started_at`, sliced to `YYYY-MM-DD`. The version page already orders neighbors by that calendar day.
- Because `create_new_version` copies the three integers forward, a flat stretch means the value was carried onto the next version. A flat stretch is not by itself evidence that the value was reviewed again.
- A version that did not allocate that ticker has no point for that ticker.
- Nested allocations on `GET /api/v1/portfolio_versions/{id}/` are value snapshots: `ticker_symbol`, `start_value`, `end_value`, `position_value`, and `cost_basis`. They omit the three confidence integers.
- `GET /api/v1/fund_versions/` can nest allocations with those integers. The backend list accepts `portfolio_version`, `fund`, or `active`. The current UI saga sends only `portfolio_version`. A fund-scoped history walk needs a `fund` filter, or it has to gather each portfolio version's fund-version list.
- Page size is 100. The version page already requests page 1 only. A long chain may need more than the first page.
- Closed-version allocation `position_value` stays live after the version closes. The trend graph plots confidence integers, not that live value.

### Mobile and desktop

- Preset buttons on a phone use a 44px tap target, matching `tapTargetSx` and the version-page Save fund button (`minHeight` 44 on `xs`).
- Custom input can use a numeric keypad (`inputMode: "numeric"`), matching the version-page share fields.
- Candlesticks and the trend graph stay readable at phone width and at desktop width. Hover-only detail is not enough on a phone; the existing charts already treat tap as a first-class inspect action.
- Version-page fund fields already go full width on a phone. Confidence presets and the custom field should wrap the same way.

## Current tools

The Funance UI version page (`src/components/version/`) shows rolled-up fund confidence on each `FundVersionRow`. `terms.confidence` says that page shows the figure and does not edit it. Nested fund rows wait on `GET /api/v1/fund_versions/?portfolio_version=` for `confidence_percentage`. That request is slow, so the figure stays a dash until it returns.

Django admin is still the operational editor for the three allocation integers:

- `FundVersionAdmin` lists each allocation with weekly, monthly, and quarterly confidence, and a range reading beside each cadence.
- `FundVersionAllocationAdmin` edits one allocation, including the three confidence integers and the same range readings.

Those range readings leave confidence unchanged. Issue #125 asked whether confidence should update automatically or be proposed. The 18 Dec 2026 note on that issue recommends leaving the integers to the review.

## Out of scope for this first page

- Editing more than one fund or more than one ticker at once.
- Writing confidence from break probabilities or from the Monday look note.
- Fund `portfolio_shares`, fund or allocation `version_action`, `modify_shares`, and apply. Those stay on the version page or a later fund-version page. See `docs/portfolio-version-view.md`.
- Shopping list and the rest of fund adjustments.
- Rolled-up fund `confidence_percentage` as an editable field. That figure is computed from the allocations.
- Portfolio-version cash, sale revenue, dividend revenue, cost-basis change, and value change. Those figures stay on the version page.

## Data

Current reads and writes that already exist:

| Request | What it is for |
| --- | --- |
| `GET /api/v1/fund_versions/?portfolio_version=` | Fund versions for one portfolio version, with nested allocations and the three confidence integers. This is the list the version page already loads. |
| `GET /api/v1/fund_versions/?fund=` | Fund versions for one fund. The backend accepts this filter. The current UI saga does not send it. |
| `GET /api/v1/fund_version_allocations/{id}/` | One allocation |
| `PATCH /api/v1/fund_version_allocations/{id}/` | Save `weekly_confidence`, `monthly_confidence`, and `quarterly_confidence` |

Still needed from the backend, unless a later note finds another source:

- Daily or already aggregated weekly, monthly, and quarterly OHLC bars for one ticker
- Break-up and break-down probabilities for the current incomplete candle of each cadence

`GET /api/v1/fund_versions/?portfolio_version=` is already slow on the version page, about 21 seconds for one closed version. A confidence history graph that walks every portfolio version should not fire that portfolio-wide list once per version if a fund-scoped list is enough.

## Route and entry

The exact path is still open. The page belongs with one ticker in one fund.

Natural entries that already exist:

- The ticker dashboard page `/app/portfolios/:portfolioId/funds/:fundId/tickers/:symbol`
- The active portfolio version page `/app/portfolios/:portfolioId/versions/:versionId`, which already shows the fund and waits on a later page for per-ticker confidence

Record the settled route here before building it.

Edits apply to the active fund version's allocation. Closed versions stay on the trend graph as history.

## What is built

On `master`, the version page shows rolled-up fund confidence and does not edit allocation confidence. Confidence editing in this UI is still issue #69. `FundAdjustments.tsx` remains unused leftover from the old week page. There is no candlestick chart and no confidence-trend graph yet.

## Later

- Settle the route and entry, and record them here.
- Backend read for candlesticks and incomplete-candle break probabilities.
- Teach the UI fund-versions list to filter by `fund` if the history graph needs that walk.
- Decide whether recommendation should turn off after a save in the current period, and add a per-cadence timestamp if it should.
- Decide how many finished bars each candlestick chart shows.
- Decide whether the neither / inside share appears beside up and down.
- Optional API refusal of allocation writes on a closed fund version.

## Ordered steps

1. Save this understanding document.
2. Settle route and entry, and record them here.
3. Load one active allocation, its past-version confidence, and the cadence recommendation.
4. Show weekly, monthly, and quarterly candlesticks and the incomplete-candle break probabilities.
5. Add preset buttons, custom input, and save.
6. Add the past-version confidence trend graph.
7. Check the page on a phone and on a desktop.
8. Later: automatic or proposed confidence updates, if issue #125 changes the review.

Step 1 is this document. Steps 2 through 8 are still later work.
