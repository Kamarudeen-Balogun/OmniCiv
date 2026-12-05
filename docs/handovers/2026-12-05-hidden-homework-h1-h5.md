# Handover — hidden-homework batch H1–H5 (2026-12-05)

Coordinator batch, local only, NOT pushed. Remote HEAD is still `f0ad8468` (C/G batch). The user deploys both Render services once himself after this batch lands; the one deploy then carries design-target + S6 + γ_Rd + S7 + steel + S8 + W + C/G + H1–H5.

## What this batch is

The top five gaps from the 2026-12-05 hidden-homework audit (`~/workspace/omniciv-diagnosis/hidden-homework-audit.md`): exams give component loads, h + cover + bar diameter, bar notation ("4T20") and section designations ("UB 457×191×67"); the platform wanted one pre-factored effect, a direct d, a numeric A_s and 10 hand-typed section properties. H1–H5 closes those five gaps, each as an optional derivation alongside the direct input (flexible-input rule — every direct path stays byte-identical when the new fields are absent).

- **H1 Load build-up** — component loads (kN/m²) → G_k/Q_k → factored effect as the first worked steps (givens → combine loads → design/check). Accept BOTH components AND a direct pre-factored value. Load-combinations added as the 17th photo spec.
- **H2 Effective depth d** — derive d from h + cover + bar diameter (one/two layers) wherever a design module takes d directly; steps show the derivation.
- **H3 Steel as bars** — accept bar notation as input (4T20 → A_s) AND propose bars for a designed A_s,req (A_s,req 1,247.9 → 4T20 = 1,256 mm², stated as a proposal). Steps show the conversion both ways.
- **H4 Steel section properties** — accept the designation and look properties up (UB/UC table of 60 rows from MESteel BS 4-1; Blueprints IPE/HEA/HEB/HEM), copying the `frame` Blueprints pattern. Hand-typed properties still work.
- **H5 Self-weight** — derived from section/material where dimensions are known (concrete 25 kN/m³ × h; steel mass × 9.81/1000), or stated as excluded with the reason; same rule everywhere, stated in the steps.

## Design decisions (recorded)

- Derivations resolve in a preamble at the top of `run()` so steps run in classroom order (givens → combine loads → design/check); the d step comes before the build-up steps.
- Proposals are a step + a parameter, never a results row (results values stay numeric).
- Module VERSIONs are NOT bumped for the new optional inputs (S6/γ_Rd/S7 precedent — no migration needed).
- `load_buildup` effect for slab/steel_beam is `"none"` (the module converts the load itself), `"moment"` for flexure, `"shear"` for shear.
- `effective_depth` returns a dict `{d, formula, substituted}`, NOT a float — validators must use `["d"]`.
- `compute_load_buildup` returns a dict with `steps`, `w_ed`, `w_sls`, `G_k`, `Q_k`, `W_k`; signature is `compute_load_buildup(components, code, unit, *, self_weight, self_weight_label, span_mm, support, effect, imposed_category, citation)`. There is NO `build_load_buildup_steps` function.
- Lookup paths return the same keys: `A`, `rx`, `ry`, `D`, `bf`, `tw`, `tf`, `Ix`, `Iy`, `Zx`, `Sx`, `J`, `Cw`, `designation`, `source` — NOT `Ag`/`r_x`/`r_y`/`label`.
- `parse_bar_spec` returns a `label` key: count form `"4T20"`, spacing form `"T12 @ 150"`.

## Modules wired (13)

rc_slab, rc_beam_flexure, rc_beam_shear, steel_beam, rc_slab_two_way, rc_slab_ddm, pad_footing, strip_footing, combined_footing, raft_foundation, rc_column, steel_column, pile_capacity (cap only).

## Fixes found during verification (all fixed in this batch)

1. **DDM proposal units (real bug, caught by the fallback diff).** The DDM proposal used `propose_bar_spacing` on `as_req`, but DDM `as_req` is the TOTAL steel for the governing strip (ρ·b_strip·d), not a per-metre rate — the stored example read "A_s,req 1629.2 mm²/m → T20 @ 175". Fixed to a count proposal: "Governing strip A_s,req 1629.2 mm² → 9T16 = 1809.0 mm²" (`propose_bars`). The stale fallback was only visible because the local engine on port 8000 was started before the fix — the engine was restarted and the fallbacks regenerated. Lesson: restart the local engine after any engine edit before regenerating.
2. **Steel-beam photo spec required flags (known bug from the brief).** The 10 hand-typed property params were `required: true` with "Leave blank when the designation is given" hints, so `missingParams` blocked a designation-only photo. All 10 are now `required: false`, plus `needsOneOf: [["w_Ed", "dead_load"], ["section", "D"]]`. The buildBody was already correct.
3. **Learn quiz topics (caught by course smoke).** The 6 new reinforced-concrete-beam questions used invented topic strings (`load-buildup`, `effective-depth`, `steel-as-bars`, `self-weight`); the smoke requires every quiz topic to be a lesson id. Retopiced to existing lessons: build-up + self-weight → `rc-slab-design`; d-from + bars → `flexural-reinforcement`. The 2 steel-design questions already used the valid topic `steel-grades-sections`.

## Verification (all green, this batch)

- Engine suite: **1,760 passed, 1 warning** (1,696 baseline + 64 new derivation tests), `cd services/compute && ~/.venv-omni-pytest/bin/python -m pytest -q`, 53.88 s.
- Fallbacks: **95/95 regenerated** (92 + 3 new struct scenarios), 896,408 bytes. New: `struct.rc_slab:slab-load-buildup` (M_Ed 41.386, A_s,req 497.3, d 219, w_Ed 16.35), `struct.rc_beam_flexure:flexure-bars-and-d` (M_Rd 180.873, x 199.96, z 360.018 — the exam case), `struct.steel_beam:steel-beam-ub-designation` (M_Rd 404.5, M_b,Rd 167.4, V_Rd 635.9, util 0.807).
- Typecheck: **0 errors** (`./node_modules/.bin/tsc --noEmit --incremental false`, run alone, after the last edit).
- Web build: **exit 0** (`./node_modules/.bin/next build` from apps/web with dummy Supabase env, after the last edit) + `node scripts/generate-sw.mjs` (174 files precached, 0 warnings).
- Course smoke: **2,068 checks, 0 failures** (`npx tsx --tsconfig apps/web/tsconfig.json ~/workspace/omniciv-diagnosis/course-build-smoke.mts` from the repo root).
- Local engine on port 8000 stopped after the regen.

## Fallback diff vs remote (14 of 92 changed)

- 5 entries gained a "Proposed reinforcement" step (H3): pad_footing (845.0 mm²/m over 2850 mm → 2408.2 mm² total → 3T32 = 2412.0 mm²), strip_footing (585.0 mm²/m → T10 @ 125 = 628.0 mm²/m), combined_footing (longitudinal 2873.0 → 6T25 = 2946.0; transverse 845.0 mm²/m → T16 @ 225 = 893.3 mm²/m), rc_slab_two_way (short 271.9 → T10 @ 275 = 285.5; long 280.7 → T10 @ 275 = 285.5), rc_slab_ddm (1629.2 mm² → 9T16 = 1809.0 mm², after the units fix).
- 9 entries changed ONLY in `inputHash`/`slugBasis` with no visible inputPayload or step change (flexure, steel_column, raft, slab, steel_beam, shear, column, pile_capacity, pile_capacity:ec7-bored-clay). Cause NOT determined — the hash evidently covers more than the payload (the new optional schema fields are the likely cause). Flagged, not claimed as understood.
- The one-way slab and shear fallbacks show NO new proposal step: their proposals are gated behind opt-in `propose_bars` / `propose_links_bars` flags (default false) that the stored specs do not set. The pad/strip/combined/two-way/DDM proposals are unconditional in design mode. That asymmetry is deliberate (opt-in where the wizard owns the toggle) but worth knowing when reading the stored examples.

## Hand-verified goldens (changed or locked in this batch)

- Build-up cross-check: G_k 5.75 + Q_k 3.0 agrees EXACTLY with `struct.load_combinations` governing values — BS 12.85 / SLS 8.75; EC0 12.262 / 8.75; ASCE7 11.7 / 8.75.
- rc_slab: 250 mm slab, 4.5 m, G_k 8.25, w_Ed 16.35, M_Ed 41.386, d 219, A_s,req **497.3** (exact equilibrium, z capped at 0.95d; the K-method shortcut gives 491.8 — the solver's 497.3 stands).
- rc_beam_flexure exam case via d_from: A_s,req 1,247.9, z 360.596; bars "4T20" analysis → M_Rd 180.873 (x 199.96, z 360.018). Build-up fixture: 6 m, dead 5.0 + imposed 10.0 kN/m, self-weight 3.125 → G_k 8.125, w_Ed 27.375, M_Ed 123.19.
- rc_beam_shear build-up fixture: same 6 m beam → V_Ed 82.125 kN; BS v = 0.73, v_c = 0.636, A_sw/s 0.059 — minimum 0.2498 governs.
- steel_beam: UB 457×191×67 designation M_b,Rd **167.4** vs hand-typed **167.3** — a 0.1 kN·m table-rounding difference (published r_y 41.21 mm vs hand-typed 41.2 mm), not a different answer. IPE 300 verified against published values (A 5381 mm², I_x 8356 cm⁴, Z_x 557 cm³, S_x 628 cm³, r_x 12.46 cm, r_y 3.35 cm).
- rc_slab_two_way: 4.5 × 6.0 m interior panel → G_k 8.25, w_Ed 16.35, d 219, dy 207, M_sx,span **11.81** kN·m/m (Table 3.14 interior coefficient 0.0357 at ly/lx 1.333 — the simply-supported Table 3.13 value 0.045 was wrong for this panel).
- rc_slab_ddm: 6.0 × 6.0 m, G_k 6.0, q_u 12.0, D 6.0, L 3.0 (L/D 0.5), d 172, M0 **282.24** kN·m.
- pad_footing: BS design N_Ed 1200, q_allow 150, bc 300, d 500, h 550 → B 2850, A_s,req **715.0**. (The 845.0 mm²/m in the fallback is a different fixture: d 550, h 650, bc 400.) Build-up fixture (dead 800 + imposed 400 → N_Ed 1760, d 492) **honestly fails punching** (v_Ed 0.3701 > v_Rd 0.3506, util 1.056) — test accepts anomaly.
- strip_footing: dead 120 + imposed 50 → N_Ed 248 kN/m, d 394. combined_footing: N1 800, N2 1200, s 4000 **honestly fails one-way shear** (V 537.0 > V_Rd 481.6 kN, util 1.115) — test accepts anomaly. raft: dead 4000 + imposed 2000 → N_total 8800 kN. rc_column: 8T20 (= As1 = As2 = 1256) matches the direct run's M_Rd exactly; build-up N_Ed 2200 kN. steel_column: UC 203×203×46 matches the hand-typed run's P_c within 2%. pile_capacity: cap h 700, cover 50, T16 → d 642.
- Learn: 6 new questions in `lib/data/learn.ts` (reinforced-concrete-beam quiz) + 2 in `lib/data/steel-design-course.ts` (steel-design quiz), all points 20.

## Files changed (46)

Engine (36): `core/derivations.py` (new), `schemas/shared_derivations.py` (new), schemas + modules for the 13 wired modules, 7 new test files (`test_derivations.py`, `test_rc_slab_derivations.py`, `test_rc_beam_flexure_derivations.py`, `test_rc_beam_shear_derivations.py`, `test_steel_beam_derivations.py`, `test_rc_slab_two_way_ddm_derivations.py`, `test_footings_columns_derivations.py`), plus one existing-test edit (`tests/test_rc_slab_two_way.py` step count 11→12).

Web (10): `lib/compute/run.ts`, `components/analyses/NewAnalysisWizard.tsx`, `lib/solve-from-photo/methods.ts`, `lib/data/learn.ts`, `lib/data/steel-design-course.ts`, `lib/db/testing-seed.ts`, `lib/compute/struct-case-inputs.json` (new), `lib/compute/struct-cases.ts` (new), `lib/compute/verified-testing-examples.json` (regen 95), plus this handover.

## Push plan (parent pushes; do NOT push from here)

Total 4.33 MB — over the ~3 MB cap, so THREE pushes, engine first, wiring last:
1. Engine manifest — 36 files, 1.03 MB.
2. Web wiring manifest — wizard + run.ts + methods.ts + testing-seed.ts + struct cases, ~2.02 MB.
3. Web data manifest — learn.ts + steel-design-course.ts + verified-testing-examples.json + this handover, ~1.30 MB.
All three carry `[skip ci] [skip render]`. Manifests: `~/workspace/omniciv-diagnosis/hidden-homework-h1-h5-engine-manifest.txt`, `hidden-homework-h1-h5-web-wiring-manifest.txt`, `hidden-homework-h1-h5-web-data-manifest.txt` (NUL-separated, exactly one trailing NUL).

## Flagged, not fixed

- The 9 fallback `inputHash`/`slugBasis`-only changes are unexplained (see above) — verify the hash inputs before claiming them understood.
- Hand-copied web example files (`*-example.ts` under `apps/web/src/lib/compute/`) may now be stale where the engine emits proposal steps (pad/strip/combined/two-way/DDM). The generator-based sync of those files is already an open item; the live path (wizard → engine, fallback JSON) is current.
- The `inputHash` question and the example-file sync are the only known loose ends from this batch. H6–H13 and the beam diagram feature are untouched, per the brief.

## Evidence

Full evidence (exact lines changed, hand calculations for every changed golden, verification results): `~/workspace/omniciv-diagnosis/hidden-homework-h1-h5-evidence.md`.
