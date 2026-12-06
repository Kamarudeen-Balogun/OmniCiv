# Handover — Best-attempt line on a 0-add retake (2026-12-06)

Owner-approved 2026-12-06 ~09:22 WAT (he tapped "Yes, show the best
attempt on a 0-add retake"). NOT pushed — parent verifies and pushes,
and the push must wait until after the polish (P1–P8, 59e76084) deploy
is confirmed live, so the two deploys don't collide in the parent's
deploy watch. Remote HEAD is still `59e76084`.

## The feature

On a 0-add retake of a personal Learn test, the result page now
restates the standing best for the course next to the +0 line, so the
claim is verifiable on the spot instead of asking the learner to
trust it:

> This attempt earned +0 points — retakes never double-count.
> Best attempt: 200 points — already counted

It appears ONLY on a 0-add retake — not on a first pass, not on an
improved retake (where the heading clause already shows the delta),
not on class tests (which bank no Learn points).

## Where the best comes from

The course page's "Your best result" (`CourseOverview.tsx:313`) was
considered and NOT reused: it shows `progress.bestPoints` — the best
attempt's *earned* (unmultiplied) points from `course_progress`. The
+0 line is a claim about the lifetime total, so the number that makes
it verifiable is what the best attempt actually *banked* — the
`learn_points` ledger row (streak multiplier included). The two agree
at a ×1 streak (mide's case: 200 = 200) and differ above it (a first
pass at ×1.2 banks 240 while the course page says best 200 points).

The clean source is the award call itself: `awardPoints` ("max"
mode) already reads the prior row to compute the delta, so it now
also returns the row's value after the call as `best`:

- `src/lib/db/learn-rewards.ts` — `PointsAward` gains `best?: number`
  ("max" path only, when the ledger could be read); the max branch
  returns `{ banked, added: next - prior, best: next }`. The "once"
  branch is untouched (no best — a lesson or checkpoint pays once or
  not at all) and the catch branch returns no `best` (nothing known).
  No change to the points logic or the ledger.
- `src/app/(app)/learn/actions.ts` — `RecordAttemptResult` gains
  `bestAttemptPoints?: number` (the test path's own result type — the
  shared `ActionResult` is NOT the test path's type, and the field
  does not belong there); the test path returns
  `bestAttemptPoints: awardResult.best`. The class-test branch
  returns above and never reaches this: no points, no best line.
- `src/lib/learn/rewards.ts` — NEW pure helper `bestAttemptLine(
  pointsAwarded, bestAttemptPoints): string | null`, following the
  `resultPointsCopy` / `earnedClausePoints` pattern: returns the
  exact line only when `pointsAwarded === 0` AND the best is known
  and positive; null otherwise (first pass, improved retake, class
  test, ledger unreadable, or a degenerate best of 0 — e.g. a first
  attempt that scored 0, where "already counted" would claim
  something was counted when nothing was).
- `src/components/learn/QuizRunner.tsx` — `Graded` gains
  `bestAttemptPoints?: number`; the submit mapping carries it
  (`bestAttemptPoints: res.bestAttemptPoints`, personal tests only);
  `ResultBanner` computes `bestLine` next to `pointsCopy` and renders
  it as a second line inside the same +0 paragraph (`<br />` +
  the line). The enclosing block already guards
  `pointsAwarded != null && classTest == null`, and the helper
  re-guards both conditions.

## Regression tests

- `scripts/smoke-learn-result-copy.mts` — 6 new checks on
  `bestAttemptLine` (15 total, all passing): 0-add retake with best
  200 → the exact line; first pass, improved retake, class test,
  unknown best, zero best → null.
- `scripts/smoke-learn-points-delta.mts` — max-mode expectations now
  include `best` (10 checks, all passing): first pass 200 →
  `{banked: true, added: 200, best: 200}`; equal/worse retakes →
  `added: 0, best: 200`; better retake 320 → `added: 120,
  best: 320`; zero from nothing → `best: 0`; ledger missing →
  `{banked: false, added: 0}` with no `best`. "once" checks
  unchanged (no `best` on that path).
- Invocations (from apps/web):
  `npx tsx --tsconfig ./scripts/smoke-tsconfig.json scripts/smoke-learn-result-copy.mts`
  (plain tsx — rewards.ts has no server-only imports)
  `npx tsx --tsconfig ./scripts/smoke-tsconfig.json --import ~/workspace/omniciv-diagnosis/stub-react-register.mjs scripts/smoke-learn-points-delta.mts`
  (`--tsconfig` BEFORE `--import`; the stub register covers `react`
  and `server-only`.)

## Verification

- Smokes: result-copy 15/15 PASS; points-delta 10/10 PASS.
- Typecheck `./node_modules/.bin/tsc --noEmit --incremental false`
  (apps/web): exit 0. (First run caught a real mistake: the field
  was added to the shared `ActionResult` type, but the test path
  returns `RecordAttemptResult` — the field was moved to the right
  type and the shared type reverted.)
- Build `./node_modules/.bin/next build` (apps/web, dummy Supabase
  env): exit 0.
- `node scripts/generate-sw.mjs`: exit 0.

## Live verification after deploy (parent)

Signed in as mide85356@gmail.com (Mohr–Coulomb already passed at
100%, best 200; lifetime total 2,085 after the D3 heading
verification's Frame analysis first pass — see
`d3-heading-live-verification.md` for the fixture state):
1. Retake the Mohr–Coulomb test, answer 10/10. The result page must
   read "This attempt earned +0 points — retakes never double-count."
   followed on the next line by "Best attempt: 200 points — already
   counted.", the stat must still read "Test score — 200 / 200", and
   the lifetime total must still be 2,085.
2. First-pass check (needs a course mide has NOT passed — Levelling
   has no attempts yet, but its test unlocks only after its lessons;
   any course showing no "Test passed" line): pass its test and
   confirm the result page shows NO "Best attempt" line, the heading
   still reads "You scored 100% and earned 200 points", and the
   total moves by exactly the banked amount.

## Files changed (local tree, NOT pushed — parent verifies + pushes)

- `apps/web/src/lib/db/learn-rewards.ts` (`PointsAward.best` + max branch)
- `apps/web/src/app/(app)/learn/actions.ts` (`RecordAttemptResult.bestAttemptPoints` + test-path return)
- `apps/web/src/lib/learn/rewards.ts` (NEW `bestAttemptLine`)
- `apps/web/src/components/learn/QuizRunner.tsx` (`Graded.bestAttemptPoints`, submit mapping, render)
- `apps/web/scripts/smoke-learn-result-copy.mts` (+6 checks)
- `apps/web/scripts/smoke-learn-points-delta.mts` (max expectations + `best`)
- `docs/handovers/2026-12-06-learn-best-attempt-line.md` (this file)
