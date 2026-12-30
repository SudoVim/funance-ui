# Testing notes

## Fund version preview integration (`FundVersionPage.preview.test.tsx`)

The preview tests mount a real `FundVersionPage` with a small Redux store and **no saga middleware**. Any new `week.* /request` action the page dispatches on load or reload must be completed in the test store’s `complete` middleware (same pattern as `week.interest/request` and `week.versionActivity/request`). Otherwise Vitest hangs: the suite uses fake timers while unresolved store work or a render loop keeps the worker busy.

`reload()` on `FundVersionPage` intentionally does **not** depend on `fundEndpoint` in `useCallback` deps. A filled fund retrieve changes that endpoint reference every time; putting it in `reload`’s deps re-runs the mount `useEffect` that calls `reload()` and can loop forever in integration tests and in the browser.
