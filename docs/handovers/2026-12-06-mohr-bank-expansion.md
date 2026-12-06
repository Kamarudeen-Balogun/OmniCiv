# Handover — Mohr–Coulomb bank expansion: specimen-1 core trio (2026-12-06)

Owner-approved 2026-12-06 09:52 ("Yes, add the extra core questions").
NOT pushed — parent verifies and pushes. Remote HEAD is still `d6841f3d`
(Learn follow-up fixes: best-attempt earned best + figure scenario).

## Why

The bank had 29 questions, 9 core, only 7 distinct core groups; one
attempt spends 6 core, so retakes could not keep the full 6-core mix
fresh. Live verification 2026-12-06 confirmed the sampler works; the
bank itself was the constraint.

## Item 1 — Specimen-1 core trio (radius / centre / deviator)

New questions on the worked example's FIRST specimen, in
`apps/web/src/lib/data/learn.ts` (inserted after `mc-deviator`):

- Values confirmed from `TRIAXIAL_EXAMPLE` before authoring (not from
  the brief's "≈318"): effective σ₃′ = 100.00 kPa, σ₁′ = 317.72 kPa
  (steps + params: "effective σ₃′ = 100, σ₁′ = 317.72").
- Hand computation (independent of the engine):
  - radius t = (317.72 − 100)/2 = 108.86 ≈ **108.9 kPa**
  - centre s′ = (317.72 + 100)/2 = 208.86 ≈ **208.9 kPa**
  - deviator q = 317.72 − 100 = 217.72 ≈ **217.7 kPa**
  All three equal the example's own listed t = 108.9, s′ = 208.9,
  q = 217.72 — verified by an ephemeral check script
  (`/tmp/check-specimen1-trio.mts`, not part of the repo).
- New ids: `mc-radius-s1` (answer 108.9 kPa), `mc-centre-s1` (answer
  208.9 kPa), `mc-deviator-s1` (answer 217.7 kPa). All `core: true`,
  topic `mohr-circle`, 20 points each, shared scenario
  `"triaxial-100-318"` — at most one per attempt, and a retake avoids
  the specimen when the previous attempt used it.
- Prompts are self-contained (every number in the prompt; no "that
  same test" / "second test" / "another test"). They carry the PRIMED
  effective symbols (σ₃′/σ₁′) as the worked example labels them — a
  deliberate choice: the lesson's point is that effective stress
  governs strength. The older 200/560 set uses unprimed symbols; that
  set is untouched (see the improvement note below).
- Bank is now 32 questions, 12 core, 8 core groups (was 29 / 9 / 7).

## Item 2 — "Another" opening removed (tiny, same file)

The brief named `mc-centre-fresh`, but that question already opens
"A triaxial test fails at σ₃ = 150 kPa…". The one that said "Another"
is `mc-circle-fresh` (the radius question): its prompt is now "A
triaxial test fails at σ₃ = 150 kPa and σ₁ = 450 kPa. What is the
radius of its Mohr circle?" Numbers, choices, answer and explanation
unchanged. The ephemeral check confirms zero cross-reference prompts
remain anywhere in the bank.

## Smoke

`scripts/smoke-learn-retake-rotation.mts`: case 6 updated to the new
counts (32 questions); NEW case 8 pins the trio (all three exist, all
core, one shared scenario, prompts self-contained, bank now 8 core
groups / 12 core questions; across seeds 7/11/23/42/99 at most one
trio question per attempt, and a second attempt avoids the trio when
the first used it). Header doc updated. `quiz.ts` doc comment updated
("had only 7 core groups" + the expansion note) — comment only, no
logic change.

## Verification (this batch)

- Answer check (ephemeral script above): all passed — hand calc
  t = 108.86, s′ = 208.86, q = 217.72; all three answer choices match;
  mc-circle-fresh opens "A triaxial test fails at…"; zero
  cross-reference prompts in the bank; bank 32, core 12.
- `smoke-learn-retake-rotation.mts`: all checks passed (incl. new
  case 8). Plain tsx from apps/web.
- `smoke-learn-result-copy.mts`: all checks passed (unchanged).
- `smoke-learn-points-delta.mts`: all checks passed (with the
  stub-react-register import).
- Typecheck: `./node_modules/.bin/tsc --noEmit --incremental false`
  from apps/web — exit 0.
- Build: `./node_modules/.bin/next build` from apps/web (dummy
  SUPABASE_URL + dummy SUPABASE_SERVICE_ROLE_KEY, in no file) — exit 0;
  then `node scripts/generate-sw.mjs` — 176 files precached, 0 warnings.
  Typecheck and build run sequentially, never in parallel.

## Files changed

- `apps/web/src/lib/data/learn.ts` — specimen-1 trio (3 new questions)
  + mc-circle-fresh prompt wording.
- `apps/web/scripts/smoke-learn-retake-rotation.mts` — case 6 counts,
  new case 8, header doc.
- `apps/web/src/lib/learn/quiz.ts` — doc comment only (7 → 8 core
  groups note).
- `docs/handovers/2026-12-06-mohr-bank-expansion.md` — this file.

## ⚠️ AFTER THE PARENT PUSHES, THE MOHR-COULOMB QUIZ MUST BE RE-PUBLISHED TO THE DATABASE (learning_paths.quiz)

**The live test reads the quiz from the DB, not from code; a code-only
push will NOT put the new questions live.** This is the same trap that
kept the old wording live through two deploys on 2026-12-06: the
parent had to generate the quiz JSON from code and UPDATE
learning_paths (25 → 29 questions) before the wording changed live.
After this push, re-publish the mohr-coulomb quiz the same way
(generate from code, UPDATE learning_paths SET quiz … WHERE slug =
'mohr-coulomb', verify has_old_wording=false / quiz_len=32 in the DB)
and confirm with a live retake. Also note: a push message containing
"[skip ci]" makes GitHub skip the auto-publish workflow entirely, so
content pushes need either a message without [skip ci] or a manual
publish afterwards.

## Improvement instinct (for the parent to put to the owner, not built)

The new specimen-1 trio uses primed effective symbols (σ₃′/σ₁′, as
the worked example labels them) while the older 200/560 trio uses
unprimed σ₃/σ₁ for the same kind of effective values. A lecturer
comparing the two sets in one test could read that as two different
conventions. Harmonising the 200/560 prompts to primed symbols is a
one-word-per-prompt change, but it touches live questions — worth
proposing as a yes/no, not built here.
