# Audit C/G batch — 2026-12-05

LAST audit batch. Citations C2–C6, gaps G1–G3, G4 confirmation, plus the HCM
chapter-citation flag the W batch left behind. After this batch the whole
2026-12-04 engine audit is closed. Evidence:
`~/workspace/omniciv-diagnosis/audit-cg-batch-evidence.md` (hand calcs,
verdicts, full file list). Do NOT push (coordinator brief: no push).
Manifests: `~/workspace/omniciv-diagnosis/audit-cg-batch-{engine,web}-manifest.txt`.

## What changed

- **C2 sewer**: self-cleansing velocity is now 0.75 m/s (foul, at one-third
  design flow, Sewers for Adoption §C7.2.3(3)) / 1.0 m/s (surface water, at
  pipe-full flow, §B6(9)) instead of a flat 0.6. New `sewer_type` input,
  new "Self-cleansing velocity" step + check + `V_self_cleansing` result.
  Honest flip: the slope case now fails (V_sc 0.647 < 0.75).
- **C3 SPT φ′**: attribution corrected to Wolff (1989)'s fit to Peck,
  Hanson & Thornburn (1974). Values unchanged (φ′ 32.9° at (N1)60=20).
- **C4 LE factor**: description now says "both flanges free to rotate on
  plan with the compression flange torsionally restrained".
- **C5 consolidation**: U(Tv) docstring rewritten correctly (code was
  already right). **C6 phase relationships**: pasted pile-group docstring
  replaced with the correct description. Neither changes any golden.
- **HCM**: freeway + multilane are both Ch. 12 in the 6th edition, not
  Ch. 14 (multilane was Ch. 14 in the 5th/2010 edition).
- **G1 retaining wall**: bearing check ADDED (Meyerhof, Das Ch. 19,
  FS ≥ 3.0, optional foundation-soil inputs, all four or none). Honest
  flip: the golden wall passes overturning 3.0 and sliding 2.31 but FAILS
  bearing (q_ult 333.95 kPa, FS 1.39). δ_b = φ KEPT (AASHTO 10.6.3.4-2
  supports it; changing it would flip the golden sliding FS below 1.5 on
  a judgement call).
- **G2a rc_column**: max-steel check added (BS 8110-1 §3.12.6.2: 6%
  vertical / 8% horizontal / 10% laps; EC2 §9.5.2(2): 4% / 8% laps;
  ACI 318-19 §10.6.1.1: 1–8%). New `cast_direction` input (BS only).
  The old "not checked" limitation is deleted.
- **G2b strip footing**: longitudinal (distribution) steel added —
  BS Table 3.25 (585.0), EC2 §9.3.1.1(2) 20% of principal (105.4),
  ACI Table 24.4.3.2 (810.0). New optional `As_prov_long` in check mode.
- **G2c raft**: design mode now enlarges the plan in 50 mm steps (keeping
  aspect ratio) when moments make q_max exceed q_allow or push q_min below
  zero. M_x=1500/M_y=2000 → B=L=7650; huge moments → honest refusal.
- **G3 EC8**: T_1 = C_t·H^(3/4) is §4.3.3.2.2(3), Eq. 4.6, scope up to
  40 m. H > 40 m with no supplied T1 is now refused with a teaching
  refusal (anomaly, no results). H=40 boundary ok; supplied T1 unaffected.
- **G4 doubly-reinforced T-section**: CONFIRMED genuine bug and FIXED.
  The old code solved x over the flange width alone even when the block
  reached the web, then computed Fc with the flange/web split — so
  equilibrium was violated (322,000 N short yielded, 608,738 N short
  unyielded). New `_solve_x_doubly` solves both branches consistently.
  Yielded case: x 238.253, M_Rd 1030.682 (was 925.8); unyielded:
  x 273.211, M_Rd 960.543 (was 765.5). Both now in exact equilibrium.
  Design mode was never affected.

## Verification (all green)

- Engine suite: **1,696 passed** (1,673 + 23 new), 0 failed.
- Fallback regen: **92/92, 853,295 bytes** (sewer V_sc 0.798, LEP bearing
  limitation, strip As_long 585 visible; raft/seismic/flexure unchanged,
  correctly).
- Typecheck: **0 errors** (real binary, run alone).
- Web build: **exit 0**; service worker 174 files precached, 0 warnings.
- Course smoke: **2,068 checks, 0 failures**.

## Flagged, not fixed

- δ_b = φ kept (see G1 above). ACI 4%-at-laps note left out of the column
  step (unverifiable from a source actually read). BS 5950 Table 13
  numbering still unverified. Bolt maxima still not validated. Supplied-T1
  values are trusted, not verified. Hidden-homework fixes (H1–H13), the
  beam diagram feature, and the rectangular-cap worked example/quiz
  question are separate work, untouched here.

## Next

The audit is closed. Next: hidden-homework fixes (H1 load build-up first),
then the beam diagram feature. Then the user deploys BOTH Render services
once (engine deploy carries design-target + S6 + γ_Rd + S7 + steel + S8 +
W + C/G), refresh-testing-account --apply, end-to-end verify, delete old
services. C/G live checks owed after deploy: sewer foul one-third-flow
values; wall bearing FS 1.39 flip; column max-steel refusal; strip
As_long; raft moment-enlarged plan; EC8 H>40 refusal; G4 T-section
M_Rd ~1030.7 yielded / 960.5 unyielded.
