# Handover — Admin refresh route for the testing account (item 10)

Date: 2026-12-06. The agreed alternative to the blocked service-role key:
the refresh now runs inside the app, on the server, with the key the
server already holds as a Vercel env var. No key is ever pasted, shown,
logged or stored by this feature.

## What was already there (found while scoping)

The app ALREADY had an in-app refresh: Settings → "Content & testing
updates" → "Refresh my calculations" (ReseedCatalog.tsx) drives
`/api/dev/seed?scope=examples`, one example per POST with progress +
resume. What was wrong with it is the IDENTITY: that route runs
`refreshTestingExample` with the caller's session context (the caller's
workspace, the caller's RLS-scoped client). That happens to land right
when the caller is the testing account itself, but it is the wrong
identity by construction — any other admin would refresh a different
workspace's project, and every write depends on that admin's RLS
policies. The infra script (infra/scripts/refresh-testing-account.cjs)
instead pins the DEMO identity with the admin client and verifies it
(getUserById email + membership owner) before running.

Ground truth checked 2026-12-06: DEMO_USER_ID
8c98acce-858f-4c5d-9d32-4252b2f859cd (kayb32851@gmail.com) holds exactly
one membership — owner of DEMO_WORKSPACE_ID
c9adac0c-3422-4d58-b167-53bc7b3c1eb2 (the calculation-checks workspace).

## What was built

- NEW `apps/web/src/app/api/admin/refresh-testing-account/route.ts`:
  GET returns the plan (the 102 examples); POST `?module=…&example=…`
  refreshes ONE example and returns its result. Both run against a
  pinned DEMO context — `getAdminClient()` + DEMO_USER_ID +
  DEMO_WORKSPACE_ID — exactly like the script. POST verifies the
  testing identity first (getUserById email must be
  kayb32851@gmail.com; membership must be owner of the demo workspace),
  and fails loudly on a mismatch instead of refreshing someone else's
  examples. Gate mirrors `/api/admin/ingest-knowledge`: SEED_TOKEN
  header (timing-safe compare) OR signed-in user's
  `profiles.role_global === "admin"`; non-admins get 403. Rate limit:
  same exemption as `/api/dev/seed` — admins and valid tokens skip
  the guard (a full run is 1 plan GET + 102 POSTs, which a 10/min
  budget can never finish); strangers hit 10/min before the 403.
  `maxDuration = 60`.
- `apps/web/src/components/settings/ReseedCatalog.tsx`: the "Refresh my
  calculations" button now drives the new route for the examples scope
  (plan GET + one POST per example, same response shape, same resume
  store — a run that stops part-way still resumes from the examples
  already done). The catalog publish still goes through /api/dev/seed.
  Copy now says the refresh runs "on the testing account".
- `apps/web/src/middleware.ts`: `/api/admin/refresh-testing-account`
  added to PUBLIC_PREFIXES so a token-only caller is not 307'd to
  /login before the route's own token-or-admin check (same reasoning
  as /api/dev/seed). The route still enforces auth itself.
- `/api/dev/seed` scope=examples is LEFT untouched (SEED_TOKEN
  automation + docs reference it).

## The 60-second caveat (handled by design)

102 examples cannot fit in one Vercel Hobby function call (60s), so
the route refreshes one example per request and the button drives the
batch one by one with a progress bar and resume — the same pattern the
older examples scope already used. No silent timeout: a run that
stops part-way reports which examples failed and retries only those.

## Verification

- Typecheck: 0 errors (TSC_EXIT:0).
- Build: BUILD_EXIT:0 (~187 s).
- Push: 2d02f0c3 (4 files: route, ReseedCatalog, middleware, handover),
  HEAD confirmed in the push response.
- Deploy: buildId Id1zvnmS8weWs4WQmwA1n (flipped ~19:09 WAT; an
  earlier read showed a stale edge-cached gq10NmUgrOOs0ffnkPFJ8 — the
  cache-busted re-read confirmed the new build).
- Live: GATE FULLY VERIFIED; run still owed. Unauthenticated GET and
  POST to /api/admin/refresh-testing-account both return 403
  `{"ok":false,"error":"Admin access required."}`. Cloud-browser check
  as mide (non-admin) 2026-12-06 19:14–19:15: Settings shows NO
  "Refresh my calculations" button, NO "Content & testing updates"
  section, and no "Refresh"/"testing" matches anywhere on the page;
  the route direct returns the same 403 JSON. Still owed: (b) the FULL
  live run by the owner on his phone (steps below). Item 10 stays
  open until the owner has run it live.

## Owner steps (live run, when he is ready)

1. On his phone, sign in as kayb32851@gmail.com and open Settings.
2. Open "Content & testing updates" and tap "Refresh my
   calculations".
3. Wait for the progress bar to reach 102 / 102. The summary line
   reads e.g. "102 of 102 calculations checked" (or names the
   failures, if any). A failed example can be retried — the retry
   runs only the failed ones.
4. Open the Calculation checks project to see the refreshed results.
   Expected shape (from the 2026-12-06 script run): 102 examples, 0
   failures; "changed" counts how many results moved with the new
   engine, "already current" the rest.

## Notes

- No Learn content changed, so no catalog re-publish is needed.
- The testing account's 102 examples were not touched by this batch
  — only the route that refreshes them.
- No key probes were made; the service-role saga stays closed.
