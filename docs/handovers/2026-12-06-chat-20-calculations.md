# Chat + the 20 calculations (expansion item 1) — 2026-12-06

Teach the chat to route and solve the 20 calculations added 2026-12-03.
One file changed: `apps/web/src/lib/solve-from-photo/methods.ts` (19 new
photo specs covering 20 methods — SPT + CPT share one spec — plus
PHOTO_STANDARDS entries, example imports and count corrections).
No engine math changed, no wizard/catalog/orchestrator changes, no Render
work, no secrets, no deletions, no new dependencies.

## Diagnosis (before)

Verified by DB reads 2026-12-06 ~19:50 WAT, before any change:

- Routing: ALL 20 routable already. All 21 catalog rows (20 methods;
  SPT/CPT = 2 rows, 1 module) are `status='live'` with module_key set in
  `method_catalog`; all 21 have rows in `method_routes` WITH embeddings.
  The orchestrator's `/route-methods` retrieves over that index, so a new
  module + publish is a new route with no code change. No orchestrator
  change needed.
- Wizard: all 20 wired — `NewAnalysisWizard.tsx` form sections, run.ts
  MODULE_SPECS `buildInputs` entries, and the run.ts alias table all cover
  them.
- Engine modules: all exist under `services/compute/omniciv_compute/modules/`.
- Worked examples: all 20 `*-example.ts` files exist in
  `apps/web/src/lib/compute/`.
- Photo specs: NONE of the 20 had one. Without a spec, a chat pick comes
  back `routeOnly: true` — the chat offers the wizard link instead of
  solving in-chat (`lib/orchestrator/routed-methods.ts` joins routed
  methods to specs by engine moduleKey; `lib/orchestrator/pick.ts`).

## Per-method before / after

| # | Method (catalog slug) | Engine module | Before | After |
|---|---|---|---|---|
| 1 | settlement | geotech.settlement | routable, routeOnly | spec `settlement` (elastic + Schmertmann, BS 8004) |
| 2 | bar-bending-schedule | general.bar_bending_schedule | routable, routeOnly | spec, 3 mark slots, BS 8666 |
| 3 | concrete-mix-design | mat.concrete_mix_design | routable, routeOnly | spec, ACI 211.1; strength param named `fc`, NOT `fck` (see below) |
| 4 | earthwork-volumes | general.earthwork_volumes | routable, routeOnly | spec, 3 segment slots |
| 5 | beam-deflection | struct.beam_deflection | routable, routeOnly | spec, 8 cases, section helper or direct I |
| 6 | wind-load | struct.wind_load | routable, routeOnly | spec, ASCE 7-16 + EC1 modes |
| 7 | seismic-base-shear | struct.seismic_base_shear | routable, routeOnly | spec, ASCE 7-10 + EC8 modes; R and ductility mutually exclusive |
| 8 | steel-column-bs5950 | struct.steel_column | routable, routeOnly | spec, BS 5950-1:2000 §4.7 |
| 9 | pump-sizing | hyd.pump_sizing | routable, routeOnly | spec, Darcy–Weisbach / Colebrook–White |
| 10 | water-demand | hyd.water_demand | routable, routeOnly | spec, WHO guidance |
| 11 | sewer-design | hyd.sewer_design | routable, routeOnly | spec, check / diameter / slope modes |
| 12 | spt-correlation | geotech.spt_cpt_correlation | routable, routeOnly | shared spec `spt-cpt-correlation`, SPT mode |
| 13 | cpt-interpretation | geotech.spt_cpt_correlation | routable, routeOnly | shared spec, CPT mode (sand / clay) |
| 14 | permeability | geotech.permeability | routable, routeOnly | spec, constant-head / falling-head / Hazen |
| 15 | cbr | geotech.cbr | routable, routeOnly | spec, BS 1377-4 |
| 16 | sight-distance | trn.sight_distance | routable, routeOnly | spec, AASHTO Green Book |
| 17 | highway-capacity | trn.highway_capacity | routable, routeOnly | spec, HCM 6th |
| 18 | signal-timing | trn.signal_timing | routable, routeOnly | spec, Webster (1958), 4 phase slots |
| 19 | aggregate-grading | mat.aggregate_grading | routable, routeOnly | spec, ASTM C136, 6 sieve slots |
| 20 | steel-tensile | mat.steel_tensile | routable, routeOnly | spec, BS EN ISO 6892-1, round / rectangular |
| 21 | slump-workability | mat.slump | routable, routeOnly | spec, BS EN 206 |

Photo-spec registry is now 37 specs (17 existing + 20 new). The header
comments that said "36" were a miscount from an earlier batch and are
corrected to 37 in this push.

## Design decisions

- Spec keys = catalog slugs; `buildBody` returns
  `{ module: "<slug>", ...prefixed ComputeBody fields, standard }` — the
  same contract as the existing specs, so the engine run is the wizard's
  own (run.ts MODULE_SPECS `buildInputs` reads the prefixed fields).
- Mode-switched methods use `required: false` for mode-specific params +
  `extraCheck` (the steel-beam precedent — extraCheck is enforced in
  ChatThread solveConfirm, SolveFromPhoto and MethodPicker; a null
  buildBody yields an honest error turn).
- List inputs flatten into fixed numbered slots (bar marks, earthwork
  segments, signal phases, sieves), assembled into the wizard's row
  arrays in buildBody (the load-combinations `case${i}_name` loop is the
  precedent). Slots beyond the golden count are optional; the loader
  skips blank slots.
- No families added; no orchestrator changes (`router.py`
  ROUTE_SEED_UTTERANCES untouched — Render auto-deploy is off, and
  routing already works from name + summary). Adding per-method seed
  utterances is a follow-up for an owner redeploy.
- `concrete-mix-design`: strength param named `fc`, NOT `fck` —
  `paramLabelForCode` would relabel "fck" per the user's code (f_cu under
  BS 8110), but the module is ACI 211.1 (f′_c always). Spec carries
  `code: "ACI"`. `steel-column-bs5950` carries `code: "BS5950"`;
  `settlement` carries `code: "BS8004"` (mirrors pile-capacity).
- Beam deflection reuses the existing `sectionFields` helper
  (section_shape / section_b / section_h / section_d → secShape / secB /
  secH / secD); its stale "unwired until those specs land" comment is
  updated — axial_stress still has no spec.

## Bugs found and fixed while writing

1. **Wind-load blank Cp sent as 0** (found ~20:00 WAT): the buildBody
   guard `Number.isFinite(num(v.cpW))` passed for a BLANK field because
   `num("")` = `Number("")` = 0 — a blank Cp would have been sent as 0,
   overriding the engine default. Fixed to the presence check
   `v.cpW !== undefined && v.cpW !== "" && Number.isFinite(num(v.cpW))`
   (same for cpL; gcpi was already guarded). The file's own convention
   for optional numbers is `> 0` guards; use the presence check only
   where 0 is a meaningful value. Pinned by the smoke
   ("wind blank cpW stays unset").
2. **Beam-deflection section swallowed the direct-I path** (found by the
   smoke, 2 failures): `sectionFields` returns `{}` (truthy!) when no
   dimensions are given, so `if (!(section || I > 0))` passed with an
   empty section and the `if (section)` branch ran — `dfI` was never set
   and `buildEngineInputs` returned null for the golden I-only case.
   Fixed with an explicit `hasSection = Object.keys(section).length > 0`.
   Any other spec using a helper that returns `{}` on empty input has
   the same trap — check before reusing the pattern.

## Verification

- Typecheck: `./node_modules/.bin/tsc --noEmit --incremental false`
  from apps/web — 0 errors (run twice: once before the beam-deflection
  fix, once after).
- Build: `./node_modules/.bin/next build` from apps/web with dummy
  SUPABASE_URL + dummy SUPABASE_SERVICE_ROLE_KEY — BUILD_EXIT:0
  (run twice, same reason; typecheck and build sequential, never in
  parallel).
- Smoke: `~/workspace/omniciv-diagnosis/smoke-chat-20-calculations.mts`
  — **218/218 checks passed**. For each of the 20 specs it feeds the
  worked-example golden values into buildBody (non-null, module slug
  correct, standard attached), then through `buildEngineInputs` (non-null
  with the expected engine keys), plus the CPT sand/clay second modes,
  row-array payloads (BBS bars ×3, earthwork segments ×1, signal phases
  ×2, sieves ×6) and 11 refusal cases (missing required input → null
  body). Invocation (from apps/web):
  `npx tsx --tsconfig "$PWD/scripts/smoke-tsconfig.json" --import ~/workspace/omniciv-diagnosis/stub-react-register.mjs ~/workspace/omniciv-diagnosis/smoke-chat-20-calculations.mts`
  (note the flag order — `--tsconfig` before `--import`; reversed, node
  rejects `--tsconfig`).
- Golden values used (from the `*-example.ts` files): settlement elastic
  square 2×2 m, q 100 kPa, Es 20 MPa, ν 0.3, Df 0, S_allow 25 mm; BBS B1
  4×Y16 6000 / B2 2×Y12 6000 / S1 20×Y8 300+500+300+500 + 160 hook,
  waste 5%; mix f′_c 30, s 4, w/c 0.50, water 185, air 2%, SG 3.15 /
  2.65 / 2.70, fine frac 0.40; earthwork 1 segment L 50 m, cut 12/16/18,
  fill 3/2.5/1 m²; beam-deflection ss_udl span 6 m, E 200000 MPa,
  I 100000000 mm⁴, w 10 kN/m, limit 250; wind ASCE 7-16 V 40, H 10, B 20,
  exposure C, Kzt 1.0, Ke 1.0, Kd 0.85, G 0.85, CpW +0.8, CpL −0.5,
  GCpi 0.18; seismic ASCE 7-10 Ss 1.0, S1 0.4, site D, R 8, Ie 1.0,
  W 5000 kN, hn 12 m, steel_moment; steel column UC 254×254×73,
  Ag 9320, rx 110.7, ry 64.8, Lex/Ley 4000/4000, py 275, axial 1400 kN;
  pump Q 0.05, H_static 20, residual 5, L 200, D 0.15, ε 0.045, ΣK 5,
  η 0.70, NPSHr 4, suction lift 3, hf_suction 0.5; water demand P 10000,
  q 150, f_day 1.5, f_hour 2.5, losses 0%, storage 0.5 d, fire 100 m³;
  sewer check Q 0.05, D 0.3 m, n 0.013, S 0.005, foul, v 0.75–3.0;
  SPT N 20, σ′_v 100, ER 60%, rod 12 m, liners, borehole 100 mm; CPT sand
  qc 8000, σv 150, σ′_v 100, fs 80; CPT clay qc 1200, σv 150, σ′_v 100,
  Nk 15; permeability constant-head V 250 cm³, t 60 s, L 100 mm,
  A 1000 mm², h 500 mm; CBR 1.0 kN @ 2.5 mm, 1.4 kN @ 5.0 mm;
  sight distance V 100 km/h, t 2.5 s, f 0.35, grade −4%, provided 210 m,
  decision 5.0 s, passing 4.0 s / 15 / 2.5 / 10 s / 80 / 30;
  highway capacity freeway V 4500 veh/h, PHF 0.92, N 3, trucks 10%,
  fp 1.0, FFS 70 mph; signal Phase 1 North-South q 600/s 1800, Phase 2
  East-West q 450/s 1800, lost time 8 s, pedestrian North-South
  crossing 14 m at 1.2 m/s; aggregate fine 4.75:10 g, 2.36:60 g,
  1.18:150 g, 0.600:280 g, 0.300:280 g, 0.150:150 g, pan 70 g;
  steel tensile round d 12 mm, L0 60 mm, Py 55 kN, Pmax 68 kN, Lu 69 mm,
  minima 460/550 MPa/12%; slump 75 mm, true, S2.
  (Sewer diameter 0.3 m is a smoke choice — the golden example does not
  state D; the check case needs one.)

## Live verification — OWED (parent to arrange)

The subagent has no live browser. Parent to arrange a cloud-browser
check as mide (mide85356@gmail.com, saved login) on the live build:
a chat solve for a sample of the newly-routed methods that reaches the
right method and returns engine numbers (e.g. "design a concrete mix
for 30 MPa", "CBR from 1.0 kN at 2.5 mm and 1.4 kN at 5.0 mm",
"beam deflection for a 6 m simply-supported beam under 10 kN/m").
Wait ~3 min after the buildId flips before verifying (stale-build
lesson); if code and live disagree, re-check after the deploy settles.

## Push

- Remote HEAD before push: 1117f3d7.
- Push SHA: **b779ee64d9573e1d0bc66db4b77e3b4fc44f68e6** (pushed 2026-12-06
  ~20:16 WAT; approval card approved; 9 files — the spec file, this
  handover, plus the 7 on-disk handover updates from earlier 2026-12-06
  batches that were stale on remote: dataset-upload-screening,
  admin-refresh-route, ui-rework, leaderboard-toggle, sample-picker,
  learn-continue-slider, slug-retry-rls).
- Live buildId: **HtMEsbqx72m9tVDE9z-0s** — flipped by ~20:19 WAT
  (~3 min after the push); confirmed by a cache-busted read AND a plain
  read, both showing the new buildId.
- Message: `[skip ci] [skip render]` — content unchanged in the DB
  (no Learn/methods content touched), so no re-publish needed.
- Files: `apps/web/src/lib/solve-from-photo/methods.ts`,
  `docs/handovers/2026-12-06-chat-20-calculations.md` (+ the on-disk
  handover updates from earlier 2026-12-06 batches riding this push,
  per the bulk-push rule).

## Known limits (recorded, not defects)

- The shared 0-value quirk: `hasPhotoValue` / `_has_value` treat 0 as
  "no value", so a literal 0 cannot satisfy a required param in chat
  (slump 0 mm, static lift 0 m, air content 0%, a zero end-area in an
  earthwork segment). The wizard covers those.
- Mode-switched specs rely on extraCheck, which the orchestrator does
  NOT know about — its `complete` can be true while extraCheck blocks;
  ChatThread blocks the solve and shows the message, which is the
  designed behaviour.
- No family change for beam-deflection (the router's lexical boost
  handles "deflection" as a discriminating name word; the beam family's
  "deflection" keyword was deliberately left alone to avoid regressing
  the flagship beam flow).
- bending_stress / shear_stress / axial_stress still have NO photo spec
  (separate decision; beam_deflection is now covered by this item).
- ROUTE_SEED_UTTERANCES not extended (see design decisions) — follow-up
  for an owner redeploy, since Render auto-deploy is off.

## Live verification — PARTIAL PASS (cloud browser as mide, 2026-12-06 20:21–20:25 WAT)

1 of 3 prompts solved in-chat with engine numbers; the other 2 reached
the right method but stopped at the input form with Solve disabled. No
wizard link was offered in any test — the routeOnly gap is closed.

- CBR — PASS. "CBR from 1.0 kN at 2.5 mm and 1.4 kN at 5.0 mm" →
  California Bearing Ratio (BS 1377-4), inputs extracted correctly,
  solved in-chat: CBR 2.5 mm = 7.58%, 5.0 mm = 7.00%, governing 7.58%,
  Mr = 75.8 MPa, "Fair subgrade".
- Mix design — NOT solved. Right method (ACI 211.1) picked, f'c = 30 MPa
  correct, but the extractor ALSO set standard deviation s = 30 MPa (no
  deviation was stated). Six required fields were empty (w/c, mixing
  water, air, SG fine, SG coarse, fine fraction) — genuinely unstated,
  so Solve correctly stayed disabled. Retried once in a fresh chat,
  identical result.
- Beam deflection — NOT solved. Right method picked after disambiguation
  (Beam deflection, closed form, BS 8110), load w = 10 kN/m correct, but
  the extractor put the 6 m span into Load position a = 6 and left Span L
  empty. E and section were also empty — genuinely unstated, so Solve
  correctly stayed disabled.

BuildId could not be read from the chat UI (it shows no buildId; parent
verified HtMEsbqx72m9tVDE9z-0s separately by curl). Each prompt took
~60 s at "Finding the right calculation…" — slow, noted.

Follow-up (not this batch): the two mis-extractions (s = 30, a = 6) are
extraction-layer defects to diagnose and fix — the chat must never
mis-assign a stated value to the wrong parameter. The empty fields are
NOT defects: the prompts genuinely omit them and the chat correctly
refuses to invent values.

## Diagnosis — both defects are in the web deterministic extractor

Traced end to end (ChatThread applyPick/chooseChoice → /api/method-picker
→ pick.ts → orchestrator /pick-method → classify → supplementKnown /
extractStatedValues in `apps/web/src/lib/orchestrator/extract-text.ts`).
The orchestrator's /extract endpoint is the PHOTO path (vision) — the
chat text path never calls it; it uses /pick-method's `known` plus the
web deterministic extractor. Probed the LIVE orchestrator /pick-method
directly (read-only POSTs, payload built from the repo's own
photoMethodsForPick, code BS8110): the model read all three prompts
CORRECTLY — mix `{fc: 30}`, beam `{span: 6, w: 10}`, CBR
`{load25: 1.0, load50: 1.4}`. The model is exonerated; the web layer
mis-assigned both values. Probe script:
`~/workspace/omniciv-diagnosis/probe-extract-misassign.mts`
(payload dumper: `dump-pick-payload.mts`).

- **Defect 1 (s = 30): rule B re-used a spent number.** The model spent
  "30 MPa" on fc. `extractStatedValues` excluded fc from the candidate
  pool (it was in `known`) but never marked the occurrence as claimed —
  `claimed` only tracked the extractor's own A/A2 matches. With fc
  gone, "30 MPa" became unit-unique to stdDev (the only other MPa
  param), so rule B assigned the same 30 to the deviation. Probe:
  mix known={fc:30} → `{stdDev: 30}`; known={} → `{}`.
- **Defect 2 (a = 6): rule A2 read the article as a parameter.**
  The beam-deflection spec names the load position `a`. Rule A2
  (symbol adjacent, no `=`) matched the English article in "a 6 m
  beam" — `a\s+6 m` — and assigned 6 to the position. On the live
  choice path the model's correct known never arrives (no /pick-method
  call on the low-confidence path), so the extractor ran with
  known={} and produced `{a: 6, w: 10}`; span was never assigned
  because rule D saw two candidates (span via "beam", `a` via "a").
  The direct path was broken too: with known={span:6, w:10}, A2
  still matched "a 6 m" (A2 never consulted `claimed`). Probe:
  beam known={} → `{a: 6, w: 10}`; known={w:10} → `{a: 6}`.
- **CBR was never an extractor success:** the extractor returns {}
  for the CBR prompt (the loads are not unit-unique and the "at"
  numbers are penetrations, not loads) — the live solve came from
  the model's known. Regression pin: the extractor must stay silent
  there.

## Fix — `apps/web/src/lib/orchestrator/extract-text.ts` only

Two general guards, no per-prompt hack, no engine math, no
orchestrator change (so NO Render redeploy is needed — web only):

1. **Spent numbers (fixes defect 1):** before any rule runs, the
   occurrences the caller's `known` already consumed are claimed —
   an occurrence whose value converts to a known value in that
   parameter's unit is spent, so rules B–D never hand one stated
   number to two parameters. Bare numbers (no unit) cannot be
   matched; a known 0 spends nothing. Explicit `=` assignments
   (rule A) are NOT blocked — a deliberate "s = 30 MPa" still counts.
2. **Stopword cues (fixes defect 2):** a symbol or keyword that is an
   ordinary English word never pins a value in the inferential
   rules — rule A2 skips stopword symbols, and rule D drops stopword
   keywords in `workParams`. "a 6 m beam" is the article, not the
   load position. Rule A (`=`) still accepts any symbol, so an
   explicit "a = 4 m" keeps working.

After the fix the probe reads: mix known={fc:30} → {}; beam
known={} → `{w: 10, span: 6}`; beam known={w:10} → `{span: 6}`;
CBR known={} → {} (unchanged).

## Verification

- Smoke: `apps/web/scripts/smoke-chat-prefill.mts` extended with a
  Part 5 (8 new checks, 33 total) pinning both live cases verbatim —
  mix with model fc spent → {}; mix with empty known → {}; beam
  deflection with empty known → {span: 6, w: 10}; with model w spent
  → {span: 6}; with model span + w spent → {}; bare article →
  {span: 6}; explicit "a = 4 m, span = 6 m" → {a: 4, span: 6}; CBR
  extractor stays silent → {}. **33/33 PASS, 0 FAIL.**
  Run from apps/web:
  `npx tsx --tsconfig ./scripts/smoke-tsconfig.json scripts/smoke-chat-prefill.mts`
- Typecheck: `./node_modules/.bin/tsc --noEmit --incremental false`
  from apps/web — 0 errors. Build: `./node_modules/.bin/next build`
  from apps/web with dummy SUPABASE_URL + dummy
  SUPABASE_SERVICE_ROLE_KEY — BUILD_EXIT:0 (typecheck and build
  sequential, never in parallel).

## Push

- Remote HEAD before push: b779ee64.
- Push SHA: NOT PUSHED. Two attempts 2026-12-06 ~20:37–20:40 WAT: the
  first was killed by a runtime restart before it landed (HEAD
  verified still b779ee64 afterwards); the second sat on its GitHub
  approval card until the approval EXPIRED ("approval_expired" —
  egress approval timed out, action not performed; HEAD verified
  still b779ee64). The push must be RE-ATTEMPTED once the approval is
  granted — the three files are ready (manifest
  `~/workspace/omniciv-diagnosis/extract-misassign-manifest.txt`),
  typecheck 0, build BUILD_EXIT:0, smoke 33/33. Do NOT treat the fix
  as live until a re-attempt lands and the buildId flips.
- Message: `[skip ci] [skip render]` — no Learn/methods content
  touched, so no re-publish needed. Web-only fix; no orchestrator
  change, so no owner Render redeploy is owed.
- Files: `apps/web/src/lib/orchestrator/extract-text.ts`,
  `apps/web/scripts/smoke-chat-prefill.mts`,
  `docs/handovers/2026-12-06-chat-20-calculations.md`.

## Live verification — OWED (parent to arrange)

The subagent has no live browser. Parent to arrange a cloud-browser
check as mide (mide85356@gmail.com, saved login) on the new buildId
with the SAME two prompts plus the CBR regression: "design a concrete
mix for 30 MPa" must show f'c = 30 with the standard deviation
EMPTY; "beam deflection for a 6 m simply-supported beam under
10 kN/m" must show Span L = 6 with Load position a EMPTY; "CBR from
1.0 kN at 2.5 mm and 1.4 kN at 5.0 mm" must still solve, governing
7.58%. Wait ~3 min after the buildId flips before verifying
(stale-build lesson).
