# Handover — Mohr–Coulomb bank primed symbols (2026-12-06)

Owner-approved 2026-12-06 ~11:32 ("Yes, use primed symbols").
NOT pushed — parent verifies and pushes. Remote HEAD is `7d0709c6`
(0-add explainer line batch, just pushed).

## Why

The new specimen-1 trio (σ₃′ = 100, σ₁′ = 317.72 kPa) uses primed
effective symbols, as the worked example labels them, while the older
questions used unprimed σ₃/σ₁ for the same kind of effective values.
A lecturer comparing both sets in one test could read that as two
different conventions. This batch primes the older set so the whole
bank speaks one convention.

## What changed — 5 questions, symbols only

File: `apps/web/src/lib/data/learn.ts` (quiz prompts + explanations
only). Numbers, choice values, answers, and explanations' arithmetic
are EXACTLY unchanged — only σ → σ′ (and s → s′, σ-axis → σ′-axis
where the prompt says it). Prose was left as-is (e.g. "the mean of
the principal stresses") — symbol-only change, per the brief.

- `mc-radius` — prompt: "A triaxial test fails at σ₃′ = 200 kPa and
  σ₁′ = 560 kPa. What is the radius of its Mohr circle — the t-value,
  (σ₁′ − σ₃′)/2?" Explanation: "t = (σ₁′ − σ₃′)/2 = (560 − 200)/2 =
  180 kPa."
- `mc-centre` — prompt: "…Where does the circle centre s′ sit on
  the σ′-axis?" Explanation: "s′ = (σ₁′ + σ₃′)/2 = (560 + 200)/2 =
  380 kPa."
- `mc-deviator` — prompt: "…What is the deviator stress
  (σ₁′ − σ₃′)?" Explanation: "Deviator stress = σ₁′ − σ₃′ = 560 −
  200 = 360 kPa."
- `mc-circle-fresh` — prompt: "A triaxial test fails at σ₃′ = 150
  kPa and σ₁′ = 450 kPa. What is the radius of its Mohr circle?"
  Explanation: "Radius t = (σ₁′ − σ₃′)/2 = (450 − 150)/2 = 150 kPa."
- `mc-centre-fresh` — prompt: "…Where does the circle centre s′ sit
  on the σ′-axis?" Explanation: "Centre s′ = (σ₁′ + σ₃′)/2 = (450 +
  150)/2 = 300 kPa."

## Before/after grep (quiz region, learn.ts lines 779–1190)

- Before: 5 prompts stated effective principal stresses with
  unprimed σ₃/σ₁ (the 200/560 trio + the 150/450 pair).
- After: 0. "triaxial test fails at σ₃′" appears 8× (5 primed here
  + 3 specimen-1 trio); "σ′-axis" appears 3× (mc-centre-s1,
  mc-centre, mc-centre-fresh).
- No other file references the old prompt wording (repo-wide grep
  for the old strings returns nothing outside learn.ts); no exam
  bank reuses these numbers.

## Intentionally untouched (unprimed σ₁/σ₃ remain — correct as-is)

- `mc-confining` — cell pressure is a TOTAL stress (σ₃ = 160 total
  in the worked example; the ram adds axial stress up to σ₁ total).
  Priming it would be wrong.
- `mc-maxshear` (360/140) and `mc-maxshear-fresh` (500/200) — the
  prompts never say the stresses are effective, and maximum shear
  (the circle radius) is identical for total and effective stresses
  because pore pressure cancels in the difference. Ambiguous by the
  brief's rule → left unprimed.
- `mc-eff-num` — givens ARE total stresses (σ₁ = 400, σ₃ = 100,
  u = 40); the answer already uses σ₁′ = 360. Correct as-is.
- `order-specimen1` explanation — "then σ₁, then the effective
  stresses" describes the engine's reduction order: σ₁ (total,
  377.72) comes before the effective stresses. Correct as-is.
- `graph-phi` prompt + explanation — "the angle of the envelope to
  the σ-axis". The figure draws BOTH layers on one shared horizontal
  axis (primary Effective (σ′), secondary Total (σ)), so the axis
  itself is shared; the question asks the angle of the effective
  envelope (φ′) to that shared axis. Ambiguous by the brief's rule
  → left unprimed. If the owner wants it primed too, it is a
  one-word change in two lines.
- `es-criterion` distractor — the LaTeX wrong choice
  τ_f = (σ₁ + σ₃)/2 is a deliberately wrong formula with generic
  principal stresses; not an effective-stress statement. Left alone.

## Verification (this batch)

- `smoke-learn-result-copy.mts`: all checks passed.
- `smoke-learn-points-delta.mts`: all checks passed (stub-react-register import).
- `smoke-learn-retake-rotation.mts`: all checks passed.
- Typecheck: `./node_modules/.bin/tsc --noEmit --incremental false`
  from apps/web — exit 0.
- Build: `./node_modules/.bin/next build` from apps/web (dummy
  SUPABASE_URL + dummy SUPABASE_SERVICE_ROLE_KEY, in no file) —
  exit 0; then `node scripts/generate-sw.mjs` — 176 files precached,
  0 warnings. Sequential, never in parallel.

## ⚠️ AFTER THE PARENT PUSHES, THE MOHR-COULOMB QUIZ MUST BE RE-PUBLISHED TO THE DATABASE (learning_paths.quiz)

**This IS a quiz-content change: the live test reads the quiz from
the DB, not from code — a code-only push will NOT put the primed
wording live.** Same trap as the old wording on 2026-12-06. After
the push, re-publish the same way as the bank expansion (generate
the quiz JSON from code, UPDATE learning_paths SET quiz … WHERE slug
= 'mohr-coulomb', verify quiz_len = 32 AND no unprimed effective
prompts remain in the DB row — i.e. the 200/560 and 150/450 prompts
read σ₃′/σ₁′), then confirm with a live retake.

## Improvement instinct (for the parent, not built)

The two max-shear questions (mc-maxshear, mc-maxshear-fresh) are
now the only circle-geometry questions still unprimed, because their
prompts never say whether the stresses are effective. A student
comparing them with the primed radius/centre questions could wonder
whether "σ₁ = 360" means something different from "σ₁′ = 317.72".
If the owner wants, state "effective" in those two prompts (and
prime them) — but that changes what the question asks, so it needs
his yes/no, not a silent edit here.
