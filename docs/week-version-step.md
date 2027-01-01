# Week wizard — Version step

The third step (**Version**) of `/app/week` is a lock-aware handoff panel for the portfolio’s **active** version. Accounts and Performance stay the weekly brokerage and chart work; this step does not replace the portfolio version, shopping list, or confidence pages.

## States

| Active version                      | What the step shows                                                                                                                                                                                         |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Planning open (`committed_at` null) | **Planning open** copy; **Lock version**, **Create new version** (with copy that rollover closes the current version), links to open the version and shopping list                                          |
| Plan locked (`committed_at` set)    | **Plan locked** with committed date; **Start next portfolio version** with a confirmation dialog before `POST …/create_new_versions/`; version and shopping links (checks read-only until the next version) |

Lock and rollover always apply to the **active** version. **`versionPlanningEditable()`** in `src/components/version/versionView.ts` (`active && committed_at == null`) matches the portfolio version page and shopping list.

## Links

- **Open version** — `portfolioVersionPath` for the id in the **Version** dropdown (active or previous).
- **Shopping list** — active portfolio only; list checks follow lock on the active version.
- **Lock version** — `POST /api/v1/portfolio_versions/{id}/commit/` when planning is open; the week page refetches the versions list after success.

Implementation: `src/components/week/VersionStepPanel.tsx`, wired from `Week.tsx`.
