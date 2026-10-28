# Next task: traverse field examples and closure acceptance

Identified **2026-10-28** after the levelling expansion. This task is queued;
no traverse implementation or database changes have been made.

## Why this is next

The current `svy.traverse_bowditch` v0.1.0 example is a four-leg loop on cardinal
bearings. The six tests in `services/compute/tests/test_traverse_bowditch.py`
cover that geometry, closure, trace presence, repeatability and minimum inputs.

The engine reports relative precision, but its input schema has no acceptance
limit and it always distributes the closing error. Its checks establish a
positive perimeter and closure after adjustment; they do not establish that
the measured traverse meets a project's accuracy requirement.

The `traverse-surveying` course currently claims the worked result evaluates
specified limits and measured angles. The implemented inputs are whole-circle
bearings and lengths, with no angular-observation closure check. Some transit-
rule explanations also need source review. Align these claims with what the
calculator actually does.

## Proposed scope

1. Add editable, explicitly illustrative closed-loop site-control examples with
   unequal lengths, non-cardinal bearings and realistic starting coordinates:
   an acceptable control loop, a case on a different orientation/coordinate
   origin, and a deliberately poor closure requiring investigation.
2. Add an optional project-specified minimum relative precision. Evaluate the
   raw closure before adjustment; expose a failed acceptance check and avoid
   presenting adjusted coordinates/area as accepted survey output when it fails.
   Do not invent a universal tolerance or source clause.
3. Show per-leg raw latitude/departure, corrections, adjusted components and
   station coordinates in the deterministic trace and a usable table. Preserve
   the raw traverse and explicit units; validate finite inputs and length units.
4. Review numerical behaviour for large coordinate origins and exact/near-exact
   closure. Flag unsuitable or degenerate polygon geometry rather than claiming
   that a mathematically closed loop establishes a valid boundary survey.
5. Update the existing lessons and quiz to match supported capabilities. Keep
   angular-observation adjustment, transit-rule computation, open/link traverses
   and least-squares networks outside this first expansion unless separately
   scoped. Distinguish instructional theory from implemented checks.
6. Save every case in the testing account, generate matching fallbacks, wire the
   field-example selector and lesson references, and publish only the affected
   traverse method/course after confirming the Supabase project.

## Acceptance and verification

- Independent golden values for a non-cardinal loop; tests for tolerance
  boundaries, intentional failure, exact closure and coordinate translation.
- Confirm changing an input changes the engine result and every worked step
  retains its source, units and provenance.
- Reproducible example generation, unchanged IDs on identical account refresh,
  and no unrelated catalog/workspace changes.
- Browser checks must assert actual result panels and stored lesson references,
  not just scenario headings; check mobile layout, failure presentation and
  selection of the appropriate fallback.
- Version the module, apply only its required migration, and record the deployed
  state in `docs/HANDOVER.md`. Follow `docs/TESTING_WORKFLOW.md`.

Suggested branch: `feat/traverse-field-examples`.
