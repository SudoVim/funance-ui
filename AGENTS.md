# AGENTS.md

Funance UI (`SudoVim/funance-ui`) is the React app for a personal portfolio tracker. The API is the sibling Django repo `SudoVim/funance` at `~/projects/funance`.

Read this file before a multi-step change. Update **Progress** when work lands on `master` or a direction changes. Keep that section short; git history holds the detail.

## Refactors

Minor and medium refactors are okay when they clean the project up. Do them. A cleanup can stand on its own; it does not need a feature request.

Leave a rewrite alone. Do not fold a behavior change into a cleanup so the diff hides what actually changed. When a refactor is more than a few lines, put it in its own commit.

## Commands

`package.json` is the source of truth. `README.md` is still the Create React App template and is wrong (it mentions port 3000 and `npm run eject`).

```bash
npm start          # Vite dev server
npm test           # vitest watch
npx vitest run     # CI test run
npm run check-format
npm run build      # tsc --noEmit is not separate; build is tsc && vite build
```

CI (`.github/workflows/validate-react.yml`) runs `npm ci`, `npm run check-format`, `npx vitest run`, and `npm run build` on Node 22.

Vite's default port is 5173. On this machine 5173 is a different app, and this project is served at http://127.0.0.1:5174. Confirm which process owns the port before starting another server.

`gh` must run from this repo. The same GitHub user also owns `SudoVim/funance`, and `gh` follows the current directory.

## Map

- `src/components/root/router.tsx` — `/` sends an authenticated user to `/app`. `/login` is public. `/app` is the home dashboard. Accounts, funds, and the week wizard are children of `/app`.
- `src/components/root/Top.tsx` — full-width sticky header, page content in a centered card up to 1200px. The header title **Funance** links to `/app`.
- `src/components/dashboard/` — one card per portfolio: cash, market value, total value, cost basis, unrealized gain, unrealized return, realized profit, a stacked value chart, the allocation, and the best and worst weeks. Annualized return is the value-weighted yearly gain on shares still held. Labels and their explanations live in `src/components/terms.ts`, and each label is a dotted tooltip. Each fund name in the rows above the value chart, each fund's band on that chart, each fund's slice of the allocation, and the label under that slice are links to `/app/portfolios/:portfolioId/funds/:fundId`, where that fund's market value, annualized return, purchases, proceeds, and dividends are the page. The fund chart stacks that fund's tickers the way the portfolio chart stacks funds, and the fund page has the same allocation bar for those tickers. Each ticker name in the rows above that chart, each ticker band, each ticker slice of the fund's allocation, and the label under that slice link to `/app/portfolios/:portfolioId/funds/:fundId/tickers/:symbol`, which repeats the fund page for that ticker. The portfolio, fund, and ticker views share `ScopeLayout`, `HoldingSummary`, `FigureRow`, and `ScopeCharts` in `scope.tsx`. The ticker view has no allocation bar.
- `src/components/week/` — the This week wizard. Steps are Accounts, Performance, Version (`src/components/week/steps.ts`). URLs are `/app/week/accounts`, `/app/week/performance`, and `/app/week/version`. `/app/week` and unknown steps replace the URL with accounts. The route is `week/:step?` so `Week` stays mounted. Tabs, Prev, and Next are links. Changing the portfolio returns to accounts.
- `src/features/week/` — portfolios, versions, weeks, fund versions, cash, and performance sync. `filteredListKey` is `page:portfolio:portfolioVersion`, so two portfolios do not share one cache slot.
- `src/features/api/request.ts` — `VITE_API_URL` or `http://localhost:8005/api/v1/`. Auth is `localStorage` `auth.token` and `auth.expiry`.
- `src/index.tsx` — theme primary `#169231`, secondary `#d42769`.
- `src/test/shallow.tsx` — the usual renderer. `useEffect` does nothing unless a test mocks `react`. `find()` matches component names, not CSS selectors. Function-component children are not executed, so overlay text is read from props.

UI changes are verified in the browser when a server is available, not only by a screenshot of the first paint. Tests belong in this repo. Do not add tests in the Django repo.

## Easy to get wrong

- Portfolio value is not a daily mark. `portfolioValuePoints` builds it from portfolio-version snapshots. Use `start_value` / `start_cash` at `started_at`, `end_value` / `end_cash` at `ended_at`, and for the active version a today point of `current_value` + `current_cash` with each fund's live `position_value`. Do not use live `position_value` for a past date. Same calendar day collapses; a later priority wins. The chart stacks each fund and cash from zero so the bands add up to the total. A leftover gap is an Other band. The chart ranges are 1M, 3M, YTD, 1Y, 2Y, 5Y, and All. The default is 1Y, stored as the `range` query on the portfolio, fund, and ticker pages. Each window carries the previous snapshot forward to the window start. Links between those pages keep the selected range. Weekly realized profit, the best and worst weeks, the weekly yield, and the weekly chart use weeks inside that window. Cash, market value, total value, cost basis, unrealized gain, annualized return, and the allocation are the latest snapshot. Fund and ticker purchases, proceeds, and the other activity figures stay all-history totals.
- Slice timestamps to `YYYY-MM-DD` before formatting. Parsing a full ISO string with dayjs shifts the calendar day in US Central.
- `sale_interest` is a semiannual bond-equivalent yield fraction, not dollars. The cards and the weekly chart call it bond equivalent yield. `percent()` expects that fraction (`0.01` renders as `1.00%`). Annualized return is a different number: the value-weighted annualized gain of lots still held, marked to today's price, from `GET /portfolios/{id}/available_interest/`. The API field is still `available_interest`. Realized profit, the best and worst weeks, and the bond equivalent yield stay on the portfolio. Realized profit is sale gains plus dividends, interest, and other income. It is not a change in market value. A fund page links from the rows above the value chart, from that fund's chart band, from its allocation slice, and from the label under that slice. The page shows that fund's market value, annualized return, and lifetime purchases, proceeds, net invested, realized gain, bond equivalent yield, and dividends. Net invested is purchase dollars minus the dollars recorded on sales, not the cost basis of shares still held. Dividend return is dividend revenue divided by net invested. Total profit is realized gain plus dividend revenue. A ticker page uses `GET /portfolios/{id}/funds/{fund_id}/tickers/{symbol}/activity/` and `.../available_interest/` for that same row of figures, and its chart is that ticker's value. Cost basis is what was paid for the shares behind Market value. Unrealized gain is market value minus that cost. Unrealized return is that gain divided by cost basis, and it is blank when the cost basis is zero. Ticker bands use each allocation's `start_value`, `end_value`, and live `position_value` from the portfolio-version payload. A fund with no allocation values stays one band. The portfolio chart does not expand those allocations.
- Weekly realized-profit bars are chronological even though the API returns newest first. Hovering a bar outlines it and dims the others. Hovering a value band names that piece, its share of the total, and the total value.
- `FundAdjustments.tsx` is unused. Fund adjustments and the shopping list were removed from the week page on purpose and still need a later page.

## Git

Default branch is `master`. Feature branches are `feature/<topic>`. Commit subjects are one short imperative sentence about why. Pull requests use a merge commit. A stacked PR targets the parent feature branch, then `master` once that parent has merged.

After a pull request merges into `master`, delete that feature branch on the remote and locally. The repo deletes the head branch on merge. If the remote branch is still there, delete it. Leave a branch that is the head or the base of an open pull request.

Do not commit, push, or open a pull request unless the user asks.

## Progress

On `master` as of 2026-12-08, through the merge of #49 (`d93a992`):

- Accounts, funds, and a week wizard that saves brokerage cash, an activity file, and a position parse, then syncs performance.
- Weekly profit bars with a yield toggle and a four-week average (#47).
- Week steps have their own URLs, and Version is last (#48).
- Home is a portfolio dashboard: stacked value over the last year, the current mix, weekly profit, and the best and worst weeks. The header title returns there (#49). The latest-action line was removed because it was not useful.

Not built yet:

- A page for fund adjustments and the shopping list. `FundAdjustments.tsx` is the leftover component.
- `README.md` still describes Create React App.
- In `~/projects/funance` on `mr/local-cors`, a document PATCH (`holdings/api.py`) and Fidelity parser updates (`holdings/fidelity.py`) are local only. The activity-file replace in this UI depends on that PATCH. The user opens backend pull requests.
