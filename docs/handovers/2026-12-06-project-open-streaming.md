# 2026-12-06 — Project open streaming (fix-list item 1)

Owner report (phone session, 14:21 WAT): "for some reason I am not able to open any
project from the project tab the button doesn't respond at all."

## Diagnosis

- Code read: the project cards are plain Next `<Link>`s to slug URLs
  (`/projects/${p.id}`, `Project.id` = slug). Nothing intercepts clicks;
  `handleOpen` only clears the recently-created pin. `NavigationProgress`
  (top bar + pressed-link dimming) is mounted in the root layout.
- Live reproduction as mide (cloud browser, 14:23–14:24): both the Open button
  AND the card title navigate correctly to `/projects/calcs`. The only
  anomaly: a brief delay before the navigation/paint appeared after each tap.
- Root cause: the overview page awaited SEVEN server fetches before its first
  paint (layout `fetchProject` + page `fetchProject` + `fetchAnalyses` +
  `fetchLatestVerifiedResult` + `fetchAttention` + `fetchProjectMembers` +
  `getDbContext` + `fetchMyUnitPreferences`, all in one `Promise.all`). On
  the owner's slow connection (screenshots show 0–2.1 K/s) that reads as a
  dead button. No broken link — a slow first paint.

## Change (web only, 1 file)

`apps/web/src/app/(app)/projects/[id]/page.tsx` — streamed:

- The shell now paints after a single `fetchProject`: stat tiles, About,
  Quick actions, Manage project.
- Four async sections stream in behind `<Suspense>` with skeleton fallbacks
  (`OverviewSkeleton`, pulse cards, `aria-busy`):
  - `OverviewAttention` — `fetchAttention` → NeedsAttention (null when clean).
  - `OverviewLatest` — `fetchAnalyses` + `fetchLatestVerifiedResult` +
    `fetchMyUnitPreferences` → Next-step banner + latest verified result /
    analyses-exist / suggested-template-methods / no-analyses empty states.
  - `OverviewRecent` — `fetchAnalyses` → recent analyses card (one row max,
    unchanged rule).
  - `OverviewPeople` — `fetchProjectMembers` + `getDbContext` → People card.
- No copy, no data, no behaviour changed: same sections, same order, same
  empty states, same links (all still `prefetch={false}`).

## Checks run

- Typecheck: `./node_modules/.bin/tsc --noEmit --incremental false` — 0 errors
  (one fix during the run: `Project` type is exported from
  `@/lib/data/projects`, not `@/lib/db/projects`).
- Build: `./node_modules/.bin/next build` (dummy SUPABASE env) — BUILD_EXIT:0.
- No Learn/methods content touched — no catalog re-publish needed. No compute
  touched — no fallback regen. No DB changes.

## Remaining for this item

- Push + deploy watch (buildId flip) + live verification: tap a project card
  as mide, confirm the shell paints at once and the sections fill in, and
  confirm the Calcs overview still shows its latest verified result
  (particle-size D10 0.15 / D30 0.6 / D60 2, Cu 13.33, Cc 1.2).
- The owner's own phone check on his slow connection is the real verdict —
  ask him to try opening a project after the deploy lands.
