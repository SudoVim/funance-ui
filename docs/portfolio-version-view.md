# Portfolio version view

Living document for the Funance UI page that shows one portfolio version. Update this file whenever a requirement changes. It starts as the shared picture of the page and later is the documentation for the functionality.

The Django admin change page is the current working tool. It is practical and complete enough to edit a version, and it is a poor design to copy. This note inventories the facts and actions that page exposes, then describes the Funance UI layout that does the same jobs more clearly.

## What this page is

A view of one `PortfolioVersion`, replacing the Django admin change page (`PortfolioVersionAdmin` in `~/projects/funance/funds/portfolio/admin.py`).

A portfolio has one active version. `create_new_versions` opens a new active version, snapshots start cash and start value, and closes the previous version with end cash, end value, and `ended_at`. Closed versions keep `version_summary` prose. The active version leaves that field empty.

Shares on this page are allocation units, not brokerage quantities.

## Active vs closed

The admin page is the same for both. The UI page is not.

**Active version** is the working plan:

- Current cash and current market value are live (`current_cash`, `current_value`).
- Each fund’s current value is live `position_value`.
- You can edit each fund row’s `portfolio_shares`, `version_action`, and `modify_shares`.
- Rolled-up fund confidence is shown, not edited.
- Apply buttons and per-ticker confidence wait for a later fund version page.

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

**Active: this week’s plan.** Lead with live Cash, Market value, and Total value, then the gap between each fund’s budget and its live market value. The fund list is the working surface: confidence, suggested portfolio-share change, and the editable `portfolio_shares`, `version_action`, and `modify_shares`. Start values stay available as context. End figures stay hidden while the version is open.

**Closed: what this version did.** Lead with `version_summary`, then start versus end for cash, market value, total value, and each fund. Show the shares and actions as they were left. No editors.

Shared chrome: portfolio name, Active or Closed, started and ended dates, a way to open another version, and a link to the parent version when one exists.

A later fund version page still owns per-ticker confidence, range readings, allocation actions, and apply.

## Out of scope for this first page

- Fund version page: allocation confidence, range readings, allocation actions, apply.
- Shopping list.
- Creating a new version (already on the week wizard Version step).
- Dashboard charts.

## Data

- `GET /api/v1/portfolio_versions/` and `GET /api/v1/portfolio_versions/{id}/` include nested `fund_versions` with shares, actions, start/end/position value, and budget.
- Nested fund rows do not include `confidence_percentage`. The fuller `GET /api/v1/fund_versions/?portfolio_version=` list does.
- Fund-row edits use `PATCH /api/v1/fund_versions/{id}/` with `portfolio_shares`, `version_action`, and `modify_shares`.
- The week wizard lists versions and can create a new one. `FundAdjustments.tsx` is unused leftover from the old week page.

Closed-version fund rows must use `end_value`. Live `position_value` on a nested fund version is today’s holding value, even after the portfolio version has closed.

## Route and entry

- The page is `/app/portfolios/:portfolioId/versions/:versionId`.
- `/app/portfolios/:portfolioId/versions` opens that portfolio’s active version, or the newest version when none is active.
- Each dashboard portfolio card links to the active version when `active_version` is set, and otherwise to `/versions`.
- The week wizard Version step links to the selected version. After Create new version succeeds, the wizard opens the new version page.
- The version page itself can open another version of the same portfolio, the parent version, and the portfolio dashboard.

Whether a later backend change should refuse writes to a closed version is still open.

## What is built

- The page lives in `src/components/version/`.
- `GET /api/v1/portfolio_versions/{id}/` loads the version. `GET /api/v1/fund_versions/?portfolio_version=` fills confidence and the other fund-version fields.
- Active fund rows save through `PATCH /api/v1/fund_versions/{id}/`.
- The dashboard card and the week wizard Version step open this page.

## Ordered steps

1. Save this understanding document.
2. Settle route and entry, and record them here.
3. Load one version, including the fund fields the page needs.
4. Closed version page.
5. Active version plan view.
6. Active version edits.
7. Entry points from the dashboard and the week wizard.
8. Later: fund version page, shopping list, and an optional API refusal of writes to a closed version.

Steps 1 through 7 are in the working tree. Step 8 is still later work.
