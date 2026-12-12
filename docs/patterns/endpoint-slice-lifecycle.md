---
schema: 1
id: endpoint-slice-lifecycle
title: Endpoint empty → loading → filled
non_obvious: true
status: proposed
verified_by: ""
verified_at: ""
areas:
  - src/features/api/endpoint
  - src/features/funds
  - src/features/holdings
  - src/features/week
  - src/components/utils/forms/endpoint.tsx
  - src/components/utils/alerts/EndpointAlert.tsx
---

## Pattern

API request state is an `Endpoint` discriminated union, not a bare loading boolean:

- empty: never requested
- loading: request in flight
- filled + success: `data`
- filled + failure: `errorData`

`createEndpointSlice` exposes `clear` / `request` / `finish`. Sagas call the HTTP helper, then `handleResponse`, which finishes the slice and optionally runs `request.callback`.

`createIndirectEndpointSlice` keys many endpoints in one map. Week list cache uses `filteredListKey` as `page:portfolio:portfolioVersion`, so two portfolios do not share one cache slot.

UI forms wire through the endpoint form helpers and `EndpointAlert`. Do not invent a parallel loading path next to an `Endpoint`.

Feature modules under `src/features/<domain>/` export `endpoints`, `state`, `selectors`, `actions`, and `sagas`.

## Seen in

`createEndpointSlice` / `createIndirectEndpointSlice`, feature folders under `src/features/`, and the form / alert helpers under `src/components/utils/`.

## Do / Don't

- Do: dispatch `*.request` and let the saga finish the slice.
- Don't: set ad hoc loading flags beside an `Endpoint`.
- Do: key indirect lists so two portfolios (or pages) do not share a slot.
- Don't: read `data` before `isFilled && success`.
