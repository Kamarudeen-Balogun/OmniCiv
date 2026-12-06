# Handover — Fix-list item 4: dataset delete button

Date: 2026-12-06. Batch: the owner's 2026-12-06 14:21 phone-session fix list
(item 4 of 9). Built by a coordinator, verified by the parent.

## The problem (owner's words)

"Datasets need an upgrade + a delete button." There was no delete control
for a dataset anywhere, so a wrong or stale upload could not be removed.

## Fix

- NEW `apps/web/src/components/projects/DeleteDatasetButton.tsx` — ghost
  danger "Delete" button on each dataset row, modelled on
  DeleteAnalysisButton: opens the shared in-app ConfirmDialog (never a
  native confirm), surfaces a real failure inside the dialog, toasts on
  success and refreshes the Data tab list in place.
- NEW `deleteDataset` in `apps/web/src/lib/db/projects.ts` + NEW
  `deleteDatasetAction` in `apps/web/src/app/(app)/projects/[id]/data/actions.ts`
  (revalidates the Data tab, project page and dashboard).
- Wired into `DatasetsExplorer` in `ResourceExplorers.tsx` (after Validate
  and Load into wizard). Button sized h-8 / text-xs to match the row.

Behaviour, decided from platform direction: editor-only (same gate as
create/validate). Deleting a dataset permanently removes its stored rows.
Analyses made from it are NOT deleted: their `dataset_id` is cleared
first (the dataset link is display provenance only — see
fetchAnalysisSource in lib/db/analyses.ts), so the foreign key never
blocks the delete and no analysis is lost with it. The dialog says so,
and the toast reports how many analyses were unlinked when that number
is above zero.

## Verification

- Typecheck: 0 errors (TSC_EXIT:0).
- Build: BUILD_EXIT:0 (~183 s).
- Push: (pending — recorded when the push lands).
- Deploy: (pending).
- Live: (pending — cloud browser as mide on the Calcs project: load the
  sample datasets, delete one through the new button + confirm dialog,
  confirm the row disappears and the others stay; nothing of the owner's
  touched — Calcs is the owner's project but the samples are deletable
  throwaways, and the Water check data is never touched).
