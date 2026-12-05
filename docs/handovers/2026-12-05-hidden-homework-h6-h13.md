# Handover — hidden-homework batch H6–H13 (+ R1, R2, R3)

Date: 2026-12-05. Coordinator: H6–H13 subagent. Status: **built and verified,
not pushed**. Parent pushes from the three manifests in
`~/workspace/omniciv-diagnosis/hidden-homework-h6-h13-{engine,web-wiring,web-data}-manifest.txt`.

## What this batch is

The remaining eight gaps from the hidden-homework audit (H6 cross-module
chaining, H7 overburden stresses, H8 load→effect, H9 table lookups, H10
tributary/lumping, H11 reverse-direction direct-value refusals, H12 geometry
derivations, H13 unit mixing), plus three owner-added fixes: R1 report
reviews accumulate, R2 invite page restyle, R3 comment notifications
in-app-only + categorised + grouped per project.

It lands AFTER the user's own deploy of 2026-12-05 ~20:28 WAT (which carried
everything through H1–H5), so it needs a **second deploy** (his taps) before
the new engine + web are live. Nothing here is deployed.

## What changed

- **Engine** (67 files, 1.6 MB): shared derivation core in
  `core/derivations.py` + `schemas/shared_derivations.py`; H6 upstream
  carry-forward on 9 targets; H7 overburden on consolidation/SPT/settlement;
  H8 span-load on bending/shear-stress/flexure/shear-beam; H9 lookups on
  do_sag/rational_runoff/highway_capacity/pavement_traffic/seismic; H10
  tributary/lumping on truss/raft/rc_column/seismic-W; H11 moment-direct on
  DDM/steel_beam/rc_slab/rc_slab_two_way; H12 section geometry on
  beam_deflection/axial_stress; H13 unit fields on beam_deflection,
  pile_capacity, sewer_design, bearing_capacity, settlement. 51 new tests.
- **Web wiring** (22 files, 2.5 MB): `run.ts` (+37 ComputeBody fields, 24
  specs wired) + `NewAnalysisWizard.tsx` (all H6–H13 forms, carry-forward
  banner consuming localStorage `omniciv:carried-result`); new
  `CarryForwardButton.tsx` writing that key from the result page
  (`VerifiablePanel`); photo specs for span-load/moments/section on 4 specs;
  R1 reviewer list; R2 invite full page; R3 notification categories +
  grouping + no comment email.
- **Web data** (10 files + handover, 1.4 MB): 13 new Learn quiz questions;
  3 new fallback specs (DDM direct-q_u, consolidation overburden, flexure
  span-load); regenerated fallbacks 98/98.

## Verification (all green)

- Engine suite **1,811 passed** (1,760 + 51 new).
- Fallbacks **98/98** regenerated; new goldens in the JSON: DDM M0 282.24,
  consolidation S_c 0.1741 m, flexure A_s_req 329.8.
- Typecheck **0** (12 W1 errors found and fixed first: `?? undefined` on
  section fields, `undefined` not `null` on pile-group carried fields, five
  3-arg setter calls → object patches).
- Web build **exit 0** + `generate-sw.mjs` (175 files, 0 warnings).
- Course smoke **2,068 checks, 0 failures** (count unchanged — the smoke
  counts structural checks, not questions; the 13 new questions reuse
  existing lesson topics).

## Database changes

- **Migration written, NOT applied — parent applies it:**
  `supabase/migrations/20261205194200_report_reviewers.sql` (R1: new
  `report_reviewers` table, backfill from `reviewed_by`, ends with `notify
  pgrst, 'reload schema'`). **Notify pgrst after applying.** Until it lands,
  the R1 code degrades to the single-slot fallback (old overwrite behaviour).
- R3 needs no migration (grouping works on live rows; the
  `email_on_comments` column is now dead — a tiny future migration could
  drop it).

## Push plan (parent; three pushes, engine first)

1. Engine manifest — 67 files, 1,609,621 bytes.
2. Web-wiring manifest — 22 files, 2,468,029 bytes (includes the R1
   migration).
3. Web-data manifest — 11 files, 1,441,052 bytes (includes this handover).
Total 5,518,702 bytes — over the ~3 MB cap, hence three pushes. Never
include `.github/workflows/*`. Pushes carry `[skip ci] [skip render]`.

## Owed after this batch (not verified live)

- **R1**: after the migration is applied — throwaway report in `calcs`,
  two different members review it, both names persist on the sign-off card
  after a hard reload, delete the throwaway; plus a multi-reviewer PDF/Word
  export. Needs a third owner/editor member on `calcs` or a DB-inserted
  reviewer row. Never touch report `0af99e3b` or the Final report.
- **R2**: ~390 px screenshot; signed-in accept state render.
- **R3**: live scenario — several comments on a throwaway project, one
  grouped entry with the badge counting up, no comment email, invite/review
  still arrives in its own category; clean up afterwards.
- **H6 carry-forward button**: no live-browser click check (no browser in
  this subagent).
- **Second Render deploy** (owner's taps) + `refresh-testing-account
  --apply` after the engine deploy. Assistant deploy still not separately
  verified (a chat solve in the test pass will confirm it).

## Flagged, not fixed

- H13 rollout is scoped to 5 modules; force/stress unit fields on the rest
  are a follow-up (converters + pattern exist in `core/derivations.py`).
- H7: Δσ via 2:1 spread and Schmertmann layered overburden at the I_z peak
  not added (reasons in the evidence).
- Four modules have no photo spec (`bending_stress`, `shear_stress`,
  `beam_deflection`, `axial_stress`) — their new span-load/section paths are
  unwired on the photo side; creating those specs is a separate decision.
- R1: `resolveReport` now issues one extra query per report-page load
  (negligible). R2: `SiteHeader` keeps the ⌘K bar + "Open the app" button
  on the invite page (a quieter logo-only page would be a deliberate
  follow-up). R3: `markNotificationRead` (single-row) is now unused by the
  UI — kept as a thin delegate.

Full evidence (exact lines, hand calculations for every changed golden,
verification results): `~/workspace/omniciv-diagnosis/hidden-homework-h6-h13-evidence.md`.
