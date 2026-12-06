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
- Build: (pending).
- Push: (pending).
- Deploy: (pending).
- Live: (pending — cloud browser as mide, lecturer of the TEST class
  BCK3B2. NOTE: the live check can only prove the toggle works AFTER
  the parent applies the migration; until then the toggle returns the
  migration error and every board reads as hidden. Student-side refusal
  cannot be verified live — no student login is available (the fixture
  student is the admin account; the owner types that password himself)
  — the refusal is server-side in fetchClassLeaderboard and covered by
  the smoke; say so plainly.)
