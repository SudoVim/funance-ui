---
schema: 1
id: date-slice-before-dayjs
title: Slice timestamps to YYYY-MM-DD before formatting
non_obvious: true
status: proposed
verified_by: ""
verified_at: ""
areas:
  - src/components/dashboard
  - src/components/week
---

## Pattern

API timestamps are ISO strings. Parsing the full string with dayjs shifts the calendar day in US Central.

Slice to the first ten characters (`YYYY-MM-DD`) before comparing, sorting, or displaying a calendar day. `valueHistory.ts` already does this via `day()`.

## Seen in

Dashboard value history and week date displays.

## Do / Don't

- Do: `value.slice(0, 10)` (or the shared helper) before dayjs formatting or day comparisons.
- Don't: `dayjs(isoTimestamp).format(...)` on a raw ISO timestamp when you need a calendar day.
