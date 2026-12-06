# Handover — Fix-list: sample-load slug collision (global unique index)

Date: 2026-12-06. Batch: the owner's 2026-12-06 14:21 phone-session fix
list (defect found in the 15:04 phone check, blocking the delete-button
verification and the item-6 reload test). Built by the parent, verified
by the parent.

## The bug

Loading sample datasets into a second project (Calcs) failed twice with
toast "Could not load the samples — Could not create dataset: duplicate
key value violates unique constraint "datasets_slug_uniq"". The 4 sample
slugs already exist in Water check, so the same names could never load
anywhere else — and two projects creating a same-named dataset would hit
the same wall.

Root cause: `createDataset` checked slug collisions PER-PROJECT
(`.eq("project_id", projectId).like("slug", …)`), but the DB index
`datasets_slug_uniq` is UNIQUE on `datasets.slug` alone — global, not
per-project (verified by a live pg_indexes read: `CREATE UNIQUE INDEX
datasets_slug_uniq ON public.datasets USING btree (slug)`).

## Fix

- `apps/web/src/lib/db/projects.ts` — `createDataset`: the slug-collision
  query no longer filters by project, so the second project gets `-2`
  suffixed slugs; the name shown stays the same. `loadSampleDatasetsAction`
  idempotency is by NAME within a project, so it still works unchanged.
- Same file — `createProject`: the same latent bug (its collision check
  filtered by workspace, but `projects_slug_uniq` is likewise global on
  slug — verified in the same pg_indexes read). Fixed in the same batch;
  sort_order stays per-workspace, which is correct.

## Verification

- Typecheck: 0 errors (TSC_EXIT:0).
- Build: (pending).
- Push: (pending).
- Deploy: (pending).
- Live: (pending — device browser as the owner: on Calcs Data tab, tap
  "Load sample datasets" — all 4 load with no error; then the item-4
  delete verification runs there: delete one sample via the red-x icon +
  dialog, the row disappears, the other three stay.)
