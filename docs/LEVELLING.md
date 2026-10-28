# Levelling field examples

`svy.levelling` v0.2.0 adds three illustrative site books alongside the original
introductory example. Observations are authored teaching inputs, not records
from an actual project. Reductions, profiles, closure decisions and correction
steps all come from deterministic Python.

## Try the examples

Open **Methods → Levelling reduction**, continue to **Inputs**, and expand
**Load a field example**. Loading replaces the level book and closure settings;
every observation remains editable. Run the calculation to see the live result.
If the engine is unavailable, the opt-in fallback uses the selected example's
own saved inputs, results and provenance.

The same cases appear in the levelling guide and in Learn → Levelling →
**Site surveys: transfer, close and review**. The course keeps its original three
lesson IDs and adds this fourth lesson plus three practical decision questions.

| Example | Python-verified outcome | Practical lesson |
| --- | --- | --- |
| Road drainage control | Closing RL 52.080 m; misclosure +6 mm; adjusted close 52.074 m | Check the assumed 12 mm project limit before adjustment; chainages start at 1000 m |
| Building-site benchmark transfer | Temporary benchmark RL 17.430 m; no closure result | An open run's arithmetic checks cannot establish field accuracy |
| Road control — closure failure | Closing RL 52.120 m; misclosure +46 mm; anomaly; no adjusted profile | Investigate and re-level when the same assumed 12 mm limit is exceeded |

The 12 mm allowance is an explicit assumption for these examples. It is not
presented as a universal standard or an invented clause requirement.

## Calculation changes

- A failed permissible-misclosure check now sets `status=anomaly` and withholds
  adjustment, preserving the raw reduced levels and failed-check explanation.
- Distance weights use `(chainage_i - chainage_0) / (chainage_n - chainage_0)`.
  Moving the road chainage origin cannot move the starting benchmark.
- Each adjusted station has a worked step showing its weight, correction and
  adjusted reduced level. Cumulative weights start at zero and end at one;
  cumulative corrections are not summed across stations.
- Closure is converted from the specified length unit to millimetres with Pint.
  Invalid length units, zero-length distance adjustments and tolerances without
  a known closing benchmark are rejected.
- Open runs and runs without a supplied tolerance explicitly state what has
  not been checked. Adjustment without a supplied tolerance remains a numerical
  operation; it does not establish compliance with a project limit.

The existing source remains **Schofield & Breach — Engineering Surveying**.
No edition, clause or page was added. Instrument calibration, staff corrections,
curvature/refraction and least-squares network adjustment remain outside scope.

## Maintenance

Authored observations:
`apps/web/src/lib/compute/levelling-case-inputs.json`.
Do not hand-edit generated results.

```powershell
$env:COMPUTE_URL = 'http://127.0.0.1:8000'
python -m pytest services/compute/tests/test_levelling.py services/compute/tests/test_levelling_field.py -q
node infra/scripts/generate-testing-fallbacks.cjs
node infra/scripts/generate-levelling-example.cjs
node infra/scripts/generate-testing-fallbacks.cjs --check
node infra/scripts/generate-levelling-example.cjs --check
node --test infra/tests/levelling-examples.test.cjs infra/tests/testing-sync.test.cjs infra/tests/citations.test.cjs
```

The testing registry includes 27 baseline cases plus these three field cases.
An intentionally rejected case must fail exactly its declared closure check;
unrelated failures cannot be saved as a successful refresh. Saved database
status for that case is `failed`, and its result panel displays **Anomaly**.

Database migration `20261028063720_levelling_field_examples.sql` updates only
the levelling module version and adjustment formula definition. Publish reference
content with method `level-reduction` and course `levelling-reduction` only.
The account refresh's `--module svy.levelling` now includes the baseline and all
three cases. Existing snapshots and unrelated content are preserved. See
[testing workflow](TESTING_WORKFLOW.md) for project/account verification.
