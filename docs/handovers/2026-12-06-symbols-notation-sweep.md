# Handover — Symbols audit batch 3: notation sweep N1–N7 (2026-12-06)

Owner's standing symbols instruction (2026-12-04): formulas must use the
correct, standard symbols, never invent a symbol. Audit:
`~/workspace/omniciv-diagnosis/symbols-audit-20261206.md`.
NOT pushed — parent verifies and pushes. Remote HEAD is `ece41130`
(C5+U1 quiz, verified live).

## Why

The bank used two prime characters for the same meaning: ASCII apostrophe
`'` (U+0027) and Unicode prime `′` (U+2032). The Dec-4 instruction names
′ as the correct symbol. In LaTeX math, `'` renders as a prime, so LaTeX
choices are NOT part of this problem — every `'` inside LaTeX math
(`$...$`, `\(...\)`, mathChoices, formulaLatex, `symbol:` fields) was left
alone. Only plain-text prompts, explanations, steps, lesson prose, and
engine plain-text strings change. Numbers, choices, answers, and
arithmetic are EXACTLY unchanged — symbols only.

## What changed (13 files)

Script: `~/workspace/omniciv-diagnosis/notation-sweep.py` (literal-char
replaces only — LaTeX uses ASCII `\sigma'`/`\varphi'`/`c'`, so a literal
`σ'`/`φ'`/`γ'` replace can never touch a LaTeX field; verified by grep
that no latex/formulaLatex field contains a literal Greek char followed
by an apostrophe). `c'` was never blanket-replaced (LaTeX `c'` is
correct); the 6 plain-text `c'` occurrences were targeted edits.

### N1. Consolidation — σ' → σ′
- `apps/web/src/lib/data/learn.ts`: quiz 34 occurrences (9 questions,
  matches the audit's ×34) + lesson prose 19 = **53** → σ′. Includes
  the `learn.ts:2259` figure caption (`σ'₀ = 100 kPa … σ'f = 220 kPa`
  → σ′). The `latex:` field on the same line (`\sigma'_p`) untouched.
- `apps/web/src/lib/compute/consolidation-example.ts`: **34** → σ′
  (comments, summary, labels; the `\\sigma'_0` symbol/expression
  fields untouched).
- `apps/web/src/lib/data/guides.ts` (EXTRA, beyond the audit's listed
  locations): the guide chapter duplicates the N1 lesson prose verbatim
  (same sentences as `learn.ts:2269` etc.), so its **37** σ' → σ′ too,
  plus the plain-text parameter name at `:2019` ("Cohesion: c' drained,
  c_u undrained" → c′). Its LaTeX `symbol:`/`latex:` fields untouched.

### N2. Slope-stability — φ'/c' → φ′/c′
- `apps/web/src/lib/data/learn.ts`: φ' **12** (ss-inf-num ×2,
  ss-inf-ru-num ×2, ss-coh-num ×2, ss-hc-num ×3, bc-terzaghi-num is N5;
  plus lep-k0-num ×2, see extras) and c' **4** targeted
  (ss-coh-num ×2, ss-hc-num ×2) → φ′/c′. Audit counts φ' ×9 / c' ×4
  for the slope questions alone — matched.
- Engine `services/compute/omniciv_compute/modules/geotechnical/slope_stability.py`:
  plain-text lines only (docstring 9/19/22, description 407, substituted
  482, notes 511/513/515/516/518/574, summary 725): φ' **9**, σ' **6**,
  c' **4** → φ′/σ′/c′. LaTeX expression lines (481/507/570/612/619) and
  symbol lines (458, 709) untouched — the web example copy already used
  φ′, so this removes the copy drift.
- Schema `services/compute/omniciv_compute/schemas/geotechnical/slope_stability.py`:
  docstring + field descriptions (lines 7/21/39/69/70/102/155): φ' **5**,
  c' **3**, σ' **1**, γ' **1** → Unicode.

### N3. Foundation-settlement — σ' → σ′
- `apps/web/src/lib/data/settlement-course.ts`: **7** (lesson prose
  ×3 + quiz ×4: set-sch-C1, set-c1-num, set-izp-num) → σ′.
- `apps/web/src/lib/compute/settlement-example.ts` (EXTRA, same pattern
  as N1's example file): **4** (comment + substituted string) → σ′.
- `apps/web/src/lib/data/exam-questions-geotechnical.ts` (EXTRA, same
  course family): settlement exam statements **3** (σ'_vp ×2, σ'_v0 ×1)
  → σ′.

### N4. Ground-investigation — σ′v / σ'_v → σ′_v
- `apps/web/src/lib/data/ground-investigation-course.ts`: σ′v **11**
  (lesson prose + gi-q-cn-cap prompt/choices) and σ'_v **2**
  (gi-cn-num prompt) → σ′_v (prime then subscript, the bank's dominant
  spelling, as in σ′_v0 elsewhere).
- `apps/web/src/lib/data/exam-questions-geotechnical.ts` (EXTRA, same
  spelling issue in the exam bank): σ′v **4** (ground-investigation
  exam statements/questions) → σ′_v.

### N5. Bearing-capacity — γ'/φ'/c' → γ′/φ′/c′
- `apps/web/src/lib/data/learn.ts`: bc-water-num γ' **1** → γ′;
  bc-terzaghi-num φ' **1** + c' **1** (prompt) → φ′/c′. bc-water (γ′)
  and bc-ec7 (φ′/c′) were already Unicode.

### N6. Lateral-earth-pressure exam — φ → φ′
- `apps/web/src/lib/data/exam-questions-geotechnical.ts`: calc-1
  "dry, cohesionless backfill with friction angle φ = 30°" → φ′ = 30°,
  matching calc-2 ("friction angle φ′ = 30°") for the same dry
  conditions. Numbers unchanged.

### N7. Minor variants
- `apps/web/src/lib/compute/spt-cpt-correlation-example.ts`: σ'v **10**
  → σ′_v; φ' **4** → φ′ (comments, labels, substituted strings; the
  `formulaLatex` fields with `\\phi'`/`\\sigma'_v` untouched).
- `apps/web/src/lib/data/learn.ts`: f′c **3** → f′_c (lesson prose
  `:2474` "f′c = 25 MPa", `:2561` and cs-shape explanation `:2601`
  "f′c ≈ 0.8 × f_cube"), matching f′_c elsewhere in plain text.

### Extras found during the sweep (same pattern, same files)
- `learn.ts:1949` lep-k0-num: φ' **2** (prompt + explanation) → φ′ —
  the audit did not list it, but it sits in the lateral-earth-pressure
  course next to batch 2's φ′ questions.
- `learn.ts:1808` bearing-capacity parameter name: "Cohesion: c'
  drained, c_u undrained" → c′.
- `apps/web/src/lib/compute/lateral-earth-pressure-example.ts`: σ'_v
  **2** (summary + substituted "σ'_v(H) = 90.00 kPa") → σ′_v. The
  "φ, c, γ" foundation-soil phrase in the same summary was left alone
  (analysis unspecified, per the C4 handover).

## Test expectations updated (symbols only — no numbers or goldens changed)

`services/compute/tests/test_phase1_sweep_geotechnical_conditions.py`
- `:232` "FS = tanφ'/tanβ" → "FS = tanφ′/tanβ" (N2).
- `:238` "u = 24.00 kPa lowers σ' to 48.36 kPa" → "σ′ to 48.36 kPa" (N2).
- `:256` "σ' = -12.00 kPa is negative (u exceeds σ_n)" → "σ′ = …" (N2).
- `:290` "θ_cr = 40.0° against the (β+φ')/2 ≈ 40.0° rule of thumb" →
  "(β+φ′)/2" (N2).
  Each carries a comment citing the symbols audit (2026-12-06, N2).
  The direct-shear assertions (`c' = 15.000 kPa`, `c' = -10.000 kPa`)
  still pass unchanged — C1's engine text uses ASCII `c'` there.

`services/compute/tests/test_slope_stability.py` — docstring hand-calcs
and assert comments only: φ' **25**, c' **13**, γ' **2** → Unicode.
`N'` (effective normal force) deliberately left as-is: not a Greek
symbol, not in the audit.

## Verification (this batch)

- After-counts: zero remaining literal σ'/φ'/γ' in any edited file;
  zero remaining σ′v / σ'v spellings (all σ′_v now). The only `c'`
  left in `learn.ts` (11 lines) are all `latex:`/`symbol:` fields —
  correct, untouched. The only `'` left in the slope engine module's
  LaTeX lines (481/507/570/612/619) and symbol lines (458/709) is
  correct LaTeX.
- Engine full suite (`~/.venv-omni-pytest`, `pytest
  services/compute/tests/ -q`): **1,918 passed, 0 failed** (baseline
  1,918 — exact match). Targeted slope + sweep + foundations files:
  158 passed. The 2 initial failures were exactly the 2 extra
  assertions above (lines 256/290), fixed by updating the strings.
- Web typecheck (`./node_modules/.bin/tsc --noEmit --incremental false`
  from apps/web): exit 0.
- Web build (`./node_modules/.bin/next build` from apps/web, dummy
  SUPABASE_URL + dummy SUPABASE_SERVICE_ROLE_KEY, in no file): exit 0;
  then `node scripts/generate-sw.mjs` — 176 files precached, 0 warnings.
  Sequential, never in parallel.
- Learn smokes (absolute --tsconfig from apps/web): result-copy all
  passed; points-delta all passed (with the stub-react-register import);
  retake-rotation all passed.
- Course-build smoke (repo root): **2,068 checks, 0 failures**.

## Deliberately left unprimed / untouched (with reasons)

- U2/U3/U4/U5 (audit: leave generic / ambiguous / convention):
  `bc-factors` + exam bearing-capacity-theory-1 ("functions of the
  friction angle φ"), `bc-three-terms`/`bc-shape` generic `c`,
  `graph-phi` σ-axis, `_Ed`/`_Rd` on BS 8110 questions.
- `f'c` ACI form (`learn.ts:2839` sh-vc-num "f'c = 28 MPa"): the audit
  calls it code-matched, not an issue — left alone.
- Steel φ resistance factors (φ = 0.90/0.75): different symbol family.
- φ_cu, undrained φ = 0: correct total-stress conventions.
- Classical formula expressions (`sinφ`, `cos²φ`, N_q/K_a formulas):
  left as the standard texts write them.
- Engine modules outside the brief's scope still emit ASCII primes in
  plain-text step/doc strings — see "Queued follow-up" below.
- `N'` in test comments: not a Greek symbol, not in the audit.

## ⚠️ AFTER THE PARENT PUSHES — three steps, in order

1. **Re-publish the affected content to the DB** (publish rule: the live
   tests read `learning_paths.quiz` / exam banks, not code). Affected:
   consolidation, slope-stability, foundation-settlement,
   ground-investigation, bearing-capacity, lateral-earth-pressure
   (quiz + exam), concrete-strength-quality (cs-shape), plus the
   ground-investigation exam bank. Generate each quiz/exam JSON from
   code and UPDATE the DB rows, then verify the rows carry the primed
   prompts. The push message will carry `[skip ci]`, so the auto-publish
   workflow will be skipped — the manual publish is required.
2. **Regenerate the testing fallbacks** — the slope-stability engine
   step text changed, so the bundled fallback copies are stale until
   regenerated from the local engine (parent's step; do NOT run
   refresh-testing-account here — it is blocked on a service_role key
   the parent does not have yet).
3. **Live-verify with retakes** on the affected courses (consolidation
   and slope-stability first — the two biggest groups), checking the
   primed symbols appear on the page.

## Queued follow-up (not this batch)

- **Engine σ' unification (separate engine batch):** the engine modules
  `consolidation.py`, `settlement.py`, `pile_capacity.py`,
  `lateral_earth_pressure.py`, and `spt_cpt_correlation.py` still emit
  ASCII-apostrophe primes in plain-text docstrings/step text (e.g.
  pile `q_b = N_q·σ'_v(L), σ'_v(L)=γ'·L`; LEP `σ'_v`; settlement
  `σ'_v0 = …`). This batch unified the web copies and the
  slope-stability engine only, per the brief. Unifying the rest needs
  the same treatment (engine text + test expectations + fallback regen
  + manual Render redeploy before live solves show it).
- **guides.ts-adjacent files (not audited):** `methods.ts` still has
  σ' in its consolidation description (`:148`) and in the machine-
  readable `outputs` list (`"σ'_f"`, `:149` — do NOT change the outputs
  list without checking what reads it); `sample-datasets.ts` still has
  σ' in a comment (`:12`) and a CSV header (`"Effective stress σ'"`,
  `:74` — do NOT change the header without checking what parses it).
  Both need their own audited pass.
- The LIVE engine still shows the old slope symbols until the owner
  manually redeploys the Render `omniciv-engine` service (auto-deploy
  OFF) — same standing item as batch 1.
