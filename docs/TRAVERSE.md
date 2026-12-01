# Traverse field examples

`svy.traverse_bowditch` v0.2.0 adds three illustrative closed-loop site-control
examples alongside the original cardinal introductory example. Observations are
authored teaching inputs, not records from an actual project. Reductions,
closure decisions, corrections and coordinates all come from deterministic
Python.

## Try the examples

Open **Methods → Traverse (Bowditch)**, continue to **Inputs**, and expand
**Load a field example**. Loading replaces the legs, start coordinates and
closure settings; every bearing, length and the project limit remain editable.
Run the calculation to see the live result. If the engine is unavailable, the
opt-in fallback uses the selected example's own saved inputs, results and
provenance.

The same cases appear in Learn → Traverse surveying and adjustment →
**Site control: judge the closure before you adjust**. The course keeps its
original three lesson IDs and adds this fourth lesson plus three practical
decision questions.

| Example | Python-verified outcome | Practical lesson |
| --- | --- | --- |
| Site control loop — acceptable closure | P 575.814 m; e 0.048 m; 1:11993; area 21 076.07 m²; passes the 1:5000 project limit | Judge the raw closure before adjustment; a passing loop distributes corrections and reports the area |
| Control loop — rotated orientation, large origin | P 422.030 m; e 0.060 m; 1:7034; area 10 801.64 m²; passes the 1:5000 project limit | The same legs from a UTM-style origin change only the station coordinates, never the closure or area |
| Site control — poor closure, investigate | P 573.304 m; e 2.500 m; 1:229; fails the 1:5000 project limit; anomaly; adjustment withheld, no area | A failed acceptance check means investigate the booking and re-observe — never distribute the error and present it as accepted |

The 1:5000 limit is an explicit assumption for these examples. It is not
presented as a universal standard or an invented clause requirement.

## Calculation changes

- An optional project-specified minimum relative precision (1:X) is judged
  against the RAW closure before any adjustment. A failed check sets
  `status=anomaly` and withholds the adjustment: no adjusted coordinates, no
  area, and the plan figure draws the raw ring only. The raw traverse is
  preserved with a "what to do next" step.
- Exact closure (e ≤ 1e-9) always passes any finite limit and reports no
  precision ratio — 1:(P/e) is undefined at zero misclosure.
- A missing limit means no acceptance assessment: the precision is reported
  and the adjustment proceeds as a numerical closure, with the limitation
  stated on the result.
- Per-leg worked steps carry raw latitude/departure, Bowditch correction,
  adjusted components and the station reached; an adjusted-coordinates summary
  step follows. Withheld runs show raw-only leg steps instead.
- Geometry checks flag degenerate (zero-area) and self-intersecting polygons;
  either sets `status=anomaly` and omits the area, while the adjustment still
  proceeds. A mathematically closed loop is not claimed to establish a valid
  boundary survey.
- Area uses origin-relative shoelace (coordinates translated to the start
  station), so large coordinate origins do not distort it; translation of the
  whole traverse leaves misclosure, precision and area unchanged.
- Finite inputs and length units are validated (Pint, mirroring levelling);
  non-finite bearings/lengths, non-positive limits and unknown units are
  rejected. The boundary comparison tolerates float64 noise (relative 1e-9).

The existing source remains **Ghilani — Elementary Surveying**.
No edition, clause or page was added. Angular-observation adjustment,
transit-rule computation, open/link traverses and least-squares networks
remain outside scope.

## Maintenance

Authored observations:
`apps/web/src/lib/compute/traverse-case-inputs.json`.
Do not hand-edit generated results.

```powershell
$env:COMPUTE_URL = 'http://127.0.0.1:8000'
python -m pytest services/compute/tests/test_traverse_bowditch.py services/compute/tests/test_traverse_field.py -q
node infra/scripts/generate-testing-fallbacks.cjs
node infra/scripts/generate-traverse-example.cjs
node infra/scripts/generate-testing-fallbacks.cjs --check
node infra/scripts/generate-traverse-example.cjs --check
node --test infra/tests/traverse-examples.test.cjs infra/tests/testing-sync.test.cjs infra/tests/citations.test.cjs
```

The testing registry includes 31 baseline cases plus these three field cases.
An intentionally rejected case must fail exactly its declared closure check;
unrelated failures cannot be saved as a successful refresh. Saved database
status for that case is `failed`, and its result panel displays **Anomaly**.

Database migration `20261201163000_traverse_field_examples.sql` updates only
the traverse module version and the Bowditch-correction and shoelace-area
formula notes. Publish reference content with method `traverse-bowditch` and
course `traverse-surveying` only. The account refresh's
`--module svy.traverse_bowditch` now includes the baseline and all three
cases. Existing snapshots and unrelated content are preserved. See
[testing workflow](TESTING_WORKFLOW.md) for project/account verification.
