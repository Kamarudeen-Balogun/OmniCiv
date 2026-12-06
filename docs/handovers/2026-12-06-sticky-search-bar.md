# Handover — Fix-list: sticky search bar + truncated search + icon row

Date: 2026-12-06. Batch: the owner's 2026-12-06 14:21 phone-session fix
list (sticky-bar defect found in the 15:04 phone check + two follow-ups
from the card-redesign verification). Built by the parent, verified by
the parent.

## The problems

1. **Sticky search bar overlaps the first card.** Two independent phone
   checks (15:04 and 15:21) saw the same thing: once scrolled, the
   sticky search / "Most recent" / filter bar sits on top of the first
   visible card, hiding the top of its name and half-covering its action
   button. The bar is `sticky top-14` under a 56px header, so header +
   bar eat ~120px of a small phone screen.
2. **Search field truncates.** Its placeholder reads "Search datase…"
   on the phone: at ~360px CSS width the input shares its row with the
   sort select (~150px) and the filter chevron (44px) and is left with
   ~90px — the icon inset alone is 36px.
3. **Icon row stacks vertically.** The card-redesign verification
   (15:24) passed, but the three icon-only actions sit in a vertical
   column on the second line: the action container was still `flex-col`
   below sm, and the phone's CSS width is below the 640px sm breakpoint
   (the 641px figure is the screenshot width, not the CSS width), so
   `sm:flex-row` never applied there.

## Fix

- `apps/web/src/components/ui/Explorer.tsx` (shared — every list that
  uses Explorer gets this): the toolbar is now static on phones and
  sticky only from sm up (`sm:sticky sm:top-14`); on mobile it scrolls
  away with the page and can never cover a card. The search input takes
  the full first row on phones (`basis-full sm:basis-0`) and the sort /
  filter controls wrap to the second row, so the placeholder reads whole.
- `apps/web/src/components/projects/ResourceExplorers.tsx`: the dataset
  action container is `flex-row` at all widths (was `flex-col` below
  sm), so the three icons sit in one horizontal row under the name.

## Verification

- Typecheck: 0 errors (TSC_EXIT:0).
- Build: (pending).
- Push: (pending).
- Deploy: (pending).
- Live: (pending — device browser as the owner on the Water check Data
  tab: scroll the list and confirm no card is ever covered by the bar;
  the search placeholder reads "Search datasets…" whole; the three
  icons sit in one row under each name.)
