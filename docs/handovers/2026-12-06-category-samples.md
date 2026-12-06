# Handover — Fix-list item 6: category-aware sample loading

Date: 2026-12-06. Batch: the owner's 2026-12-06 14:21 phone-session fix
list (item 6 of 9). Built by the parent, verified by the parent.

## The problem (owner's words)

"When creating a project we already have prefilled cards instead of
starting from blank right? Now the sample being loaded should be related
to that card category if those cards have one and if not it should load
from other categories just only two." Water check (template
`water-hydraulics`) was seeded with four GEOTECHNICAL samples — the
wrong department entirely — because the loader always loaded all four.

## Design (from his rule, no asking)

- Every sample now carries the department (`domain`) its lab test
  belongs to — all four current samples are Geotechnical — plus a short
  `label` for the empty-state copy.
- NEW `selectSamplesForTemplate(templateKey, seed)` in
  `lib/data/sample-datasets.ts`: samples matching the project's template
  domain load first (a geotechnical project gets all four); a project
  whose department has no samples yet (Water & Hydraulics, Structural,
  Transportation — and a blank project, which has no department) gets
  TWO RANDOM samples from the bank, picked by a seeded shuffle (FNV-1a
  hash of the project slug → mulberry32). The pick varies from project
  to project but is stable for one project — the empty-state copy and
  the loader both compute the same pair, and deleting + reloading gives
  the same two back. No seed (smoke only) → the bank's first two.
  Smoke-verified: Water check's pair is Particle grading + Triaxial CU;
  another project gets Oedometer + Particle grading.
- No water samples were invented: the water methods (Manning open
  channel, pipe flow, hydraulic jump) take scalar inputs, not trial rows
  — there is no import schema a water dataset could validate against, so
  a water "dataset" would be a fake. Authoring real water samples needs
  a matching import schema + wizard support first (follow-up, not this
  batch). The empty-state copy says plainly that the two are generic.
- The Data page empty-state copy now names what THIS project will
  actually load (count + labels, from the same selector the button uses),
  so the copy and the button can never disagree again. The old copy
  ("load two sample datasets") was wrong for geotech (four load) and is
  now generated per project. The load toast already reported the real
  count (`res.loaded.length`).

## Fix

- `apps/web/src/lib/data/sample-datasets.ts`: `domain` + `label` on all
  four samples; NEW `selectSamplesForTemplate`.
- `apps/web/src/app/(app)/projects/[id]/data/actions.ts`:
  `loadSampleDatasetsAction` resolves the project's `templateKey` via
  `fetchProject` and loads the selected samples (idempotency by name
  unchanged).
- `apps/web/src/app/(app)/projects/[id]/data/page.tsx`: empty-state copy
  generated from the same selector.
- `apps/web/src/components/projects/LoadSampleDatasetsButton.tsx`: stale
  "Loads two…" doc comment corrected.

## Verification

- Smoke `~/workspace/omniciv-diagnosis/smoke-sample-selection.mts`: 17/17
  (geotech 4 matched; water/blank/structural/road/unknown 2 unmatched
  fallback; seeded pick stable per project, varies across projects;
  all samples tagged).
- Typecheck: (pending — re-run after the seeded-random change).
- Build: (pending).
- Push: (pending).
- Deploy: (pending).
- Live: (pending — the user's authorized test, device browser as the
  owner on WATER CHECK: delete the 4 present geotech samples, tap "Load
  sample datasets", confirm exactly 2 random samples load (expected:
  Particle grading + Triaxial CU) and the copy says they are random
  samples for this kind of project.)
