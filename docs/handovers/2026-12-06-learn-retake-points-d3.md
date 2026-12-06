# Handover — D3: Learn test result claimed "+200 points" on a retake that adds 0 (2026-12-06)

## What was wrong

During the live test pass, section 5 (2026-12-06 ~06:26–06:31 WAT), mide
retook the Mohr–Coulomb test twice at 100% and each result page stated
"This attempt earned +200 points", while the lifetime total correctly
stayed at 1,385 (+0). The dashboard states the rule: "From tests, checks
and lessons — retakes never double-count." The total was CORRECT; the
result-page message was wrong — a success message must mean success.
Evidence: `~/workspace/omniciv-diagnosis/test-pass-20261206-section5.md`.

## Root cause — pinned in code

- The result line is `src/components/learn/QuizRunner.tsx:636`:
  `This attempt earned +{result.pointsAwarded} points`.
- `submitQuizAttempt` (`src/app/(app)/learn/actions.ts:745-746`) computed
  `pointsAwarded = multipliedPoints(earned, award.streak)` — the attempt's
  FULL points — and returned it, while the ledger call on the next line,
  `awardPoints(db, userId, "test", courseSlug, pointsAwarded, "max")`,
  only keeps the BEST per course in `learn_points`
  (`src/lib/db/learn-rewards.ts`, "max" mode: `next = max(prior, points)`).
  On a retake that doesn't beat the best, the ledger adds 0 — but the
  page reported the attempt's points as if they had been added.
- The action's own contract already said otherwise
  (`actions.ts:51-57`: `pointsAwarded` is "present when this call banked
  points… absent when nothing was banked"). The lesson and checkpoint
  paths honour it — they only include `pointsAwarded` when the award
  actually banked (`if (banked)` at `actions.ts:250,407`). Only the test
  path violated it.
- The other "+N points" surfaces were checked and are NOT the same bug:
  lesson completion (`LessonFooterNav.tsx:98`) and checkpoints
  (`CheckpointBlock.tsx:63`) only show the line when the award banked;
  class tests return no `pointsAwarded` and the QuizRunner hides the
  streak line for them; the track exam awards no Learn points at all
  (`exam-actions.ts:54`).

## The fix (web only — minimal, at the award boundary)

- `src/lib/db/learn-rewards.ts` — `awardPoints` now returns
  `{ banked: boolean; added: number }` instead of a bare boolean.
  `added` is the points the call actually added to the lifetime total:
  the full amount on a first award, the improvement on a new best, 0
  when the learner already holds at least that much. "once" mode is
  unchanged in behaviour (insert → `{banked: true, added: points}`;
  duplicate 23505 → `{banked: false, added: 0}`); "max" mode reads the
  prior row and returns `next - prior`. A failed write (ledger table
  absent) returns `{banked: false, added: 0}` — nothing banked, nothing
  claimed. New type `PointsAward`, doc comment updated.
- `src/app/(app)/learn/actions.ts` — the test path now reports the
  delta: `attemptPoints = multipliedPoints(earned, award.streak)`,
  `awardResult = await awardPoints(..., attemptPoints, "max")`,
  `pointsAwarded = awardResult.added`. The two "once" callers use
  `awardResult.banked` (same behaviour as before). The `ActionResult`
  doc now states test results always carry `pointsAwarded` as the delta
  actually added (0 on a no-improvement retake).
- `src/components/learn/QuizRunner.tsx` — the result line now states
  what was actually earned: `pointsAwarded > 0` keeps the existing
  "This attempt earned +N points [at a ×M streak]." line; `0` reads
  "This attempt earned +0 points — retakes never double-count." — the
  dashboard's own phrase, no invented wording, and no multiplier suffix
  (the multiplier priced nothing new). The `Graded.pointsAwarded` doc
  now says it is the delta added, not the attempt's score (`earned`
  still carries the score, e.g. "Points earned 200 / 200").

Deliberately left alone: the result headings "You scored 100% and
earned 200 points on …" (`QuizRunner.tsx:599,603`) describe the
attempt's score inside the test — the same numbers as the "Points
earned 200 / 200" stat — not points added to the lifetime total. The
zero-case line now explains why the bank didn't move, so the two no
longer read as a contradiction.

## Regression test

New smoke `apps/web/scripts/smoke-learn-points-delta.mts` (10 checks)
against a fake in-memory `learn_points` table:
- "once": first lesson banks 20; a repeat banks 0; row stays 20.
- "max": first pass 200 banks 200; retake same 200 adds 0; retake
  worse 150 adds 0; retake better 320 adds 120; row ends at 320.
- "max" from nothing, 0 points: adds 0. Ledger missing (read throws):
  `{banked: false, added: 0}`, no throw.
- Invocation (from apps/web):
  `npx tsx --tsconfig ./scripts/smoke-tsconfig.json --import ~/workspace/omniciv-diagnosis/stub-react-register.mjs scripts/smoke-learn-points-delta.mts`
  (`--tsconfig` BEFORE `--import`; the stub register stands in for
  `react` — whose `cache` the supabase server module imports — and for
  `server-only`, both of which plain node cannot load. A first attempt
  at a dedicated server-only loader was deleted: the existing
  stub-react-register already covers both.)

## Verification

- Smoke `smoke-learn-points-delta.mts`: 10/10 PASS.
- Typecheck `./node_modules/.bin/tsc --noEmit --incremental false`
  (apps/web): exit 0.
- Build `./node_modules/.bin/next build` (apps/web, dummy Supabase
  env): exit 0.
- `node scripts/generate-sw.mjs`: exit 0 (175 files precached).

## Live verification after deploy (parent)

Signed in as mide85356@gmail.com (Mohr–Coulomb already passed at 100%,
best 200, lifetime 1,385):
1. Retake the Mohr–Coulomb test, answer 10/10. The result page must
   read "This attempt earned +0 points — retakes never double-count."
   and the lifetime total must still be 1,385.
2. First-pass check (needs a course mide has NOT passed — e.g. any
   course showing no "Test passed" line): pass its test and confirm the
   result page shows the real added points ("+200 points", with the
   streak suffix when the multiplier is above ×1) and the lifetime
   total moves by exactly that amount.
3. A retake that BEATS the best (e.g. a course best 150/200, retake
   200/200) must show only the improvement ("+50 points" at the
   streak in force) and the total must move by exactly that.

## Follow-ups (not done in this batch)

- Improvement, for the owner's yes/no (not built): on a 0-add retake
  the result could restate the standing best for the course next to the
  line ("Best attempt: 200 points — already counted"), so the claim is
  verifiable on the spot instead of asking the learner to trust it.
- The crashed thread `8c455740-…` (D1 leftover) is unrelated to this fix.

## Files changed (local tree, NOT pushed — parent verifies + pushes)

- `apps/web/src/lib/db/learn-rewards.ts` (awardPoints returns `{banked, added}` + `PointsAward` type)
- `apps/web/src/app/(app)/learn/actions.ts` (test path reports the delta; "once" callers use `.banked`; ActionResult doc)
- `apps/web/src/components/learn/QuizRunner.tsx` (zero-case line; type doc)
- NEW `apps/web/scripts/smoke-learn-points-delta.mts`
- `docs/handovers/2026-12-06-learn-retake-points-d3.md` (this file)
