# Handover — 0-add retake explainer line (2026-12-06)

Owner-approved 2026-12-06 ~11:00 ("I accept the improvement").
NOT pushed — parent verifies and pushes. Remote HEAD is `7b22018e`
(Mohr–Coulomb bank expansion, verified live 11:19).

## Why

On a 0-add Learn test retake the result page said the retake added
nothing (+0 line, "Best attempt: 200 points — already counted") but
never said WHY. A student checking their total sees a first pass pay
and a retake pay nothing, with no explanation. The accepted line:
"Your first pass banked 220 points at a ×1.1 streak; retakes can't
add to a best already banked."

## What was built

One line on the result page, under the best-attempt line, on 0-add
retakes of personal tests only. Two forms:

- Multiplier known: `Your {first pass|best attempt} banked {B} points at a ×{m} streak; retakes can't add to a best already banked.`
- Multiplier not derivable: `Your {first pass|best attempt} already banked {B} points — retakes can't add to a best already counted.`

Mide's next Mohr–Coulomb retake will read: "Your best attempt
banked 220 points at a ×1.1 streak; retakes can't add to a best
already banked."

## The honesty rules (the point of this batch)

The streak multiplier is NOT stored per award, so it is stated only
when it is derivable — and "derivable" means more than a ratio that
looks valid:

- The banked best comes from the ledger row (`awardPoints` "max"
  path, `awardResult.best`), now returned as `bankedBestPoints`. When
  the ledger couldn't be read it is absent and there is no line
  rather than an invented number.
- A banked best below the earned best contradicts the ledger (the
  multiplier is always ≥ ×1) — no line, not a number the data disowns.
- Multiplier derivation (`deriveBankedMultiplier`, pure, in
  `src/lib/learn/rewards.ts`): every test question pays 20 points, so
  scores are multiples of 20 (verified: all 319 `points:` values in
  `lib/data/learn.ts` are 20); awards are round(score × multiplier)
  with the multiplier one of ×1.0…×2.0 in 0.1 steps (streak day
  1…11+). The multiplier is stated only when exactly one
  (score, multiplier) pair produces the banked best AND that pair's
  score IS the earned best. Ambiguity is real and tested: 200 × 1.2
  and 120 × 2.0 both bank 240; 200 × 1.4 and 140 × 2.0 both bank 280
  — both earn no multiplier claim.
- "First pass" is claimed only on a first retake (`attemptsAfter ===
  2`, from `res.progress.attempts`, so exactly one prior attempt set
  the best). Any later retake says "best attempt": the best may have
  been set by a later retake and the page cannot tell which attempt
  set it. This is a deliberate one-word change from the accepted
  proposal, which said "first pass" — for mide (14 attempts) the
  first-pass wording is not provable from the data the page has, so
  her line says "best attempt". Parent: flag the wording change to
  the owner when reporting.

## Files changed

- `apps/web/src/lib/learn/rewards.ts` — NEW `zeroAddExplainerLine`
  + `deriveBankedMultiplier` (pure; no I/O).
- `apps/web/src/app/(app)/learn/actions.ts` — test path returns
  `bankedBestPoints: awardResult.best`; return-type comment on
  `bestAttemptPoints` fixed (it still called it the ledger's banked
  best — since the 2026-12-06 follow-up batch it is the EARNED best
  from course_progress).
- `apps/web/src/components/learn/QuizRunner.tsx` — `Graded` gains
  `bankedBestPoints?` + `attemptsAfter?` (same stale comment fixed);
  submit handler passes both on the personal path; `ResultBanner`
  renders the explainer as a second `<br />` line after the best
  line, inside the existing +0 paragraph (personal tests only —
  class tests carry no `pointsAwarded`, so nothing changes there).
- `apps/web/scripts/smoke-learn-result-copy.mts` — 14 new explainer
  cases + header doc.
- `docs/handovers/2026-12-06-learn-zero-add-explainer.md` — this file.

## Verification (this batch)

- `smoke-learn-result-copy.mts`: all checks passed, incl. the 14 new
  explainer cases (mide 200/220 → ×1.1 "best attempt"; first retake
  → "first pass"; attempts unknown → "best attempt"; ×2 cap → "×2";
  banked == earned → no multiplier, both subjects; ambiguous 240
  and 280 → no multiplier; banked < earned → null; first pass /
  improved retake / class test / unknown banked / zero best → null).
  Plain tsx from apps/web.
- `smoke-learn-points-delta.mts`: all checks passed (unchanged,
  stub-react-register import).
- Typecheck: `./node_modules/.bin/tsc --noEmit --incremental false`
  from apps/web — exit 0.
- Build: `./node_modules/.bin/next build` from apps/web (dummy
  SUPABASE_URL + dummy SUPABASE_SERVICE_ROLE_KEY, in no file) —
  exit 0; then `node scripts/generate-sw.mjs` — 176 files
  precached, 0 warnings. Sequential, never in parallel.

## After the push

NO database re-publish needed: this is UI copy only — no quiz or
question data changed (verified: `lib/data/learn.ts` untouched by
this batch). Live check after deploy: one 0-add Mohr–Coulomb retake
as mide should show the ×1.1 "best attempt" line under the best line,
total still 2,085.

## Improvement instinct (for the parent, not built)

The line explains the past ("your best attempt banked…") but a
student on a long streak who retakes mid-streak may wonder whether
the CURRENT streak still pays on the next new course. Nothing to
build here — the result page already shows the current streak line
on +0 retakes only via the multiplier on positive awards. No change
proposed.
