# 2026-12-06 — Compile report modal off-screen fix (fix-list item 2)

Owner report (phone session, 14:21 WAT): "Under report the compile report
button opens a modal that is off the screen" (screenshot 3: the popover cut
off on the right).

## Diagnosis

`apps/web/src/components/reports/CompileReportButton.tsx`: the popover was
`absolute left-0 … sm:left-auto sm:right-0` inside a `relative shrink-0`
wrapper. The button sits at the RIGHT edge of the Reports header flex row,
so on phones (<640px) `left-0` anchored the 320px panel at the button's left
edge and it extended 320px to the right — past the viewport. The `sm:`
right-anchor only applied at ≥640px, exactly where it was least needed.

## Change (web only, 1 file)

`apps/web/src/components/reports/CompileReportButton.tsx` — the popover is
now `absolute right-0` on every width (the `left-0` / `sm:left-auto
sm:right-0` split is gone). The panel's right edge aligns with the button's
right edge and it extends leftward; `max-w-[calc(100vw-2rem)]` keeps it
inside the viewport on narrow phones. The button is used in exactly one
place (the Reports page header, right edge), so right-anchoring is correct
wherever the component renders. No copy, no behaviour, no compile logic
changed — the picker, the default name, the section counts are untouched.

## Checks run

- Typecheck: `./node_modules/.bin/tsc --noEmit --incremental false` — 0 errors.
- Build: `./node_modules/.bin/next build` (dummy SUPABASE env) — BUILD_EXIT:0.
- No Learn/methods content touched — no catalog re-publish needed. No
  compute touched — no fallback regen. No DB changes.

## Remaining for this item

- Push + deploy watch (buildId flip) + live verification: open a project
  Reports tab at phone width, tap Compile report, confirm the whole modal
  (name field, include-all checkbox, analysis list, Compile button) is
  inside the viewport. Do NOT compile — close it without submitting.
