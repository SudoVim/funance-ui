# AGENTS.md

Funance UI (`SudoVim/funance-ui`) is the React app for a personal portfolio tracker. The API is the sibling Django repo `SudoVim/funance` at `~/projects/funance`.

Read this file before a multi-step change. Update **Progress** when work lands on `master` or a direction changes. Keep that section short; git history holds the detail.

Documentation index: `docs/README.md` (living page notes, patterns, planning).

For non-obvious behavior, read `docs/patterns/` and only rely on notes with `status: verified`. Ask a human to verify a `proposed` note before a change depends on it.

## Open issues

At the start or the end of a session, check the open GitHub issues (`gh issue list`, or the GitHub API) and remind Michael of them. Briefly list each issue's number and title. Only remind him. Do not start work on an issue unless he asks.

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

CI (`.github/workflows/validate-react.yml`) runs `npm ci`, `npm run check-format`, `npx vitest run`, and `npm run build` on Node 22. That build does not receive a deploy URL. The committed `.env` stays `http://localhost:8005/api/v1/`.

`Dockerfile` is the static image. `docker build --build-arg VITE_API_URL=http://localhost:8005/api/v1/ .` requires that arg, and it has to end in `/`, because `pathToURL` concatenates onto it. Vite inlines it. The runtime image is unprivileged nginx on port 8080 and does not read the URL again.

Vite's default port is 5173. On this machine 5173 is a different app, and this project is served at http://127.0.0.1:5174. Confirm which process owns the port before starting another server.

`gh` must run from this repo. The same GitHub user also owns `SudoVim/funance`, and `gh` follows the current directory.

## Map

- `src/components/root/router.tsx` — `/` sends an authenticated user to `/app`. `/login` is public. `/app` is the home dashboard. Accounts, funds, portfolio versions, and the week wizard are children of `/app`. A portfolio version is `/app/portfolios/:portfolioId/versions/:versionId`. `/versions` opens the active version. The shopping list is `/app/portfolios/:portfolioId/shopping-list`.
- `src/components/root/Top.tsx` — full-width sticky header, page content in a centered card up to 1200px. The header title **Funance** links to `/app`.
- `src/components/dashboard/` — one card per portfolio: cash, market value, total value, cost basis, unrealized gain, unrealized return, realized profit, a stacked value chart, the allocation, and the best and worst weeks. Annualized return is the value-weighted yearly gain on shares still held. Labels and their explanations live in `src/components/terms.ts`, and each label is a dotted tooltip. Each fund name in the rows above the value chart, each fund's band on that chart, each fund's slice of the allocation, and the label under that slice are links to `/app/portfolios/:portfolioId/funds/:fundId`, where that fund's market value, annualized return, purchases, proceeds, and dividends are the page. The fund chart stacks that fund's tickers the way the portfolio chart stacks funds, and the fund page has the same allocation bar for those tickers. Each ticker name in the rows above that chart, each ticker band, each ticker slice of the fund's allocation, and the label under that slice link to `/app/portfolios/:portfolioId/funds/:fundId/tickers/:symbol`, which repeats the fund page for that ticker and adds a **Held** figure for live brokerage share count (`docs/ticker-dashboard.md`). The portfolio, fund, and ticker views share `ScopeLayout`, `HoldingSummary`, `FigureRow`, and `ScopeCharts` in `scope.tsx`. The ticker view has no allocation bar.
- `src/components/week/` — the This week wizard. Steps are Accounts, Performance, Version (`src/components/week/steps.ts`). URLs are `/app/week/accounts`, `/app/week/performance`, and `/app/week/version`. `/app/week` and unknown steps replace the URL with accounts. The route is `week/:step?` so `Week` stays mounted. Tabs, Prev, and Next are links. Changing the portfolio returns to accounts. The Version step is lock-aware (`docs/week-version-step.md`): **Open version** follows the version dropdown; lock, rollover, and shopping list target the active version. Creating a new version opens that version page.
- `src/components/shopping/` — the shopping list checklist at `/app/portfolios/:portfolioId/shopping-list`. The living note is `docs/shopping-list.md`. Sells come before buys. Checks are saved on the active portfolio version.
- `src/components/version/` — one portfolio version, one fund version, and one allocation's confidence. The living notes are `docs/portfolio-version-view.md`, `docs/fund-version-view.md`, and `docs/confidence-update.md`. An active version is the working plan: live cash and market value, fund budget and budget gap, confidence, and edits to portfolio shares, version action, and modify shares. Modify shares is editable only when the selected action uses it. A closed version is history: stored summary, start versus end, sale revenue, dividend revenue, cost-basis change, value change separate from cost basis, fund budget, and read-only shares and actions. The version action sits beside the fund name as a bordered pill, and the active select uses the same add and remove colors. A HOLD fund whose positions still buy or sell-remove shares reads add individual, remove individual, or adjust mixed. Each fund name links to that fund’s dashboard page. Each fund row also links to `/app/portfolios/:portfolioId/versions/:versionId/funds/:fundVersionId`, where that fund’s positions, confidence integers, range readings, allocation actions, and apply are the page. Each position links to `/app/portfolios/:portfolioId/versions/:versionId/funds/:fundVersionId/tickers/:symbol`, where that ticker’s weekly, monthly, and quarterly confidence, candlesticks, break probabilities, and past-version trend are the page. An active confidence page edits the three integers. A closed confidence page is read-only. Funds are ordered by the largest absolute change. The summary card uses the same tone as Total value. Closed fund values use `end_value`, not live `position_value`. The versions list loads after the version retrieve.
- `src/features/week/` — portfolios, versions, weeks, fund versions, cash, and performance sync. `filteredListKey` is `page:portfolio:portfolioVersion`, so two portfolios do not share one cache slot.
- `src/features/api/request.ts` — `VITE_API_URL` or `http://localhost:8005/api/v1/`. Auth is `localStorage` `auth.token` and `auth.expiry`.
- `src/index.tsx` — theme primary `#169231`, secondary `#d42769`.
- `src/test/shallow.tsx` — the usual renderer. `useEffect` does nothing unless a test mocks `react`. `find()` matches component names, not CSS selectors. Function-component children are not executed, so overlay text is read from props.

UI changes are verified in the browser when a server is available, not only by a screenshot of the first paint. Tests belong in this repo. Do not add tests in the Django repo.

## Patterns

Non-obvious rules live in `docs/patterns/`, one file per pattern, same schema as `SudoVim/funance`. Agents may read `proposed` notes; they only rely on `verified`. When a pull request changes behavior a pattern describes, update that note in the same pull request and ask a human to verify it.

| id                              | title                                              |
| ------------------------------- | -------------------------------------------------- |
| `portfolio-value-from-versions` | Chart value from portfolio-version snapshots       |
| `endpoint-slice-lifecycle`      | Endpoint empty → loading → filled                  |
| `date-slice-before-dayjs`       | Slice timestamps to `YYYY-MM-DD` before formatting |
| `bond-equivalent-vs-annualized` | Bond equivalent yield vs annualized return         |
| `weekly-profit-bar-order`       | Weekly profit bars are chronological               |
| `app-route-scroll-to-top`       | Scroll to top on `/app` route changes              |

## Easy to get wrong

- Chart / scope value history → `portfolio-value-from-versions`
- API `Endpoint` state and feature modules → `endpoint-slice-lifecycle`
- Calendar days from ISO timestamps → `date-slice-before-dayjs`
- Yield, annualized return, realized vs unrealized figures → `bond-equivalent-vs-annualized`
- Weekly profit bar order and chart hover → `weekly-profit-bar-order`
- Client-side navigation scroll position on `/app` routes → `app-route-scroll-to-top`
- Portfolio version page payloads, fund vs position actions, and the HOLD pill → `docs/portfolio-version-view.md`
- Fund version page, allocation actions, and apply → `docs/fund-version-view.md`
- Allocation confidence integers, candlesticks, and the past-version trend → `docs/confidence-update.md`
- Shopping list netting, sells before buys, threshold, close-out, and server-backed checks → `docs/shopping-list.md`
- Nested `portfolio_versions` allocations are value snapshots. Allocation `version_action` is on `GET /api/v1/fund_versions/?portfolio_version=`.
- Fund actions (`HOLD_AND_ADD`, `HOLD_AND_REMOVE`) are not position actions (`BUY`, `SELL_REMOVE_SHARES`).
- `FundAdjustments.tsx` is unused. Fund adjustments were removed from the week page on purpose and still need a later page. The shopping list is `docs/shopping-list.md`.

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

- A page for fund adjustments. `FundAdjustments.tsx` is the leftover component.
- `README.md` still describes Create React App.

Planning gaps for requested UX improvements: `docs/planning/improvement-areas-gap-analysis-2026-12-27.md`.
