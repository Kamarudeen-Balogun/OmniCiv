# Steel audit batch (S14, S15, S16, S17 + S460 plate) — 2026-12-05

## What changed

- **S14 — BS 5950 shear-buckling threshold** (`steel_beam.py`, schema):
  plain 70.0 → **70ε rolled / 62ε welded** (BS 5950-1:2000 §4.2.3, read
  from the code text), ε = √(275/p_y). New `section_type` schema field
  (default `"rolled"`), a `shear_buckling_ok` check, and the gate stated in
  the step. UB 457×191×67 golden unchanged (d/t 48.0 ≤ 70.0; M_Rd 404.5,
  M_b,Rd 167.3, V_Rd 635.9, util 0.807). Honest flip: a welded section at
  S355 d/t 59.94 or S275 d/t 65.0 now fails (anomaly, no results).
- **S15 — AISC design K** (`column_buckling.py`): design now uses the
  recommended values 0.65/0.80/2.10 instead of the theoretical 0.5/0.7/2.0
  (AISC 360 Table C-A-7.1); Euler and EC3 keep theoretical K. Capacities
  drop as they should: fixed–fixed φP_n 2114.46 → **1896.8**, fixed–pinned
  1817.86 → **1654.0**, fixed–free 360.65 → **327.12** kN (100×100 solid,
  L = 3000 mm, F_y = 275 MPa — hand chain in the evidence). One bug found
  and fixed during verification: the "theoretical and design K agree"
  branch fired wrongly for AISC.
- **S16 — ASCE 7 period cap** (`seismic_base_shear.py`): a supplied T is
  now capped at C_u·T_a when h_n is given (§12.8.2; C_u from Table 12.8-1,
  next-higher-row rule, no interpolation). Worked case: S_D1 = 0.4267 →
  C_u = 1.4, T_a = 0.5285 s → cap 0.7399 s; T = 2.0 → capped 0.74,
  **C_s 0.0323 → 0.0721, V 161.3 → 360.4 kN**. Without h_n the step says
  the cap could not be checked and a limitation recommends supplying h_n.
  Estimated T unchanged.
- **S17 — bolt geometry minima** (`steel_bolted_connection.py`, schema):
  EN 1993-1-8 Table 3.3 minima (e1, e2 ≥ 1.2d0, p1 ≥ 2.2d0, p2 ≥ 2.4d0)
  are now validated on every EC3 run — a joint below them hard-blocks with
  a teaching refusal naming the minimum, the supplied value and the clause.
  Capacities unchanged (F_v 94.1, F_b 206.4, F_Rd 376.3); EC3 example now
  5 steps. The maxima are still NOT validated (limitation says so).
- **S460 plate p_bs** (same module): Table 32 value **670** for S460
  (was 550); S275 460 and S355 550 unchanged. P_bs 132.0 → **160.8 kN**;
  group F_Rd stays 367.5 kN (shear governs) — no status flips. Schema now
  rejects plate_fy > 460.

## Web ripple

- Wizard: `sbSectionType` rolled/welded selector (BS 5950 only) + prefill +
  submit payload; `run.ts` sends `section_type` for BS 5950 runs and shows
  the gate in the inputs summary.
- Tables: Table 3.3 page now says the minima ARE validated (maxima still
  not); Table C-A-7.1 page now says AISC USES the design K.
- Learn: column-buckling callout updated (design K for AISC runs); the
  `cb-k-design` question was already correct.
- Courses/guides: period-caps callout (ASCE cap now enforced; G3 still
  open), steel-beam guide gate stated (70ε/62ε).
- Examples: EC3 connection gains the geometry step + check; BS beam gains
  `shear_buckling_ok`; AISC column assumption + step wording updated.
  Steel-design course EC3 checkpoints move stepIndex 0 → 1 (geometry step
  is now steps[0]).
- Fallbacks regenerated: 92/92.

## Verification

- Engine suite **1,655 passed** (1,646 + 9 new tests), 0 failed.
- Fallback regen **92/92** (847,981 bytes); changed values spot-checked in
  the JSON.
- Typecheck **0** (real binary, run alone). Web build **exit 0**; service
  worker 174 files, 0 warnings. Course smoke **2,068 checks, 0 failures**.
- Evidence: `~/workspace/omniciv-diagnosis/audit-steel-batch-evidence.md`
  (hand calculations for every changed golden, exact lines changed).

## Still owed

- **Parent pushes** (3 pushes, `[skip ci] [skip render]` — the engine is
  NOT deployed yet, so the auto-publish workflow must not run): engine
  manifest, web manifest, fallbacks + this handover manifest. See the
  evidence for the split.
- **Owner deploys BOTH Render services** after the push (engine carries
  design-target + S6 + γ_Rd + S7 + steel; assistant carries the
  advisory-narration fix), then verify live and run
  `refresh-testing-account --apply`.
- Flagged, not fixed: G3 EC8 T_1 40 m scope; bolt maxima not validated;
  γ_Rd 1.2 rests on the user's word; class-test → course-progress write
  path; generator sync of hand-copied example files. Full list + reasons in
  the evidence.
