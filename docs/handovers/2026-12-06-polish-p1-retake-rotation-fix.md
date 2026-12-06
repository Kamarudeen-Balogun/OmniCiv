# Handover — Polish P1 retake-rotation fix (2026-12-06)

## What failed live

2026-12-06 ~09:32, as mide85356@gmail.com: Mohr–Coulomb test, retake scored
10/10, then a second retake started immediately to compare. 5 of its 10
questions were VERBATIM repeats of the attempt just completed: es-criterion
(Mohr–Coulomb failure criterion), es-def (σ=250, u=90 → σ′=160),
mc-circle-fresh ("second test" σ₃=150/σ₁=450 → radius 150), mc-tau-num
(c′=10, φ′=30°, σ′=200 → τ_f=125.5), mc-centre ("that same test" σ₃=200/
σ₁=560 → centre 380). Two more were the same concept with different numbers.
The attempt did not feel fresh.

## Root cause (reproduced before fixing)

Not the caller. The QuizRunner wiring is correct: `lastAttemptIdsRef`
remembers the attempt just built in the sitting, `recentQuestionIds` carries
the most recent saved attempt, and "Try again" rebuilds avoiding both
(`QuizRunner.tsx` ~141–169; `fetchRecentAttemptQuestionIds` in
`lib/db/learn-progress.ts` returns the latest `attempt_no`'s ids). The
avoid set reached the sampler intact.

The sampler was the fault. `buildQuizAttempt` ordered the pool fresh-first
but still **backfilled the hard core floor from seen core questions**.
The Mohr–Coulomb bank has 29 questions, 9 core, **7 distinct core groups**,
asks 10, floor 6. One full attempt spends 6 of the 7 core groups, leaving
1–3 fresh core groups against a floor of 6 — so stage 1 filled the floor
from the just-seen core questions. The scratch reproduction
(`~/workspace/omniciv-diagnosis/repro-p1-retake.mts`, real bank, 5 seeds)
showed 3–5 verbatim repeats per second retake before the fix (seed 23 gave
exactly the live 5), all of them core, plus same-scenario near-variants
through the same fallback.

## The fix

`apps/web/src/lib/learn/quiz.ts` — `buildQuizAttempt` now builds from
fresh questions first and treats seen questions as a last-resort fill only:

- `orderFreshFirst` replaced by `splitFreshSeen` (fresh = unseen id AND
  unseen scenario; seen = avoided id or shared scenario).
- Stage 1 (core floor): fresh core only, up to the floor. The floor is
  NEVER backfilled from seen core. On a retake where the fresh pool cannot
  supply 6 fresh core, the attempt fills with fresh non-core instead.
- Stages 2–3 (topic coverage, fill): fresh only.
- Stage 4 (new fallback, only when the fresh pool cannot reach the asked
  count): same-scenario variants before verbatim repeats, and questions
  covering a topic the attempt still lacks before ones it already has.
- Unchanged: the 60% core-floor constant and computation (first attempts
  always meet the 6-core floor), the 70% pass bar (a grading threshold,
  untouched), the one-per-scenario rule, option shuffling, `quizAskCount`.

The honest trade, recorded here deliberately: the floor is a target the
sampler always meets **from fresh questions**; where the pool mathematically
cannot supply 6 fresh core on a retake (7 core groups in this bank), the
retake has 1–3 core instead of 6 and 0 repeats instead of 5. A retake that
re-asks the questions just scored 10/10 proves nothing. The floor constant
was not lowered.

`apps/web/src/components/learn/QuizRunner.tsx` — comment updated to the new
rule (no code change; the caller was already correct).

## Secondary fix: contradictory linked scenario questions

The live check also caught the wording contradiction: mc-circle-fresh
called σ₃=150/σ₁=450 "a second test" while mc-centre called σ₃=200/σ₁=560
"that same test" — in one attempt the student reads "that same test" as
the second test just mentioned, contradicting its numbers. Both pairs'
numbers were already internally correct (each question's arithmetic checks
out; 200/560 is the worked example's Test 2 rounded, 150/450 its fresh
variant), so no values changed — only the cross-references were removed.
All four linked questions are now self-contained
(`apps/web/src/lib/data/learn.ts`):

- mc-centre: "A triaxial test fails at σ₃ = 200 kPa and σ₁ = 560 kPa.
  Where does the circle centre s sit on the σ-axis?"
- mc-deviator: "A triaxial test fails at σ₃ = 200 kPa and σ₁ = 560 kPa.
  What is the deviator stress (σ₁ − σ₃)?"
- mc-circle-fresh: "Another triaxial test fails at σ₃ = 150 kPa and
  σ₁ = 450 kPa. What is the radius of its Mohr circle?"
- mc-centre-fresh: "A triaxial test fails at σ₃ = 150 kPa and σ₁ = 450 kPa.
  Where does the circle centre s sit on the σ-axis?"
- mc-radius was already self-contained; unchanged.

No other "that same test" / "second test" cross-references remain in the
Mohr–Coulomb bank (verified by grep).

## Verification (sequential)

- Scratch repro (pre-fix): 3–5 verbatim repeats per seed; post-fix: 0
  verbatim, 0 same-scenario on all 5 seeds; attempt 1 still 6 core.
- Smoke `apps/web/scripts/smoke-learn-retake-rotation.mts` (extended:
  cases 3–4 updated to the new floor rule; new case 6 reproduces the live
  failure on the real bank across seeds 7/11/23/42/99 — attempt 1 meets
  the floor, attempt 2 has zero verbatim and zero same-scenario repeats
  and still takes fresh core, attempt 3 is fresh against attempt 2):
  **all checks passed** (exit 0).
  Run: `npx tsx --tsconfig ./scripts/smoke-tsconfig.json scripts/smoke-learn-retake-rotation.mts` from apps/web.
- Typecheck `./node_modules/.bin/tsc --noEmit --incremental false` from
  apps/web: **exit 0**.
- Build `./node_modules/.bin/next build` from apps/web (dummy Supabase
  env): **exit 0** (181s; 176 files precached).
- `node scripts/generate-sw.mjs`: **exit 0** — service worker written, 176
  files precached (11,487,826 bytes), 0 warnings.

## Files changed (DO NOT PUSH — parent pushes)

- `apps/web/src/lib/learn/quiz.ts` (sampler fix)
- `apps/web/src/lib/data/learn.ts` (4 prompt wordings, numbers unchanged)
- `apps/web/src/components/learn/QuizRunner.tsx` (comment only)
- `apps/web/scripts/smoke-learn-retake-rotation.mts` (cases 3–4 updated, case 6 added)

## Live verification (for the parent, after push + deploy)

As mide85356@gmail.com on https://omni-civ.vercel.app: open the
Mohr–Coulomb course test, answer and submit (any score), tap "Try again"
immediately, and compare the second attempt's 10 questions against the
first: **zero verbatim repeats, zero same-scenario variants** (no question
reusing the first attempt's numbers). A third immediate retake must
likewise share nothing with the second. First attempts still show 6 core
questions. Also confirm the four triaxial questions now read as
self-contained ("A triaxial test fails at …", "Another triaxial test…")
with no "that same test" / "second test" phrasing.

## Improvement for yes/no (not built)

The bank is the binding constraint now: 7 core groups cannot feed two
consecutive 6-core attempts, so a second retake has only 1–3 core
questions. For a student retaking Mohr–Coulomb, more core questions on
fresh numbers — e.g. radius/centre/deviator variants on the worked
example's first specimen (σ₃′=100, σ₁′≈318 kPa) — would let retakes keep
the full 6-core mix fresh. That needs new authored questions (grounded in
the worked example, never invented values); flagging for the owner's call.
