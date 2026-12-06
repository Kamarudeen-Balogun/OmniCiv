# Handover — Symbols direct-shear c′ leftover (2026-12-06)

Audit: `~/workspace/omniciv-diagnosis/symbols-audit-20261206.md` (C1).
Batch 4's handover flagged this as a small follow-up; built directly by
the parent (same size as the max-shear batch). NOT pushed yet — parent
verifies and pushes. Remote HEAD is `25a78833` (batch-4 fallbacks).

## Why

Batch 1 (C1) primed the direct-shear docstring, the φ′ step, and the
notes' `(c′ = 0)` / `φ′ and c′` mentions, but three plain-text `c'`
occurrences survived in the engine output: the cohesion-intercept
substituted step, both branches of its note, and the result symbol.
One more was found during this fix: the parameters list's
`"symbol": "c'"` (:249), which the batch-4 handover had not listed.

## What changed (2 files)

`services/compute/omniciv_compute/modules/geotechnical/direct_shear.py`
(symbols only; numbers/formulas/answers EXACTLY unchanged):
- `:192` substituted step `c' = {c:.3f} kPa` → `c′ = …`.
- `:197` note (negative branch) `c' = {c:.3f} kPa is negative …` → `c′ = …`.
- `:200` note (positive branch) `c' = {c:.3f} kPa ≥ 0 …` → `c′ = …`.
- `:231` result symbol `"c'"` → `"c′"`.
- `:249` parameters symbol `"c'"` → `"c′"` (found by the parent's
  re-grep after the first four edits).

Deliberately untouched: `:191` expression `r"c' = b =
\tau\big|_{\sigma_n = 0}"` — LaTeX, KaTeX renders `'` as a prime,
correct as-is. The docstring (`τ = c′ + σₙ·tan φ′`) and the `φ′`
parameter symbol were already primed in batch 1.

`services/compute/tests/test_phase1_sweep_geotechnical_conditions.py`
(strings only, with the existing C1 audit comments):
- `:502` `assert "c' = 15.000 kPa ≥ 0" in note` → `"c′ = 15.000 kPa ≥ 0"`.
- `:515` `assert "c' = -10.000 kPa is negative" in note` →
  `"c′ = -10.000 kPa is negative"`.

## Verification (this batch)

- After-grep: the only `c'` left in direct_shear.py is the `:191`
  LaTeX expression.
- Engine targeted tests: test_direct_shear.py +
  test_phase1_sweep_geotechnical_conditions.py — **59 passed**.

## AFTER THE PUSH — parent steps, in order

1. **Regenerate the testing fallbacks** from the local engine (the
   direct-shear fallback entry changes), then `--check`. Do NOT run
   refresh-testing-account — still blocked on a service_role key.
2. **Live solves still show the old engine strings until the owner
   manually redeploys omniciv-engine on Render** (auto-deploy OFF) —
   same standing item as batch 1. The web fallback path shows the new
   strings once the fallbacks are regenerated and pushed.
3. No Learn catalog re-publish needed: engine code only.
