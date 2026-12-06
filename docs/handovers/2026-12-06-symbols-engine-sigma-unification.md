# Handover — Symbols audit follow-up batch 4: engine σ′ unification (2026-12-06)

Owner's standing symbols instruction (2026-12-04): formulas must use the
correct, standard symbols, never invent a symbol. Audit:
`~/workspace/omniciv-diagnosis/symbols-audit-20261206.md`.
NOT pushed — parent verifies and pushes. Remote HEAD is `fc1b715f`
(batch-3 fallbacks, pushed 2026-12-06 ~13:19 WAT).

## Why

Batch 3 (notation sweep N1–N7) unified the web copies and the
slope-stability engine only. These five engine modules still emitted
ASCII-apostrophe primes (`'`, U+0027) in plain-text docstrings, step
text, notes, summaries, and parameter descriptions — while the web
example copies for the same modules already used Unicode prime (`′`,
U+2032) after batch 3. A live solve therefore showed the web copy's `σ′`
in one place and the engine's `σ'` in another. This batch makes the
engine match. Numbers, formulas, answers, and arithmetic are EXACTLY
unchanged — prime character only.

## What changed (15 files)

Script: `~/workspace/omniciv-diagnosis/engine-sigma-unification.py`
(literal-char replaces only — LaTeX uses ASCII `\sigma'`/`\varphi'`/
`\gamma'`, so a literal Greek-char + apostrophe replace can never touch
a LaTeX field; the script refuses any line containing a
formulaLatex/latex:/expression/symbol field marker and reports it —
zero lines were refused). `c'` was never blanket-replaced (see below).
Replace order, longest first: `σ'_v0` → `σ′_v0`, `σ'_vp` → `σ′_vp`,
`σ'_v` → `σ′_v`, `σ'v` → `σ′_v`, `σ'` → `σ′`, `φ'` → `φ′`, `γ'` → `γ′`.
(`σ'v` → `σ′_v` follows batch 3's N4 convention: prime then subscript,
the bank's dominant spelling, as in `σ′_v0` elsewhere.)

### Engine modules (5 files) — before → after occurrence counts

- `services/compute/omniciv_compute/modules/geotechnical/consolidation.py`:
  σ' ×31 → 0. Docstring (`σ'₀`, `σ'f`, `σ'p`, `e–log σ'`), method
  docstring, figure markers (`σ'₀`/`σ'f`/`σ'p` labels), step text
  (`Δσ'`, `σ'f must exceed σ'₀`), limitations, and notes.
- `.../settlement.py`: σ'_v0 ×2 + σ'_vp ×2 → 0 (docstring + the
  substituted `σ'_v0 = … → σ'_vp = …` step string).
- `.../pile_capacity.py`: σ'_v ×2, γ' ×1, φ' ×3 → 0. Docstring
  (`f_s = β·σ'_v`, `f_s,avg = β·γ'·L/2`, `q_b = N_q·σ'_v(L)`,
  `β = (1 − sinφ')·tanφ'`, `tanφ'` M2 note) and one parameter
  description (`tanφ'`).
- `.../lateral_earth_pressure.py`: σ'_v ×7 → 0. Docstring
  (`σ_h(z) = K·σ'_v(z)` etc.), two code comments, and the substituted
  `σ'_v(H) = …` step string. Note: this module already used Unicode
  `σ′_v` in three plain-text strings (:18, :290, :372) — the file was
  internally inconsistent; now it is uniform.
- `.../spt_cpt_correlation.py`: σ'v ×9, φ' ×4 → 0. Docstring
  (`Cn = sqrt(pa/σ'v)`, `φ' = 27.1 + …`, `Qt = (qt − σv)/σ'v`),
  figure-label tuple (`σ'v`), step text (`φ' = 27.1 + …`,
  `φ' = arctan[…]`), and limitation strings (`qt/σ'v = 10–1000`).
  Note: `:81` already used Unicode `σ′_v` — now uniform.

### Engine schemas (5 files) — parameter descriptions + docstrings

- `services/compute/omniciv_compute/schemas/geotechnical/consolidation.py`:
  σ' ×26 → 0 (docstring + 10 field descriptions + 4 ValueErrors).
- `.../settlement.py`: σ'_v0 ×2 + σ'_vp ×2 → 0 (docstring + γ
  description).
- `.../pile_capacity.py`: σ'_v ×2, γ' ×1, φ' ×5 → 0 (docstring).
- `.../lateral_earth_pressure.py`: σ'_v ×2 → 0 (docstring).
- `.../spt_cpt_correlation.py`: σ'v ×8 → 0 (docstring + σ'v field
  description + H7 description + 3 ValueErrors).

### Tests (5 files) — strings only, no numbers or goldens changed

- `services/compute/tests/test_consolidation.py`: σ' ×23 → 0
  (docstring hand-calcs + trailing comments + the marker-label
  assertion `:189` `"σ'₀"` → `"σ′₀"`, with an audit comment).
- `.../test_settlement.py`: σ' ×6 → 0 (hand-calcs, `σ'_v0`/`σ'_vp`).
- `.../test_lateral_earth_pressure.py`: γ' ×1 → 0 (hand-calc
  `γ' = 20−9.81 = 10.19`).
- `.../test_spt_cpt_correlation.py`: σ' ×9 + φ' ×4 → 0 (docstring
  goldens + comments).
- `.../test_phase1_sweep_geotechnical_conditions.py`: σ' ×1 → 0 (the
  assertion `:435` `"qt/σ'v = 8.0 …"` → `"qt/σ′_v = 8.0 …"`, with an
  audit comment).

## Verification (this batch)

- After-counts (independent re-grep, not just the script): zero literal
  `σ'`/`φ'`/`γ'` in all 15 files. LaTeX backslash primes intact
  (`\sigma'` ×10 in consolidation.py, ×6 in pile_capacity.py, ×6 in
  spt_cpt_correlation.py — KaTeX renders `'` as a prime there, correct
  as-is).
- Engine full suite (`~/.venv-omni-pytest`, `pytest
  services/compute/tests/ -q`): **1,918 passed, 0 failed** (baseline
  1,918 — exact match; 1 pre-existing Starlette deprecation warning,
  unrelated). Targeted re-run of the six directly-affected test files
  after the final comment-only rewording: **162 passed**.
- No web files changed, so no web typecheck/build was run (nothing in
  `apps/web` was touched). Web example copies were verified to carry
  zero residual ASCII primes (batch 3 already unified them).
- No other engine code matches on the exact changed strings
  (repo-wide grep for `σ'₀`/`σ'f`/`σ'p`/`σ'v`/`σ'_v`/`σ'_vp`/`σ'_v0`
  outside the 10 engine files: no hits), so nothing else can break on
  the new strings.

## Deliberately left alone (with reasons)

- `c'` was never blanket-replaced. The only `c'` hits in scope are
  false positives, all verified intact: pile_capacity.py `:723/:725/
  :733/:735` (`z_unc']` dict-key quotes), settlement.py `:199` and
  schemas/settlement.py `:150/:171` (the quoted string `'Sc'`),
  test_phase1_sweep_geotechnical_conditions.py `:502/:515` (direct-shear
  assertions — see next bullet).
- **Direct-shear leftover (not this batch):**
  `direct_shear.py` still emits ASCII `c'` in live solves — step text
  `:192` (`c' = {c:.3f} …`), notes `:197/:200`, and the result symbol
  field `:231` (`"symbol": "c'"`). Its `:191` `expression` is LaTeX
  (`c' = b = \tau…`) and is correct as-is. The batch-1 (C1) handover
  already noted the engine text uses ASCII `c'` there; the two test
  assertions (`:502/:515`) still assert it. Small follow-up, same
  treatment (engine text + those two assertions + fallback regen).
- Undrained φ = 0, φ_cu, steel φ resistance factors, classical formula
  expressions (`sinφ`, `cos²φ`, N_q/K_a formulas): untouched, correct
  as-is. Slope-stability engine: already unified in batch 3.
- **Web stragglers (NOT this batch — engine scope only):** the wizard
  and other web surfaces still use ASCII `σ'` for the same quantities
  (NewAnalysisWizard.tsx σ' ×38 lines — input labels, method
  descriptions, comments; run.ts σ' ×15 — SPT input-summary labels
  `Effective stress σ'v` at :5064/:5068 plus comments; LessonContent.tsx
  ×1; analyses/new/page.tsx ×1). Plus the batch-3 queue: methods.ts σ'
  ×2 (description + machine-readable `outputs` list — check what reads
  it first) and sample-datasets.ts σ' ×2 (comment + CSV header — check
  what parses it first). These need their own audited pass (batch 5):
  some occurrences are visible labels, some are comments, and the
  wizard file is large — do NOT blanket-replace them without checking
  for snapshot/e2e tests matching the label text. Until that pass, a
  solve page will show the wizard's ASCII label next to the engine's
  Unicode step text.

## ⚠️ AFTER THE PARENT PUSHES — two steps, in order

1. **Regenerate the testing fallbacks** — the five modules' step text
   changed, so the bundled fallback copies are stale until regenerated
   from the local engine (`COMPUTE_URL=http://127.0.0.1:8000 node
   infra/scripts/generate-testing-fallbacks.cjs`, then `--check`;
   parent's step). Do NOT run refresh-testing-account here — it is
   blocked on a service_role key the parent does not have yet.
2. **Live solves still show the old engine strings until the owner
   manually redeploys omniciv-engine on Render** (auto-deploy OFF) —
   same standing item as batch 1. The web fallback path will show the
   new strings once the fallbacks are regenerated and pushed; the live
   engine path needs the Render redeploy.
3. No Learn catalog re-publish is needed: this batch changes engine
   code only, no `lib/data/**` content, and the schema descriptions
   follow the engine deploy path (same as batch 1's schema change), not
   the Learn publish path.
