# Handover — D3 follow-up: retake result page still said "earned 200 points" on a 0-add retake (2026-12-06)

## What was still wrong

After the D3 fix (pushed 8fd2a852), the D3 live verification (2026-12-06
~08:20–08:29 WAT) found the retake result page half-fixed: the new line
"This attempt earned +0 points — retakes never double-count." was present
and the lifetime total correctly stayed at 1,385 — but the same page
still headed "You scored 100% and earned 200 points." with a "Points
earned 200 / 200" stat. To the student, "earned 200 points" is a claim
of points gained; on a retake that banks 0 that claim is false, even
though the numbers are also the test's own score. A success message must
mean success. Evidence:
`~/workspace/omniciv-diagnosis/d3-live-verification.md` (check 1 FAIL on
the heading; check 2 first pass PASS; check 3 improved retake N/A).

## The fix (web only — minimal, wording only)

All in `apps/web/src/components/learn/QuizRunner.tsx` (`ResultBanner`),
driven by a new pure helper — no change to the points logic, the ledger,
or any other surface:

- `src/lib/learn/rewards.ts` — NEW `resultPointsCopy(pointsAwarded)`:
  returns `{ showEarnedClause, statLabel }`. `pointsAwarded` is what the
  attempt actually added to the lifetime total (undefined for class
  tests, which bank no Learn points). On a 0-add retake
  (`pointsAwarded === 0`) it returns `{ showEarnedClause: false,
  statLabel: "Test score" }`; otherwise `{ showEarnedClause: true,
  statLabel: "Points earned" }`. Lives in rewards.ts because that
  module is already the pure points-presentation module and QuizRunner
  already imports `formatMultiplier` from it.
- `QuizRunner.tsx` — `ResultBanner` computes
  `pointsCopy = resultPointsCopy(result.pointsAwarded)` and uses it in
  the three places that claimed points:
  - Mastered sub-line (personal): "and earned N points" clause shown
    only when `showEarnedClause`; on a 0-add retake it reads
    `You scored 100% on "Mohr–Coulomb failure & the triaxial test".`
  - Partial-pass sub-line (personal): same treatment — a passed test
    with unfinished lessons can also be a 0-add retake, so its
    "earned N points" clause is dropped the same way.
  - Stat: label is now `pointsCopy.statLabel` — "Test score" on a
    0-add retake, "Points earned" otherwise; the value
    (`earned / total`) is unchanged — it IS the test score.
  - Class-test branches are untouched: they carry no `pointsAwarded`,
    their sub-lines never used the clause, and the stat keeps the
    "Points earned" label (the class score, unchanged from today).
  - The big "100%", "Correct answers 10 of 10", and "Score
    200 ÷ 200 = 100%" stay visible — the score is never hidden, only
    the false claim is removed. The +0 line ("retakes never
    double-count") still explains why the bank didn't move.

Deliberately NOT built: restating the standing best on a 0-add retake
("Best attempt: 200 points — already counted") — that was the D3
handover's follow-up for the owner's yes/no, and it stays unbuilt.

## Before / after (0-add retake, 10/10, personal test)

- Heading sub-line: `You scored 100% and earned 200 points on "…".`
  → `You scored 100% on "…".`
- Stat: `Points earned — 200 / 200` → `Test score — 200 / 200`.
- First pass (points actually banked): unchanged —
  `You scored 100% and earned 200 points on "…".` and
  `Points earned — 200 / 200`, plus `This attempt earned +200 points.`

## Regression test

New smoke `apps/web/scripts/smoke-learn-result-copy.mts` (5 checks)
on `resultPointsCopy`:
- First pass 200 → clause shown, "Points earned".
- First pass streak-priced 240 (200 × 1.2) → clause shown, "Points earned".
- Improved retake +50 → clause shown, "Points earned".
- 0-add retake 0 → clause hidden, "Test score".
- Class test (undefined) → clause shown, "Points earned".
- Invocation (from apps/web):
  `npx tsx --tsconfig ./scripts/smoke-tsconfig.json scripts/smoke-learn-result-copy.mts`
  (plain tsx — rewards.ts has no server-only imports.)

## Verification

- Smoke `smoke-learn-result-copy.mts`: 5/5 PASS.
- Typecheck `./node_modules/.bin/tsc --noEmit --incremental false`
  (apps/web): exit 0.
- Build `./node_modules/.bin/next build` (apps/web, dummy Supabase
  env): exit 0.
- `node scripts/generate-sw.mjs`: exit 0 (175 files precached).

## Live verification after deploy (parent)

Signed in as mide85356@gmail.com (Mohr–Coulomb already passed at 100%,
best 200; lifetime total now 1,785 after the D3 verification's Fluid
mechanics first pass — see d3-live-verification.md for the fixture
state):
1. Retake the Mohr–Coulomb test, answer 10/10. The result page must
   read `You scored 100% on "Mohr–Coulomb failure & the triaxial
   test".` (no "earned 200 points"), the stat must read `Test score —
   200 / 200` (not "Points earned"), the line must still read
   "This attempt earned +0 points — retakes never double-count.", and
   the lifetime total must still be 1,785.
2. First-pass check (needs a course mide has NOT passed — Levelling
   has no attempts yet, but its test unlocks only after its lessons;
   any course showing no "Test passed" line): pass its test and confirm
   the heading still reads "You scored 100% and earned 200 points",
   the stat still reads "Points earned — 200 / 200", and the total
   moves by exactly the banked amount.

## Open question (not fixed — needs a decision, not a build)

- Improved retake (best 150/200, retake 200/200, banks +50): the
  heading still reads "You scored 100% and earned 200 points" while
  only 50 were banked — the same over-claim, smaller. This batch
  scoped the fix to the 0-add case per the brief, and no such course
  exists for mide (every attempted course has a best of 100%), so it
  cannot be verified live anyway. If the owner wants it fixed, the
  honest heading there is "earned 50 points" (the delta) — one line,
  same helper.

## Parent addition (same batch, before push)

The handover's open question — improved retake (banks +50, heading
still said "earned 200 points") — is the same over-claim, smaller,
so the parent closed it in this batch rather than shipping it:
`earnedClausePoints(pointsAwarded, earned)` (rewards.ts) returns the
delta actually banked, falling back to the attempt score for class
tests (which carry no `pointsAwarded`). QuizRunner's two earned-clause
spots now print `clausePoints` instead of `earned`. First pass is
unchanged (delta = score); improved retake reads "earned 50 points";
0-add retake still hides the clause. The smoke
(smoke-learn-result-copy.mts) gained 4 checks (9 total, all passing)
and its header no longer lists the improved-retake number as an open
question. Parent re-ran: result-copy smoke 9/9, points-delta smoke
10/10, typecheck 0, build + generate-sw pending at time of writing.

## Files changed (local tree, NOT pushed — parent verifies + pushes)

- `apps/web/src/lib/learn/rewards.ts` (NEW `resultPointsCopy`)
- `apps/web/src/components/learn/QuizRunner.tsx` (heading clauses +
  stat label via the helper; import)
- NEW `apps/web/scripts/smoke-learn-result-copy.mts`
- `docs/handovers/2026-12-06-learn-retake-heading-d3-followup.md` (this file)
