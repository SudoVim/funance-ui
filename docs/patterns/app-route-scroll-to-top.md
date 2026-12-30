---
schema: 1
id: app-route-scroll-to-top
title: Scroll to top on /app route changes
non_obvious: true
status: proposed
verified_by: ""
verified_at: ""
areas:
  - src/components/root/Top.tsx
  - src/components/root/useScrollToTop.ts
---

## Pattern

React Router does not reset `window.scrollY` on client-side navigations. The authenticated shell mounts page content in `Top.tsx` via `<Outlet />` without moving the viewport. A link from a long fund version page to a ticker's confidence route therefore opens with the new page scrolled to the previous offset.

`useScrollToTop` runs in `Top.tsx` and calls `window.scrollTo({ top: 0, behavior: "instant" })` whenever `useLocation().pathname` changes inside `/app` (including `/app` itself). The week wizard still scrolls on step changes in `Week.tsx`; that effect is independent.

## Seen in

`Top.tsx` calls `useScrollToTop`. Confidence links from `AllocationRow.tsx` are the motivating case; any `/app/*` navigation gets the same reset (version Previous / Next, dashboard → fund, and so on).

## Do / Don't

- Do: reset scroll in the app shell on pathname change for `/app` routes only.
- Don't: rely on per-page `useEffect` scroll fixes (easy to miss new routes) or smooth `behavior: "scroll"` on mobile navigations.