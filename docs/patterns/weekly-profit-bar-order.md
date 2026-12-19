---
schema: 1
id: weekly-profit-bar-order
title: Weekly profit bars are chronological
non_obvious: true
status: proposed
verified_by: ""
verified_at: ""
areas:
  - src/components/dashboard
---

## Pattern

Weekly realized-profit bars are drawn in chronological order even though the API returns weeks newest first. Reverse (or otherwise order by date ascending) before rendering.

Hovering or tapping a bar outlines it and dims the others. Hovering or tapping a value band names that piece, its share of the total, and the total value. A tap stays until another point is chosen or the user taps outside the chart.

## Seen in

Dashboard weekly profit chart and the stacked value chart hover behavior.

## Do / Don't

- Do: render weekly bars oldest → newest regardless of API order.
- Don't: plot the API array as-is when newest-first would reverse the x-axis.
