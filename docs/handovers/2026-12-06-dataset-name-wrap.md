# Handover — Fix-list item 3: dataset names split mid-word

Date: 2026-12-06. Batch: the owner's 2026-12-06 14:21 phone-session fix list
(item 3 of 9). Built by a coordinator, verified by the parent.

## The problem (owner's words)

"The dataset display is not good enough because the name is not showing
properly." His screenshot of the Data tab showed titles wrapping mid-word:
"Sample — BH-05: …", "Sampl e — …", "consolidati on · 16…".

## Cause

`Row` in `apps/web/src/components/projects/ResourceExplorers.tsx` (shared by
the Datasets, Analyses and Reports explorers) put `break-words` on both the
title and the sub line. Tailwind's `break-words` is `overflow-wrap:
break-word`, which breaks a long token at an arbitrary point to fill the
line — so a long dataset name splits in the middle of a word.

## Fix

Dropped `break-words` from both lines (title + sub). `line-clamp-2` stays,
so a long name still wraps to two lines and then clips with an ellipsis;
the full name is on the `title` attribute. A long token now clips instead
of splitting mid-word. Comment above the block rewritten to say why.

No other behaviour changed: same two-line wrap, same chips, same actions
(Validate, Load into wizard). The fix applies to all three explorers
because they share `Row` — Analyses and Reports rows get the same
improvement for free.

## Verification

- Typecheck: 0 errors (TSC_EXIT:0).
- Build: (pending — recorded when the build handoff lands).
- Push: (pending).
- Live: (pending — open the Water check Data tab at phone width as mide,
  confirm every dataset name reads whole; the four samples are the
  BH-05 consolidation, particle-size and triaxial rows from the owner's
  screenshot).
