# Frontend gap analysis: seven improvement areas (2026-12-27)

Michael requested these improvements on 2026-12-27. This note records what the Funance UI already does, what is missing, and how to land the work in small frontend pull requests. Backend dependencies point at the sibling Django repo [SudoVim/funance](https://github.com/SudoVim/funance).

Verified against the `funance-ui` tree on branch `master` at the time this document was written (portfolio version, fund version, and confidence pages are present; see `src/components/version/` and `src/components/root/router.tsx`).

---

## Purpose

Give Michael and future agents a single, code-grounded map from each requested improvement to existing routes, components, API types, and gaps—so implementation PRs stay small, reviewable, and honest about what `funance` must add first.

---

## Share vocabulary (used below)

The UI distinguishes three share counts (see `docs/fund-version-view.md` and `src/components/terms.ts`):

| Name in UI              | API / UI type field                                         | Meaning                                                                                                          |
| ----------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Portfolio shares        | `FundVersion.portfolio_shares`                              | Fund’s allocation units inside the portfolio                                                                     |
| Fund shares             | `Allocation.shares` (funance model `FundVersionAllocation`) | Ticker’s allocation units inside the fund                                                                        |
| Total fund shares       | `FundVersion.shares`                                        | Cap on fund allocation units for that fund version (`remaining_shares` = total minus sum of allocation `shares`) |
| Held / brokerage shares | `Allocation.position_shares`                                | Shares held in the brokerage account                                                                             |

In this repo, allocation rows use the `Allocation` type in `src/features/week/types.ts`, not the Django model name.

---

## Area 1: Total fund shares not visible

### Current codebase (verified)

| Surface                                                                | What is shown                                                                                                                                           | Key files                                                                                   |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Portfolio version (`/app/portfolios/:portfolioId/versions/:versionId`) | Per fund: **portfolio** share count only, as Budget card **detail** (`1000 shares`)                                                                     | `FundVersionRow.tsx` (`terms.budget` detail uses `fund.portfolio_shares`)                   |
| Fund version (`…/funds/:fundVersionId`)                                | **Remaining** unallocated fund units (`remaining_shares`); per-position **fund shares** (`allocation.shares`); Budget detail shows **portfolio** shares | `FundVersionPage.tsx`, `AllocationRow.tsx` (`terms.fundShares`, `terms.remainingShares`)    |
| API                                                                    | `GET /api/v1/fund_versions/{id}/` returns `shares` and computed `remaining_shares`                                                                      | `FundVersion` in `src/features/week/types.ts`; funance `FundVersionSerializer` exposes both |

**Gap:** `FundVersion.shares` (total fund allocation units for the version) is returned by the API but never labeled on the portfolio version page or the fund version header row. Users see remaining pool and per-ticker fund shares, not “total fund shares” or “allocated / total”.

### Proposed PR slice: **Show total fund shares on fund version page** — **Done** (fund version `Figure` with allocated / remaining detail)

- **Scope:** Add a `Figure` (or Budget detail augmentation) for total `fund.shares`, e.g. “Total fund shares” with optional detail “X allocated · Y remaining” using existing `remaining_shares` and `sum(allocation.shares)`.
- **Components:** `FundVersionPage.tsx`, `terms.ts` (new `totalFundShares` label/hint), tests in `FundVersionPage.test.tsx`.
- **Mobile / desktop:** Reuse `FigureRow` wrapping; on narrow screens figures already stack via existing `FigureRow` layout—keep total + remaining on one row when space allows, otherwise full-width figures (same as Budget gap).
- **Backend:** **None** (`shares` already on retrieve).
- **Tests:** Shallow test asserting total appears when `shares` is set on mocked `FundVersion`.

### Proposed PR slice (optional second): **Total fund shares on portfolio version row**

- **Scope:** If Michael wants total at portfolio level too, add subtitle or small figure on `FundVersionRow` when `shares` is on the merged fund row. `VersionPage` builds rows with `mergeFundRows()` in `versionView.ts` (`VersionFundRow`). Today that merge copies portfolio-share fields and `allocationActions` from the list retrieve but **not** `shares` or `remaining_shares`, even though `GET /api/v1/fund_versions/?portfolio_version=` uses `FundVersionSerializer` and already returns `shares`.
- **Components:** Extend `VersionFundRow` + `mergeFundRows()` to pass `shares` / `remaining_shares` through, then show them on `FundVersionRow.tsx`.
- **Backend:** **None** for list payload (field already serialized); UI merge only.

### Assumptions

- “Total fund shares” means **`FundVersion.shares`**, not `portfolio_shares` and not the legacy `Fund.shares` on `/app/funds` create form.
- Showing **allocated / total** next to **remaining** is clearer than replacing remaining.

---

## Area 2: Warning if a position was bought or sold within the last 30 days

### Current codebase (verified)

| Surface                 | Trade / wash context                                                                | Key files                                                                                              |
| ----------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Version planning        | No trade-date or wash-sale UI                                                       | `AllocationRow.tsx`, `FundVersionPage.tsx`                                                             |
| Dashboard fund / ticker | Lifetime **activity** aggregates only (`purchased`, `sale_amount`, …)               | `FundActivity` type, `FundPage.tsx`, `TickerPage.tsx`, sagas `loadFundActivity` / `loadTickerActivity` |
| Positions (accounts)    | `Position.quantity` only                                                            | `position-table.tsx`                                                                                   |
| API search (funance)    | No `wash`, `last_purchase`, or `recent_trade` fields found in serializers inspected | `funds/serializers.py` on funance default branch                                                       |

**Gap:** The UI has no data source for “last buy/sell date per ticker (or allocation)” and no warning component.

### Proposed PR slice: **Wash-sale window badge on fund version positions** — **Done** (optional API fields; badge on `AllocationRow` when `last_buy_on` / `last_sell_on` present)

- **Scope:** When `last_buy_at` / `last_sell_at` (or a single `recent_trade_at` + side) is inside 30 calendar days, show a compact warning on `AllocationRow` (badge + `TermLabel` tooltip). On mobile: badge on the ticker title line; on desktop: same line before action select.
- **Components:** New helper alongside `fundVersionView.ts` / `confidenceView.ts` (e.g. `tradeWindowWarning.ts` using `calendarDay` per `date-slice-before-dayjs`), `AllocationRow.tsx`, optional reuse on `ConfidencePage.tsx` header, `terms.ts`.
- **Backend (funance):** Expose per-ticker trade timestamps for the portfolio’s holding accounts, scoped to the version window or “as of today”, e.g. fields on `FundVersionAllocationSerializer` or `GET …/tickers/{symbol}/recent_trades/?days=30`. UI cannot ship without this.
- **Tests:** Unit tests for date math (30-day window, timezone: use `calendarDay` / local date consistent with `date-slice-before-dayjs`).

### Assumptions

- Window is **30 calendar days** in the user’s local timezone, for **realized** buys/sells in linked holding accounts (not planned `version_action` alone).
- Warning is **informational** (tax strategy hint), not a hard block on `BUY` / `SELL_*` saves.
- One badge per position row even if both buy and sell occurred (backend can send `flags: ["buy","sell"]`).

---

## Area 3: See position actions, sales, available, and generations in UI

### Current codebase (verified)

| Concept                                                 | Active version                                                                                                                       | Closed version                                               | Key files                                                                                                               |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| **Position actions** (planned)                          | Editable selects + pills on fund version                                                                                             | Read-only pills                                              | `AllocationRow.tsx`, `fundVersionView.ts` (`POSITION_ACTIONS`)                                                          |
| **Fund actions**                                        | Portfolio version row                                                                                                                | Read-only pill                                               | `FundVersionRow.tsx`                                                                                                    |
| **Sale / dividend revenue (portfolio, version window)** | **Yes** — portfolio-level **Sale revenue** and **Dividend revenue** figures on `VersionPage` (same row as cost basis / value change) | Same figures                                                 | `VersionPage.tsx`, `terms.saleRevenue` / `terms.dividendRevenue`; covered in `VersionPage.test.tsx` for active versions |
| **Per-fund / per-position brokerage sales**             | **No** structured list                                                                                                               | Parsed **Actions** lines inside `version_summary` prose only | `VersionSummary.tsx`, `formatVersionSummary` in `versionView.ts`                                                        |
| **Generations** (dividends, etc.)                       | **No** structured list                                                                                                               | Parsed **Generations** list in summary only                  | Same                                                                                                                    |
| **Available** (interest)                                | Dashboard fund/ticker only                                                                                                           | Same                                                         | `available_interest` via `GET …/available_interest/`, `HoldingSummary` / `AnnualizedReturn`                             |

**Gap:** The portfolio version page already shows **version-window sale and dividend revenue totals** for active and closed versions. What is missing is **per-fund / per-position** brokerage activity for that window, **structured** Actions and Generations (not prose in `version_summary`), and **available interest** next to position planning. Closed versions still depend on parsing summary text for line-item sales and generations.

### Proposed PR slice A: **Version activity panel on portfolio version** — **Done**

- **Scope:** Card below summary figures: **Trades**, FIFO **Sales**, and **Generations** for the version date range, filterable by fund.
- **Components:** New `VersionActivityPanel.tsx` on `VersionPage.tsx`; reuse `money` formatters and `TermLabel`.
- **Backend:** `GET /api/v1/portfolio_versions/{id}/activity/` (funance #169). Prose summary can remain; UI does not parse new formats.
- **Mobile / desktop:** Accordion on `xs`, side-by-side columns from `sm` up; limit rows with “show all” to avoid crowding.

### Proposed PR slice B: **Per-position sales / generations on fund version** — **Done**

- **Scope:** Collapsible “Recent activity” under each `AllocationRow` when API returns rows for that ticker.
- **Backend:** Reuses `GET /api/v1/portfolio_versions/{id}/activity/?fund=` (one fetch per fund version page; per-ticker filter client-side).

### Proposed PR slice C: **Surface available interest on fund version** — **Done**

- **Scope:** Fetch interest once at **fund version** scope (e.g. on `FundVersionPage` via portfolio + fund ids) and show a single figure or per-ticker map passed into rows. Avoid **N+1** calls from every `AllocationRow` to `ticker_available_interest`.
- **Backend:** **None** if existing portfolio- or fund-level interest endpoints suffice; optional batched payload later.
- **Tests:** Mock endpoint in shallow tests; saga coverage optional.
- **Shipped:** One `GET …/portfolios/{id}/available_interest/` on `FundVersionPage`; fund-level `Annualized return` figure only (no per-ticker map—funance has no batched ticker breakdown). Live yield on closed versions with a frozen-version caption in `docs/fund-version-view.md`.

### Assumptions

- “Position actions” in the request means **both** planned `version_action` (already UI) **and** historical brokerage **share actions** (not yet API).
- “Available” means **available interest** (yield on held shares), not available cash (`Portfolio.available_cash` is week wizard / dashboard only).

---

## Area 4: Clicking into confidence lands mid-page (scroll)

**Status (2026-12-30):** Done on branch `feature/scroll-to-top`. `useScrollToTop` in `src/components/root/useScrollToTop.ts` runs from `Top.tsx`; pattern note `docs/patterns/app-route-scroll-to-top.md`.

### Current codebase (verified)

| Behavior                | Evidence                                                                                           |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| Confidence route        | `router.tsx`: `…/tickers/:symbol` → `ConfidencePage`                                               |
| Link from positions     | `AllocationRow.tsx`: `RouterLink` to `allocationConfidencePath(…)` (“Confidence”)                  |
| Scroll to top elsewhere | **Only** week wizard: `Week.tsx` `useEffect` → `window.scrollTo({ top: 0 })` on step change        |
| App shell               | `Top.tsx` renders `<Outlet />` with no scroll handler; `root/index.tsx` uses `RouterProvider` only |
| No `ScrollRestoration`  | Repo-wide grep: no `ScrollRestoration` import                                                      |

### Root cause (verified)

Client-side navigation from a long **fund version** page keeps **`window.scrollY`**. The confidence page mounts new content at the same scroll offset, so the viewport opens on the middle of the tall page (cadence editors / trend chart), not at the title and breadcrumbs.

This is not a bad hash or focus trap in `ConfidencePage.tsx` (no scroll or focus logic there). It is missing **route-change scroll-to-top** (or scroll restoration keyed by pathname).

### Proposed PR slice: **Scroll to top on authenticated route changes**

- **Scope:** Reset scroll on pathname change for **`/app/*`** (not only `/app/portfolios/…`), so dashboard → long pages also start at the top unless product decides otherwise. Prefer a tiny `useScrollToTop` in `Top.tsx` listening to `useLocation().pathname`, or `ScrollRestoration` imported from **`react-router`** (same package as `RouterProvider` in `root/index.tsx`) with `getKey={(location) => location.pathname}`. Confirm the export exists in this repo’s `react-router` version when implementing.
- **Components:** `src/components/root/Top.tsx` or new `src/components/root/useScrollToTop.ts`. Week wizard can keep its step `scrollTo` effect either way.
- **Backend:** **None**.
- **Mobile / desktop:** Same `window` scroll; ensure `behavior: "instant"` or `"auto"` to avoid jank on phones.
- **Tests:** Lightweight test that hook fires on `pathname` change (mock `useLocation`); optional computer-use check on dev server.

### Assumptions

- Michael wants **top of page** (breadcrumbs + ticker title), not scroll to first cadence section.
- Version **Previous / Next** links should also reset scroll (pathname changes).

---

## Area 5: See fund/position confidence change from previous version

### Current codebase (verified)

| Surface               | Confidence shown                                                                                       | Delta from prior version                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Portfolio version row | Rolled-up `confidence_percentage` (`percent()`)                                                        | **None**                                                                        |
| Fund version header   | Same                                                                                                   | **None**                                                                        |
| Allocation row        | `position_confidence_percentage` + three integers                                                      | **None**                                                                        |
| Confidence page       | Editors + `ConfidenceTrendChart` from `allocationHistory`                                              | Graph only; no “Δ vs last week” summary                                         |
| API                   | `GET /api/v1/fund_version_allocations/?fund=&ticker=` → `AllocationHistory` (integers + version dates) | Parent fund version confidence not on row; fund rolled-up % not in history list |

**Gap:** Trend chart answers history visually; there is no explicit **vs previous portfolio version** (or vs parent fund version) on planning rows.

### Proposed PR slice A: **Ticker confidence delta on confidence page** (mostly frontend) — **done**

- **Scope:** From existing `allocationHistory` list, take the **prior** row’s three integers and show `+N` / `−N` / `=` next to each cadence on `ConfidencePage` (active and closed).
- **Components:** `confidenceDelta.ts`, `ConfidenceCadenceDelta.tsx`, `ConfidencePage.tsx`, `terms.ts`.
- **Backend:** funance orders allocation history chronologically when `fund` and `ticker` query params are set (`FundVersionAllocationViewSet.get_queryset`). **Pagination:** page 1 plus last page when the current allocation is not on page 1 (`docs/confidence-update.md`).
- **Tests:** `confidenceDelta.test.ts`, `ConfidencePage.test.tsx`.

### Proposed PR slice B: **Fund rolled-up confidence delta on version pages** (needs parent fetch or API)

- **Scope:** Show delta on `FundVersionRow` and `FundVersionPage` header next to `confidence_percentage`.
- **Backend option 1:** funance adds `previous_confidence_percentage` and/or deltas on `FundVersionSerializer`.
- **Backend option 2:** UI retrieves parent `FundVersion` via `parent` id (extra round trip; acceptable for one fund page).

### Proposed PR slice C: **Position rolled-up delta on allocation row**

- **Scope:** Compare `position_confidence_percentage` to parent allocation’s rolled-up % if funance exposes parent allocation id or previous % on serializer.

### Assumptions

- “Previous version” means **prior portfolio version** in the parent chain (`PortfolioVersion.parent`), not previous ISO week calendar.
- Deltas use **rolled-up %** for fund/position rows and **integer cadence values** on the confidence page.
- Missing parent (first version) shows em dash, not zero.

---

## Area 6: Commit (lock) a portfolio version so it cannot be edited

### Current codebase (verified)

| Mechanism                 | Behavior                                                                                                                                    | Key files                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `PortfolioVersion.active` | When `false`, UI hides editors (`editable={version.active}`) spread across many components                                                  | `VersionPage.tsx`, `FundVersionPage.tsx`, `AllocationRow.tsx`, `FundVersionRow.tsx`, `ConfidencePage.tsx` |
| Closing a version         | Only via **Create new versions** on week wizard (`POST …/create_new_versions/`), which opens a new active version and ends the previous one | `Week.tsx`, `createNewVersions` saga                                                                      |
| API on closed             | funance still allows PATCH on fund versions; UI refuses edits (`docs/portfolio-version-view.md`)                                            | —                                                                                                         |

**Gap:** No way to **lock the active version in place** (stop edits) without starting the **next** version. No `committed` / `locked` flag in UI types or `PortfolioVersionSerializer` fields used by the app.

### Proposed PR slice: **Locked portfolio version UI** (blocked on backend)

- **Scope:** When `locked` (name TBD) is true on an active version: treat like closed for editors—disable inputs, **apply** / **preview** actions, remove position, confidence saves, and **shopping-list check** writes; show “Locked” chip in `VersionPage` title row; hide week wizard “create” if current version locked (product choice).
- **Components:** Centralize editability in `versionView.ts`, e.g. `versionEditable(version)` → `version.active && !version.locked`, and pass `editable={versionEditable(version)}` everywhere instead of duplicating `version.active`. Surfaces include `VersionPage.tsx`, `FundVersionPage.tsx`, `FundVersionRow.tsx`, `AllocationRow.tsx`, `ConfidencePage.tsx`, `Week.tsx`, and `ShoppingListPage.tsx` / check toggles.
- **Backend:** New field e.g. `PortfolioVersion.locked_at` / `is_locked`, `POST …/portfolio_versions/{id}/lock/` (idempotent), reject PATCH on fund/allocation when locked. UI types in `types.ts`, saga for lock action.
- **Mobile / desktop:** Locked chip full width under title on mobile; inline with Previous/Next on desktop.
- **Tests:** Rows receive `editable={false}` when `version.active && version.locked`; lock button dispatches action.

### Assumptions

- Lock is **orthogonal** to `active`: an active version can be locked until Michael runs **create new versions** to roll forward.
- Lock does not delete or rewrite data; it only blocks UI-exposed edits (API should enforce).
- Michael wants a explicit **Lock version** control on portfolio version page, not only admin.

---

## Area 7: See number of ticker shares in a fund

### Current codebase (verified)

| Surface                        | Ticker share count                                                                                               | Key files                                                        |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Fund version position row      | **Fund shares** (`allocation.shares`) as `Figure`; **brokerage** count as Budget detail (`position_shares held`) | `AllocationRow.tsx`, `terms.fundShares`, `terms.heldShares`      |
| Dashboard fund allocation bar  | **Percent** of fund value per ticker; **fund shares** when API sends `shares` on nested allocations              | `AllocationBar.tsx`, `allocationBarShares.ts`, `valueHistory.ts` |
| Dashboard fund page            | “Shares in this fund” copy refers to **annualized return** eligibility, not per-ticker counts                    | `FundPage.tsx` → `HoldingSummary`                                |
| Fund admin `/app/funds`        | Create form has **Total Shares** for new fund entity only                                                        | `funds/create.tsx`                                               |
| Long-term fund allocations API | `FundAllocation.shares` in `features/funds/types.ts`                                                             | Not wired into dashboard scope pages                             |

**Gap:** Depends on which “shares” Michael meant:

- **Fund allocation units per ticker:** Already on fund version page; **not** on dashboard fund/ticker scope or portfolio version fund list.
- **Brokerage shares:** Shown as “N held” on fund version only.
- **Dashboard:** Allocation labels show **name + percent** only.

### Proposed PR slice A: **Ticker fund shares on dashboard fund allocation** — **Done** (optional `VersionAllocation.shares` on allocation-bar ticker labels)

- **Scope:** Extend `AllocationBar` labels (or tooltips) with fund `shares` when nested version allocations include them. Today nested `VersionAllocation` on the portfolio version payload omits `shares` (value fields only).
- **Backend:** Add `shares` to funance `PortfolioAllocationValueSerializer` (or a dashboard-specific endpoint)—same dependency called out in the implementation order table.

### Proposed PR slice B: **Brokerage quantity on ticker dashboard**

- **Scope:** Show `position_shares` on `TickerPage` summary if we add a retrieve that includes live holding quantity (positions list filtered by ticker, or field on activity endpoint).
- **Backend:** May reuse `GET /api/v1/positions/?…` filtered by ticker.

### Proposed PR slice C: **Clarify portfolio version fund list** (minimal)

- **Scope:** On `FundVersionRow`, add fund-share totals in subtitle if list fetch includes per-fund sum of allocation shares (computed client-side from full fund retrieve is too heavy).

### Assumptions

- Primary ask is **fund allocation units per ticker** (`allocation.shares`), visible on **dashboard fund view** as well as fund version (not only planning page).
- Display format: integer + “fund shares” label per `terms.fundShares.hint` (not brokerage counts).

---

## Suggested implementation order

| Order | Slice                                                     | Backend needed                                      |
| ----- | --------------------------------------------------------- | --------------------------------------------------- |
| 1     | Area 4 – scroll to top                                    | No (shipped 2026-12-30)                             |
| 2     | Area 1 – total fund shares on fund version                | No                                                  |
| 3     | ~~Area 5A – confidence deltas on confidence page~~ (done) | No                                                  |
| 4     | Area 7 – dashboard allocation share counts                | Likely small serializer change                      |
| 5     | ~~Area 3C – available interest on fund version~~ (done)   | No                                                  |
| 6     | Area 2 – 30-day trade warning                             | Shipped in UI; requires funance trade-window fields |
| 7     | Area 3A/B – structured sales/generations                  | Yes                                                 |
| 8     | Area 5B/C – fund/position rolled-up deltas                | Optional / small                                    |
| 9     | Area 6 – lock version                                     | Yes                                                 |

---

## Cross-cutting assumptions and open questions

1. **Mobile alongside desktop:** All slices should keep `FigureRow` / MUI `flexWrap` patterns already used on version pages (`minHeight: 44` touch targets on primary buttons). No mobile-first rewrite—desktop density preserved where `sm` breakpoints already widen fields.
2. **Tests:** Prefer shallow tests (`src/test/shallow.tsx`) for new labels and `editable` flags; unit tests for pure formatters (deltas, trade window). Browser verification on `http://127.0.0.1:5174` when a dev server is available (per `AGENTS.md`).
3. **funance pairing:** Several areas expect a parallel gap-analysis or API PR on `SudoVim/funance`; this document does not duplicate backend design—only names endpoints/fields the UI needs.
4. **Issue #69:** Confidence editing is implemented on `ConfidencePage`; remaining confidence work in #69 is separate from deltas and scroll fix unless Michael wants them in the same PR.

---

## Reference: routes and types (quick index)

| Item              | Route                                              | Main component        | Primary API                                                                                  |
| ----------------- | -------------------------------------------------- | --------------------- | -------------------------------------------------------------------------------------------- |
| Portfolio version | `/app/portfolios/:portfolioId/versions/:versionId` | `VersionPage.tsx`     | `GET portfolio_versions/{id}/`, `GET fund_versions/?portfolio_version=`                      |
| Fund version      | `…/funds/:fundVersionId`                           | `FundVersionPage.tsx` | `GET fund_versions/{id}/`                                                                    |
| Confidence        | `…/tickers/:symbol`                                | `ConfidencePage.tsx`  | `PATCH fund_version_allocations/{id}/`, `GET fund_version_allocations/?fund&ticker`, candles |
| Dashboard fund    | `/app/portfolios/:portfolioId/funds/:fundId`       | `FundPage.tsx`        | versions list, `fundActivity`, `available_interest`                                          |

Types: `src/features/week/types.ts` (`PortfolioVersion`, `FundVersion`, `Allocation`, `AllocationHistory`, `FundActivity`).

Living notes: `docs/portfolio-version-view.md`, `docs/fund-version-view.md`, `docs/confidence-update.md`.
