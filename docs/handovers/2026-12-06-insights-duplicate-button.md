# Handover — Insights duplicate button + explainer callout (fix-list item 5)

Date: 2026-12-06. Owner's ask (14:21): "the cards need a better display where it tells us what it does; remove the New analysis button there" — one already at the top (project layout header) + the mobile + button at the bottom.

## What was wrong

`apps/web/src/app/(app)/projects/[id]/insights/page.tsx` had a third "New
analysis" button in the Insights header: a ghost `btn-ghost` link next to
the title, inside the header flex. The explainer next to it was a plain
`text-sm text-muted` paragraph — it read as body copy, not as the page
telling you what it does.

## Fix (1 file)

- Removed the header ghost "New analysis" link. The button still exists
  where it belongs: the project layout header, the mobile tab bar, and —
  kept deliberately — the empty-state primary button, which renders only
  when the project has zero analyses and zero bundled examples
  (`total === 0 && fallbackTotal === 0`).
- The explainer paragraph is now a distinct info callout, matching the
  "No verified analyses yet" notice lower on the same page:
  `card border border-info bg-info-soft/60 px-4 py-3`.
- The header flex (`flex items-center justify-between`) is now a simple
  stacked block (`mb-4 space-y-3`): title, then callout.

`Link` and `Icon` imports stay — both are still used elsewhere in the
file (empty-state button, per-analysis links, summary icons).

## Verification

- Typecheck: 0 errors (TSC_EXIT:0).
- Build: (pending).
- Push: (pending).
- Deploy: (pending).
- Live: (pending — device browser as the owner, Water check Insights
  (0 analyses): header shows NO "New analysis" button; the explainer
  reads as a blue info callout; the empty-state primary "New analysis"
  button is still there.)
