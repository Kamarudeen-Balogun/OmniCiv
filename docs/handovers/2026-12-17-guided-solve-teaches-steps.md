# Handover — Guided solve teaches each step before asking

Date: 2026-12-17. Owner's phone report (screenshot, `/analyses/new`, pad/strip
footing BS 8110 "check a given footing"): the step-by-step calculation never
tells the user what the step is about — it just expects them to know the
formulas from start to finish. And the step only shows after the user picks
the right formula, which automatically solves that step. It needs to be more
practical and understanding.

## What was wrong

`GuidedSolvePanel` (the wizard's "solve it yourself" mode) asked
"Which formula computes this step?" with four bare formulas and only the
step's label in small faint text ("Your turn — Design yield strength of
reinforcement (BS 8110-1 Table 2.2)"). No clause, no quantity named, no
note. A wrong pick answered only "Not that one — try another." And once a
step was solved, the solved list showed just the label + the picked formula
— the student never saw the worked arithmetic, even though the engine's
substituted line exists for every step. The panel was testing formula
recall instead of teaching.

## Fix (3 files)

- `apps/web/src/components/compute/GuidedSolvePanel.tsx`
  - **Teach before asking:** every question card now opens with the step's
    purpose — "Step N of M — {step.label}" as a heading, "From {citation}"
    when the step carries one, "This step finds {symbol} ({unit})" from the
    first equation's left-hand side, and the step's note when present. The
    pick-formula prompt names the quantity: "Which formula works out f_yd?"
    instead of "Which formula computes this step?" (falls back to "this
    step?" when a step's expression has no `=`). The current step's
    substituted line is still withheld while unanswered — it carries the
    result.
  - **Show the full worked step once solved:** the solved list now renders
    the substituted line with the real numbers (mono, wrapping, via
    `MonoTableLinks`, same as `WorkedCalculation`) plus the step's note
    (amber, or the blue "Design advice" callout for advisory steps).
  - **Wrong pick teaches:** "Not that one — that formula finds {other
    step's label}. This step finds {this step's label} — try another."
    Falls back to the old generic message when labels are unavailable.
- `apps/web/src/lib/learn/checkpoints.ts`
  - `buildChoices` now returns `choiceLabels` alongside `choices` — the
    step label each choice's formula comes from, in the same order (the
    correct choice's label is the target step's label). `CheckpointData`
    pick-formula gains required `choiceLabels: string[]`.
  - Choice ORDER IS UNCHANGED: pairs are sorted by the same
    `hashString(key|latex)` as before, and `answerIndex` is the same
    position. `resolveTraceCheckpoint` is the only constructor, so the
    required field is safe; `CheckpointBlock` (lessons) ignores it.
- `apps/web/scripts/smoke-guided-solve-labels.mts` (new)
  - Guards the alignment the UI depends on: for every pick-formula
    question in the pad-footing (BS 8110) and RC-beam-flexure (EC2)
    examples, labels align with choices, the answer label is the step's
    own label, and the three distractor labels are distinct labels of
    other steps. Run from `apps/web`:
    `npx tsx --tsconfig ./scripts/smoke-tsconfig.json scripts/smoke-guided-solve-labels.mts`

## Checks run

- Typecheck clean (`./node_modules/.bin/tsc --noEmit --incremental false`,
  exit 0).
- Full web build clean (route table printed, exit 0).
- New smoke passes for both examples (all pick-formula questions).
- Pre-push: remote HEAD read as `ed5894ea`; local copies of both changed
  files diffed against remote HEAD — the ONLY differences are this batch's
  edits, so the push cannot clobber anything.

## Push

Commit message: "Guided solve teaches each step before asking [skip ci]
[skip render]". No `lib/data/**` change, so no catalog publish is needed.

## Verification still owed

- Live: run a guided solve on omni-civ (a footing or flexure case), confirm
  the teaching block shows on each step, pick a wrong formula and confirm
  the feedback names what it is for, and confirm the solved list shows the
  substituted line. Owner's phone is the real check.
- No engine change, no DB change, no fallback regeneration (no `run.ts`
  label touched).
