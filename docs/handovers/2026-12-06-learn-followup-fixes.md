# Handover — Learn follow-up fixes: best-attempt number + figure scenario (2026-12-06)

Two live FAILs from the combined verification (2026-12-06 ~10:13–10:17 WAT),
fixed one by one. NOT pushed — parent verifies and pushes. Remote HEAD is
still `85e393ff` (best-attempt + P1 + P2).

## Item 1 — Best-attempt line shows the earned best, not the banked best

Live FAIL: on a 0-add Mohr–Coulomb retake the result page said "Best
attempt: 220 points — already counted" while the course page says best
200 points. Root cause, verified in the DB: the line restated the
`learn_points` ledger best, and mide's first pass banked 200 × 1.1
streak = 220. The number was correct per the old design but
unverifiable on the spot — nothing the student can see says 220.

Fix (`apps/web/src/app/(app)/learn/actions.ts`, test path): the action
now returns `bestAttemptPoints: next.bestPoints` — the EARNED best from
`course_progress`, the same number the course page shows — instead of
`awardResult.best` (the banked ledger best). Banking is untouched: the
streak multiplier still prices awards, `awardPoints` still returns the
ledger `best`, the +0 line, stat lines and lifetime total are unchanged.
The line still appears only on a 0-add retake of a personal test, and
still hides when the best is 0 or unknown (`bestAttemptLine` unchanged
in shape; its doc now says "earned best").

Stale comments updated to match: `PointsAward.best` in
`src/lib/db/learn-rewards.ts` (now notes the page restates the earned
best instead) and `bestAttemptLine` in `src/lib/learn/rewards.ts`.

Smoke: `scripts/smoke-learn-result-copy.mts` — new named case "best
line: earned best 200, not banked 220" pins the live defect, header doc
updated. `scripts/smoke-learn-points-delta.mts` re-run unchanged (the
delta logic was not touched). Both pass (result-copy 16/16, delta 10/10;
delta needs `--import ~/workspace/omniciv-diagnosis/stub-react-register.mjs`,
plain tsx fails on the server-only import).

## Item 2 — The two figure questions now share one scenario

Live FAIL: the φ′ read-graph question appeared on one attempt and the
c′ read-graph question on the next — the same Mohr figure twice in a
row. Root cause: `graph-phi` and `graph-cohesion` in
`apps/web/src/lib/data/learn.ts` both read values off
`TRIAXIAL_EXAMPLE.plot` but carried no `scenario` key, so the sampler
treated them as unrelated questions.

Fix: both now carry `scenario: "triaxial-envelope-figure"`. The
sampler already keys avoidance on scenario (a question counts as seen
if it shares a scenario with an avoided question) and takes at most
one question per scenario per attempt — so the pair now behaves as one
question: at most one per attempt, and a retake avoids the figure when
the previous attempt used it. No sampler change. Note: this edit
changes `learn.ts` content, which also forces the bank module to
recompile on the next deploy (see Item 3).

Smoke: `scripts/smoke-learn-retake-rotation.mts` — new case 7 pins the
pair (both exist, both share the one scenario; across seeds 7/11/23/42/99
at most one figure question per attempt, and a second attempt uses
neither version when the first used the figure — exercised on seeds 11,
42, 99). Header doc updated. All checks pass.

## Item 3 — Old wording: zero hits in code, no change needed

Live browsers (cloud 1 at 10:20, cloud 2 at 10:23) still serve "For
that same test (σ₃ = 200, σ₁ = 560 kPa)…" and "A second test fails at
σ₃ = 150…" / "For that second test…", and one check showed the "that
same test" reference DANGLING (no matching earlier question in that
attempt). Grep across all of `apps/web/src` (case-insensitive) for
"that same test" / "that second test" / "A second test fails at":
ZERO hits. `mc-centre` (learn.ts:889) reads "A triaxial test fails at
σ₃ = 200 kPa and σ₁ = 560 kPa. Where does the circle centre s sit on
the σ-axis?" and `mc-centre-fresh` (:1056) reads "A triaxial test fails
at σ₃ = 150 kPa and σ₁ = 450 kPa. Where does the circle centre s sit…"
— both self-contained, as reworded in the P1 fix. The parent also
verified remote main clean at ~10:27 WAT (get_file_contents, 348,217
chars: 0 hits for the old phrasing, 4 for "A triaxial test fails at").

Conclusion: code is clean on local AND remote; the live site is serving
a stale build/edge cache. The next deploy after this push is the test —
if the wording is still old after the new buildId lands, the deploy
path itself needs diagnosis, not the bank. The Item 2 `learn.ts` edit
is part of that test (it changes the bank module's content).

## Verification (this batch)

- `smoke-learn-result-copy.mts`: all checks passed (16 checks, incl.
  the new earned-best case). Plain tsx from apps/web.
- `smoke-learn-points-delta.mts`: all checks passed (10/10, with the
  stub-react-register import).
- `smoke-learn-retake-rotation.mts`: all checks passed (incl. new
  case 7). Plain tsx from apps/web.
- Typecheck: `./node_modules/.bin/tsc --noEmit --incremental false`
  from apps/web — exit 0.
- Build: `./node_modules/.bin/next build` from apps/web (dummy
  SUPABASE_URL + dummy SUPABASE_SERVICE_ROLE_KEY, in no file) — exit 0;
  then `node scripts/generate-sw.mjs` — 176 files precached, 0 warnings.
  Typecheck and build run sequentially, never in parallel.

## Files changed

- `apps/web/src/app/(app)/learn/actions.ts` — return `next.bestPoints`
  as `bestAttemptPoints` (+ comment).
- `apps/web/src/lib/learn/rewards.ts` — `bestAttemptLine` doc (earned
  best, not banked).
- `apps/web/src/lib/db/learn-rewards.ts` — `PointsAward.best` doc.
- `apps/web/src/lib/data/learn.ts` — `scenario:
  "triaxial-envelope-figure"` on `graph-phi` and `graph-cohesion`
  (+ comments).
- `apps/web/scripts/smoke-learn-result-copy.mts` — new earned-best
  case + header doc.
- `apps/web/scripts/smoke-learn-retake-rotation.mts` — new case 7 +
  header doc.
- `docs/handovers/2026-12-06-learn-followup-fixes.md` — this file.

## Still queued (not this batch)

- Mohr–Coulomb bank expansion (owner approved 09:52): new core
  questions on the worked example's first specimen (σ₃′=100,
  σ₁′≈318 kPa).
- P2 "Try it" improvement proposal (pre-fill the slope wizard
  flattened just enough to clear FS 1.5) — for the owner's yes/no.

## Improvement instinct (for the parent to put to the owner, not built)

A student retaking a test sees "Best attempt: 200 points" but the
course page and the result page never say, in one place, WHY a retake
adds nothing while the first pass paid: the streak multiplier prices
the first award only. A one-line explainer on the result page for a
0-add retake — "Your first pass banked 220 points at a ×1.1 streak;
retakes can't add to a best already banked" — would close that gap
for a student checking their total. Worth proposing as a yes/no, not
built here.
