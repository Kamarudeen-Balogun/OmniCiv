# Handover — Lecturer-gated leaderboards (fix-list item 9)

Date: 2026-12-06. Owner request (14:21): "Classes: the leaderboard and
the overall leaderboard available only if the lecturer wishes."

## Design (decided, not asked)

- One toggle per class, in the class page's right column (lecturer
  only): "Leaderboard" card with a switch.
- Default OFF. A new class — and every class created before this
  column existed — shares nothing until its lecturer flips it on.
  Competitive visibility defaults to hidden; the lecturer who wants it
  on flips it.
- When OFF, a student sees nothing of the leaderboard: no link (class
  page + classes list), no page (the route itself refuses server-side),
  no data (the overall board ignores the class). The lecturer still
  previews the class board while off, with a notice saying it is hidden.
- The overall board aggregates only shared classes, for everyone.
  When no class in scope is shared it refuses outright (clear message,
  not an empty ranking). The lecturer's overall page names the classes
  hidden from students.
- The class report export and the per-class student profile are the
  lecturer's own records, not student surfaces — left ungated. The
  overall xlsx export flows through the same gated loader, so it
  exports the shared board.

## What changed

- NEW `supabase/migrations/20261206180000_classes_leaderboard_visible.sql`:
  `classes.leaderboard_visible boolean not null default false`. No RLS
  change — the "classes: update creator" policy already lets the
  lecturer who created the class update the row; students read the flag
  through the member-select policy. **The parent must apply this
  migration** — until then every read falls back to OFF (42703 retry)
  and the toggle returns "Classes need the pending database update".
- `apps/web/src/lib/db/database.types.ts`: `leaderboard_visible`
  hand-added to the classes Row/Insert/Update (commented, to be
  confirmed by regeneration after the migration is applied).
- `apps/web/src/lib/db/classes.ts`:
  - `ClassSummary` + `ClassDetail` gain `leaderboardVisible`.
  - `fetchMyClasses` + `fetchClassDetail` select the flag with the
    established 42703 retry (same shape as the max_trials precedent);
    pre-migration the flag reads false.
  - NEW `setLeaderboardVisible(classId, visible)` — lecturer-only
    (myClassRole check); 42703 → MIGRATION_ERROR. Note: only the
    creator-lecturer can update the classes row under RLS, so a
    co-lecturer's flip is refused by the database — same as deleteClass.
  - `fetchClassLeaderboard` refuses a student while off
    ("The lecturer hasn't shared this class's leaderboard yet.");
    `ClassLeaderboard` carries the flag for the page's preview notice.
  - `fetchOverallBoard` skips unshared classes; refuses when none in
    scope is shared (lecturer and student wordings differ);
    `OverallBoard` gains `hiddenClassNames` (lecturer only).
- `apps/web/src/app/(app)/classes/actions.ts`: NEW
  `setLeaderboardVisibleAction` (revalidates the class page + the
  classes list).
- `apps/web/src/components/classes/ClassDetailClient.tsx`: NEW
  `LeaderboardVisibilityToggle` (role="switch", toast on save/error).
- `apps/web/src/app/(app)/classes/[id]/page.tsx`: toggle card in the
  right column (lecturer only); the Leaderboard header link hides for
  students while off.
- `apps/web/src/app/(app)/classes/[id]/leaderboard/page.tsx`:
  lecturer-off preview notice + copy that says who sees what.
- `apps/web/src/app/(app)/classes/page.tsx`: the Overall best link
  shows only when at least one of the viewer's classes shares.
- `apps/web/src/app/(app)/classes/overall/page.tsx`: lecturer note
  naming the classes hidden from students.

## Verification

- Smoke `~/workspace/omniciv-diagnosis/leaderboard-smoke.mts`:
  **53/53 PASS** (15 new gating checks; the ranking rules untouched).
  Two pre-existing checks were failing on stale strings before this
  batch and were updated to match the current correct code: the student
  row filter uses `viewerUserId` (renamed since the smoke was written)
  and the trials copy renders `of ${maxTrials} trials left` (dynamic
  budget, not a hardcoded 3). No behaviour changed.
- Typecheck: 0 errors (TSC_EXIT:0).
- Build: BUILD_EXIT:0 (~181 s).
- Push: e6bf55b5 (10 files: migration, types, classes.ts, actions.ts,
  ClassDetailClient.tsx, class detail page, class leaderboard page,
  classes list page, overall page, this handover). HEAD confirmed via
  list_commits — e6bf55b5 "Lecturer-gated leaderboards" is on top of
  a06a56a5 (sample picker).
- Deploy: buildId DZG8n98W56QbIWPRfIHb4 (flipped from WO6KUmPmrjZeWjxLbcA9h,
  the sample-picker build; stable across two checks ~3 min apart).
- Live: VERIFIED AND CLOSED 2026-12-06 18:26–18:27 (cloud browser as
  mide, buildId DZG8n98W56QbIWPRfIHb4, migration already applied).
  TEST class page: "Leaderboard hidden", switch OFF, copy correct.
  Flip ON → toast "Leaderboard shared with students", card became
  "Leaderboard shared". Class board loaded for the lecturer (Beam
  100% passed, Mohr–Coulomb 80% not passed, trusses unattempted) with
  the "only you see the full board" note. Overall page loaded ("Overall
  best — Across your classes: TEST Verify 2026-12-01", Test Student
  90% overall). One nuance: the "Overall best" link was already
  visible to the lecturer at first load while the toggle was still
  OFF — the link is not gated for the lecturer; the gating is in the
  page content / student view (by design: the lecturer always keeps
  preview access). Flip back OFF → toast "Leaderboard hidden from
  students", persisted after hard reload — fixture left exactly as
  found. Student-side refusal NOT verified live (no student login
  available); it is server-side in fetchClassLeaderboard and covered
  by the smoke (53/53). ITEM 9 CLOSED. (Handover live section updated
  on disk after the push; rides the next batch.)

## Migration applied (parent, 2026-12-06 ~18:27 WAT)

`20261206180000_classes_leaderboard_visible.sql` applied live via the
Supabase helper (HTTP 201). Verified: `classes.leaderboard_visible`
boolean, default false; version row recorded in
`supabase_migrations.schema_migrations`; TEST class
2511880b-0a3f-4055-aaa2-70b50c3432bf reads `leaderboard_visible: false`.
Live check running in the cloud browser as mide (toggle on → verify →
toggle back off to leave the fixture as found).
