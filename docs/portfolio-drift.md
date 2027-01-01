# Portfolio weight drift

The portfolio dashboard and the **active** portfolio version page show a **Weight drift** table. It reads `GET /api/v1/portfolios/{id}/drift/` and compares three portfolio-wide mixes per ticker on the active portfolio version:

| Layer        | Meaning                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| **Template** | Target mix from linked fund templates (`target_shares / fund shares`). Blank when any fund allocating that ticker has no template. |
| **Planning** | Mix from active allocation budgets (summed across funds).                                                                          |
| **Holdings** | Live market-value mix (same rollup as the shopping list; uses `current_price`, not a historical as-of price).                      |

Pairwise gaps are **Plan − template**, **Hold − plan**, and **Hold − template**. Rows include only tickers on an active fund allocation; extra brokerage holdings without an allocation are omitted.

## Controls

- **Compare** sets `basis` on the request (`holdings_vs_planning` default). The API still returns every pairwise field; the table bolds the column that matches the selected basis and sorts rows by that gap.
- **Breach band %** optionally sets `absolute_band_pct` (percent points). When set, cells wider than the band show a **Breach** chip (`abs(delta) > band`).
- **as_of** is the user's local calendar day for the visit, echoed on the payload for trade-window context elsewhere; it does not reprice holdings.

## Links

- **Shopping list** — dollar gaps and trade hints for the same active version.
- **Fund glide** (version page and dashboard when an active version exists) — opens the active portfolio version where each fund's template panel supports glide and sync targets. This UI does not snap planning to template in one step.

## Empty and partial template

- No active version or no in-scope allocations → empty table copy.
- `template_weight: null` on a row → template column and template-related deltas show **—**, with a footnote that some funds lack templates.

## Code map

| Path                                           | Role                                        |
| ---------------------------------------------- | ------------------------------------------- |
| `src/features/week/`                           | `drift` endpoint slice and `loadDrift` saga |
| `src/components/drift/PortfolioDriftPanel.tsx` | Table, controls, links                      |
| `src/components/drift/driftView.ts`            | Sorting, signed percent, band parsing       |
| `src/components/dashboard/PortfolioCard.tsx`   | Dashboard embed                             |
| `src/components/version/VersionPage.tsx`       | Active version embed only                   |

Tests: `src/components/drift/*.test.ts(x)`, `src/features/week/sagas.test.ts`.
