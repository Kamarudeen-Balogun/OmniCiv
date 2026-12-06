# Handover — Mohr–Coulomb max-shear primed symbols (2026-12-06)

Owner-approved 2026-12-06 ~12:05 ("Yes, prime the max-shear questions").
Built directly by the parent (small change, two questions) — NOT pushed yet.
Remote HEAD is `c6ea1004` (primed-symbols batch, verified live 11:57).

## Why

The two max-shear questions were the only circle-geometry questions
still unprimed, because their prompts never said whether the stresses
are effective. A student comparing them with the primed radius/centre
questions could wonder whether "σ₁ = 360" means something different
from "σ₁′ = 317.72". The owner approved stating "effective" in both
prompts and priming them.

## What changed — 2 questions, symbols only

File: `apps/web/src/lib/data/learn.ts` (prompts + explanations only).
Numbers, choice values, answers, and explanations' arithmetic are
EXACTLY unchanged — only σ → σ′ plus the word "effective".

- `mc-maxshear` — prompt: "A specimen has effective stresses σ₁′ =
  360 kPa and σ₃′ = 140 kPa. What is the maximum shear stress acting
  in it?" Explanation: "Maximum shear = circle radius t = (σ₁′ −
  σ₃′)/2 = (360 − 140)/2 = 110 kPa (at the top of the circle)."
- `mc-maxshear-fresh` — prompt: "A specimen has effective stresses
  σ₁′ = 500 kPa and σ₃′ = 200 kPa. What is the maximum shear stress
  acting in it?" Explanation: "τ_max = (σ₁′ − σ₃′)/2 = (500 −
  200)/2 = 150 kPa — the radius of the Mohr circle, acting on planes
  at 45° to the principal planes."

Max shear is identical for total and effective stresses (pore
pressure cancels in the difference), so stating "effective" changes
what the question asks, not the answer — the owner approved that.

## Verification (parent)

- Grep: zero "A specimen has σ₁ = " prompts remain; "effective
  stresses σ₁′" appears 2×.
- `smoke-learn-result-copy.mts`: all checks passed.
- `smoke-learn-points-delta.mts`: all checks passed
  (stub-react-register import).
- `smoke-learn-retake-rotation.mts`: all checks passed.
- Typecheck: `./node_modules/.bin/tsc --noEmit --incremental false`
  from apps/web — exit 0.
- Build: `./node_modules/.bin/next build` from apps/web (dummy
  SUPABASE_URL + dummy SUPABASE_SERVICE_ROLE_KEY, in no file) —
  exit 0; then `node scripts/generate-sw.mjs` — 176 files precached,
  0 warnings. Sequential, never in parallel.

## ⚠️ AFTER THE PUSH, THE MOHR-COULOMB QUIZ MUST BE RE-PUBLISHED TO THE DATABASE (learning_paths.quiz)

This IS a quiz-content change: the live test reads the quiz from the
DB, not code — a code-only push will NOT put the primed wording live.
After the push, re-publish the same way as the bank expansion
(generate the quiz JSON from code, UPDATE learning_paths SET quiz …
WHERE slug = 'mohr-coulomb', verify quiz_len = 32 AND zero unprimed
effective prompts remain in the DB row), then confirm with a live
retake.
