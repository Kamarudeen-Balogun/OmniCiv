# Handover — 2026-12-20 — Command palette is auth-aware both ways

## What Chief reported

On the homepage while signed OUT, the ⌘K palette showed the signed-in set:
a Settings entry at the top, then an ACTIONS section with New analysis
("Run a verified computation"), New project, Toggle theme and Sign out
(screenshot, 2026-12-20). The Sign out entry is the clearest proof — the
palette showed the signed-in set to a signed-out visitor.

## What was found (verified live, not guessed)

- The palette (`components/command/CommandPalette.tsx`) is mounted by
  `SiteHeader` on public pages and by `AppShell` inside the app, and it
  rendered the same static nav (Dashboard, Methods & tests, Projects,
  Materials, Knowledge base, Learn, Reports, Settings) and actions (New
  analysis, New project, Toggle theme, Sign out) for everyone, with no
  notion of signed-in vs signed-out.
- `/api/search` (the live index) 307-redirected anonymous requests to
  `/login` — so the workspace index groups were already empty for a
  signed-out visitor (the fetch follows the redirect, reads the login
  page's HTML, `r.json()` throws, index stays null). The leak was the
  STATIC nav/actions, not the index. All eight nav destinations 307 to
  `/login` when hit anonymously (verified live: /methods, /knowledge,
  /learn, /dashboard, /materials, /reports, /settings, /projects).
- Chief's correction (2026-12-20): methods are login-gated too, so method
  search does NOT belong in the signed-out palette either. Rule: visitors
  get public pages only; members get member actions only — no public-page
  list for members.

## What changed

- `components/command/CommandPalette.tsx`: the palette resolves signed-in
  state from the browser session on mount (local, no network) and keeps it
  fresh via `onAuthStateChange`; defaults to signed-out until proven
  otherwise, so the safe set is what a signed-out visitor sees even before
  the check resolves. Demo mode (auth off) counts as signed in.
  - Signed OUT: only the public pages — Home (/), Try it (/try), Docs
    (/docs), Verify a calculation (/verify), Donate (/donate), Sign in
    (/login). No actions at all (no New analysis, New project, Settings,
    Sign out, Toggle theme — the header itself still carries a theme
    toggle). Placeholder reads "Search pages…". Terms/Privacy stay in the
    footer, not the palette.
  - Signed IN: exactly the previous set — the 8 member destinations, New
    analysis, New project, Toggle theme, Sign out, plus the full workspace
    index. No public-page list.
  - The two nav lists are separate typed consts (the icon literals kept
    their `IconName` type through the ternary — a spread-ternary version
    failed typecheck with `string is not assignable to IconName`).
- `app/api/search/route.ts`: a signed-out caller now gets an explicit
  empty index (`authenticated: false`, every array empty) instead of
  relying on the 307-to-login + JSON-parse-failure accident. Signed-in
  callers get the full index, unchanged. (An earlier draft of this batch
  served the public methods/standards catalog to visitors; Chief's
  correction removed that — the catalog `ctx` plumbing added for it in
  `lib/db/methods.ts` / `lib/db/knowledge.ts` was reverted, both files
  byte-identical to remote HEAD again.)
- `middleware.ts`: `/api/search` added to `PUBLIC_PATHS` so anonymous
  palette opens reach the route and get the designed empty response.
  Rate limit (60/min) unchanged.
- `components/site/SiteHeader.tsx`: comment corrected — the palette is
  auth-aware in both directions; the old claim ("still navigates and runs
  actions" signed-out, index "degrades gracefully") was the bug's own
  description.

## Verification

- Typecheck clean (`./node_modules/.bin/tsc --noEmit --incremental false`).
- Full web build clean (dummy Supabase env, exit 0).
- Live (pre-push): `/api/search` anonymous → 307 to `/login`; all eight
  nav destinations anonymous → 307 to `/login`; homepage buildId
  `uBBuNBI5d_7jNVcYTJA_e`.
- Live (post-push, to confirm): `/api/search` anonymous → 200 JSON with
  `authenticated: false` and empty arrays; homepage buildId flips from
  `uBBuNBI5d_7jNVcYTJA_e`; served JS chunk contains the new public-nav
  entries ("Try it", "Sign in") and no signed-out path to "Sign out".
  The visual palette check (open ⌘K signed-out on a phone/desktop and
  see only the six public pages) still needs a live browser pass.

## Push

- Commit: "Command palette is auth-aware: public pages only when signed out [skip ci] [skip render]"
- Files: `apps/web/src/components/command/CommandPalette.tsx`,
  `apps/web/src/app/api/search/route.ts`, `apps/web/src/middleware.ts`,
  `apps/web/src/components/site/SiteHeader.tsx`,
  `docs/handovers/2026-12-20-command-palette-auth-aware.md`
- Remote HEAD before push: `f7952b8d`. Local copies of all four changed
  files diffed against remote HEAD — the ONLY differences were this
  batch's edits. `lib/db/methods.ts` and `lib/db/knowledge.ts` diffed
  0 lines (reverts clean).
- No `lib/data/**` change, so no catalog publish is needed.
