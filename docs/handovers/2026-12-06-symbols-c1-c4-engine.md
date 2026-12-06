# Handover — Symbols audit C1–C4: prime the effective angle/cohesion in the engine (2026-12-06)

Owner's standing symbols instruction (2026-12-04): formulas must use the
correct, standard symbols, never invent a symbol. Audit:
`~/workspace/omniciv-diagnosis/symbols-audit-20261206.md`.
NOT pushed — parent verifies and pushes. Remote HEAD is `e23a3f3d`
(Mohr–Coulomb max-shear priming, verified live).

## Why

C1–C4 are one pattern: an engine module emits φ (or c) where the
quantity is the drained/effective parameter, so it must be φ′ (or c′).
Numbers, formulas, and answers are EXACTLY unchanged — symbols only.

## What changed

### C1 — Direct shear (engine + example + test comment)

`services/compute/omniciv_compute/modules/geotechnical/direct_shear.py`
- Docstring equations: `τ = c′ + σₙ·tan φ′`, `φ′ = arctan(m)`, `c′ = b`.
- Step 4 expression `\varphi' = \arctan(m)`, substituted `φ′ = arctan(...)`;
  check details "tan φ′", "φ′ (typical soils 0–60°)".
- Step 5 expression `c' = b = ...`, substituted `c' = ...`; notes
  `c' = ... kPa ≥ 0` / `c' = ... is negative … (c′ = 0)`.
- Fit note: "treat φ′ and c′ with caution".
- Results: `phi` symbol `\varphi'`, `c` symbol `c'`.
- Parameters: slope name "(tan φ′)", `phi` symbol `\varphi'`, `c` symbol `c'`.

`apps/web/src/lib/compute/direct-shear-example.ts` — title
"(φ′, c′ envelope)", summary `τ = c′ + σₙ·tan φ′`, header comments,
parameters (`\varphi'`, `c'`, "tan φ′"), results (`\varphi'`, `c'`),
steps (φ′ step, c′ step), checks ("tan φ′", "φ′ within…"), formulaLatex
`\tau = c' + \sigma_n\,\tan\varphi'`.

`services/compute/tests/test_direct_shear.py:17-18` — docstring comment
only (`φ′ = arctan(0.5)`, `c′ = 15.0 kPa`).

### C2 — Bearing capacity

`services/compute/omniciv_compute/modules/geotechnical/bearing_capacity.py`
- EC7 step: expression LHS `\varphi'_d`, substituted
  `φ′_d = arctan(tan30°/1.25) = …` (drained-only branch).
- Factors step: substituted is now conditional —
  `{'φ′' if drained else 'φ'} = {phi_used:.2f}° → N_c = …`.
  The step is also emitted for undrained runs, where φ = 0 is the correct
  total-stress convention (audit "Not issues": bc-undrained), so an
  unconditional prime would have been wrong there.
- Drained notes: "drained: φ′ > 0, so the general N_c/N_q… formulas
  apply — no φ = 0 shortcut" (both Terzaghi/Meyerhof and EC7 wordings).
  The "no φ = 0 shortcut" clause stays unprimed — it names the undrained
  condition.
- Meyerhof shape note: `≥ 10°` branch is now φ′ (φ ≥ 10 ⟹ drained);
  `< 10°` branch is conditional — `φ′` when phi_deg > 0, `φ` when 0
  (undrained Meyerhof reaches this branch with φ = 0).
- Inclination note: `α ≥ φ′ = …` (guarded by phi_used > 0, drained-only).

`apps/web/src/lib/compute/bearing-capacity-example.ts:103` — substituted
`φ′ = 30.00° → N_c = 30.14, N_q = 18.40, N_γ = 15.67`.

Left unprimed on purpose: Terzaghi N_γ table notes ("φ = …° is a
tabulated point"), the `sinφ` formula in the EC7 shape note, the
undrained notes ("undrained: φ = 0 ⇒ …", "φ = 0 (undrained)"), and
docstring/comment φ in generic formulas.

### C3 — Pile capacity

`services/compute/omniciv_compute/modules/geotechnical/pile_capacity.py`
- EC7 step: expression LHS `\varphi'_d`, substituted
  `φ′_d = arctan(tan…/…) = …` (drained-only branch).
- β step parenthetical: "(on the design angle φ′_d)" — the step's own
  expression already uses φ′ (additional same-quantity occurrence, not
  listed in the audit).
- End-bearing factor step: `φ′ = {phi_d:.2f}° → N_q = 23.18`
  (sand branch only; the clay branch uses c_u).

`apps/web/src/lib/compute/pile-capacity-example.ts:572` — substituted
`φ′ = 32.00° → N_q = 23.18`.

Left unprimed on purpose: φ = 0.90 / φ = 0.75 resistance factors
(cap checks, ACI φV_c) — a different symbol family, not a friction angle.

### C4 — Lateral earth pressure

`services/compute/omniciv_compute/modules/geotechnical/lateral_earth_pressure.py`
- Rankine step substituted: `φ′ = 30° → K_a = 0.3333`.
- Wedge error limitation: "too steep for the friction angle φ′ = …;
  …reduce the slope or increase φ′" (additional same-quantity
  occurrence, not listed in the audit; the `(cos²β < cos²φ)` formula
  condition inside it is left as the classical formula).
- Parameter: symbol `\varphi'`, name "Friction angle" (unchanged).

`services/compute/omniciv_compute/schemas/geotechnical/lateral_earth_pressure.py:79`
— input description "Angle of shearing resistance φ′ (degrees)".

`apps/web/src/lib/compute/lateral-earth-pressure-example.ts` — input
label "Friction angle φ′", parameter `\varphi'`, step substituted
`φ′ = 30° → K_a = 0.3333`.

Left unprimed on purpose: Rankine/Coulomb/K₀ formula expressions
(classical φ), the foundation-friction parameter `\varphi_f`
(different quantity — foundation soil, not the backfill), and the
summary's "φ, c, γ and embedment depth" (foundation-soil data, analysis
unspecified).

## Test expectations updated (symbols only — no numbers or goldens changed)

`services/compute/tests/test_phase1_foundations_conditions.py`
- `test_bearing_drained_branch_stated`: "drained: φ′ > 0, …" (C2).
- `test_bearing_shape_meyerhof_phi_below_10`: "φ′ = 5° < 10°, …" (C2).
- `test_bearing_inclination_steeper_than_phi`: "α = 35° ≥ φ′ = 30.00°,
  so i_γ = 0" (C2).

`services/compute/tests/test_phase1_sweep_geotechnical_conditions.py`
- `test_direct_shear_positive_cohesion_and_good_fit`: "c' = 15.000 kPa
  ≥ 0" (C1).
- `test_direct_shear_negative_cohesion_is_not_physical`:
  "c' = -10.000 kPa is negative" and "(c′ = 0)" (C1).

Each updated assertion carries a comment citing the symbols audit
(2026-12-06, C1/C2). No test numbers or golden values were touched.
The undrained assertions ("undrained: φ = 0 ⇒ …") still pass unchanged.

## Verification (this batch)

- Engine full suite (`~/.venv-omni-pytest`, `pytest
  services/compute/tests/ -q`): **1,918 passed, 0 failed** (baseline
  1,917 passed; the 5 initial failures were exactly the 5 test
  expectations above, all old-symbol assertions — the engine output
  already showed the primed symbols). The four module files alone:
  82 passed before the expectation updates.
- Web typecheck (`./node_modules/.bin/tsc --noEmit --incremental false`
  from apps/web): exit 0.
- Web build (`./node_modules/.bin/next build` from apps/web, dummy
  SUPABASE_URL + dummy SUPABASE_SERVICE_ROLE_KEY, in no file): exit 0;
  then `node scripts/generate-sw.mjs` — 176 files precached, 0 warnings.
  Sequential, never in parallel.
- `smoke-learn-retake-rotation.mts`: all checks passed (sanity check;
  no Learn files changed).

## ⚠️ AFTER THE PARENT PUSHES — three steps, in order

1. **Run `refresh-testing-account --apply`** — the saved examples in the
   owner's testing account carry the old step text; the refresh
   recomputes them on the new engine.
2. **Regenerate the testing fallbacks** (`generate-testing-fallbacks.cjs`)
   — the bundled fallback copies must match the new engine output.
3. **The LIVE engine will still show the old symbols until the owner
   manually redeploys the Render engine service** (auto-deploy is OFF).
   The web-side example copies go live with the Vercel deploy, but any
   live wizard/chat solve hits the deployed engine, which only changes
   after the owner's manual Render redeploy of `omniciv-engine`.

## Left for later batches (not this one)

- C5 (lep-crack-num quiz question, c → c′) and the notation sweep
  N1–N6 (`'` → `′` in plain-text prompts/explanations/steps) — separate
  batches per the audit's sequencing.
- U1–U5 — decisions, not fixes; untouched.
- `MODULE_NAMES["geotech.direct_shear"]` in
  `apps/web/src/lib/compute/result-meta.ts` still reads "Direct shear
  box (φ, c envelope)" — a catalogue name, not a calculation symbol;
  the audit did not flag it. The engine result symbols take precedence
  over RESULT_META in `run.ts` `mapEngine` (engine symbol first), so
  the primed engine symbols will display once the engine redeploys.

## Parent follow-up (2026-12-06 ~12:41 WAT)

- PUSHED `3c21f2c0` (13 files, manifest
  `~/workspace/omniciv-diagnosis/symbols-c1-c4-engine-manifest.txt`).
  Parent re-verified: engine module tests 158 passed, web typecheck 0,
  web build 0.
- Fallback regen DONE from the local engine (new code):
  102 examples, 1,052,479 bytes, `--check` now reports "Verified 102
  reproducible fallback examples". Direct shear shows
  "φ′ = arctan(0.50000) = 26.57 °"; bearing capacity shows
  "φ′ = 30.00° → N_c = 30.14, N_q = 18.40, N_γ = 15.67"; lateral earth
  pressure shows "φ′ = 30° → K_a = 0.3333". The pile-capacity
  fallback entry is the CLAY branch (α-method, no φ anywhere), so it is
  unchanged by this batch — the C3 sand-branch fix lives in the web
  example copy and in the engine, not in that fallback entry.
- Refresh NOT run: `apps/web/.env.local` is absent from this tree, so
  no service_role key is available to the script; the Supabase
  Management API only returns masked new-style keys that cannot
  authenticate (legacy-key warning). The refresh must wait until a full
  legacy service_role JWT is secured (e.g. from the Vercel env) and the
  owner has redeployed the Render engine — then run
  `refresh-testing-account --apply` against the redeployed engine.
- The LIVE engine still shows the old symbols until the owner manually
  redeploys the Render `omniciv-engine` service (auto-deploy OFF).
