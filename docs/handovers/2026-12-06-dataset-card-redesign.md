# Handover — Fix-list item 3 (rework): dataset cards unreadable on mobile

Date: 2026-12-06. Batch: the owner's 2026-12-06 14:21 phone-session fix list
(item 3 of 9, second attempt). Built by a coordinator, verified by the parent.

## The problem (owner's words + phone check 15:04–15:16, device browser)

"The names of the sample doesn't show, the buttons just take the whole
space." His screenshot + the live phone check agree: at phone width the
name column is squeezed to ~70px and renders blank or split mid-word
("Samp", "consc", "1..."), while Validate / Load into wizard / Delete sit
in a full-text column on the right with whole labels. The first
break-words fix (7bc39dfa) did NOT fix this — it only changed how long
tokens clip. The real cause is the layout: three text buttons in a column
plus two chips beside a title that has nowhere to go. The Delete button
added in item 4 made it worse (a third stacked button).

## Fix

- Row actions are now ICON-ONLY (owner's direction: "an icon that shows
  what it means is enough"): Validate = green checkmark
  (`ValidateDatasetButton`, check icon `text-success`, pending = spinning
  activity icon), Load into wizard = upload icon, Delete = x icon. All
  `h-8 w-8`, with `title` tooltips and `aria-label`s; no words.
- `Row` in `ResourceExplorers.tsx` now wraps on mobile: the title owns
  the first line (icon + name + detail) and the chips + actions wrap to a
  second line under it (`basis-full`, `pl-12` to line up with the title).
  On `sm+` the row is one line exactly as before. The change is in the
  shared `Row`, so Analyses and Reports rows get the same treatment (their
  single status chip drops under the title on mobile; desktop unchanged).

## Verification

- Typecheck: 0 errors (TSC_EXIT:0).
- Build: (pending — recorded when the build handoff lands).
- Push: (pending).
- Deploy: (pending).
- Live: (pending — device browser as the owner on the Water check Data
  tab: all four sample names read whole, icons only on the second line,
  no sideways scroll. This is the acceptance check for items 1–3 together
  with the Compile panel already passed.)

## Found during the phone check (queued next, not this batch)

- The sticky search/filter bar overlaps the first card when scrolled
  (half-covers card 1's Validate button) and its search field reads
  "Search datase…" (truncated).
- Loading sample datasets into a second project (Calcs) fails with
  `duplicate key value violates unique constraint "datasets_slug_uniq"`:
  `createDataset` checks slug collisions per-project but the DB slug
  unique index is global. This blocked the delete-button live check.
