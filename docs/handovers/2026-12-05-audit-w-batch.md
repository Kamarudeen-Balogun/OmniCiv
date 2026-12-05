# Audit W batch — 2026-12-05

Coordinator session e30c79a5. W1–W7 (wrong-but-conservative items from the
2026-12-04 engine audit) plus the rectangular-column one-way-section crash
the S8 probe found. Remote HEAD before: `1516722c` (S8). **Not pushed by
this batch** — three manifests prepared (engine, web, fallbacks); see
`~/workspace/omniciv-diagnosis/audit-w-batch-{engine,web,fallbacks}-manifest.txt`.

## What changed

- **W1** Combined-footing shear sections now at d from the column FACES
  (BS 8110-1 §3.7.7.2, EC2 §6.2.2, ACI 318 §13.2.7.2), not the centres.
  V_Ed 522.3 → **421.1 kN** (rectangular), 521.4 → **425.8 kN** (trapezoidal,
  V_Rd 612.3 → 630.5). V_Rd otherwise unchanged; bearing still governs.
  Honest flip: s = 4000 mm now PASSES (was failing, util 1.107 → 0.964);
  the failing case is now s = 4500 mm (V_Ed 573.1, V_Rd 544.1, util 1.053).
- **W2** ACI minimum steel is now max(0.0018·420/f_y, 0.0014) for f_y ≥ 420
  (Table 24.4.3.2), 0.0020 below — 8 sites + DDM. At f_y = 500, ρ_min =
  0.001512: pad 1170.0 → 982.8, strip 810.0 → 680.4, raft 1260.0 → 1058.4,
  combined long 3978 → 3341.5 / trans 1170.0 → 982.8, pile cap 1260.0 →
  1058.4, slab 378.0 → 317.5, DDM col 720 → 604.8 / mid 1440 → 1209.6.
  All f_y = 420 goldens unchanged. Note: the slab at f_y = 500 flips to
  anomaly on deflection (Table 7.3.1.1 h_min 222.9 > 210) — not a W2 effect.
- **W3** VERDICT, no code change: 1.0G+0.8Q+0.8W is NOT a BS 8110 provision
  (BS 8110-2 §3.3.1–3.3.3: limit-state SLS uses characteristic values).
  All-1.0 SLS stands; only the step note was corrected.
- **W4** Multilane capacity gains the 65/70 mph band (HCM 6th Ex. 12-4):
  65 and 70 mph → 2300 pc/h/ln. Freeway table already correct.
- **W5** CBR standard loads are now per-standard: BS 1377-4 13.2/20.0 kN,
  ASTM D1883 13.34/20.02 kN (old code used IS 2720 13.44/20.16 for both).
  BS main golden 7.44/6.94 → 7.58/7.00, Mr 74.4 → 75.8; exam calc-6
  expected 7.44 → 7.58 (question now names BS 1377-4).
- **W6** EC3/BS5950 tension `net_below_gross` replaced by
  `governing_limit_state` (EN 1993-1-1 §6.2.3: min of gross-plastic and
  net-ultimate). Valid gross-governs inputs (N_u 694.7 > N_pl 660.0) now
  pass instead of being refused. No golden changes.
- **W7** Permeability bands now Das (2010) Table 7.1: clean gravel ≥ 1e-2,
  coarse sand 1e-4–1e-2, fine sand 1e-5–1e-4, silty clay 1e-7–1e-5,
  clay < 1e-7. Labels only — 8.333e-04 → coarse sand, 2.310e-05 → fine
  sand, 4.000e-04 → coarse sand. Das leaves 1e-8–1e-7 unlabelled; labelled
  clay with a docstring note.
- **CRASH** Pile-cap one-way shear no longer crashes when one direction's
  critical section falls outside the cap (l_c ≤ d): the missing direction
  is REPORTED (step text + limitation, V = 0), the other direction's
  check governs. Regression test on the exact geometry (cap 3000×3000,
  column 2000×400, d 600, ACI): status anomaly, V 600 vs φV_c 491.2,
  util 1.222.

## Verification (all green)

- Engine suite **1,673 passed** (1,659 + 14 new tests).
- Fallback regen **92/92** (848,139 bytes); changed values verified in the
  JSON; no old values remain.
- Typecheck **0** (real binary, run alone); web build **exit 0** +
  generate-sw 0; course smoke **2,068 checks, 0 failures**.
- Full evidence + hand calcs:
  `~/workspace/omniciv-diagnosis/audit-w-batch-evidence.md`
  (hand calcs in `/tmp/w-handcalc.py`).

## Flagged, not fixed

- HCM chapter citation (Ch. 12 vs Ch. 14) — C batch.
- Class-test → course-progress write path — still owed.
- Generator sync of hand-copied `*-example.ts` files — still owed; W updated
  the four files it touches in place (numbers only).
- Rectangular-cap worked example + deep-foundations checkpoint question —
  teaching follow-up, not a fix.
- Deploy: user waits till the end (after W + C/G) for ONE Render deploy
  carrying everything, then refresh-testing-account --apply, end-to-end
  verify, delete old services. Do NOT deploy from this batch.

## Next

C/G batch (C2–C6 citation/wording, G1 retaining-wall bearing, G2
steel/raft sizing, G3 EC8 40 m scope, G4 T-section confirmation), one
coordinator, after the W push.
