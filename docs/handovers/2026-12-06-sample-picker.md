# Handover — Sample picker: choose any sample or load all (fix-list follow-up to item 6)

Date: 2026-12-06. User asked 17:27 WAT: the structural-card test should
have loaded samples related to that card, and "there should be optional
loading as well from each category — they should be able to pick any
specific one or all."

## What changed

**Picker UI** — NEW `apps/web/src/components/projects/SamplePicker.tsx`
(client). A "Choose samples" button (icon "list") opens a dialog listing
the whole bank grouped by department, the project's own department first
with a "For this project" chip. Each row shows the label, kind · rows ·
standard, and a per-row "Load" button (or a green check "Loaded" when
the sample is already in the project); a "Load all" button loads every
not-yet-loaded sample. Loading never closes the dialog, so several
samples can be picked one after another. Dialog follows the ConfirmDialog
pattern (portal, Escape/backdrop close, scroll lock, bottom-sheet on
phones). The trigger lives in TWO places on the Data tab: the page header
(beside Upload — always visible) and the empty state (beside the one-tap
button) — because once one sample is loaded the empty state is gone and
the user still needs a way back in to pick another.

**Explicit ids** — `loadSampleDatasetsAction` takes optional
`sampleIds?: string[]`; when given, exactly those bank samples load
(any one, or all), regardless of the template. Idempotency by name
unchanged; unknown ids ignored. NEW pure `selectSamplesByIds(ids)` in
`sample-datasets.ts` (bank order, unknown ids dropped) + `sampleRowCount`.

**Beam sample** — NEW bank entry, the first genuine structural sample:
"Sample — Simply-supported beam · Point loads" (kind `beam`, domain
Structural, label "Point loads", standard "Static equilibrium"). Its two
rows are the beam import schema's own sample values (40 kN at 4 m,
25 kN at 6 m) on the flagship 8 m simply-supported span. The solve is
the engine's own output (run 2026-12-06, struct.beam_simply_supported):
R_A = 26.25 kN, R_B = 38.75 kN, M_max = 105.0 kN·m at x = 4 m,
V_max = 38.75 kN — hand-checkable (ΣM_A = 0 → R_B = (40·4 + 25·2)/8).
It is not a borehole, so it carries no BH- number; the "Sample — "
prefix is what marks it as a sample. The dataset holds only the loads;
the span is a wizard scalar — enter L = 8 m to reproduce the solve.
It validates under its kind and is wizard-loadable (beam is in
WIZARD_IMPORT_METHODS).

**One-tap button unchanged** — still the primary: matched domain samples
(geotech → all 4; structural → the beam sample, 1) or 2 seeded random
ones otherwise. Empty-state copy now ends "…or pick individual samples."

## Seeded-pair shift (expected)

Adding the 5th sample reshuffles the seeded fallback. The copy and the
loader both read the same selector, so they stay in agreement — the new
pairs (from the smoke run): water-check → Particle grading + Oedometer
(was Particle grading + Triaxial CU); another-project → Particle grading
+ Atterberg limits (was Oedometer + Particle grading). Water check
currently holds Particle grading + Triaxial CU from the 16:00 item-6
test — untouched by this change.

## Verification

- Beam engine solve: R_A 26.25 / R_B 38.75 / M_max 105.0 kN·m (local
  engine run, status ok).
- Smoke smoke-sample-selection.mts: all pass (extended: structural now
  matched with the beam sample; explicit-id picks exactly those; load-all
  returns the full bank of 5; unknown ids ignored; empty ask loads
  nothing; beam rows exact).
- Smoke smoke-dataset-screen.mts: all pass (the beam sample resolves
  under its kind — validatable + wizard-loadable).
- Typecheck: 0 errors (TSC_EXIT:0).
- Build: BUILD_EXIT:0 (~182 s).
- Push: a06a56a58a100e32e33d2955a695c1747add5ad1 (5 files).
- Deploy: buildId WO6KUmPmrjZeWjxLbcA9h (flipped ~18:00, from
  XyXS8nui52Ux5t0MF4UcA).
- Live: VERIFIED AND CLOSED 2026-12-06 18:00–18:05 (cloud browser as
  mide, buildId WO6KUmPmrjZeWjxLbcA9h). "Structural check" from the
  Structural-frame card: empty state reads "load 1 sample dataset
  (Point loads…)" — the structural card now has a real matched sample.
  "Choose samples" dialog: STRUCTURAL group (1 sample) marked "For
  this project", GEOTECHNICAL group (4); loading ONLY Point loads put
  exactly that row on the Data tab and the dialog showed "✓ Loaded".
  "Blank check" from the blank card: "Load all" loaded all 5 with the
  toast "Sample datasets loaded — 5 samples…"; dialog showed all
  "✓ Loaded" and its button became "All loaded". Both test projects
  deleted afterwards (list back to 6). One reporting gap, not a
  functional failure: no toast text was captured for the single load
  (the 15 s wait timed out) — the load itself is confirmed by the
  Data-tab row and the dialog state. PICKER CLOSED. Phone-width layout
  of the dialog still owed for an owner phone session.

## Files

- apps/web/src/lib/data/sample-datasets.ts (ids, beam sample, selectSamplesByIds, sampleRowCount)
- apps/web/src/app/(app)/projects/[id]/data/actions.ts (sampleIds)
- apps/web/src/components/projects/SamplePicker.tsx (new)
- apps/web/src/app/(app)/projects/[id]/data/page.tsx (picker in header + empty state, copy)
- docs/handovers/2026-12-06-sample-picker.md (this file)
