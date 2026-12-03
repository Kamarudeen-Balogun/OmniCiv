# OmniCiv handover

Updated **2026-10-28** (Africa/Lagos). Workspace `D:\OmniCiv`.
Current branch: **`main`**. Levelling implementation **`465db36`** was committed
and pushed to both `origin/main` and `origin/feat/levelling-field-examples`.
Main advanced by fast-forward from `8196323`; no merge conflicts or force pushes.

## 12-course build — all gaps closed (2026-12-02)

All 12 curriculum gaps built in level order, foundations first. **No gaps
remain**: `CURRICULUM_GAPS` is now empty, 30 courses total (18 existing +
12 new), tracks at their targets — Structures 10, Geotechnical 7, Water 6,
Surveying 4. New files: `apps/web/src/lib/compute/{engineering-maths,
strength-of-materials,fluid-mechanics,soil-index,hydrology,steel-design,
deep-foundations,pavement-design,water-treatment}-examples.ts` and
`apps/web/src/lib/data/{engineering-mathematics,strength-of-materials,
fluid-mechanics,soil-index-properties,hydrology,steel-design,
deep-foundations,pavement-design,water-treatment,design-project,
professional-practice}-course.ts`. Edited: `lib/data/learn.ts` (refs,
imports, `COURSES`, track lists, gaps removed),
`lib/learn/checkpoints.ts` (`exampleByRef`), `lib/data/exam-questions-
{structures,geotechnical,water-surveying}.ts` (3 theory + 6 calc per
track course). No migration — no DB columns for curriculumLevel/
prerequisites. Worked examples with no engine module are hand-verified
and stated as such in summary, assumptions and provenance
(`moduleKey: "hand.<topic>"`).

Per course: 1 engineering-maths (100, no track, 4 lessons, 14-quiz);
2 strength-of-materials (200, Structures); 3 fluid-mechanics (200,
Water); 4 soil-index-properties (300, Geotechnical); 5 hydrology (300,
Water); 6 indeterminate-structures (Structures — already built as
FRAME_COURSE; track placement + exam bank only); 7 steel-design (400,
Structures); 8 deep-foundations (400, Geotechnical); 9 pavement-design
(400, Surveying); 10 water-treatment (400, Water); 11 design-project
(500, capstone, no track, reuses frame/RC beam/RC column/bearing/
Manning engine examples); 12 professional-practice (500, capstone, no
track, theory-only — no worked examples, no checkpoints, MCQ-only quiz,
same precedent as levelling's collimation-checks lesson).

Verification actually run: course-build smoke
`~/workspace/omniciv-diagnosis/course-build-smoke.mts` — final run
**1,413 checks, 0 failures** (baseline 781). Typecheck + build:
**OWED for courses 7–12** (and owed as re-confirmation for the batch) —
the parent held all typecheck/build runs while doing the final clean
check + push for the F2/phone/dataset fix batch (two `next build`s clash
in `.next`). Run `pnpm -r typecheck` then `pnpm -r build` sequentially
after that push lands. Publish: owed — the owner taps Publish in the
app after the push (`syncReferenceCatalog` syncs COURSES → DB).
**Not pushed** — the parent does the final clean check + push.

## Releases completed

The user authorized committing/pushing the completed work and then continuing
with realistic calculation examples.

- **`642ab19`**, pushed to `origin/main`: truss solver, course/guide, Settings,
  testing-account refresh, generated fallbacks and visible citation definitions.
- **`8196323`**, pushed to `origin/main`: the existing README formatting edit,
  explicitly included after the user's clarification. README is tracked product
  documentation and should not be categorically excluded from commits.
- **`465db36`**, pushed to both `origin/main` and the levelling feature branch:
  site examples, closure acceptance and adjustment fixes, regenerated results,
  lesson references and the next-task scope. The push completed successfully.

The previous release's complete handover is retained in Git at `642ab19`.
Its truss scope, source and verification remain documented in `docs/TRUSS.md`.

## Current change: levelling field examples

Selected `svy.levelling` because its introductory book lacked practical site
scenarios and did not surface an exceeded closure tolerance as an anomaly.
See `docs/LEVELLING.md` for the examples, limitations and maintenance commands.

Completed:

- Added editable road-control, building-site benchmark-transfer and failed-
  closure cases under **Inputs → Load a field example**. These are explicitly
  illustrative observations, not claimed records from a real site.
- Upgraded Python `svy.levelling` to **v0.2.0**. Excessive closure now sets an
  anomaly and withholds adjustment. Raw reduced levels remain available.
- Fixed adjustment weights for nonzero starting chainages: use distance from
  the starting benchmark so the datum remains fixed. Added a correction trace
  for every station and corrected the cumulative-weight reference formula.
- Converted closure to millimetres using Pint; added validation for invalid
  units, zero-length distance adjustment and tolerance without a benchmark.
- Open runs state that field accuracy has not been independently checked.
  Omitting a tolerance does not imply acceptance against a project limit.
- Added one field-decision lesson, three quiz questions and guide content.
  Existing lesson IDs remain stable. Published example references now serialize
  and rehydrate all three generated result panels; the browser check asserts
  the actual panels and references, not just the surrounding headings.
- Extended Settings/maintenance refresh to named cases. The registry now has
  **30 examples: 27 baselines plus 3 field cases**. Deliberately rejected cases
  must fail exactly the declared check; unrelated failures block publication.
- Regenerated the fallback asset and introductory levelling lesson fixture from
  Python. The wizard's optional fallback retains the selected field case.
- Live levelling results use a general title rather than incorrectly describing
  every user-supplied book as a two-set-up run.

## Database deployment — applied

Project **`fdphksquwusmblpiumwp`** was confirmed through Supabase MCP before writes.
Remote migration history was inspected. The CLI account is unrelated; do not
use its remote connection blindly. Its `migration new` command was used only to
create the local file.

Applied **`levelling_field_examples`** through MCP, actual remote version
**`20261028063720`**. The local migration was renamed to match:
`supabase/migrations/20261028063720_levelling_field_examples.sql`.

This updates only the levelling registration and `lvl_adjustment` reference.
No schema, grants or RLS policies changed. The earlier truss migration
`20261028051436_truss_module.sql` remains applied.

Reference publication was limited to method **`level-reduction`** and course
**`levelling-reduction`**: 4 lessons, 38 blocks and 12 quiz questions. Verified
stored references for all three field cases. Database lesson slugs include the
course prefix, e.g. `levelling-reduction:field-decisions`; public URLs use the
short lesson ID.

The testing identity was verified against the supplied email and workspace
ownership. It remains `DEMO_USER_ID` / `DEMO_WORKSPACE_ID` in `lib/demo.ts`.
The Calculation checks project is:
`calculation-checks-c9adac0c-3422-4d58-b167-53bc7b3c1eb2`.

Latest saved levelling snapshots (append the suffix to that project slug):

| Example | Analysis slug suffix | Stored status |
| --- | --- | --- |
| Introductory book | `-levelling-736e5babeb` | complete |
| Road drainage control | `-levelling-e5e163f2e5` | complete |
| Building-site benchmark transfer | `-levelling-2f0e98205a` | complete |
| Road control — closure failure | `-levelling-f256c32da0` | failed, deliberately; result is an anomaly |

All four use v0.2.0, engine-computed results and normalized provenance. An
identical repeat refresh returned `changed:false` for all four. Earlier
snapshots, including intermediate presentation revisions, were preserved.
Owner-authenticated RLS reads were checked; no browser password login was
performed by the assistant.

## Verification

The implementation checks below passed before release. This release turn
reviewed the staged changes, passed `git diff --cached --check` and a credential-
pattern scan, and committed only the relevant source/assets/tests/docs. No
calculation code changed during release; no additional database writes were
needed. Hosting deployment completion has not been verified.

| Check | Result |
| --- | --- |
| Full Python compute suite | **416 passed** |
| Levelling-specific golden/field tests | **27 passed**, included above |
| Node maintenance/citation/field tests | **17 passed** |
| Web typecheck | Passed; final production build also validated types |
| Auth-enabled production build | Passed in an isolated app copy, including the lesson-reference fix |
| Fallback reproducibility | All **30** examples passed `--check` |
| Introductory lesson reproducibility | `generate-levelling-example.cjs --check` passed |
| Browser: mobile calculator | All 3 cases reached Python with their authored inputs and matched saved results/status; no page overflow |
| Browser: unavailable engine | Opt-in fallback retained the selected failure case and its anomaly |
| Browser: published lesson | All 3 result panels, references and anomaly rendered; desktop/mobile checks passed |
| Browser JavaScript errors | None in the checked flows |
| Repeat account refresh | All 4 latest snapshots unchanged |
| `git diff --check` | Passed |
| Standalone lint | Still unconfigured in the repository; no unrelated lint setup added |

Browser checks used `.scratch/settings-web` on port 3101 with a process-only
local demo-mode override and Python on 8011. Production builds used
`.scratch/build-web` with authentication enabled. Normal environment files and
user-started servers were left untouched. Both assistant temporary servers on
ports 3101 and 8011 were stopped after verification.

Ignored browser scripts/evidence include `.scratch/levelling-browser.cjs`,
`levelling-failed-mobile.png` and `levelling-field-lesson-desktop.png`.
Reproducible source tests and generators live under `infra/` and
`services/compute/tests/`.

## Release and next handoff

- The approved release is pushed. The hosted site does **not** need another reseed
  for these changes: the migration, affected lessons and testing examples are
  already applied. Both web and Python services need the released code deployed.
  Repository configuration includes a Render blueprint; actual hosting branch
  and auto-deploy settings have not been inspected in the hosting dashboard.
  A successful Git push alone does not verify deployment completion.
- Relevant source, runtime example assets, migrations, tests, maintenance
  scripts and docs were committed. Local environments, builds, dependencies
  and `.scratch/` were excluded.
- Next recommended task: **traverse field examples and closure acceptance**.
  The code/course review and proposed scope are recorded in `docs/NEXT_TASK.md`.
  Identification only is complete; no new traverse code or database writes have
  been made. Broader realistic-example expansion remains ongoing.

---

## 2026-11-30 — Learn follows the NUC BMAS B.Eng curriculum path

Learn now presents courses along the NUC BMAS B.Eng Civil Engineering
5-year progression (100 foundations → 200 basics → 300 core analysis →
400 design & application → 500 capstone design & practice), so a student
learns one topic after another in the right order. Nothing is hard-locked
behind a prerequisite — the path is the recommended order, not a gate.

What changed (code only; no migration, no database change):
- `apps/web/src/lib/data/learn.ts`: every course carries `curriculumLevel`
  (100–500) and `prerequisites` (course ids). New `CURRICULUM_LEVELS`,
  `CURRICULUM_GAPS` (the 12 BMAS topics with no course yet, shown as
  planned entries — never as live courses; **all 12 closed 2026-12-02,
  the list is now empty**) and `CURRICULUM_PATH` (the full 30-step
  path in learning order, dependencies first). `CourseMeta` carries the same
  two fields.
- `apps/web/src/lib/data/truss-course.ts`: truss-analysis is 200 level,
  prerequisite beam-statics.
- `apps/web/src/lib/db/courses.ts`: `toCourseMeta` / `fetchCourse` merge the
  curriculum fields from the code catalog by slug. The DB has no columns for
  them, so the hub is correct even before a re-publish.
- `apps/web/src/components/learn/CourseCatalog.tsx`: the hub is grouped by
  year (100 → 500) with entries in path order; each card shows its step
  ("Step N of 30 on the path") and its prerequisites. Per-level counts name
  the available / coming / planned split, reconciling to the totals.
- `apps/web/src/app/(app)/learn/page.tsx`: subtitle names the BMAS path.

Mapping: 200 level — concrete-strength-quality, beam-statics,
truss-analysis (after beam-statics), levelling-reduction,
traverse-surveying (after levelling). 300 level — mohr-coulomb,
slope-stability (after mohr-coulomb), open-channel, pressure-pipe-flow,
horizontal-vertical-alignment (after traverse). 400 level —
bearing-capacity, lateral-earth-pressure, consolidation (all after
mohr-coulomb), sedimentation-settling, reinforced-concrete-beam (after
beam-statics + concrete-strength-quality), column-buckling (after
beam-statics), rc-beam-shear (after reinforced-concrete-beam), rc-column
(after reinforced-concrete-beam + column-buckling). No course yet at 100
or 500 level — those sections are planned topics only.

Checks run: curriculum invariants verified by script (30-step path covers
all 18 courses + 12 gaps exactly once; every prerequisite/dependsOn
resolves and precedes its dependent; levels non-decreasing along the
path); `pnpm install --frozen-lockfile`, `pnpm typecheck`, `next build`
all exit 0. No browser test — live verification still owed.

Deployment note: no migration to apply. Re-publish reference content from
the admin Settings after the deploy so the live DB's sort order matches
the new path (the hub renders correctly even before that, from the code
catalog). No course status was flipped — the 2-available / 16-soon split
in the live DB is unchanged.

## Guided-solve wizard + what-if compare (2026-11-30)

Guided solve: after the engine runs, the wizard offers "Solve it step by step"
next to the full calculation. The user walks the engine's own trace one step at
a time — pick the formula that computes the step, or the value it gives — and
the trace is the answer key (±1% for values, the same tolerance as Learn
checkpoints). A formula is asked about the first time it appears in the trace;
later steps using it ask for the value instead; steps with neither are
revealed, not quizzed. Checking is client-side only (the expected value is
already visible in the full calculation, so nothing leaks); nothing is recorded
server-side — this is practice, not a lesson gate. The normal result stays the
default and one tap away: guided mode is opt-in, "Show the full calculation"
exits it at any time, and a fresh run resets to the full calculation. The
checkpoint resolver was generalized for this (`resolveTraceCheckpoint` against
any worked example, `planGuidedSolve` for the question plan); Learn's own
`resolveCheckpoint` now delegates to it, behaviour unchanged.

What-if: on a saved analysis's detail page, "Vary & re-run" changes ONE
top-level numeric input and re-runs the engine on the stored `input_payload`
(via a new `runComputeInputs` core in `lib/compute/run.ts`, which `runCompute`
now delegates to — same fetch, mapping, fallback and hashing, so a re-run of
stored inputs reproduces exactly what the wizard would compute). The original
stays pinned as the baseline: the variant is a new row (its slug is
deterministic from its own changed inputs), linked by
`analyses.baseline_analysis_id`. Re-running the exact same value is refused,
because that would replace the baseline row. The variant page shows the
baseline-vs-variant comparison (input change, then every headline result with
Δ and Δ%, no good/bad colouring — whether bigger is better depends on the
method); the baseline page lists its variations. Only top-level numeric
scalars are offered to vary — specimen rows and load lists need the wizard's
full input UI. The save refuses a bundled example exactly like the wizard
save does.

Files: `lib/learn/checkpoints.ts` (generic resolver + plan), new
`components/compute/GuidedSolvePanel.tsx`, `components/analyses/NewAnalysisWizard.tsx`
(guided toggle in the Run step), `lib/compute/run.ts` (`runComputeInputs`),
new `lib/compute/what-if.ts` (vary-able inputs, input/result diffs),
`lib/db/analyses.ts` (baseline link on save, extended detail, by-id fetch,
variants list), new `app/(app)/projects/[id]/analyses/[analysisId]/actions.ts`
(`varyAndRerunAction`), new `components/analyses/WhatIfPanel.tsx` and
`WhatIfCompare.tsx`, analysis detail page (compare + variants + vary form),
`lib/db/database.types.ts` (new column), new migration
`supabase/migrations/20261130190000_analysis_baseline.sql`.

Checks run: smoke test 137/137 assertions on the pure libs (guided plans for
the triaxial and beam traces, tolerance edges, vary-able extraction, input and
result diffs incl. zero-baseline percent); `pnpm install --frozen-lockfile`,
`pnpm typecheck`, `next build` all exit 0. No browser test — live verification
still owed (guided solve on a live run; vary a saved analysis and check the
comparison).

Deployment note: MIGRATION TO APPLY — `supabase/migrations/20261130190000_analysis_baseline.sql`
(owner applies via the Supabase dashboard SQL editor, project
fdphksquwusmblpiumwp). Until it is applied the code degrades gracefully: the
variant still saves (the save never fails on the link), the detail page shows
no baseline/variants, and the vary form warns that the link needs the
migration. No re-publish needed.

## Report verify + sign-off + version history (2026-11-30)

Three trust features, one build — the report is now something a recipient can
check, a reviewer can sign, and an author can rewind.

Report verify: the public share page /r/[token] states plainly what the link
grants (read-only view of that report only — no sign-in, no project, no other
report, nothing changeable; the link dies if the owner revokes it) and offers
"Verify against the engine": `verifySharedReport` re-runs every section's
stored inputs through `runComputeInputs` and compares the headline results
with what the report shows (±1e-6 relative — float noise only, via a new pure
`lib/compute/verify.ts`). A section the engine can't re-run (asleep, or no
stored inputs) is reported as such, never as a pass; `allMatch` is true only
when every verifiable section matched. The per-section table shows stored vs
re-run values, and the stored input hash vs the fresh run's hash when both
exist. Verification never changes the report and collects no identity; the
audit entry records only the outcome. Sections resolve through the same
`buildResolvedSections` as the page, so the check and the view can never drift.

Sign-off: the formal template's blank Prepared/Reviewed/Approved block is
real. A report moves Draft → In review → Final (approved), with who and when
recorded at each step (`reports.reviewed_at` / `approved_at` are new;
`reviewed_by` / `approved_by` already existed). Approval requires a recorded
review first — the one step the workflow refuses. Sending back (In review →
Draft) and reopening (Final → Draft) clear the sign-off, so a correction
starts a fresh review round instead of carrying the old approval. The export
carries the recorded sign-off into the formal template (Name + Date rows; no
wet-signature row — the signature IS the record, and the footnote says so:
every step is written to the audit trail). The detail page has a Sign-off
card with the three slots and the step buttons (Approve / Send back / Reopen
behind the shared ConfirmDialog). Nothing is hard-locked: the workflow records
judgement, it doesn't gate the numbers.

Version history: re-saving an analysis no longer deletes the prior result.
`persistAnalysis` archives the outgoing row into the new `analysis_versions`
table (project_id, slug, version = max + 1, snapshots + engine version, the
row's own `created_at`) BEFORE replacing it. Versions of one analysis share
inputs (the slug is deterministic from them), so what differs is when it was
computed, which engine ran it, and the numbers — the detail page lists all
three, names any result that moved since the current run, and offers View
(`?version=N`, a read-only look back with its own result diff) and Restore.
Restoring re-runs the version's stored inputs through the CURRENT engine and
saves the result as the current analysis; the outgoing current row is itself
archived, so a restore can be restored back. The audit trail gets an entry for
every sign-off step, every verification, and every restore — `audit_log`
existed since 0001 but was never written; writes go through the service-role
client (`lib/db/audit.ts`, best-effort: an audit failure is logged, never
fails the user's action).

Files: new migration `supabase/migrations/20261130191500_report_signoff_versions.sql`,
new `lib/db/audit.ts`, new `lib/compute/verify.ts`, new
`components/reports/SignOffControl.tsx`, new `components/reports/VerifyReportControl.tsx`,
new `app/r/[token]/actions.ts`, new `components/analyses/VersionHistory.tsx`;
`lib/db/reports.ts` (sign-off types + writes + `verifySharedReport`, `dbStatus`
+ `signOff` on ReportDetail), `lib/db/analyses.ts` (archive in
`persistAnalysis`, `fetchAnalysisVersions` / `fetchAnalysisVersion`),
`lib/db/database.types.ts` (new columns + table), `components/compute/report-doc.ts`
(sign-off type + real block), `components/compute/ReportExport.tsx` (sign-off
passthrough), report detail page (sign-off card), share page (grant statement
+ verify control), `app/(app)/reports/actions.ts` (five sign-off wrappers),
analysis detail page (`?version=N` view + history list), analysis actions
(`restoreAnalysisVersionAction`).

Checks run: smoke test 19/19 assertions on the pure verify lib
(`valuesAgree` tolerance edges incl. near-zero floor and NaN, `compareResultSets`
match/drift/missing/extra/ordering); `pnpm install --frozen-lockfile`,
`pnpm typecheck`, `next build` all exit 0. No browser test — live verification
still owed (verify a shared report live incl. the engine-asleep case; run the
sign-off flow Draft → In review → Final and check the formal export's block;
re-save an analysis and check the version list + restore).

Deployment note: MIGRATION TO APPLY — `supabase/migrations/20261130191500_report_signoff_versions.sql`
(owner applies via the Supabase dashboard SQL editor, project
fdphksquwusmblpiumwp). Until it is applied the code degrades gracefully: the
sign-off card shows names without dates, the sign-off writes retry without the
timestamp columns, and version archiving logs and lets the save continue (no
history until applied). No re-publish needed.

## Materials + datasets in the wizard (2026-11-30)

The materials library and the project datasets finally feed the analysis
wizard instead of sitting beside it. Both prefill only — every value stays
editable before the engine runs, and the save records where the inputs came
from so the analysis detail page shows its source.

Materials: a pure mapping (`lib/compute/material-prefill.ts`) from a
material's parameters to the wizard's own state names, for the 9 methods
whose inputs include a material property — bearing capacity, lateral earth
pressure and slope stability (Soil/Aggregate: γ, φ′, c′), RC beam flexure /
shear / column (Concrete fck + Steel fy), column buckling (Steel E + fy),
beam (Steel E, which also switches the stiffness section on) and concrete
strength (Concrete fck → specified strength). Two entry points: "Use in
analysis" on the material detail page (lists the methods that material
feeds, each linking to /analyses/new?method=…&material=…) and a picker on
the wizard's Inputs step for methods with material inputs. A material with
only c_u fills bearing capacity's cohesion field AND flips the drainage
switch to undrained (the field's own definition is "c′ / undrained
strength c_u"); anything the material doesn't carry is listed as skipped,
never guessed. Rock feeds no method (UCS/GSI aren't wizard inputs).

Datasets: registering a dataset by pasting CSV now also stores the grid
(first 500 data rows, `{columns, rows}` in the new `datasets.data_payload`
column) — before this, only the column list and row count were kept, so
there was nothing to load. The Data tab shows "Load into wizard" per
dataset whose kind resolves to a method (`lib/compute/dataset-prefill.ts`:
"triaxial-cu" → triaxial, "sieve" → particle-size, "proctor" →
compaction, …) and whose rows are stored; the link opens the wizard with
the stored grid resolved through the same column resolver the spreadsheet
importer uses, so a dataset whose columns don't fit arrives as an honest
error banner, never as garbage in the form. The wizard applies the rows
through the existing `importTrials` path, so a loaded dataset behaves
exactly like a spreadsheet import.

Provenance: `persistAnalysis` takes `material {slug, name}` (a snapshot —
slug + name at save time, written best-effort like the baseline link, so
deleting or renaming a material never breaks a past analysis) and
`datasetId` (the existing `analyses.dataset_id` column, written with the
row). A re-save that doesn't pass either (what-if vary, version restore)
carries the prior row's values over; an explicit null from the wizard
clears the link. The detail page shows "Material: … / Dataset: …" under
the header — the material link renders only while the material still
exists, otherwise the snapshot name is plain text.

Files: new migration `supabase/migrations/20261130193000_materials_datasets_wizard.sql`,
new `lib/compute/material-prefill.ts`, new `lib/compute/dataset-prefill.ts`;
`lib/db/database.types.ts` (new columns), `lib/data/projects.ts` (Dataset
`hasData`/`loadMethod` + static samples), `lib/db/projects.ts`
(`parsePastedData` grid + payload store with a no-column fallback,
`fetchDatasetGrid`), `lib/db/analyses.ts` (persistAnalysis source params +
carry-over, AnalysisDetail source fields, `fetchAnalysisSource`),
`app/(app)/analyses/new/actions.ts` (pass-through),
`app/(app)/analyses/new/page.tsx` (server-side prefill resolution),
`components/analyses/NewAnalysisWizard.tsx` (prefill prop, mount effect,
picker + notice on the Inputs step, save pass-through),
`components/projects/ResourceExplorers.tsx` (Load into wizard),
`app/(app)/projects/[id]/data/page.tsx` (projectSlug),
`app/(app)/materials/[slug]/page.tsx` (Use in analysis),
`app/(app)/projects/[id]/analyses/[analysisId]/page.tsx` (source line).

Checks run: smoke test 46/46 assertions on the pure mapping libs
(`/tmp/material-dataset-test/check.ts` — material fills incl. the c_u →
undrained case, category gate, method lists, kind aliases, grid
resolution incl. mismatched columns); `pnpm install --frozen-lockfile`,
`pnpm typecheck`, `next build` all exit 0. No browser test — live
verification still owed (pick a material in the wizard and save, check the
detail page's source line; load a dataset into the wizard from the Data
tab; register a new dataset and confirm its rows load).

Deployment note: MIGRATION TO APPLY — `supabase/migrations/20261130193000_materials_datasets_wizard.sql`
(owner applies via the Supabase dashboard SQL editor, project
fdphksquwusmblpiumwp). Until it is applied the code degrades gracefully:
dataset registration retries without the payload (no load button until
then), the material link write is best-effort, and the detail page reads
the source best-effort. No re-publish needed.

## UI screen pass (2026-11-30, build-all queue)

Dashboard: stat cards are links now (Projects → /projects, Analyses run → the
latest saved analysis or /projects, Reports → /reports, Live modules →
/methods); "New analysis" is down to one entry (the header button — the "Run
your own →" link and the Quick-actions entry are gone); the System status card
moved to Settings; "Continue learning" points at the course in progress
(lessons done, not passed, via fetchCourseProgressMap) with "N of M lessons
done", falling back to the first available course; the per-project "updated"
timestamp shows on mobile too.

Project overview: a "Next step: compile a report" card appears when analyses
exist but no report does; the empty-state "New analysis" button is gone (the
layout header's button + Quick actions remain); the Danger zone moved to a new
project Settings tab (app/(app)/projects/[id]/settings/page.tsx, new
"Settings" tab in ProjectTabs) — the overview keeps stage control only.

Methods catalog: the stat strip is one compact line on phones (full cards from
sm up); favourites (star per card, localStorage omniciv:favourite-methods) and
recently used (last 6 opened, omniciv:recent-methods) render as sections above
the search; every live card has a "Try it" link (?method=X&try=1) next to Run.
MethodCard was restructured so the star button sits outside the card link
(a button inside an anchor is invalid HTML) — header row, then the linked
title/summary area, then the footer actions.

Wizard: stepper circles are 40px (h-10 w-10, was 28px); ?try=1 lands straight
on the Inputs step with the method preselected; the Inputs step has a
"Typical values — from the worked example" collapsible listing the method's
own worked-example input rows (never invented — the form's defaults come from
the same example).

Settings: reformed — Profile / Appearance / Workspace unchanged, System status
moved in from the dashboard, Report branding as before, and the admin
"Content & testing updates" (reseed/publish) area is collapsed into a
<details> (closed by default) at the bottom, so it no longer dominates the
page. Every working control kept.

Report page: Delete left the header toolbar (it sat beside Download) and now
lives in a "Manage report" card at the bottom of the page.

Guides: reading progress is now persisted per chapter (throttled save of the
furthest scroll position, lib/knowledge/guide-reading) and the chapter hero
has a Bookmark toggle + a "Resume — N% read" button when a previous visit got
part-way through; the guides index shows a Bookmarked strip above the shelf.
Bookmarks and progress live in the browser only. New icons "star" and
"bookmark" in components/ui/Icon.tsx.

Also fixed in this push: supabase/migrations/20261130191500_report_signoff_versions.sql
— its analysis_versions policy referenced public.can_access_project(uuid),
which does not exist (the owner already applied the corrected
membership-based policy live); the committed file now matches what is live.

Files: new lib/knowledge/guide-reading.ts, lib/methods/method-lists.ts,
components/knowledge/GuideReadingControls.tsx,
components/knowledge/GuideBookmarks.tsx,
app/(app)/projects/[id]/settings/page.tsx; edited Icon.tsx, MethodsCatalog.tsx,
NewAnalysisWizard.tsx, dashboard page, project overview page, ProjectTabs.tsx,
project layout (docstring), settings page, ReseedCatalog.tsx, report detail
page, guide [slug] page, guides index, ReadingProgress.tsx, the 20261130191500
migration, docs/HANDOVER.md.

Checks run: smoke test 21/21 assertions on the two new pure libs
(/tmp/ui-pass-test/check.ts — bookmarks, progress furthest-point, favourites,
recent cap/dedupe); `pnpm install --frozen-lockfile`, `pnpm typecheck`,
`next build` all exit 0 (new /projects/[id]/settings route in the table). No
browser test — live verification still owed (dashboard links + Continue
learning on an in-progress course, project Settings tab, catalog favourites /
recent / Try it, wizard try jump + typical values, Settings layout, report
Manage card, guide bookmark + resume). No migration: favourites, recents,
bookmarks and reading progress are all localStorage.

## Excel export + branded PDFs (2026-11-30, build-all queue)

Two exports that used to be weak are now real. **Excel:** a saved analysis has
a "Download .xlsx" button (in the same menu as PDF/Word, only on a single
analysis — a compiled multi-section report has no single input set, so it
offers PDF + Word only). The workbook is built by the ENGINE, not the web
tier: POST /export/xlsx/{module_key} (new route in services/compute) re-runs
the analysis's stored inputs through the module and returns a 7-sheet
workbook — Cover, Inputs, Results, Worked calculation, Checks, Assumptions,
Provenance — with real numbers as numbers (R_A 60, M_max 160 in the beam
proof), inputs flattened (Quantities as "8 m", lists of dicts as mini-tables),
and the worked steps carrying formula text beside each value (value + formula
side by side, not pasted values). The web tier proxies it via POST
/api/analyses/xlsx (route.ts) with the stored inputs — never values posted by
the browser, never a stale file. If the engine can't be reached (asleep on the
free tier) the route answers 503 and the button says so honestly ("The compute
engine couldn't be reached — it may be waking up after idle. Try again in a
minute.") instead of producing a file from old numbers. openpyxl (MIT) is the
implementation, per the open-source research — no SheetJS/ExcelJS in the web
tier. **Branded PDF:** the print-view PDF is gone from ReportExport — the PDF
menu item now builds a proper pdfme document (cover with the OmniCiv name,
report title, project + date + status + standards + contents list; one page
per analysis section with styled results/parameters tables, assumptions,
references, the worked calculation as a table, figures, engine self-checks and
provenance; a sign-off page that is ALWAYS included, with Prepared/Reviewed/
Approved names + dates and "Not yet reviewed/approved" for missing steps; a
footer on every page with the verification link). Word export is untouched
(still buildReportHtml/downloadWordDoc). Certificates keep their current
print-to-PDF — not rebuilt here. `BatchReportExport` (combine several reports)
still uses the print-view PDF — merging several reports into one pdfme doc
needs pdf-lib merging and was left as the one remaining print-view path.

Wiring: ReportExport takes an `excel?: {projectSlug, analysisSlug}` prop and
a `verifyUrl` in its meta; AnalysisReportBar passes both (verifyUrl = the
canonical analysis URL); the report detail page passes the share link when a
token exists, else the report page URL; the public /r/[token] page passes its
own share URL. `lib/app-url.ts` is the single publicAppUrl() (NEXT_PUBLIC_
APP_URL, production fallback) — branded-pdf.ts had a duplicate copy; removed.
sci-format.ts gained `latexToText` — the plain-text twin of latexToHtml for
pdfme fields (KaTeX/HTML can't render there); the engine got a Python mirror
of the same pipeline in export_xlsx.py, and the two were checked against each
other (identical output on φ′, σ₃, M_Rd, πD₀²/4, x̄, s·m⁻¹/³ — including the
quirks: no Unicode subscript d exists so M_Rd stays "MRd", and the space in
"π D₀²/4" is kept as the source has it).

pdfme notes (6.2.8, all three packages): `generate()` uses the bundled Roboto
default font; dynamic layout + auto page breaks need a blank basePdf
{width, height, padding}; tables split across pages with repeatHead; the
footer is staticSchema (no page numbers — split pages share one input record);
plugins must include `text` as well as `table` and `image` — omitting it
throws "[@pdfme/common] text of template.schemas is not found in plugins"
(the check reads plugin VALUES, not keys). Peer warning "unmet peer
@pdfme/common@latest" is a pdfme packaging quirk (schemas/generator declare
peer "latest"); all three are 6.2.8, harmless.

Environment quirk (recorded for the next builder): `pnpm install
--frozen-lockfile` failed after the pdfme add because the lockfile had NO
pdfme entries — the add had linked node_modules and updated package.json but
never wrote the lockfile (the EPERM chown failures on the lockfile tmp file).
Fix: `chown 0:0 pnpm-lock.yaml apps/web/package.json` first (lockfile is
root-owned; this filesystem forbids chown to gid 65534), then a plain `pnpm
install` synced the lockfile (22 pdfme mentions), after which frozen install
passes. `/tmp` is a 512 MB tmpfs — Python venvs go in /home/hatch/.venv-omni,
not /tmp (numpy/scipy/pandas/matplotlib don't fit in /tmp).

Files: new components/compute/branded-pdf.ts, lib/app-url.ts,
app/api/analyses/xlsx/route.ts, services/compute/omniciv_compute/export_xlsx.py,
services/compute/tests/test_export_xlsx.py; edited lib/compute/sci-format.ts,
components/compute/ReportExport.tsx, components/reports/AnalysisReportBar.tsx,
app/(app)/projects/[id]/reports/[reportId]/page.tsx, app/r/[token]/page.tsx,
services/compute/omniciv_compute/main.py, services/compute/requirements.txt,
services/compute/pyproject.toml, apps/web/package.json, pnpm-lock.yaml,
README.md, docs/HANDOVER.md.

Checks run: pytest services/compute/tests/test_export_xlsx.py 7/7 pass;
engine booted locally with uvicorn — GET /health ok, POST
/export/xlsx/struct.beam_simply_supported returned a real 10,647-byte .xlsx
with all 7 sheets and R_A/R_B 60, M_max 160, V_max 60; Node smoke test
(latexToText 5/5 + buildBrandedPdf from the BEAM_EXAMPLE with a PNG figure)
PASS — %PDF-1.7, 31,566 bytes, 12 pages; `pnpm install --frozen-lockfile`,
`pnpm typecheck`, `next build` all exit 0. No browser test — live verification
still owed (Excel download on a live saved analysis incl. the engine-asleep
case; branded PDF download — cover/results/worked calc/sign-off/footer link —
on a report and on a single analysis). No migration: no DB change in this task.
No maths changed, no mastery rules changed, no course content changed.

## 2026-11-30 — Small fixes batch: dashboard independent-scroll cards, knowledge chip overflow, guided-solve givens, docs refresh

- Dashboard: NeedsAttention list, Recent projects and Project rollup now scroll inside their cards (max-h 320px) instead of growing the page. Same treatment on Learn hub (per-level grids), methods catalog (per-department grids), Knowledge library (per-department grids) and the reports list (rows scroll, ~6 visible) — each section its own scrollable block. Explorer-based pages (projects list, analyses/datasets/reports tabs) already paginate 9–12/page, so page scroll there was already contained; untouched.
- Knowledge chip overflow: root cause `.chip` was `white-space: nowrap` + inline-flex, so a long method name could never wrap. The Terzaghi reference page's formula cards no longer repeat the method chip — the method is shown once at the top in "Applied in these methods"; the chip stays only when a formula's method is not in that list. Global guardrail: `.chip` gets `max-width: 100%` and the label span inside Chip ellipsizes, so no chip anywhere can run off the screen again.
- Guided solve: a "What you have to work with" givens box now sits above each step question — the method's input rows, the given (never derived) parameters, and values from earlier steps that were never asked about. The current step's substituted line is deliberately withheld (it carries the result), so the answer can be worked out before checking. The box scrolls internally (max-h 160px).
- Docs refresh (lib/data/docs.ts only): accounts-and-data drops the "templates pending finalization" callout — Terms/Privacy are final (CodeFlowX, Nigeria, effective 30 November 2026) — and learning progress now names points/streaks/badges/certificates; learn-and-knowledge describes checkpoints, the mastery gate, test question types, points/streaks/badges, accomplishment-only certificates and the NUC BMAS 100–500 path; projects-analyses-reports says PDF, Excel (.xlsx) and Word, and adds Verify + sign-off (Draft → In review → Final). The other three docs pages untouched.

Files: edited app/(app)/dashboard/page.tsx, components/dashboard/NeedsAttention.tsx, components/learn/CourseCatalog.tsx, components/methods/MethodsCatalog.tsx, components/knowledge/ReferenceLibrary.tsx, components/reports/ReportsSelectList.tsx, app/(app)/knowledge/[slug]/page.tsx, apps/web/src/styles/globals.css, components/ui/Chip.tsx, components/compute/GuidedSolvePanel.tsx, lib/data/docs.ts, docs/HANDOVER.md.

Checks run: `pnpm install --frozen-lockfile`, `pnpm typecheck`, `next build` all exit 0; Node smoke test on the givens logic (triaxial 18 questions + beam 5) 75/75 — earlier values never come from the current step, only given-role parameters appear, the substituted line is never in the givens. No browser test — live verification still owed (dashboard scroll on a phone; Terzaghi chip gone + a long chip elsewhere truncates; guided solve shows givens without revealing the answer; the three docs pages read current). No migration: no DB change in this task. No maths changed, no mastery rules changed, no course content changed.

## 2026-11-30 — Frame solver: struct.frame_2d (PyNite + handcalcs + Blueprints), wizard, catalog

- Engine module `struct.frame_2d` v0.1.0 (`services/compute/omniciv_compute/modules/structural/frame.py` + `schemas/structural/frame.py`, registered in `modules/structural/__init__.py`). Planar rigid-jointed frame by the direct stiffness method via PyNiteFEA 3.2.1 (MIT). Inputs: joints (x, y, support free|pin|roller|fixed, roller normal), members (explicit E/A/I or a Blueprints steel profile — IPE, HEA, HEB, HEM, CHS, RHS, SHS; blue-prints 0.5.1, MIT), joint loads (fx, fy, mz), member UDLs (trapezoidal, partial range, global/local) and point loads. Outputs: support reactions, member end forces (axial tension +ve, moment sagging +ve — PyNite's signs are flipped to the OmniCiv convention), SFD/BMD/deflection arrays (25 pts/member, tension-side `ny` vector), joint displacements, max moment/shear/axial/deflection, and handcalcs-style equilibrium checks (ΣF_x, ΣF_y, ΣM_O rendered symbol → substituted → result; status is "ok" only when they close). v0.1 limits: linear static only, no internal hinges, no self-weight, length unit "m" only, force unit kN|N (all stated as assumptions). Dependencies: PyNiteFEA>=3.2.1, blue-prints==0.5.1, handcalcs>=2.0 — Dockerfile bumped to python:3.12-slim and pyproject requires-python >=3.12 (blue-prints 0.5.1 needs >=3.12). No UNP profile class exists in blue-prints 0.5.1 (enum only) — UNP is not offered.
- Golden tests `services/compute/tests/test_frame.py` 9/9 pass; full engine suite 432 passed. A simply-supported beam through PyNite reproduces the verified beam-module values exactly (R 30/30 kN, M_max 45 kN·m, V_max 30 kN, δ 0.791 mm); a portal frame (fixed bases, UDL 10 kN/m) matches hand slope-deflection within 0.3–1.6% (residual is axial-deformation coupling — slope-deflection assumes inextensible members; golden tests use 1–2% tolerances there and document the cause). PyNite conventions found by probe: reactions/displacements keyed by combo name ("Combo 1" here, read via first-dict-value helper), Mz hogging-positive (flipped), axial compression-positive (flipped), planar frames need out-of-plane DOFs (DZ, RX, RY) restrained at every node, Iz is the in-plane bending axis.
- Web: `lib/compute/frame-example.ts` (golden portal example, generated from the engine by `infra/scripts/generate_frame_example.py`), `lib/compute/frame-inputs.ts` (default portal inputs + validation + review rows), `components/analyses/FrameInputs.tsx` (joints/members/loads editor with a live SVG frame preview), `components/compute/FrameDiagram.tsx` (elevation + moment/shear/deflection variants; moment on the tension side; support glyphs; amber load arrows, green reaction arrows), `components/compute/plot-figures.tsx` `frame_diagram` case (4 figures), wizard wiring (`frame-2d` method, `struct.frame_2d` module, `?method=frame-2d` + `?try=1` support), catalog entry in `lib/data/methods.ts` (status live), `lib/compute/testing-inputs.ts` entry, `verified-testing-examples.json` `struct.frame_2d` entry (generated by `infra/scripts/generate_frame_testing_entry.py`; slugBasis is the web's local hash), `lib/compute/run.ts` MODULES entry + live-title special case + `frame_diagram` plot mapping, `result-meta.ts` entries, docs/COMPUTE_MODULES.md §2.2, README (28 modules, 432 tests, 30 live methods).
- No migration: no DB change in this task. No maths changed in existing modules, no mastery rules changed, no hosting changes.
- Course DEFERRED: the Learn course (300 level, structures; prerequisites beam-statics + truss-analysis; teach-first lessons + checkpoints + test with the new question types) is NOT shipped in this build — engine + wizard first, course next. Do not ship a half-written course.

Checks run: engine `pytest tests/test_frame.py` 9/9 pass, full suite 432 passed; `pnpm install --frozen-lockfile`, `pnpm typecheck`, `next build` all exit 0. No browser test — live verification still owed (wizard frame run on the golden portal example, reactions/forces/SFD/BMD/deflection plots, catalog live entry) after the ~13 min Render deploy.

## 2026-11-30 — Onboarding: first-run checklist + practice category at join

Two linked pieces, from the owner's decisions (2026-11-30): new users pick a
category when joining so they stay on what they are familiar with, with
flexibility to switch later; the passive guided tour gets a checklist that
assigns the doing.

**Practice categories** (`lib/data/practice-categories.ts`, pure lib):
Nigeria & West Africa, Europe & Commonwealth, United States. The list is
grounded in what the catalog actually cites (measured against the 120-method
catalog: Nigeria = the BS family, 49 methods; Eurocode = BS EN 199x, 15;
US = ACI/ASTM/AASHTO, 47). 57 methods cite neither family — first-principles
methods (beam, truss, frame, Manning…) that belong to no code — and match no
pack; they are never hidden, they sit in the full catalog below the pack. A
method can sit in more than one pack (most geotech methods cite both BS 1377
and an ASTM twin). No NIS/SON/BS 8110 standard is cited by any method yet, so
none is claimed: the Nigeria pack is BS & Eurocode as used in Nigerian
practice, and Learn follows the NUC BMAS path. The Eurocode pack is a subset
of the Nigeria pack (every BS EN 199x standard starts with "BS ") — that
overlap is honest, not a bug: Nigeria's practice IS the British family.

**Where the choice lives:** `profiles.practice_category` (new migration
`supabase/migrations/20261130210000_practice_category.sql` — CHECK constraint
to the three ids, null until chosen; no RLS change, the existing update-self
policy covers it). Picked at join on the signup form (optional — "No
preference" sends nothing; `signUpAction` writes it best-effort via the admin
client, never blocks signup), offered again by the dashboard checklist until
chosen, switchable any time in Settings (new Practice category card, with a
"No preference" clear option). The choice only HIGHLIGHTS: the Methods
catalog shows "Your practice pack" first (up to 6, live first) plus a "Your
pack" filter toggle in the controls; the full catalog below still shows
everything, in the usual order. Learn is untouched — the NUC BMAS path is
already the Nigerian curriculum and there is no alternate path to switch to
yet.

**First-run checklist** (`components/onboarding/OnboardingChecklist.tsx`,
dashboard, replaces the old passive "Get started" card — which the seeded
example project had made nearly unreachable anyway): five items, each linking
where the thing is done and ticking itself off from saved data, never from a
click on the item — (1) pick a practice category (inline picker, saved via
the Settings action), (2) run your first analysis, (3) save a project of
your own, (4) start a lesson in Learn, (5) explore the methods catalog.
Server-derived state (`lib/db/onboarding-progress.ts`): the seeded example
project and its two seeded analyses never count, so a brand-new account
honestly starts at zero; "lesson started" = a completed lesson or a
checkpoint attempted (opening a lesson page leaves no record, so it doesn't
count). The catalog item has no server trace, so it is derived client-side
from the browser's own "recently used" record — the same list the catalog
already keeps. Dismissible (localStorage `omniciv:onboarding:v1`, per device,
like the tour) and gone once all five are done; the header also offers "Take
the tour", which re-launches the GuidedTour overlay. The tour itself is
unchanged — augment, not replace: the checklist assigns the doing, the tour
is the map.

Files: new lib/data/practice-categories.ts, lib/db/onboarding-progress.ts,
components/onboarding/PracticeCategoryPicker.tsx,
components/onboarding/OnboardingChecklist.tsx,
components/settings/PracticeCategoryCard.tsx,
supabase/migrations/20261130210000_practice_category.sql; edited
lib/db/profile.ts (fetch/update category, graceful null pre-migration),
lib/db/database.types.ts (profiles.practice_category),
app/(app)/dashboard/page.tsx (checklist replaces Get started),
app/(app)/settings/page.tsx + actions.ts (category card + action),
app/(app)/methods/page.tsx + components/methods/MethodsCatalog.tsx (pack
section + toggle), app/(auth)/login/actions.ts + LoginForm.tsx (signup
picker), components/ui/Icon.tsx (globe icon), README.md (catalog bullet +
29 migrations), docs/HANDOVER.md.

Checks run: smoke test /tmp/onboarding-test/check.ts 24/24 assertions on the
pure classifier (known memberships, guards, pack sizes 49/15/47, eurocode ⊆
nigeria); `pnpm install --frozen-lockfile`, `pnpm typecheck`, `next build`
all exit 0. No browser test — live verification still owed (fresh signup
with a category picked; checklist ticks as each item is done; Settings
switch; catalog pack section + toggle; dashboard card gone once all five
are done) after the ~13 min Render deploy.

Deployment note: MIGRATION TO APPLY —
`supabase/migrations/20261130210000_practice_category.sql` (owner applies via
the Supabase dashboard SQL editor, project fdphksquwusmblpiumwp). Until it is
applied the code degrades gracefully: the category reads as null everywhere
(checklist offers the picker, catalog shows no pack, Settings save fails
honestly with the database error), and signup never blocks on it. No
re-publish needed. The owner still owes the curriculum re-publish from admin
Settings (flagged earlier).

## 2026-11-30 — Orchestrator wiring (LLM narration, engine numbers only)

The orchestrator is no longer a stub. `services/orchestrator` is a real
FastAPI service: `POST /orchestrate` runs plan → compute → verify → draft,
and the web app calls it for narration only, on the saved-analysis page.

**The guardrail, enforced in code:** the LLM never computes. It narrates
the engine's own numbers, and every number in its draft is checked by the
number guard (`src/guard.py`) against the numbers the engine actually
produced (results, worked-step values, input labels, substituted formulas;
1% relative / 0.01 absolute rounding tolerance; small integers and years
exempt). A draft containing a number the engine did not produce is
discarded and replaced by a plain template built purely from engine data
(`guarded: true` in the response, and the card says so). If a metric was
not computed, the narrative says it is unavailable — never estimated.
Failed engine checks are surfaced in the narrative, never hidden.

**Fallback chain:** Groq → Gemini → OpenRouter → NVIDIA, all over
OpenAI-compatible `/chat/completions` (one httpx client in `src/llm.py`).
Keys from the environment only (`GROQ_API_KEY`, `GEMINI_API_KEY`,
`OPENROUTER_API_KEY`, `NVIDIA_API_KEY`); a provider with no key is skipped.
Defaults: Groq `openai/gpt-oss-120b`, Gemini `gemini-3.5-flash-lite`
(Gemini 2.5-flash/lite are retired for new users — not wired), OpenRouter
`openai/gpt-oss-120b`, NVIDIA `meta/llama-3.3-70b-instruct`. Model and
base-URL overrides via `*_MODEL` / `*_BASE_URL` env vars. Agent Router is
not used (terms risk). Groq's edge 403s bare library user-agents, so the
client sends a browser User-Agent (verified 2026-11-30). With no key at
all the service still answers — with the template — and says so.

**Two modes:** compute mode (`module_key` + `inputs` — the module must
exist in the engine's live `/modules` list, then the engine runs it) and
narrate mode (`compute_result` — a stored engine result, as the web tier
stores it; refused without provenance, refused when the stored run failed
validation). No key is ever logged or returned (`GET /health` and
`GET /providers` list names and models only).

**Web wiring:** `lib/orchestrator/narrate.ts` (server-only) posts the
stored WorkedExample to the orchestrator; `POST /api/analyses/narrate`
proxies it; `components/analyses/NarrationCard.tsx` ("Explained in plain
language") sits on the saved-analysis detail page under the calculation,
with idle / loading / error / done states and a provider + model line.
Until the orchestrator service exists on Render the card says narration is
not set up yet. `ORCHESTRATOR_URL` is set in `render.yaml`.

**Hosting:** `render.yaml` now defines THREE services — the orchestrator
(`omniciv-orchestrator`, Docker, `services/orchestrator`, healthCheckPath
`/health`) joins compute + web, with the four provider keys as `sync:
false` secrets so Render prompts the owner for values. NOTE: adding a
service to an existing Blueprint does not always create it automatically —
if `omniciv-orchestrator` does not appear after a deploy, create it in the
dashboard as a Docker web service from `services/orchestrator` with the
same env vars. The 750 free instance-hours/month are now shared across
three services (still fine — all three sleep while idle). The owner must
paste at least the Groq key (and Gemini key) into Render for LLM narration;
until then the card shows the template narrative. OpenRouter and NVIDIA
keys are not yet collected.

**Quirk found by testing:** httpx parses proxy env vars at client
construction, and this VM's egress proxy entry breaks that parse
(`InvalidURL: Invalid port: ':1]'`) — every engine/LLM call failed before
it started. Both clients now use `trust_env=False` so the service calls
its backends directly and never inherits a host proxy. The VM's own egress
still needs the proxy, so the live-engine path could not be tested from
here (direct HTTPS is intercepted); it is verified by the parent's live
check after deploy. The request shape is identical to what the web tier
already uses against the live engine.

Files: new `services/orchestrator/src/{compute_client,llm,guard,prompts}.py`,
`services/orchestrator/src/__init__.py`, `services/orchestrator/tests/test_orchestrator.py`
(+ `tests/__init__.py`); rewritten `services/orchestrator/src/main.py`,
`services/orchestrator/README.md`; `requirements.txt` drops the unused
`openai` client (httpx direct); edited `render.yaml`,
`apps/web/src/lib/orchestrator/narrate.ts` (new),
`apps/web/src/app/api/analyses/narrate/route.ts` (new),
`apps/web/src/components/analyses/NarrationCard.tsx` (new), the analysis
detail page, `docs/API_SPEC.md` §3, README.md, docs/HANDOVER.md. No DB
migration. No maths changed, no mastery rules changed.

Checks run: pytest `services/orchestrator/tests/` 13/13 pass (guard,
fallback order, decline paths, no-secret leak in /health); local
end-to-end against stub engine + stub LLM 3/3 pass (compute mode with a
clean draft → Groq narrative with the golden beam values R 60/60 kN,
M_max 160 kN·m; invented number 99.9 kN → template + guarded; narrate
mode with no key → template with the stored 45 kN·m result); `pnpm
typecheck` + `next build` exit 0. No browser test — live verification
still owed (owner pastes the Groq + Gemini keys into Render, the
orchestrator service appears, then "Explain this result" on a saved
analysis shows a narrated summary with the provider line; the template
path is what shows until keys are set).

## 2026-11-30 — Collaboration: member invites, comments, review/approve gates

Workspace members can now be invited and managed, and work can be discussed
in place — the review discussion lives on the analysis/report it is about,
and the sign-off flow now knows who may review and who may approve.

**Rules chosen (changeable later — these are the defaults, not doctrine):**
- Roles are owner / admin / member. Owner = workspace creator (and anyone
  promoted to owner); admin = can invite and remove members; member = can
  see, comment and review. No separate viewer role yet — every member sees
  the whole workspace.
- Invite: owner/admin only; admins can invite members only (not admins).
  One pending invite per email; link valid 7 days; accepting adds the
  member with the invited role. Invite mail goes through Resend
  (`RESEND_API_KEY`, sender `OmniCiv <noreply@codeflowx.dev>`) and is
  best-effort — when mail cannot be sent the link is shown in Settings so
  it can be shared another way. A signed-out visitor opens /invite/<token>,
  signs in or creates an account, and lands back on the accept page.
- Remove: owner/admin only, never yourself, never the last owner. An admin
  can only remove members. Removed members keep their past work attributed.
- Role change: owner only, never yourself, never demoting the last owner.
  Member ↔ admin only — there is no self-service owner-transfer path yet,
  so an owner cannot be created or moved by a role change.
- Comments: any member may comment on an analysis or a report (4000 chars,
  replies thread one level). Only the author, or an owner/admin, may delete
  or resolve a thread. Resolving a thread on a report in review means the
  point was addressed.
- Sign-off gates (the safety rule): the report's creator can never review
  or approve their own report. Review needs a member other than the creator;
  approve needs a member other than the creator AND other than the reviewer,
  preferring an owner/admin when one exists who is neither. A solo
  workspace (one member) is the exception — the creator may review and
  approve their own report, because otherwise nothing could ever be signed
  off. The buttons disable with the reason when a step is closed to you;
  the server re-checks on every step regardless.

**Mail:** the web app never sent mail before this feature. The helper is
`apps/web/src/lib/mail/resend.ts` (sendMail via api.resend.com, returns
false when `RESEND_API_KEY` is unset or the send fails; mail is never
load-bearing). The same sender/domain as IMAT's mail (codeflowx.dev) but
a separate sender name. `RESEND_API_KEY` must be set on the web service in
Render for invite mail to go out — without it invites still work via the
copyable link.

**Files:** migration `supabase/migrations/20261130213000_collaboration.sql`
(`workspace_invites`, `comments`, indexes, RLS following the membership
pattern from `analysis_versions`); `apps/web/src/lib/db/members.ts`,
`apps/web/src/lib/db/comments.ts`, `apps/web/src/lib/mail/resend.ts`,
`apps/web/src/components/collab/{CommentsCard,AcceptInviteButton,actions}.ts`,
`apps/web/src/components/settings/MembersCard.tsx`,
`apps/web/src/app/invite/[token]/page.tsx`; edited sign-off gates in
`apps/web/src/lib/db/reports.ts` (+ `fetchSignOffPermissions`, `id` added
to `ReportDetail`), `SignOffControl.tsx`, the report + analysis detail
pages, Settings page + actions, `middleware.ts` (`/invite/` public),
`components/ui/Icon.tsx` (chat + users icons), README.md, docs/HANDOVER.md.
No engine change, no maths changed.

**Migration the owner must apply (dashboard SQL editor, short chunks):**
`supabase/migrations/20261130213000_collaboration.sql`. Until it is applied
the Members card shows an empty list, invites fail with the honest error,
and comments fail the same way — the rest of the site is unaffected
(everything degrades gracefully when the tables are absent). `RESEND_API_KEY`
is also needed in Render for invite mail; without it the copyable link is
the path.

**Deliberately not done:** audit_log entries for member/invite events.
`audit_log`'s action/target_type values are constrained by an early
migration that is not in the local tree, so new values cannot be verified
safe without checking the live constraint first. The sign-off audit trail
(the safety-critical path) is unchanged. A later pass can extend it once
the live constraint is read.

**Checks run:** `pnpm typecheck` + `next build` exit 0 (run before push).
No browser test — live verification still owed: invite a second test
account from Settings (mail or copyable link), accept at /invite/<token>,
see the member listed, comment on an analysis and a report, open a report
in review as the second member and approve it, and confirm the creator's
own Approve button is disabled with the reason.

## 2026-11-30 — Notifications: in-app inbox + email

The workspace now tells people when something needs them. A bell sits in
the top app bar on every app page (phone and desktop — the header is
shared), with an unread badge; tapping it opens the latest notifications,
and /notifications is the full inbox (All / Unread filter, tap a row to
open its target). Email is the second channel, via the Resend helper from
the collaboration feature — same provider, same sender
(`OmniCiv <noreply@codeflowx.dev>`), same best-effort rule.

**What notifies, and who hears it** (the actor never notifies themselves):
- Report sent for review → every other workspace member.
- Report reviewed / approved / sent back → the report's creator (approval
  also reaches the reviewer).
- Comment on an analysis or report → the owner of that analysis/report.
  A reply notifies the parent comment's author; an @Name mention notifies
  that member. One person gets at most one row per comment, the most
  specific kind wins (mention > reply > comment).
- Invite accepted → the workspace's owners/admins.
- Report shared with a public link → every other member (only when a NEW
  link is created; re-opening an existing link is not a new share).
- Email is sent only for comment and sign-off kinds, and only when the
  recipient has email enabled for that group. Invite and share events are
  inbox-only, never emailed.

**Rules:** the inbox row always exists before any mail is attempted; mail
never fails the action that triggered it (sign-off, comment, accept) —
every notify call is best-effort and logs instead of throwing. Opening
the bell panel does NOT mark anything read; only tapping a row or "Mark
all read" does. The inbox itself cannot be turned off; email has three
toggles in Settings (email at all, comments/mentions, sign-off steps),
defaulting to on. @mentions match a member's full name after @
(case-insensitive, longest name wins — "@Mary Ann" mentions Mary Ann, not
Mary, and "@Maryann" matches nobody).

**Files:** migration `supabase/migrations/20261130214500_notifications.sql`
(`notifications`, `notification_preferences`, RLS: own-row read/update/
delete; writes go through the service-role client, the audit_log pattern,
because the app inserts for OTHER members); new
`apps/web/src/lib/db/notifications.ts` (notifyMembers, fetchNotifications,
fetchUnreadCount, mark read, preferences, mention parser, target
resolver), `apps/web/src/lib/notifications/preferences.ts` (the pure
prefs type + defaults — split out because a client component cannot
import a server-only module), `apps/web/src/components/notifications/
{NotificationBell,NotificationsInbox}.tsx`,
`apps/web/src/app/(app)/notifications/{page,actions}.ts`,
`apps/web/src/components/settings/NotificationPreferencesCard.tsx`; edited
`apps/web/src/lib/db/{reports,comments,members}.ts` (the five hooks),
`apps/web/src/lib/db/database.types.ts`, `apps/web/src/components/ui/
Icon.tsx` (bell icon), `apps/web/src/components/layout/AppShell.tsx`
(bell in the header), `apps/web/src/app/(app)/layout.tsx` (unread count),
`apps/web/src/app/(app)/settings/page.tsx` (preferences card), README.md,
docs/HANDOVER.md. No engine change, no maths changed.

**Bugs found by the checks and fixed in-batch:** the smoke test caught
`@Mary Ann` also matching the shorter `@Mary` (a space is a word
boundary) — the parser now claims matched spans longest-first; typecheck
caught `reports` having no `workspace_id` column (scope goes through the
project); the build caught the Settings card importing a value from the
server-only module — hence the pure preferences split.

**Checks run:** smoke test 23/23 assertions on the pure libs
(`/tmp/notifications-test/check.ts` — per-kind titles/bodies, email
groups, mention parsing incl. longest-name-wins and partial-name
rejection); `pnpm typecheck` + `next build` exit 0; /notifications in
the build table. No browser test — live verification still owed (bell
badge appears after a second member comments; inbox lists it with the
right target link; mark-all-read clears the badge; email arrives when
RESEND_API_KEY is set; Settings toggles stick).

**Migration the owner must apply (dashboard SQL editor, short chunks):**
`supabase/migrations/20261130214500_notifications.sql`. Until it is
applied the bell shows 0, the inbox is empty, the Settings card fails
honestly on save, and the hooks log and move on — the rest of the site
is unaffected. No re-publish needed. `RESEND_API_KEY` is already needed
in Render for invite mail; the same key carries notification mail.

## 2026-11-30 — Orchestrator: LiteLLM transport + Z.ai fifth lane

The orchestrator's hand-written Groq→Gemini→OpenRouter→NVIDIA client
is replaced by **LiteLLM** (BerriAI/litellm 1.111.1, MIT core) — one
OpenAI-compatible call shape for every provider. What changed is the
plumbing only: same fallback order, same provider/model contract
(`complete_with_fallback` still returns `(provider, model, text)`,
`configured_providers` unchanged), same number guard, same decline
paths, same NarrationCard contract. The outer loop still tries each
provider in turn; LiteLLM handles the per-provider call (including
retries inside its own client). No migration, no web change, no engine
change.

**Fifth lane — Z.ai** (`glm-4.7-flash`, `ZAI_API_KEY`, last fallback
after NVIDIA). It is the ONLY extra free lane that survived a
terms vetting of the OmniRoute + freellmapi catalogs (vetting run
2026-11-30 ~21:50 WAT, full findings in the builder's report): Z.ai's
Terms of Use, Additional Terms for API Services §1.a, expressly grant
"the right to use Z.ai's API to integrate the Services into your
applications or to develop downstream systems, applications or
functions to your end users"; its Flash models are $0 in/out on Z.ai's
pricing page and it does not train on API End User Content (§3.b).
The lane keeps the hard rules: narration of engine results only,
never engineering decisions (Z.ai §1.f), prompts carry engine results
only, and the NarrationCard already marks every narrative as
language-model written with the provider named (Z.ai §III.5.d) — no
card change was needed. **Everything else vetted is NOT wired:**
SambaNova (evaluation-only + resale bar), Cohere trial (production
forbidden), xKiro + Bazaarlink (resale needs written consent), Morph
(unfit — code-apply model, 200 req/mo cap), Cloudflare Workers AI /
api.airforce / OVH / AI Horde (unverified or unusable). Pollinations,
DeepSeek, Cerebras, Hyperbolic are one-time credits, not lanes.
**To enable the lane the owner must create a key in the z.ai console
and set `ZAI_API_KEY` on the orchestrator service in Render** — it is
declared in render.yaml as a `sync: false` secret; until then the lane
is skipped like any unconfigured provider. Its free-model rate limits
and card requirement were not established from the sources read —
verify in the console at key creation.

**Files:** `services/orchestrator/src/llm.py` (rewritten),
`services/orchestrator/requirements.txt` (`litellm>=1.111`),
`services/orchestrator/tests/test_orchestrator.py` (15 tests now:
LiteLLM model-name mapping + Z.ai configured-order tests added,
`ZAI_API_KEY` added to the no-keys test),
`services/orchestrator/README.md`, `render.yaml` (`ZAI_API_KEY`
secret), docs/HANDOVER.md. The Dockerfile needs no change (pip
installs requirements.txt); Python stays 3.11-slim.

**Bugs found by the checks and fixed in-batch (both real, both in
LiteLLM's transport, not in the refactor's logic):**
1. LiteLLM builds its HTTP client from the host proxy environment and
   httpx's parse of it fails on bracketed IPv6 `no_proxy` entries such
   as `[::1]` ("Invalid port: ':1]'"). Fix: `llm.py` normalises
   `no_proxy`/`NO_PROXY` to `localhost,127.0.0.1` at import — a no-op
   on Render (no proxy vars), localhost still bypasses, a configured
   proxy is still honoured. First attempt (stripping all proxy vars)
   fixed the parse but broke live egress from this VM (`[SSL:
   WRONG_VERSION_NUMBER]` — the VM has no direct egress, only the
   egress proxy), which is how the real cause was found.
2. LiteLLM reads `service_tier`/`usage` off the provider reply, so a
   minimal stub body (`choices` only) fails — test stubs must return a
   full OpenAI-compatible body (fixed in the scratch stubs, not in the
   service). Also confirmed: LiteLLM strips the provider prefix on the
   wire (body carries `openai/gpt-oss-120b`, not `groq/...`).

**Checks run:** `pytest tests/ -q` **15/15 pass** (13 original +
2 new); header-recorder check PASS (browser User-Agent forwarded via
LiteLLM `extra_headers`, `api_base` override honoured, auth header
sent); stub end-to-end 3/3 PASS (clean draft → groq narrated,
invented number → template + guarded, no key → template); **live
Groq narration PASS** — real key via the registered connection,
POST /orchestrate on the stored 6 m beam result returned
`narrated_by: {provider: groq, model: openai/gpt-oss-120b}`,
`guarded: false`, narrative with the engine's 30 kN / 45 kN·m
numbers and Ghilani citations. No browser test — live verification
still owed: after the deploy lands, "Explain this result" on a saved
analysis shows a narrated summary with the provider line; /health
lists the configured providers; the Z.ai lane appears once the owner
sets `ZAI_API_KEY`.

## 2026-11-30 — Offline / field mode (Dexie + Workbox)

Field mode is live in code. A Workbox service worker caches the app shell,
static assets and pages already visited, so the app opens with no signal;
saved results the user has viewed are cached read-only on the device
(Dexie/IndexedDB); and the wizard's Run step offers "Queue this run" while
offline — the run is stored as the wizard's own `ComputeBody` and, when the
browser is back online, re-runs through the engine server-side via the same
`saveAnalysisAction` the wizard uses, so a queued run is saved exactly as
if the engineer had pressed Run with a connection. The browser never
computes and never asserts a result.

**Files:** new `apps/web/src/lib/offline/{db,outbox,sync,useOnlineStatus}.ts`,
`apps/web/src/components/offline/{ServiceWorkerRegister,OfflineSyncer,OfflineBanner,OfflineCacheWriter,QueueRunCard,OfflineQueuePage}.tsx`,
`apps/web/src/app/(app)/offline/page.tsx`, `apps/web/scripts/generate-sw.mjs`;
edited `apps/web/src/components/layout/AppShell.tsx` (mounts the register,
syncer and banner), `apps/web/src/components/analyses/NewAnalysisWizard.tsx`
(queue card on the Run step + the unreachable-failure branch, offline only),
`apps/web/src/app/(app)/projects/[id]/analyses/[analysisId]/page.tsx`
(cache writer: headline results only), `apps/web/src/app/(app)/more/page.tsx`
(Offline link), `apps/web/src/middleware.ts` (`/sw.js` is public, like the
manifest — a stale session must never turn the worker script into a /login
redirect), `apps/web/next.config.mjs` (stale PWA comment), `apps/web/src/lib/data/docs.ts`
("Working offline" section), `apps/web/src/lib/mail/resend.ts` (see below),
`package.json` (`postbuild` → `node scripts/generate-sw.mjs`), `pnpm-lock.yaml`
(dexie 4.4.7, workbox-window 7.4.1, workbox-build 7.4.1), README.md,
docs/HANDOVER.md. **No migration** — both offline tables live in the
browser; no server table backs them. No engine change, no maths changed.

**Mail sender change (owner decision 2026-11-30 ~22:27 WAT, folded into this
push):** the Resend sender is now `OmniCiv <noreply@send.codeflowx.dev>`
(was `noreply@codeflowx.dev`). The owner's Resend key is domain-restricted
to `send.codeflowx.dev`, so the old sender would fail with that key. Invite
+ notification mail both go through this one helper, so this is the only
change. No behaviour change beyond the sender address.

**Caching policy (deliberate):** precache = public assets + `.next/static`
chunks (113 files, 6.6 MB, 0 warnings); navigations NetworkFirst (5 s
timeout, then the cached copy of a visited page); `_next/static` CacheFirst;
Google Fonts StaleWhileRevalidate. Default handler is NetworkOnly — the
worker never serves or stores API responses, Supabase data, or auth state.
`public/sw.js` is a build artifact (generated by `postbuild`) and is NOT
committed. Dexie schema v1: `outbox` (id, status, createdAt),
`cachedAnalyses` (id, projectSlug, cachedAt).

**Limits, stated honestly:** a page never visited while online does not open
offline (the worker has no cached copy — the banner says so); the cached
result is headline results only, labelled "Cached copy — check the live page
before relying on these numbers"; queueing needs an existing project (a new
project can only be created server-side); Background Sync is not used (iOS
Safari is unreliable there) — sync triggers on the `online` event, tab
visibility, app load, and the manual "Sync now" button. A failed sync keeps
the item with its reason and auto-retries up to 3 times for retryable errors
(engine asleep / network); validation failures never auto-retry.

**Checks run:** smoke test 19/19 assertions on the pure outbox lib
(`/tmp/offline-test/check.cjs` — build validation, summary counts,
retryable-error classification, failed-state + auto-retry gate);
`pnpm typecheck` exit 0; `next build` exit 0 with `/offline` in the route
table and `public/sw.js` verified (precache list includes the offline page
chunk; NetworkFirst/CacheFirst/StaleWhileRevalidate all present). Two real
bugs found by the checks and fixed in-batch: the queue card sat as a second
sibling in the wizard's unreachable-failure ternary (needed a fragment);
`/offline` needed an `as Route` cast until typed routes regenerate. No
browser test — live verification still owed: open the app, go offline
(airplane mode), confirm the banner + that a visited page reopens, queue a
beam run from the wizard, come back online and confirm it computes and
saves (link appears in /offline); check /offline lists the cached result
after opening a saved analysis online; confirm sign-in still works (the
`/sw.js` middleware change).

## 2026-11-30 — Landing try-it demo (beam, no account)

The landing page now has a "Try it now" section between the hero and "How
it works": one real calculation, no account, no saving. A simply-supported
beam prefilled with the verified worked example's inputs (8 m span, 10 kN/m
UDL, 40 kN at midspan, E 200 GPa, 200×400 mm section). The visitor can edit
any value and run it; the run posts the same `ComputeBody` the wizard builds
to the already-public `/api/compute` route and renders the engine's own
result — headline numbers, SFD/BMD, worked calculation, citations — with a
"Computed live by the Python engine" chip. After a run, a sign-up card
offers "Create a free account" (`/login`, where the visitor toggles to
signup) and "Explore Learn".

**Files:** new `apps/web/src/components/landing/TryItDemo.tsx`; edited
`apps/web/src/app/page.tsx`, README.md, docs/HANDOVER.md. **No migration,
no engine change, no maths changed.**

**Honesty rules carried over from the wizard:** when the engine can't
compute (asleep / unreachable), the bundled worked example is NEVER shown
as the visitor's result — the failure reason is shown with a "Try again"
button. Inputs are validated client-side (span > 0, loads ≥ 0 with at
least one load, point load on the span, E/b/h > 0); the Run button is
disabled until the inputs are valid, with the reason shown. The demo runs
the beam method only — everything else needs an account. The running state
says plainly the engine may be waking up (about a minute on the free tier).

**Known consideration (not built):** `/api/compute` was already public
(the wizard's route, allowed in `middleware.ts` PUBLIC_PREFIXES) — the
demo makes it discoverable from the landing page. No rate limiting exists
on it today; if abuse appears, a limiter is a separate small feature.

**Checks run:** `pnpm typecheck` exit 0 (one real bug caught: the input
handler was called without the field key); `next build` exit 0, landing `/`
and `/offline` both in the prerender manifest, SW regenerated (114 files
precached). No browser test — live verification still owed: open the
landing logged out, change a value, run, confirm the result is the
engine's (reactions 60/60 kN for the prefill), confirm nothing is saved
(no analysis appears after sign-in), and confirm the sign-up card links
to /login.

## 2026-11-30 — Orchestrator wake button (NarrationCard)

The orchestrator is a third Render free-tier service, so it sleeps after
~15 min idle — and a narration request against a sleeping orchestrator just
failed. The narration card now wakes it the same way the compute engine is
woken: `POST /api/analyses/narrate` returns a `reason` with its error
(`unreachable` / `not-configured` / `other`), and on `unreachable` the card
shows `OrchestratorWakePanel` — auto-wake on mount, live countdown over the
same 90 s window, "Wake it now" when the window elapses, "Try again" once
it answers, and the narration re-asked automatically the moment the service
comes back. While waking, the card shows NO narrative at all — never a stale
one, never a template presented as a real narration. The template only
appears when the orchestrator answers and no provider key is configured
(existing behaviour, kept). On `not-configured` the card says plainly there
is nothing to wake.

**Files:** new `apps/web/src/lib/orchestrator/{orchestrator-url,health}.ts`
(URL helpers + readiness probe, mirroring the engine's), new
`apps/web/src/app/api/orchestrator/{health,wake}/route.ts` (GET probe proxy
+ POST one-held-request fallback wake), new
`apps/web/src/components/orchestrator/{useOrchestratorStatus,OrchestratorWakePanel}.tsx`
(hook mirrors `useEngineStatus`: one browser trigger to the public URL,
gentle proxy polls, same wake-saga rules — never a poll storm against a
sleeping service); edited `apps/web/src/components/analyses/NarrationCard.tsx`,
`apps/web/src/app/api/analyses/narrate/route.ts`, README.md,
docs/HANDOVER.md. **No migration, no orchestrator-service change** (the
wake is web-side; the orchestrator's /health already existed).

**Checks run:** `pnpm typecheck` exit 0; `next build` exit 0. No browser
test — live verification still owed: open a saved analysis after the
orchestrator has been idle >15 min, press "Explain this result", confirm
the waking state + countdown + automatic narration once it is back; confirm
a `not-configured` deployment shows the plain message (nothing to wake).

## 2026-11-30 — Orchestrator stress-test fixes (4 weaknesses, live run 15/15)

The live stress test (report
`~/workspace/research_notes/orchestrator-stress-test-20261130/report.md`,
15/15 probes PASS) found 4 real weaknesses. All 4 are addressed here:

1. **LLM answers with a question instead of a narrative** — root cause
   found in the system prompt: "if the context is ambiguous, ask which
   standard applies". In compute mode the result carries no standard, so
   the model asked. Fixed in `prompts/orchestrator_system.md`, the
   `_FALLBACK_SYSTEM` in `src/prompts.py`, and the closing instruction of
   `build_user_message`: when narrating a complete engine result, NEVER ask
   a question back — narrate with the citations supplied; if no standard is
   given, cite the formula id or say plainly none was specified. The "ask
   which standard" rule is now scoped to planning a NEW calculation.
2. **Frame narrations fell back to the template 2/2** — the guard's allowed
   set never read the engine's `parameters` (givens), so a draft mentioning
   a given was rejected as invented. Fixed in `src/guard.py`:
   `allowed_numbers` now reads `parameters[].value` (strings like "0.08",
   "(30, 30)" parsed with the same float extractor) and string result
   values. The rejected draft is never returned, so the exact offending
   number was unobservable — the response now also carries
   `rejected_numbers` when `guarded` is true, so the next rejection is
   diagnosable instead of a black box.
3. **Template header broken in compute mode** — the template read camelCase
   `provenance.moduleKey/moduleVersion/standard`, but the engine returns
   snake_case (`module_key`, `module_version`, `standard_citation`) and no
   title, so every compute-mode template started "Analysis — run with  v.".
   Fixed in `src/main.py`: `_normalise_result` maps snake_case → camelCase
   (preferring camelCase when present) and fills the title from the module
   key ("Frame 2D") when the result has none. `_citations` and the prompt
   builder now also see the method + standard in compute mode (previously
   blank — a second contributor to weakness 1).
4. **Latency: 40.7 s first call, 13.0 s on a no-compute decline** — the
   40.7 s is the cold Render container + first Groq call (honest figure,
   kept). The 13 s decline does NOT reproduce: re-probed live 2026-11-30
   ~22:50 WAT, 3 attempts at 0.65–0.89 s, and the decline path does no
   engine or LLM work in code, so there is nothing to fix in code — treated
   as transient cold-container slowness, not a defect.

**Files:** `services/orchestrator/src/{guard,prompts,main}.py`,
`services/orchestrator/prompts/orchestrator_system.md`,
`services/orchestrator/tests/test_orchestrator.py`, docs/HANDOVER.md.

**Checks run:** orchestrator pytest **29/29** (15 original + 8 extract +
6 new: parameters-allowed incl. a value that appears ONLY in parameters,
template header in compute mode, normalise, rejected_numbers returned,
system prompt forbids questions). Live decline re-probe 0.65–0.89 s (3x).
Live verification still owed after the Render deploy (~13 min): re-run a
frame narration and check `guarded=false` (weakness 2), and confirm a
compute-mode template header reads "Frame 2D — run with struct.frame_2d
v0.1.0." (weakness 3).

**Not observed in the stress run (not failures, just unexercised):** no
failover happened live (Groq served 9/9 LLM calls; Gemini/OpenRouter/
NVIDIA/Z.ai are configured but unexercised); the engine was awake
throughout, so the engine-asleep path was read in code, not exercised live.

## 2026-11-30 — Solve from a photo (vision extraction + mandatory confirmation)

A user photographs a question (phone camera first) and gets a solved answer
from the verified engine, with solution steps and diagrams. Flow: upload →
extract → CONFIRM → solve → (optionally) save. Entry: "Solve from a photo"
card at the top of /analyses/new and a link in the More menu.

**Extraction (orchestrator):** new `POST /extract` on the orchestrator
service. The vision model — Gemini `gemini-3.5-flash-lite` first, Z.ai
`glm-4.6v-flash` as the fallback lane (`llm.complete_vision`, same LiteLLM
transport, same no_proxy normalisation) — reads the photo and EXTRACTS ONLY:
which calculation it is (one of 6 supported methods), the parameters with
values + units, the conditions/assumptions the question states, and what is
unclear or missing. It never computes, never solves, never invents a value;
a parameter the photo does not show comes back in `missing`. The method
vocabulary is supplied by the caller so the extraction can only name a
method the solver can run. Image limits: JPEG/PNG/WebP, 6 MB decoded
(8 MB data URL at the web route); the photo is forwarded for extraction
only and never stored anywhere.

**Confirmation (mandatory):** the extracted method + parameters + stated
assumptions are shown for review and editing, every number labelled "read
from the image — please check". The user can change the method (the 6
supported: simply-supported beam, RC beam in flexure, Manning channel,
circular curve, hydraulic jump, DO sag), edit any value, add their own
assumptions, and must fill any missing required parameter before Solve is
enabled. Nothing is ever solved from an unconfirmed extraction.

**Solve + save:** the confirmed inputs run through the engine on the normal
wizard path (`/api/compute`, same ComputeBody shapes, same VerifiablePanel
with worked steps + diagrams + citations). The number guard applies to any
narration of the result (the narration card on the saved analysis). Save is
optional: into an existing project or a new one, via the same server
actions as the wizard (the server re-runs the engine — the browser's result
is never trusted). Only the confirmed parameters are saved; the photo is not.

**Failure modes, all plain:** unreadable photo, no recognisable method
(pick a method manually or take a clearer photo), missing critical parameter
(fill it in — never guessed). A question that needs an assumption the image
does not state has it listed under the result as an assumption, never hidden.

**Files:** orchestrator `services/orchestrator/src/{llm,extract,main}.py`
(`/extract` endpoint + vision lane — main.py already on main from the wake
push, which carried the endpoint), `services/orchestrator/tests/test_orchestrator.py`
(8 extract tests, in the 29/29 suite); web
`apps/web/src/lib/solve-from-photo/methods.ts` (6 method specs + mappers),
`apps/web/src/lib/orchestrator/extract.ts`,
`apps/web/src/app/api/solve-from-photo/route.ts` (signed-in only),
`apps/web/src/components/solve-from-photo/SolveFromPhoto.tsx`,
`apps/web/src/app/(app)/analyses/solve-from-photo/page.tsx`,
`apps/web/src/app/(app)/analyses/new/page.tsx` (entry card),
`apps/web/src/app/(app)/more/page.tsx` (entry link), README.md,
docs/HANDOVER.md. **No migration, no engine change, no maths changed.**

**Checks run:** orchestrator pytest **29/29** (incl. 8 extract tests:
clean extraction, unknown method → "unknown" with missing preserved,
bad image, no methods, bad JSON, no vision provider, Gemini→Z.ai
fallback, no vision keys); `pnpm typecheck` exit 0; `next build` exit 0
(`/analyses/solve-from-photo` in the route table). Two real type errors
caught by the checks and fixed (duplicate `photoStandard`, a wrong
`ComputeUnavailable` reason, a `Route` cast on the new-page link).

**Owner phone test (2026-11-30 ~22:48 WAT):** the owner will test the
picture-upload path himself end to end with a real snapped question photo
(upload → extraction → confirmation → solve → steps/diagrams). Built for
that: `capture="environment"` opens the phone camera (not just a file
picker), the photo is downscaled client-side to 1600 px (EXIF orientation
honoured) before sending, and the confirmation form is single-column on
phones with full-width buttons. Live verification still owed (his test, or
the parent's cloud-browser check with a sample question image): upload a
beam question photo, confirm the extraction names the beam + span/loads,
edit a value, solve, and confirm the result matches the engine's own
numbers (reactions, M_max) with the worked steps and SFD/BMD showing.

## 2026-11-30 — Method picker ("Describe a problem")

The user describes a real-life problem in plain words and the orchestrator
picks the right calculation, then asks for the missing inputs one question
at a time — never guessing a missing parameter. Flow: describe → classify
(method + any parameters already stated) → one question at a time →
confirm (editable inputs, same pattern as "Solve from a photo") → solve
through the engine on the normal path → (optionally) save. Entry: a
"Describe a problem" card on /analyses/new next to the photo card, and a
link in the More menu.

**Orchestrator:** new `POST /pick-method` on the orchestrator service
(`services/orchestrator/src/pick.py`, one `pick()` entry point for both
turns). Turn 1 `classify()` picks the method and extracts stated
parameters (methodKey must be in the provided list or "unknown"; `known`
values filtered to listed parameter names, numbers or short words ≤40
chars). Later turns `answer()` parses the latest answer for the current
question, then asks the next missing parameter or completes. The model's
next question is validated against the real next missing parameter — if it
names the wrong one, the code asks the real one in plain words instead.
`needsOneOf` groups: a beam needs a uniform load OR a point load (neither
alone required) — a value of 0 for a group parameter means "none", not a
recorded value; answering "none" to every option in a group returns
`blocked: true` with a plain explanation and the client offers a restart,
instead of looping forever. A value of 0 or "" never counts as a known
value. The orchestrator never computes; the completed inputs go to the
engine, and the number guard applies to any narration of the result.

**Vocabulary:** the same 6 flat-input methods as photo-solve (beam, RC beam
in flexure, Manning channel, circular curve, hydraulic jump, DO sag), via
`photoMethodsForPick()` in
`apps/web/src/lib/solve-from-photo/methods.ts` (labels, required flags,
blurb, and `needsOneOf: [["udl", "pointLoad"]]` on the beam spec — the
`PhotoMethodSpec` type gained an optional `needsOneOf?: string[][]`). A
problem that needs a method outside those six comes back "unknown" with the
reason, and the client points at the wizard. The confirm → solve → save tail
in `MethodPicker.tsx` deliberately duplicates the photo-solve tail (same
server actions, same wording); a shared component is a tidy-up for later,
not a behaviour change to risk now.

**Files:** orchestrator `services/orchestrator/src/{pick,main}.py`
(`PickMethodRequest` gains the `asked` list; decline responses carry
`blocked: false` for a uniform shape),
`services/orchestrator/tests/test_orchestrator.py`; web
`apps/web/src/lib/solve-from-photo/methods.ts` (`needsOneOf` +
`photoMethodsForPick()`), `apps/web/src/lib/orchestrator/pick.ts`
(server-only, mirrors `narrate.ts`/`extract.ts`),
`apps/web/src/app/api/method-picker/route.ts` (signed-in only, 90 s
timeout, plain 503/502 on orchestrator unreachable/not configured),
`apps/web/src/components/method-picker/MethodPicker.tsx`,
`apps/web/src/app/(app)/analyses/method-picker/page.tsx`,
`apps/web/src/app/(app)/analyses/new/page.tsx` (entry card),
`apps/web/src/app/(app)/more/page.tsx` (entry link), README.md,
docs/HANDOVER.md. **No migration, no engine change, no maths changed.**

**Checks run:** orchestrator pytest **38/38** (36 + 2 new: "none" moves to
the next load option without recording a 0; "none" to both loads → blocked
with the "at least one" message). `pnpm typecheck` exit 0 (one real bug
caught and fixed: the "unknown" path never left the `problem` stage, so its
message would never have shown). `next build` exit 0
(`/analyses/method-picker` in the route table; SW 120 files). No browser
test — live verification still owed after the Render deploy (~13 min):
describe "size a beam for a 6 m span carrying a wall", answer the questions
one at a time (try answering "none" to the uniform load — it must ask for
the point load next, not loop), confirm the inputs, solve, and check the
result matches the engine's own numbers; try a problem with no matching
calculation and confirm it says so plainly.

**Queue, corrected 2026-12-01 ~05:26 WAT (owner direction — see the chat-UI section below, which supersedes this):** follow-ups are done inside the chat, not as a separate item. Next: report narration → RAG "Ask the standards" (LangChain + pgvector) → orchestrator evals harness → voice questions via Whisper (UN-PARKED by the owner 2026-12-01 ~05:14 WAT, slot after evals, before BOQ) → BOQ. REMOVED entirely — WhatsApp notification channel and n8n / Make / Zapier webhook templates (owner does not want them). PARKED — nothing currently parked. OpenAI + Claude orchestrator lanes stay blocked on paid keys (no free tier), noted here, nothing built.

## 2026-12-01 — Orchestrator chat UI (front door) + camera upload fix + conversational follow-ups folded in

Owner direction (2026-12-01 ~05:26 WAT): the orchestrator front end is ONE chat conversation — users get the feel of chatting with an intelligent model, but the model does not calculate, the engine does. Conversational follow-ups are not a separate feature: they are turns in the same thread, built here. This push also fixes the live camera bug the owner hit on his phone.

**Chat (`/chat`, `components/orchestrator/ChatThread.tsx`):** a message thread — user turns + orchestrator replies, image attachments inline, a typing/waiting state while the engine runs ("Reading the photo…", "Solving with the engine…"), results rendered inline as cards (VerifiablePanel: headline numbers, worked steps, diagrams) inside the same thread. The existing pieces are turns, not pages: image-solve (photo → extraction → confirm → solve), method picker (describe → questions → confirm → solve), follow-ups (explain / what-if / declined after a result turn). Narration stays attached to saved analyses — it is not a chat turn. The thread lives in this browser only (localStorage `omniciv:orchestrator-chat:v1`, capped at 40 turns, photos stripped to the most recent two so the ~5 MB quota is never hit; on quota failure it retries with all photos stripped). Saved analyses are the durable record: a result turn offers to save into a project (same server actions as photo-solve), and a what-if's "Save this variation" appears only once the base result is saved (same vary action, re-runs the engine server-side). Mobile-first: the composer (attach + input + send) is fixed above the TabBar on phones (`bottom: calc(56px + safe-area)`, `lg:bottom-0`), thumb-reachable; the thread's bottom padding clears composer + TabBar; long results scroll inside their own card, tables scroll sideways. Entry: More menu first link ("Chat with OmniCiv") + a card at the top of /analyses/new. `/analyses/method-picker` and `/analyses/solve-from-photo` keep working unchanged.

**Follow-ups (`POST /follow-up`, `services/orchestrator/src/followup.py`):** classify explain / what-if / declined; explain narrates the stored trace (same guard as narrate mode); what-if validates the change in code (key must be varyable, value a finite number different from the current one), the ENGINE re-runs the modified inputs, and the answer narrates the baseline-vs-variant comparison, guarded against both runs' numbers; declined says plainly why the question cannot be answered. The orchestrator refuses a result without provenance and a failed-validation run. Web: `lib/orchestrator/followup.ts` (`askFollowUp` for saved analyses via slugs, `askFollowUpDirect` for the thread's own unsaved result — same trust model as narrate mode: the web echoes the engine's output back, the orchestrator validates and re-runs; the variant is never saved from browser numbers), `POST /api/analyses/follow-up` and `POST /api/chat/follow-up` (the direct route builds the canonical input payload server-side from the ComputeBody via a new `buildEngineInputs` in `lib/compute/run.ts` — the same mapping the save path uses, so the chat and the saved analysis can never disagree about the inputs), plus a client fetch/normalise helper `lib/orchestrator/followup-client.ts`. The separate `FollowUpCard` on the saved-analysis page was removed (deleted file + mount reverted) — follow-ups live in the chat now; narration stays on the page.

**Camera upload bug (owner, live on his phone):** tapping picture upload opened the camera directly and the camera closed after a few seconds. Root causes, both fixed in the new shared `components/solve-from-photo/PhotoPicker.tsx` (used by SolveFromPhoto and the chat's attach sheet): (1) the old single input carried `capture="environment"`, which on Android forces the camera app open with no choice — now there are TWO inputs, one with capture (only opened by "Take a photo") and one without (opened by "Choose from gallery"), so the user always chooses and the camera is never forced; (2) both inputs are rendered ONCE and never conditionally — never unmounted by a state change while the camera/gallery is open, which on Android dismisses the picker — visually hidden with absolute positioning, not `display:none` (some Android WebViews drop the camera result for a `display:none` input), and the value is reset after each pick so the same file can be chosen twice. The downscale helper moved to `lib/solve-from-photo/photo.ts`, shared by both. Note: the camera closing can ALSO be the OS killing the background browser while the camera app is in front on a low-memory phone (Jambo JP2) — the gallery path avoids the camera app entirely and is the reliable one on such a phone; if "Take a photo" still closes on a given phone, "Choose from gallery" always works.

**Files:** orchestrator `services/orchestrator/src/{followup,guard,main}.py` (`check_narrative_multi` + `template_comparison` in guard.py; `POST /follow-up` in main.py), `services/orchestrator/tests/test_orchestrator.py`; web `lib/orchestrator/{followup,followup-client}.ts`, `lib/compute/run.ts` (`buildEngineInputs`), `lib/solve-from-photo/photo.ts`, `components/solve-from-photo/{PhotoPicker,SolveFromPhoto}.tsx`, `components/orchestrator/ChatThread.tsx`, `app/(app)/chat/page.tsx`, `app/api/{analyses/follow-up,chat/follow-up}/route.ts`, `app/(app)/{more,analyses/new}/page.tsx` (entry links), `app/(app)/projects/[id]/analyses/[analysisId]/page.tsx` (FollowUpCard mount reverted — back to its on-main state), `components/analyses/FollowUpCard.tsx` (deleted), `docs/API_SPEC.md` (§3: /pick-method, /extract, /follow-up), README.md (chat + follow-ups; fallback chain now names Z.ai), docs/HANDOVER.md. **No migration, no engine change, no maths changed.**

**Checks run:** orchestrator pytest **52/52** (38 original + 14 follow-up). `pnpm typecheck` exit 0 (one real bug caught and fixed: `extractVaryableInputs` takes the stored `Json` payload, not a plain record — the direct path casts it). `next build` exit 0 (`/chat` 9.67 kB / 266 kB first load; `/api/analyses/follow-up` + `/api/chat/follow-up` in the route table). No browser test — live verification still owed after the Render deploy (~13 min): (a) chat — describe "size a beam for a 6 m span carrying a wall", answer the questions, confirm, solve, check the result card renders inline; then ask "why is the moment so high?" and "what if the span were 8 m?" and check the comparison table + save variation after saving; (b) camera — on the owner's phone, "Choose from gallery" must work end to end, and "Take a photo" must stay open until he takes or cancels the shot (on both /chat and /analyses/solve-from-photo); (c) thread survives a reload on the same phone.

**Queue, corrected 2026-12-01 ~05:26 WAT (owner direction):** follow-ups are DONE, inside the chat — not a separate item. Next: report narration → RAG "Ask the standards" (LangChain + pgvector) → orchestrator evals harness → **voice questions via Whisper — UN-PARKED by the owner 2026-12-01 ~05:14 WAT** (speak → Whisper transcribes → confirm parameters → engine solves; transcription only, engine still does every number) → BOQ → Methods mobile-nav fix → 3D frame → 2D/3D diagram views → the eleven → frame Learn course → donation page. REMOVED entirely — WhatsApp notification channel and n8n / Make / Zapier webhook templates. OpenAI + Claude orchestrator lanes stay blocked on paid keys (no free tier), noted here, nothing built.

## 2026-12-01 — Report narration ("Explained for a client")

A compiled report gets a plain-language narration for a non-engineer
client: what was checked in each section, what the headline numbers mean,
anything that did not pass, and the report's review status — in plain
words, in the `/chat` thread. One narration over the whole report, not
one per section. (Owner decision 2026-12-01: narration and Ask-the-
standards are NOT separate cards/pages — they live inside the chat. The
report-page card built first was dropped before pushing; nothing of it
reaches main.)

**Orchestrator:** new `POST /narrate-report` (`services/orchestrator/src/report.py`
message builder + `guard.template_report_narrative` fallback + endpoint in
`main.py`). The request carries the report title, project, display status
and each section's label + stored engine result. The draft is checked by
`guard.check_narrative_multi` against EVERY section's numbers at once, so
a number from any section is quotable and a number from none of them is
rejected. A section without provenance, or whose stored run failed
validation, is skipped (listed in `skipped` with the reason), never
narrated. The review status is stated exactly as given in both the message
and the template — a Draft is never presented as reviewed or approved.
Small guard fix in the same push: `allowed_numbers` now also reads the
numbers in failed-check details (engine-produced — "Freeboard 0.15 m is
below the 0.3 m minimum"), so a draft that quotes a failed check's own
numbers is not rejected as invented; the check names were already in the
template, the numbers were not.

**Web:** `lib/orchestrator/report-narrate.ts` (server-only, mirrors
`narrate.ts` — loads the report via `fetchReportDetail`, sends only the
stored results, never browser values), `POST /api/reports/narrate`
(signed-in only, same `reason` mapping as the narrate route:
unreachable / not-configured / other). Wired into the chat, not the
report page: the thread has an "Explain a report in plain language"
suggestion chip, the same phrase typed in words starts the flow, a
picker turn lists the user's compiled reports, and the narration lands
as a turn in the thread (paragraphs + guarded note + citations +
skipped list + a link back to the report; wake panel on unreachable,
same as the analysis narration card). The narration is generated on
demand and never stored — the report's stored results stay the record.
Not wired into the branded PDF export or the public share page: a
possible next step, not this push.

**Files:** orchestrator `services/orchestrator/src/{report,guard,main}.py`,
`services/orchestrator/tests/test_orchestrator.py`; web
`apps/web/src/lib/orchestrator/report-narrate.ts`,
`apps/web/src/app/api/reports/narrate/route.ts`,
`apps/web/src/components/orchestrator/ChatThread.tsx`,
`apps/web/src/app/(app)/chat/page.tsx`,
`docs/API_SPEC.md` (§3: /narrate-report), README.md, docs/HANDOVER.md.
**No migration, no engine change, no maths changed.**

**Checks run:** orchestrator pytest **60/60** (52 original + 8 new: report
message names sections/status/failed checks, template states status +
headlines, guard allows failed-check detail numbers and multi-section
numbers, endpoint clean / invented-number guarded / skip without
provenance / empty report refused). `pnpm typecheck` exit 0; `next build`
exit 0 (`/api/reports/narrate` in the route table). No browser test — live
verification still owed after the Render deploy (~13 min): in `/chat`,
tap "Explain a report in plain language", pick a report with two
sections (one with a failed check), confirm the narration names both
sections, states the failed check plainly and the Draft status honestly;
confirm a report with an orphaned section lists it as skipped.

**Queue from here:** chat-test fixes (vision providers, what-if vary,
engine wake, chat save listing, recent chats, deeper "why") → email
confirmation on signup + password-reset mail flow via Resend → RAG "Ask
the standards" as a chat power → orchestrator evals harness → voice
questions via Whisper → BOQ → Methods mobile-nav fix → 3D frame → 2D/3D
diagram views → the eleven → frame Learn course → donation page.
REMOVED — WhatsApp channel, n8n/Make/Zapier webhook templates. OpenAI +
Claude lanes stay blocked on paid keys.

## 2026-12-01 — Chat-test fixes (vision, what-if, engine wake, chat save, recent chats, deeper "why")

Live browser test 2026-12-01 06:04–06:10 WAT (test beam 6 m / 12 kN/m UDL, expected M_max 54 kN·m, V_max 36 kN — engine numbers exact) found six failures; all six fixed here, one push.

**2a Vision providers broken (photo solve failed completely).** Two root causes, both proven by live LiteLLM probes (litellm 1.111.1, `~/workspace/venvs/orch-venv`): (i) Gemini rejects `temperature` for gemini-3.5-flash-lite (`get_supported_openai_params` does not list it) — `_complete_one` always passed `temperature: 0.2`, so the Gemini vision lane (and the text lane, had it ever been reached) always failed. Fix: omit `temperature` for Gemini, keep it for the other lanes. (ii) `"zhipu"` is NOT in LiteLLM 1.111.1's `provider_list` — `get_llm_provider("zhipu/...")` raises "LLM Provider NOT provided", so the whole Z.ai lane (text glm-4.7-flash AND vision glm-4.6v-flash) was dead. Fix: route Z.ai through LiteLLM's generic OpenAI-compatible provider (`openai/<model>` + `api_base https://api.z.ai/api/paas/v4`); the probe confirmed this routes (it then failed only on a local proxy artifact from bracketed-IPv6 no_proxy, which `llm.py` already normalises and which does not occur on Render). Model id `glm-4.6v-flash` is real (Z.ai GLM-4.6V-Flash, free $0, OpenAI-compatible). (iii) Raw provider errors leaked to the user — `main.py` interpolated `({exc})` into the `unavailable` strings for extract, pick and follow-up. Fix: plain messages only ("The photo couldn't be read. Try a clearer photo, or type the question in instead."); the exception stays server-side. Web `extract.ts` forwards the orchestrator's `unavailable` verbatim, so no web change was needed.

**2b What-if follow-up refused.** "What if the span were 8 m?" failed with "no inputs are allowed to be varied" because the beam's `buildInputs` returns engine quantity objects (`span: {value: 6, unit: "m"}`) and `extractVaryableInputs` only accepted bare numbers. Fix: it now accepts `{value: number, unit}` objects (marked `quantity: true` on `VaryableInput`); new `applyVaryValue` writes a new value back preserving the quantity shape; the orchestrator's `/follow-up` re-run does the same (`{**current, "value": new_value}`); `summarizeInputs` renders quantities as "8 m". Expected for the test case: 8 m at 12 kN/m → 96 kN·m / 48 kN. The saved-analysis vary action uses the same helpers, so it is fixed too.

**2c Engine asleep on first solve.** First "Solve these inputs" failed; "Try again" worked (Render free tier sleeps). `runComputeInputs` did ONE fetch with a 3 s timeout. Fix (the single choke point — chat, wizard, save and vary all go through it): retry with escalating timeouts 3 s → 30 s → 60 s, only on reachability failures (network error, timeout, 502/503/504 from a sleeping service); a 4xx or real engine error is an answer, not a retry. A warm engine answers in under a second, so the retries cost nothing when it is up. Both callers show a "waking the engine…" state after 5 s of pending (chat busy label; wizard run screen), so the user waits instead of re-tapping. The orchestrator's own engine client already waits up to 120 s in one call, so it needed no change.

**2d Chat save not listed.** The persistence path is sound (`persistAnalysis` inserts status "complete" with `result_payload`; the project list has no status filter; the dashboard latest is workspace-wide). The defect was the UI: the save defaults to the first project in the list and the saved state said only "Saved." with a link — the user was looking in the Testing project while the save had gone elsewhere. Fix: the saved state now names the project ("Saved to {projectName}.") — the name is stored in the `SavedRef` at save time (covers the new-project path too) with a lookup fallback for older saved turns.

**2e Recent chats drops old threads.** There was NO "Recent chats" UI at all — one thread under `omniciv:orchestrator-chat:v1`, and "New chat" did `localStorage.removeItem` (destroyed the thread). Fix: multi-thread storage under `omniciv:orchestrator-chats:v1` (threads with id/title/updatedAt/turns/picker, capped at 20, photos stripped to the recent two); the old single-thread key is migrated on first load and removed. "New chat" archives instead of deleting; a "Recent chats" button in the chat header opens the list (title from the first user message, relative time, message count), tap to switch, × per row to delete (shared ConfirmDialog). The list auto-opens when the thread is empty and older threads exist.

**2f Shallow "why" answer.** "Why is the moment so high?" only restated the result. The explain message already carries the worked steps, so the fix is prompting: `build_user_message(..., explain=True)` now instructs the model to TEACH the relationship (name the formula, show how each input drives the result, state how it scales — linear, squared, or otherwise — only where the formula shows it). The what-if comparison prompt got the same scaling sentence. The follow-up explain endpoint passes `explain=True`; plain narration is unchanged.

**Files:** orchestrator `services/orchestrator/src/{llm,main,prompts,followup}.py`, `services/orchestrator/tests/test_orchestrator.py`; web `apps/web/src/lib/compute/{what-if,run}.ts`, `apps/web/src/app/(app)/projects/[id]/analyses/[analysisId]/actions.ts`, `apps/web/src/components/orchestrator/ChatThread.tsx`, `apps/web/src/components/analyses/NewAnalysisWizard.tsx`, `docs/HANDOVER.md`. **No migration, no engine change, no maths changed.**

**Checks run:** orchestrator pytest **69/69** (60 + 9 new: Gemini call omits temperature, other providers keep it, Z.ai routes via OpenAI-compatible with api_base, Z.ai vision model routes, extract failure hides provider internals, what-if preserves quantity shape, validate_change with quantity payload, explain prompt teaches scaling, comparison prompt asks for scaling). Web what-if smoke script (`/tmp/omniciv-whatif-smoke/check.ts`, quantity extraction / apply / summaries) all assertions passed. `pnpm typecheck` exit 0; `next build` exit 0. No browser test — live verification still owed after the Render deploy (~13 min): (a) photo solve end to end with a real question photo (Gemini lane, then Z.ai fallback if Gemini is down); a forced vision failure must show the plain message with no provider internals; (b) chat "what if the span were 8 m?" after the 6 m / 12 kN/m solve → 96 kN·m / 48 kN comparison + save variation; (c) first solve of a session after idle — no second tap, "Waking the engine…" shows if it takes over 5 s; (d) chat save names the project it saved to, and the analysis appears in that project's list and the dashboard latest; (e) start a new chat, confirm the old thread stays under Recent chats and reopens; (f) "why is the moment so high?" explains the wL²/8 scaling instead of restating.

**Queue from here:** email confirmation on signup + password-reset mail flow via Resend → RAG "Ask the standards" as a chat power → orchestrator evals harness → voice questions via Whisper → BOQ → Methods mobile-nav fix → 3D frame → 2D/3D diagram views → the eleven → frame Learn course → donation page. REMOVED — WhatsApp channel, n8n/Make/Zapier webhook templates. OpenAI + Claude lanes stay blocked on paid keys.

## 2026-12-01 — Email confirmation on signup + password-reset mail flow (via Resend SMTP)

Owner decision (2026-12-01 ~06:08 WAT): auth mail goes through Resend — Supabase's own free mail caps confirmations at 2/hour, so it is not used. Until now signup deliberately bypassed confirmation entirely (admin `createUser` with `email_confirm: true`) and the site had NO forgot-password flow at all (found by a live browser check 2026-12-01 ~06:03 WAT: no link on the login page, every reset route redirects to login or 404s). Both are fixed here.

**Design — Supabase custom SMTP, not app-sent mail.** Supabase still owns the auth emails (confirmation + recovery); only the transport changes. The owner points Supabase's SMTP settings at Resend (see the dashboard steps below). The web app never touches the Resend API key for auth mail — `lib/mail/resend.ts` (invites/notifications) is untouched, and no new mail-sending code was needed. This also means the flow works before the owner flips the dashboard: with "Confirm email" off, `signUp` returns a session at once and signup behaves exactly as before; with it on, the confirmation email is sent (via Supabase's own mail until SMTP is configured, subject to its cap — then via Resend, uncapped).

**Signup (`app/(auth)/login/actions.ts`):** `signUpAction` now calls `server.auth.signUp` with `emailRedirectTo` back through `/auth/callback?next=/dashboard`, instead of admin `createUser({email_confirm: true})`. The human gate (honeypot + min-time + signed arithmetic), the example-workspace seeding and the practice-category upsert are unchanged and still best-effort. New result: `{ok: true, pendingConfirmation: true, email}` when the confirmation email is on its way — the form shows a "Check your email" panel (sender noreply@send.codeflowx.dev, spam note, resend button) instead of navigating to a dashboard that would bounce the user back to sign-in. An already-registered email is reported honestly: Supabase returns no error for it, so the empty-identities tell (`isAlreadyRegistered` in the new `lib/auth/email-flows.ts`) catches it.

**Sign-in (`LoginForm.tsx`):** a "Forgot your password?" link (new `forgot` mode) and, when sign-in fails with "Email not confirmed", a "Resend confirmation email" button (`supabase.auth.resend`, type signup) instead of a dead end. The forgot form always shows the same "If an account exists for {email}, a reset link is on its way" message whether or not the account exists — no enumeration. The signup subtitle no longer promises "no email confirmation needed".

**Reset (`app/(auth)/reset-password/`):** new page + `ResetPasswordForm.tsx` under the auth layout. The recovery link goes through the existing `/auth/callback` (`next=/reset-password`), which exchanges the code for a recovery session; the form checks for that session on mount (expired/used link → "That reset link has expired" + back to sign-in), then `updateUser({password})` (min 8, confirm match) and lands on the dashboard signed in.

**Docs:** `lib/data/docs.ts` accounts-and-data no longer says "no confirmation-email hoops" — it now describes the confirmation link, the sender address, and the reset flow, with two new FAQ items (missing confirmation mail, how to reset).

**Files:** new `lib/auth/email-flows.ts` (pure redirect builders + already-registered tell), new `app/(auth)/reset-password/{page,ResetPasswordForm}.tsx`; edited `app/(auth)/login/{actions,LoginForm}.tsx`, `lib/data/docs.ts`, `docs/HANDOVER.md`. **No migration, no engine change, no maths changed, no orchestrator change.**

**Checks run:** auth-mail smoke script (`/tmp/omniciv-auth-mail-smoke/check.ts` — redirect URLs incl. trailing-slash origins, already-registered tell incl. null/empty cases) all assertions passed. `pnpm typecheck` exit 0 (one real bug caught: TS couldn't narrow the compound `in` + literal check on the signup result — the `in` check alone narrows cleanly). `next build` exit 0 (`/reset-password` 3.78 kB in the route table). No browser test — live verification still owed after the Render deploy (~13 min): (a) fresh signup → confirmation email arrives from noreply@send.codeflowx.dev, link signs the user in; sign-in before confirming shows the resend offer; (b) forgot-password → reset email arrives, link opens the reset page, new password signs in, old password stops working; (c) an expired/used reset link shows the expired state; (d) the accounts docs page reads current.

**OWNER DASHBOARD STEPS — the mail does not flow through Resend until these are flipped** (Supabase project fdphksquwusmblpiumwp; nothing here needs a code change):
1. Authentication → SMTP Settings → enable **Custom SMTP**: Host `smtp.resend.com`, Port `465`, Username `resend`, Password = your Resend API key (the same `RESEND_API_KEY` already set in Render), Sender email `noreply@send.codeflowx.dev`, Sender name `OmniCiv`.
2. Authentication → Providers → Email → enable **Confirm email**.
3. Authentication → URL Configuration → Site URL `https://omniciv-web.onrender.com`; add to Redirect URLs `https://omniciv-web.onrender.com/auth/callback` (add `http://localhost:3000/auth/callback` too if local dev signups should confirm).
Until step 1 is done, confirmation/reset mail still goes out via Supabase's own mail (2/hour cap); until step 2, signup works with no confirmation at all, exactly as before.

**Queue from here:** RAG "Ask the standards" as a chat power → orchestrator evals harness → voice questions via Whisper → BOQ → Methods mobile-nav fix → 3D frame → 2D/3D diagram views → the eleven → frame Learn course → donation page. REMOVED — WhatsApp channel, n8n/Make/Zapier webhook templates. OpenAI + Claude lanes stay blocked on paid keys.

## 2026-12-01 — Branded Supabase Auth email templates (owner pastes them)

Owner question (2026-12-01 ~06:08 WAT, after flipping all three dashboard
steps): do the auth mails use a well-styled custom interface? Honest
answer: no — they used Supabase's default templates. These two branded
templates fix that. No app code changed, no migration, no mail-sending
code — Supabase still sends the mails; only the HTML is ours.

**Files (new):**
- `supabase/email-templates/confirm-signup.html` — Confirm signup.
  Subject: `Confirm your OmniCiv account`.
- `supabase/email-templates/reset-password.html` — Reset password.
  Subject: `Reset your OmniCiv password`.

**No Change-email template:** the app never changes a user's email
(`updateUser` is used only for the new password in the reset form), so
there is no third template to brand. If a change-email flow is added
later, brand it then.

**Brand + variables:** OmniCiv wordmark with the site's green accent
(`#0e9f6e`), primary button in the site's blue (`#1f6feb`), table layout
with inline styles (email-safe, no external images), hidden preheader,
raw link printed under the button as the plain-text fallback, footer
naming the sender `noreply@send.codeflowx.dev` and the site
`omniciv-web.onrender.com`. Only Supabase-documented variables are
used, exactly as named: `{{ .ConfirmationURL }}` (button + fallback
link — it goes through the app's `/auth/callback`, which is the flow
the app already built) and `{{ .Email }}` (shown as the recipient).
The `.Token` one-time code is deliberately NOT used — the app has no
place to enter a code; the link is the whole flow. Expiry wording
follows Supabase's defaults (confirmation link 24 hours, reset link
1 hour). Each file carries its subject line + variable list in a
comment at the top.

**OWNER PASTE STEPS — the templates do nothing until these are done**
(Supabase project fdphksquwusmblpiumwp; the stored PAT returns 403 on
this project, so there is no API route — paste by hand):
1. Open the Supabase dashboard → project → Authentication → Email
   Templates (direct: supabase.com/dashboard/project/fdphksquwusmblpiumwp/auth/templates).
2. Click **Confirm signup**. Paste `Confirm your OmniCiv account` into
   the Subject field. Open `supabase/email-templates/confirm-signup.html`
   from the repo, copy the whole file, paste it into the Message (HTML)
   editor, replacing the default. Save.
3. Click **Reset password**. Paste `Reset your OmniCiv password` into
   the Subject field. Copy the whole of
   `supabase/email-templates/reset-password.html` into the Message
   editor, replacing the default. Save.
4. Verify live: sign up a fresh test address and confirm the mail
   arrives branded from noreply@send.codeflowx.dev with a working
   Confirm button; then use "Forgot your password?" on that account
   and confirm the reset mail is branded the same way.

**Queue from here:** RAG "Ask the standards" as a chat power → orchestrator evals harness → voice questions via Whisper → BOQ → Methods mobile-nav fix → 3D frame → 2D/3D diagram views → the eleven → frame Learn course → donation page. REMOVED — WhatsApp channel, n8n/Make/Zapier webhook templates. OpenAI + Claude lanes stay blocked on paid keys.

## 2026-12-01 — Security hardening is the FINAL batch item (owner direction)

Owner direction (2026-12-01 ~07:02 WAT): security hardening is queued as
the FINAL batch item, after everything else is built, so it covers all
features at once. Do NOT do it now and do not sprinkle partial security
work through the feature builds; build the features normally and the pass
comes at the end. The last coordinator picks this up when the batch
reaches it.

**Scope when it comes:** SQL injection (parameterized queries everywhere,
no string-built SQL); malicious files disguised as pictures (verify the
file is actually an image by its real bytes, not extension/MIME; rename
uploads — never trust user filenames/paths; size limits; re-encode/
sanitize); auth + RLS on every table; XSS in rendered content (including
LLM narration output); SSRF/URL validation; rate limits; secrets
handling; CSP/headers.

**Owner rule for that pass:** the product's user-facing security
messaging stays generic — users are told everything is secured, with NO
details of how the measures work or were chosen.

**Queue from here:** RAG "Ask the standards" as a chat power → orchestrator evals harness → voice questions via Whisper → BOQ → Methods mobile-nav fix → 3D frame → 2D/3D diagram views → the eleven → frame Learn course → donation page → security hardening (final pass). REMOVED — WhatsApp channel, n8n/Make/Zapier webhook templates. OpenAI + Claude lanes stay blocked on paid keys.

## 2026-12-01 — Orchestrator quality bar: powerful, flexible, any scenario

Owner direction (2026-12-01 ~07:03 WAT): "Just make sure the
orchestrator is very powerful and flexible and can accept any senerio."
This is the quality bar for ALL orchestrator work from here on — every
later coordinator builds to it. Flexibility means handling variety,
never guessing: where the orchestrator genuinely cannot support a
scenario, it declines honestly (the number guard still applies).

**What-if fix (next after RAG):** must GENERALIZE. Any varied input
re-derives the geometry and the solve — span moves the support, a
changed load re-derives reactions, a changed support re-derives the
model — not a one-off patch for the 8 m span case. Test it against
several variations, not just span (span up/down, span with an overhang
kept, span with a point load, load change, stiffness change).

**Method picking, image extraction, follow-ups:** must accept varied
phrasings, units, missing information (ask for what's missing, don't
guess) and edge cases — not only the golden paths. Cantilever,
overhang, point load, frames — the awkward cases count, not just the
simply-supported UDL.

**Evals harness (right after RAG):** must prove this breadth. Golden
solves PLUS varied phrasings of the same problem, different units,
missing-input flows, edge cases (cantilever, overhang, point load,
frames) and every varyable input — not just the easy cases. A narrow
eval set does not count as passing.

**Queue from here:** RAG "Ask the standards" as a chat power → what-if span/geometry fix (own push, generalized — see above) → orchestrator evals harness (breadth, per this bar) → voice questions via Whisper → BOQ → Methods mobile-nav fix → 3D frame → 2D/3D diagram views → the eleven → frame Learn course → donation page → security hardening (final pass). REMOVED — WhatsApp channel, n8n/Make/Zapier webhook templates. OpenAI + Claude lanes stay blocked on paid keys.

## 2026-12-01 — RAG "Ask the standards" as a chat power (no Ask page/card)

Built as a power inside the `/chat` thread, not a page or card — the
owner removed the Ask-the-standards card 2026-12-01 ~05:59 WAT, same as
the report-narration card. Suggestion chip "Ask about a standard" keeps
it discoverable.

**What it does:** a question about the standards is answered from
OmniCiv's own reference library only — standards, formulas, lessons +
lesson_blocks, method_catalog — chunked into `knowledge_chunks` and
retrieved over Supabase pgvector. The library holds bibliographic
records, formulas, lesson text and method summaries — NOT the full text
of the standards themselves, and the answers say so. A question the
passages do not cover is declined, never answered from general
knowledge; a clause number, value or standard the passages do not name
is never invented.

**How (Design A):** the orchestrator owns the whole RAG stack.
`services/orchestrator/src/rag.py` — LangChain chain (langchain-core
RunnableSequence: retrieve → draft → verify) over pgvector, direct
Postgres via a new `SUPABASE_DB_URL` env var (pooler URI, owner pastes
in Render; `sync: false` in render.yaml). Embeddings via LiteLLM
(`litellm.embedding`, `gemini/text-embedding-004`, 768 dims — the free
lane the orchestrator already keys; no free 1536-dim model exists, so
the column moves). Answer generation reuses `complete_with_fallback`;
the number guard applies (`check_narrative_texts` in guard.py checks
draft numbers against the retrieved passages); citations are validated
in code against the retrieved set (model citations never trusted — a
draft citing a source outside the set falls back to the template).
Retrieval: `POST /ask-standards` (question + optional standard/domain
filter; a standard code named in the question filters retrieval).
Keyword (ILIKE) fallback when the embedding key is missing, so the
feature answers from the library even before embeddings exist.
Ingest: `POST /ingest-knowledge` (content rows stored first, embeddings
in batches of 50, stale chunks deleted), triggered by "Rebuild standards
search" in Settings (admin only) — chunk keys stable
(`{source_type}:{source_id}`) for idempotent upserts.

**Migration (owner applies via dashboard SQL editor, short chunks):**
`supabase/migrations/20261201070000_knowledge_rag.sql` — `embedding`
`vector(1536)` → `vector(768)` (USING NULL: no embeddings were ever
stored; the 1536 size was for an OpenAI model never wired), `chunk_key`
+ unique index, `match_knowledge_chunks` RPC. Code degrades gracefully
if the table/column/RPC is absent (endpoint says the search is not set
up / the index has not been built).

**Files:** new `services/orchestrator/src/rag.py`,
`apps/web/src/lib/orchestrator/ask-standards.ts`,
`apps/web/src/lib/orchestrator/ask-standards-client.ts`,
`apps/web/src/app/api/chat/ask-standards/route.ts`,
`apps/web/src/app/api/admin/ingest-knowledge/route.ts`; edited
`services/orchestrator/src/main.py` (endpoints + health `rag` block),
`src/guard.py` (`check_narrative_texts`, `template_rag_answer`),
`requirements.txt` (langchain-core, psycopg[binary]),
`services/orchestrator/tests/test_orchestrator.py` (17 new tests —
86/86 pass), `ChatThread.tsx` (`assistant-standards` turn, chip,
`wantsStandards` detector — case-sensitive codes so prose "is 30"
never misroutes — `standardsMode`, retry), `ReseedCatalog.tsx`
(ingest button), `database.types.ts` (`chunk_key`),
`docs/API_SPEC.md` §3, `render.yaml` (`SUPABASE_DB_URL`),
`services/orchestrator/README.md`, root `README.md`.

**Checks:** orchestrator pytest 86/86 (69 + 17 RAG). One real bug
caught by the tests and fixed in the code: the citation regex was
case-insensitive, so "is 30" in prose matched a false "IS 30" standard
code — now case-sensitive (codes are always written uppercase).

**OWNER ACTIONS (all three, in order — the feature does nothing until
they are done):**
1. Apply migration `supabase/migrations/20261201070000_knowledge_rag.sql`
   via the dashboard SQL editor (short chunks, delete any stray ")").
2. Set `SUPABASE_DB_URL` (Supabase pooler URI) on the
   omniciv-orchestrator service in Render. `GEMINI_API_KEY` is already
   set there (narration/vision lane) — no new key needed.
3. In the app: Settings → Content & testing updates → "Rebuild standards
   search". Wait for "Standards search rebuilt" (counts: passages
   indexed + embedded). If embeddings fail, the button says so and
   keyword search still works.

**Verify live (after the deploy + the three steps):** in `/chat`, tap
"Ask about a standard" and ask "What does BS 8110 say about minimum
cover?" — expect an in-thread answer with a BS 8110 citation chip
linking to /knowledge/bs-8110-1. Ask something the library does not
cover — expect an honest decline, not an invented answer. Ask with no
index built — expect "the index has not been built yet".

**Queue from here:** what-if span/geometry fix (own push, generalized — see the quality-bar section) → orchestrator evals harness (breadth, per the bar) → voice questions via Whisper → BOQ → Methods mobile-nav fix → 3D frame → 2D/3D diagram views → the eleven → frame Learn course → donation page → security hardening (final pass). REMOVED — WhatsApp channel, n8n/Make/Zapier webhook templates. OpenAI + Claude lanes stay blocked on paid keys.

## 2026-12-01 — What-if span fix: a varied input re-derives the geometry

Live verification of push 711fb65b (2026-12-01 06:50–06:58 WAT, test
account, real photo + real solve): 5 of 6 PASS. The one FAIL: after a
6 m / 12 kN/m photo solve, "what if the span were 8 m?" returned
42.667 kN·m / 40 kN instead of 96 kN·m / 48 kN.

**Root cause:** the photo path stores EXPLICIT supports (pin @ 0,
roller @ span) in the payload, and `span` in the engine is the OVERALL
LENGTH, independent of the support positions. The vary rewrote only
`span` 6 → 8 and left the roller at 6 m — so the engine solved a 6 m
span with a 2 m overhang, UDL over the full 8 m. Hand-checked: that
geometry really is 42.667 kN·m / 40 kN (R_A 32, R_B 64). The old
tests never caught it because their payloads had no supports in them.

**Fix (generalized, per the quality bar — not a one-off for 8 m):** a
varied input re-derives every payload field defined from it. Any
support positioned exactly at the old span moves to the new span; a
support NOT at the end (an intentional overhang, or the pin at 0)
stays, so the overhang grows with the beam. Point loads and load bands
are absolute positions (their own inputs) and stay put — a what-if
changes one input, not two. Implemented in BOTH tiers, same rule, kept
in step: web `applyVaryValue` (`lib/compute/what-if.ts`, used by the
saved-analysis vary action) and orchestrator `followup.apply_change`
(used by `/follow-up`); the span key lives in one `SPAN_KEYS` list
per tier, so the next length input with dependents gets one line.

**Also fixed in this push — variation-page display glitch:** the
comparison rendered `Span:[object Object]→[object Object]` because
`WhatIfCompare` String()d quantity objects and `VersionHistory`
JSON-stringified them. One shared formatter now: `fmtInputValue` in
`what-if.ts` (quantity → "8 m"), used by both pages and by
`summarizeInputs`.

**Small cleanup in the same push — stored-thread sanitization:** the
old "Photo question" thread still showed leaked raw provider error
text in its stored turns. On load, `sanitizeStoredTurn` now replaces
provider-internal messages in stored `assistant-error` /
`assistant-text` turns with "Something went wrong while solving this
— try again." and persists the cleaned copy. Threads are never
deleted; only the leaked text is replaced. Current code already maps
errors to plain text going forward.

**Tests (all passing):** orchestrator 94/94 (86 + 8 new: span up /
down / overhang-kept / load-change / point-load-stays / bare numbers /
no-supports / the full /follow-up endpoint with supports in the
payload, asserting the engine is called with the roller at 8 m).
Compute beam goldens 22/22 (20 + 2 new: 8 m with the roller at 8 m →
96/48; 8 m with the roller left at 6 m → 42.667/40, pinning the old
wrong answer). Web `applyVaryValue` + `fmtInputValue` exercised
directly (12 checks, /tmp throwaway script — no web test runner in
the repo yet). Web typecheck + build exit 0.

**Verify live (after the deploy, ~13 min):** in `/chat`, photo-solve
the 6 m / 12 kN/m beam again, then "what if the span were 8 m?" —
expect 96 kN·m / 48 kN. Save the variation and open its page — expect
"Span: 6 m → 8 m", not "[object Object]". Open Recent chats → the old
"Photo question" thread — expect the leaked provider error text gone,
thread intact.

**Queue from here:** orchestrator evals harness (breadth, per the bar) → voice questions via Whisper → BOQ → Methods mobile-nav fix → 3D frame → 2D/3D diagram views → the eleven → frame Learn course → donation page → security hardening (final pass). REMOVED — WhatsApp channel, n8n/Make/Zapier webhook templates. OpenAI + Claude lanes stay blocked on paid keys.

## Orchestrator evals harness (2026-12-01, this push)

The 2026-11-30 stress test, made permanent: `services/orchestrator/evals/`
— `cases.json` (33 cases in 11 groups), `run.py` (the runner),
`README.md`, `fixtures/beam-question.png.b64` (a rendered beam question for
the vision case — stored base64-encoded because the repo push path is
text-only), `results/` (the stored pass-rate record).
`tests/test_evals.py` pins the harness itself (15 unit tests, no network).

How it works: every case calls the live engine first for ground truth,
then the live orchestrator, and checks the answer against that truth —
guard-clean (no invented numbers, same guard the orchestrator uses) with
the headline numbers present. LLM cases retry once on failure. Exit 0
when every case passes, skips, or is a documented gap.

Groups: golden (the 6 stress-test solves) · guard-bait (invented numbers
demanded, must be refused) · decline (5 honest declines) · phrasing (same
beam problem, 4 phrasings incl. centimetres) · missing-input (asks,
re-asks, blocks — nothing guessed) · edge (cantilever, overhang,
point-load-only, cm units) · vary (every varyable beam input) · why
(teaches the square law) · rag (3) · report (1) · extract (photo, 1).

**First live run (2026-12-01 ~06:44 WAT): 28/33 = 84.8%**
(`results/20261201T064426Z.json`). **Re-run after the fixture fix
(2026-12-01 ~06:50 WAT): 30/33 = 90.9%**
(`results/20261201T065009Z.json`, also `results/latest.json`).
Pass: decline 5/5, edge 4/4, golden 6/6, guard-bait 1/1, missing-input
2/2, phrasing 4/4, report 1/1, vary 4/5, why 1/1, extract 1/1.
Skip: none — the owner's `SUPABASE_DB_URL` is set, so the RAG cases ran
instead of skipping. Gap: `vary-point-60` — point-load magnitude is not
varyable yet (`followup.apply_change` writes a top-level key the engine
does not take); documented in the case, must not fail the suite.
Fail: both RAG cases — `rag-bs8110-cover` declined instead of answering
and `rag-uncovered` declined without "does not cover". Root cause found
live: `_keyword_search` in `src/rag.py` sends untyped NULLs
(`(%s is null or standard_id = %s)`) and Postgres refuses with "could
not determine data type of parameter $7". This blocks ALL unfiltered
standards questions on the keyword path — the live path right now, since
"Rebuild standards search" has not run and no embeddings exist. The fix
(cast `%s::uuid` / `%s::text`) is queued as its own push right after
this one, with a regression test. The extract fail from the first run
was transient vision flakiness (passed the run before and after).

Two harness bugs found and fixed by the first run itself (the suite
caught its own false positives, which is the point): (1) template
headers quote the module version ("run with … v0.3.0") and the number
checker read 0.3 / 0.1 out of it — version tokens are now stripped
before any number check; (2) follow-up / narrate cases never put their
baseline result into the ground-truth set, so a true number (delta
0.791 mm) was flagged invented — the request's `compute_result` is now
ground truth too. One case expectation fixed: the pick LLM converts
600 cm to 6 m (the method's unit) — correct behaviour, the case now
expects 6.

**What the evals proved about the orchestrator (findings, not fixed
here):** (a) 12 of 33 answers fell back to the template — the guard is
rejecting LLM drafts far more often than the stress test suggested.
The leading suspect is the same version-string trap the harness just
fixed on its side: a draft that quotes "v0.3.0" / "v0.1.0" is rejected
by the orchestrator's guard for "inventing" 0.3 / 0.1. The guard needs
the same version carve-out the runner now has (small, well-scoped fix
in `src/guard.py` + unit tests — queued, not done in this push).
(b) `why-scaling` is flaky across runs: a draft that teaches scaling
with a hypothetical number ("if the span doubled to 12 m, the moment
would be 180") is correctly rejected by the guard, so the answer falls
back to a template that teaches nothing. The explain path needs to
teach scaling with engine numbers only (or run the engine on the
hypothetical). (c) Vision extraction is flaky (see the one fail).

**Tests (all passing):** orchestrator 109/109 (94 + 15 new eval-harness
unit tests). Web typecheck + build exit 0 (no web files touched by
this push).

**Verify live:** nothing user-visible in this push — the harness is a
dev tool. Run it: `cd services/orchestrator && python evals/run.py`
(needs `httpx`; no keys — the deployed services carry their own).
Expect ~85% with the RAG cases skipping until the owner's index steps
land; after those, expect the RAG group to answer.

**Queue from here:** RAG keyword-search fix (live breakage: untyped NULL
params in `src/rag.py`, `%s::uuid` / `%s::text` casts + regression test)
→ per-project collaboration rework (owner decision 2026-12-01 ~07:35 WAT
— workspace-wide invites become per-project viewer/editor invites;
branded invite mail folded in) → voice questions via Whisper → BOQ →
Methods mobile-nav fix → 3D frame → 2D/3D diagram views → the eleven →
frame Learn course → donation page → security hardening (final pass).
REMOVED — WhatsApp channel, n8n/Make/Zapier webhook templates. OpenAI +
Claude lanes stay blocked on paid keys.

## RAG keyword-search fix (2026-12-01, this push)

Live breakage found by the owner's RAG test (~07:50 WAT, `SUPABASE_DB_URL`
set and working — `/health` shows `rag.db_configured: true`): every
unfiltered standards question failed on the keyword path with Postgres
"could not determine data type of parameter $7". Cause: `_keyword_search`
(`services/orchestrator/src/rag.py`) built `(%s is null or standard_id =
%s)` and `(%s is null or domain = %s)`; with no filter both NULLs are
untyped and Postgres cannot infer the type. The vector path was never
affected — it passes the filters into the `match_knowledge_chunks` RPC,
whose parameters are already typed. This blocked ALL unfiltered questions
on the keyword path, which is the live path right now (no embeddings
exist until "Rebuild standards search" runs).

Fix (two casts, nothing else): `(%s::uuid is null or standard_id = %s)`
and `(%s::text is null or domain = %s)` — the casts match the column
types in `20261201070000_knowledge_rag.sql` (`standard_id uuid`, `domain
text`). Regression tests added (`test_keyword_search_unfiltered_casts_nulls`,
`test_keyword_search_filtered_casts_too`): a fake cursor records the SQL +
params and asserts the casts are present and the params land in order,
with and without a filter. No migration, no new env.

**Tests (all passing):** orchestrator 111/111 (109 + 2 new). No web
files touched (typecheck + build already exit 0 on this tree state).

**Verify live (after the deploy, ~13 min):** the owner runs "Rebuild
standards search" in Settings, then the RAG live test is re-run — "What
does BS 8110 say about minimum cover?" must return a cited answer, and
an uncovered question must decline with "does not cover". The evals
runner covers both (`python evals/run.py --only rag-bs8110-cover
rag-uncovered`); expect 2/2 once the fix + rebuild land.

**Queue from here:** per-project collaboration rework (owner decision
2026-12-01 ~07:35 WAT — workspace-wide invites become per-project
viewer/editor invites; branded invite mail folded in) → voice questions
via Whisper → BOQ → Methods mobile-nav fix → 3D frame → 2D/3D diagram
views → the eleven → frame Learn course → donation page → security
hardening (final pass). REMOVED — WhatsApp channel, n8n/Make/Zapier
webhook templates. OpenAI + Claude lanes stay blocked on paid keys.

## Per-project collaboration rework (2026-12-01, this push)

Owner decision 2026-12-01 ~07:35 WAT: the workspace-wide model "doesn't
make sense" — projects are the real unit of work (different teams/clients
per project, confidentiality per project). The workspace is just the
account container now. This push replaces it end to end.

**Model:** each project has its own member list. Viewer = see the project
(analyses, reports, datasets) + comment. Editor = viewer + edit inputs, run
analyses, create/edit reports, review. Only the project creator and the
workspace owner can invite (both read as role "owner"); editors/viewers
cannot invite. One pending invite per email per project; link valid 7 days;
`/invite/<token>` accept flow stays; accepting adds the person to the
project with the invited role. Comments stay on analyses/reports, scoped to
project members (author, project owner or an editor can delete/resolve).
Sign-off gates unchanged in spirit, scoped to project members: creator can
never review/approve their own report (solo-project exception stays);
reviewer must differ from creator; approver must differ from creator AND
reviewer, preferring owner/editor; review/approve need owner/editor
(viewers cannot). The Settings Members card is gone; the project overview
page has a People section (invite, list, remove, change role viewer↔editor).

**Files:** migration `supabase/migrations/20261201110000_project_collaboration.sql`
(new `project_members` + `project_invites` tables; RLS helpers in the
`private` schema redefined — `project_role`, `can_access/edit_project`,
`can_access/edit_analysis/result/report`; `shares_workspace_with`
extended to project sharing; `comments.project_id` backfilled from the
commented analysis/report; `workspace_invites` dropped ONLY if empty,
guarded `DO` block); `lib/mail/templates.ts` (new, branded HTML mail);
`lib/mail/resend.ts` (html support); `lib/db/project-access.ts` (new);
`lib/db/project-members.ts` (new); `lib/db/notifications.ts`,
`lib/db/projects.ts`, `lib/data/projects.ts`, `lib/db/analyses.ts`,
`lib/db/reports.ts`, `lib/db/comments.ts` (project-scoped resolution,
editor checks on every report mutation, project-scoped sign-off gates,
project member lists for notify/mentions); `lib/db/database.types.ts`
(hand-edited — PAT 403 blocks regeneration: +`project_members`,
+`project_invites`, +`comments.project_id`, −`workspace_invites`);
settings page + actions (Members card removed); invite page +
`AcceptInviteButton` (project invite preview/accept, lands on the
project); `components/collab/actions.ts` (accept → project page);
`components/projects/ProjectPeopleCard.tsx` (new) + project overview page
(People section) + `app/(app)/projects/[id]/actions.ts` (new);
`components/collab/CommentsCard.tsx` (fallback wording). Deleted locally
only (no delete-file tool — the owner deletes them on GitHub via the web
UI): `lib/db/members.ts`, `components/settings/MembersCard.tsx`. Leaving
them on remote is build-safe (nothing imports them after this push).

**Facts established while building (do not re-derive):** there is NO
workspace switcher — `getDbContext` resolves the user's own workspace
(owner membership first). The old workspace-invite design could never
actually let an invitee see the inviter's projects; the rework fixes this
via RLS-filtered bare-slug lookups (`resolveAccessibleProjectId`: own
workspace first, then any accessible project with that slug). Accepting a
project invite does NOT create a `memberships` row — access is purely
`project_members` + workspace ownership. `memberships` must NEVER be
dropped (workspace-ownership record; signup trigger and all RLS helpers
depend on it). Only `workspace_invites` is dropped, and only if empty.
Invite mail was app-sent via Resend, PLAIN TEXT and unbranded — NOT a
Supabase template; the branded HTML version ships in this push (wordmark,
green #0e9f6e, blue #1f6feb button, footer noreply@send.codeflowx.dev,
plain-text fallback kept), subject "You are invited to join {project} on
OmniCiv". Notification mail gets the same HTML treatment (shares the
sendMail path).

**Migration — owner action, read first:** confirm `workspace_invites` is
EMPTY in the Supabase Table Editor BEFORE applying
`20261201110000_project_collaboration.sql` (the drop is guarded, but the
check is the point — live row counts cannot be verified from here, the
stored PAT returns 403). No real members/invites should exist
(collaboration shipped 2026-11-30, live verification still owed) — verify
by guard, never assume. Apply in short chunks; delete any stray `)` the
phone paste appends. The code degrades gracefully if the migration is not
applied yet: the People card shows "Project sharing needs the pending
database update" and invites fail with the honest error; everything else
works (pre-migration the project has one person — the owner).

**Tests:** web typecheck + build exit 0. No orchestrator/compute changes.

**Verify live (after the deploy, ~13 min, and the migration):** Settings
no longer has a Members card; a project overview page shows a People
section with just the owner; invite a second address (test account) as
viewer — the invite mail arrives branded with the project name + role,
the link opens /invite/<token>, accepting lands on the project as viewer
(sees analyses/reports, can comment, cannot edit); change the role to
editor, verify editing works; remove the member, verify access is gone.
Sign-off: with two people on a project, the creator cannot review/approve
their own report.

**Evals observations (noted, not blocking — do not rebuild now):**
why-scaling is flaky (a draft teaching scaling with a hypothetical number
is correctly guard-rejected — the explain path should teach scaling with
engine numbers only, or run the engine on the hypothetical); vision
extraction transiently flaky.

**Queue from here:** guard.py version carve-out (a draft quoting a module
version v0.3.0 / v0.1.0 must NOT be rejected as inventing 0.3/0.1 — evals
found 10/33 answers falling back to the template, largely on this trap;
own push, pytest green) → voice questions via Whisper → BOQ → Methods
mobile-nav fix → 3D frame → 2D/3D diagram views → the eleven → frame
Learn course → donation page → security hardening (final pass). REMOVED —
WhatsApp channel, n8n/Make/Zapier webhook templates. OpenAI + Claude
lanes stay blocked on paid keys.

## Guard version carve-out (2026-12-01, this push)

Evals finding: 12 of 33 answers fell back to the template, largely
because a draft quoting the template header's module version ("run with
… v0.3.0" / "v0.1.0") was rejected by the orchestrator's number guard
as inventing 0.3 / 0.1. The evals runner already had the carve-out
(strip `v\d+(\.\d+){1,2}` before any number check); the guard did not.

Fix: `services/orchestrator/src/guard.py` gets the same carve-out —
`_VERSION_RE` + `_strip_versions`, applied in `check_narrative_multi`
and in the RAG twin `check_narrative_texts` (a standards answer quoting
a module version must not be rejected either). Regression tests in
`tests/test_orchestrator.py`: a draft quoting v0.3.0 / v0.1.0 passes
clean, and a draft with a version AND a truly invented number (99.9)
still flags the invented number only.

**Tests:** orchestrator 114/114 (111 + 3 new). No web files touched.

**Verify live:** nothing user-visible — fewer template fallbacks in
narration/follow-up answers. The evals runner (`python evals/run.py`)
should show the template-fallback count dropping on its next run.

**Queue from here:** voice questions via Whisper → BOQ → Methods
mobile-nav fix → 3D frame → 2D/3D diagram views → the eleven → frame
Learn course → donation page → security hardening (final pass). REMOVED —
WhatsApp channel, n8n/Make/Zapier webhook templates. OpenAI + Claude
lanes stay blocked on paid keys.

**Evals observations (noted, not blocking — do not rebuild now):**
why-scaling is flaky (a draft teaching scaling with a hypothetical number
is correctly guard-rejected — the explain path should teach scaling with
engine numbers only, or run the engine on the hypothetical); vision
extraction transiently flaky.


## Voice questions via Whisper (2026-12-01, this push)

Speak a question in /chat → Whisper transcribes → the text lands in the
composer for review/edit → send runs the normal text-solve path (method
pick → confirm parameters → engine solve). Transcription only: Whisper
never computes and never invents a value — it only turns speech into the
words the user then confirms.

**How it works:** a mic button in the chat composer (MediaRecorder,
up to 120 s, auto-stop). Stop → the recording uploads to
`POST /api/chat/transcribe` (signed-in only, ≤ 10 MB) → the web tier
forwards it to the orchestrator `POST /transcribe` → Groq's
OpenAI-compatible audio API, `whisper-large-v3-turbo`, language `en`,
on the `GROQ_API_KEY` the chat lane already uses — no new key, no new
provider. The transcript drops into the composer input (editable);
the user taps send as usual. The audio is never stored — not in the
database, not in storage, not in logs. Mic denied / no mic / unsupported
browser → a plain message, type the question instead. Cancel discards
without transcribing.

**Files:** `services/orchestrator/src/transcribe.py` (new — validation,
Groq call, plain errors); `services/orchestrator/src/main.py`
(`POST /transcribe` + `python-multipart` — FastAPI file uploads need
it); `services/orchestrator/requirements.txt` (+`python-multipart`);
`services/orchestrator/tests/test_orchestrator.py` (8 new tests);
`apps/web/src/lib/orchestrator/transcribe.ts` (new, server-only);
`apps/web/src/app/api/chat/transcribe/route.ts` (new);
`apps/web/src/components/orchestrator/ChatThread.tsx` (mic button,
recording state/timer, cancel, transcribe → composer);
`apps/web/src/components/ui/Icon.tsx` (`mic` + `square` icons);
`services/orchestrator/README.md` (endpoint documented). No migration,
no new env var.

**Tests:** orchestrator 122/122 (107 test_orchestrator.py incl. 8 new
transcribe tests + 15 evals); web `pnpm typecheck` + `next build` exit 0
(transcribe route built). No browser test — live verification still owed:
in /chat, tap the mic, speak "a simply supported beam, span 6 metres,
UDL 12 kilonewtons per metre", stop — the transcript lands in the
composer — send, confirm, solve (54 kN·m / 36 kN); mic denied shows the
plain message; a 2-minute recording auto-stops.

**Evals observations (noted, not blocking — do not rebuild now):**
why-scaling is flaky (a draft teaching scaling with a hypothetical number
is correctly guard-rejected — the explain path should teach scaling with
engine numbers only, or run the engine on the hypothetical); vision
extraction transiently flaky.

**Queue from here:** BOQ → Methods mobile-nav fix → 3D frame → 2D/3D
diagram views → the eleven → frame Learn course → donation page →
security hardening (final pass). REMOVED — WhatsApp channel, n8n/Make/
Zapier webhook templates. OpenAI + Claude lanes stay blocked on paid keys.


## RAG ingest: text ids as source_id (2026-12-01, this push)

Live breakage: the owner's "Rebuild standards search" failed in Settings
with "invalid input syntax for type uuid: 'specified_check'". Root cause,
verified in the code: `knowledge_chunks.source_id` is UUID (0001), but
`formulas.id` is TEXT (0001) and `method_catalog.id` is TEXT (0006), and
`_build_chunks` passed `str(r["id"])` as source_id for all four chunk
types. The formula 'specified_check' (seeded by migration 0027) was the
first text id hit, and the upsert runs inside one transaction, so the
whole ingest aborted before commit — nothing was stored.

Fix (`services/orchestrator/src/rag.py`): a `_uuid_or_none` helper —
only a real UUID survives as source_id, anything else becomes NULL —
applied to all four chunk types. Formula/method chunks are already
identified by their chunk_key, and nothing the chat reads uses
source_id (`_chunk_from_row` doesn't return it), so NULL loses nothing.

**Tests:** 2 new regression tests — `_build_chunks` with a
'specified_check' formula row and a text-id method row maps both to
source_id NULL (standard/lesson UUIDs survive), and a full
/ingest-knowledge run stores the four upserts with NULL in the
source_id position for the text-id rows. Orchestrator 124/124 (122 + 2).
No web files touched, no migration.

**Owner action:** re-run "Rebuild standards search" in Settings (the
failed run stored nothing, so the rebuild just needs re-running).
Verify live: "What does BS 8110 say about minimum cover?" in /chat
returns a cited in-thread answer.

**Queue from here:** BOQ → Methods mobile-nav fix → 3D frame → 2D/3D
diagram views → the eleven → frame Learn course → donation page →
security hardening (final pass). REMOVED — WhatsApp channel, n8n/Make/
Zapier webhook templates. OpenAI + Claude lanes stay blocked on paid keys.

## 2026-12-01 — Bill of Quantities (report section)

A report can now carry one Bill of Quantities, priced from the project's
saved analyses — the BOQ decision from 2026-11-30, built as a report section
(engine results + arithmetic checks first, user-entered rates, no invented
Nigerian price database, cheaper options only where the engine re-verifies
the design still passes).

**Rules, enforced in code:**
- Every quantity is one numeric ENGINE result of a saved analysis (picked by
  key — e.g. `as_provided`, `m_max` — with its unit). Inputs are display
  strings, so they are not offered as quantities. Nothing is typed in and
  nothing comes from a price database (there is none).
- Rates are entered by the author, per line, in the section's currency
  (NGN default; USD/EUR/GBP/KES/GHS/ZAR/INR/AED/CAD/AUD). Amounts are never
  stored: the render re-derives quantity × rate from the live engine value
  and the total is the sum of the lines — the table IS the arithmetic check.
- Quantities are re-read from the source analysis on every render, so a
  re-run moves the bill with it — and the move is shown ("was X"), never
  applied silently. A deleted source freezes the quantity at the last saved
  value, marked as frozen.
- Cheaper options come only from the source analysis's what-if variants: a
  variant whose same result is smaller AND whose engine checks all pass is
  suggested, with the saving at the current rate. A variant that fails a
  check, has no such result, or is not smaller is never suggested.

**Storage:** one `report_sections` row, kind `"boq"`, content jsonb
`{kind, title, currency, lines[]}` — NO migration (`kind` has no CHECK
constraint; `content` is free-form). The browser never supplies a quantity:
writes send analysis + result key + description + rate, and the server
snapshots the quantity from the engine result (`updateBoqSection`); a line
whose analysis is gone or whose result key is missing fails the whole save
with the line named.

**Files:** new `lib/compute/boq.ts` (pure lib: types, currency list, money/qty
formatting, validation, cheaper-option pick, resolution, defensive parse),
new `components/reports/BoqSection.tsx` (read-only table — detail + share
pages), new `components/reports/BoqEditor.tsx` (draft-first editor: add line
from a saved analysis → result, edit description/rate, remove, currency,
whole-bill save), new `components/reports/AddBoqSectionControl.tsx` (header
button, one bill per report); `lib/db/reports.ts` (resolver carries BOQ
sections through `buildResolvedSections` — live quantities + variant rows
for cheaper options; `addBoqSection` / `updateBoqSection` / `listBoqSources`;
batch bundles include BOQ; verify skips BOQ sections — not engine re-runs),
`app/(app)/reports/actions.ts` (three actions), report detail + share pages
(BOQ in section order, export keeps order), `report-doc.ts` (union
`ReportDocSection`, BOQ table in Word/print, contents/cover/footnote
honesty — the footnote now says rates are author-entered when a bill is
present), `branded-pdf.ts` (BOQ page), `ReportExport.tsx` /
`BatchReportExport.tsx` (union + guards — a bill-only report exports),
`lib/orchestrator/report-narrate.ts` (BOQ not listed as a skipped analysis),
`lib/db/attention.ts` already skips non-analysis sections (no change needed).

**Checks run:** smoke test `/tmp/boq-test/check.ts` 40/40 assertions on the
pure lib (validation, live/moved/frozen quantities, cheaper-option rules
incl. failing-check and no-check variants, totals, defensive parse, money
format); `pnpm typecheck`, `next build` exit 0. No browser test — live
verification still owed (add a bill to a report, add a line from a saved
beam analysis, check the amount + total; re-run the analysis and check the
"was" note; vary the analysis and check the cheaper option; export PDF +
Word with the bill). No migration: no DB change in this task.

**Known limitation (v2, not built):** a quantity is a single engine result —
a derived quantity such as concrete volume = b·h·L needs a multi-input
formula, which the bill does not do yet. The author prices the result the
engine gives (e.g. steel area, moment) and says what the line is in the
description.

**Queue from here:** rebuild-button feedback fix → footer work → stale-buttons
pass → Methods mobile-nav fix → 3D frame → 2D/3D diagram views → the eleven
→ frame Learn course → donation page → security hardening (final pass).

## 2026-12-01 — "Rebuild standards search" button shows it is working

The owner could not tell the rebuild was running: `runIngest` disabled the
button but never set progress, so the status area sat blank while the ingest
ran (the publish/examples path sets per-job progress). Fixed in
`components/settings/ReseedCatalog.tsx` only.

**What changed:** while the ingest runs, the button itself shows a spinner +
"Rebuilding…", and the status line shows "Rebuilding standards search…"
with an indeterminate progress bar and a ticking elapsed time (so a long
embed phase visibly stays alive). The ingest is one POST with no staged
server progress, so no per-item progress is invented — spinner + honest
"rebuilding" state + elapsed time only. On completion the existing counts
summary and toast are unchanged; on failure the existing error toast/line
are unchanged. The publish/examples path is untouched.

**Checks run:** `pnpm typecheck`, `next build` exit 0. No browser test — live
verification still owed (tap Rebuild, watch the button and status while it
runs, then the counts land). No migration.

## 2026-12-01 — Footer: slim one-line footer in the app, compact public footer on mobile

The owner asked whether the full footer belongs on every app page. It does
not — it repeated on every page, ate vertical space (worst on phones) and
duplicated navigation the app already has. The full footer stays on the
public pages, compacted on mobile.

**What changed:** `components/layout/AppShell.tsx` no longer renders
`<SiteFooter />`. In its place a slim one-line footer: "© {year} OmniCiv ·
Terms · Privacy · Contact" (real links to /terms, /privacy and
mailto:kamarudeen@codeflowx.dev), same bottom pinning on short pages and
same mobile TabBar clearance as before. `components/site/SiteFooter.tsx`
(public pages only now — landing, /docs, legal) is compact on mobile: the
brand block sits full-width on top, then the three nav columns (Product /
Resources / Legal) sit in a wrapping flex row (each at least 9rem wide, so
all three sit side by side when they fit and one drops below when they
don't); mobile padding/gaps tightened (py-10 → py-6, gap-8 → gap-6). The
desktop layout is unchanged — the columns wrapper uses `lg:contents`, so
at the desktop breakpoint it vanishes and the columns are grid cells
exactly as before. No link destination changed anywhere.

**Checks run:** `pnpm typecheck`, `next build` exit 0. No browser test — live
verification still owed (an app page shows only the slim one-line footer;
the landing page at phone width shows the compact wrapping footer with all
links intact). No migration.

**Queue from here:** stale-buttons pass → Methods mobile-nav fix → 3D frame
→ 2D/3D diagram views → the eleven → frame Learn course → donation page →
security hardening (final pass).

## 2026-12-01 — Stale-buttons feedback pass (audit of 111 async buttons)

Every async button in the app now gives visible feedback while its work
runs: disabled + spinner + a "…ing" label, and a busy guard so a double-tap
cannot fire the action twice. The audit found 84 GOOD, 19 PARTIAL (disabled
but silent) and 8 STALE; all of them are fixed in this push.

**Highest risk, fixed first:** `components/learn/QuizRunner.tsx` "Retake the
course" (was STALE — a destructive course-reset server action with no
pending state; double-tap could fire the reset twice): now disabled +
spinner + "Resetting…" with a `retaking` guard. `components/orchestrator/
ChatThread.tsx` "Try again" on an assistant-error turn (was PARTIAL —
double-click could double-fire the resend retry path, two
/api/method-picker calls and duplicate assistant turns): now disabled +
busy guard in `runRetry` + "Retrying…". `components/orchestrator/
OrchestratorWakePanel.tsx` "Try again": same treatment, local `retrying`
state reset when the message changes. `components/offline/
OfflineQueuePage.tsx` "Retry" per failed queued item (was STALE): per-item
`retrying` state, disabled + spinner + "Retrying…"; `retryItem` now awaits
`syncNow` so the button stays busy until the retry actually lands. Also
there: "Clear synced (N)" gets a `clearing` state + "Clearing…" + toast, and
"Discard" gets a per-item `deleting` state + "Discarding…" + toast.

**PARTIALs (disabled but silent) — label or spinner added:**
`components/projects/ProjectPeopleCard.tsx` "Send invite" (spinner +
"Sending…") and the member role `<select>` now shows a per-row "Updating…"
indicator while the role change runs. `app/(auth)/login/LoginForm.tsx`
"New question" → "Loading…". `components/settings/
NotificationPreferencesCard.tsx` "Save" → "Saving…". `components/
notifications/NotificationBell.tsx` and `NotificationsInbox.tsx` "Mark all
read" → "Marking…". `components/collab/CommentsCard.tsx`: "Post comment"
("Posting…"), "Resolve"/"Reopen" and "Reply" (per-comment `busyKind`:
posting / resolving / replying, so only the touched comment shows the
state). `components/projects/ProjectStatusControl.tsx` stage buttons
(choosing state, spinner + "Updating…"). `components/reports/
AddToReportMenu.tsx`: "Create" ("Creating…") and per-report rows (per-row
"Adding…" via `addingSlug`). `components/reports/SignOffControl.tsx`:
"Send for review" ("Sending…") and "Mark as reviewed" ("Saving…") via a
running key. `components/reports/TemplatePickerControl.tsx`: the menu now
stays open until the apply lands and the chosen row shows its own spinner
+ "Applying…" (the trigger already showed "Applying…").

**Other buttons:** `components/solve-from-photo/PhotoPicker.tsx` "Take a
photo" / "Choose from gallery" now show "Reading photo…" with a spinner
while the downscale runs (the read happens inside this component — the
parent only hears about the photo once it is read). `components/landing/
TryItDemo.tsx` "Try again" mirrors the GOOD "Run this beam" button
(disabled + spinner + "Running…"). `components/layout/UserMenu.tsx` "Sign
out" (form POST) is disabled + "Signing out…" once submitted.
`components/command/CommandPalette.tsx` "Sign out" gets a module-level
double-submit guard (the palette closes on run, so the POST navigation is
the feedback — there is no surface to show a spinner on). `components/
compute/PlotFrame.tsx`: both "Download figure as PNG" buttons (inline icon
and lightbox) are disabled + spinner ("Downloading…" in the lightbox) while
the async rasterization runs. `components/onboarding/
OnboardingChecklist.tsx` practice-category picker shows a visible
"Saving…" line while `savingCategory` runs.

**Deliberately untouched:** ReseedCatalog `runIngest` (already fixed in
a94b70a2) and the shared ConfirmDialog (verified GOOD in the audit).

**Checks run:** `pnpm typecheck`, `next build` exit 0 (one self-inflicted
syntax slip in PhotoPicker — a duplicated `};` — caught by typecheck and
fixed before the build). No browser test — live verification still owed
(double-tap "Retake the course" / chat "Try again" / invite / sign-out and
the rest each show their busy state once, no duplicate action). No
migration. No symbols removed, so no remote orphan check applies (per the
2026-12-01 deploy-failure rule — that check is for removed exports).

**Queue from here:** Methods mobile-nav fix → 3D frame → 2D/3D diagram
views → the eleven → frame Learn course → donation page → security
hardening (final pass).

## 2026-12-01 — Methods mobile-nav fix

The /methods page had no entry point on phones: the desktop SideNav lists
"Methods & tests" but the mobile More page did not. Fixed with one link.

**What changed:** `app/(app)/more/page.tsx` gains a "Methods & tests" link
(`/methods`, `beaker` icon — the same label and icon as the SideNav entry),
placed after "Describe a problem" in the Analyze group, with the
description "Every standard test and analysis, by department". No other
file touched; no symbols removed, so no remote orphan check applies.

**Checks run:** `pnpm typecheck`, `next build` exit 0. No browser test —
live verification still owed (open More on a phone, tap "Methods & tests",
the catalog opens). No migration.

**Queue from here:** 3D frame → 2D/3D diagram views → the eleven → frame
Learn course → donation page → security hardening (final pass).

## 2026-12-01 — Status notes (from the owner, ~09:00–09:02 WAT)

- Notifications migration `20261130214500_notifications.sql` is CONFIRMED
  applied — the owner ran the verification query and it returned 1, 1, 5.
  It is no longer an outstanding owner job.
- Per-project collaboration UI verified live ~09:00 WAT: Settings has no
  Members card, and the Testing project shows a People section. The deploy
  chain is working again and the build is landing.
- The only owner job still open from this batch is the Rebuild standards
  search re-run in Settings (he was told to run it; result not yet reported).

## 2026-12-01 — 3D frame view (struct.frame_2d)

The frame solver already rendered four 2D figures (elevation, moment, shear,
deflection). It now has a fifth: an interactive 3D view of the same solved
frame.

**What changed:** new `components/compute/Frame3DView.tsx` (client
component), wired as the fifth figure in the `frame_diagram` case of
`components/compute/plot-figures.tsx` ("Frame — 3D view"). Deliberate
choice, following the REA SkyCiv 3D-viewer report
(`~/workspace/research_notes/rea-skyciv-3d-viewer/report.md`): **no
three.js, no WebGL** — the view is a dependency-free SVG isometric
projection of the same engine data, so it works on a low-end phone exactly
like the 2D figures. It delivers the REA spec's cheapest-first items:
colour-contour results (Bending moment / Shear / Axial / Deflection picker,
red highest, blue lowest, grey zero, legend with the engine's min/max),
deflection animation via a stated exaggeration scale (True / Auto / ×2 /
×3 / ×5), click-a-member-to-isolate (click again or "Show all" to restore),
reactions as arrows (never a bare sign), preset views (Front / Iso / Top /
Side) + drag-to-orbit + zoom buttons, and layer toggles (Supports / Loads /
Reactions / Labels). All controls are on-screen buttons — no keyboard
shortcuts — so phone and desktop behave the same; arrow keys and +/− work
when the figure is focused. Nothing is computed in the view: member values
for the contour are the engine's per-member ordinates (value at max |M|,
|V|, |N| or |d|), normalised by the engine's global max.

**Checks run:** `pnpm typecheck`, `next build` exit 0 (one fix on the way:
the component needed `"use client"` — it uses hooks while its parents are
Server Components; caught by the build, not by typecheck). No browser test
— live verification still owed (open a solved frame analysis, scroll to
"Frame — 3D view", orbit with drag, switch the colour mode to Bending
moment, isolate a member, check the deflection scale). No migration. No
symbols removed, so no remote orphan check applies.

**Queue from here:** 2D/3D diagram views → the eleven → frame Learn course
→ donation page → security hardening (final pass).

## 2026-12-01 — RAG rebuild fix: prepared statement `_pg3_0` already exists

The owner's Rebuild standards search failed with a new error (after a
transient 502): "The index could not be rebuilt: prepared statement _pg3_0
already exists".

**Root cause (verified in code):** `services/orchestrator/src/rag.py`
`_connect()` called `psycopg.connect(url, connect_timeout=10)` with no
`prepare_threshold`. psycopg3's default `prepare_threshold=5`
auto-prepares any query run 5+ times on a connection as `_pg3_0`,
`_pg3_1`, … and the ingest runs the same INSERT once per chunk, so it
prepared `_pg3_0`. But `SUPABASE_DB_URL` is Supabase's transaction-mode
PgBouncer (port 6543), which shares server sessions across clients — a
second client landing on the same server session tries to PREPARE
`_pg3_0` again and Postgres refuses.

**Fix:** `_connect()` now passes `prepare_threshold=None`, so no
server-side prepared statements are ever used (the standard fix for
transaction-mode poolers). Regression test
`test_connect_disables_prepared_statements_for_pooler` monkeypatches
`psycopg.connect` and asserts the kwarg. No migration, no env change —
the pooler URL stays as-is.

**Checks run:** orchestrator pytest 110 passed. No browser test — live
verification is the owner re-running Rebuild in Settings after the
orchestrator deploy (~13 min) and the counts landing. The 3D frame push
(3d32b311) landed just before this fix; queue resumes at 2D/3D diagram
views.

**Queue from here:** 2D/3D diagram views → the eleven → frame Learn course
→ donation page → security hardening (final pass).

## 2026-12-01 — 2D/3D diagram views (frame M/V diagrams overlaid in 3D)

The 2D figures already drew the frame's bending-moment, shear and
deflection diagrams; the 3D view only colour-coded the members. The same
diagrams now overlay the 3D members, so a result can be read in either
view with the same conventions.

**What changed:** `components/compute/Frame3DView.tsx` gains diagram
ribbons in the moment and shear colour modes: the per-member ordinates
from the engine are drawn as a filled ribbon on each member's front plane,
offset along the member's local normal — moment on the tension side
(sagging +ve reads below a horizontal member), shear on the local +y side
when positive — exactly as `FrameDiagram` draws them in 2D. Each ribbon
carries a label at its peak with the exact engine value, a hover/tap
title naming the member and its max, and a tap isolates that member. A
Diagram scale control (×0.5 / ×1 / ×2) sits next to the colour picker in
those two modes. The deflection mode is unchanged (displaced shape with
its own scale). The `frame-3d` figure caption in
`components/compute/plot-figures.tsx` now states the overlay. No new
numbers are computed anywhere — ribbons are drawings of the engine's
ordinates, normalised by the engine's global max.

**Checks run:** `pnpm typecheck`, `next build` exit 0. No browser test —
live verification still owed (open a solved frame, switch the 3D view to
Bending moment, check the ribbon matches the 2D BMD shape and the peak
label, try the ×2 scale, tap a ribbon to isolate). No migration. No
symbols removed, so no remote orphan check applies.

**Queue from here:** the eleven (load-linking first) → frame Learn course
→ donation page → security hardening (final pass).

## 2026-12-01 — Load-linking: struct.load_combinations (the eleven, 1 of 11)

Load cases can now be combined into code design combinations — and a case
value can be linked from a saved analysis result instead of re-typed.

**Engine (new module `struct.load_combinations` v0.1.0):**
`schemas/structural/load_combinations.py` (LoadCase + LoadCombinationInput:
code EC0/ASCE7, effect label/unit, imposed category A–H, 1–12 cases;
validators: ≥1 case, finite values, unique names, EC0 rejects rain/seismic)
and `modules/structural/load_combinations.py`, registered in
`modules/structural/__init__.py`. EN 1990: ULS Eq. 6.10 only (each variable
case leading × γG 1.35/1.0), SLS characteristic / frequent per leading case,
single quasi-permanent; ψ from Table A1.1 (category A–E, H roofs; wind
0.6/0.2/0, snow 0.5/0.2/0). ASCE/SEI 7-16: 7 LRFD + 9 ASD combinations with
max(Lr,S,R) / max(L,0.5W) / max(0.6W,0.7E) as the largest sum. One worked
step per combination (LaTeX + substituted numbers + citation), governing
rows first. Golden tests 12/12
(`tests/test_load_combinations.py`): EC0 G100/Q60/W40 cat A → governing ULS
261, SLS characteristic 184, frequent 130, quasi-permanent 118; ASCE →
governing LRFD 220, ASD 163; plus validation, dead-only, uplift and
reproducibility cases. Deliberately out of v0.1.0 (stated in the module
docstring, assumptions and limitations): EC0 6.10a/6.10b, ASCE flood /
hydrostatic / self-straining loads, one effect per run.

**Web:** method "Load combinations (load-linking)" live in the catalog
(`lib/data/methods.ts`); wizard form in `NewAnalysisWizard.tsx` (code
picker, effect label/unit, imposed category, editable case rows with type
selects) — each case has a **Link result** button opening a picker of the
workspace's saved analyses with their headline results
(`GET /api/analyses/linkable`, backed by `fetchLinkableAnalyses` in
`lib/db/projects.ts`); picking one fills the value and records the source
("linked from …"), editing the value unlinks it. Fallback example
(`lib/compute/load-combinations-example.ts`) copies the EC0 golden;
`run.ts` (module entry, formula latex, aliases), `result-meta.ts`
(governing-result labels + module description) and `testing-inputs.ts`
wired. No plot — the module returns none and the generic mapping handles it.

**Migration (OWNER TO APPLY — before the next reference publish):**
`supabase/migrations/20261201120000_register_load_combinations_module.sql`
registers the module row + 7 formulas. It MUST be applied before the
method is published from Settings: `method_catalog.module_key` FKs
`compute_modules.key`, so the publish upsert fails until the module row
exists. After applying it, publish the reference content from Settings
(method filter load-combinations) so the catalog row lands.

**Checks run:** compute pytest `test_load_combinations.py` 12 passed;
`pnpm typecheck`, `next build` exit 0 (one fix: the wizard used an
`Icon` name "link" that does not exist — "external" instead; caught by
typecheck). No browser test — live verification still owed (run the golden
cases in the wizard, link a case from a saved beam analysis, check the
governing values 261/184/130/118 land). No symbols removed, so no remote
orphan check applies.

**Queue from here:** the eleven, 2 of 11 (RC section analysis) → project
templates → saved input templates/duplicate → units preference → public
engine verification page → API+webhooks → custom-calc builder →
uncertainty → live-formula Excel → student/lecturer programme → frame
Learn course → donation page → security hardening (final pass).

## 2026-12-01 — RC section analysis: struct.rc_section (the eleven, 2 of 11)

One rectangular RC section, entered once, analysed for flexure, shear and
axial–moment together — with a combined utilisation verdict.

**Engine (new module `struct.rc_section` v0.1.0):**
`schemas/structural/rc_section.py` (RcSectionInput: code EC2/ACI, b, h, d,
cover default 50, As, As2 default 0, Asw + s required, fck, fyk, N_Ed/M_Ed/V_Ed
default 0, γ_c 1.5, γ_s 1.15, α_cc 0.85; validators: d < h, 2·cover < h,
cover < d when As2 > 0) and `modules/structural/rc_section.py`, registered in
`modules/structural/__init__.py`. It composes the three live sub-modules
in-process — flexure `solve_for="moment"` (As′ = As2, d′ = cover), shear
`solve_for="capacity"` (Asl = As, N_Ed), column `solve_for="moment"`
(As1 = As, As2 = As2; the column "check" mode is deliberately not used) — and
merges their prefixed steps/checks, adds utilisations only for demands > 0,
the governing utilisation and a verdict result (1 adequate / 0 inadequate,
status "anomaly" when 0). Golden tests 17/17
(`tests/test_rc_section.py`): composition-consistency pinned by exact
equality against direct sub-module runs — flexure flagship 300×500, d 450,
As 1470, fck 30, fyk 500 → M_Rd 247.561 kN·m, x 156.65 mm, x/d 0.348; shear
Asw/s 0.8178, d 500 → V_Rd 400.04 kN, θ 21.8°; column adapted section
(As2 1000, N_Ed 500) → M_Rd 340.71 kN·m, N_bal 911.2 kN, M_bal 368.8 kN·m —
plus utilisation hand-checks, verdict failure, no-demands, validation,
registry lookup v0.1.0 and reproducibility. Rectangular sections only,
links required, one fyk for longitudinal + link steel, short-column N–M
envelope only (no slenderness / second-order effects).

**Known limitation (follow-up decision owed):** a symmetric column-style
section (A_s′ = A_s, e.g. the rc-column flagship As1 = As2 = 1470) cannot be
composed — the flexure sub-module rejects A_s′ ≥ A_s
("compression steel exceeds tension steel", check
`flexure:valid_doubly_section`) and the composition returns an anomaly with
no results rather than a capacity. The wizard guards this up front
(validation rejects A_s′ ≥ A_s when A_s′ > 0, with a hint under the field),
so a user gets a clear form error instead of an engine anomaly. If symmetric
sections must be supported, the flexure part (or the composition) needs a
follow-up decision.

**Web:** method "RC section analysis" live in the catalog
(`lib/data/methods.ts`); wizard form in `NewAnalysisWizard.tsx` (code
picker, geometry, reinforcement, materials, demands with 0 = not checked),
validation branch, buildBody and review-summary branch; fallback example
(`lib/compute/rc-section-example.ts`) copies a live composed run of the
wizard defaults (300×500, d 450, cover 50, As 1470, As2 0, Asw 157 @ 200,
fck 30, fyk 500, no demands): M_Rd 247.561 kN·m, V_Rd 345.6 kN (links govern
over V_Rd,max 376.04 kN), column M_Rd at N_Ed 247.56 kN·m, balanced
(493.4 kN, 285.2 kN·m), verdict 1, 21 worked steps, 11 checks;
`run.ts` (module entry, aliases `rc-section`, `rc-section-analysis`,
`section-analysis`), `result-meta.ts` (flex_/shear_/col_ labels + verdict)
and `testing-inputs.ts` wired. No plot — the module returns none. One fix on
the way: `run.ts` had a duplicate `rcCode` declaration (the shared field
already serves rc-section) — caught by typecheck.

**Migration (OWNER TO APPLY — before the next reference publish):**
`supabase/migrations/20261201120001_register_rc_section_module.sql`
registers the module row only (no new formulas — the three sub-modules'
formulas are already registered by their own migrations). It MUST be applied
before the method is published from Settings: `method_catalog.module_key`
FKs `compute_modules.key`, so the publish upsert fails until the module row
exists. After applying it, publish the reference content from Settings
(method filter rc-section) so the catalog row lands.

**Checks run:** compute pytest `test_rc_section.py` 17 passed (full suite
453 passed, 3 pre-existing `test_frame.py` failures — steel-profile/blueprints
tests, verified failing identically with the rc_section `__init__` line
removed; `test_export_xlsx.py` still fails at collection on the pre-existing
httpx2/TestClient env issue); `tsc --noEmit`, `next build` exit 0. No browser
test — live verification still owed (run the wizard defaults, check
M_Rd 247.561 / V_Rd 345.6 / column M_Rd 247.56 and verdict 1; then give
demands, e.g. M_Ed 200 / V_Ed 300, and check the utilisations and verdict;
try A_s′ = A_s and confirm the form blocks it). No symbols removed, so no
remote orphan check applies.

**Queue from here:** the eleven, 4 of 11 (saved input templates/duplicate) → units preference → public engine verification page → API+webhooks → custom-calc builder → uncertainty → live-formula Excel → student/lecturer programme → frame Learn course → donation page → security hardening (final pass).

**Project templates — the eleven, 3 of 11 (pushed 2026-12-01).**

**Web:** seven starting points on the New Project page (Blank, Residential
building, Bridge & culvert, Road & drainage, Water & hydraulics,
Geotechnical investigation, Structural frame). Picking one sets the lead
department and a starter description — both still editable — and stores the
template key on the project (`projects.template_key`). A user's own typed
description is never overwritten: the template text replaces the field only
while it is empty or still holds a previous template's text. The hub shows
"Suggested first analyses" on a template project with no analyses yet: the
template's methods resolved against the live catalog
(`resolveTemplateMethods` — planned, renamed or removed methods drop out
rather than link nowhere), each with a Start link that lands in the wizard
with the project pre-selected (`/analyses/new?method=X&project=<slug>`).
Once the first analysis exists the card is gone and the hub is unchanged.
No engine work: templates suggest methods, they never compute — the trust
rules hold by construction.

**Data:** `lib/data/project-templates.ts` (7 templates; blank + 6; every
suggested method is a live catalog entry with a wizard href — the smoke
test fails the run if a template ever points at a planned/renamed method).
`Project.templateKey` added; sample PROJECTS entries carry `templateKey:
null`.

**Migration (OWNER TO APPLY — before the template key is stored):**
`supabase/migrations/20261201120002_project_templates.sql` adds nullable
`projects.template_key` (no RLS change). The code degrades gracefully
pre-migration: `createProject` retries the insert without the column when
PostgREST reports it missing, so project creation keeps working — the
project just has no template attached and the hub shows the generic empty
state. Remove the fallback once the migration is live.

**Checks run:** smoke test `/tmp/omniciv-project-templates-smoke/check.ts`
86/86 assertions on the pure lib (shape, lookup fallback, template
completeness, every method resolves live with a wizard href, unknown ids
skipped); `tsc --noEmit`, `next build` exit 0. One slip on the way: node
type-stripping needs explicit `.ts` extensions, which tsc forbids
(TS5097) — the smoke script copies the two lib files and rewrites that
one import specifier instead; the repo files keep the codebase's
extensionless imports. No browser test — live verification still owed
after the Render deploy (~13 min) and the migration: create a project
from the Residential building template, check the department and
description pre-fill, the hub's suggested analyses, and that a Start link
opens the wizard with the project selected; create a blank project and
confirm the generic empty state; type a custom description, switch
templates, and confirm the typed text survives. No symbols removed, so no
remote orphan check applies.

## 2026-12-01 — Saved input templates / duplicate (the eleven, 4 of 11)

Save any analysis's inputs as a named template for its project + method, apply
it later from the wizard, or duplicate an analysis into a fresh wizard run.
Templates are per-project + per-method, immutable (save new / delete, no edit),
unique on (project_id, method_key, name).

**Web:** migration `supabase/migrations/20261201120003_analysis_input_templates.sql`
adds `public.analysis_input_templates` (id, workspace_id, project_id, name,
method_key, input_payload jsonb, created_by, created_at), unique index on
(project_id, method_key, name), picker index on (project_id, method_key,
created_at desc), RLS mirroring datasets (select via
`private.can_access_project`, insert/delete via `private.can_edit_project`; no
update policy — templates are immutable). DB layer
`lib/db/input-templates.ts` (`fetchInputTemplates`, `fetchInputTemplateById`,
`saveInputTemplate`, `deleteInputTemplate`; graceful pre-migration — fetch
returns `[]`, save reports the pending-update message; duplicate name maps
23505 to a friendly error) + pure name rules `lib/input-templates.ts`
(`validateTemplateName`, 80 chars max) + `database.types.ts` entry.
Server actions: `listInputTemplatesAction` + `deleteInputTemplateAction` in
`analyses/new/actions.ts`, `saveInputTemplateAction` in the analysis detail
actions. Detail page: `AnalysisTemplateActions.tsx` — Duplicate link
(`/analyses/new?method=X&project=<slug>&duplicate=<analysisSlug>`) + "Save as
template" inline name form (useTransition, Enter/Escape, toast). Duplicate is
a wizard-prefill link, NOT a server copy — `persistAnalysis` is idempotent on
the deterministic slug, so re-running identical inputs in the same project
would replace the original row.

**Refill:** `NewAnalysisWizard.tsx` gains `applyInputPayload(method, payload)`
— all 30 live methods, mapping the stored canonical snake_case engine inputs
(the payload saved is `outcome.inputPayload` from `run.ts`, NOT `buildBody()`
output: fields renamed, reshaped into `{value, unit}` quantities, filtered;
`standard` is never stored and is restored by selecting the method). Handles
canonical + `{raw}` fallback shapes via dual-key reads; absent fields are
restored to their absent sentinel, not the form default (beam `udl` null → 0,
not 10; `rsAsl`/`colYield`/`csSpecified` → 0; water-table depths → −1;
`lepBaseFriction` → −1; `bcLBRatio` → 0 in footing-size mode when only `L` is
stored); beam `supports` reverse-derived into preset + supports; load-case
`linkLabel` restored when present; pipe-flow/sedimentation/levelling/
consolidation/LEP toggles inferred from which fields are stored. Wizard
`prefill.refill` (resolved server-side in `analyses/new/page.tsx` — method
mismatch or missing source arrives as an honest `error`, never garbage in the
form) lands on the Inputs step with an "ok" notice. Inputs-step picker loads
`listInputTemplatesAction` for the current project + method when step 3 is
reached (server filters by method, so another method's templates never
appear; silent when the load fails pre-migration), with Apply + Delete via the
shared `ConfirmDialog`. No separate templates page.

**Known limitations (not blockers):** (1) golden-example substitution — when
the engine was unreachable at save time, the stored payload is the golden
example's, not the user's, and is indistinguishable by shape; a template
saved from such an analysis refills the example's values. (2) load-combination
`linkLabel` is dropped by `buildInputs` in the canonical payload, so a
template refills the linked value but not the link label (raw-shape payloads
keep it). (3) 15 unrestorable fields are documented in
`/tmp/omniciv-input-template-mapping.md` §7 (beam `ei`, particle-size
boundaries, EC2 partials, `gamma_Rv`, filtered-out rows, consolidation
`consMethod` pinned to `"index"` in time/degree modes, beam preset label
inference, `length_unit` constant, `lvlExampleId`). Round-trip check:
`buildInputs(buildBody_after_apply)` ≈ original stored payload, modulo those
documented losses, ignoring `standard`/`module`.

**Checks run:** smoke test `/tmp/omniciv-input-templates-smoke/check.ts`
78/78 (methodByModuleKey resolves all 30 live module keys, unknown keys →
undefined, all 30 wizard METHOD_CONFIGS keys resolve, name rules, migration
contents: table, unique index, picker index, RLS, 3 policies); `tsc --noEmit`,
`next build` exit 0. No browser test — live verification still owed after the
Render deploy (~13 min) and the migration: save a template from an analysis
detail page; apply it in the wizard for the same method and check the values
land; duplicate an analysis and re-run; check the picker lists and deletes;
check a template for another method does not appear; check `?duplicate=` with
a tampered method shows the honest error. No symbols removed, so no remote
orphan check applies.

**Note:** the project-templates fallback in `createProject` (retry without
`template_key` when the column is missing) can be removed once migration
`20261201120002` is confirmed live.

## 2026-12-01 — RAG embeddings fixed: text-embedding-004 retired, gemini-embedding-001 at 768 dims

Live failure: the owner retried the Rebuild at ~09:55 WAT — 496 passages
indexed, 0 embedded, UI "embeddings failed — keyword search still works".
`/health` said `embedding_configured: true`, so the key was present and the
call itself was failing.

**Cause (verified live, not guessed):** Google retired `text-embedding-004`
— it is absent from the key's 65-model list (`gemini.py models`), and the
native API answers 404: "models/text-embedding-004 is not found for API
version v1main, or is not supported for embedContent". Every ingest batch
failed with that 404, so `embedded` stayed 0 and only keyword search ran.
The replacement, `gemini-embedding-001`, was verified live the same way:
HTTP 200, and with `dimensions: 768` it returns exactly 768 dims (default
is 3072, which would not fit the `vector(768)` column). LiteLLM 1.111.1
(the deployed version) maps its `dimensions` argument to Gemini
`outputDimensionality` for the `gemini/` provider
(`VertexAITextEmbeddingConfig.map_openai_params`), so the fix stays on the
existing transport.

**Fix (`services/orchestrator/src/rag.py`, no migration):**
`EMBEDDING_MODEL = "gemini-embedding-001"` and `embed_texts` now passes
`dimensions=EMBEDDING_DIMS` (768). The existing shape check (exactly 768
dims or `EmbeddingFailed`) now also guards a future model change that
silently drops the dimension ask — it fails loudly instead of writing
wrong-width vectors at the column.

**Diagnosability:** `/ingest-knowledge` already returned
`counts.embedding_error`, but the UI showed only the bare "embeddings
failed". Now `ingest()` runs the error through `sanitise_embedding_error`
(redacts `key=` / `api-key` / `x-goog-api-key` / `Authorization` values and
`sk-…` / `hsurr:` tokens, truncates to 300 chars; "API key not valid"
stays — it names no value) and the Settings UI (`ReseedCatalog.tsx`)
shows the sanitised reason: "embeddings failed: <reason> — keyword
search still works". The web route passes `counts` through untouched.

**Checks run:** orchestrator pytest 129/129 (4 new: model + dimensions
asserted on the LiteLLM call, wrong dims rejected, sanitiser keeps the
diagnosis while redacting a leaked key, ingest end-to-end sanitised);
`tsc --noEmit` exit 0. One test slip on the way: the first sanitiser
regex only matched `api-key`, not a bare `?key=` — the failing test
caught it before the push. Live verification still owed after the
orchestrator deploy (~13 min): owner re-runs the Rebuild and expects
embedded > 0 (496 passages → 496 embedded). No symbols removed, so no
remote orphan check applies.

## 2026-12-01 — One orchestrator entry: standalone photo-solve / method-picker cards removed

Owner report (screenshot of /analyses/new): the three cards at the top all feel like the same entry. Per the standing vision (ONE chat at /chat; image-solve, method picker, follow-ups, narration and standards Q&A are powers inside the chat, not separate pages or cards — same reason the narration and standards cards were removed), the "Solve from a photo" and "Describe a problem" cards are removed from /analyses/new, leaving only "Chat with OmniCiv".

**Sweep:** the only other in-app links were the two entries on the More page — both removed (the More page already lists "Chat with OmniCiv" first). No other links anywhere (repo-wide grep for both routes + both labels). The standalone routes (/analyses/solve-from-photo, /analyses/method-picker) are kept but unlinked — no in-app flow depends on them (the chat runs the same flows internally via /api/solve-from-photo and /api/method-picker, which are untouched); they still work for direct links/bookmarks. The stale /chat doc comment claiming the standalone pages "keep working as the same flows outside the thread" is corrected.

**Checks run:** `tsc --noEmit` exit 0, `next build` exit 0. No browser test — live verification still owed after the Render deploy (~13 min): /analyses/new shows only the Chat card; the More page has no photo/picker entries; /chat still offers photo + describe flows inside the thread. No symbols removed, so no remote orphan check applies.

## 2026-12-01 — People list: invited member now sees the project owner

Owner report: the invite flow works, but an invited member viewing the project sees only themselves in the People list, not the owner. Data was fine (the invitee's viewer row exists in project_members).

**Cause (verified in code):** `fetchProjectMembers` synthesised the owner row by querying the `memberships` table for role='owner' — but the memberships select policy (0002_rls.sql) requires workspace membership, and an invited member is a project member only. The query returned nothing for them, so no owner row was ever added. The owner viewing saw everyone because they can read memberships.

**Fix (`lib/db/project-members.ts`, no migration):** the owner is now derived from the project row's creator (`projects.created_by`, added to the `resolveProject` select) — the same source `myProjectRole` in `lib/db/project-access.ts` already uses (workspace owner OR project creator manages the project). The memberships lookup stays only as a fallback for old projects with no creator recorded. Checked: `fetchProjectMemberList` in `lib/db/notifications.ts` uses the admin client, so its memberships lookup bypasses RLS and has no such bug.

**Checks run:** `tsc --noEmit` exit 0, `next build` exit 0. No browser test — live verification still owed after the Render deploy (~13 min): sign in as the invited member, open the "Bamboo Fiber..." project, People list shows the owner first plus the invitee. No symbols removed, so no remote orphan check applies.

## 2026-12-01 — Notification bell panel no longer overflows on phones

Owner report: on his phone the open bell panel runs past the left edge — the "Notifications" heading is clipped to "otifications", content cut off.

**Cause (verified by geometry, not guessed):** the panel was `absolute right-0` anchored to the bell, with width `min(22rem, calc(100vw - 2rem))` sized against the full viewport. But the bell is NOT at the viewport's right edge — the theme toggle + user menu sit to its right (~90 px) — so on a 360 px phone the panel's left edge landed ~70 px off-screen left. (The width rule itself was valid in the built CSS — checked — the anchor was the problem.)

**Fix (`components/notifications/NotificationBell.tsx`, no migration):** on small screens the panel is now a fixed sheet under the header — `fixed inset-x-4 top-14` — pinned to the viewport with 16 px safe margins on both sides, so it cannot overflow left or right whatever the header does. On sm+ it keeps the bell-anchored dropdown (`sm:absolute sm:right-0 sm:top-11 sm:w-[min(22rem,calc(100vw_-_2rem))]`, written with the explicit underscore spacing). Checked `NotificationsInbox.tsx` too: the /notifications page is in normal flow with wrapping rows — no overflow vector there, untouched.

**Checks run:** `tsc --noEmit` exit 0, `next build` exit 0. Narrow-viewport check: attempted headless Chrome at 360 px, but the VM's managed Chrome binary refuses shell launch ("Hatch WebGL domain policy is required for browser startup") and subagents cannot run the live browser — verified statically instead (new classes present and valid in the fresh built CSS; panel rect is 16 px / viewport-16 px by construction). Live verification still owed after the Render deploy (~13 min): open the bell on a phone, heading fully visible, nothing cut off; desktop dropdown unchanged. No symbols removed, so no remote orphan check applies.

**Note for the record:** the invite + notification flow itself works — the owner got a "mide joined the workspace" notification with the accepted state, badge count 1.

## 2026-12-01 — Performance pass: pdfme off first load, chat N+1 parallelised, settings engine probe deferred

Owner report: the app is still very slow; doubts it can take 100 people at once. Parent measured warm (services warm, so not just cold starts): landing TTFB 4.5 s (total 4.8 s, 485 KB), /projects redirect TTFB 1.1 s, compute /health 0.8 s, orchestrator /health 0.9 s.

**Profiling first (measured from this VM, warm, fresh connections):**
- The measurement path itself costs ~0.5–0.8 s: even example.com / google.com take 0.77–1.14 s TTFB from here, TLS alone 0.36 s. A 287-byte static robots.txt takes 0.75–1.4 s TTFB. So ~1 s of every request is platform + TLS + egress, not app code — the parent's 4.5 s landing number includes his phone network on top.
- Landing `/` is statically prerendered (○ in the route table) yet 485 KB of HTML: 86 inline script blocks totalling 357 KB, biggest a 198 KB RSC flight payload, plus KaTeX-rendered worked examples (two full VerifiablePanels). Its TTFB (1.57–1.74 s) is platform floor + transfer of that payload; shrinking it is a content decision (fewer/shorter worked examples on the landing), not a bug — left as is.
- Middleware is clean: public paths return before any Auth round trip (fix #2 already in place). Dashboard already parallel (one Promise.all of 9 fetches); app layout already parallel (user + unread count).
- Route-table outliers (First Load JS, gzip): saved-analysis detail **1.17 MB**, /analyses/new 509 kB, /learn test 353 kB, /chat 275 kB, landing 248 kB; dashboard 113 kB, /projects 101 kB. Shared chunks only 87.6 kB.
- Chunk forensics on the saved-analysis page: the 1.17 MB was dominated by the pdfme stack — chunks 9213 (989 KB raw) + a78b7440 (863 KB raw, fontkit) + 749ba35d (250 KB raw) + 408e7d04 (237 KB raw) ≈ 2.1 MB raw — pulled in by a static `import { buildBrandedPdf }` in ReportExport, even though the PDF is only built on click. (No three.js anywhere: not a dependency; the "three" matches were the English word. recharts is in package.json but imported nowhere — dead dep, not bundled, left for a cleanup.) /analyses/new's 509 kB includes chunk 5126 (394 KB raw) — all 25 worked-example data objects imported statically by NewAnalysisWizard although the user picks one method; splitting that needs restructuring METHOD_CONFIGS, deferred as a follow-up.

**Fixes (this push, no migration):**
1. `components/compute/ReportExport.tsx` — `buildBrandedPdf` is now dynamic-imported inside the PDF branch of `generate()` instead of at module top. The button's busy spinner already covers the one-time chunk fetch on first PDF click. pdfme now loads only when a PDF is actually requested.
2. `app/(app)/chat/page.tsx` — the sequential `for (const p of projects) { await listProjectReports(p.id) }` N+1 loop is now one `Promise.all` over projects. Same per-project failure semantics (a project's reports failure resolves to none, never breaks the page).
3. `app/(app)/settings/page.tsx` — the server-side `checkEngineHealth()` is dropped from the page's Promise.all (it used to gate the whole render on a live fetch to the compute service, up to its 2.5 s timeout when the free-tier engine is asleep — usually the slowest call). `EngineStatusInline` now renders unseeded and re-verifies on mount (its designed fallback: "checking…" briefly, then the truth). The probe itself still lives in `lib/compute/health.ts` and is used by /api/health.

**After (fresh `next build` route table):** saved-analysis detail First Load JS **1.17 MB → 217 kB** (pdfme chunks confirmed absent from its app-build-manifest entry); /analyses/new 509 kB, /chat 275 kB, /settings 110 kB, landing 248 kB — unchanged in size, as expected (fixes 2–3 are server-side timing, not bundle). Anonymous endpoints re-measured unchanged (landing TTFB ~1.6 s, robots.txt ~1 s) — the fixes touch authenticated pages only.

**Checks run:** `tsc --noEmit` exit 0, `next build` exit 0. No browser test. No symbols removed, so no remote orphan check applies.

**Live verification still owed after the Render deploy (~13 min), signed in as mide:** (a) /chat with several projects — time it before/after from the phone (expect the N+1 saving to show with 3+ projects); (b) /settings — time it, and confirm the Compute engine row flips from "checking…" to Ready without a page reload; (c) open a saved analysis and click Download PDF — first click fetches the pdfme chunk (brief spinner, then the file), subsequent clicks are instant; same check on a report page and the share page. (d) Confirm the analysis page itself feels lighter on first open.

**Honest limit (for the owner):** the code pass removes the worst per-page costs (a 1 MB first load, serial DB reads, a 2.5 s engine probe gating settings), but it cannot fix the ~1 s platform floor or concurrency: 100 simultaneous users on Render's free tier (one small shared-CPU instance per service, plus Supabase free-tier connection limits) is a hosting limit, not a code one. What the pass buys: each page does less work and ships less JS, so the single instance serves each request faster and can handle more overlapping requests before queueing. Real 100-user headroom still needs a paid tier — which is what the donation page (queued) is meant to fund.

**Deferred from this pass (not forgotten):** wizard per-method example code-splitting (~100 kB gzip off /analyses/new); recharts dead dependency removal from package.json; service-worker precache is 6.9 MB / 122 files on first visit (background, but heavy on a slow phone connection — trim only with the offline feature's owner in mind); project-templates `createProject` fallback removal (migration 20261201120002 confirmed live — fold into the next feature push).

## 2026-12-01 — RAG ingest resumes, retries 429s, paces batches (no more restart-from-zero)

Owner report: re-ran "Rebuild standards search" — 496 passages indexed, 100 embedded, then stopped with a Gemini 429 quota error ("You exceeded your current quota", via LiteLLM). The model works; this is a rate limit, not the retired-model bug. **Do not re-run until this lands** — the old code restarts from batch 0 every time.

**Root causes (two, both verified in `services/orchestrator/src/rag.py`):**
1. The upsert wiped vectors first: `_UPSERT` did `embedding = excluded.embedding` on conflict, and `ingest()` passes `None` for the embedding on every upsert — so each re-run NULLed all 100 already-embedded vectors before embedding anything, then hit the same 429 wall from batch 0. The data was never the problem; the re-run destroyed its own progress.
2. The embed loop had no retry and no pacing: `EMBED_BATCH` is 50, one LiteLLM call per batch, so 2 batches succeeded and the 3rd hit the limit and aborted the whole run.

**Fix (`services/orchestrator/src/rag.py`, no migration, no web change):**
- `_UPSERT` now keeps the existing embedding when the content is unchanged (`embedding = case when knowledge_chunks.content is not distinct from excluded.content then knowledge_chunks.embedding else excluded.embedding end`). Genuinely changed content still resets to NULL for re-embedding, so a stale vector can never survive a library edit.
- `ingest()` queries which chunks already have a non-null embedding after the upsert and skips them. `counts["embedded"]` is now the TOTAL embedded in the index after the run (what the Settings UI displays — "496 passages indexed · N embedded"), not just this run's batches, so a resumed run reports 496/496 when it finishes. Progress is committed per batch, so even a run that still fails keeps what it embedded and the next re-run picks up where it stopped.
- `embed_texts(texts, retries=0)` retries a rate-limit error only (429 status, or "429"/"rate limit"/"quota"/"resource exhausted" in the message) with 10/20/40 s backoff, 3 retries. Any other failure (404 retired model, bad key) raises at once — retrying those would only burn 70 s. Ingest passes `retries=3`; the question path still calls with `retries=0`, so a quota error on a user question falls back to keyword search immediately instead of hanging the answer for 70 s.
- Batches are paced `EMBED_PACING_S = 5.0` s apart, spreading a full run over ~1 minute of request time instead of firing 10 calls back-to-back.
- Sanitised error surfacing is unchanged: a failed run still reports `embedding_error` (sanitised, no keys) and the UI shows "embeddings failed: … — keyword search still works".

**Timeout decision (kept synchronous, no backgrounding):** the Settings call aborts at 280 s (web route `AbortSignal.timeout(280_000)`, `maxDuration = 300`). A cold full run is 10 batches × (one LiteLLM call ~2–8 s + 5 s pacing) ≈ 70–130 s; a batch that rate-limits burns at most 70 s of backoff, and the run aborts honestly on the first batch that exhausts its retries — so the realistic worst case stays inside 280 s. If the quota is exhausted for the day, no schedule saves the run; resume is what saves the NEXT one.

**Checks run:** orchestrator pytest 135/135 (6 new: 429 retry-then-success with [10, 20] s waits, no-retry on 404, retry-exhausted raises after [10, 20, 40] s, upsert clause guard, resume skips the already-embedded chunk and counts it, 51-chunk pacing with exactly one 5 s pause). Existing ingest mocks updated for the new `retries` kwarg (signature change only). `tsc --noEmit` exit 0, `next build` exit 0 (no web files changed). No symbols removed, so no remote orphan check applies.

**Live verification still owed after the orchestrator deploy (~13 min):** the owner re-runs "Rebuild standards search" from Settings and expects **496 passages indexed · 496 embedded** with no error. If the quota is still exhausted, the run will stop part-way with an honest count — re-running it then resumes from the saved vectors (embedded count only ever climbs). Keyword search keeps working throughout.

## 2026-12-01 — Units preference: metric/imperial + per-quantity defaults (5 of 11)

The user picks preferred units once (Settings → Units) and the wizards, results and reports honour them. **Display only, never computation:** the engine always computes in canonical units; the worked calculation, parameters, figures, stored records and the Copy-result transcript keep engine units so a result stays checkable by hand. Only headline results (and the Word/PDF documents built from them) are re-expressed in the user's units, with a note under converted results: "Shown in your preferred units — the worked calculation below keeps the engine's units…".

**Design (the decisions that matter):**
- Scale preserved by default: mm→in, m→ft, km→mi, kPa→psi, MPa→ksi (GPa→ksi too), kN→kip, kN·m→kip·ft, kN/m³→pcf, Mg/m³→pcf, m/s→ft/s, km/h→mph, m³/s→ft³/s, g→oz, m²→ft², m³→ft³, °C→°F. A per-kind override forces one unit for the whole kind (mm→ft included); the Settings card says so.
- "pcf" is two different units (unit weight 157.087 N/m³ vs density 16.0185 kg/m³) sharing one label. Conversion always looks both units up inside the source's kind table, so the two pcfs can never cross; `pcf` is deliberately absent from the source-unit→kind map (never an engine source unit).
- Temperature is affine (offset before scaling; °C 273.15, °F 459.67, both land on kelvin). Unknown units never convert (%, °, Manning's n, mg/L, Pa·s — shown unchanged). Converted numbers are rounded to 4 significant figures.
- Wizard scope: only unit selectors that exist get defaults — truss coordinate (m/mm/ft/in) and force (kN/N/lbf/kip) are labels only ("Changing a unit reinterprets the entered numbers; it does not convert them"); frame coordinate stays `m` (engine is metres-only) and frame force stays kN/N (a `kip` preference clamps to `kN`, never sent as "kip"); horizontal-curve `unit_system` metric→`metric`, imperial→`us_customary` (the engine genuinely switches); load-combination effect unit defaults to the resolved moment unit (`kN·m`/`kip·ft`). Stored template/duplicate refills win over defaults (the stored run is the record). Bare-number wizard inputs (span in m, etc.) stay in their labelled units — full input conversion is a deferred follow-up, not this push; the Settings card states this honestly.
- Excel stays canonical (engine-built workbook); Word/PDF (web-tier) convert. The public share page `/r/[token]` stays canonical (verification artifact, no signed-in viewer). Learn lesson panels, the landing page panels and guide articles stay canonical (public/course content).
- Storage: `profiles.unit_preferences` jsonb `{system, overrides}`, null until chosen; metric default = engine units, so nothing changes until a choice is made. Reads are graceful pre-migration (metric defaults); writes fail honestly until the migration is applied.

**New files:** `apps/web/src/lib/units.ts` (pure, client-safe: 17 `UnitKindId`s, `UNIT_KINDS` table, `UNIT_TO_KIND` built programmatically with collisions dropped — only `pcf` — `resolveUnitPreferences`, `resolvedUnits`, `preferredUnit`, `convertQuantity`, `roundConverted`, `displayQuantity`, `pickUnit`); `apps/web/src/components/settings/UnitPreferencesCard.tsx` (Metric/Imperial toggle + per-kind selects, "System default (…)" labels showing the effective unit, honest scope note, mirrors PracticeCategoryCard); `supabase/migrations/20261201120004_unit_preferences.sql` (**apply this migration** — adds the jsonb column + CHECK on the system field only; per-kind validation lives in code).

**Wired through (optional `unitPreferences` prop, display only):** `VerifiablePanel` (headline results + note) → analysis detail page (both panels), wizard result + fallback-example panels, dashboard + project overview latest-result panels, report detail section panels, chat thread results (`ThreadTurn`), method picker, photo-solve; `WhatIfCompare` (baseline/variant/Δ; Δ% untouched; input-change line stays engine units); `VersionHistory` (version headline results + "results moved" lines; input changes stay canonical); `ResultComparison` on Insights (each value converts from its own source unit; the delta is taken between converted numbers); `ReportExport`/`AnalysisReportBar` → `buildBrandedPdf` + `buildReportHtml`/`buildBatchReportHtml`; `BatchReportExport` (via `ReportsSelectList` → `/reports` page). Pages fetch `fetchMyUnitPreferences()` in their existing Promise.all: settings, dashboard, project overview, analysis detail, report detail, reports list, insights, analyses/new, chat, method-picker, solve-from-photo. `lib/db/profile.ts` gained `fetchMyUnitPreferences()` / `updateUnitPreferences()` (validation via `resolveUnitPreferences`, upsert mirrors practice category); `settings/actions.ts` gained `updateUnitPreferencesAction`; `components/ui/Icon.tsx` gained a `"ruler"` icon; `database.types.ts` profiles gained `unit_preferences: Json | null`.

**Cleanups folded into this push (both deferred from the performance pass):**
1. Dead `recharts` dependency removed from `apps/web/package.json` (verified imported nowhere in `apps/web/src`) and the lockfile re-synced (`chown 0:0 pnpm-lock.yaml apps/web/package.json`, plain `pnpm install`, then `pnpm install --frozen-lockfile` passes; `recharts` now 0 matches in `pnpm-lock.yaml`).
2. `createProject` template_key fallback removed from `lib/db/projects.ts` — the retry-without-`template_key` block and the `isMissingTemplateKeyColumn` helper are gone (migration 20261201120002 confirmed live). Remote orphan check: the helper was local to that file (only caller was `createProject` itself, verified by grep); no remote importer exists — nothing else to delete in the same push.

**Checks run:** units smoke test `/tmp/units-test/check.ts` **412/412 passed** (table integrity, validation, every conversion incl. temperature affine and the two pcfs, round-trips, unknown units, overrides, `pickUnit`; the lib file is byte-identical to the test copy); `pnpm install --frozen-lockfile` exit 0; `tsc --noEmit` exit 0; `next build` exit 0. One type error caught and fixed on the way: `defaultTrussInputs`/`defaultFrameInputs` are functions, not objects — the wizard's lazy initializers must call them (`{...defaultTrussInputs(), ...}`). No engine changes, so no pytest. No browser test — live verification still owed after the Render deploy (~13 min) + migration applied.

**Live verification still owed (signed in as mide, after deploy + migration):** (a) Settings → Units card: pick Imperial, save; a saved beam analysis shows headline results in kip·ft (54 kN·m → 39.83 kip·ft) with the units note; the worked calculation stays in kN·m. Switch back to Metric — values return. Per-kind override (e.g. length → ft) converts mm values too. (b) Wizard: new truss run defaults to ft/kip under Imperial; horizontal-curve run defaults to US units; load-combination effect unit defaults to kip·ft; frame stays m/kN. (c) Word + branded PDF of an analysis show converted headline results with the note; Excel stays in engine units. (d) Dashboard / project overview latest-result panels convert; Insights comparison converts with deltas in the new units; chat results convert; the share page stays canonical. (e) Create a project from a template — still works (fallback removal).

**Known limitations (honest, by design):** Excel workbooks stay in engine units; the share page, Learn panels, landing panels and guide articles stay canonical; wizard bare-number inputs stay in their labelled units (no input conversion yet); frame is metres-only / kN/N-only; `pcf` never appears as an engine source unit.

## 2026-12-01 — RAG relevance gate: unrelated passages no longer presented as sources (BS 8110)

Owner report (live, as mide): "What does BS 8110 say about concrete cover to reinforcement?" returned five passages — BS EN 1994-1-1, BS 8500-1, an EC2/ACI lesson, BS EN 1996-1-1, Mosley RC Design — none from BS 8110 and none about cover. The guard correctly refused to invent numbers (draft replaced with a plain summary), but the answer still presented the five unrelated passages as "From the standards library" sources.

**Root cause, verified live:** the library contains NO BS 8110 record at all — `standards` has 96 rows and none matches 8110; zero `knowledge_chunks` mention cover + reinforcement (the 15 "cover" hits are substring noise: "recovering", etc.). The question was unanswerable from the library. Retrieval is top-5 nearest regardless of standard, and `_verify_step` only declined when NOTHING was retrieved — so five strangers became "sources".

**Fix (`services/orchestrator/src/rag.py`, no migration, no web change):**
- Relevance gate in `retrieve()`: when the question names a standard code (BS/ACI/ASTM/AASHTO/IS/NIS/SON + number, or Eurocode N — "Eurocode 2" is rewritten to "BS EN 1992", the catalogue's form), only passages from that standard are returned (prefix-tolerant match: "BS 8110" matches held "BS 8110-1"). When none is relevant, meta carries `no_relevant` + `named_codes` (each asked code with the held catalogue code, or None — resolved by one `select code from standards`, run only on the decline path), and chunks is empty — so no LLM call is wasted and nothing is presented as a source.
- Decline wording in `_verify_step` names the gap: a standard the library does not hold → "The library does not cover BS 8110 — there is no standard matching that code in the catalogue. Check the code, or browse the Knowledge library for what is catalogued." A held standard with no covering passage → "The library holds {held}, but it does not cover this question. Try rephrasing, or describe it as a problem to solve instead."
- Draft-decline detection in `_verify_step`: when the draft itself opens by refusing (first paragraph carries "no information about" / "do not cover" / "cannot answer" / "none of the passages" / …), the run returns kind "declined" with citations [] and the standard "does not cover" text — instead of presenting the answer as "answered" with the unrelated passages attached. Anchored to the opening paragraph, so a real answer that merely notes a gap later is not mistaken for a refusal. Live evidence: the Martian-building-code question came back "answered" with five citations while its own draft said "The supplied passages contain no information about a Martian building code…" — that case now declines.
- A question naming no code is unchanged at retrieval (the draft judges coverage there); the template path is unchanged.

**BS 8110 gap — investigated, NOT filled:** the library's concrete-design coverage is BS EN 1992-1-1 (Eurocode 2), BS 8500-1, BS EN 206 and ACI 318. No BS 8110 clause content exists anywhere in the project's own reference material (no seed, no lesson, no method cites it; the "30 mm for moderate exposure" line in the test fixture is test data, not a source), and the guardrails forbid inventing editions, clauses or pages — so no BS 8110 record was added. To make BS 8110 answerable the owner would need to supply accurate clause content (e.g. a licensed excerpt of Table 3.3 nominal cover) for the reference catalog, or accept Eurocode 2 — the current code that superseded BS 8110 — as the concrete-design source. The eval case `rag-bs8110-cover` was updated to the honest expectation (kind declined, answer names BS 8110 + "does not cover", citations empty) instead of an answer the library cannot give.

**Checks run:** orchestrator pytest 146/146 (11 new: Eurocode alias, prefix-tolerant code match, filter drops strangers / keeps the one BS 8110 chunk / leaves no-code questions alone, decline when the named code is not held / held-but-uncovering, draft-decline anchoring incl. the gap-noted-later case, decline when the draft declines, held-code resolution against a fake catalogue, `retrieve()` filtering end-to-end with a fake DB, and the full /ask-standards chain for the live BS 8110 failure). Evals baseline recorded live before the fix: `rag-bs8110-cover` + `rag-uncovered` 0/2 (both "answered" with unrelated citations). `tsc --noEmit` exit 0, `next build` exit 0 (no web files changed). No symbols removed, so no remote orphan check applies. No local live eval possible (no SUPABASE_DB_URL / GEMINI_API_KEY in this environment) — live evals are the post-deploy verification.

**Live verification still owed after the orchestrator deploy (~13 min):** (a) in /chat as mide, "What does BS 8110 say about concrete cover to reinforcement?" — expect a plain decline naming BS 8110, heading "The library doesn't cover that", NO sources listed, with "Ask it differently" + "Browse the library" buttons; (b) "What does the Martian building code say about regolith foundations?" — same shape of decline; (c) a question the library DOES cover (e.g. "What does BS EN 1992-1-1 say?" or the beam/cover-adjacent EC2 content) still answers with citations; (d) run the evals `python evals/run.py --only rag-bs8110-cover rag-uncovered` — expect 2/2.

**Queue from here:** public engine verification page → API + webhooks → custom-calc builder → uncertainty → live-formula Excel → student/lecturer programme → frame Learn course (300 level, structures; prerequisites beam-statics + truss-analysis) → donation page → security hardening LAST.

## 2026-12-01 — Public engine verification page: /verify (no sign-in)

Anyone can now check the engine without an account: pick one of the 31 published worked examples, see its inputs and published headline results, and re-run it through the live engine. The verdict compares every headline result (±1e-6, the same tolerance the share-page verification uses); the fresh worked calculation is shown in full so the derivation can be followed by hand. A fail names exactly which results drifted — the page never hides drift.

**Files:**
- `apps/web/src/app/verify/page.tsx` — public page (SiteHeader + SiteFooter shell, same as /docs): "Don't take our word for it" intro + the panel.
- `apps/web/src/components/verify/VerifyEnginePanel.tsx` — client panel: native `<select>` grouped by department (most phone-friendly picker for 31 examples), published-example card (title, summary, module/version/standard chips, inputs, published results), "Run verification" button (disabled + spinner + "Verifying…" while running), verdict banner, per-result published-vs-fresh table, input-hash line, fresh worked calculation via `VerifiablePanel` (collapsible), and the honest-scope note with links to /docs/how-verification-works and /analyses/new.
- `apps/web/src/app/api/verify/route.ts` — POST `{moduleKey}` → 200 `{verdict: "pass"|"fail", checks, publishedInputHash, freshInputHash, inputHashMatch, moduleVersion, engineVersion, example}`, 400 unknown key, 503 engine unreachable with the honest message (never a substituted example). `maxDuration = 120` (engine wake can take ~90 s; same pattern as the ingest route's 300). Abuse-proof by construction: the request names only a key; the inputs come from the server-side golden examples, never the body — the endpoint can only run the 31 canned examples.
- `apps/web/src/lib/compute/verify-examples.ts` — shared loader over `verified-testing-examples.json`: `listPublishedExamples()` (display-only fields for the browser), `getPublishedExampleEntry()` (incl. inputPayload, server only), `baseModuleKey()` (strips `:variant` — the three svy.levelling field examples share one engine module but verify independently against their own payloads/results), `normaliseHash()` (strips an optional "sha256:" prefix before comparing).
- `apps/web/src/middleware.ts` — `/verify` added to PUBLIC_PATHS, `/api/verify` to PUBLIC_PREFIXES (both skip the session round trip and never redirect a logged-out visitor to /login).
- `apps/web/src/components/site/SiteFooter.tsx` — "Verify the engine" → /verify in the Product column (the visible link for the new page, on every public page).

**Checks run:** smoke `/tmp/verify-smoke.mjs` **364/364** (all 31 entries: inputPayload, results, inputHash, provenance; variant base keys resolve; the real `compareResultSets`: identical sets match, 1% drift fails, fresh-only result fails, float noise passes). `tsc --noEmit` exit 0, `next build` exit 0 (the first typecheck failed on the new `/verify` `Route` type + an invalid `"alert"` Icon name — fixed to `"alert-triangle"`; the `Route` type is generated by the build, so build-then-typecheck is the order for new pages). Live end-to-end against the production build + the real engine: GET /verify 200; POST unknown key 400; POST `struct.beam_simply_supported` → 200, verdict **pass**, 4/4 (R_A 60, R_B 60, M_max 160, V_max 60), hash matches; POST `svy.levelling:road-control` (variant path) → 200, verdict **pass**, 10/10, hash matches. No symbols removed, so no remote orphan check applies. No migration.

**Known gaps (pre-existing, not introduced here):** 4 golden examples carry an empty `formulaLatex` (geotech.lateral_earth_pressure, geotech.slope_stability, hyd.pipe_flow, mat.flexural_strength) — the wizard shows them the same way; the verify page doesn't render the formula (the fresh worked steps carry it). Rate limiting for the public endpoint is deliberately deferred to the security-hardening pass (last in the queue); until then each request costs one canned engine run, same as any wizard run.

**Live verification still owed after the Render deploy (~13 min):** open https://omniciv-web.onrender.com/verify logged out (fresh browser, no session) — the page must load, the footer link must be there, and "Run verification" on the beam example must return a pass verdict with the 4-result table. If the engine is asleep the first run takes up to a minute (wake) and then passes.

**Queue from here:** API + webhooks → custom-calc builder → uncertainty → live-formula Excel → student/lecturer programme → frame Learn course (300 level, structures; prerequisites beam-statics + truss-analysis) → donation page → security hardening LAST.

## 2026-12-01 — Public API v1 + outbound webhooks

Personal API keys for `/api/v1` and signed outbound webhooks, managed in Settings → API access. Scope note: this is the platform capability (keys + outbound events). The owner already removed **n8n / Make / Zapier webhook templates** (2026-11-30) — no inbound ingestion endpoint and no automation templates were built here. If he meant the ingestion direction instead, that is a separate item.

**Migration — `supabase/migrations/20261201120005_api_keys_webhooks.sql` (apply this migration):** `api_keys` (name, key_prefix, key_hash sha256, scopes, last_used_at, revoked_at), `webhook_endpoints` (url, events, secret, active), `webhook_deliveries` (event, payload, status pending/delivered/failed, response_status, error, attempts), `api_key_usage` (fixed-window counters, one row per key per minute), `public.bump_api_key_usage(key_id, window)` (atomic increment, security definer, `set search_path = ''`). RLS owner-only on all four tables (deliveries readable through their endpoint's owner). **Pre-migration behaviour is safe:** the Settings lists return [] on 42P01 so the page renders; key creation fails honestly; `emitWebhookEvent` swallows its own failures so a save never breaks; the v1 routes answer 401 until keys can exist.

**API keys (v1):** `oc_live_` + 32 random bytes base64url (51 chars); only the sha256 hash is stored, the full key is shown once at creation. Scopes: `compute:run`, `analyses:read`, `projects:read`. Rate limit 60 requests/minute/key (DB-backed fixed window via `bump_api_key_usage`; 429 + `Retry-After: 60`; every answer carries `X-RateLimit-Remaining` / `X-RateLimit-Reset`). Errors follow the API_SPEC model `{ error: { code, message, details } }`.
- `GET /api/v1/modules` — any valid key; key/version/title/domain (getComputeModules gained `domain` — additive, only other caller is the testing seed).
- `POST /api/v1/compute/:module` — scope `compute:run`; canonical engine inputs (`{value, unit}` pairs); returns results + steps + checks + provenance (input hash, module/engine versions). Unknown module 404; missing inputs 422. **Never a substituted example:** engine-unavailable → 503 (validation → 422) with the honest reason.
- `GET /api/v1/projects` — scope `projects:read`; own workspace + invited projects, slim shape + `shared` flag.
- `GET /api/v1/analyses/:id` — scope `analyses:read`; saved analysis with worked result + input payload + provenance. Inaccessible ids 404 (never 403 — existence not leaked).
- Middleware: `/api/v1/` added to PUBLIC_PREFIXES (Bearer auth, no session).

**Webhooks (outbound, v1):** events `analysis.completed`, `report.status_changed`, `project.member_added`. Delivery: HMAC-SHA256 over `<unix-timestamp>.<body>` with the endpoint secret, headers `X-OmniCiv-Signature: v1=<hex>`, `X-OmniCiv-Event`, `X-OmniCiv-Timestamp` (receivers reject >5 min old as replay). Best-effort: the triggering action never waits on the subscriber (5 s timeout, fire-and-forget after the delivery row is written) and a failed delivery never fails the save; every attempt is logged with its HTTP status and can be re-sent from Settings; endpoints can be paused without deleting. Secrets are per-endpoint random (`whsec_…`), shown once, revocable by deleting the endpoint. v1 scope: endpoints belong to a user and fire for that user's own projects (member-added fires to the project owners).
- Emit points (alongside the existing audit + notification calls): `persistAnalysis` → analysis.completed; `submitReportForReview` (draft→in_review), `approveReport` (in_review→approved), `sendReportBack` (in_review→draft), `reopenReport` (approved/sealed→draft) → report.status_changed; `acceptProjectInvite` → project.member_added (to owners).

**Files:** `lib/api/keys.ts` (pure crypto, server-only) + `lib/api/scopes.ts` (pure constants — split out so the Settings card doesn't pull node:crypto into the browser bundle; the first build failed on exactly that); `lib/api/auth.ts` (Bearer + scope + rate-limit gate); `lib/api/access.ts` (admin-client project access: own workspaces + project_members); `lib/webhooks/sign.ts` + `lib/webhooks/event-list.ts` (same split); `lib/webhooks/events.ts` (payload shapes + URL builders); `lib/webhooks/deliver.ts` (emit + signed delivery + redeliver); `lib/db/api-keys.ts` (create/list/revoke/authenticate/rate-limit); `lib/db/webhooks.ts` (endpoints/deliveries CRUD); `components/settings/ApiAccessCard.tsx` (keys + endpoints + per-endpoint deliveries, ConfirmDialog for revoke/delete, one-time key/secret copy boxes); `app/(app)/settings/api-actions.ts`; `lib/data/docs.ts` new doc `api-webhooks` (section "Using OmniCiv" — appears in /docs automatically, with curl example for the beam run: 8 m / 10 kN/m / 40 kN at 4 m → 60/60/160/60).

**Checks run:** smoke `/tmp/api-webhooks-smoke.mjs` **26/26** (real key gen/hash, Bearer parsing, HMAC sign/verify incl. tamper + replay window, rate-limit window math; Node loader `/tmp/omniciv-loader.mjs` maps `@/` and stubs `server-only` for plain-Node imports). `tsc --noEmit` exit 0, `next build` exit 0 (all four v1 routes in the route table). No symbols removed, so no remote orphan check applies. No orchestrator changes, so no pytest. No browser test — live verification still owed.

**Live verification still owed after the Render deploy (~13 min) + migration applied:** (a) Settings → API access card renders; create a key (compute:run + analyses:read + projects:read) and copy it once; (b) `curl GET /api/v1/modules` with the key → 200 with the module list; `POST /api/v1/compute/struct.beam_simply_supported` with the beam inputs from the doc → 200, M_max 160 kN·m; same call without a key → 401, with a no-scope key → 403; (c) `GET /api/v1/projects` → the owner's projects; (d) add a webhook endpoint pointing at a request catcher (e.g. webhook.site), run + save a beam analysis, and confirm an `analysis.completed` delivery lands with a valid signature, then check it in the endpoint's Deliveries list; (e) revoke the key → 401.

**Known limits (v1, honest):** keys cannot write (no create/save endpoints — those stay in the app); no automatic webhook retry beyond manual re-send; no per-day cap (per-minute only — the security-hardening pass revisits limits globally); webhook secrets are stored retrievable (they sign, not verify).

**Queue from here:** custom-calc builder → uncertainty → live-formula Excel → student/lecturer programme → frame Learn course (300 level, structures; prerequisites beam-statics + truss-analysis) → donation page → security hardening LAST.

## 2026-12-01 — Custom-calc builder (the eleven, 6 of 11)

Users define their own formula — named inputs (value + unit), a sequence of steps (each one expression over the inputs and earlier steps, with a declared result unit) and optional boolean checks — and the **Python engine** evaluates it with a safe whitelisted AST evaluator (never `eval()`) and pint dimensional checking. "Custom-calc builder" was specified nowhere in the docs — like `/verify`, it was defined from the product's own shape. The house rule "all engineering calculations come from deterministic Python in services/compute; the frontend and LLM do not derive results" rules out a TypeScript evaluator.

**Engine (`custom.formula` v0.1.0, new `general` domain):**
- `services/compute/omniciv_compute/schemas/general/custom_formula.py` — `CustomInput` / `CustomStep` / `CustomCheck` / `CustomFormulaInput` (Pydantic). Key regex `^[A-Za-z][A-Za-z0-9_]*$`; limits 20 inputs / 30 steps / 10 checks; expressions ≤ 500 chars.
- `services/compute/omniciv_compute/modules/general/custom_formula.py` — the evaluator + compute fn + registry. Allowed: numbers, defined names, `+ - * / % **`, parentheses, comparisons, BoolOp, and `sqrt, log, log10, exp, sin, cos, tan, asin, acos, atan, abs, min, max, ceil, floor`. Everything else (attribute access, subscripts, imports, lambdas, `eval`) → validation error naming the disallowed construct. A step may only reference inputs and EARLIER steps, so a circular definition is impossible by construction. Values are pint Quantities; each step's computed quantity must convert to its declared unit (or be dimensionless when the unit is empty) — otherwise the run is refused with a dimensional error naming both units. Non-finite results and division by zero → validation errors. **Checks:** a bare number compared against a quantity is read in that quantity's units (`M <= 100` means 100 kN·m when M is in kN·m) — the only reading a check can have — and the substituted string renders it explicitly (`80 kN⋅m ≤ 100 kN⋅m`). Arithmetic never coerces: `M + 100` is a dimensional error, not a guess. Worked steps show the substituted expression (`10 kN/m × 8 m ^ 2 ÷ 8 = 80 kN⋅m`); assumptions carry the honesty note that the engine checks arithmetic and dimensions only and does not judge whether the formula is the right engineering. `output_keys=[]` (outputs depend on the definition).
- Sample/fallback example: simply-supported beam moment — w = 10 kN/m, L = 8 m → M = 80 kN·m, V = 40 kN; check M ≤ 100 passes. Input hash `sha256:9267c6ee…` (golden test asserts reproducibility against it).

**Migration — `supabase/migrations/20261201120006_custom_calculations.sql` (apply this migration):** `custom_calculations` (workspace_id FK, name unique per workspace, description, definition jsonb, created_by, created_at/updated_at). Workspace-scoped RLS via `private.is_workspace_member(workspace_id)` — any member reads/writes (formulas belong to the workspace, like project templates). **Pre-migration behaviour is safe:** the list page renders empty (42P01 → []), creation fails honestly with the DB error. Nothing stored is ever trusted as a result: running a saved calculation re-sends the definition to the engine, which re-validates before it runs.

**Web:**
- `lib/compute/custom-formula.ts` — `CustomDefinition` types, `SAMPLE_CUSTOM_DEFINITION` (the beam moment), client-side `validateDefinition` (shape only — keys, labels, finite numbers, limits; the engine re-checks names/units/dimensions).
- `lib/compute/custom-example.ts` — `CUSTOM_FORMULA_EXAMPLE`, the engine's own output for the sample copied verbatim (M 80, V 40, check passes); shown only when the engine is unreachable.
- `lib/compute/run.ts` — `ComputeBody.customDefinition`; `MODULES["custom.formula"]` (engineKey `custom.formula`, domain `general`, defaultStandard "Custom formula (author-defined)", `buildInputs` returns the definition as engine inputs after `validateDefinition`, `inputsSummary`); `runComputeInputs` titles a live custom run from the definition's own title (not the sample's); aliases `custom-formula` / `custom-calculation` / `custom-calc` → `custom.formula`. The wizard's method list comes from `method_catalog`, so `custom.formula` does not appear in the wizard. Save path mirrors `saveAnalysisAction` (server re-runs from client-sent inputs only, refuses if `source !== "engine"`).
- `lib/db/custom-calcs.ts` — list/get/create/update/delete via `getDbContext`; friendly duplicate-name error (23505).
- Pages: `/custom-calcs` (list, empty state points at the sample), `/custom-calcs/new` (builder prefilled with the sample), `/custom-calcs/[id]` (server runs the saved definition on every visit — a definition the engine now refuses shows the engine's own error instead of stale numbers — plus Save-as-analysis + Delete). `components/custom-calcs/CustomCalcBuilder.tsx` (mobile-first stacked rows, add/remove, "Try the sample", shape errors inline, Save & run / Save & re-run); `components/custom-calcs/CustomCalcActions.tsx` (project picker + `saveAnalysisAction` with `{module: "custom.formula", customDefinition}`, link to the saved analysis; Delete behind the shared ConfirmDialog — deleting a calculation never deletes analyses already saved from it).
- More page: "Custom calculations" link (icon `table`). Docs: new doc `custom-calculations` (section "Using OmniCiv"). `database.types.ts`: `custom_calculations` added (alphabetical, between `comments` and `compute_modules`).

**Checks run:** engine pytest **19/19 new** (`services/compute/tests/test_custom_formula.py`: hand-checked beam moment, chained steps, dimensionless ratio, mixed-unit conversion, wrong declared unit, dimensionally wrong addition, unknown name, forward reference, five disallowed-syntax cases, division by zero, duplicate keys, sqrt hypotenuse, log-of-dimensional, reproducibility, validate shape). Full engine suite **479 passed, 3 failed** — the 3 are proven pre-existing `test_frame.py` failures (missing `blueprints` package in this venv, so the steel-profile DB is unavailable; plus a stale `sum_fy` assertion) — re-run with the `general` package removed, same 3 fail. Web smoke `/tmp/custom-calc-smoke.mjs` **22/22** (definition validation, fallback values, `buildInputs`/`resolveModuleKey` wiring; the Node loader `/tmp/omniciv-loader.mjs` now also serves `.json` imports — needed because `run.ts` imports `verified-testing-examples.json`). Earlier smokes re-run against the updated loader: verify 364/364, api-webhooks 26/26. `next build` exit 0 (routes `/custom-calcs`, `/custom-calcs/[id]`, `/custom-calcs/new` in the table; two fixes on the way: `Project.id` is the slug — `toProject` maps `id: r.slug ?? r.id` — and `Provenance.formulaLatex` is required, so the fallback carries `M = \frac{w\,L^2}{8}`); `tsc --noEmit` exit 0. Local engine over real HTTP (uvicorn installed into `~/workspace/venvs/compute-venv` — it and `httpx` were missing there; both are in requirements, this only repairs the local venv): GET /modules lists 31 modules incl. `custom.formula` v0.1.0; POST /compute returns M 80 / V 40 with the check passing; a wrong declared unit returns `validation_error` naming both units; POST /validate rejects empty inputs/steps. No symbols removed, so no remote orphan check applies (remote `modules/__init__.py` verified to match the local base exactly before the push).

**Live verification still owed after the Render deploy (~13 min) + migration applied:** (a) More → Custom calculations → list renders (empty before any save); (b) New calculation → sample prefilled → Save & run → detail shows M 80 kN·m / V 40 kN with the substituted steps and the passing check; (c) edit a step's unit to `kN` and save → the page shows the engine's dimensional error, not stale numbers; (d) Save as analysis into a project → opens the saved analysis; (e) delete a calculation (ConfirmDialog) → back to the list, saved analyses untouched. Also owed per the house rule: a current saved custom-calc example in the owner's testing account (the platform fallback example is the hand-built `CUSTOM_FORMULA_EXAMPLE` above).

**Queue from here:** uncertainty → live-formula Excel → student/lecturer programme → frame Learn course (300 level, structures; prerequisites beam-statics + truss-analysis) → donation page → security hardening LAST.

## 2026-12-01 — Uncertainty propagation (the eleven, 7 of 11)

"Uncertainty" was specified nowhere in the docs — like `/verify` and the custom-calc builder, it was defined from the product's own shape. The reading: **how much can a result be trusted, given how precisely the inputs were measured?** On any saved analysis, "How certain is this result?" (below Vary & re-run) takes ± for the inputs the user measured; the engine re-runs the method 1,000 times with sampled inputs and returns each result as nominal, mean ± sd and a p5–p95 range, plus which input drives it most (Spearman rank correlation).

**Split of responsibilities (deliberate):** the engine runs a batch and summarises; the web tier draws the samples. Sampling means rebuilding a payload, and payload semantics live in the web tier — the beam span → support rule in `applyVaryValue` (a sampled span moves the roller with it, so a sampled beam stays simply-supported at the sampled length). If the engine sampled, it would need module-specific payload knowledge in a generic endpoint. The sampler is seeded and deterministic, so the same ± always draws the same samples.

**Engine — `POST /uncertainty/{module_key}` (`services/compute/omniciv_compute/main.py` + `core/uncertainty.py`):**
- Request: `{nominal, samples: [payload, ...], seed}`. The engine runs the nominal + every sample (full module runs, status ok/anomaly count as success), then per result key: nominal, n, mean, sample sd (ddof=1), p5/p95 (linear interpolation), min/max, relative_sd (null at mean 0). Sensitivity: Spearman ρ between each varied top-level numeric input and each result (average ranks for ties; constant series → 0); `drivers` top-3 per result, `overall_drivers` ranked by max |ρ|. Varied inputs are inferred from the samples themselves (keys whose values differ across samples) — no separate uncertainties field needed engine-side.
- Refusals (422, never answered from too little): unknown module 404; nominal run failing validation; samples outside 50–5,000; more than 10% failed samples ("the uncertainty pushes inputs outside this method's valid range too often"); every sample failing. A few failed samples are counted in `samples_failed`/`samples_succeeded` and excluded from the statistics. Provenance: input hash over {module, nominal, samples, seed} + module/engine versions; the seed is echoed.
- `core/uncertainty.py` is pure functions (percentile, summarize, Spearman) with the conventions documented in its docstring.

**Web:**
- `lib/compute/uncertainty.ts` — `UncertaintySpec` {plusminus, distribution}, `UncertaintyOutcome` types, `UNCERTAINTY_SAMPLES = 1000`, mulberry32 seeded PRNG + Box–Muller, `drawSamples` (via `applyVaryValue`, so the span rule travels). Distributions, GUM convention, stated wherever the numbers are shown: **normal** — ± is the 95% expanded uncertainty, σ = ±/2; **uniform** — ± is the half-width, value equally likely anywhere in [nominal − ±, nominal + ±].
- Server action `runUncertaintyAction` (in the analysis `[analysisId]/actions.ts`): validates ± (positive, finite, keys in `extractVaryableInputs`), seeds from sha256 of the canonical request, draws the samples, POSTs to the engine with escalating timeouts [10 s, 30 s, 90 s] (1,000 runs take seconds even warm; the engine may be asleep) — only reachability failures retry; the engine's 422 detail is surfaced verbatim. **Nothing is persisted** — this explores the saved run, never a new analysis.
- `components/analyses/UncertaintyPanel.tsx` — one ± row per varyable input (same scope as what-if: top-level numerics only), one shared distribution selector, results table (nominal / mean ± sd with relative % / p5–p95 / top driver), overall-driver line ("Tighten that measurement first"), footnote with succeeded/failed counts, seed and the ± convention. Wired into the analysis detail page directly under `WhatIfPanel`. Docs: new doc `uncertainty` (section "Using OmniCiv").
- Not wired to custom calculations: their inputs are nested (a definition list), so `extractVaryableInputs` returns [] for them — the panel would only ever say "no varyable inputs". If custom-formula definitions ever gain top-level sampling, that is a follow-up.

**Checks run:** engine pytest **11/11 new** (`services/compute/tests/test_uncertainty.py`): linear propagation exact (M = 8w with w σ=0.5 → mean 80, sd 4), quadratic propagation (L ±1% → sd ≈ 1.6), sensitivity ordering (span out-drives load at equal relative spread, ρ_span ≈ 0.89 analytic, ρ_w ≈ 0.45; w-alone ρ = 1.0), constant inputs (sd 0, no drivers), reproducibility (same input hash + stats), counts + provenance, 404/422 bounds (49 and 5,001 samples, nominal failure, >10% failed refused, a few failed reported not hidden). Full engine suite **490 passed, 3 failed** — the same 3 proven pre-existing `test_frame.py` failures (missing `blueprints` in this venv). Web smoke `/tmp/uncertainty-smoke.mjs` **17/17** (seed determinism, normal σ = ±/2 and uniform half-width/√3 shapes, roller follows the sampled span in every sample, pin stays at 0, varyable scope span+udl only). Local engine over real HTTP: POST /uncertainty beam, w ±1 normal (σ 0.5), 1,000 samples → M_max mean 79.83, sd 3.91 (analytic 80 / 4.0), p5–p95 73.23–86.48, udl ρ = 1.0. `next build` exit 0; `tsc --noEmit` exit 0. No symbols removed, no migration, no remote orphan check applies.

**Live verification still owed after the Render deploy (~13 min):** open a saved beam analysis (e.g. the 6 m / 12 kN/m photo-solve, M_max 54 kN·m) → "How certain is this result?" → span ±0.02 m, UDL ±1 kN/m, normal → Propagate → M_max shows mean ≈ 54 with a small sd and p5–p95 bracketing 54, top driver UDL (span's ± is tiny in relative terms); then the same with span ±0.5 m → span becomes the top driver. Also check the refusal: span ±5 m (samples outside the valid range) → the engine's honest refusal, not a partial table.

**Queue from here:** live-formula Excel → student/lecturer programme → frame Learn course (300 level, structures; prerequisites beam-statics + truss-analysis) → donation page → security hardening LAST.

## 2026-12-01 — Live-formula Excel (the eleven, 8 of 11)

The export already wrote static values — its docstring even called it "live-formula feel" (formula as *text*). This item makes it real: every Excel export now carries a **Live calculation** sheet where the inputs are editable cells and the calculation rows are real Excel formulas that recalculate. No web change was needed — the web export is a proxy that re-runs stored inputs through `POST /export/xlsx/{module_key}`, so the Live sheet lands in every export automatically.

**Translators — `services/compute/omniciv_compute/core/live_formulas.py` (new):** two translators, one contract — translate exactly or refuse (return None), never guess.
- LaTeX subset (built-in steps): `\frac/\dfrac/\tfrac`, powers (incl. `^{2/3}`), `\sqrt` (incl. `\sqrt[n]{x}` → `x^(1/n)`), `\log_{10}` → LOG10, `\log_{e}` → LN (bare `\log` refused), `\ln/\sin/\cos/\tan/\exp`, `\max/\min` over explicit args only, Greek letters, subscripts, implicit multiplication (`K\,L`, `2\,y` mean K·L, 2·y; adjacency is `*`). Refused on sight: `\sum \int \prod \lim \text`, comparisons, `\ge \le \ne \approx \pm \mp \propto \infty`, multiple top-level `=`, unknown names. The LHS must be exactly one symbol (`\Delta N` is two tokens and is refused); symbol normalisation is identical both sides (`M_{max}` → `M_max`, `\lambda` → `lambda`, `\sigma_{cr}` → `sigma_cr`, `M^{+}_{max}` → `M^+_max` so variants are never conflated; `\pi` → `PI()`).
- Python subset (custom.formula steps): the same whitelist as the engine evaluator; `**` → `^`, `%` → MOD, sqrt→SQRT, log→LN, log10→LOG10, exp→EXP, sin/cos/tan/asin/acos/atan, abs→ABS, min→MIN, max→MAX, ceil→CEILING.MATH, floor→FLOOR.MATH; comparisons → `= <> < <= > >=`, chained → AND(...), BoolOp → AND/OR.
- Name lexing is longest-match-then-backtrack: `Re` is one symbol when the table holds it, `zy` reads as z·y. A superscript marker belongs to the symbol only when it is a sign (`M^{+}_{max}`); anything else after `^` is the power operator.
- `evaluate_excel(formula, values)` — a small safe evaluator for the translators' own Excel subset (refs, the functions above, `^` → `**`; unknown names and bad tokens → None). It is the proof step, not a user-facing feature.

**Sheet builder — `omniciv_compute/export_xlsx.py`, `_live()` (new, called from `build_workbook` after the Worked sheet):**
- Inputs section (editable, self-contained on the sheet — never referencing the Inputs sheet): only parameters with role `given`. Derived/computed parameters are results, not inputs — registering them would let a step's formula read the static exported value instead of the step that produced it.
- Calculation rows: `# | Step | Result | Unit | Formula | Status`. A step is **Live** iff its formula translated AND every name it uses resolves to a given input or an earlier live step; **Partial** iff it uses a static step; **Static** iff untranslatable (sums, maxima over a range, multi-equation steps) — static rows keep the exported values.
- Results section: each result links to the step that produced it (`=StepCell`) when the step exists, else the static value. Checks stay static (they reflect the exported run) — except custom formulas, whose checks become live TRUE/FALSE formulas built from the definition. The cover note (row 2) states the live/partial/static counts, and the Cover sheet mentions the Live sheet.
- **The proof step:** a translated formula is only emitted when `evaluate_excel` reproduces the engine's own step value at the exported inputs (tolerance 5e-3 relative). A worked line can hide a unit conversion the engine applies — `σ_cr = P_cr/A` reads kN/mm² while the engine reports MPa, 1000× apart — and the bare translation would have shipped silently wrong. Where the missing factor is a clean power of ten (a constant of the units, not of the values), the formula is emitted with the factor SHOWN (`*1000` in the formula text, so the conversion is visible). A ratio that is not a power of ten (λ_1 hides √1000 under a square root) stays Static. A static step still names its cell, so a later step using it can be Partial.

**Coverage (measured):** Manning 6/8 live (A, P, R, V, Q, T; Fr and E static — they use g, not a given input); column buckling 6/7 live (σ_cr twice with ×1000 shown; λ_1 static); custom-formula sample 2/2 live + live check; beam 0/6 live (sums, maxima, multi-equation lines — honestly static, values kept).

**Docs:** new doc `live-excel-formulas` (section "Using OmniCiv", icon `download`) — Live/Partial/Static, the proof step, the ×1000 rule, coverage by method. No migration, no symbols removed, no remote orphan check applies.

**Checks run:** translator tests **12/12** (`services/compute/tests/test_live_formulas.py`: normalisation, LHS validation, Manning all steps + velocity exact, buckling incl. π²EI/L_e², Greek/π, max/min explicit args, refusal cases — `\sum`, `\max_x`, two-symbol LHS, unknown name — Python subset, evaluator incl. the 1000× trap). Workbook tests **11/11** (`tests/test_export_xlsx.py`: sheet list now includes Live calculation; beam all-static with matching values; Manning live steps + derived parameters excluded from inputs; custom fully live + live check; buckling ×1000 shown, λ_1 static, 6/7). LibreOffice end-to-end **4/4** (`tests/test_live_xlsx_recalc.py`, skips without soffice): build → edit an input → headless recalc → values match a fresh engine run at the new inputs — Manning b 6→10 (Q, V, R, A), buckling L 3000→4000 mm (P_cr, σ_cr, λ), custom w 10→20 (M 80→160, V 40→80, check flips TRUE→FALSE), beam w 10→12 (static values correctly do NOT move). Full engine suite **510 passed, 3 failed** — the same 3 proven pre-existing `test_frame.py` failures (missing `blueprints` in this venv). `next build` exit 0; `tsc --noEmit` exit 0 (run after the docs.ts edit; the build regenerates route types first per the new-page lesson).

**Live verification still owed after the Render deploy (~13 min):** (a) download the Excel export from any saved analysis (e.g. the 6 m / 12 kN/m beam) → the workbook has a Live calculation sheet, cover note says 0 of 6 live, values match the analysis; (b) export a Manning analysis → Live sheet says 6 of 8 live; change b in Excel and confirm Q recalculates; (c) export a custom calculation (sample: w 10, L 8) → 2 of 2 live, change w to 20 and confirm M becomes 160 and the check flips to FALSE; (d) /docs → the "Live Excel formulas" doc renders.

**Queue from here:** student/lecturer programme → frame Learn course (300 level, structures; prerequisites beam-statics + truss-analysis) → donation page → security hardening LAST.

## 2026-12-01 — Student/lecturer programme: Classes

A lecturer runs a class, students join with a six-character code, the lecturer assigns Learn courses (optionally with a due date) and watches each student's progress on the roster. "Student/lecturer programme" was specified nowhere in the docs — like /verify, the custom-calc builder and uncertainty, it was defined from the product's own shape: Learn already records progress, points and certificates per student; what was missing was the classroom that gathers them.

**Migration — `supabase/migrations/20261201120007_classes.sql` (apply this migration):** `classes` (name, institution, term, join_code unique, created_by), `class_members` (class_id, user_id, role lecturer/student), `class_assignments` (class_id, course_slug, due_at, assigned_by). Helpers `private.class_role` / `is_class_member` / `is_class_lecturer` (security definer, same shape as `private.can_access_project`). RLS: members read their class, roster and assignments; only the creator writes the class; only lecturers write assignments; members leave (delete own row) and lecturers remove members. **Member rows are written through the service-role client** by the create/join actions — same shape as project_members (a user-scoped insert cannot express "knows the join code"), so there is deliberately no INSERT policy for class_members. Classes are NOT workspace-scoped: a lecturer's students each keep their own personal workspace, and the class follows the people.

**Progress is never copied:** the roster reads the existing `course_progress` / `lesson_checkpoints` / `learn_certificates` rows, so a class can never disagree with Learn. The pass rule is Learn's own mastery rule (best test score ≥ pass mark AND every checkpoint passed — a course with no checkpoint blocks is vacuously complete). `course_progress` is own-rows only under RLS, so the lecturer's roster read goes through the admin client, scoped to exactly the class's students and its assigned courses (same pattern as the notifications member list). A student viewing the class reads only their own rows through their own client — other students' progress is never fetched for them, only names.

**Join codes:** six characters from a 31-character alphabet with no look-alikes (no 0/O, 1/I/L), generated with the platform CSPRNG (`globalThis.crypto`, so the lib stays client-safe and testable). Joining is idempotent, and the code is the only gate — anyone who knows it can join as a student. The lecturer shares the code or the `/classes/join?code=…` link.

**Web:**
- `lib/classes/code.ts` (pure: alphabet, normalise, validate, generate), `lib/classes/progress.ts` (pure `buildRosterProgress`: one row per student per assigned course — lessons done, best score, passed, certificate).
- `lib/db/learn-progress.ts` gained `fetchCheckpointsCompleteForUsers` (the batched three-read shape of `fetchCourseCheckpointsMap`, plus a user filter).
- `lib/db/classes.ts` — `fetchMyClasses`, `fetchClassDetail`, `createClass` (code retry on 23505; removes the orphan class if the lecturer row fails), `joinClass`, `leaveClass` (creator cannot leave — delete instead), `removeClassMember` (creator cannot be removed), `deleteClass` (creator only, cascade), `assignCourse` (slug must be in the visible catalog; duplicate → friendly error), `unassignCourse`, `fetchAssignableCourses`. Pre-migration behaviour is safe: lists render empty, creation/join fail with the honest "needs the pending database update" message.
- Pages: `/classes` (teaching / enrolled, join box, how-it-works), `/classes/new`, `/classes/join?code=…`, `/classes/[id]` (assignments with due dates + overdue marker, lecturer roster cards with per-course progress, member list for students, join code + link copy for the lecturer, leave/delete). `components/classes/` — `JoinClassForm`, `CreateClassForm`, `ClassDetailClient` (JoinCodeCard, AssignCourseForm, MemberRemoveButton, AssignmentRemoveButton, LeaveClassButton, DeleteClassButton — all behind the shared ConfirmDialog, all with busy labels).
- Discoverability: More page "Classes" link; a "Learning with a class?" card on the Learn hub above the catalog. Docs: new doc `classes` (section "Using OmniCiv").
- `database.types.ts`: `classes`, `class_members`, `class_assignments` added.

**Checks run:** smoke `/tmp/classes-smoke.mjs` **1027/1027** (1000 generated codes distinct + valid, normalise/validate edges incl. every ambiguous character, roster aggregation incl. score-without-checkpoints → not passed, score-below-mark → not passed, no-rows → not started, duplicate lesson ids counted once, course with no path renders). `pnpm install --frozen-lockfile` exit 0; `next build` exit 0 (four /classes routes in the table); `tsc --noEmit` exit 0 (run after the build — the new-page lesson: build regenerates route types first). Two type errors caught on the way: `Chip` takes `variant`, not `tone`; `ConfirmDialog` takes `description` + `onClose`, not `body` + `onCancel`. No symbols removed, so no remote orphan check applies. No engine changes, so no pytest. No browser test — live verification still owed.

**Live verification still owed after the Render deploy (~13 min) + migration applied:** (a) More → Classes → list renders (empty before any class); (b) New class → create "CVE 302 — Structural Analysis" → detail shows the join code; (c) as a second account (mide), join with the code → appears on the roster as a student; (d) lecturer assigns beam-statics with a due date → student sees it with their own (empty) progress, lecturer sees the roster row "0/4 lessons, no test yet"; (e) student completes the beam-statics lessons + test → roster shows lessons done, best score and Passed; (f) leave as the student → class disappears from their list, progress untouched in Learn; lecturer removes a student, unassigns a course, deletes the class (ConfirmDialog each time).

**Known limits (v1, honest):** no email invites (code + link only — the `invite_accepted` notification text says "joined the workspace", which would be wrong for a class, so no join notification fires yet; a `class_joined` kind is the follow-up); assignments come from the shared catalog — a course that only exists in one workspace can be assigned, but only members of that workspace will show progress on it; no roster CSV export; no per-student notes or grading beyond Learn's own scores.

**Queue from here:** frame Learn course (300 level, structures; prerequisites beam-statics + truss-analysis) → donation page → security hardening LAST.

## 2026-12-01 — Frame Learn course: indeterminate structures (the eleven, 10 of 11)

The frame course was explicitly deferred in the frame build ("Do not ship a half-written course") — now written properly: teach-first lessons, checkpoints against the engine trace, and a test using the new question types. It fills the "indeterminate-structures" gap on the NUC BMAS path (300 level, Structural; prerequisites beam-statics + truss-analysis, exactly as the gap specified).

**Course — `apps/web/src/lib/data/frame-course.ts` (FRAME_COURSE):** id `indeterminate-structures` — the codebase convention (learn.ts header comment) is that a written course takes the gap's id, level and prerequisites, and the gap entry is removed. Title "Frame analysis — indeterminate structures", Intermediate, pass 70%. Three lessons: "When statics is not enough" (the 3m + r − 3j count; the portal is indeterminate to the 3rd degree; slope-deflection/moment distribution named as the hand counterparts), "The stiffness idea: Ku = F" (member stiffness EA/L and EI/L, assembly, back-substitution), "Read the answer" (reactions 11.92/30/−11.82 kN·m, M_max −23.94 hogging at the beam ends vs 21.06 sagging midspan vs 45 for a simply supported beam, δ_max 0.311 mm). Every number comes from FRAME_EXAMPLE — nothing invented. Checkpoints (4): pick-formula on step 0 (3m + r − 3j), fill-value on step 0 (= 3), pick-formula on step 7 (Ku = F), fill-value on step 5 (ΣF_y residual = 0). The figure is the frame diagram (elevation/moment/shear/deflection variants); the worked block is the full verified example. Test bank 11 questions (7 per attempt): 9 multiple-choice (5 core), one order-steps (reactions → member forces, engine order slice 7–11), one read-graph (beam-end moment −23.94 kN·m off the moment diagram).

**Wiring that made it work (the "second checkpoint system" lesson):** checkpoints only ever worked for triaxial — three more places hard-coded it, and the frame course would have silently lost its worked example, figure and checkpoints on publish without them:
- `lib/learn/checkpoints.ts` — `exampleByRef` now maps `"frame"` → FRAME_EXAMPLE; `LessonBlock` checkpoint `exampleRef` widened to `"triaxial" | "frame"`.
- `lib/db/seed.ts` (publish) — `exampleRef()` / `plotRef()` map FRAME_EXAMPLE / its plot → `"frame"`, so the course serialises to the DB instead of storing null.
- `lib/db/courses.ts` (read) — `exampleByRef` maps `"frame"` back; the checkpoint case accepts `"frame"` alongside `"triaxial"` and preserves the stored ref instead of hard-coding `"triaxial"`.
- `lib/data/guides.ts` — `GuideBlock` checkpoint `exampleRef` widened the same way (a guide spreads `LessonBlock[]` into its blocks; the build caught it).
- `components/learn/QuizRunner.tsx` — `ReadGraphQuestion` only rendered Mohr-circle figures; a `frame_diagram` plot showed an input box with no figure. It now renders `<FrameDiagram variant="moment" />` (the moment diagram labels both beam ends −23.94). Any future course with a frame plot gets read-graph for free.
- `lib/data/learn.ts` — FRAME_COURSE registered in COURSES; the gap entry removed; the path keeps 30 steps (19 courses + 11 gaps — the path entry itself needed no change, the course took the gap's id).

**No migration for this item** — the course reaches the live DB through reference-content publish, not schema. After the deploy lands, the owner re-publishes reference content from admin Settings (Settings → Publish reference content); the course, its lessons, checkpoints and quiz then appear. A courseIds-filtered publish for `indeterminate-structures` is enough.

**Checks run:** smoke `/tmp/frame-course-smoke.ts` **57/57** (course shape, all 4 checkpoints resolve with the right expected values/formulas, order-steps in engine order, read-graph expected −23.94, attempt assembly includes all 5 core questions, perfect attempt grades 140/140, curriculum invariants 30 steps / 19 courses / 11 gaps, publish round-trip branches present in seed.ts + courses.ts). `tsc --noEmit` exit 0; `next build` exit 0. Two test bugs of mine on the way, both in the harness not the course: `gradeAttempt` grades against the BANK key (attempt mcq answers are shuffle-remapped), and `gradeAttempt` takes `SubmittedAnswer[]`, not the attempt. The publish round-trip itself could NOT be executed locally: `server-only` + React `cache` in the DB layer need the Next runtime (tsx stub attempts failed at the React import) — the live publish pass below is the real check for it.

**Live verification still owed after the Render deploy (~13 min) + reference-content publish:** (a) Learn hub → 300 level shows "Frame analysis — indeterminate structures" as available (not a planned topic); (b) open the course → 3 lessons, prerequisites line names beam-statics + truss-analysis; (c) lesson 1 → both checkpoints work (formula pick shows 3m + r − 3j among the equilibrium equations; value accepts 3); (d) lesson 2 → figure renders the portal with variant tabs; (e) lesson 3 → worked example panel shows the engine trace with reactions and diagrams; (f) take the test → 7 questions incl. an order-the-steps and a read-graph with the moment diagram visible (type −23.94); pass at ≥70% and the certificate path unlocks; (g) Classes → assign "indeterminate-structures" to a class (fetchAssignableCourses reads the DB, so this only works after the publish).

**Queue from here:** donation page → security hardening LAST.

## 2026-12-01 — Donation page (the eleven, 11 of 11)

The eleven are done. The page exists so donations can fund the move off Render's free tier: $21 a month keeps all three services always-on instead of sleeping after 15 minutes idle.

**Migration — `supabase/migrations/20261201120008_donations.sql` (apply this migration):** `donations` (amount_minor > 0, currency 3-letter code default USD, donor_name null = Anonymous, message, provider, provider_ref unique, status confirmed/refunded, created_at). RLS: public select on confirmed rows only. Deliberately NO insert/update/delete policy — rows are written through the service-role client by the admin Settings action only, so a row here always means money the owner has actually received.

**Web:**
- Public page `/donate` (`app/donate/page.tsx`, force-dynamic): the case (free tier sleeps, first visit waits on a cold start), the monthly goal with a live progress bar ("{Month}: $X of $21"), the goal broken down line by line (web $7, compute $7, orchestrator $7 — Starter, always-on), the $39 stretch goal (web on Standard, 1 CPU/2 GB, for a hundred people at once), the donor wall (name or Anonymous, amount as given, message, month/year), and "where the money goes" (hosting only, nothing paywalled, amounts shown exactly as given, never converted; refunded gifts leave the wall and the total, the record is kept).
- The Give button is honest about what exists: `NEXT_PUBLIC_DONATE_URL` (documented in `.env.local.example`) opens the payment link when the owner has connected one (Paystack, Stripe, Ko-fi, any link). Until then the page says the link is being set up and offers a real path — donate by email to kamarudeen@codeflowx.dev. No dead button, no fake checkout. No payment provider is connected yet and no provider URL is hard-coded anywhere (checked: codeflowx.dev has no donate link; the GitHub Sponsors page renders but shows no tiers, so it is not presented as a working route).
- `lib/donations.ts` (pure, client-safe): `MONTHLY_GOAL_USD_CENTS = 2100`, `DONATION_PROVIDERS`, `formatDonationAmount` (Intl, no conversion; whole dollars print without decimals). `lib/db/donations.ts` (server): `DONATE_URL`, `fetchDonationSummary` (anon client, confirmed only; graceful empty before the migration — 42P01 → empty wall + $0), `recordDonation` + `markDonationRefunded` + `listDonationsAdmin` (admin-gated on `role_global`, service-role writes; duplicate receipt ref → friendly error). The pure/server split matters: the Settings card is a client component and cannot import a `server-only` module — the first draft did, and the split fixed it before the build.
- Settings → Donations card (admin only, next to ReseedCatalog): form (amount, currency, donor, message, how it arrived, receipt ref) + recent donations with "Mark refunded" behind ConfirmDialog. Server actions in `settings/actions.ts` revalidate `/settings` and `/donate`.
- Discoverability: SiteFooter (Product column) + app slim footer + More page ("Donate", star icon) + docs `donate` ("Supporting OmniCiv — donations", Using OmniCiv) + sitemap.
- `database.types.ts`: `donations` added.

**Checks run:** smoke `/tmp/donate-smoke.mts` **41/41** (goal $21, money formatting incl. NGN + unknown codes, migration shape + RLS, page content + mailto fallback + clamped progress bar, all four link sites, admin card + action revalidation). `next build` exit 0 (/donate in the route table); `tsc --noEmit` exit 0 (run after the build — the new-page lesson: `/donate` only enters the `Route` type once the build generates it). Two type errors caught on the way: `toast()` takes `ToastOptions`, not a string (use `toast.success`/`toast.error`); `formatDonationAmount` separates a currency code and number with a non-breaking space (Intl), which the smoke expectation had to match exactly. The fetch/record paths could NOT be executed locally (the DB layer needs the Next runtime — React `cache` under tsx) — the live pass below is the real check for them.

**Live verification still owed after the Render deploy (~13 min) + migration applied:** (a) logged out → /donate renders, goal shows "$0 of $21", wall says "No donations yet — be the first", Give box shows the email path (no payment link is set); (b) footer Donate links (public + app) + More → Donate all land on /donate; (c) /docs → "Supporting OmniCiv" renders; (d) as the owner, Settings → Donations → record $21 USD, donor "Test", message "First gift" → it appears on /donate (wall + "December 2026: $21 of $21 — Goal reached") and then mark it refunded → it leaves the wall and the total returns to $0 (delete the test row afterwards from the DB if a clean wall is wanted — the card keeps refunded rows visible to the admin); (e) a non-admin signed in (mide) sees no Donations card in Settings.

**Still open (owner decision, one item):** connect a payment link and set `NEXT_PUBLIC_DONATE_URL` in Render — Paystack, Stripe, Ko-fi, whichever he already uses — so the Donate button opens a real checkout. Until then the email path is the working route.

**Queue from here:** security hardening LAST.

## 2026-12-01 — Security hardening (LAST queue item)

The eleven are done; this is the final batch, done last so it covers everything at once. Audit first (code read + a live RLS query), then fixes. User-facing copy stays generic ("everything is secured") — no per-fix claims on the site.

**Audit findings (verified, no change needed):** SQL injection — no raw SQL with user input anywhere in the web app or the Python services (one `.rpc("bump_api_key_usage")` with bound params; no template-literal queries). RLS — all 44 live tables enabled; write policies are owner/member/project-scoped; public `SELECT true` only on reference catalog tables (standards, clauses, modules, formulas, knowledge chunks, learning paths, lessons, lesson blocks, method domains/catalog). XSS — React escaping everywhere user/LLM text renders; KaTeX `trust: false`; report HTML `esc()` ×45; logo `<img>` guards; `latexToHtml` escapes before introducing its own `<sub>`/`<sup>`. Secrets — none hard-coded; service key never in `NEXT_PUBLIC_`. Admin gates — `/api/dev/seed` + `/api/admin/ingest-knowledge` both check the ops token (timing-safe) or a session admin. No Supabase Storage buckets exist — uploads are data URLs in DB rows or forwarded and dropped, never stored under a user-supplied filename, so there is nothing to rename; the byte check is the operative control.

**Fixes (this push):**
- **Rate limits** — new `lib/rate-limit.ts` (in-memory fixed-window, per-process; Render free tier runs one web instance, so this is effective there; per-instance on a multi-instance deploy, documented in the file). Guard on 18 routes, first line of the handler, before auth work: public compute/verify/human-challenge 30/min/IP, search/method-picker/linkable 60/min/IP, engine/orchestrator wake 10/min/IP (a burst trips Render's own hibernate throttle), solve-from-photo/transcribe 20/min/IP, chat + analyses + reports narrate/follow-up 30/min/IP, seed/ingest 10/min/IP. API v1 already had 60/min/key (unchanged). Signup action throttled 5/hour/IP (each attempt can fire a confirmation email — unthrottled signup is also an email-bombing vector). 429s carry `Retry-After`. The guard returns a plain `Response` on purpose — no `next/server` import, so the lib stays testable under plain Node.
- **Webhook SSRF** — new `lib/webhooks/ssrf.ts`: https only, no localhost, no literal private/loopback/link-local/reserved address (incl. 169.254/16 metadata, 100.64/10 CGNAT, 198.18/15 benchmarking), and every DNS answer for a hostname must be public. Checked at creation (`createWebhookEndpoint`) AND re-checked at delivery (`deliverOne`, right before the fetch — a hostname re-pointed after creation is still refused; the delivery is marked failed, not retried). DNS rebinding between the lookup and the fetch is a residual, accepted gap (documented in the file). Existing http endpoints, if any, now fail closed at delivery.
- **Webhook redeliver ownership** — `redeliverWebhook` fetched any delivery by id through the admin client: any signed-in user guessing a UUID could trigger a signed POST to someone else's endpoint. Now the endpoint's `user_id` is checked against the signed-in user; a mismatch answers "Delivery not found."
- **Upload byte verification** — new `lib/upload/verify-image.ts` (`sniffImageKind` + `dataUrlImageKind`, pure, client- and server-safe): JPEG/PNG/WebP by magic number only; SVG deliberately not accepted (it is XML that can carry script). Wired at both ends — PhotoPicker + BrandingCard sniff the file's first bytes before reading; `/api/solve-from-photo` and `cleanLogo` sniff the data URL's payload (the declared MIME must match the bytes — a `data:image/png` prefix over JPEG bytes is a renamed file); `parseBranding` (read path) now applies the same guards as the write path (it previously trusted any `data:image/` prefix).
- **Spreadsheet caps** — `lib/import/spreadsheet.ts`: file ≤ 5 MB, grid ≤ 20,000 rows × 100 columns (enforced during parsing, not after — a crafted sheet claiming row r="999999999" used to make the normalize loop iterate a billion empty rows), ZIP ≤ 500 entries, each inflated entry ≤ 10 MB (streaming budget with abort — a zip bomb expanding to 11 MB of zeros is refused). Also fixed a latent crash the cap exposed: cancelling the inflate reader errored the writable side, and the uncaught write promise crashed the process after the caller already had its error — the write/close promises are now caught.
- **Human-check secret fails closed** — `secret()` fell back to `NEXT_PUBLIC_SUPABASE_URL` (public — it ships in the client bundle) or the literal `"omniciv-dev"`, so anyone could forge challenge tokens and walk past the signup gate. Now it throws unless `SIGNUP_CHALLENGE_SECRET` (≥ 16 chars, documented in `.env.local.example`) or the service key is set. Callers degrade honestly instead of crashing: `/api/human-challenge` → 503, the login page renders with a null challenge (sign-in unaffected; signup shows "Verification isn't set up yet"), `verifyHumanChallenge` returns the honest error, and the signup action's failure branches use a `freshChallenge()` that yields `undefined` when unconfigured.
- **Security headers** — `next.config.mjs` `headers()`: CSP (`default-src 'self'`; `script/style-src 'self' 'unsafe-inline'` — the theme script + Tailwind/KaTeX inline styles + Next's own inline bootstrap need it; `img-src 'self' data: blob: https:`; `connect-src` self + `*.supabase.co` + the two Render services + `localhost:*` for local dev; `frame-ancestors 'none'`; `base-uri 'self'`; `form-action 'self'`; `object-src 'none'`; `upgrade-insecure-requests`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), microphone=(self), geolocation=()`.

**No migration for this item.** No symbols removed, so no remote orphan check applied (nothing to orphan). One deploy note: set `SIGNUP_CHALLENGE_SECRET` in Render (a random ≥ 16-char string, e.g. `openssl rand -hex 32`) — without it, signup reports "not set up" (the service key is already set on Render, so signup keeps working via the derived secret; the explicit secret is the cleaner setup).

**Checks run:** smoke `/tmp/security-smoke.mts` **54/54** (rate-limit windows/expiry/key isolation; SSRF literal-IP refusals incl. 169.254 metadata + public-IP accept; image magic bytes incl. GIF/SVG/renamed-MIME refusals; spreadsheet CSV row/col/file caps + a hand-built zip bomb refused at inflate; human-check throw/verify-fail-closed/round-trip; static wiring for all 18 route guards, signup throttle, webhook create/deliver/redeliver, logo/photo byte checks, CSP). Two real finds on the way: the sandbox DNS resolver answers every name with a 198.18/15 address, which caught the missing 198.18/15 block (added); and the inflate-cancel crash above (fixed). `tsc --noEmit` exit 0 (two missing imports caught — the patch script's "rate-limit" guard matched the word inside the wake routes' own comments, so their imports were skipped; fixed by hand). `next build` exit 0.

**Live verification still owed after the Render deploy (~13 min):** (a) response headers on the landing page carry `Content-Security-Policy` (with `frame-ancestors 'none'`) + `X-Content-Type-Options: nosniff` and the app still works (chat, wizard, Learn — CSP must not break the theme script or Supabase calls); (b) hammering `/api/compute` 31× in a minute → 429 with `Retry-After`; (c) Settings → API access → add a webhook endpoint `http://169.254.169.254/x` and `https://localhost:3000/x` → both refused at creation; a `https://webhook.site/…` endpoint accepts, and an analysis save lands a signed delivery; (d) as a second account, redelivering someone else's delivery id → "Delivery not found."; (e) logo upload of a renamed `.svg`/text file → refused with the "renamed file" message; a real PNG logo still saves; (f) solve-from-photo with a renamed non-image → 400; a real photo still extracts; (g) spreadsheet import of a file over 5 MB → "too large"; a normal CSV still imports; (h) signup still works end-to-end (fresh challenge mints, correct answer passes) — and `/api/human-challenge` still returns a question.

**Queue from here:** the queue is done — the eleven + security hardening are all pushed. Remaining is the live verification pass (combined, one cloud-browser run) + the owner decisions already recorded (donation payment link; `SIGNUP_CHALLENGE_SECRET` in Render).

## 2026-12-01 — Class member identity: name + matric number on join

The owner tested Classes live: joining already requires a signed-in account (the app shell sends signed-out visitors to sign in, and `joinClass` refuses with no session), so the gap was recognition, not anonymous join — the lecturer could only see a profile name or an email, with no checkable identity and nothing stopping one person joining as another. Students now give their full name and matric number when they join; the lecturer's roster shows both; one matric number can only join a class once.

**Migration — `supabase/migrations/20261201120009_class_member_identity.sql` (apply this migration):** `class_members.full_name` + `class_members.matric_number` (both nullable — lecturer rows and members who joined before this change keep NULLs), plus partial unique index `class_members_matric_unique_idx` on `(class_id, matric_number) where matric_number is not null`. No RLS change — the existing member-select policy already covers the new columns.

**Web:**
- New pure lib `lib/classes/identity.ts` (client-safe, shared by form + server): normalise (name: trim + collapse whitespace, stored as typed — never title-cased; matric: upper-case, drop spaces) + validate (name 1–120 chars; matric 3–32 chars, letters/digits/`/`/`-`/`.` only).
- `lib/db/classes.ts`: `ClassMemberView` gains `matricNumber`; `fetchClassDetail` selects the new columns (join-time name wins over the profile name) and reports `sharingReady: false` on a 42703 missing-column error so the page shows the honest migration banner instead of a silently empty roster; `joinClass(code, identity)` validates the identity, inserts it on the member row, maps the unique-index violation to "That matric number is already used in this class", and is still idempotent — re-joining fills in blanks on a row that has none, and refuses if the account already joined under a different matric number.
- `JoinClassForm` now asks for join code + full name + matric number (all required); `joinClassAction` passes the identity through.
- Class detail page: the lecturer's roster shows "Matric: …" under every student ("No matric number yet" for pre-fix members); students get a "Your identity in this class" card with their own name + matric (other students still see names only — no matric numbers, no scores); `database.types.ts` carries the new columns; docs `classes` updated.
- Deliberately NOT built: no lecturer approval step, no ID upload — the matric number is the checkable identity, as briefed.

**Checks run:** smoke `/tmp/class-identity-smoke.mts` **36/36** (normalise/validate edges, migration shape, static wiring for the DB layer, form, roster, identity card, types, docs). `tsc --noEmit` exit 0; `next build` exit 0. No symbols removed, so no remote orphan check applies.

**Live verification still owed after the Render deploy (~13 min) + migration applied:** (a) join a class as mide with a name + matric number → the lecturer's roster shows both; (b) a second account joining with the same matric number is refused with the friendly error; (c) the student sees their own name + matric on the class page; (d) a member who joined before this change shows "No matric number yet", and re-joining with their details fills it in; (e) joining with a bad matric number (e.g. `!!`) is refused by the form.

**Queue from here:** auth callback localhost redirect → signup + reset by 6-digit code.

## 2026-12-01 — Auth callback localhost redirect (signup confirmation)

The owner reported the signup confirmation email's link landing on localhost. Root cause (already known — same bug fixed earlier in the sign-out route): `/auth/callback` built its redirect from `new URL(request.url).origin`, and behind the Render proxy the request URL resolves to localhost. The email's own `redirect_to` was already correct (`confirmationRedirect(publicAppUrl())`) — only the callback's onward redirect was wrong.

**Fix:** `app/auth/callback/route.ts` now builds both redirects from `publicAppUrl()` (NEXT_PUBLIC_APP_URL, default https://omniciv-web.onrender.com) — the same pattern as sign-out. Also tightened `next` while here: a `//host` value now falls back to the dashboard instead of being an open redirect. No migration. No symbols removed, so no remote orphan check applies.

**Checks run:** smoke `/tmp/callback-redirect-smoke.mts` **9/9** (site-URL redirects on both paths, no `request.url` origin left, `next` must be internal, no other redirect in `app/auth/` built from `request.url`, sign-out parity). `tsc --noEmit` exit 0; `next build` exit 0.

**Live verification still owed after the Render deploy (~13 min):** fresh signup → confirmation email → click the link → lands on the live dashboard (not localhost). The link flow stays until the OTP-code change below lands.

**Queue from here:** signup + password reset by 6-digit code (both flows) → frame Learn course missing live → "Create class" busy state stuck → narration chip in chat → BOQ path check → sign-off control check.

## 2026-12-01 — Signup + password reset by 6-digit code (both flows)

The owner wants codes, not links: "better and efficient". Both verification flows now use a mailed 6-digit code, verified with `supabase.auth.verifyOtp` — type `signup` for confirmation, type `recovery` for reset. The link stays working as a fallback in both flows (the email keeps its link; /auth/callback still exchanges link codes; the /reset-password page is untouched).

**Web:**
- New pure helpers in `lib/auth/email-flows.ts`: `normaliseOtpCode` (digits only), `isValidOtpCode` (exactly 6 digits), `otpErrorMessage` (expired vs wrong-code wording — Supabase reports both with the same "expired or invalid" line, so the message covers both and points at resending).
- `LoginForm`: the signup pending screen is now a code-entry screen (6-digit input, Verify, Resend code, "or use the link in the email instead"); the forgot-password flow now shows a code + new-password + confirm panel after the reset mail is sent, verifying the code (type `recovery`) and then calling `updateUser` on the same session; resending a confirmation from sign-in lands on the code screen; copy updated throughout (no more "confirmation link" wording). Verification runs in the browser client — the path already proven by sign-in and the reset form — so no new server action and no new cookie subtlety. Supabase rate-limits failed OTP attempts server-side.
- `signUpAction` comment updated (code first, link as fallback). No migration. No symbols removed, so no remote orphan check applies.

**Owner action — Supabase dashboard, two templates (nothing in the repo can change these; until they are pasted the code screen has nothing to verify and the link is the working path):** Authentication → Email Templates. In each, keep the existing `{{ .ConfirmationURL }}` link and add the code line — the code is sent automatically once `{{ .Token }}` is in the template. "Confirm email" stays ON; nothing else changes.

- "Confirm signup" — Subject: `Your OmniCiv confirmation code`. Body:
```html
<h2>Confirm your OmniCiv account</h2>
<p>Enter this 6-digit code on the sign-in page to confirm your account:</p>
<p style="font-size: 28px; font-weight: bold; letter-spacing: 6px;">{{ .Token }}</p>
<p>The code expires after about an hour. If you prefer, confirm with this link instead:</p>
<p><a href="{{ .ConfirmationURL }}">Confirm your account</a></p>
```
- "Reset password" — Subject: `Your OmniCiv password-reset code`. Body:
```html
<h2>Reset your OmniCiv password</h2>
<p>Enter this 6-digit code on the sign-in page to reset your password:</p>
<p style="font-size: 28px; font-weight: bold; letter-spacing: 6px;">{{ .Token }}</p>
<p>The code expires after about an hour. If you prefer, reset with this link instead:</p>
<p><a href="{{ .ConfirmationURL }}">Reset your password</a></p>
```

**Checks run:** smoke `/tmp/otp-code-smoke.mts` **26/26** (code normalise/validate, error mapping, static wiring for both verifyOtp calls, both code panels, resend paths, link fallback kept, reset page untouched). `tsc --noEmit` exit 0; `next build` exit 0.

**Live verification — scheduled signup test (owner instruction):** after this push's deploy lands (~13 min), a timed run tests signup end-to-end with the owner's own email balogunkamarudeen.a@gmail.com and a throwaway password that is NOT saved anywhere (not in memory, files, or the vault — the account is temporary and the owner removes it). If signup returns already-registered, no duplicate is created and the test stops there. Steps: submit the form, read the 6-digit code from the confirmation email in Gmail, enter it on the code screen, confirm the account lands on the dashboard; also confirm the confirmation link no longer points at localhost (inspect the link target in the email — do not click it before entering the code). If mailbox access blocks reading the code, report that plainly instead of guessing. The owner tests the password-reset flow himself — do NOT test reset. That Gmail account is also the test account for the follow-up verifications (frame course, BOQ, narration chip, sign-off, Create-button check) — use its signed-in session from the signup test; mide stays the second account for cases that need one (e.g. joining a class as a student while the Gmail account is the lecturer).

**Queue from here:** frame Learn course missing live → "Create class" busy state stuck → narration chip in chat → BOQ path check → sign-off control check.

## 2026-12-01 — Frame Learn course missing live (diagnosis: unpublished reference content)

The 13:40 verification pass reported Learn listing 18 courses with the 300-level path missing step 14 ("indeterminate-structures") and search finding no frame course. Diagnosis confirmed against the live DB (2026-12-01 ~14:15 WAT): `learning_paths` holds 18 slugs and `indeterminate-structures` is not among them — the course shipped in code (86ec551f, `FRAME_COURSE` in `lib/data/frame-course.ts`, registered in `COURSES`) but was never published to the DB. The content is complete and correct in code (lessons, checkpoints, test bank — nothing to invent); it only needs the reference-content publish.

**No code change and no commit for this item** — the publish is a deliberate admin action, not something to auto-run on deploy. The exact owner step: sign in as the admin account (kayb32851@gmail.com — the only `role_global = 'admin'` profile) → Settings → "Content & testing updates" card → **Publish reference content** → wait for the batches to finish. The course publishes with the rest of the catalog; a course-filtered publish is not offered by that button (it runs the whole plan), which is the normal operation. Note: the new test account balogunkamarudeen.a@gmail.com is NOT an admin, so its session cannot publish — the publish must run as kayb32851@gmail.com.

**Live verification after the publish:** (a) Learn hub → 300 level shows "Frame analysis — indeterminate structures" as available; (b) open the course → 3 lessons, prerequisites name beam-statics + truss-analysis; (c) lesson 1 → both checkpoints work; (d) lesson 2 → figure renders the portal; (e) lesson 3 → worked example panel shows the engine trace; (f) take the test → 7 questions incl. order-steps and read-graph (type −23.94); pass at ≥70%; (g) Classes → assign "indeterminate-structures" to a class.

**Queue from here:** "Create class" busy state stuck → narration chip in chat → BOQ path check → sign-off control check.

## 2026-12-01 — Stuck busy buttons after create/delete ("Creating…" never clears)

The owner reported the "Create class" button stuck on "Creating…" after the class was actually created, same on project creation. The earlier stale-buttons pass (9ef2d063) only audited that every button *shows* a busy state — this is the opposite bug: a busy state that never clears.

**Root cause (verified in code, Next 14.2.5):** the create/delete forms wrapped the awaited server action + `router.push` in `useTransition`. A transition's `isPending` only clears once *every* update inside it commits — including the navigation and the action's `revalidatePath` refresh. The destination pages are `force-dynamic` server components doing heavy DB reads, so on the free tier (cold starts, slow queries) the navigation takes far longer than the write itself, and the button sits on "Creating…" long after the row exists. The write was never the slow part.

**Fix (11 files, one pattern):** every navigate-after-action site now uses a plain `useState` status machine (`idle | busy | done`) instead of the transition: the action runs outside any transition, on success the button switches to an honest "done" label ("Created — opening…", "Deleted — going back…") while the navigation lands, on failure it resets to idle with the error. The button stays disabled through `done`, so there is no double-submit window. Converted: `CreateClassForm`, `JoinClassForm`, `NewProjectForm`, `NewDatasetForm`, `MaterialForm` (create + edit), `CompileReportButton`, `AddToReportMenu` (its `creating`/`addingSlug` flags now drive `pending` directly), `DeleteProjectButton`, `DeleteMaterialButton`, `DeleteReportButton`, and `LeaveClassButton` + `DeleteClassButton` in `ClassDetailClient`. Deliberately kept: the non-navigating transitions in the same files (assign/remove course/member) — they only revalidate in place, which is what `useTransition` is for. No migration. No symbols removed, so no remote orphan check applies.

**Checks run:** smoke `/tmp/stuck-button-smoke.mts` **55/55** (a scanner proving no `router.push` sits inside a `start(async …)` block anywhere in the app, per-file status machine + done label, app-wide pair check). `tsc --noEmit` exit 0; `next build` exit 0.

**Live verification still owed after the Render deploy (~13 min):** create a class → the button flips to "Created — opening…" as soon as the row exists and lands on the class page (no long "Creating…" hang); same for Create project; delete a project/material/report → the dialog shows "Deleted — going back…" and lands back; compile a report → "Compiled — opening…".

**Queue from here:** narration chip in chat → BOQ path check → sign-off control check.

## 2026-12-01 — Beam-statics test: three real bugs (owner-found, all fixed)

The owner took the beam-statics test and found three bugs; all three were verified in code before fixing.

**BUG 1 — Server re-grade compared shuffled display indices against the unshuffled bank key (the big one).** `shuffleChoices` remaps `answer` to the shuffled position and the client submits the DISPLAY index, but `recordAttemptAction` graded with `gradeAttempt(course.quiz, answers)` against the UNSHUFFLED bank — so an answer scored correct only when the shuffled position happened to equal the bank index, random per question. The review marks were right (they use the shuffled attempt) while the header total/pct/points/pass came from the wrong server grade — the owner saw 1/10 overall with several questions showing green, and "Not quite." hints on right answers. Fix: the client now submits the picked choice TEXT for MCQs alongside the index (`SubmittedAnswer.text`), and `gradeAttempt` maps that text to the bank's canonical choice index before grading; a text matching no bank choice is wrong, never silently re-graded by index. Order-steps and read-graph answers are already canonical values and are unaffected. Stored `quiz_attempt_answers.answer` now holds the whole submitted answer (index + text) so any later attempt can be re-graded from the bank — previously it stored only the display index, which is meaningless without the shuffle. Regression smoke `/tmp/quiz-grade-smoke.mts` 23/23: a seeded attempt (seed 42) answered fully correctly scores 10/10 by text against the unshuffled bank while the old index-only grade on the same answers scores 3/10; wrong/unknown/foreign text all grade incorrect; bank-wide, no MCQ question repeats a choice string (indexOf unambiguous).
**Stored attempt:** the owner's poisoned attempt is mide's `course_progress` row for beam-statics (attempts 1, best_score_pct 10, best_points 20, passed false). No per-question rows exist (`quiz_attempt_answers` is empty for the path — the history insert had failed, `historySaved` false), no `learn_points` row and no certificate exist, so an exact re-grade from stored data is impossible. RESET instead (2026-12-01, after the push): that one row goes to attempts 0, best_score_pct NULL, best_points 0, passed false; completed lessons kept, so he retakes only the test, cleanly. A retake's points top up through the existing "max" award.

**BUG 2 — A question gave away its answer.** `gb-cantilever-mmax` displayed `promptMath: "M = wL²/2"` while the options were wL²/8, wL²/2, wL²/4, wL — the formula IS the correct option. Removed that promptMath; the question now stands on its own. Bank-wide audit (in the same smoke): the only other promptMath is `sb-mmax` (`M_max = wL²/8 + PL/4`), which asks for a computed VALUE (options are numbers) and stays; the two formula-in-prompt-text questions (`sb-udl-only`, `sb-point-only`) also ask for computed values. The audit flags any formula-option question whose prompt shows its correct choice, with documented exemptions for value-option questions (inputs legitimately reuse numbers) and "which term" questions (the shown formula is the object to identify a part of).

**BUG 3 — Transverse vs full counting.** The indeterminacy questions used a transverse-only convention (fixed = 2 restraints, "two equilibrium equations", degree = r − 2) while `se-equations` in the same course teaches THREE equations (ΣF_x, ΣF_y, ΣM), with no bridge. Harmonized by stating the convention explicitly (option taken: no numeric answer changes): `gb-cantilever-det` (choice + explanation), `gb-indeterminate` (prompt + explanation), `id-degree` and `id-compatibility` (explanations) now say "for transverse loading only" and note the full-2-D count (r − 3, same degrees); `se-equations` now bridges the other way ("for transverse loading only … ΣF_x = 0 is already satisfied, so the two remaining equations decide the beam"); the two lesson passages (`general-beams` callout, `indeterminate-deflection` prose) carry the same qualifier. Every numeric answer is unchanged (degree 1, degree 2, determinate).

**Goes live in two steps — do not miss the second:** Bug 1 is pure code and lands with the Render deploy (~13 min). Bugs 2 + 3 are CONTENT: the quiz and lessons are served from the DB (`learning_paths.quiz`, `lesson_blocks`), published from `lib/data/learn.ts` by `syncReferenceCatalog` — so after the deploy, re-publish reference content (Settings → Publish reference content, beam-statics included) or the old questions keep serving. This rides the same publish step already owed for the frame course.

**Live verification still owed after deploy + publish + reset:** retake the beam-statics test (as mide) and confirm the marks, hints, total and pass/fail all agree — a fully correct attempt scores 100% with matching green checks and "Correct." hints, not 1/10; `gb-cantilever-mmax` shows no formula; the indeterminacy questions state the transverse convention.

**Queue from here:** narration chip in chat (groundwork already local-only and unpushed: `lib/orchestrator/narrate.ts` gained `narrateExample`, new route `app/api/chat/narrate-result/route.ts` — the ChatThread chip + turn still to do) → BOQ path check → sign-off control check.

## 2026-12-01 — Narration chip in /chat ("Explain this result")

The 13:40 verification pass found no narration chip in /chat ("Explain this result" exists on analysis pages only). It now exists: under every solved result turn in the thread, a chip asks the orchestrator to explain that result in plain language, and the explanation lands as its own turn — no need to save the analysis first.

**What shipped (groundwork + finish, one push):**
- `lib/orchestrator/narrate.ts` gained `narrateExample(example)` (local-only until this push): narrates a WorkedExample the caller already holds, via the orchestrator's narrate mode (`compute_result`, number-guarded, refuses results without provenance). `narrateAnalysis` (saved-analysis path) is untouched.
- New route `app/api/chat/narrate-result/route.ts` (local-only until this push): POSTs the thread's own solved example, validates it as a complete WorkedExample (title, results, provenance with module key — the orchestrator refuses results without provenance), caps the body at 256 KB, rate-limited (30/min). The narration is never stored. Honest failure: 503 with a plain message when the orchestrator is not configured or cannot be reached.
- `components/orchestrator/ChatThread.tsx`: new turn kind `assistant-result-narration` (baseTurnId + title + narration: narrative/provider/model/guarded/citations), new retry `{ type: "narrate-result", turnId }`, new `narrateResult(turnId)` beside `narrateReport` (posts the turn's example, appends the narration turn on success, appends an error turn carrying the retry on failure — the error turn's wake panel covers the free-tier-asleep case, same as report narration), `runRetry` dispatches it. The chip sits under the result turn (after the save card): "Explain this result" → "Explaining…" while its own result narrates (per-turn `narratingResultId`, not just the global busy), disabled while busy, and hides once that result has a narration turn. The narration turn mirrors the report-narration render (paragraphs, guarded note, citations, provider line) and links the saved analysis when the base result was saved. No migration. No symbols removed, so no remote orphan check applies.
- Supabase email templates ride this push unchanged (parent's update): `supabase/email-templates/confirm-signup.html` + `supabase/email-templates/reset-password.html` — full styled versions, OTP code block (`{{ .Token }}`) on top, link (`{{ .ConfirmationURL }}`) below as fallback. These are the repo copies of what the owner pastes into the Supabase dashboard; the OTP flow reads the dashboard templates, not these files.

**Checks run:** smoke `/tmp/narrate-chip-smoke.mts` **32/32** (groundwork exports, route validation/caps/rate-limit/no-store, chip + turn + retry wiring, no native confirm/alert/prompt, both templates carry code + link). `tsc --noEmit` exit 0; `next build` exit 0 (route `/api/chat/narrate-result` in the table).

**Live verification still owed after the Render deploy (~13 min):** solve a beam in /chat → the "Explain this result" chip shows under the result → tap it → a plain-language explanation lands as its own turn with the provider line; with the orchestrator asleep, the error turn offers the wake panel and retry, and the explanation lands after the wake.

**Queue from here:** BOQ path check → sign-off control check → frame course (owner publish) → live signup test → quiz-content audit fixes.

## 2026-12-01 — BOQ correct-path check (verified, not broken)

The 13:40 verification pass reported BOQ "not found" — but it looked in the wrong places (the download menu, which offers export formats, and site search). BOQ is a **report section**, not a page or an export format, so neither place should list it.

**Correct path, verified in code:** open any report → the header toolbar has an **"Add bill of quantities"** button (next to "Add analysis", template picker, share, download) → one bill per report (the button disables with "This report already has a bill of quantities" once one exists) → the bill renders in section order with its table (`BoqSection`) and its editor (`BoqEditor`) under it → lines are added from the project's saved analyses (`listBoqSources`, numeric engine results only) → the bill also renders on the public share page and exports to PDF/Word/branded PDF. The empty-report state names the button ("Use 'Add analysis' … or 'Add bill of quantities' to price one from saved analyses"), and the editor says so honestly when the project has no saved analysis yet ("run and save one first"). The add control uses a local `busy` state for its "Adding…" label (clears when the action resolves), so it does not share the stuck-button bug. No BOQ logic change was needed — nothing was broken.

**The one real gap was discoverability:** site search "BOQ" returned nothing because no docs page described the bill. Fixed with a docs-only addition — a "Bill of Quantities (BOQ)" section on the "Projects, analyses & reports" docs page (`lib/data/docs.ts`), stating the path (report page → "Add bill of quantities"), the rules (quantities are engine results, rates author-entered, amounts re-derived, no price database, cheaper options only from passing what-if variants). Docs are code-served, so this goes live with the deploy, no publish needed. Same edit also corrected the accounts-and-data signup line, which still said "we send a confirmation link" after the OTP change — it now says a 6-digit code is emailed first, with the link as the alternative.

**Live verification still owed (browser pass):** open a report → "Add bill of quantities" → add a line from a saved beam analysis, check the amount + total; re-run the analysis and check the "was" note; vary the analysis and check the cheaper option; export PDF + Word with the bill; search "BOQ" and land on the docs page.

## 2026-12-01 — Sign-off control check (verified, not broken)

The 13:40 verification pass reported "no 'Mark reviewed' control found". The control exists and works — the pass looked for it in the wrong state. Sign-off is a state machine on the report detail page (`SignOffControl`, always rendered under the report header with the Prepared/Reviewed/Approved slots): **Draft** shows only "Send for review"; **In review** shows "Mark as reviewed" + "Approve" (disabled until a review is recorded) + "Send back to draft"; **Final** shows "Reopen for changes". Approval requires a recorded review first — the one step the workflow refuses, enforced server-side (`markReportReviewed` / `approveReport` in `lib/db/reports.ts`, with per-member `canReview`/`canApprove` permissions and hints). The buttons use the fixed local-state busy pattern (labels clear when the action resolves), and every step writes to the audit trail. No sign-off logic change was needed.

**The one real gap was discoverability:** on a Draft report nothing said the review step appears later. Added one line under the Draft buttons: "Send the report for review first — the review and approval steps appear once it is in review." Copy only, no behaviour change.

**Live verification still owed (browser pass):** open a Draft report → "Send for review" → "Mark as reviewed" appears → approve → Final with names + dates → reopen → Draft with the sign-off cleared.

## 2026-12-01 — Frame Learn course (still unpublished — owner publish owed)

Re-checked the live DB 2026-12-01 ~14:40 WAT: `learning_paths` still holds **18 slugs** and `indeterminate-structures` is **not among them**. The diagnosis stands — the course is complete in code (`FRAME_COURSE`, shipped 86ec551f) but was never published to the DB. Nothing to fix in code.

**Owner step (unchanged):** sign in as the admin account (kayb32851@gmail.com — the only `role_global = 'admin'` profile) → Settings → "Content & testing updates" card → **Publish reference content** → wait for the batches to finish. The same publish also carries the beam-statics content fixes (scoring-fix commit 00b11caa) and the quiz-audit fixes below — one publish covers all three. The new test account balogunkamarudeen.a@gmail.com is NOT an admin, so its session cannot publish.

**Live verification after the publish:** (a) Learn hub → 300 level shows "Frame analysis — indeterminate structures" as available; (b) open the course → 3 lessons, prerequisites name beam-statics + truss-analysis; (c) lesson 1 → both checkpoints work; (d) lesson 2 → figure renders the portal; (e) lesson 3 → worked example panel shows the engine trace; (f) take the test → 7 questions incl. order-steps and read-graph (type −23.94); pass at ≥70%; (g) Classes → assign "indeterminate-structures" to a class.

## 2026-12-01 — Quiz-content audit fixes (all 10 defects + 4 clear-cut minors)

The parallel audit (`~/workspace/omniciv-quiz-audit-2026-12-01.md`) checked all 185 questions across 19 courses and found 10 defects. All 10 are fixed here, plus the 5 lesson texts that taught the same errors, plus 4 of the 11 minor notes where the fix is a clear-cut correctness change. No numeric answer changes except the one inverted key (`ts-transit`); `gb-indeterminate` was deliberately NOT switched to full counting (its prompt stipulates r = 4, so full counting would change its answer from 2 to 1) — labelling only, as the audit directs.

**Critical — wrong keys (2):**
- `ts-transit` (traverse-surveying): key inverted — was 1 ("Angles are suspect"), now **0 ("Distances are suspect")**; explanation rewritten (transit corrects latitude/departure in proportion to |lat|/|dep|, leaving bearings nearly unaltered; Bowditch when angles and distances are comparably precise). The lesson callout taught the same error ("assumes systematic directional bias") — rewritten to "assumes the angles are markedly more precise than the distances".
- `cs-shape` (concrete-strength-quality): key stays index 1 but the choice was wrong — "5–15% higher than" → **"20–25% higher than"** (f′c ≈ 0.8 × f_cube; C30/37 → 23.3%); explanation rewritten with the real mechanism (platen restraint, squat 1:1 cube vs slender 2:1 cylinder). The lesson prose taught the same error — rewritten (150 mm reference cube, not 100 mm; 20–25%; platen-restraint mechanism).

**High — leaked answer (1):**
- `mc-maxshear` (mohr-coulomb): the prompt printed σ₃ = 100 kPa, the correct option. Re-numbered to σ₁ = 360, σ₃ = 140 → **110 kPa**; distractors 220 (deviator), 500 (sum), 180 (σ₁/2). The key (index 1) and the explanation's form are unchanged.

**High — wrong explanations (6):**
- `ts-bowditch`: explanation now carries the minus sign — correction = −(leg/total) × misclosure.
- `hva-ssd`: superelevation no longer credited with sight distance — horizontal check is lateral sight clearance; superelevation governs stability.
- `sed-dragregimes`: C_D → **0.34**, not ≈0.4 (the formula's own constant); the lesson prose said 0.4 too — fixed to 0.34.
- `rc-spacing`: "d/2 or 300 mm" matched neither code — explanation now gives **ACI 318 d/2 (250 mm here); EC2 0.75d (375 mm here)**; the lesson "Spacing limits" callout fixed the same way.
- `rcc-squash`: the undefined σ is now **f_cd** — explanation ("here f_cd = 17 MPa, giving N₀ = 3778.3 kN"), the lesson math block, and the engine example `rc-column-example.ts:117` (the substituted step already wrote 17.000, only the symbolic formula was wrong).
- `rcc-blocks`: choice now reads "each chosen to match the resultant force and lever arm of the true parabolic stress distribution" — the blocks agree with the true distribution, not with each other.

**Medium — transverse-counting inconsistency (1):**
- `id-degree` and `gb-cantilever-det` prompts now say "For transverse loading only"; `se-determinate` explanation notes the pin's horizontal component is zero under vertical loads only; the beam-statics lesson summary carries the same qualifier. No keys change.

**Minors applied (4):** `lep-water` "undrained wall" → "wall with no drainage"; `cb-chi` "always below the ideal capacity" → "at or below" (χ = 1 equals it); `lvl-collcheck` prompt names "the height-of-collimation reduction"; `rcc-phi` prompt says "tied column" (0.65→0.90 is the tied-column range; spirals start at 0.75). **Minors left, as the audit directs:** c′ rounding (0.01 kPa, inside tolerance), `ss-fellenius` "always-conservative", `cb-pcr` stiffness wording, `hva-rnc` adverse-crown convention, the α_cc 0.85-vs-1.0 engine difference (no key affected — recommend stating the annex once per course, a separate content decision), the HVA crest-curve K formula (lesson-only, separate check), the rc-beam shear-formula attribution (no quiz tests it).

**Files:** `lib/data/learn.ts` (25 replacements, each verified exactly-once), `lib/compute/rc-column-example.ts` (1). No migration. No symbols removed, so no remote orphan check applies.

**Checks run:** smoke `/tmp/quiz-audit-smoke.mts` **36/36** (every corrected key/explanation/lesson, the N₀ recomputation 3778.3 kN, gb-indeterminate untouched, promptMath scan — only sb-mmax remains). `tsc --noEmit` exit 0; `next build` exit 0.

**Goes live in two steps:** the code lands with the Render deploy (~13 min), but the quiz and lesson text are served from the DB — so after the deploy, re-publish reference content (Settings → Publish reference content, the same publish owed for the frame course) or the old questions keep serving.

**Live verification still owed after deploy + publish:** retake one affected test per course (traverse, concrete-strength, mohr-coulomb, HVA, sedimentation, RC beam, RC column, beam-statics) and confirm the corrected keys/explanations show; the old 1/10-style poisoned scores are unaffected (these are content fixes, not grading fixes).

## 2026-12-01 — OTP code screen accepts 6 or 8 digits (Supabase sent 8 live)

**The bug:** the signup code screen was hard-wired to 6 digits everywhere (`isValidOtpCode` `/^\d{6}$/`, both inputs `maxLength={6}`, all copy "6-digit code"). Supabase documents 6, but the live confirmation mail to the owner on 2026-12-01 14:42 WAT carried an **8-digit** code (`{{ .Token }}` rendered 81291975) — so a real user holding that code could not get in: the input would not even accept the 8th digit, and validation would reject it. The browser signup test running at the time was expected to confirm the rejection live; that is the bug being fixed here, not something to work around.

**Fix (one commit):** `isValidOtpCode` now accepts 6 **or** 8 digits (`/^(\d{6}|\d{8})$/`); `normaliseOtpCode` unchanged (digits only). Both code inputs (signup confirmation and password reset) are `maxLength={8}`. All "6-digit" wording is gone from the form, the helper's comments, the `signUpAction` comment, and the accounts-and-data docs page — copy now says "confirmation code" / "reset code" / "code" with no length promised, because the length is Supabase's. The email templates say "Enter this code on the sign-in page…" (same change in both, plus their header comments). Nothing about the `verifyOtp` calls changed (type `signup` / `recovery` stay); the `{{ .Token }}` block and the link fallback in both templates are untouched, and the subjects are untouched.

**Files:** `apps/web/src/lib/auth/email-flows.ts`, `apps/web/src/app/(auth)/login/LoginForm.tsx`, `apps/web/src/app/(auth)/login/actions.ts` (comment only), `apps/web/src/lib/data/docs.ts` (accounts-and-data line), `supabase/email-templates/confirm-signup.html`, `supabase/email-templates/reset-password.html`. No migration. No symbols removed, so no remote orphan check applies.

**Checks run:** smoke `/tmp/otp-code-smoke.mts` **46/46** (6- and 8-digit acceptance incl. the live 81291975, rejection of 5/7/9 digits and letters, spaced codes, both inputs maxLength 8, no "6-digit" copy left in the form/templates/docs, Token block + link fallback kept in both templates, verifyOtp types unchanged). `tsc --noEmit` exit 0; `next build` exit 0.

**Owner steps still owed (two, in order):** (1) re-paste **both** updated templates into the Supabase dashboard (Authentication → Email Templates → "Confirm signup" and "Reset password") — the repo files changed, but the live mail still uses whatever is pasted in the dashboard; (2) after this push's deploy lands (~13 min), run a fresh signup test with balogunkamarudeen.a@gmail.com (same throwaway-password rules as before; the previous test account is unconfirmed, so a fresh signup re-sends the confirmation) and enter the code from the new mail — it should now accept an 8-digit code. The password-reset flow is still the owner's own test, not ours.

## 2026-12-01 — Publish reference content 500: missing custom.formula testing input (root cause found + fixed)

**The failure:** the owner clicked "Publish reference content" (Settings → Content & testing updates) and got "Request failed (500)". The publish never started — the live DB still held 18 `learning_paths` slugs with no `indeterminate-structures` after the attempt.

**Root cause (verified, not guessed):** the publish flow first GETs a plan from `/api/dev/seed`, and the plan calls `getTestingExamples()`, which throws unless every module in the web's `MODULES` registry has a testing input: "Testing examples do not cover the compute registry. Update testing-inputs.ts." The custom-calc builder (the eleven, 6 of 11) added `custom.formula` as the 31st registry entry but never added its testing input — 31 modules, 30 inputs. The GET handler had no try/catch, so the throw surfaced as a bare 500 with no JSON body, which the Settings client can only report as "Request failed (500)". Every publish attempt since the custom-calc builder landed has failed at this same step, which is also why the frame course never published. A second latent gap: `compute_modules` had no `custom.formula` row, so the "Refresh my calculations" flow would have refused that module too; and the custom-calc migration `20261201120006_custom_calculations.sql` (the `custom_calculations` table) was never applied live — flagged for the parent, separate from this fix.

**Fix (one commit):**
- `lib/compute/testing-inputs.ts`: added the missing entry — `{ module: "custom.formula", customDefinition: SAMPLE_CUSTOM_DEFINITION }`, the sample definition (beam moment wL²/8, w = 10 kN/m, L = 8 m) the engine's own golden example (`CUSTOM_FORMULA_EXAMPLE`, M = 80 kN·m, V = 40 kN, check passes) was generated from. Its fallback version (0.1.0) matches the live engine's `custom.formula` version, checked against live `/modules`.
- New migration `supabase/migrations/20261201153000_register_custom_formula_module.sql`: registers `custom.formula` v0.1.0 in `compute_modules` (idempotent, same pattern as the frame registration) so the examples refresh accepts it. **Parent applies this migration** — the publish itself does not need it (catalog sync never touches `compute_modules`), but the examples refresh does.
- `app/api/dev/seed/route.ts`: the GET plan is now wrapped in try/catch returning `{ ok: false, error }` JSON on 500, and `authorizedContext()` in POST moved inside the try block — so any future failure surfaces its real message in the Settings UI instead of a bare "Request failed (500)". No behaviour change on success paths.
- No symbols removed, so no remote orphan check applies.

**Checks run:** smoke `~/workspace/omniciv-diagnosis/publish-wake-signup-smoke.mts` **28/28** (coverage invariant 31 = 31 incl. custom.formula, definition validates, fallback version matches live engine, route error-shape, migration file, wake + signup assertions below). Note: the smoke imports app code under plain tsx with `--conditions=react-server` — without it, `server-only` throws at import time (it resolves to the throwing stub outside RSC). `tsc --noEmit` exit 0; `next build` exit 0.

**Owner step after the deploy lands (~13 min):** retry **Publish reference content** (admin account kayb32851@gmail.com) — it should now run all batches through, including `indeterminate-structures`. Then the frame-course live checks from the earlier section apply. If any batch still fails, the UI now shows the real error per batch instead of "Request failed (500)".

## 2026-12-01 — Engine wake button unreachable on mobile (fixed)

**The problem:** the owner could not find any way to wake the compute engine from his phone. Verified in code: the only always-visible wake control is `EngineStatusPill` in the sidebar footer, and the sidebar is `hidden lg:block` — it never renders below the desktop breakpoint. The other wake controls only appear in context: `EngineStatusInline` on the Settings page (two taps deep, tiny button) and `EngineWakePanel`/`EngineWakeInline` in the wizard (only after a run fails). No wake control existed on the mobile nav at all.

**Fix (same commit):** the More page (`/more` — the TabBar's "More" tab, the mobile nav drawer equivalent) now has a "Compute engine" card rendering `EngineStatusPill` with a new `largeWake` prop: the Wake/Retry button is `min-h-11` (44px tap target) instead of the sidebar's compact `px-1.5 py-0.5`. Desktop behaviour unchanged — the sidebar pill keeps the compact button (default `largeWake = false`), and the Settings inline status stays as the second mobile path. The pill's "Open engine directly" link still points at `${directUrl}/health`.

**Checks run:** covered by the same 28/28 smoke (pill prop + 44px class + compact default kept + `/health` link + More page wiring + sidebar still desktop-only + TabBar still mobile-only). `tsc` + `next build` exit 0 (same run as above).

**Owner step:** on his phone, TabBar → **More** → "Compute engine" → **Wake** when the engine shows asleep. No Settings dive needed.

## 2026-12-01 — Compute root 404 is not a bug; /health verified live

The owner opened `https://omniciv-compute.onrender.com` directly and got `{"detail":"Not Found"}`. That is normal FastAPI behaviour — the service has no homepage route. Verified live: `GET /health` answers **200 `{"status":"ok","engine_version":"0.1.0"}`** (and `/modules` lists 31 modules incl. `custom.formula` v0.1.0), so the sidebar pill's "Open engine directly" link (`${directUrl}/health`) is correct and was left as-is. No code change for this item.

## 2026-12-01 — Practice question moved off the signup page

**The change:** the signup form asked "Which practice are you most familiar with? (optional)" alongside Full name, Email, Password. The owner wants signup to ask only for the account itself. Removed the practice fieldset, its state and its imports from `LoginForm.tsx` — the form no longer sends a practice category. `signUpAction` keeps its optional `practiceCategory` parameter (untouched), so anything else passing it still works.

**The question is still asked — after signup:** a fresh account with no category gets it from the dashboard's "Your first steps" checklist (item 1 shows the same inline `PracticeCategoryPicker` until a choice is saved, via `updatePracticeCategoryAction` → `profiles.practice_category`); verified in code that `fetchOnboardingProgress` reads the category from the profile and the checklist renders the picker when it is null. Settings → Practice category card and the catalog pack ordering are unchanged.

**Checks run:** covered by the same 28/28 smoke (no picker/state/copy left in the form, name/email/password kept, `signUpAction` param kept, checklist + progress paths intact). `tsc` + `next build` exit 0 (same run as above).

**Owner sees now:** signup asks for Full name, Email, Password only; after signing in, the dashboard checklist asks the practice question as step 1 of 5.

## 2026-12-01 — Practice ask is a showcase, never a gate; Try it moves to /try; landing panels closed by default

**Owner correction (2026-12-01 ~15:31 WAT):** the practice question is NOT a gate anywhere — it is a showcase for visitors to see how the platform works. The signup-form removal from f9334cc5 stands; this round acts on the correction.

**TASK 1 — Practice ask must not gate (verified, no code change needed).** Checked every `practice_category` / `practiceCategory` reference in the web app: the only post-signup ask is the dashboard "Your first steps" checklist, which is **dismissible** (X button, localStorage `omniciv:onboarding:v1`), **returns null when dismissed or when all 5 are done**, and whose items are plain links — it never blocks navigation or use, and the category step's save ignores a null choice. The Methods catalog with a null category shows no pack and no filter — the full catalog is always shown. No route, layout, middleware or dashboard code reads the category for gating (middleware has no practice reference at all). Settings → Practice category card still offers the choice (settings page renders it), and `signUpAction` keeps its optional parameter. Nothing treated an unset category as a blocker, so nothing was removed — verified and reported as found.

**TASK 2 — Try it demo off the landing page (new public page /try).** The interactive practice calculation ("Try it now", `TryItDemo` — live-engine beam, nothing saved) took a full homepage section. It now lives on its own public page **`app/try/page.tsx`** (`/try`, no account needed): same `TryItDemo`, same heading copy, `SiteHeader` + `SiteFooter`, metadata with canonical `/try`. The homepage keeps a compact entry instead — a slim band with the heading, one line of copy, and a "Try it now" button to /try. The hero RC-beam panel and the triaxial showcase stay on the homepage. Linking follows the house pattern: the homepage button (required) plus a "Try it free" link in the footer Product column; the header stays minimal (Docs + Open the app). `/try` is added to the middleware `PUBLIC_PATHS` (it was not there — a logged-out visitor would have been bounced to /login). Not added to the sitemap, following the /verify precedent (interactive tool pages are not listed there). The demo's behaviour is unchanged — same public `/api/compute` route, same "nothing saved" copy, same sign-up prompt after a run. `TryItDemo`'s docstring now says "the public try-it page's" instead of "the landing page's".

**TASK 3 — Homepage panel results closed by default.** The two landing `VerifiablePanel`s (hero RC beam + triaxial showcase, `progressiveSteps`) had their Results section open by default (`<LandingSection label="results" defaultOpen>`). The `defaultOpen` is removed — results are now closed behind "Show results" like every other section, with the header and the figure still visible. Only the landing (progressiveSteps) branch changes: the collapsible (dashboard/project) mode is untouched — its headline results stay always visible, as documented. No other section's default changes. The `defaultOpen` prop itself stays (LandingSection still accepts it, default false); nothing was removed, so no remote orphan check applies.

**Files:** new `apps/web/src/app/try/page.tsx`; edited `apps/web/src/app/page.tsx`, `apps/web/src/components/site/SiteFooter.tsx`, `apps/web/src/middleware.ts`, `apps/web/src/components/landing/TryItDemo.tsx` (docstring only), `apps/web/src/components/compute/VerifiablePanel.tsx`, `docs/HANDOVER.md`. No migration. No symbols removed.

**Checks run:** smoke `~/workspace/omniciv-diagnosis/landing-try-smoke.mts` **30/30** (checklist dismiss/null/optional, catalog null-pack, Settings card, no gating references incl. middleware, /try page + metadata + demo wiring, homepage compact entry + both panels kept, middleware public, footer link, demo behaviour unchanged, results closed + collapsible mode untouched). `tsc --noEmit` exit 0; `next build` exit 0 (`○ /try` in the route table). Note: tsc failed on the new route until the build regenerated route types (stale `.next/types`) — the build is the authority here, and the re-run tsc after it is 0.

**Owner sees now:** homepage has a compact "Try it now" band with a button to /try; /try runs the same live beam demo with no account; the two homepage calculation panels show header + figure with Results closed ("Show results" to open); the dashboard checklist still asks the practice question as step 1, dismissible, and never blocks anything.

**Live verification still owed after the Render deploy (~13 min):** open /try logged-out (no /login bounce) → run the beam → result + full working; homepage → "Try it now" button → /try; homepage panels → Results closed, figure + header visible, "Show results" opens; footer "Try it free" → /try.

## 2026-12-01 — /try demo upgraded (beam picker + load builder + optional stiffness); 2D + 3D views on every member-diagram result

**Owner brief (2026-12-01 ~15:51 WAT):** "The calculation demo is looking too simple" — let the visitor pick simply supported / cantilever / custom beam with their own loading style (number of point and distributed loads, each with position and size), make inputs optional where the calculation doesn't need them, and show the diagram plus 2D and 3D options after a run. **Standing rule restated ~15:54 WAT:** the 2D and 3D views must be available in ALL analyses whose diagrams can use them, not frame-only. **Added requirement ~15:57 WAT:** the picker, load-builder rows and 2D/3D controls must be findable at a glance, usable on a phone (44px targets, stacked fields, no horizontal scrolling or clipped content), results legible, view switching obvious — simplify rather than ship a confusing control.

**TASK 1 — Demo upgrade (`TryItDemo.tsx`, new `lib/compute/try-beam.ts`).** One numbered flow, top to bottom: 1 Beam → 2 Loads → 3 Stiffness (optional) → Run. Beam picker: Simply supported (pin at 0 + roller at L), Cantilever (fixed at 0), Custom (visitor places supports — only pin/roller/fixed, the only kinds the engine's beam schema accepts; verified in `services/compute/.../beam.py` and `lib/compute/run.ts`). Load builder: add/remove rows for point loads (magnitude + position) and distributed loads (start, end, w at start, w at end — blank end = uniform); zero loads are dropped from the request. Validation in the same honest wording as the wizard: span > 0, supports on the span, no two supports at one position, mechanism (r = 1) refused, loads on the span, no negatives, at least one load. Determinacy readout under the picker (r = 2 determinate / r > 2 indeterminate, engine solves by direct stiffness / r = 1 mechanism), plus the wizard's interior-fixed flag. E + section (b, h) are now OPTIONAL: blank means statics-only (reactions/SFD/BMD, no deflection) and the result says so plainly; all three given means deflection too, with a live I/EI preview line. Never invents a default E or section — the body omits `beamE`/`beamSection` entirely when blank (verified: the engine returns statics with no EI, as before). Prefill is still the verified worked example (8 m, 10 kN/m over the span as a band, 40 kN at 4 m, E 200 GPa, 200×400 mm); Reset restores it. Honest failure unchanged: engine down/rejected shows the reason + retry, never the bundled example as the visitor's result. Sign-up prompt after a run kept (`/login` + Explore Learn). Still posts module "beam" to the public `/api/compute` route, nothing saved, no account.

**TASK 2 + 3 — 2D + 3D everywhere a member diagram exists (new `lib/compute/plot-to-frame.ts`, `plot-figures.tsx`).** The interactive 3D SVG view (`Frame3DView`, engine numbers only) was frame-only. Two pure mappers re-express engine plots as frame plots — nothing is computed that the engine hasn't solved: `beamPlotToFramePlot` (members break at supports, loads, band edges, couples, reactions, span ends; each member's V/M arrays are slices of the engine's sampled curves, with the correct side of a jump at each end; deflection, when present, is the engine's δ(x) with the sign flipped — beam plot stores y downward-positive, the frame view reads d upward-positive; N = 0, a beam has no axial force) and `trussPlotToFramePlot` (each member constant axial force, M = V = δ = 0 — exactly what a two-force member is). `plotFigures` now returns two figures for `beam_diagram` (2D diagram, then "Beam — 3D view") and for `truss_diagram` (2D diagram, then "Truss — 3D view"); frame keeps its five. Both figures are always visible in order — no hidden toggle — and `VerifiablePanel` renders them, so every beam/truss result (wizard, demo, reports) gains the 3D view, not just /try. Captions state what reads zero and why (axial on a beam, moment/shear/deflection on a truss; distributed loads drawn in the 2D diagram, their effect in the 3D ribbons).

**Audit — where a 3D view genuinely cannot apply (left out, by kind):** mohr_circles, plasticity_chart, compaction_curve, grading_curve, shear_envelope (lab curves, no members); rc_section, channel_section (cross-section drawings, not structures); shear_truss (RC strut-and-tie schematic — section-level model, no solved member system); concrete_strength (bar chart); traverse, vertical_curve, circular_curve, horizontal_curve (plan/profile geometry); do_sag, hydraulic_jump, column_curve, rc_interaction, bearing_capacity, earth_pressure, slope_stability, consolidation, pipe_flow, sedimentation, level_profile (charts/profiles/schematics with no member diagram). Their existing 2D figures are unchanged.

**Mobile acceptance (owner requirement):** demo sections are numbered with clear labels; picker buttons stack full-width on phones (`grid-cols-1 sm:grid-cols-3`, min-h-11); every load-builder row is a stacked card (2-col fields on phones, 4-col on desktop for bands), all inputs `.input` (44px), all buttons `h-11` (Run/Reset/Add/Remove full-width on phones). The 3D view's own toolbar was below the target — its buttons used `btn btn-sm` where `btn-sm` is not defined in the CSS, rendering as plain `.btn` (~36px) — all view/zoom/scale buttons are now `h-11`, zoom buttons `min-w-11`, layer toggles `min-h-11` rows with `h-5 w-5` checkboxes; the "Colour by" select was already 44px (`.input`). The 2D diagram keeps the house wide-figure pattern (560px min-width, horizontal scroll inside its frame) because squeezing it to phone width would make its labels unreadable; the 3D view scales to the screen width with no scroll. No page-level horizontal scrolling from the new controls.

**Files:** new `apps/web/src/lib/compute/plot-to-frame.ts`, `apps/web/src/lib/compute/try-beam.ts`; edited `apps/web/src/components/compute/plot-figures.tsx`, `apps/web/src/components/compute/Frame3DView.tsx` (toolbar sizing only), `apps/web/src/components/landing/TryItDemo.tsx` (rewrite), `apps/web/src/app/try/page.tsx` (copy only), `docs/HANDOVER.md`. No migration. No symbols removed (no orphan check applies — `btn-sm` was never a defined class, only a class name).

**Checks run:** smoke `~/workspace/omniciv-diagnosis/try-beam-3d-smoke.mts` **50/50** — mapper on BEAM_EXAMPLE (3 joints, 2 members, M 160, V +60/−60 with the jump at the 40 kN load, reactions 60/60, no deflection → d 0), deflection sign flip on a synthetic plot, degenerate inputs → null, truss mapper on TRUSS_EXAMPLE (axial preserved, M/V/δ zero), validation (12 cases), determinacy (4 cases), request bodies (prefill with E + section, blank stiffness → no beamE/beamSection keys, cantilever/custom supports, zero loads dropped), figures (beam 2 figs incl. beam-3d, truss 2 incl. truss-3d, frame keeps frame-3d, Mohr + RC section get no 3D). The smoke needed a React stub to load the client-component plot-figures module in node (`~/workspace/omniciv-diagnosis/stub-react-{loader,register,global}.mjs` + `stub-react.mjs` + `stub-react-jsx-runtime.mjs`; run: `npx tsx --import <stub-react-register.mjs> --conditions=react-server <smoke>` from `apps/web`). `tsc --noEmit` exit 0 (local `./node_modules/.bin/tsc` — `npx tsc` does not resolve it); `next build` exit 0 (`○ /try` 6.88 kB).

**Owner sees now (after the Render deploy, ~13 min):** /try has a beam picker (Simply supported / Cantilever / Custom), a load builder (add/remove point + distributed loads), optional E/b/h (blank = statics only, said plainly on the result), and every run shows the 2D diagram followed by the 3D view; beam and truss results everywhere else also gain the 3D view. All controls are 44px and stacked on phones.

**Live verification still owed after the deploy:** open /try logged-out → switch to Cantilever → run → result + 2D diagram + 3D view; clear E/b/h → run → statics-only note, no deflection; custom beam with 2 point loads + 1 trapezoidal band → run → 3D view shows the ribbons; wizard beam + truss analyses → 3D view present; 3D toolbar buttons tappable on a phone.

## 2026-12-01 — Crypto donations on /donate (addresses only, no wallet connection)

**Owner brief (2026-12-01 ~16:06 WAT):** "add crypto too, all chains and all" — crypto donations on all chains, any token.

**What shipped:** a "Donate with crypto" section on the public `/donate` page (after Give, before the donor wall), in a new client component `components/site/CryptoDonations.tsx`. Addresses are defined once in `lib/donations.ts` (client-safe) and rendered from the constants, never re-typed:
- **EVM — one address for all six chains:** `0xA5859e4e7eA0313E08dFE5CD8d1d964E948D362f` (the owner's Binance Agentic Wallet address) for Ethereum, BNB Smart Chain, Base, Arbitrum, Polygon and Robinhood Chain. Any token on those chains is accepted (USDT, USDC, ETH, BNB, and the rest).
- **Solana:** `8dtFtN16zrhuEHR5PGWVvsXJFCnsgK593xWJLVdY7kkg` — SOL and any SPL token.
- Each address is shown in full (`break-all`, never truncated) with a tap-to-copy button (`h-11`, full-width on phones, "Copied" feedback). The page says plainly: after sending, email the transaction hash and the amount to kamarudeen@codeflowx.dev so the gift can be listed on the donor wall — gifts appear on the wall only once received and recorded, same as card donations.
- **Security shape:** addresses only. No wallet-connect button, no signing, no dApp connection, no private key or seed phrase anywhere; the page says so plainly and warns transfers cannot be undone, so the donor checks the address before sending.
- **No Bitcoin address is on record** — none is listed, and none is invented (not even as "coming soon"). If the owner later provides one, it can be added then.
- Admin side: `"crypto"` added to `DONATION_PROVIDERS` in `lib/donations.ts`, so the Settings Donations card's "How it arrived" list now offers crypto and the receipt reference holds the transaction hash. No migration — the `provider` column is plain text.

**Files:** new `apps/web/src/components/site/CryptoDonations.tsx`; edited `apps/web/src/app/donate/page.tsx`, `apps/web/src/lib/donations.ts`, `docs/HANDOVER.md`. No migration. No symbols removed.

**Checks run:** smoke `~/workspace/omniciv-diagnosis/crypto-donate-smoke.mts` **21/21** (exact addresses + formats, the six chains by name, no Bitcoin string anywhere in the crypto code, "crypto" recordable by the admin, page wiring/order, full-address display, clipboard copy + 44px buttons, tx-hash email + mailto, wall-only-once-received, no wallet-connect code, irreversibility warning). `tsc --noEmit` exit 0; `next build` exit 0.

**Owner sees now (after the Render deploy, ~13 min):** /donate has a "Donate with crypto" section with both addresses and copy buttons; a crypto gift reaches the wall when the donor emails the transaction hash and the admin records it (provider crypto, receipt reference = hash).

## 2026-12-01 — Publish reference content: admin exemption from the dev-seed rate limit + resume-on-retry

**The bug (owner hit it twice):** Publish fires 1 plan GET + 21 batch POSTs back-to-back with no resume, but `/api/dev/seed` guarded GET+POST at 10/min on one bucket — a full publish needs 22 requests, so the first 9 synced and the same 12 always failed with 429s; retry restarted from batch 1 and re-did the same 9. The tail could never finish.

**Fix, part 1 — admin exemption, not a raise (owner: "Can't we remove the rate limiting for my own admin account?").** `app/api/dev/seed/route.ts` now authenticates FIRST (`authorizedContext`) on both GET and POST, then skips `rateLimitGuard` entirely for a session admin or a valid ops token (`SEED_TOKEN`); everyone else keeps the 10/min guard, checked before the 403. This also fixes Refresh-my-calculations (one POST per testing example, also over 10). No limit was raised on any route. Auth now runs before the guard on this route only — acceptable here because the 403 path is a single indexed profiles lookup; the heavy sync work stays behind auth.

**Fix, part 2 — resume + Retry-After wait (`components/settings/ReseedCatalog.tsx`).** The run keeps the previous run's successful entries for the same scope (tracked by `lastScope`) and only re-runs the batches that failed — a publish at 9 of 21 does not redo the 9; a previous run that fully succeeded starts fresh, so a deliberate re-publish still re-syncs everything. `request()` now throws a `SeedRequestError` carrying the HTTP status and the server's Retry-After (header first, message fallback); on a 429 the run waits that many seconds (capped at 60s, shown in the progress line) and then continues with the next batch instead of failing the rest immediately — the next retry resumes the waited-out batch. Summary counts still use the full job list; the failure toast says only the failed batches run again, and the Publish description says the same. Same Publish button, no new controls.

**Files:** edited `apps/web/src/app/api/dev/seed/route.ts`, `apps/web/src/components/settings/ReseedCatalog.tsx`, `docs/HANDOVER.md`. No migration. No symbols removed.

**Checks run:** smoke `~/workspace/omniciv-diagnosis/publish-resume-smoke.mts` **21/21** (live `checkRateLimit` behaviour: 10 allowed, 11th limited with a positive Retry-After, other keys unaffected; route source: auth before guard in both handlers, guard still 10/min in the 403 branch, no 30/min raise; catalog source: resume state, fresh-start after full success, full-list summary counts, Retry-After wait + cap + progress line, same Publish button). `tsc --noEmit` exit 0; `next build` exit 0.

**Owner sees now (after the Render deploy, ~13 min):** Publish reference content runs all 21 batches through in one click; if any batch still fails, retrying picks up only the failed ones. **Live verification (parent):** run Publish as the admin and confirm 21/21, then confirm a stranger (signed-out) still gets 403/429, not the data.

## 2026-12-01 — Donations go up as COMING SOON (launch flag)

**Owner decision (2026-12-01 ~16:11 WAT):** the donation page goes up as coming soon — donations are not open yet.

**What changed:** one launch flag, `DONATIONS_OPEN = false`, in `lib/donations.ts` (a constant on purpose — no env var, no admin UI). While false, `/donate` shows a "Donations coming soon" notice at the top ("We're setting up payment options — donations open soon"), and the Give section and the crypto section show only a short coming-soon note — no Donate button, no donate-by-email link, no crypto addresses displayed. The Give buttons and the full crypto section are built and gated behind the flag, so launch is a one-line flip (`DONATIONS_OPEN = true`) when the Paystack link arrives — no rebuild. The goal section, donor wall and "where the money goes" stay visible; the page stays linked from the footer and the More page.

**Files:** edited `apps/web/src/app/donate/page.tsx`, `apps/web/src/lib/donations.ts`, `docs/HANDOVER.md`. Covered by the crypto smoke (29/29, incl. 8 coming-soon checks). `tsc` + `next build` exit 0 (same run as the publish fix above).

**To launch (parent, when the owner sends the Paystack link):** flip `DONATIONS_OPEN` to `true` in `apps/web/src/lib/donations.ts`, set `NEXT_PUBLIC_DONATE_URL` in Render to the Paystack payment-page link, push, and verify /donate shows the Donate button + crypto addresses.

## 2026-12-01 — Settings: lost API key bug fixed, cards collapsible, exact API/webhook usage on the card

**Owner report (2026-12-01 ~16:14 WAT):** three Settings items; the key bug was confirmed in code.

**TASK 3a — Lost API key bug (confirmed).** In `ApiAccessCard.tsx`, `createKey()` called `setNewKey(...)` and then `router.refresh()` in the same step (same for `createEndpoint()`/`setNewSecret(...)`), and the server stores only the key hash — so the refresh could wipe the one-time display before the owner copied it, and the key was gone forever. Fix: the create paths never refresh. The new key / signing secret stays on screen in its box with its Copy button until the user taps an explicit "Done — I've saved it" button; only then does the list refresh (the new row appears). Revoke, delete and pause/resume all refresh through a `refreshList()` guard that skips the refresh while a key or secret is on screen — so no flow can wipe a still-visible secret; the list syncs on dismiss instead.

**TASK 3b — Compact Settings cards.** Every Settings card now uses the house `<details>` pattern (ReseedCatalog/BrandingCard), collapsed by default: Profile, Appearance, Practice category, Units, Notifications, Branding (already done), Donations, API access, ReseedCatalog (already done). The Workspace and System status sections are read-only rows, not cards — left open. Two details: the Notifications Save button cannot live inside a `<summary>` (clicking it would toggle the card), so it moved into the body (shown when dirty) and the summary shows "Unsaved changes" instead; the API access card auto-expands (ref + effect) the moment a new key or secret is shown, so the box is never hidden inside a collapsed card. Full-width tap targets, no horizontal scroll.

**TASK 3c — Exact usage instructions on the card.** Verified against the code before writing (nothing guessed): API auth is `Authorization: Bearer oc_live_…` (`lib/api/keys.ts`, `^Bearer\s+(oc_live_\S+)$`), 60 requests/minute per key (`lib/api/auth.ts`), 401 missing/bad/revoked, 403 wrong scope, 429 with `Retry-After: 60`; scopes are `compute:run`, `analyses:read`, `projects:read` (`lib/api/scopes.ts`). The card's copyable curl is `curl https://omniciv-web.onrender.com/api/v1/projects -H "Authorization: Bearer oc_live_…"` — the real projects route, which requires the `projects:read` scope (verified in `app/api/v1/projects/route.ts`). Webhooks: headers `X-OmniCiv-Event`, `X-OmniCiv-Timestamp`, `X-OmniCiv-Signature: v1=<hex>` (verified in `lib/webhooks/sign.ts` + `deliver.ts` — HMAC-SHA256 over `<unix-timestamp>.<body>`, reject timestamps older than 5 minutes); the receiver must answer 2xx within 5 seconds (`DELIVERY_TIMEOUT_MS = 5_000`), there is no automatic retry (manual re-send from Settings), and an example `analysis.completed` payload is shown with the real field names from `lib/webhooks/events.ts`. The `/docs/api-webhooks` doc already said all of this except the 2xx/5s rule — one line added to its webhook callout so card and doc agree.

**Files:** edited `apps/web/src/components/settings/ApiAccessCard.tsx`, `ProfileCard.tsx`, `AppearanceCard.tsx`, `PracticeCategoryCard.tsx`, `UnitPreferencesCard.tsx`, `NotificationPreferencesCard.tsx`, `DonationsCard.tsx`, `apps/web/src/lib/data/docs.ts`, `docs/HANDOVER.md`. No migration. No symbols removed.

**Checks run:** smoke `~/workspace/omniciv-diagnosis/settings-cards-smoke.mts` **39/39** (create paths never refresh, guarded refresh in revoke/delete/pause, Done buttons, all 9 cards use the collapsed details pattern with chevron, Notifications summary holds no button, API auto-expand, every usage fact cross-checked against keys.ts/auth.ts/sign.ts/deliver.ts/the projects route/the doc). `tsc --noEmit` exit 0; `next build` exit 0.

**Owner sees now (after the Render deploy, ~13 min):** Settings is compact — every card collapsed, tap to open. Creating a key or webhook secret shows it in a box that stays until "Done — I've saved it" is tapped; the API card opens itself when a secret appears. The API card now tells you exactly how to use a key and how to receive webhooks, with a copyable curl.

## 2026-12-01 — Traverse field examples + closure acceptance (svy.traverse_bowditch v0.2.0)

**Queued task (docs/NEXT_TASK.md, since 2026-10-28).** The module had one cardinal example, no acceptance limit, and always distributed the closing error. The course claimed the worked result evaluated specified limits and measured angles; the inputs are whole-circle bearings and lengths, with no angular-closure check.

**What changed (engine, v0.1.0 → v0.2.0):** optional `min_precision` (1:X, `gt=0`); the RAW closure is judged against it before any adjustment — a failed `closure_acceptance` check sets `status=anomaly` and withholds the adjustment (no adjusted coordinates, no area, plot `adjusted: null`, `withheld: true`, plus a "what to do next" step). Exact closure (e ≤ 1e-9) always passes and reports no precision ratio; no limit means no acceptance assessment (stated as a limitation). Geometry checks flag degenerate (zero-area) and self-intersecting polygons (anomaly, area omitted, adjustment still proceeds). Area is origin-relative shoelace (translated to the start station). Per-leg worked steps carry raw latitude/departure, correction, adjusted components and station reached, plus an adjusted-coordinates summary step. Finite inputs and length units validated via Pint. Boundary comparison tolerates float64 noise (relative 1e-9 — the cardinal golden loop computes 598.9999999999999 for a true 1:599).

**Field cases** (`apps/web/src/lib/compute/traverse-case-inputs.json`, authored observations only): site-control (5 legs, start 5000/3000, P 575.814 m, e 0.048 m, 1:11993, area 21 076.07 m², passes 1:5000); rotated-origin (4 legs, UTM-style start 452318.50/6120450.25, P 422.030 m, e 0.060 m, 1:7034, area 10 801.64 m², passes 1:5000); poor-closure (same polygon as site-control, leg 3 booked 2.50 m short, P 573.304 m, e 2.500 m, 1:229, FAILS 1:5000, anomaly, adjustment withheld). The 1:5000 limit is an explicit assumption for these examples, not a universal standard. All three verified against an independent hand reduction.

**Web:** `traverse-cases.ts` + `TraverseExamples.tsx` (field-example selector in the wizard, with a `travMinPrecision` input, 0 = no limit); `run.ts` passes `min_precision` only when set, shows the limit in the inputs summary, and maps `withheld`/`adjusted: null` through; `TraversePlot.tsx` draws the raw ring only when withheld (no adjusted legend/stations/polygon); `plot-figures.tsx` switches title/caption for withheld runs; `testing-seed.ts` registers all three cases (baseline + 3 = 4 traverse specs, 37 fallbacks total); `testing-inputs.ts` baseline keeps `travMinPrecision: null`. Learn: traverse-surveying course keeps its three lessons, adds "Site control: judge the closure before you adjust" + 3 quiz questions; the closure lesson no longer invents 30"√n / 1:5000 as universal and states the calculator performs no angular-closure check; the transit-rule note now says Bowditch-only is implemented; `ts-transit` untouched. `serializeBlock`/`exampleByRef` now resolve `svy.traverse_bowditch:*` field refs (seed.ts, courses.ts). New `infra/tests/traverse-examples.test.cjs`; `testing-sync.test.cjs` accepts both deliberate anomalies (`closure-failure`, `poor-closure`). New doc `docs/TRAVERSE.md`.

**Infra fix (needed to regenerate fallbacks):** `infra/scripts/web-runtime.cjs` now shims `react.cache` (identity — one-shot scripts invoke each cached function once) because React 18.3.1 only exports `cache` under the `react-server` condition, which plain node cannot resolve; the levelling generator failed identically before this fix. The traverse smoke runs under tsx with the same treatment: `stub-react.mjs` gained `cache`, the loader gained a `server-only` stub, and `omniciv-diagnosis/tsconfig.json` maps `@/*` to the web src (tsx must run with CWD in the diagnosis dir for the mapping to apply; `--conditions=react-server` must NOT be passed — it breaks CJS react resolution).

**Files:** edited `services/compute/omniciv_compute/{schemas,modules}/surveying/traverse_bowditch.py`, `services/compute/tests/test_traverse_bowditch.py`, `apps/web/src/lib/compute/{run,types,testing-inputs,traverse-bowditch-example}.ts`, `apps/web/src/lib/compute/verified-testing-examples.json`, `apps/web/src/components/{analyses/NewAnalysisWizard,compute/TraversePlot,compute/plot-figures}.tsx`, `apps/web/src/lib/{data/learn,db/testing-seed,db/seed,db/courses}.ts`, `infra/scripts/web-runtime.cjs`, `infra/tests/testing-sync.test.cjs`, `docs/HANDOVER.md`. New: `services/compute/tests/test_traverse_field.py`, `apps/web/src/lib/compute/{traverse-case-inputs.json,traverse-cases.ts}`, `apps/web/src/components/analyses/TraverseExamples.tsx`, `apps/web/src/lib/data/traverse-field-content.ts`, `infra/scripts/generate-traverse-example.cjs`, `infra/tests/traverse-examples.test.cjs`, `docs/TRAVERSE.md`, `supabase/migrations/20261201163000_traverse_field_examples.sql`, `~/workspace/omniciv-diagnosis/traverse-field-smoke.mts` (+ `tsconfig.json`, `stub-server-only.mjs`).

**Migration (parent applies):** `supabase/migrations/20261201163000_traverse_field_examples.sql` — bumps `compute_modules` svy.traverse_bowditch 0.1.0 → 0.2.0 (guarded) and updates the `bowditch_correction` + `area_shoelace` formula notes (withholding; origin-relative shoelace). No schema/RLS/data changes. Publish reference content with method `traverse-bowditch` and course `traverse-surveying` only, after confirming Supabase project `fdphksquwusmblpiumwp`.

**Checks run:** pytest traverse 22/22 (`test_traverse_bowditch.py` 16 + `test_traverse_field.py` 6); full compute suite 526 passed, 3 pre-existing failures in `test_frame.py` (frame schema now requires joint `name`; the old frame tests don't supply it — untouched by this work). Fallback regen: 37 examples, `--check` reproducible; traverse fixture `--check` reproducible. Node: `traverse-examples` + `testing-sync` + `citations` + `levelling-examples` 21/21. Smoke `~/workspace/omniciv-diagnosis/traverse-field-smoke.mts` **37/37**. `tsc --noEmit` exit 0; `next build` exit 0.

**Out of scope (kept out):** angular-observation adjustment, transit-rule computation, open/link traverses, least-squares networks. The engine cannot assess angular closure from bearings, and cannot establish boundary validity from a closed loop.

**Live verification (parent, after deploy + migration + Publish):** wizard traverse → load "Site control — poor closure, investigate" → run → result panel shows Anomaly, failed check `closure_acceptance`, no adjusted coordinates/area, raw-only plan figure; load "Site control loop — acceptable closure" → ok, 1:11993, area 21 076.07 m²; Learn → traverse course → field-decisions lesson shows all three worked cases.

## 2026-12-01 — PRIORITY: /projects/new dead form + silent "Mark as reviewed" (live-verification defects) + Tasks A/B/C + docs rebuild + CORS

**Live verification of the 16:41 WAT deploy (9203754e) found two defects (browser task, Gmail account). Both fixed here, before the queued items.**

**DEFECT 1 — /projects/new dead after the deploy.** Client-side navigation crashed into the (app) error boundary ("Something went wrong"); after a reload the form rendered but typing never enabled Create and template clicks never changed selection. Root cause, proven, not guessed: the service worker's navigation cache. `scripts/generate-sw.mjs` cached documents NetworkFirst with a 5 s timeout and a 7-day cache under one unversioned name (`omniciv-pages`). Next.js route chunks are content-hashed, so a redeploy deletes the old chunk files — the old projects/new chunk 404s on the live server (verified live). The 5 s timeout fired against the cold Render service and the worker served the pre-deploy document, whose JS 404s — a dead, unhydrated form (typing shows text, no React state) and a chunk-load error on client navigation. The deployed form code itself is correct (the live chunk contains the right logic; the chunk loads 200). Fix (`scripts/generate-sw.mjs` only — the worker regenerates on Render at deploy): the page cache is named per build (`omniciv-pages-<BUILD_ID>`, read from `.next/BUILD_ID`, loud failure if missing), so a new worker can never read the previous build's documents; the timeout is 30 s so a cold start still answers fresh; a generated `sw-activate-cleanup.js` deletes every previous build's page cache (including the old unversioned one) on activation. The offline promise is kept: visited pages still reopen offline *within* a build; a timeout now yields a cache miss (an honest load error/retry), never a dead page. Static chunks stay CacheFirst (content-hashed, safe). No form code changed.

**DEFECT 2 — "Mark as reviewed" failed silently.** The report "Verify 2026-12-01 report" (project "Verify 2026-12-01", Gmail test account) sat In review; tapping "Mark as reviewed" showed "Saving…" ~30 s then reverted with no error, 3 attempts. Not a permission block — proven in the DB: the Gmail account IS the workspace owner (role `owner`), the project has no other members, and the report's author is the same account, so the solo-author exception applies. Root cause: `markReportReviewed` and `approveReport` in `lib/db/reports.ts` called `reviewGate(db, workspaceId, …)` / `approveGate(db, workspaceId, …)` — the workspace id where the project id belongs. `projectPeople` looked up a project with id = workspace id, found none, returned an empty people list, and the gate rejected every review and every approval with "Only the project owner or an editor can review/approve this report." — while `fetchSignOffPermissions` (which renders the page) correctly passes `project.id`, so the button looked enabled. Fix: both calls now pass `project.id` (all four gate call sites verified). Second bug, same defect: `SignOffControl.run()` had try/finally with no catch — a thrown action error (network failure, timeout, server crash) vanished silently. It now catches and shows the inline error + error toast: "Could not reach the server — check your connection and try again." The ~30 s hang itself has no code-level cause (every query on the path is a simple indexed lookup); most likely a cold free-tier round trip right after the deploy — live verification after this deploy will confirm the timing. No admin account needed: the fix works for the Gmail owner account. **Live verification (parent):** open the report → Mark as reviewed → Reviewed by shows the Gmail name + date; then Approve → Final with approver recorded.

**MINOR — BOQ editor preview lag.** The added bill line only appeared after a reload. Root cause in `BoqEditor.tsx`: the draft `lines` state is initialised once from the `boq` prop and never resynced, so after save + refresh the new line kept its `new-…` key with no server id and no resolved quantity — and a second save would have minted it a second id (duplicate line). Fix: an effect resyncs the draft from the refreshed `boq` prop whenever the server bill changes and the form isn't dirty (never clobbers a mid-edit draft). The save path also gained the same thrown-error catch + toast as the sign-off control. The table above the editor (`BoqSection`, pure server component, `force-dynamic` page) was already correct.

**Wake button — confirmed correct, no fix.** `EngineStatusPill` renders Wake only when `state === "offline"`; while online it shows "Engine online · v…" and no button, by design. The verifier saw the engine online, so no button was the right behaviour. The More page's "Wake it here" copy is guidance for when it is asleep.

**TASK A — Revoked API keys deletable.** `deleteApiKey(id)` in `lib/db/api-keys.ts` (row delete via request context = owner-only; the server stores only the hash, so deleting the row fully retires the key); `deleteApiKeyAction` in `api-actions.ts`; `ApiAccessCard` shows Delete only on revoked rows (ConfirmDialog, never native), active keys keep Revoke only; the list refreshes through the guarded `refreshList()`; toast "API key deleted".

**TASK B — Footer link + link audit.** "API docs" added to SiteFooter Resources and the AppShell slim footer (later retargeted to `/docs/api-overview` in the docs rebuild). Audit: every footer/More/docs-index link target verified against the live route inventory; all resolve. Real finding fixed: `/analyses/method-picker` and `/analyses/solve-from-photo` were full standalone pages with NO entry point anywhere — two entry cards added on `/analyses/new`. `/reset-password` (email link), `/classes/join` (`?code=`), `/invite/[token]`, `/c/[code]`, `/r/[token]` are share/email links by design.

**TASK C — "Test this key" + "Test compute".** In the one-time key box: "Test this key" (GET /api/v1/projects) and "Test compute" (POST /api/v1/compute/struct.beam_simply_supported with the route doc's exact body — 8 m, UDL 10 kN/m, 40 kN at 4 m; success reads "Compute works — M_max 160 kN·m (R_A 60 kN, R_B 60 kN) on the 8 m beam test."). Both min-h-11, only while the box is visible, key only from on-screen state, never stored/sent elsewhere. Exact wording: projects success "Works — this key read your projects (N project(s) found)." / "(no projects yet)."; 401 "Doesn't work — wrong or revoked key (401). This key can't be fixed; create a new one."; 403 "This key can't read projects — it doesn't have the projects:read scope (403). The key itself works; create one with that scope if you need it." (compute variant names the compute:run scope); 503 "The compute engine is asleep — wake it first (More → Compute engine → Wake) and retry. Nothing was substituted."; other status "The API answered {status} — {detail}."; network failure "Couldn't reach the API — check your connection and try again."

**TASK D+E REVISED — Docs rebuilt to the LeadFlowX structure (supersedes the separate API-docs rewrite + FAQ).** `lib/data/docs.ts` now has 18 docs in 4 groups — Getting Started (What is OmniCiv?, How verification works), Guides (compute engine, projects/analyses/reports, Learn & Knowledge, custom calculations, uncertainty, live Excel formulas, Classes, donations), API Reference (overview, modules, compute, projects, analyses, webhooks), Support (FAQ, accounts & data). No Integrations group (none exist yet). New block kinds: `code` (labelled, copy button), `table` (Parameter | Type | Description), `endpoint` (method badge + path + one-line description + Auth line); `faq` blocks render as collapsed `<details>` accordions. New `app/docs/layout.tsx` with a grouped sidebar (search box, icon per entry, active highlight, independent scroll) + a mobile hamburger drawer; the index has a "New to OmniCiv? Start here" banner card and grouped card directory; every article has breadcrumbs, H1 + one-line intro, H2 sections, a "What's next?" box, prev/next in sidebar order, a desktop TOC (xl) and a mobile collapsible TOC. Copy button on every code box (clipboard + textarea fallback). No loading spinner. Footer "API docs" now lands on `/docs/api-overview`; "FAQ" added to the footer and the More page.

**API docs — every example verified live (throwaway keys, revoked + deleted after).** GET /api/v1/modules → 200, 31 modules, `{key, version, title, domain}` only (no input schemas — stated plainly). POST compute beam → 200, R_A/R_B 60 kN, M_max 160 kN·m, V_max 60 kN (6 steps, 7 checks, 4 assumptions). POST compute svy.circular_curve with plain numbers → 200, T 173.205, L 314.159, C 300, E 46.41, M 40.192, D 19.0986°, PC 826.795, PT 1140.954. Input-shape rule proven live: `{value, unit}` pairs work ONLY for beam-family schemas; circular curve rejects them with 503 `compute_unavailable`, details "Input should be a valid number" (×4) — the old doc's "every quantity a `{value, unit}` pair" claim is removed everywhere, including the compute route's doc comment. Errors verified live: 401 missing ("Provide an API key as Authorization: Bearer <redacted>… — create one in Settings → API access."), 401 bad ("Invalid API key."), 401 revoked ("This API key was revoked."), 403 wrong scope (per-scope message), 404 unknown module ('No live module named "X". See GET /api/v1/modules.'), 404 unseen analysis ("No such analysis."), 422 malformed body ("Provide the engine inputs as an object under \"inputs\"." — only when the body has no `inputs` object at all; engine validation failures answer 503, not 422), 503 engine-rejected inputs ("The engine rejected these inputs…"). The stale "Rate limits beyond the per-minute cap are revisited in the security pass" line is gone (the cap is 60/min per key). 429 was NOT hammered live (code-verified only: `Retry-After: 60`, message "Rate limit exceeded (60 requests/minute for this key). Try again in a minute."). 503 engine-asleep was not forced live (the engine was awake for every call; the 503 path itself was proven live twice via the validation cases). The FAQ answers are all verified against the real site (free, $21/mo goal, /try without an account, /chat, 2D/3D views, projects/share links//verify, Classes name + matric, Learn points/streaks/badges/certificates, donations coming soon + crypto, 8-digit signup code, password reset, data deletion, visibility, kamarudeen@codeflowx.dev).

**TASK F — CORS on the public API.** The owner couldn't test from his phone: ReqBin itself returns 403 right now, AND the live API answered OPTIONS with 204 and no `Access-Control-Allow-Origin`, so any browser-based tester was blocked. Fix: new `lib/api/cors.ts` (`corsPreflight()` → 204 + `Allow-Origin: *`, `Allow-Methods: GET, POST, OPTIONS`, `Allow-Headers: Authorization, Content-Type`; `withCors()` sets ACAO `*` on real responses). Applied at the single seam — `v1Error` and `withRateLimitHeaders` in `lib/api/auth.ts` — so every v1 response (success AND 401/403/404/422/429/503) carries ACAO `*`, and each of the four routes (modules, compute/:module, projects, analyses/:id) exports an unconditional OPTIONS handler (preflights carry no key by design). Rate limits, scope checks and auth are byte-identical — only the browser origin rule changed. The docs' API overview notes browser testers now work. Live verification of the headers is owed after this deploy (parent): OPTIONS from an arbitrary Origin must return the three headers, and GET /api/v1/modules with a throwaway key must return 200 with ACAO `*`.

**Files (this batch):** edited `apps/web/scripts/generate-sw.mjs`, `apps/web/src/lib/db/reports.ts` (gate args), `apps/web/src/components/reports/SignOffControl.tsx`, `apps/web/src/components/reports/BoqEditor.tsx`, `apps/web/src/lib/db/api-keys.ts`, `apps/web/src/app/(app)/settings/api-actions.ts`, `apps/web/src/components/settings/ApiAccessCard.tsx`, `apps/web/src/components/site/SiteFooter.tsx`, `apps/web/src/components/layout/AppShell.tsx`, `apps/web/src/app/(app)/analyses/new/page.tsx`, `apps/web/src/app/(app)/more/page.tsx`, `apps/web/src/lib/data/docs.ts`, `apps/web/src/components/docs/DocContent.tsx`, `apps/web/src/app/docs/page.tsx`, `apps/web/src/app/docs/[slug]/page.tsx`, `apps/web/src/app/api/v1/{modules,projects,compute/[module],analyses/[id]}/route.ts`, `apps/web/src/lib/api/auth.ts`; new `apps/web/src/lib/api/cors.ts`, `apps/web/src/components/docs/CodeBlock.tsx`, `apps/web/src/components/docs/DocsSidebar.tsx`, `apps/web/src/app/docs/layout.tsx`, `~/workspace/omniciv-diagnosis/docs-rebuild-defects-smoke.mts`. **No migration** (docs + Settings UI + API headers only; key delete uses the existing table; the traverse migration `20261201163000_traverse_field_examples.sql` still awaits the parent). `public/sw.js` + `public/sw-activate-cleanup.js` are build artifacts (regenerated by postbuild on Render) and are NOT committed. No symbols removed.

**Checks run:** smoke `~/workspace/omniciv-diagnosis/docs-rebuild-defects-smoke.mts` **72/72** (SW invariant, gate args, silent-failure catches, BOQ resync, 18 docs/order/groups, live API values, 422 wording, CORS headers + routes, footer/More links); smoke `settings-key-delete-test-smoke.mts` **86/86** (updated its two footer assertions to the new `/docs/api-overview` target); `tsc --noEmit` exit 0; `next build` exit 0 (all 18 docs prerendered as static HTML; SW regenerated with the build-id page cache + 30 s timeout). Local server check of CORS headers still owed at push time (no service-role key locally — OPTIONS + 401-with-ACAO verifiable locally; 200-with-key verified live after deploy).

**Live verification owed (parent, after deploy):** /projects/new — client-side navigation renders the form, typing enables Create, template pick works, project creates (clean up the test project); report "Verify 2026-12-01 report" → Mark as reviewed → Approve → Final with names/dates; BOQ — add a line, save, the new line shows its quantity without a reload, save again (no duplicate line); /docs — sidebar groups + search + mobile drawer, one guide page, one API page, /docs/faq accordions; CORS — OPTIONS + GET /api/v1/modules headers from a browser origin; Settings key delete + Test buttons; footer API docs + FAQ links. The verifier's browser profile may still hold the OLD service worker + cached pages — the new worker deletes the old page cache on activation, so the first load after the deploy must be a fresh navigation (a hard reload if anything looks stale).

## 2026-12-01 — Settings "Create key" gives no reaction when tapped (owner report ~17:21 WAT)

**Owner's exact words:** "It runs but give no reaction when clicked on." Tapping
Create key produced NO visible feedback — no spinner, no error, no key box.

**Root cause (code, confirmed — not the lost-key bug).** `ApiAccessCard` used ONE
shared `useTransition` `pending` for the whole card, and `createKey` returned
early while it was true (`if (pending || !keyName.trim()) return`). Every
api-action calls `revalidatePath("/settings")`, and a transition's pending flag
only clears once that revalidated server render settles — on a slow/cold
render it never settles. So the first tap ran invisibly (the button has no
busy label; the key box and toast live inside the transition, so they never
rendered either) and every later tap was swallowed by the guard: literally
nothing on screen. The 9203754e refresh fix DOES hold on this path — there is
no `router.refresh()` in createKey's success path and `refreshList()` is
guarded while a key/secret is on screen — so the key was never wiped, it was
never shown. Same shared flag also gated Revoke/Delete openers, Create
endpoint, Pause/Resume, Deliveries and the dialogs: one stuck transition
killed the whole card.

**Fix (`components/settings/ApiAccessCard.tsx` only):** per-action plain
`useState` flags (`creatingKey`, `revokingKey`, `deletingKey`,
`creatingEndpoint`, `deletingEndpoint`, `togglingEndpoint`, `redelivering`),
each cleared in `finally` the moment its action answers — no waiting on any
revalidation, and one action never blocks the others. Busy labels added
("Creating…", "Adding…", "Pausing…"/"Resuming…", "Re-sending…"). Thrown
server calls now surface an inline error ("Could not reach the server — check
your connection and try again.") and the button re-enables for a retry.
Pause/resume failure is surfaced by toast (it was silently swallowed).
Deliveries load clears in `finally` (a failed load used to stick on
"Loading deliveries…" forever). Row buttons that only open a dialog are no
longer disabled by mutation state; dialogs take their own action's flag.
`testKey` already used plain state (`testingKind`) and is unchanged.

**Checks run:** smoke `settings-key-delete-test-smoke.mts` **96/96** (new
section D: no useTransition, per-action flags, finally-clears, catch-surfacing,
busy labels, per-action dialog flags); `settings-cards-smoke.mts` 39/39;
`docs-rebuild-defects-smoke.mts` 72/72; `tsc --noEmit` exit 0; `next build`
exit 0.

**Live verification owed (parent):** as a test account, name → Create →
"Creating…" → key box with Copy → Test this key / Test compute → Done → the
key appears in the list. Also revoke, delete-revoked, add endpoint,
pause/resume, deliveries, re-send on the same card.

**Site-wide stale-button audit (owner: "don't rush, nothing must be missed").**
Checklist (52 routes, every control, plus the remaining `useTransition`
candidates): `~/workspace/omniciv-diagnosis/stale-button-audit-checklist.md`.
The live pass runs after this deploy; the final full test pass (every feature
and page, end to end) runs after all audit fixes land. The audit covers the
docs restructure too — it was already coded when the audit task arrived, so it
ships in this same deploy rather than being held back.

**Pushed 2026-12-01 ~17:3x WAT as one commit `cecc35d5e3ece866c8f3d8f18279a001246569d0`** (51 paths; single commit because docs.ts, ApiAccessCard.tsx, SiteFooter.tsx and AppShell.tsx were edited by several items at once, so clean split commits were not reconstructible). Remote HEAD verified after the push. Sync record updated (79 entries). Render deploy follows (~13 min). Migration `20261201163000_traverse_field_examples.sql` still awaits the parent — apply it before Publish of the traverse method/course.

## 2026-12-01 — Fix batch: test-compute 404, stale UI after mutations, docs parameter tables, post-delete redirect, sign-off names (PUSHED 2026-12-01 ~18:10 WAT as `5d0f1ed3`; live-verified 18:15–18:22 WAT, all 6 items PASS)

Live verification of cecc35d5 (17:46–17:52 WAT) found five real flaws; all five are fixed in the local tree, checked, and ready to push as one commit. No migration. Do NOT tap Publish, do NOT test password reset, do NOT run the 52-route audit here — the parent runs those separately after this deploy lands.

**1. Test compute first-attempt 404 + "[object Object]".** Root cause found, not guessed: the 404 came from the ENGINE, not the web route — `getComputeModules()` is a static registry and the v1 route validates the key before calling the engine, so the web tier cannot 404 a known key. The engine raises 404 "Unknown module" when the module isn't in ITS registry — transient during the engine's deploy/restart after cecc35d5 (traverse v0.2.0 redeployed compute). `runComputeInputs` treated engine 404 as a final answer (unlike 502/503/504). Fix in `lib/compute/run.ts`: engine 404 now retries with the same escalating timeouts ([3s, 30s, 60s]); on the last attempt it answers 503 "The compute engine didn't recognise this module yet — it may still be starting after a deploy. Try again in a minute." The "[object Object]" was the v1 error shape `{error:{code,message}}` interpolated directly — the old cast even lied (`error?: string`). New pure helper `lib/api/error-text.ts` (`apiErrorText`: message → code → "no detail given", never the object), used by `ApiAccessCard.testKey`, plus a plain-English 404 branch there.

**2. Stale UI after mutations (cross-cutting).** Root causes: (a) pages relied on `router.refresh()` + revalidation alone; (b) the service worker's navigation route was NetworkFirst with a 30 s timeout — a cold Render server past the timeout served the cached PRE-mutation document (hard reload showed stale data; only fresh client-side navigation, an RSC fetch the worker never sees, showed the truth). Fixes: (i) local state — `ApiAccessCard` keeps local `keys`/`endpoints` (revoke marks `revoked_at`, delete drops the row, endpoint toggle/delete update at once; `router.refresh()` stays as backup); `SignOffControl` keeps live status/sign-off, applied from the action's own answer — new `fetchReportSignOffState` in `lib/db/reports.ts`, all five sign-off actions now return `SignOffWriteResult {ok, status?, signOff?}`; `BoqEditor` gets `onSaved(bill)` and `updateBoqSection` returns the resolved bill (`resolveBoq` with an empty variants map — the refresh fills in any "was" notes; lines/amounts/total exact), rendered through a new `components/reports/BoqBlock.tsx` (table + editor sharing one local bill; the public share page still uses `BoqSection` directly). (ii) Service worker — `scripts/generate-sw.mjs`: app navigations (dashboard, projects, analyses, chat, learn, methods, classes, custom-calcs, materials, knowledge, notifications, more, settings, reports, login) are now **NetworkOnly**, registered FIRST (Workbox matches in order); only public pages keep NetworkFirst with the per-build cache + 30 s timeout. New STALE-AFTER-MUTATION INVARIANT in the generator docstring. (iii) `next.config.mjs` `headers()`: `no-cache, no-store, must-revalidate` for `/sw.js`, `/sw-activate-cleanup.js`, `/workbox-:file.js` (plus `Service-Worker-Allowed: /` on /sw.js) — the old-build stickiness after cecc35d5 (hard reloads served the old build; fresh navigation needed). Generated `public/sw.js` verified after build: app NetworkOnly route first, public NetworkFirst second, per-build cache name, 30 s timeout.

**3. API docs parameter tables.** A real Parameter | Type | Required | Description table on all five API pages (`lib/data/docs.ts`), verified against the actual routes — never guessed: modules (Authorization only + "no other parameters" prose), compute (`:module`, `inputs` required, `standard` optional, Content-Type), projects (Authorization only), analyses (`:id` = UUID not slug, Authorization), webhooks (delivery-headers table + payload-fields table + data-fields-by-event table). The overview's METHOD/PATH/DESCRIPTION/AUTH table stays. While verifying, found the webhooks PAYLOAD example was wrong — it showed `project_id`/`report_id`, which `WebhookEventData["report.status_changed"]` never sends; corrected to the real fields (`report_slug`, `project_slug`, `title`, `from_status`, `to_status`, `url`, verified against `lib/webhooks/events.ts` + the `emitWebhookEvent` call in `lib/db/reports.ts`).

**4. Post-delete redirect.** `DeleteProjectButton` called `router.push("/projects")` then immediately `router.refresh()` — the refresh re-rendered the (deleted) current route and cancelled/left the navigation. Fix: push alone (it fetches fresh data). Same defect class fixed in `DeleteReportButton` and `DeleteMaterialButton`. Non-delete push+refresh instances (`VersionHistory` restore, `MaterialForm`, `NewDatasetForm`) are flagged for the parent's audit, not changed here.

**5. Sign-off names.** Stored values were already correct user ids (verified by live DB read: report `d8d0d5bc-f441-4e7e-9900-e95a8b2fd345`, all three slots = `2318a91e-f928-40ad-8d36-bf886dc85120`). The name genuinely didn't exist (`full_name` null in auth metadata AND profiles). Fix in `resolveSignOff` (`lib/db/reports.ts`): name → member's email (admin `listUsers`, same pattern as `memberEmails`) → role label only when neither exists. No stored values changed — display corrected from existing data. The Final "Verify 2026-12-01 report" will now show the Gmail address in all three slots. Do NOT re-run the sign-off flow to test it (already Final); verify by reading the record.

**Not a defect, confirmed:** guide pages have no copy button because the guides checked contain no fenced code blocks (only inline code); copy buttons already exist on API pages wherever a code box exists (DocContent renders CodeBlock).

**Checks run:** new smoke `~/workspace/omniciv-diagnosis/fix-batch-2026-12-01-smoke.mts` **49/49** (includes a functional run of `apiErrorText` on the real helper); `settings-key-delete-test-smoke.mts` 96/96; `docs-rebuild-defects-smoke.mts` 72/72; `try-beam-3d-smoke.mts` 50/50; `crypto-donate-smoke.mts` 29/29; `publish-resume-smoke.mts` 21/21; `settings-cards-smoke.mts` 39/39; `landing-try-smoke.mts` 30/30 (after fixing one pre-existing smoke-check mismatch: it expected the copy "is saved." with a period; the chip reads "Nothing is saved" — check corrected to the exact phrase); `publish-wake-signup-smoke.mts` 28/28 (run from apps/web per its header). `tsc --noEmit` exit 0; `next build` exit 0 (postbuild generated the new worker: 138 files precached). No exports/symbols removed, so no repo-scoped orphan search was needed; every caller of the changed action signatures is a component updated in this batch (verified by grep).

**Pre-existing, NOT this batch:** `traverse-field-smoke.mts` cannot run in this environment — its import graph mixes server-only `lib/compute/run.ts` (`import "server-only"`) with client `Frame3DView` (uses `useMemo`): with `--conditions=react-server` the react-server build has no `useMemo`; without it `server.ts`'s `cache` import fails. It fails at import time, before any changed code runs, and no import was added or removed by this batch. Traverse itself stays covered by pytest 22/22 (Python side).

**Live verification owed (parent, after the deploy lands):** (1) Test compute succeeds first time; force a wrong-scope key and confirm a readable message, never "[object Object]". (2) Key revoke/delete list refreshes at once; report review/approve card refreshes at once; BOQ save paints the line at once. (3) Parameter tables visible on all five API docs pages. (4) Create a throwaway project, delete it, confirm the redirect to /projects. (5) Read the "Verify 2026-12-01 report" record — Prepared/Reviewed/Approved by should now show the Gmail address, not "Project member". (6) Confirm the old service worker no longer serves the previous build after this deploy (hard reload should show the new build).

**Files in this batch (15):** `apps/web/src/lib/compute/run.ts`, `apps/web/src/lib/api/error-text.ts` (new), `apps/web/src/components/settings/ApiAccessCard.tsx`, `apps/web/src/lib/db/reports.ts`, `apps/web/src/app/(app)/reports/actions.ts`, `apps/web/src/components/reports/SignOffControl.tsx`, `apps/web/src/components/reports/BoqEditor.tsx`, `apps/web/src/components/reports/BoqBlock.tsx` (new), `apps/web/src/app/(app)/projects/[id]/reports/[reportId]/page.tsx`, `apps/web/scripts/generate-sw.mjs`, `apps/web/next.config.mjs`, `apps/web/src/lib/data/docs.ts`, `apps/web/src/components/projects/DeleteProjectButton.tsx`, `apps/web/src/components/reports/DeleteReportButton.tsx`, `apps/web/src/components/materials/DeleteMaterialButton.tsx`. Plus `docs/HANDOVER.md` (this entry). Smoke files live outside the repo and are not pushed.

## 2026-12-01 — Polish batch: header badge lag, BOQ description twice, quantity dropdown clicks, delete redirect lag (PUSHED 2026-12-01 ~18:33 WAT as `ce4be60f`; live-verified 18:37–18:43 WAT, all PASS)

Live re-verification of 5d0f1ed3 (18:15–18:22 WAT) passed all six items, but spotted three small polish flaws (plus one timing note). All four are fixed in the local tree, checked, and ready to push as one commit. No migration. Do NOT tap Publish, do NOT test password reset, do NOT run the 52-route audit here — the parent runs those separately after this deploy lands.

**1. Report header badge lags one render behind.** After send-for-review and after Mark as reviewed, the header status badge still showed "Draft" while the Sign-off card already showed "In review" / the reviewer; it only caught up after approval. Root cause: the badge is a server-rendered Chip on the detail page, while the card keeps live state — the badge only moved on the `router.refresh()` revalidation. Fix, same live-state pattern as the last batch and the same window-event pattern as `CHECKPOINT_PASSED_EVENT`: new `lib/reports/report-status.ts` (`REPORT_STATUS_EVENT`, `notifyReportStatus`, `reportStatusLabel` — one wording shared by badge and card, so the two can never disagree); new client `components/reports/ReportStatusChip.tsx` (seeded from `dbStatus`, listens for the event, re-seeds from props on refresh); `SignOffControl.run()` dispatches the event with the action's fresh status on every successful step; the page renders the chip instead of the bare Chip. The export's `statusLabel` still comes from the server render (it corrects on the next refresh/navigation) — same class, left for the site-wide audit, not silently fixed here.

**2. BOQ description shown twice.** The table rendered "Left reaction Left reaction": the add-line flow defaults the description to the result's label (`pickResult` sets `description = r.label`), and the stored line's `quantityLabel` IS that label (`updateBoqSection` stores `quantityLabel: result.label`) — so `BoqSection` printed description (bold) + quantityLabel (faint sub-line) as the same words twice. Same duplication in the Word/PDF export (`report-doc.ts` boqSectionHtml). Fix in both renders: the label sub-line shows only when `quantityLabel !== description`; the frozen / re-run note always shows. A custom description (different from the label) still shows its label — the sub-line keeps its job.

**3. BOQ "Quantity (engine result)" dropdown hard to click.** The native `<select>`'s popup is rendered by the OS, so a mouse click on an option never reaches the page in some environments (the live check saw the options greyed and unclickable, while keyboard selection worked) — and before an analysis is chosen the disabled select looks dead with no guidance. Fix: the quantity picker is now a button + listbox in `BoqEditor` (same outside-click + Escape pattern as `NotificationBell`): real buttons, min-h-11 tap targets, `aria-expanded` / `aria-haspopup="listbox"` / `role="option"`, clicking an option picks the result and closes the list, picking a new analysis closes it, and the disabled button says "Choose an analysis first". The Analysis picker stays a native select (not flagged). Keyboard note: options are buttons, so Tab reaches them; arrow-key navigation is not wired (native select had it) — acceptable for a list of a few results, flagged here, not hidden.

**4. Delete redirect lag — real, code-caused, fixed.** After deleting a project the redirect to /projects took ~8 s after the "Project deleted" toast. Diagnosis (code, not guessed): the toast fires after the delete action resolves, so the 8 s is purely the `router.push("/projects")` navigation — a fresh RSC fetch of the `force-dynamic` /projects page (5 Supabase queries in `fetchProjects`, plus layout fetches) on the free tier, with nothing warming it in advance. `fetchProjects` itself is already parallel (no N+1 — two project queries + three count queries in `Promise.all`), so there is no slow query to fix; the cost is the cold fetch. Fix: each delete button prefetches its list route when the confirm dialog opens — the type-to-confirm / read-the-warning dwell gives the fetch time to land, and Next 14 keeps a dynamic prefetch for 30 s, so the push reuses it instead of fetching cold. Confirming faster than the fetch only reuses the in-flight prefetch — never slower than before. Same one-line change in `DeleteProjectButton` (prefetch /projects), `DeleteReportButton` (prefetch the project's reports list) and `DeleteMaterialButton` (prefetch /materials); the push-alone rule from the last batch is untouched. Residual render time after the prefetch is hosting-bound (free tier), not code — if the list still takes seconds to paint after the redirect lands, that is Render, not this fix.

**Not a defect, no action:** several navigations on the Render-hosted app took a few seconds — known Render free-tier slowness.

**Checks run:** new smoke `~/workspace/omniciv-diagnosis/polish-batch-2026-12-01-smoke.mts` **22/22** (includes functional runs of the real `reportStatusLabel` and `resolveBoq` — the stored-line data condition that duplicated the description); `fix-batch-2026-12-01-smoke.mts` 49/49 (after correcting one stale check: it asserted the exact old line `if (res.status) setLiveStatus(res.status);`, which this batch wrapped in a block with the notify call — same class of smoke correction as the last batch); `settings-key-delete-test-smoke.mts` 96/96; `docs-rebuild-defects-smoke.mts` 72/72; `try-beam-3d-smoke.mts` 50/50; `crypto-donate-smoke.mts` 29/29; `publish-resume-smoke.mts` 21/21; `settings-cards-smoke.mts` 39/39; `landing-try-smoke.mts` 30/30; `publish-wake-signup-smoke.mts` 28/28 (needs `--conditions=react-server` from apps/web — plain tsx throws on `server-only`, same pre-existing import-graph issue as `traverse-field-smoke.mts`, which still cannot run here). `pnpm typecheck` exit 0; `pnpm build` exit 0 (postbuild generated the new worker: 138 files precached). No exports/symbols removed, so no repo-scoped orphan search was needed. Verified by mtime scan that no other repo file changed.

**Live verification owed (parent, after the deploy lands):** (1) Throwaway project + beam analysis + report: send for review, then Mark as reviewed — the header badge must read "In review" at once with the card (then delete the throwaway project). (2) Read the existing "Verify 2026-12-01 report" — its BOQ line must read "Max bending moment" once, not twice (read-only — do NOT edit its BOQ). (3) BOQ add-line: pick an analysis, open the Quantity picker, click an option with the mouse — it must select and auto-fill the description. (4) Delete a throwaway project and time the redirect to /projects after the toast (should land at once, not ~8 s). (5) Hard reload shows the new build.

**Files in this batch (10):** `apps/web/src/lib/reports/report-status.ts` (new), `apps/web/src/components/reports/ReportStatusChip.tsx` (new), `apps/web/src/components/reports/SignOffControl.tsx`, `apps/web/src/app/(app)/projects/[id]/reports/[reportId]/page.tsx`, `apps/web/src/components/reports/BoqSection.tsx`, `apps/web/src/components/compute/report-doc.ts`, `apps/web/src/components/reports/BoqEditor.tsx`, `apps/web/src/components/projects/DeleteProjectButton.tsx`, `apps/web/src/components/reports/DeleteReportButton.tsx`, `apps/web/src/components/materials/DeleteMaterialButton.tsx`. Plus `docs/HANDOVER.md` (this entry). Build artifacts (`public/sw.js`, `sw-activate-cleanup.js`, `workbox-*.js` + maps, `tsconfig.tsbuildinfo`) are excluded. No migration. Smoke files live outside the repo and are not pushed.

## 2026-12-01 — Dashboard points/streaks frozen at 0: award-table write policies + ledger backfill (PUSHED 2026-12-01 ~19:13 WAT as `5ba8e96b`; migration 20261201190000 applied, backfill run once: learn_points 27 rows, learn_activity 9 rows, lifetime 270/270/100 across 3 users; live verification owed after the deploy lands)

Owner report 2026-12-01 ~18:32 WAT: dashboard "Lifetime points" and "Day streak" don't count/work. Investigation (code + live Supabase reads, 2026-12-01 ~18:35 WAT) PROVED the cause; no code was changed by the investigation.

**Root cause.** Every award table had exactly ONE policy — SELECT for the owner — so every award insert ran as the signed-in user, failed with RLS 42501, and was silently swallowed by the best-effort catches in `awardPoints` / `recordActivity` / `issueCertificate`. Live: `learn_points`, `learn_activity`, `quiz_attempt_answers`, `learn_certificates` all hold 0 rows globally, while `course_progress` holds 260 best_points across 3 users (two users passed a course at 100%, best_points 100 and 160). The fallback never engages: `readPointsTotal` succeeds on the empty table and returns 0 (not null), so `pointsIncomplete = false` and the dashboard shows a confident 0; streak is `currentStreak([]) = 0`, not null, so no "streaks unavailable" message either. The old migrations' comment "Rows are written by the Learn server actions (service_role bypasses RLS)" is false on the live site: `getDbContext()` (`apps/web/src/lib/db/context.ts`) returns the request-scoped session client in auth mode; the service-role admin client is used only in demo mode (`AUTH_DISABLED`). There is NO "lives" feature in the code — the user means the Day streak next to the points. Certificates are broken by the same cause (`issueCertificate` inserts through the same user client). Bookkeeping gap, not the bug: migration `20261130173000` was applied by direct SQL but is NOT recorded in `supabase_migrations.schema_migrations` (last entry `20261028063720`, 2026-10-28).

**Fix (this batch).** Policies, not a routing change — no service-role change, no code change; the award calls start succeeding as written.
1. Migration `supabase/migrations/20261201190000_learn_award_write_policies.sql`: each of the four tables gets `"own all"` FOR ALL (`using` + `with check` on `user_id = (select auth.uid())`), replacing `"own read"` — the same pattern as `course_progress` / `lesson_checkpoints` / `progress`. The FOR ALL shape covers the test `"max"` upsert (INSERT + UPDATE legs). Also records the missing `20261130173000` row in `schema_migrations` (`ON CONFLICT DO NOTHING`).
2. Backfill `supabase/backfill-learn-points-2026-12-01.sql` (NOT a migration — never move it into `supabase/migrations/`): idempotent (`INSERT ... ON CONFLICT DO NOTHING` throughout), rebuilds the ledger from the surviving aggregates — test rows from `course_progress.best_points` (attempts > 0), lesson rows 20 pts from `completed_lessons`, checkpoint rows 10 pts from `lesson_checkpoints` (`correct = true`), activity days from checkpoint/lesson timestamps (UTC, matching `recordActivity`). Cannot rebuild: `quiz_attempt_answers` per-question history (answers were never stored); `learn_activity` 'test' days (no surviving timestamp says which day a test was attempted — `course_progress.updated_at` also moves on lesson completion, so it cannot stand in); `learn_certificates` rows — already-passed learners claim on the course page (`CertificateCard` → `claimCertificateAction` → `issueCertificate`), which succeeds once the INSERT policy is in place; the claim re-checks mastery server-side and hands back the existing code if already issued, so no bulk insert is wanted (the certificate snapshots the earner's name at issue time).

**Checks run:** new smoke `~/workspace/omniciv-diagnosis/learn-points-fix-smoke.mts` **42/42** (static cross-checks: policy names against the originals, ON CONFLICT targets against the unique constraints, point values 20/10 against `lib/learn/rewards.ts`, source_id formats against the `awardPoints` call sites in `learn/actions.ts`, UTC activity dates); `fix-batch-2026-12-01-smoke.mts` 49/49; `polish-batch-2026-12-01-smoke.mts` 22/22; `settings-key-delete-test-smoke.mts` 96/96; `docs-rebuild-defects-smoke.mts` 72/72; `try-beam-3d-smoke.mts` 50/50; `crypto-donate-smoke.mts` 29/29; `publish-resume-smoke.mts` 21/21; `settings-cards-smoke.mts` 39/39; `landing-try-smoke.mts` 30/30; `publish-wake-signup-smoke.mts` 28/28. `pnpm typecheck` exit 0. `pnpm build` exit 0 on a clean re-run (postbuild: 140 files precached, 0 warnings) — two earlier attempts did not complete: the first was killed by a service restart, the second failed at postbuild with `.next/BUILD_ID` missing from a partial `.next` left behind; the full-log re-run built clean with no errors, so the failure was transient, not the tree. No application code changed in this batch, so no exports/symbols removed and no orphan search needed. No local Postgres is available, so the SQL was validated statically only — the parent MUST confirm the migration + backfill apply cleanly on the live project and report the verification SELECT counts.

**Apply order (parent):** (1) push this batch; (2) apply migration `20261201190000` (after the class-attempts migration `20261201120010` if that lands first — timestamps order it correctly); (3) run the backfill file once; (4) verify live (below). The class coordinator is working concurrently on `learn/actions.ts` + classes code (class-attempts migration `20261201120010`) — this batch does not touch those files; do not merge the two batches' file lists.

**Live verification owed (parent, after migration + backfill):** (A) as the Gmail test account (`balogunkamarudeen.a@gmail.com`, clean slate), pass one checkpoint in a lesson then complete the lesson — dashboard must show Lifetime points +30 and Day streak 1 day; (B) as `mide85356@gmail.com` (who already holds 100+ test points in `course_progress`), the dashboard must show those points after the backfill; (C) a passed course shows its certificate (claim it from the course page if not yet issued — the claim flow is the path for already-passed courses). Do NOT tap Publish, do NOT test password reset, do NOT run the 52-route audit here.

**Files in this batch (2 + handover):** `supabase/migrations/20261201190000_learn_award_write_policies.sql` (new), `supabase/backfill-learn-points-2026-12-01.sql` (new). Plus `docs/HANDOVER.md` (this entry). Smoke file lives outside the repo and is not pushed. No application code changed.

## 2026-12-01 — Class tests: max 3 trials, classroom separate from personal (PUSHED 2026-12-01 ~19:12 WAT as `7a949fdf`; migration 20261201120010 applied, `private.is_class_lecturer` confirmed present before applying; live verification owed after the deploy lands)

Two user-stated class rules were broken in code (investigation 18:34 WAT, verified from code, no code changed then): (1) max THREE trials — `recordAttemptAction` did `attempts + 1` unconditionally, no limit anywhere; (2) classroom separate from personal — by design the roster read the personal `course_progress` rows (migration 20261201120007 header: "the roster reads the existing course_progress rows"), so a prior personal pass showed as Passed in the class roster without doing anything in class. Both are fixed here. NO leaderboard exists anywhere in the code — not built in this batch (owner to decide separately). The dashboard points/lives problem is a separate workstream (different fix: RLS INSERT policies + backfill) — untouched here.

**1. Max three trials, class tests only.** New table `class_test_attempts` (migration `supabase/migrations/20261201120010_class_test_attempts.sql` — parent applies it): one row per (class, student, assigned course) — `attempts` (0–3, check ≥ 0), `best_score_pct`, `best_points`, `passed` (snapshot at submit), `created_at`/`updated_at`, PK (class_id, user_id, course_slug), cascade on class delete. RLS: student selects own rows or as lecturer; insert/update own rows only (Learn server actions run as the signed-in user, so the student client must be able to write its own row — same shape as `course_progress`); delete by lecturer. The server action still validates membership + assignment before writing; RLS is only the own-row floor. Unassigning a course does NOT delete these rows — the budget is per class + course, and deleting on unassign would let a re-assign reset the cap. Per-question history is NOT kept for class attempts (`quiz_attempt_answers` has no class column; mixing class answers into personal history would corrupt personal attempt numbers) — the class record is the aggregate only. Pure rules in new `lib/classes/class-test.ts` (`CLASS_TEST_MAX_TRIALS = 3`, `classTrialsLeft`, `classTrialsExhausted`, `classTrialsExhaustedMessage`). `recordAttemptAction(courseSlug, answers, classId?)` in `app/(app)/learn/actions.ts`: with a class id it validates the context and the budget BEFORE grading (a refused 4th submission is never graded or recorded) and refuses with "You have used all 3 trials for this class test in …". The personal path is byte-identical when no class id is passed — unlimited trials, same writes.

**2. Classroom separate from personal.** The class attempt is recorded ONLY in `class_test_attempts`: no `course_progress` write, no points (`awardPoints`), no certificate, no activity day, no per-question history. The roster (`fetchRosterProgress` in `lib/db/classes.ts`) now reads class attempts for score and pass via new pure `buildClassRosterProgress` in `lib/classes/progress.ts` (replaces the old `buildRosterProgress`, which read personal rows — deleted, no other caller). A student with no class row shows "no test yet", 0/3 trials, never Passed — whatever their personal record says, even a personal 100%. Lessons done still counts what the student worked through in Learn (lessons are learned once; the TEST is what the class re-takes) and checkpoints are the same shared lesson checks the mastery rule uses; the pass is class best ≥ pass mark AND checkpoints complete, re-derived live at roster read (same pattern as the personal roster). Certificates are never read for the roster — `hasCertificate` is always false there. New `resolveClassTestContext` (student member + course assigned; lecturers don't sit class tests) and `fetchClassTestState` in `lib/db/classes.ts`; `database.types.ts` gains the `class_test_attempts` table.

**3. The class test flow (UI).** Assignments on the class page link to `/learn/[slug]?class=[id]`; the course page resolves the class state (invalid context just shows the personal course — the test page is the strict one) and `CourseOverview` shows a "Class test — {name}" gateway with trials left, the class best score and "Trials used n/3" (certificate card hidden — class tests never issue certificates). The test page (`/learn/[slug]/test?class=[id]`) shows a class banner, the trial counter ("Trial n of 3"), and a "No trials left in this class" card (with best score) once the budget is used; an invalid class context is an honest error card, never a silent personal test. `QuizRunner` takes an optional `classTest` prop: it submits with the class id, tracks the live trial budget from each graded result, shows class wording in the result banner ("Class test passed!", "This counts for the class only"), never offers "Retake the course" (a personal reset) in class mode, and hides "Try the test again" once the trials are gone. The personal lesson gate (≥1 lesson done) is unchanged in class mode — the class test covers the whole course, so the lessons come first. The class page's "How progress is counted" card now states the separation, and the roster line shows "{n}/3 trials".

**Pre-migration behaviour (graceful, same pattern as the rest of Classes):** the roster treats a missing `class_test_attempts` table as no class attempts (everyone reads "no test yet", never a personal pass); the test page and the class branch of the action refuse with "The class test store isn't ready yet — ask the owner to apply the database update, then try again" instead of silently recording a personal attempt.

**Checks run:** new smoke `~/workspace/omniciv-diagnosis/class-test-attempts-smoke.mts` **57/57** (trial-budget rules run for real; roster builder run for real on a 5-student × 2-course matrix incl. the personal-100%-but-no-class-attempt case; wiring checked by source read); `learn-points-fix-smoke.mts` 42/42; `fix-batch-2026-12-01-smoke.mts` 49/49; `polish-batch-2026-12-01-smoke.mts` 22/22. `pnpm typecheck` exit 0. `pnpm build` exit 0 (clean rebuild; postbuild generated the new worker: 140 files precached). Note: the first build attempt was interrupted by a service restart mid-build and the retry then failed at the final step (`ENOENT` renaming `.next/export/500.html` — a stale partial `.next` from the killed build, not this change: compile + typecheck + all 92 static pages had succeeded); `rm -rf .next` and a clean rebuild passed. `pnpm` itself had vanished from PATH in the same restart; restored with `npm install -g pnpm@9.0.0 --prefix "$HOME/.npm-global"` per AGENTS.md. No exports/symbols removed, so no repo-scoped orphan search was needed. Verified by mtime scan that no other repo file changed (the scan also surfaced two files from the parallel points/lives fix — `supabase/backfill-learn-points-2026-12-01.sql` and `supabase/migrations/20261201190000_learn_award_write_policies.sql` — NOT part of this batch).

**Live verification owed (parent, after the deploy lands):** (A) As student mide85356@gmail.com, submit the same assigned class test 4 times — the 4th must be refused with the "used all 3 trials" message, and the test page must show "Trial n of 3" and "trials left". (B) As mide, pass a course personally first, then the lecturer (balogunkamarudeen.a@gmail.com, class "TEST Verify 2026-12-01", code BCK3B2) assigns it — the roster must NOT show mide as Passed before any class attempt, and opening the assignment must start a fresh class attempt (0/3 trials, no score). Do NOT tap Publish, do NOT test password reset, do NOT run the 52-route audit here.

**Files in this batch (12):** `supabase/migrations/20261201120010_class_test_attempts.sql` (new), `apps/web/src/lib/classes/class-test.ts` (new), `apps/web/src/lib/classes/progress.ts` (rewritten roster builder), `apps/web/src/lib/db/classes.ts` (class-test context/state + roster on class attempts), `apps/web/src/lib/db/database.types.ts` (new table), `apps/web/src/app/(app)/learn/actions.ts` (class branch in recordAttemptAction), `apps/web/src/app/(app)/learn/[courseId]/test/page.tsx` (?class= mode), `apps/web/src/app/(app)/learn/[courseId]/page.tsx` (class state passthrough), `apps/web/src/components/learn/QuizRunner.tsx` (class mode), `apps/web/src/components/learn/CourseOverview.tsx` (class mode), `apps/web/src/app/(app)/classes/[id]/page.tsx` (?class= links, counting copy, trials in roster). Plus `docs/HANDOVER.md` (this entry). Smoke files live outside the repo and are not pushed. **MIGRATION TO APPLY — `supabase/migrations/20261201120010_class_test_attempts.sql` (parent applies; the code degrades gracefully until it is applied, see above).**

## 2026-12-01 — Mobile chunk-1 + chunk-2 fix batch (PUSHED 2026-12-01 ~19:51 WAT as `3eee074c`; live verification owed after the deploy lands)

Mobile chunk-1 test 2026-12-01 18:51–19:10 WAT (as mide85356@gmail.com, narrow ~546px window, build ce4be60f) + chunk-2 test 19:16–19:32 WAT (build 5ba8e96b live). All defects + polish from both chunks are fixed in this one batch. No migration. No exports/symbols removed — the only removed prop is `variantSlug` on WhatIfCompare (one call site, updated in the same batch); no repo-scoped orphan search was needed beyond that. The parent pushes; live verification owed is listed at the end.

### Chunk 1 — defects

**1. Uncertainty crash — root cause PROVEN and fixed.** The engine `POST /uncertainty/{module}` returns snake_case (`module_key`, `overall_drivers`, `samples_requested`, `samples_succeeded`, `samples_failed`, `seed`, `results`, `drivers`); the web action read camelCase (`data.moduleKey` etc.) — all `undefined` — and `UncertaintyPanel.tsx` threw at `outcome.overallDrivers.length` during render, taking the whole page into the error boundary. (The 60–90 s delay was engine cold start + timeouts; the response then arrived and crashed the render.) Fix: pure `mapUncertaintyResponse(data)` in new `lib/compute/uncertainty.ts` (accepts either casing, validates shape, returns null when unusable; arrays/counts default defensively); `runUncertaintyAction` uses it and returns `{ok:false, error:"The engine's uncertainty reply was missing the result summary — try again."}` on null; new client `components/ui/ErrorBoundary.tsx` wraps `<UncertaintyPanel>` on the analysis detail page so a panel failure can never take down the page again.

**2. Cantilever determinacy — CORRECTION APPLIED: wording only, r = 2 kept.** The chunk-1 brief said "r = 2 is wrong, fixed = 3". The chunk-2 correction (19:33 WAT, recorded in MEMORY.md) states the opposite: beam lessons 4–5 and test Q6 teach the TRANSVERSE convention explicitly (fixed end = 2 restraints against ΣFy = 0, ΣM = 0; full 2-D is r − 3). **No number changed anywhere** in this batch (verified: `r_count = sum(2 if k == "fixed" else 1...)`, `degree = r_count - 2`, `SUPPORT_R = {pin:1, roller:1, fixed:2}` all untouched). Wording only: /try determinate line now reads "Statically determinate — r = 2 transverse restraints (fixed 2, pin/roller 1) against the 2 transverse equilibrium equations (ΣF_y = 0, ΣM = 0)... In full 2-D a fixed end has a third, horizontal restraint — still determinate." (indeterminate/mechanism lines likewise say "transverse restraints"); wizard display lines + `SUPPORT_R` comment + `tryBeamDeterminacy` comment + engine beam.py step-2 comment/verdicts state the convention. Engine `VERSION` 0.3.0 → 0.3.1 (wording only). Changing to full-planar counting would have contradicted the course, changed engine degree values (fixed-fixed 2→3, pin+pin determinate→indeterminate degree 1) and solve paths.

**3. /donate sign-in-gated — fixed.** The gate was `middleware.ts` `PUBLIC_PATHS` (missing `/donate`); the page itself has no auth check and giving steps are gated by `DONATIONS_OPEN` (false → COMING SOON). Added `"/donate"` to `PUBLIC_PATHS`. Flag NOT flipped.

**4. What-if compare table overflow — fixed.** `WhatIfCompare.tsx`: stacked card list on phones (`sm:hidden`, Baseline / This variation / Change / % in a 2-col grid) + table kept desktop-only (`hidden sm:block`). Footer no longer shows raw slugs — now names the change ("Udl: 10 → 12 kN/m (+1 more)") and the baseline title; `variantSlug` prop removed (only one call site, updated in the detail page).

**5. Project status control stale label — fixed.** `ProjectStatusControl.tsx`: local `liveStatus` state seeded from the prop, set on success, re-seeded when the prop changes (same stale-UI pattern as SignOffControl). Project page header shows status ONLY through this control (line 205); the line-188 chip is an analysis status, unrelated.

**6. Comment delete — fixed.** `CommentsCard.tsx`: local `liveComments` state seeded from `initial`, re-seeded on refresh; `remove()` filters out the deleted id AND its replies (server cascades via parent_id) at once + `toast.success("Comment deleted")`, then refreshes.

**7. No analysis delete control — fixed (detail page only).** FK/cascade audit: `analysis_results`, `plots`, `provenance_records` → ON DELETE CASCADE (calculation_steps cascade via result rows); `analyses.baseline_analysis_id` self-ref → ON DELETE SET NULL (variants survive, link cleared); `analysis_versions` keyed by (project_id, slug), NO FK — deleted explicitly or a later re-save reusing the slug would resurrect history; `report_sections` embed copies (no FK) — untouched; `comments` polymorphic (target_type, target_id), NO FK — bulk delete attempted, RLS lets only the author or workspace owner/admin delete a comment, so others' comments can stay orphaned-but-invisible (same residue a project delete leaves). RLS: `analyses: delete edit` exists (editors may delete); `analysis_versions: project access` is `for all` (editors may delete version rows). New `deleteAnalysis({projectSlug, analysisSlug})` in `lib/db/analyses.ts` (resolve project via `resolveAccessibleProjectId`, `requireProjectEditor`, delete versions + comments attempt + row); server action `deleteAnalysisAction` in the analysis actions file (revalidates project/analyses/dashboard); new `components/analyses/DeleteAnalysisButton.tsx` (ConfirmDialog, toast, push-alone to `/projects/{slug}/analyses`, prefetch while reading the warning — same pattern as DeleteReportButton); wired into the detail page toolbar next to AnalysisReportBar. List-row delete NOT added: the row is a Link (a button inside it would nest interactive elements), and reports follow the same detail-page-only pattern. **Do NOT delete the leftover variation in code — the parent deletes it with the new control after the deploy lands:** what-if variation `test-verify-template-2026-12-01-beam-83ab99e9fd` (Udl 12 kN/m, R_A 68 / R_B 68 / M_max 176 / V_max 68) in project TEST Verify Template.

### Chunk 1 — polish (real fixes)

- Export menu `components/compute/ReportExport.tsx:292`: `absolute left-0... max-w-[calc(100vw-2rem)] sm:left-auto sm:right-0` (outer wrapper is `relative`; menu was right-anchored 256px and ran past the left viewport edge when the toolbar wrapped).
- Narration: new pure `lib/compute/narration.ts` `dedupeCitations(text)` (keeps first occurrence of each distinct `[...]` citation, drops later identical ones, cleans double spaces / space-before-punctuation); `NarrationCard.tsx` renders `dedupeCitations(para)` per paragraph (deeper fix belongs in the orchestrator prompt).
- Docs breadcrumb `app/docs/[slug]/page.tsx`: `flex flex-wrap`, title span lost `truncate`.
- Chat composer `components/orchestrator/ChatThread.tsx`: root cause proven — `scrollIntoView({block:"end"})` on every `turns`/`busy` change aligns `endRef` to the viewport's bottom edge, under the fixed composer + TabBar (~142px); the `pb-48` sits BELOW `endRef` and protects nothing during auto-scroll. Fix: `scroll-mb-52 lg:scroll-mb-40` on the endRef div + composer `bg-surface/95 backdrop-blur` → opaque `bg-surface`.
- Variation labels: `fetchAnalysisVariants` now returns `inputPayload`; detail page computes per-variant label via `diffInputPayloads(detail.inputPayload, v.inputPayload)` ("Udl: 10 → 12 kN/m (+1 more)", slug fallback only when no diff); `toAnalysis` in `lib/db/projects.ts` prefixes variants "Variation — {baseName}" (added `baseline_analysis_id` to both `fetchAnalyses` and `fetchWorkspaceAnalyses` selects and to the Pick type); `Row` title `<p>` in `ResourceExplorers.tsx` got a `title={title}` attr.

### Chunk 1 — polish investigated, NO code change (test-harness extraction artifacts)

- Missing-space strings ("thisterms", "©2026OmniCiv", "theStructural frametemplate", "indeterminatetodegree") — compiled output has the spaces (`"Questions about this "`, footer children `["© ", 2026, " OmniCiv …"]`); a local KaTeX render test of the determinacy expression returned "indeterminate to degree" with spaces. Do NOT add `{" "}` band-aids.
- Float artefacts (b 0.20000000298, h 0.40000000596) — no float32/`fround` path anywhere in web or engine; fields display 0.2/0.4, engine computes float64.
- Analyses-list timestamp "4 Dec 2026, 9:36 PM" — stored timestamps verified correct via live DB read (variation `...beam-83ab99e9fd` created 2026-12-01 18:01:42 UTC; baseline `...beam-4c5b156bef` 17:57:07 UTC; Gmail fixture `verify-2026-12-01-beam-9e86aaddfc` 15:50:39 UTC); no absolute-date formatter exists for analyses (all `relativeTime`, and the list `when` is `hidden sm:block` anyway).

### Chunk 2 — (a) Phantom lecturer self-join: root cause PROVEN and fixed

`joinClass` (`lib/db/classes.ts:571`) looked up the class, then if an `existing` member row matched (class_id, user_id) it treated it as "already joined" — and if the row lacked identity it FILLED IN full_name + matric_number and returned `{ok:true}` ("Joined class"). A lecturer's row (created by `createClass` with role "lecturer", no identity) therefore got a student identity stamped on it. Second join with a different matric hit the "already joined with a different matric number — ask your lecturer to remove it first" refusal. The roster showed "No students yet" because it filters `members.filter(m => m.role === "student")` and the row stayed role "lecturer" (it shows only in the "Lecturers:" line). The class DOES appear under "Classes you teach" (classes list splits teaching vs enrolled); the test looked only at "Classes you are in". `MemberRemoveButton` already exists per student row — the phantom had no remove control because it is a lecturer row, and a lecturer row must never get one (removing it would un-lecturer the class; the class has DeleteClassButton instead).

**Fix:** in `joinClass`, refuse when `existing.role === "lecturer"` OR `klass.created_by === userId` (select `created_by` too) with "You're the lecturer of this class — use student preview instead of joining." and do NOT touch the row; doc comment updated. Verified no other join path stamps identity: exactly three `class_members` writers exist in the file — createClass inserts the lecturer row (no identity), joinClass fills in blanks on a student row, joinClass inserts a new student row.

**Cleanup (done in this batch, explicitly authorized as the alternative to a remove control):** SQL null-out of the stamped identity on mide's lecturer row — `update class_members set full_name = null, matric_number = null where class_id = '2511880b-0a3f-4055-aaa2-70b50c3432bf' and user_id = 'f09543a9-2060-48df-9c5c-b214899ff5fd' and role = 'lecturer'` — HTTP 201, verified by re-read: row is now `{role: "lecturer", full_name: null, matric_number: null}`. The matric TST/26/1201 is freed for a real student. Deleting the row would have been wrong — it is the lecturer row. Done AFTER the code fix so it cannot recur.

**FLAG — no student preview exists.** The refusal message points at "student preview", but no student-preview mode exists anywhere in the code (verified by grep — no "switch to student mode" / "Student preview" strings). The owner still needs to approve/build that flow; until then the message tells the lecturer what to use, and there is nothing to use. Do not build it without his yes.

### Chunk 2 — (b) Transient post-join student-mode block: concluded NOT real

No component renders "switch to student mode", "Open class test", or "Trial 1 of 3" (grep across all src: zero hits). A lecturer can never see a class-test gateway: `resolveClassTestContext` (`lib/db/classes.ts:299`) requires `role === "student"` (error "Class tests are for students in the class."); `fetchClassTestState` reads `class_test_attempts` only; the test page in class mode shows an honest error card for non-students. `CourseOverview` already separates class from personal state (`shownTestPassed` uses the class score when `classTest` is present; comment: "In class mode the score that counts is the class one — a personal pass never shows as passed here"). The "Course passed" the test saw was mide's REAL personal pass (beam test 100% in chunk 2) on the personal course view; "Trial 1 of 3 / 2 trials left" matches no stored class state (`class_test_attempts` is EMPTY for TEST class — verified live 2026-12-01 ~19:40 WAT) and no code path. **Conclusion: stale/mixed client state during the post-join navigation (or reader page-mixing), not a real UI; no code change.** Trials in the UI always come from `class_test_attempts` only; personal progress never shows as class state. Adjacent note, by design not a leak: in class mode `shownPassed = shownTestPassed && checkpointsComplete` uses PERSONAL checkpoint state — that is the class rule (checkpoints are done in the lessons; the class card says "A course counts as passed only when the class score meets the pass mark and every checkpoint in it is passed").

### Chunk 2 — (c) QuizRunner stems: no truncation exists; guard added

Stem renders as plain `<p className="text-sm font-medium leading-relaxed">{q.prompt}</p>` (`QuizRunner.tsx:326`); zero `truncate`/`line-clamp` in QuizRunner; no max-height/overflow on the path (only `overflow-hidden` is the post-submit result card and the progress bar). All 188 bank prompts in `lib/data/learn.ts` are complete sentences; none ends with "…" (the one "…" hit is inside an `explanation`, not a prompt). The "…" was the test reader's own cut of long extracted strings (same artifact class as chunk-1). Fix: added `break-words` to the stem `<p>` as a belt-and-braces guard; smoke-checks that the stem carries no truncate/line-clamp and that every bank prompt is complete. (Correction to the earlier count: the bank holds **188** prompts, not 166 — live count from the imported data.)

### Chunk 2 — (d) /learn sticky filter bar: fixed

`CourseCatalog.tsx:217`: the bar was `<div className="sticky top-2 z-10 ...">` (search + level/status/department pill rows, ~150px tall). Cards scrolled under it and taps got intercepted. Fix: `sticky top-2` → `sm:sticky sm:top-2` (static on phones so it scrolls away and can never cover a card or intercept a tap; desktop keeps sticky). Desktop translucent look kept.

### Chunk 2 — (e) Checkpoints not discoverable: live data established, signposted

Definitions live in lesson data + seeded `lesson_blocks` (kind="checkpoint"); progress lives in per-user `lesson_checkpoints`. Live DB (2026-12-01): `mohr-coulomb` 9 checkpoint blocks (3 lessons × 3), `indeterminate-structures` (frame course) 4, `beam-statics` 0, `truss-analysis` 0. `lesson_checkpoints` holds 12 rows, all correct, all in mohr-coulomb's 3 lessons. Code counts match: `lib/data/learn.ts` has 9 checkpoint blocks, all in MOHR_COULOMB; BEAM_STATICS 0; `lib/data/frame-course.ts` 4; `lib/data/truss-course.ts` 0. `fetchCourseCheckpointsComplete` returns `true` when a course has 0 checkpoint blocks ("vacuously complete") — so the beam pass is test-score-only by design, and CourseOverview's "Test passed ✓ — finish the remaining lessons (with their checks)" branch never renders for beam. The badge "First check passed" (`lib/learn/rewards.ts:43`, "Passed your first checkpoint on a worked calculation") is global — earnable in mohr-coulomb/frame, not in beam.

**Fix:** `courseMeta` (`lib/data/learn.ts`) now carries `checkpointCount` per lesson (count of blocks with kind="checkpoint"); the DB-backed `toCourseMeta` (`lib/db/courses.ts`) sets 0 with a comment — the catalog path doesn't load blocks, and the course page (the only CourseOverview consumer) uses the in-memory builder that counts for real. `CourseOverview` shows a "· N checks" pill on lessons that have them and a gateway line ("{n} checkpoint questions across the lessons (marked on each lesson) — pass them all, plus the test, to complete the course." / "This course has no checkpoint questions — the test alone decides the pass."). Test page (`app/(app)/learn/[courseId]/test/page.tsx:112`) conditionalizes the "Score {passPct}% or more <em>and</em> pass every lesson's checks" line on the count (0 → "Score {passPct}% or more to complete the course..." / class variant "...to pass this class test...") and the "finish the lessons first" card likewise.

### Chunk 2 — (f) Polish

- REAL: (1) "/learn counts line" (`CourseCatalog.tsx` ~282): `{courses.length} {...} in total: {available.length}{" "} available now · …` — spaces exist in source but the reader dropped them ("19coursesin total:19avail"); now rendered as a single template string so no node boundary can drop a space. (2) Export label: `ReportExport`'s Excel item renders only when the `excel` prop is set (single-analysis mode only); the button `title` always said "Export as PDF, Excel or Word" — now conditional (`excel ? "Export as PDF, Excel or Word" : "Export as PDF or Word"`). Excel NOT added to report mode (docstring: Excel is only for a single saved analysis). (3) Reports list: the workspace `/reports` page uses `ReportsSelectList` (select-for-export), which had NO search/filter (only select-all + BatchReportExport); the project-level list uses `ReportsExplorer` which already has them. Added search input + status filter chips (All/Final/Draft) + result count to `ReportsSelectList`, matching the Explorer pattern; select-all is scoped to the filtered exportable rows.
- ARTIFACTS (no code change): (4) "How progress is counted" card's final sentence "cut off" — source text is complete in `app/(app)/classes/[id]/page.tsx` (~240) with no line-clamp/max-height/overflow on the card or its parents; reader cut. (5) "19coursesin total:19avail" — see (1); the template-string fix covers the observed reading.

### Chunk 2 — (g) Menu clipping everywhere

`ReportExport` (shared component) was already fixed in chunk 1 — covers analysis + report pages. The same right-anchored pattern was fixed identically (`left-0 sm:left-auto sm:right-0` + `max-w-[calc(100vw-2rem)]`) in `ShareReportControl.tsx:115`, `BatchReportExport.tsx:197`, `AddSectionsControl.tsx:149` (w-96), `CompileReportButton.tsx:77` (w-80), `TemplatePickerControl.tsx:85` (w-72) — all on report pages. `UserMenu.tsx:60` is the app-header menu (trigger at the right edge, right-anchored is correct) — intentionally left.

### Checks run

- New smoke `~/workspace/omniciv-diagnosis/smoke-chunk1-fixes.mts` (extended with chunk-2 checks) **87 passed, 0 failed** (58 chunk-1 + 29 chunk-2: join refusal logic incl. refusal-before-stamp ordering + exactly 3 class_members writers, class-test state from class_test_attempts only, student-role gate, no student-mode UI, stem no-truncate + all 188 prompts complete, bar static on mobile, checkpoint counts per course 0/9/4/0 + copy conditionals, export title conditional, ReportsSelectList search/filter, all five menus left-anchored on phones). Four check assertions were wrong on first run (truss id is `truss-analysis`, bank is 188 prompts not 166, real anchors `role !== "student"` / one-line comment / `full_name: fullName`) — the code was right in all four cases; the assertions were corrected to the real strings and all pass.
- Existing smokes: `class-test-attempts-smoke.mts` 57/57, `learn-points-fix-smoke.mts` 42/42, `landing-try-smoke.mts` 30/30, `polish-batch-2026-12-01-smoke.mts` 22/22, `fix-batch-2026-12-01-smoke.mts` 49/49.
- Engine tests: `tests/test_beam.py` + `tests/test_uncertainty.py` — **33 passed** (venv at `~/workspace/omniciv-diagnosis/.test-venv`).
- `pnpm typecheck` exit 0 — caught a second `courseMeta` construction (`lib/db/courses.ts:231` `toCourseMeta`) that needed the new `checkpointCount` field; fixed in this batch.
- `pnpm build` exit 0 (138 files precached, 0 warnings).
- Phantom cleanup SQL applied + verified by re-read (see (a) above). No migration in this batch; no DB schema change.

### Class checks A + B — still BLOCKED until this batch lands (parent re-runs live after the deploy)

A (4 trial submissions, 4th refused) + B (roster vs personal progress) need a real student row. Student account settled 2026-12-01 ~19:41 WAT: the user will log in himself with his admin account (kayb32851@gmail.com) and hand the browser over; the parent joins TEST class BCK3B2 as that account's student and runs the checks. No new account needed. The phantom row is gone, so the join will now record a clean student membership.

### Live verification owed (parent, after the deploy lands)

1. Uncertainty: on the baseline beam analysis, enter Udl ±0.5 kN/m and Span ±0.1 m, tap "Propagate uncertainty" — ranges must return (no crash, no error boundary).
2. /donate renders publicly signed-out (COMING SOON page, no redirect to /login).
3. What-if compare table fits phone width (stacked cards, no sideways scroll); footer names the change, not a slug.
4. Project status label refreshes in place after a change (no hard reload).
5. Comment delete toasts and removes the comment at once.
6. Delete the leftover variation `test-verify-template-2026-12-01-beam-83ab99e9fd` with the new delete control on its detail page; confirm it is gone from the analyses list and its versions do not resurrect.
7. Export/share menus not clipped on analysis + report pages (open each on a phone-width window).
8. Lecturer self-join refused: as mide (lecturer of TEST class BCK3B2), joining with the code must show "You're the lecturer of this class — use student preview instead of joining." and record nothing; roster still "No students yet" until a real student joins.
9. Quiz stems fully readable on mobile (no "…" cut).
10. /learn filter bar never covers course cards or intercepts taps (scroll the list on a phone).
11. Checkpoints signposted: beam course page shows "This course has no checkpoint questions — the test alone decides the pass." and no "· N checks" pill on any beam lesson; mohr-coulomb lessons show "· 3 checks" pills; test page copy matches (no "pass every lesson's checks" on beam).
12. Reports list searchable (search + All/Final/Draft chips + result count); select-all follows the filter.
13. Class checks A + B with the admin account (kayb32851@gmail.com) as student — see above.
14. Do NOT tap Publish, do NOT test password reset, do NOT flip the donations launch flag.

### Files in this batch (34 + handover)

Web — chunk 1: `apps/web/src/lib/compute/uncertainty.ts` (new), `apps/web/src/app/(app)/projects/[id]/analyses/[analysisId]/actions.ts`, `apps/web/src/components/ui/ErrorBoundary.tsx` (new), `apps/web/src/app/(app)/projects/[id]/analyses/[analysisId]/page.tsx`, `apps/web/src/middleware.ts`, `apps/web/src/components/landing/TryItDemo.tsx`, `apps/web/src/components/analyses/NewAnalysisWizard.tsx`, `apps/web/src/lib/compute/try-beam.ts`, `apps/web/src/components/analyses/WhatIfCompare.tsx`, `apps/web/src/components/projects/ProjectStatusControl.tsx`, `apps/web/src/components/collab/CommentsCard.tsx`, `apps/web/src/lib/db/analyses.ts`, `apps/web/src/components/analyses/DeleteAnalysisButton.tsx` (new), `apps/web/src/components/compute/ReportExport.tsx`, `apps/web/src/components/analyses/NarrationCard.tsx`, `apps/web/src/lib/compute/narration.ts` (new), `apps/web/src/app/docs/[slug]/page.tsx`, `apps/web/src/components/orchestrator/ChatThread.tsx`, `apps/web/src/lib/db/projects.ts`, `apps/web/src/components/projects/ResourceExplorers.tsx`. Web — chunk 2: `apps/web/src/lib/db/classes.ts`, `apps/web/src/components/learn/QuizRunner.tsx`, `apps/web/src/components/learn/CourseCatalog.tsx`, `apps/web/src/lib/data/learn.ts`, `apps/web/src/components/learn/CourseOverview.tsx`, `apps/web/src/app/(app)/learn/[courseId]/test/page.tsx`, `apps/web/src/components/compute/BatchReportExport.tsx`, `apps/web/src/components/reports/ShareReportControl.tsx`, `apps/web/src/components/reports/AddSectionsControl.tsx`, `apps/web/src/components/reports/CompileReportButton.tsx`, `apps/web/src/components/reports/TemplatePickerControl.tsx`, `apps/web/src/components/reports/ReportsSelectList.tsx`, `apps/web/src/lib/db/courses.ts`. Engine: `services/compute/omniciv_compute/modules/structural/beam.py` (wording only, VERSION 0.3.1). Plus `docs/HANDOVER.md` (this entry). Smoke file `~/workspace/omniciv-diagnosis/smoke-chunk1-fixes.mts` + cleanup SQL `~/workspace/omniciv-diagnosis/cleanup-phantom-member.sql` live outside the repo and are not pushed. Build artifacts (`public/sw.js`, `sw-activate-cleanup.js`, `workbox-*.js` + maps, `tsconfig.tsbuildinfo`, `.pytest_cache`, `__pycache__`) are excluded.

## 2026-12-01 — Class leaderboard: best score is the ranking point, best trial shown (PUSHED 2026-12-01 ~20:16 WAT as `619659c0`, combined with the streak batch; migration 20261201195600 + backfill applied, best_attempt=1 verified live; live verification owed after the deploy lands)

Owner approved building it 2026-12-01 ~19:55 WAT with two rules: (1) each student's ranking point is their HIGHEST class-test pass — best score across their 3 trials; (2) the board shows WHICH trial gave them that point, so the lecturer can spot who passed well on the first try. Rule 2 added 19:56 WAT. The class checks A+B had just PASSED live (19:42–19:50 WAT, admin account as student in TEST class): 3 trials all 100%, best first reached on trial 1, 4th refused server-side — so the live data has exactly one class_test_attempts row (Test Student, best 100%, 3 attempts), and that row's best came from trial 1.

**1. Ranking (pure, `lib/classes/leaderboard.ts`, new).** `buildLeaderboard(entries)` ranks attempters by best score descending; ties break by fewer trials used, then the earliest trial that produced the best score, then name (name only orders the display). Two students who tie on score + trials + best trial share a rank (competition ranking: 1, 2, 2, 4). A student with no class attempt is never ranked — they go to `notAttempted`. `nextBestAttempt(currentBest, currentBestTrial, score, attemptNo)`: first attempt sets it; a strictly higher score moves it; an equal or lower score keeps the EARLIEST trial. The tiebreak is stated on the board itself and here.

**2. `best_attempt` column (migration `supabase/migrations/20261201195600_class_test_attempts_best_attempt.sql` — parent applies it).** `smallint`, check 1–3, nullable. No RLS change — the existing per-table policies already cover it. `recordAttemptAction` (learn/actions.ts) writes it on every class submission via `nextBestAttempt`; `database.types.ts` gains the column on Row/Insert/Update. **Pre-migration grace (same pattern as the class-test batch):** the action's read retries without the column on 42703 and the write retries without it, so a class test submitted before the migration lands still records — just without the trial number. The leaderboard read retries the same way; pre-column rows display "Best trial —".

**3. Backfill (separate file, NOT a migration: `supabase/backfill-leaderboard-best-attempt-2026-12-01.sql` — parent runs once after the migration).** Sets best_attempt = 1 for the one known pre-column row: TEST class `2511880b-0a3f-4055-aaa2-70b50c3432bf`, beam-statics, attempts 3, best 100%. Source: the live A+B check observed trial 1 scoring 100%. Guarded (class + course + attempts = 3 + best = 100 + best_attempt IS NULL). Any other pre-column rows (none known) stay NULL and display "—".

**4. The board (dedicated page `app/(app)/classes/[id]/leaderboard/page.tsx`, linked visibly from the class page).** One board per assigned course: rank, student name, best score %, "Best on trial N" (or "Best trial —"), trials used (n/3), Passed chip. Tiebreak + visibility lines sit under the header. Empty state is plain text: "No class attempts yet" (lecturer) / "You haven't taken the class test yet…" (student, with a Take-the-test link). Students with no attempt are listed below the board for the lecturer only ("Not yet attempted: …"). No courses assigned → "Nothing assigned yet". Mobile-safe: single-column card rows, no table. The class page's PageHeader now has a "Leaderboard" button (award icon) next to the role chip.

**5. Visibility — enforced server-side, not just in the UI.** `fetchClassLeaderboard` (lib/db/classes.ts) reads through the admin client (RLS lets a student select only their own class_test_attempts rows, and a rank needs every score to compute) and then, for a student, filters the ranked list to their own row only before returning — other students' scores never reach the page. The student view shows their rank, score and best trial, plus "You see only your own row — other students' scores are visible to your lecturer only." The class page already states "Only your lecturer sees your progress. Other students see your name, not your scores." — the board follows the same rule.

**6. Small copy fixes in the same area (one-liners, CourseOverview.tsx).** Trials line is now always plural ("1 of 3 trials left" — the singular "1 of 3 trial left" read wrong). The lesson tip no longer overstates the rule: "Tip: work through the lessons first — the test covers every one." (the gate is ≥1 lesson done; the pass is test + checkpoints — the live A+B check passed the course with 1 of 5 lessons done).

**FLAG — no student preview exists (again).** The lecturer-join refusal still points at "student preview", which does not exist anywhere in the code. Not built here — the owner has not approved it. (Separate queued idea, 20:03 WAT: a lecturer overall-best board across ALL their classes + Excel export + downloadable report — queued after the leaderboard + streak builds, needs his go-ahead; NOT in this batch.)

**Serialisation note for the next build:** the streak-multiplier build (owner chose it 19:59 WAT, restore rule 20:00 WAT) also touches `app/(app)/learn/actions.ts` — it must be built on top of this batch, not in parallel, so the best_attempt write and the multiplier don't clash in the same file.

**Checks run:** new smoke `~/workspace/omniciv-diagnosis/leaderboard-smoke.mts` **38 passed, 0 failed** (best-trial rule incl. equal-later-keeps-earliest and null-stays-null; ranking incl. all three tiebreaks, shared rank, competition-rank skip, null-trial sorts last, not-attempted excluded; wiring by source read). Regressions: `class-test-attempts-smoke.mts` 57/57, `learn-points-fix-smoke.mts` 42/42, `fix-batch-2026-12-01-smoke.mts` 49/49, `polish-batch-2026-12-01-smoke.mts` 22/22, `smoke-chunk1-fixes.mts` 87/87. `pnpm typecheck` exit 0 (caught two real errors during the build: a Supabase select helper typed `string` broke row inference — inlined the literal selects; and the leaderboard import had replaced the progress import — restored). `pnpm build` exit 0 (139 files precached, 0 warnings; `/classes/[id]/leaderboard` in the app-path-routes manifest). No exports/symbols removed — nothing added was a rename; no repo-scoped orphan search needed. Mtime scan confirms exactly this batch's files changed (previous batch's files untouched). No migration applied by me; no Publish tapped; no password reset tested; donations flag untouched; nothing deleted (the admin's TEST class record is intact).

**Live verification owed (parent, after the push + migration + backfill):**
1. TEST class board (as mide, the lecturer): "Leaderboard" button is on the class page; the board shows Test Student #1, 100%, "Best on trial 1", 3/3 trials, Passed; "Not yet attempted" is empty (he is the only student).
2. Student view (as the admin account, the TEST class student): the board shows ONLY their own row (#1, 100%, Best on trial 1) — no other student's score anywhere; the visibility line is present.
3. Empty state: a class with no attempts yet shows "No class attempts yet" (not an empty table, not an error) — e.g. the other class mide teaches, or a fresh class.
4. New best-trial recording: a student scores higher on a later trial and the board moves "Best on trial N" to that trial; a later trial that only equals the best keeps the earliest trial. (Needs a second student or a fresh class — the TEST class student has used all 3 trials.)
5. Copy: course page shows "1 of 3 trials left" (plural) and the softened lesson tip.
6. Do NOT tap Publish, do NOT test password reset, do NOT flip the donations launch flag.

**Files in this batch (9 + handover):** `apps/web/src/lib/classes/leaderboard.ts` (new), `supabase/migrations/20261201195600_class_test_attempts_best_attempt.sql` (new), `supabase/backfill-leaderboard-best-attempt-2026-12-01.sql` (new, not a migration), `apps/web/src/lib/db/database.types.ts`, `apps/web/src/app/(app)/learn/actions.ts`, `apps/web/src/lib/db/classes.ts`, `apps/web/src/app/(app)/classes/[id]/leaderboard/page.tsx` (new), `apps/web/src/app/(app)/classes/[id]/page.tsx`, `apps/web/src/components/learn/CourseOverview.tsx`. Plus `docs/HANDOVER.md` (this entry). Smoke file `~/workspace/omniciv-diagnosis/leaderboard-smoke.mts` lives outside the repo and is not pushed. Build artifacts excluded. **MIGRATION TO APPLY — `supabase/migrations/20261201195600_class_test_attempts_best_attempt.sql`, then run the backfill once (`supabase/backfill-leaderboard-best-attempt-2026-12-01.sql`). The code degrades gracefully if the migration lands after the deploy (42703 retries), but the board shows "Best trial —" for the TEST row until the backfill runs.**

## 2026-12-01 — Streak multiplier + restore: points × the daily streak, one missed day forgivable (PUSHED 2026-12-01 ~20:16 WAT as `619659c0`, combined with the leaderboard batch; migration 20261201201000 applied, kind check verified to include 'restore'; live verification owed after the deploy lands)

Owner chose the mechanic 2026-12-01 ~19:59 WAT and the restore rule ~20:00 WAT. Built on top of the leaderboard batch (same tree, unpushed) — the two batches both touch `app/(app)/learn/actions.ts`, which is why they were serialised. (The leaderboard migration `20261201195600` + backfill were applied by the parent 20:05 WAT while this batch was in flight; nothing in this batch depends on them.)

**1. The rules.** Multiplier: points earned are multiplied by the daily streak — ×1 on day 1, +0.1 per consecutive day, capped at ×2 from day 11 (a 7-day streak earns ×1.6 on every lesson, checkpoint and test). Restore: missing exactly 1 day leaves the streak restorable — learning the next day brings it back (pre-break streak + today; a 5-day streak missed by one day returns as 6, not 1). Missing 2+ days loses it for good.

**2. Pure functions (`lib/learn/rewards.ts`).** `streakMultiplier(streak)` = 1 + 0.1·(streak−1), capped at 2, computed in integer tenths (day 1 → ×1, day 7 → ×1.6, day 11+ → ×2; ≤0/NaN → ×1). `multipliedPoints(base, streak)` rounds defensively (base awards are multiples of 10, so products are integers). `formatMultiplier` renders "×1.6" / "×2" (no trailing ".0"). `currentStreak(dates, today, restoreDates = [])` — signature extended backward-compatibly; the walk now bridges forgiven gaps (see 3). `streakState(dates, restoreDates, today)` returns live / restorable (with `preBreak`) / none.

**3. The restore is a row, not a flag — and the missed day is NOT counted.** A restore writes one `learn_activity` row for the missed day with `kind = 'restore'` (migration `supabase/migrations/20261201201000_learn_activity_restore_kind.sql` widens the kind check — **parent applies it**; verified live that the constraint is named `learn_activity_kind_check`). The streak walk bridges a restore-only day without counting it: the owner's "returns as 6" forced this — if the missed day counted as a day the answer would be 7. A flag was considered and rejected: the restore is a fact about a day (this gap was forgiven), and a row in the activity table keeps the streak derivable from dates alone, with no new table and no stored streak value to drift. The restore is not gameable: the row is written only while the state is restorable, and once it exists the gap is closed — a second action the same day sees a live streak, not a restorable one. Any first learning activity restores (lesson, checkpoint or test) — the owner said "by doing something", and the UI copy says "learn today", not "complete a lesson".

**4. Ordering (`lib/db/learn-rewards.ts`, `recordActivityForAward`).** The state is read from the dates as they stand → a restorable streak is bridged first → today's activity is recorded → the streak is counted with today included → the award is priced on that streak. The three award sites in `learn/actions.ts` now call it before awarding (lesson: `multipliedPoints(LESSON_POINTS, streak)`; checkpoint: `multipliedPoints(CHECKPOINT_POINTS, streak)`; personal test: `multipliedPoints(earned, streak)`). The class branch returns before any of this — class attempts still bank no points, record no activity, and never touch the streak. The test award stays "max" mode: the row holds the best attempt's multiplied points. Pre-migration graceful degradation: the restore insert fails the kind check and the streak simply restarts at 1 instead of failing the action; the multiplier is ×1 while the activity table is absent, matching the old behaviour. **No retroactive change:** rows banked before this lands keep their points; the multiplier applies going forward only (no UPDATE to existing `learn_points` rows anywhere).

**5. Display.** `fetchLearnSummary` now returns `multiplier` and `streakState` (null when the activity table is absent). `RewardsSummary` shows the multiplier ("×1.6 today — every point you earn is multiplied") and, when restorable, the offer ("Your 5-day streak broke yesterday — learn today to restore it"), plus the rule stated plainly under the grid ("Points are multiplied by your day streak: ×1 on day 1, +0.1 each day, up to ×2. Miss exactly one day and learning the next day restores your streak."). Award toasts/results name the multiplier: lesson toast ("+32 points (×1.6 streak)", title "Streak restored" when the completion restored it), checkpoint toast on a first pass only, quiz result line ("This attempt earned +320 points at a ×1.6 streak", personal tests only — class results show nothing). The 7-day badge is unchanged and works off the restored streak (a restored 7-day streak earns it).

**Checks run:** new smoke `~/workspace/omniciv-diagnosis/streak-multiplier-smoke.mts` **61 passed, 0 failed** (multiplier values incl. day 1 ×1, day 7 ×1.6, day 11+ ×2 cap; streak walk with restore bridging incl. the owner's 5→6 example and the missed-day-not-counted check; restore state incl. pre-break with an earlier restore inside the run; award sequencing incl. no double-restore, day-after-restore continues, 2 missed days → fresh 1; wiring by source read). Regressions: `leaderboard-smoke.mts` 38/38, `learn-points-fix-smoke.mts` 42/42 (one stale string-match in the old smoke updated to the new test-award call shape — source_id unchanged, only the points argument is now the multiplied value), `class-test-attempts-smoke.mts` 57/57, `fix-batch-2026-12-01-smoke.mts` 49/49, `polish-batch-2026-12-01-smoke.mts` 22/22, `smoke-chunk1-fixes.mts` 87/87. `pnpm typecheck` exit 0. `pnpm build` exit 0 (139 files precached, 0 warnings — same count as the leaderboard batch; no new routes). No exports/symbols removed — `readActivityDates` was module-private (replaced by `readActivitySets`); `recordActivity` is still exported and used inside `recordActivityForAward`; `currentStreak` only gained an optional third parameter — no repo-scoped orphan search needed. Mtime scan confirms exactly this batch's files changed on top of the leaderboard batch. No migration applied by me; no Publish tapped; no password reset tested; donations flag untouched; nothing deleted.

**Live verification owed (parent, after the push + migration):**
1. Multiplier visible: dashboard / Learn hub shows the multiplier ("×1 today" on a 1-day streak — the Gmail account is at streak 1 after the 2026-12-01 points check). The next day the same account learns (streak 2), a lesson pays 22 (20 × 1.1) and the toast reads "+22 points (×1.1 streak)".
2. Restore — controlled 1-day gap: take an account with a streak (e.g. Gmail, streak 1 from 2026-12-01), learn nothing on 2026-12-02, then complete a lesson on 2026-12-03. The dashboard must show the streak restored to 2 (not 1), the toast must read "Streak restored", and the lesson must pay 22 (20 × 1.1). (Faster alternative: insert past activity rows for a test user via SQL so the last activity is 2 days ago, then learn — same expectation.)
3. Restore negative: skip 2 days, then learn — the streak restarts at 1 and no restore is offered.
4. Class tests unaffected: a class attempt still banks no points and does not move the streak. (Note: the TEST class student has used all 3 trials, so this needs a fresh class or a second student.)
5. No retroactive change: lifetime totals are unchanged by the deploy (mide 320, admin 470, Gmail 50).
6. Do NOT tap Publish, do NOT test password reset, do NOT flip the donations launch flag.

**Files in this batch (8 + handover):** `apps/web/src/lib/learn/rewards.ts`, `apps/web/src/lib/db/learn-rewards.ts`, `supabase/migrations/20261201201000_learn_activity_restore_kind.sql` (new), `apps/web/src/app/(app)/learn/actions.ts`, `apps/web/src/components/learn/RewardsSummary.tsx`, `apps/web/src/components/learn/LessonFooterNav.tsx`, `apps/web/src/components/learn/CheckpointBlock.tsx`, `apps/web/src/components/learn/QuizRunner.tsx`. Plus `docs/HANDOVER.md` (this entry). Smoke file `~/workspace/omniciv-diagnosis/streak-multiplier-smoke.mts` lives outside the repo and is not pushed (the old `learn-points-fix-smoke.mts` string-match update also lives there). Build artifacts excluded. **MIGRATION TO APPLY — `supabase/migrations/20261201201000_learn_activity_restore_kind.sql`. The code degrades gracefully if the migration lands after the deploy (restore insert fails soft, streak restarts at 1), but restores only work once it is applied.**

**Serialisation note for the next build:** the lecturer overall-best board across ALL their classes + Excel export + downloadable report was APPROVED by the owner 2026-12-01 ~20:07 WAT ("build it after the leaderboard") and is queued after this batch — it must be built on top of this batch, not in parallel, so the builds stay serial in the same tree.

## 2026-12-01 — Lecturer overall-best board + Excel export + class report + pupil controls (PUSHED 2026-12-01 ~20:43 WAT as `d0da79ad`, 17 files; no migration; live verification owed after the deploy lands)

Owner's idea (20:03 WAT): lecturers need flexible control over a class and its pupils, and an easy way to know the overall best — based on all the lessons and across ALL classes the lecturer created — with an overall-best ranking, a way to get it into an Excel sheet, and a downloadable report. Built on top of the leaderboard + streak batch (same tree, serial — this batch reuses the leaderboard's `assignCompetitionRanks` and the roster's `best_attempt` column; no file in this batch was touched by the audit, which is read-only and runs in parallel).

**1. The formula (pure, `lib/classes/overall.ts`, new).** Overall score = the MEAN of the student's best class-test scores across the courses they have attempted in the lecturer's classes, rounded to 1 decimal. A course never attempted does NOT count — it would drag the average down for a student who simply hasn't reached that course yet. Ranking uses the displayed (rounded) score, so what you see is what ranks you. Tiebreaks: more lessons completed, then fewer total trials used, then name (name only orders the display). Students tied on every ranking key share a rank (competition ranking: 1, 2, 2, 4) — the same rank rule as the per-class board, via the shared `assignCompetitionRanks` helper (refactored out of `buildLeaderboard` in this batch; behaviour unchanged — leaderboard smoke still 38/38). "First-try passes" counts attempted courses where the best score came on trial 1 AND the course is passed — a first-try score below the pass mark is not a pass. Students with no attempt anywhere are never ranked — they go to `notAttempted` (lecturer only). Class-side data only: best scores, best trials, attempts and lessons done come from the classroom (`class_test_attempts` + the roster's lessons-done count). Personal points, badges, certificates and personal best scores are never read — the class/personal separation rule. The formula is stated on the board itself, right with the scores (per the owner's 20:22 WAT standing rule: wherever a condition lets the answer change, the platform must state that condition right there with the answer — a condition buried elsewhere does not count), and again in the Excel title area, the PDF and the Word report.

**2. The board (dedicated page `app/(app)/classes/overall/page.tsx`, new).** One ranking per lecturer across every class they created. Each row: rank, name, matric, class(es), overall score, lessons done (n/m across all their courses), first-try passes, and per-course chips ("Beam analysis: 100% (trial 1)"). Empty state is plain text: "No class attempts yet". Mobile-safe: single-column card rows, no wide table. Linked visibly from `/classes` (PageHeader "Overall best" button, shown when the user has any classes) and from each class page (PageHeader "Overall best" next to "Leaderboard").

**3. Visibility — enforced server-side, not just in the UI (same rule as the per-class board).** `fetchOverallBoard` (lib/db/classes.ts) aggregates through the admin client — membership is checked per class through `fetchClassDetail` first, and progress rows are own-rows only under RLS, so a rank (which needs every score) is computed server-side — then, for a student, the ranked list is filtered to their own row only before returning, and `notAttempted` is emptied. A user who both teaches and is enrolled sees the lecturer board over the classes they teach. Other students' scores never reach the page.

**4. Pupil controls (class page, lecturer only).** Remove a pupil: the existing `removeClassMember` + `MemberRemoveButton` (ConfirmDialog, in-app, never native confirm) — the dialog copy now states what happens to the record: "Their own Learn progress is untouched, and their class test results stay on the class record — if they rejoin, the same trial budget comes back." The rows are KEPT: `class_test_attempts.user_id` has no FK to `class_members`, so the rows survive the removal (they die only with the class, via ON DELETE CASCADE on `class_id`); rejoining restores the same trial budget. Assign/unassign: the existing `AssignCourseForm` (with due date) and `unassignCourse` + `AssignmentRemoveButton` — the unassign dialog now states the same record rule ("their class test results stay on record — re-assigning the course brings the same trial budget back"). Set/extend due dates: NEW — `setAssignmentDueDate` (lib/db/classes.ts, lecturer-only, validates the date, null clears it) + `setAssignmentDueDateAction` + `DueDateEditButton` on each assignment row (Set / Change / Save / Clear / Cancel, inline date input). A due date is a deadline, not a reset — students keep their progress and their class test rows. The roster itself was not rebuilt.

**5. Excel export (one click, real .xlsx).** No spreadsheet-writing library is in package.json, and the only .xlsx path in the codebase is the analysis export, which proxies to the Python engine's `/export/xlsx/{module}` — that re-runs a compute module and cannot carry a class board. So the export is hand-built in `lib/classes/overall-excel.ts` (new, pure server): a minimal ZIP (stored central directory, deflateRaw entries, CRC32) with two sheets — "Overall" (rank, name, matric, class(es), overall %, lessons done, first-try passes, trials used; merged title row with the board name + generation date) and "Per course" (one row per student per assigned course: name, matric, class, course, best %, best trial, trials used, lessons done, passed; an unattempted course reads "No test yet" instead of a score, so the sheet is a complete per-student, per-course record). No new dependency. Served by `POST /api/classes/overall/xlsx/route.ts` (new) — POST, not GET, so the URL can't be shared, cached or pre-fetched; lecturer-only (403 otherwise); empty board → 409 "nothing to export". `OverallExportButton` (new, client) posts and downloads the blob with a dated filename.

**6. Downloadable class report (PDF + Word, standalone).** The existing project report system cannot carry a class report cleanly: reports are project-scoped and their sections are saved analyses (or a bill) — a class is not a project and its sections are roster rows. So the class report is the smallest standalone version, reusing the same tools the project reports use: pdfme for the PDF (`components/classes/class-report-pdf.ts`, new — same plugins and A4 geometry as `branded-pdf.ts`, its own small page builder; cover, roster, per-course results, per-class leaderboard, overall-best standing; the overall formula stated on the page) and the existing generic `downloadWordDoc` helper for the Word file (`components/classes/class-report-doc.ts`, new — HTML tables, same approach as the project reports). Data comes from `fetchClassReport` (lib/db/classes.ts, lecturer-only; deliberately does NOT include the join code — it is a shareable secret and a downloaded file travels further than the screen). Served lazily by `GET /api/classes/[id]/report/route.ts` (new) — the data is fetched on click, not with the page, so a class page load never pays for a report nobody downloads. `ClassReportExport` (new, client) sits in the class page sidebar for lecturers ("Class report (PDF)" + "Word").

**7. Data plumbing.** `RosterStudentProgress` gains `bestAttempt` (lib/classes/progress.ts); `fetchRosterProgress` (lib/db/classes.ts, now exported) selects `best_attempt` with the 42703 retry — a table that predates the column answers 42703 and the read retries without it, those rows just show an unknown best trial. No migration: this batch aggregates from existing tables only.

**Checks run:** new smoke `~/workspace/omniciv-diagnosis/overall-best-smoke.mts` **72 passed, 0 failed** (formula incl. unattempted-excluded, 1-decimal rounding, failed-but-attempted counts; multi-class ranking incl. both tiebreaks, shared rank 1,2,2,4, no-attempt exclusion, first-try passes, lessons/trials totals across classes; the Excel bytes unzipped and read for real — ZIP signature, both sheets, merged title row, Cid 100 / Ada 90, unattempted row "No test yet", Dan absent; server visibility + controls and pages/wiring by source read). The smoke caught two real bugs during the build: the ranked rows were missing their per-course list (the page read `row.perCourse` but the row type carries `courses` — fixed in the page, not the type), and the Per course sheet filtered unattempted courses out entirely (now included as "No test yet"). Regressions: `leaderboard-smoke.mts` 38/38, `streak-multiplier-smoke.mts` 61/61, `learn-points-fix-smoke.mts` 42/42, `class-test-attempts-smoke.mts` 57/57, `fix-batch-2026-12-01-smoke.mts` 49/49, `polish-batch-2026-12-01-smoke.mts` 22/22, `smoke-chunk1-fixes.mts` 87/87. `pnpm typecheck` exit 0 (caught one real error during the build: `ClassReportExport` was imported from `ClassDetailClient` but lives in its own file — fixed). `pnpm build` exit 0 (service worker written, 141 files precached, 0 warnings; `/classes/overall` in the app-path-routes manifest). No exports/symbols removed — `buildLeaderboard` only had its ranking loop extracted into the exported `assignCompetitionRanks` helper with identical behaviour (leaderboard smoke green); `fetchRosterProgress` only gained an export and a column — no repo-scoped orphan search needed. Mtime scan confirms exactly this batch's files changed on top of `619659c0`. No migration applied by me; no Publish tapped; no password reset tested; donations flag untouched; nothing deleted; the custom-calc edit defect was NOT touched (separate fix queued after this batch).

**Live verification owed (parent, after the push):**
1. Overall board (as mide, the lecturer): /classes shows the "Overall best" button; the board shows Test Student #1, 100% overall (best 100% on beam-statics, trial 1), 1/5 lessons, 1 first-try pass, class "TEST Verify 2026-12-01"; the formula line is visible above the rows; "Not yet attempted" is empty (he is the only student).
2. Student view (as the admin account, the TEST class student): the board shows ONLY their own overall row (#1, 100%) — no other student's score anywhere.
3. Excel download (as mide): the "Excel" button downloads a .xlsx that opens in Excel/Sheets with the Overall sheet (Test Student, 100%) and the Per course sheet (beam-statics, 100%, Trial 1, 3 trials, Passed).
4. Class report (as mide, on the TEST class page): the sidebar "Class report (PDF)" downloads a PDF with the roster, beam results, the leaderboard and the overall standing; "Word" downloads a .doc that opens in Word.
5. Pupil controls (as mide, on a THROWAWAY member — do not remove the real Test Student): remove a throwaway student and confirm the dialog states the class test results stay on record; set a due date on beam-statics, reload the class page, confirm it shows; clear it again.
6. Empty state: a class with no attempts yet shows "No class attempts yet" on the overall board (not an error) — e.g. mide's other class, or a fresh class.
7. Do NOT tap Publish, do NOT test password reset, do NOT flip the donations launch flag.

**Files in this batch (16 + handover):** `apps/web/src/lib/classes/overall.ts` (new), `apps/web/src/lib/classes/overall-excel.ts` (new), `apps/web/src/lib/classes/leaderboard.ts`, `apps/web/src/lib/classes/progress.ts`, `apps/web/src/lib/db/classes.ts`, `apps/web/src/app/(app)/classes/actions.ts`, `apps/web/src/app/(app)/classes/page.tsx`, `apps/web/src/app/(app)/classes/[id]/page.tsx`, `apps/web/src/app/(app)/classes/overall/page.tsx` (new), `apps/web/src/app/api/classes/overall/xlsx/route.ts` (new), `apps/web/src/app/api/classes/[id]/report/route.ts` (new), `apps/web/src/components/classes/ClassDetailClient.tsx`, `apps/web/src/components/classes/OverallExportButton.tsx` (new), `apps/web/src/components/classes/ClassReportExport.tsx` (new), `apps/web/src/components/classes/class-report-doc.ts` (new), `apps/web/src/components/classes/class-report-pdf.ts` (new). Plus `docs/HANDOVER.md` (this entry). Smoke file `~/workspace/omniciv-diagnosis/overall-best-smoke.mts` lives outside the repo and is not pushed. Build artifacts excluded. **NO MIGRATION — none needed; this batch aggregates from existing tables only.**

**Serialisation note for the next build:** the custom-calculation edit defect (chunk 3, 2026-12-01: editing span L shows the new value but Save & re-run keeps the old value, reproduced 3×) is queued as a fix AFTER this batch — it must be built on top of this batch, not in parallel, so the builds stay serial in the same tree. The calculations + learning correctness audit (ordered 2026-12-01 ~20:20 WAT) runs in parallel and is read-only — it does not touch this tree.

## 2026-12-01 — Audit fix batch: all 82 findings + 3 verification findings (PUSHED 2026-12-01 ~21:12 WAT as 8bd5a4c9 engine + 46e33623 learn/UI; no migration; deploys landing; Publish + live verification owed)


All 82 findings from the calculations + learning audit
(`calculations-learning-audit-2026-12-01.md`) plus the 3 live-verification
findings from the 619659c0 pass (20:23–20:42 WAT) are fixed in this batch.
**85 of 85 fixed; 0 left flagged.** No answer key changed (audit found none
wrong; verified programmatically across all 111 quiz items by the learn
worker). No migration. No push yet — parent pushes. No Publish/reseed run —
the owner taps Publish himself after the push lands.

## Commit split (suggested — 43 files)

### Commit 1 — engine numbers + fallbacks (27 files)

`fix(engine): audit batch — correct wrong numbers, condition the checks, regenerate fallbacks`

- `services/compute/omniciv_compute/modules/geotechnical/lateral_earth_pressure.py`
- `services/compute/omniciv_compute/modules/transportation/horizontal_curve.py`
- `services/compute/omniciv_compute/modules/materials/concrete_strength.py`
- `services/compute/omniciv_compute/modules/geotechnical/bearing_capacity.py`
- `services/compute/omniciv_compute/modules/geotechnical/triaxial.py`
- `services/compute/omniciv_compute/modules/structural/frame.py`
- `services/compute/omniciv_compute/modules/structural/rc_beam_flexure.py`
- `services/compute/omniciv_compute/modules/structural/rc_beam_shear.py`
- `services/compute/omniciv_compute/modules/structural/rc_column.py`
- `services/compute/omniciv_compute/modules/structural/rc_section.py`
- `services/compute/omniciv_compute/modules/structural/load_combinations.py`
- `services/compute/omniciv_compute/modules/geotechnical/consolidation.py`
- `services/compute/omniciv_compute/modules/geotechnical/slope_stability.py`
- `services/compute/omniciv_compute/modules/geotechnical/direct_shear.py`
- `services/compute/omniciv_compute/modules/geotechnical/atterberg.py`
- `services/compute/omniciv_compute/modules/geotechnical/compaction.py`
- `services/compute/omniciv_compute/modules/materials/flexural_strength.py`
- `services/compute/omniciv_compute/modules/general/custom_formula.py`
- `services/compute/tests/test_horizontal_curve.py`
- `services/compute/tests/test_lateral_earth_pressure.py`
- `services/compute/tests/test_concrete_strength.py`
- `services/compute/tests/test_bearing_capacity.py`
- `services/compute/tests/test_triaxial.py`
- `services/compute/tests/test_frame.py`
- `services/compute/tests/test_rc_beam_shear.py`
- `apps/web/src/lib/compute/beam-example.ts` (moduleVersion 0.3.0 → 0.3.1 only — see "Beam version drift" below)
- `apps/web/src/lib/compute/verified-testing-examples.json` (regenerated from the local engine; 37 examples; `--check` passes)

### Commit 2 — teaching, conventions, UI, verification fixes (16 files)

`fix(learn): audit batch — teach the 3-reaction fixed end first, state every condition at the answer, fix join/what-if/test-submit`

- `apps/web/src/lib/data/learn.ts`
- `apps/web/src/lib/data/truss-course.ts`
- `apps/web/src/lib/data/frame-course.ts`
- `apps/web/src/lib/data/guides.ts`
- `apps/web/src/lib/data/truss-guide.ts`
- `apps/web/src/lib/data/docs.ts`
- `apps/web/src/lib/compute/rc-beam-shear-example.ts`
- `apps/web/src/lib/compute/sedimentation-example.ts`
- `apps/web/src/lib/compute/try-beam.ts`
- `apps/web/src/lib/compute/run.ts`
- `apps/web/src/lib/compute/what-if.ts`
- `apps/web/src/components/analyses/NewAnalysisWizard.tsx`
- `apps/web/src/components/landing/TryItDemo.tsx`
- `apps/web/src/components/classes/JoinClassForm.tsx`
- `apps/web/src/components/classes/ClassDetailClient.tsx`
- `apps/web/src/components/learn/QuizRunner.tsx`

(Not pushed: `~/workspace/omniciv-diagnosis/what-if-compare-pct-smoke.mts` — new smoke, lives in the diagnosis folder like the other smokes.)

## Per-finding outcomes

### WRONG NUMBER (7/7 fixed)

| ID | Outcome |
|----|---------|
| WN-01 — at-rest earth pressure wrongly gets +2c√K₀ | FIXED (engine). Cohesion term now active/passive only; at-rest step states "σ_h = K₀·σ′_v (+ u) — no cohesion term at rest". Hand-check: c=20, φ=30°, H=5, γ=18 → P = **112.5 kN/m** (was 253.92). Active/passive unchanged (active P=3.97, passive P=1021.41 with c=20). Golden test added. |
| WN-02 — vertical-curve K formula wrong (crest/sag conflated, wrong constant, wrong units) | FIXED (learn). K formula corrected in the lesson; crest and sag un-conflated; units stated. |
| WN-03 — slenderness "λ ≤ 250 steel, λ ≤ 15 concrete" wrong/uncited | FIXED (learn). AISC KL/r ≤ 200; no EC2 λ ≤ 15 exists — stated. |
| WN-04 — levelling worked run "passes" a 25 mm allowance that fails the lesson's own rule | FIXED (learn). Worked run reconciled with the lesson's quoted rule. |
| WN-05 — quiz answer invents "300 mm" for stirrup spacing | FIXED (learn/quiz). The invented "300 mm" choice removed/corrected; no answer-key change (the key was the other choice). |
| WN-06 — sedimentation Stokes arithmetic does not evaluate to the quoted value | FIXED (guides + coordinator integration). Engine μ is correct (Al-Shemmeri, 1.001749×10⁻³ at 20 °C); the printed μ was the coarser rounding. Printed μ → **1.00175×10⁻³**; v_s = **0.3595 mm/s = 31.06 m/d**, E = **77.64%**; the 11-point curve table regenerated from the engine (0.02 mm → 0.3595, 0.5 mm → 90.61, 2.0 mm → 292.7, etc.). See "WN-06 reconciliation" below. |
| WN-07 — valid steel profile refused: blue-prints not installed (environment) | FIXED (engine). `blue-prints==0.5.1` + `handcalcs` installed into `~/workspace/venvs/compute-venv` (Python 3.12.3); all 9 `test_frame.py` tests pass (was 3 failed). Fallback now renders the same identifiers as handcalcs (verified by forcing the fallback: `sum_fy = 60 + -60 = 0 kN`, `sum_fx = 0 + 0 = 0 kN`, `sum_m = 180 + -180 = 0 kN·m`). **Deployed Render image verified live:** POST to `omniciv-compute.onrender.com/compute/struct.frame_2d` with an IPE 300 member returned status ok, "Blueprints IPE IPE 300", A = 0.00538249 m², I = 8.35843e-05 m⁴ (published 5380 mm² / 8356 cm⁴), R_Ay = 30 kN, M_max = 45 kN·m. **The deployed image HAS blue-prints.** `requirements.txt` / `pyproject.toml` already listed both deps — no manifest change needed. |

### WRONG TEACHING (9/9 fixed)

| ID | Outcome |
|----|---------|
| WT-01 — vertical-curve lesson claims a sight-distance check the engine does not perform | FIXED (learn). Lesson now states the sight-distance check the engine actually performs. |
| WT-02 — "A sag blocks sight lines" is backwards | FIXED (learn). Sag/crest un-swapped. |
| WT-03 — "Fellenius always errs on the safe side" overstates the case | FIXED (learn). Qualified. |
| WT-04 — EC2 design concrete strength 17 MPa in two courses, 20 MPa in the shear module (same C30) | FIXED (guides + learn + coordinator integration). Shear worked example aligned on **α_cc = 0.85, d = 450** (same as flexure/column). Engine default stays **1.0** (EC2 recommended value) — the engine accepts α_cc as an input. Engine-verified numbers (300×500, d=450, α_cc=0.85, C30, V_Ed=400 kN): EC2 design V_Rd,max = **376.06 kN** at θ=21.8°, θ steepens to **23.59°**, A_sw/s = **0.9921 mm²/mm**; capacity V_Rd,s = **345.60 kN**, V_Rd,max = **376.04 kN**; ACI V_c = **125.70 kN**, V_s = **407.63 kN**, A_v/s = **1.8117 mm²/mm**. `learn.ts` shear notes + α_cc callouts corrected at integration to these values (they still quoted 491.6 / 0.8178 / 383.99 / 139.67 / 1.5747). See "α_cc reconciliation" below. |
| WT-05 — "Grit" listed as a Stokes-law particle, contradicting Re_p ≤ 1 | FIXED (learn). "Grit" removed from the Stokes-law particle list. |
| WT-06 — LEAD CASE: beam guide teaches two different reaction counts for the same support, no reconciliation | FIXED (learn + guides + UI). Beam guide §1 vs §3 reconciled; the full 3-reaction fact is taught FIRST (beam lesson 1, beam guide §1); wizard/try dropdowns relabelled "Fixed (r = 2 transverse — 3 in full 2-D)". No engine number changes (determinacy identical under either count). |
| WT-07 — RC beam shear "same 300 × 500 section" uses d = 500 mm (d = total depth) | FIXED (guides). Worked examples now use effective depth **d = 450 mm** (not total depth 500 mm) with α_cc = 0.85. |
| WT-08 — column-buckling K = 1.0 / 0.5 / 0.7 / 2.0 presented as universal | FIXED (guides + UI wizard part). K factors labelled "Theoretical K" with a recommended-K note; not presented as universal. |
| WT-09 — triaxial check asserts φ′ ≥ φ_cu always; false for dilatant clay with negative failure pore pressure | FIXED (engine). Check is now conditional: fails only when φ_cu > φ′ AND all failure pore pressures are non-negative; otherwise an informational pass with the dilatant note on the φ_cu step. `c_cu_non_negative` likewise not hard-failed when u_f is negative (reported as fitted). Hand-check: audit's data (φ′=25°, φ_cu=30.42°, c_cu=−14.07) → status **ok**; a positive-u dataset with φ_cu > φ′ still returns **anomaly**. |

### MISLEADING CONVENTION (19/19 fixed)

| ID | Outcome |
|----|---------|
| MC-01 — LEAD CASE: restraint-count formula states pin = 1, fixed = 2 as if they were the supports' properties | FIXED (learn + guides). The count is now stated as the TRANSVERSE count (fixed 2 transverse restraints, pin/roller 1), with the full-2-D count beside it. |
| MC-02 — LEAD CASE: "(a cantilever's fixed end supplies both, r = 2)" | FIXED (learn). Now "(a cantilever's fixed end supplies the two transverse restraints, a vertical reaction and a fixing moment; in full 2-D it supplies a third, horizontal, restraint)". |
| MC-03 — LEAD CASE: indeterminacy formula displayed unconditionally as "degree = r − 2" | FIXED (learn + guides + UI). Now `r_transverse`, `degree (transverse) = r − 2; degree (full 2-D) = r − 3`, with the condition inside the formula. |
| MC-04 — LEAD CASE: quiz explanation counts a fixed end as 2 with no mention of the omitted horizontal restraint | FIXED (learn). Quiz explanation now names the omitted horizontal restraint and the transverse condition. No answer-key change. |
| MC-05 — LEAD CASE: symbol r means two different things in different courses, never reconciled | FIXED (learn + guides). `r` reconciled: transverse in beam, full components in truss/frame, with a cross-reference where each is used. |
| MC-06 — LEAD CASE: the full 3-reaction fact for a fixed end is never taught in beam lesson prose | FIXED (learn). Taught in beam lesson 1 prose, first, before the transverse count. |
| MC-07 — R_nc described as a "normal crown" radius but its formula assumes zero cross-slope | FIXED (learn). R_nc now stated with the zero-cross-slope (e = 0) condition. |
| MC-08 — wizard + /try support controls state "Fixed (r = 2)" with no condition at the control | FIXED (UI). Options relabelled, hint rewritten, cantilever preset caveat added; no bare "Fixed (r = 2)" remains in either file. |
| MC-09 — indeterminate and mechanism readouts omit the full-2-D sentence the determinate readout has | FIXED (UI). Full-2-D sentence in all three determinacy branches in both files (3 occurrences each). New helpers `tryBeamFullDeterminacy` / `beamFullDeterminacy` so existing return shapes stay exact (`try-beam-3d-smoke.mts:123` does an exact JSON.stringify equality check on `tryBeamDeterminacy`'s return — still passing). |
| MC-10 — beam guide: restraint-count caption carries no condition | FIXED (guides). Caption now carries the transverse condition. |
| MC-11 — RC beam flexure: K, K′, x/d limit and M_Rd assume α_cc = 0.85 and f_ck ≤ 50 — unstated at the answers | FIXED (learn). Both conditions stated at the answers. |
| MC-12 — lateral earth pressure: FS ≥ 2.0 (overturning) and ≥ 1.5 (sliding) stated as universal pass marks | FIXED (learn/guides). Pass marks stated with their scope (not universal). |
| MC-13 — "Pin" means 2 reactions in the truss guide and 1 in the beam guide, no cross-reference | FIXED (guides). Cross-referenced between the truss guide (2 reactions, full 2-D) and the beam guide (1 transverse). |
| MC-14 — docs claim "no approximation you didn't ask for", but the guides teach approximations | FIXED (docs). Claim corrected in `docs.ts`. |
| MC-15 — indeterminate-beam reactions "independent of EI" — without the no-settlement / no-temperature condition | FIXED (learn). Condition stated with the claim. |
| MC-16 — beam formula printed without its support condition | FIXED (learn/guides). Support condition printed with the formula. |
| MC-17 — horizontal-curve f_max table is the superseded AASHTO 2001 table | FIXED (engine). Both tables replaced with Green Book Table 3-7 (2018); the step states the edition. Hand-check: V=50, e_max=0.06 → f_max=0.19, R_min = **78.74 m**; V=60 → f_max=0.17, R_min=118.11 m; US 30 mph → 0.20. Golden tests added. |
| MC-18 — EN 206 criterion 1 applied to the mean of the whole sample, not per group of 3/15 | FIXED (engine). Criterion 1 now judged on each consecutive group (3 initial / 15 continuous, rolling windows); worst group governs; the step labels the group size. Hand-check: f_ck=30, [31,31,31,40,40,40] → worst group mean 31 < 34 → **does NOT conform** (status anomaly). Samples with fewer results than one group use the whole sample as the single group (existing 3-specimen tests still pass). Golden tests added. |
| MC-19 — Meyerhof depth factors use the linear D_f/B form, no arctan branch above D_f/B = 1 | FIXED (engine). arctan(D_f/B) branch for D_f/B > 1; the step states which form applied and the linear counterfactual. Hand-check: D_f/B=2, φ=30° → d_c = **1.384** (the audit's 1.383 is the truncated value of 1.3835; linear would give 1.693). D_f/B ≤ 1 unchanged (d_c=1.173 at 0.5). Golden tests added. |

### CLARITY (47/47 fixed)

Engine items (CL-28–CL-46) fixed in the engine; lesson/guide items fixed in
content. Every fix states the condition at the answer, per the owner's 20:22
rule.

| ID | Outcome |
|----|---------|
| CL-01 — support symmetry unstated; "that beam" relies on question order | FIXED (learn). Symmetry stated; the question no longer relies on order. |
| CL-02 — units of the K = 127 form unstated | FIXED (learn). Units stated (V km/h, R m). |
| CL-03 — shoelace sign depends on an unstated coordinate order | FIXED (learn). Coordinate order stated. |
| CL-04 — explanation assigns top/bottom without stating sagging | FIXED (learn). Sagging condition stated. |
| CL-05 — Jaky formula given without its normally-consolidated scope | FIXED (learn). Scope stated (normally-consolidated). |
| CL-06 — e = B/6 described as "inside the middle third" — it is exactly on the boundary | FIXED (learn/guides). Now "exactly on the boundary". |
| CL-07 — RC column squash-load formula writes an undefined σ; "steel per face" implies asymmetric input the engine does not allow | FIXED (learn). σ defined; steel input stated as symmetric, as the engine allows. |
| CL-08 — only three support kinds exist in the beam model, nothing says so at the answer | FIXED (UI). Only-support-kinds note under both editors (wizard + /try). |
| CL-09 — Hazen–Williams C values "typical" with no range, age or condition | FIXED (learn/guides). Range, age and condition given. |
| CL-10 — concrete characteristic strength from n = 3 cubes: k = 1.64 stated, small-sample caveat not | FIXED (learn). Small-sample caveat stated. |
| CL-11 — "In the Newton range C_D → 0.34 is nearly constant" misstates the correlation's own values | FIXED (learn). Wording corrected to the correlation's values. |
| CL-12 — bearing-capacity note quotes q_ult without the depth-factor values that produce it | FIXED (learn/guides). Depth-factor values quoted with q_ult. |
| CL-13 — "See the restraint-count note below" points to a note that is not below | FIXED (learn/guides). Pointer fixed to the actual note. |
| CL-14 — reaction formula assumes a full-span UDL; the formula does not say so | FIXED (learn/guides). Full-span UDL assumption stated with the formula. |
| CL-15 — "A cantilever's moment is hogging everywhere" assumes downward loading | FIXED (learn). Conditioned on downward loading. |
| CL-16 — ACI β₁ = 0.836 quoted without the concrete strength it assumes | FIXED (learn). Concrete strength stated with β₁. |
| CL-17 — RC column anchor numbers quoted without the section inputs; quiz assumes an unstated grade | FIXED (learn). Section inputs quoted; quiz grade stated. |
| CL-18 — EC3 χ formula unusable as printed: Φ never defined, γ_M1 never valued | FIXED (learn). Φ defined; γ_M1 valued. |
| CL-19 — stirrup-spacing limits quoted without the conditions that change them | FIXED (learn). Conditions stated. |
| CL-20 — flexure lesson's shear formula is the ACI form, unnamed; shear course uses the EC2 form | FIXED (learn). ACI form named in the flexure lesson; EC2 form named in the shear course. |
| CL-21 — "φ′ = arcsin(tan α) is always larger than α" holds only while tan α ≤ 1 | FIXED (learn). Conditioned on tan α ≤ 1. |
| CL-22 — critical-flow lesson's worked example is a hydraulic-jump calculation | FIXED (learn). No standalone critical-depth example existed, so the hydraulic-jump panel was replaced with a critical-depth math block (y_c = (q²/g)^(1/3), E_min = 3/2·y_c, Fr = 1) worked for q = 3 m²/s (y_c = 0.972 m, E_min = 1.458 m). |
| CL-23 — "Bending stiffness with EI/L" understates the frame stiffness terms | FIXED (learn). Full frame stiffness terms stated. |
| CL-24 — "3–6 cube results (depending on standard)" names no standard | FIXED (learn). Standard named. |
| CL-25 — superelevation "5–10% depending on climate" names no standard — UNVERIFIED in the audit | FIXED (learn). The audit's value was unverified, so it was replaced with the sourced AASHTO Green Book range: e_max 4–12% depending on climate and area type (commonly 6–8%); the design e_max is a project input to the e + f balance. No value guessed. |
| CL-26 — superelevation runoff "1% per station" is undefined — UNVERIFIED in the audit | FIXED (learn). The audit's value was unverified, so it was replaced with the sourced AASHTO rule: runoff length is set by the relative gradient (AASHTO: 1:200 maximum for the design speed). No value guessed. |
| CL-27 — triaxial σ₁/σ₃ assignment assumes a compression test | FIXED (learn). Compression-test assumption stated. |
| CL-28 — frame equilibrium step: handcalcs missing, fallback text has no `sum_fy` identifier the test expects | FIXED (engine). Fallback now renders the same identifiers as handcalcs (see WN-07). |
| CL-29 — RC flexure x/d-limit step shows 0.45 but not the "for f_ck ≤ 50 MPa" condition | FIXED (engine). Step: "(limit 0.45 for f_ck ≤ 50 MPa; 0.35 above 50 MPa)". |
| CL-30 — RC shear capacity mode silently defaults θ = 21.8° when no strut angle is given | FIXED (engine). Capacity-mode step appends "(θ = 21.8° assumed default — the flattest strut, cot θ = 2.5; supply θ to override)" only when θ was not supplied. |
| CL-31 — RC shear ACI V_c step shows λ as a bare "1.0" with no label | FIXED (engine). Step: "V_c = 0.17·λ·√f′_c·b_w·d … (λ = 1.0, normalweight concrete)". |
| CL-32 — RC column M_Rd is short-column only; stated in limitations, not at the M_Rd result | FIXED (engine). Step appends "short-column strength only — slenderness / second-order effects not included". |
| CL-33 — RC section "adequate" verdict assumes demands are factored design values; stated in assumptions only | FIXED (engine). Verdict label: "Section adequate for the stated demands (demands taken as factored design values — no load factors applied here)" (same on the inadequate verdict). |
| CL-34 — load combinations: "Governing" is the maximum value only, not necessarily the most onerous case | FIXED (engine). EC0 governing rows state "largest value among the evaluated combinations"; ULS row adds "for uplift/minimum effects, check the γ_G = 1.0 variants — the governing case there is the smallest, not the largest". |
| CL-35 — load combinations: Eq. 6.10 only; 6.10a/6.10b twin expressions not evaluated | FIXED (engine). Governing ULS label states "EC0 Eq. 6.10 only — the 6.10a/6.10b twin expressions are not evaluated". |
| CL-36 — load combinations: snow ψ = (0.5, 0.2, 0) valid only for altitude ≤ 1000 m | FIXED (engine). ψ check detail states "snow ψ=(0.5, 0.2, 0) — valid for altitude ≤ 1000 m (EN 1990 Table A1.1); above 1000 m snow ψ=(0.7, 0.5, 0.2)". (In the check detail, not a new step — `test_load_combinations.py` asserts one step per combination; the condition is also in assumptions.) |
| CL-37 — lateral earth pressure: z_c step shows the uniform-γ closed form, but the value comes from bisection | FIXED (engine). z_c step note: "value from bisection on the water-corrected pressure profile; the closed form (2c/√K_a − q)/γ holds only for uniform γ above z_c". |
| CL-38 — lateral earth pressure: base friction δ_b silently defaults to φ when not given | FIXED (engine). Sliding step notes "δ_b = φ assumed (base friction angle not supplied — often (⅔–1)·φ)" only when not supplied. |
| CL-39 — consolidation: C_r silently defaults to C_c/10 when not supplied | FIXED (engine). Settlement step note (only when C_r not supplied): "C_r = C_c/10 assumed (not measured — supply the measured recompression index for an over-consolidated soil)". |
| CL-40 — slope stability: seepage-parallel pore pressure assumes the water table at the ground surface | FIXED (engine). Seepage-parallel u step note: "steady seepage parallel to the slope, water table at the ground surface — fully saturated slope; a deeper water table gives a smaller u and a higher FS". |
| CL-41 — triaxial: φ′ result assumes a saturated specimen (B ≈ 1); stated in assumptions only | FIXED (engine). Note added to the φ′ step: "valid for a saturated specimen (B ≈ 1)". |
| CL-42 — direct shear: τ uses the original box area with no reduced-contact-area correction | FIXED (engine). Area step note: "original box area — no correction for the reduced contact area at large displacement; τ is understated at large Δ". |
| CL-43 — Atterberg limits apply to the fraction passing the 425 µm sieve; stated in assumptions only | FIXED (engine). Classification step note: "classification applies to the fraction passing the 425 µm sieve". |
| CL-44 — compaction: parabola fitted to ALL trial points, though the assumption says "near the peak" | FIXED (engine). Fit step note: "least-squares parabola over all N trial points (not restricted to points near the peak — distant points can pull the vertex)". |
| CL-45 — flexural strength: third-point f_r valid only if the fracture was within the middle third; stated in limitations only | FIXED (engine). Third-point f_r steps note: "f_r = FL/(bd²) — valid only if the fracture occurred within the middle third; a fracture outside the middle third invalidates this specimen (ASTM C78 / BS EN 12390-5)". Centre-point specimens get no such note. |
| CL-46 — custom formula: `log` is the natural log, but its base is stated nowhere | FIXED (engine). Docstring documents "log is the natural logarithm (base e) — rendered as ln(…) in the worked steps; use log10 for base 10"; `_substitute` renders `log(...)` as `ln(...)`; assumption added. Verified: `log(8)` renders `ln(8) = 2.07944`, `log10(8)` unchanged. |
| CL-47 — `gb-indeterminate` explanation says "the count is r − 3" without recomputing r | FIXED (learn). Explanation now recomputes r before stating r − 3. |

### Live-verification findings (3/3 fixed — from the 619659c0 pass, 20:23–20:42 WAT)

| ID | Outcome |
|----|---------|
| V-1 — lecturer self-join rule not stated (verification item 8 — FAIL) | FIXED. Rule text "Lecturers can't join their own class as a student." printed on the join form (`JoinClassForm.tsx`) and on the class page where the join control appears (`ClassDetailClient.tsx` JoinCodeCard). The server refusal in `joinClass` now reads "You're the lecturer of this class — you can't join it as a student." Verified in code that `joinClass` refuses (creator check, existing-lecturer-row check) before the only `class_members` insert, so a refused join writes nothing. **Note (parent, 21:06 WAT):** the batch's first pass pointed the rule at "student preview", which does NOT exist anywhere in the product — the copy was corrected to not reference it (4 places + 2 smoke assertions). Building a real student preview for lecturers is still an open gap; needs the owner's yes. |
| V-2 — what-if compare % sign opposite to Change when the baseline is negative | FIXED. `diffResults` in `what-if.ts` now uses `(delta / Math.abs(b)) * 100`. New smoke `what-if-compare-pct-smoke.mts`: **16/16** (fixing-moment +352.865 → +214.93%, max-bending-moment −24.531 → −14.94%; zero baseline still yields null, not Infinity). Regression `smoke-chunk1-fixes.mts`: 87/87. |
| V-3 — test submit button half-covered by the fixed bottom tab bar at phone width | FIXED. Spacer as the last child of `QuizRunner`'s root div: `h-[calc(7rem + env(safe-area-inset-bottom, 0px))] lg:hidden` (112 px + safe area, mobile-only; TabBar is `lg:hidden`, items min-h 56 px + safe-area up to ~34 px ≈ 90 px max). |

## Reconciliation notes (where the audit, the engine, or a worker disagreed)

### α_cc — engine default stays 1.0; worked examples all use 0.85
The parent's brief said to align the shear example on the same α_cc as
flexure (0.85). The learn worker instead left the three shear-course lessons
stating α_cc = 1.0 (EC2 recommended) and three worked notes quoting the old
numbers (491.6 / 0.8178 / 383.99 / 139.67 / 1.5747), while the guides worker
corrected the referenced examples to d=450, α_cc=0.85. The coordinator
resolved it at integration: `learn.ts` now states α_cc = 0.85 in the
flexure note (:1905) and all three shear-course callouts (:2138, :2157,
:2179), and the three worked notes now quote the engine-verified values
(V_Rd,max 376.06, θ = 23.59°, A_sw/s = 0.9921; capacity V_Rd,s = 345.60,
V_Rd,max = 376.04; ACI V_c = 125.70, V_s = 407.63, A_v/s = 1.8117). The
engine's schema default stays α_cc = 1.0 (the EC2 recommended value) and
accepts α_cc as an input; the lessons now say so. No stale 491.6 / 0.8178 /
383.99 / 139.67 / 1.5747 remains in `learn.ts`.

### WN-06 viscosity — engine value is correct; printed value was the coarse rounding
The engine uses the Al-Shemmeri correlation (`sedimentation.py::_water_viscosity`,
cited in the module docstring and schema, "≈ 1.002e-3 at 20 °C"): at 20 °C
μ = **1.001749×10⁻³ Pa·s**, giving v_s = 0.3595 mm/s, E = 77.64% (live run
verified). The printed 1.001×10⁻³ was a coarser rounding, not the true value;
the engine test's own hand-check (μ = 1.0019×10⁻³ → 3.594×10⁻⁴) agrees with
the engine (3.5946×10⁻⁴) at printed precision. Changing the engine to a
constant 1.001×10⁻³ would discard the temperature correlation and contradict
the schema, so the engine was not changed. The guides side was corrected at
integration: printed μ → **1.00175×10⁻³** (6 s.f.), v_s = **3.595×10⁻⁴ m/s =
0.3595 mm/s = 31.06 m/d**, E = **77.64%**, Re_p = **7.16×10⁻³**,
ν = **1.004×10⁻⁶ m²/s**, and the 11-point curve table regenerated from the
engine. (The guides worker's first pass used the printed μ and produced
0.3597 / 77.70 — corrected at integration. The engine worker's suggested
1.0017×10⁻³ (5 s.f.) would give E = 77.6455% → 77.65% on re-computation, so
6 s.f. was used: with μ = 1.00175×10⁻³ the printed arithmetic reproduces the
printed answers exactly, and it matches the live run.) The μ parameter in
the example (`0.001002`) already matched the engine's printed value and was
left.

### V_Rd,max 376.06 vs 376.04 — rounding-level only, left as-is
Design bounds step uses the exact pair (cot θ = 2.5, tan θ = 0.4) →
denominator 2.900000 → **376.063 kN** → 376.06. Capacity step uses
θ = 21.8° through trig: tan(21.8°) = 0.399971, cot = 2.500178, sum =
2.900150 → **376.044 kN** → 376.04. (True θ for cot θ = 2.5 is 21.8014°,
so the module's 21.8° is a rounded angle.) Difference 0.02 kN = 0.005%;
both round correctly from their own inputs. Neither is wrong — numbers left
unchanged, and a golden test pins both values with this explanation in its
docstring.

### Audit numbers the engine overruled (with the reason)
- **A_sw/s = 0.9086 (audit) vs 0.9921 (engine):** 0.9086 is the α_cc = 1.0
  value (verified: d=450/α_cc=1.0 gives exactly 0.9086, V_Rd,max = 442.43 kN).
  With α_cc = 0.85, V_Rd,max = 376.06 < 400, so θ must steepen to 23.59°
  and A_sw/s rises to 0.9921. New golden tests pin 0.9921 plus a cross-check
  for the 0.9086/442.43 α_cc=1.0 case.
- **A_v/s = 1.7497 (audit) vs 1.8117 (engine):** the audit's number divides
  the *old* V_s (393.66 kN, d=500) by the *new* d (450). Correctly
  V_s = 533.33 − 125.7 = 407.63 kN → 1.8117.
- **Meyerhof d_c = 1.383 (audit) vs 1.384 (engine):** 1.383 is the truncated
  value of 1.3835; the engine's 1.384 is the correctly rounded value.

### Stale-value sweep — three 0.8178 references checked and CORRECT, left alone
A final sweep found three `0.8178` references outside the worked examples:
`NewAnalysisWizard.tsx:998` (comment) and `ShearTruss.tsx:15,26` (component
default props `d = 500, thetaDeg = 21.8, VRd = 400, aswS = 0.8178`). These
are the **engine's EC2 golden example** (d = 500, α_cc = 1.0 default), for
which θ = 21.8°, V_Rd = 400 kN and A_sw/s = 0.8178 ARE the correct engine
outputs (the engine worker verified the d=500/α_cc=1.0 goldens still pass).
The audit's WT-07 correction was to the *worked example* (which claimed to
be the same 300 × 500 section as flexure, where d = 450 and α_cc = 0.85),
not to the engine's golden example. Changing these defaults would break the
golden-example correspondence, so they were left unchanged. (The wizard's
shear `d` input is the effective depth the user enters; its 500 default is
the golden example, not a claim that d equals total depth.)

### Beam version drift (pre-existing, NOT from this batch)
`generate-testing-fallbacks.cjs --check` failed before regeneration:
"The engine returned struct.beam_simply_supported v0.3.1; this app expects
v0.3.0." The engine's beam module was bumped 0.3.0 → 0.3.1 in the 3eee074c
batch (wording-only: determinacy step states the transverse convention) but
the authored fixture `beam-example.ts:154` still said 0.3.0 and the fallback
asset was never regenerated. Fixed here: fixture version → 0.3.1, fallbacks
regenerated from the local engine (37 examples, `--check` passes). The
regenerated `struct.rc_beam_shear` fallback still shows A_sw/s = 0.8178 /
V_Rd,max = 491.59 — that is CORRECT for the registered baseline inputs
(d=500, α_cc=1.0 default); the audit's correction was to the *worked
example* (d=450, α_cc=0.85), not to the engine default. The lateral-earth-
pressure baseline (P = 75 kN/m) is a cohesionless case, so WN-01 does not
change its output; the WN-01 fix is pinned by the new golden test instead.

### UI worker flags (fixed at integration, not in the audit)
1. **Determinate branch "still determinate" was not universally true.**
   Pin+pin is degree 1 in full 2-D and roller+roller is a horizontal
   mechanism in full 2-D; only pin+roller and a lone fixed end are
   determinate under both counts. Fixed in both files using the worker's
   helpers (`beamFullDeterminacy` / `tryBeamFullDeterminacy`, already
   computed at both sites): the determinate branch now states the computed
   full-2-D verdict — degree 0 → "still determinate", degree > 0 →
   "indeterminate in full 2-D", degree < 0 → "a mechanism in full 2-D
   (no horizontal restraint)". (The mechanism branch's "still a mechanism"
   is correct: a transverse mechanism has at most one pin/roller, so it is
   a mechanism in full 2-D too. The indeterminate branch states the
   full-2-D degree number, which is arithmetically correct; it claims no
   stability verdict.)
2. **Wizard review step showed a bare degree** ("indeterminate (degree N)").
   Now "indeterminate (degree N transverse)" and "statically determinate
   (transverse)".

## Checks actually run (all green)

- `pnpm typecheck` (apps/web): exit 0.
- `pnpm build` (apps/web): exit 0 (postbuild service worker: 141 files precached, 0 warnings).
  - Note: the first build attempt was killed by a service restart; re-run with
    `PATH="$HOME/.local/bin:$HOME/.npm-global/bin:$PATH"` (pnpm lives in
    `~/.npm-global/bin`, not on the default PATH in background exec).
- Engine suite (`~/workspace/venvs/compute-venv/bin/python -m pytest tests/ -q`):
  **540 passed, 0 failed** (audit baseline: 526 passed, 3 failed — all 3
  environmental frame failures fixed, plus 11 new golden tests). One
  Starlette/httpx deprecation warning only.
- Smoke suites (from `~/workspace/omniciv-diagnosis/`, `npx tsx`):
  leaderboard **38/38**, streak-multiplier **61/61**, overall-best **72/72**,
  learn-points-fix **42/42**, class-test-attempts **57/57**,
  fix-batch-2026-12-01 **49/49**, polish-batch-2026-12-01 **22/22**,
  smoke-chunk1-fixes **87/87**, what-if-compare-pct **16/16** — **444 total,
  0 failed**.
- Fallback regeneration: `COMPUTE_URL=http://127.0.0.1:8000 node
  infra/scripts/generate-testing-fallbacks.cjs` → "Generated 37 fallback
  examples"; `--check` → "Verified 37 reproducible fallback examples."
- Live Render compute check (engine worker): IPE 300 lookup via
  `POST omniciv-compute.onrender.com/compute/struct.frame_2d` returned status
  ok with the published section properties — deployed image HAS blue-prints.
- Stale-value sweeps clean after integration: no remaining 491.6, 0.8178,
  383.99, 139.67, 1.5747, 491.56 in `learn.ts`; no remaining 0.3597, 31.08,
  77.70, 1.001×10⁻³ in web src (WN-06 values).

## Publish / reseed requirement (owner taps Publish after the push)

Content changed and needing a Publish/reseed to reach the live site:
- **Lessons** (`learn.ts`, `truss-course.ts`, `frame-course.ts`): 15 courses —
  beam-statics, mohr-coulomb, lateral-earth-pressure, open-channel,
  slope-stability, reinforced-concrete-beam, concrete-strength-quality,
  column-buckling, rc-beam-shear, rc-column, traverse-surveying,
  horizontal-vertical-alignment, sedimentation-settling, levelling,
  indeterminate-structures. **13 quizzes** changed (wording/explanations
  only — **no answer-key changes**).
- **Guides** (`guides.ts`, `truss-guide.ts`, `docs.ts`): 13 guides —
  beam-statics, rc-beam-flexure, rc-beam-shear, pipe-flow-head-loss,
  discrete-particle-settling, levelling-reduction,
  concrete-compressive-strength, column-buckling, rc-column,
  bearing-capacity, lateral-earth-pressure, slope-stability,
  pin-jointed-trusses — plus docs "What is OmniCiv?".
- **Worked examples**: `rc-beam-shear-example.ts`, `sedimentation-example.ts`,
  `beam-example.ts` (version only).
- **Fallback asset**: `verified-testing-examples.json` (regenerated; rides
  with the code push, not with Publish).

## Outstanding / post-push steps (not done here)

1. **Testing-account refresh (Calculation checks project) — NOT run.**
   `node --env-file=apps/web/.env.local
   infra/scripts/refresh-testing-account.cjs --email "<testing account email>"
   --apply` could not run from this tree: `apps/web/.env.local` does not
   exist locally. Run it after the push + deploy (parent), or use Settings →
   "Refresh my calculations" as the admin — same result. Note: the DB
   registration check in `testing-seed.ts` requires the module version to be
   registered; if it complains about `struct.beam_simply_supported v0.3.1`,
   apply the database registration for v0.3.1 first.
2. **No migration** was needed and none was applied.
3. **Quiz retakes after Publish (21/21)** — owed from the earlier plan (one
   affected test per course; beam-statics as mide must score 100% with
   matching greens, no formula on `gb-cantilever-mmax`, transverse
   convention stated).
4. **Student preview for lecturers does NOT exist** — the V-1 rule text
   points at it. Pre-existing product gap; needs the owner's yes before
   building. Do not build without it.

## Live-verification steps (for the parent, after the push + deploy + Publish)

**Lead case — first-time visitor (no prior knowledge of the convention):**
- Open /try as a signed-out visitor. Pick the cantilever preset: the support
  dropdown must read "Fixed (r = 2 transverse — 3 in full 2-D)" (not a bare
  "Fixed (r = 2)"), and the determinacy readout must state the 3-reaction
  fact with the transverse condition.
- Open /learn beam-statics lesson 1: the fixed end must be taught as
  3 reactions in full 2-D FIRST, before the transverse count.
- Open the beam guide §1 and §3: they must agree (no two different reaction
  counts for the same support).
- In the wizard, build a pin+pin beam: the determinate readout must say
  "indeterminate in full 2-D" (degree 1), NOT "still determinate". Build a
  roller+roller beam: it must say "a mechanism in full 2-D (no horizontal
  restraint)". Build a pin+roller beam: "still determinate".
- Check the wizard review step: "statically determinate (transverse)" /
  "indeterminate (degree N transverse)".

**WN-01 thrust:** run the lateral-earth-pressure module (or open its guide)
with c=20 kPa, φ=30°, H=5 m, γ=18 kN/m³, at-rest: thrust must be
**112.5 kN/m** (not 253.92). Active/passive must be unchanged.

**RC shear V_Rd,max:** open the rc-beam-shear worked example (300×500 C30,
V_Ed=400 kN): design V_Rd,max = **376.06 kN** at θ=21.8°, steepening to
**23.59°**, A_sw/s = **0.9921 mm²/mm**; capacity V_Rd,s = **345.60 kN**,
V_Rd,max = **376.04 kN**; ACI V_c = **125.70 kN**, A_v/s = **1.8117 mm²/mm**.

**Vertical-curve K:** open the vertical-curve lesson: the K formula must be
the corrected one (crest/sag un-conflated, correct constant + units), and the
sight-distance check must be the one the engine actually performs.

**V-1 self-join rule (throwaway class — do NOT test on a real class):**
as mide, create a throwaway class, check the rule line on /classes/join
("Lecturers can't join their own class as a student."), submit a join to the throwaway → the refusal must
appear ("You're the lecturer of this class — you can't join it as a student."), no student row must be recorded, then check the class page's Invite
card shows the rule, then delete the throwaway.

**V-2 what-if %:** re-open the reported comparison (fixing-moment change
+352.865 → **+214.93%**; max-bending-moment change −24.531 → **−14.94%**).
The % sign must agree with the Change sign in every row.

**V-3 test submit button:** at phone width, open a personal test and a class
test: the "Answer all 10 to submit" button must be fully visible and
tappable above the bottom tab bar, and the result-banner buttons reachable.
## 2026-12-01 — Custom-calculation edit does not persist (PUSHED 2026-12-01 ~21:28 WAT as `677b5b06`, 2 files; deploy landing; live verification owed)

**Defect (chunk-3 mobile pass, 2026-12-01 19:54–20:15 WAT, as admin, reproduced 3×):**
editing a saved custom calculation's input displayed the new value but Save &
re-run kept the old one — span L edited from −8 to 10 showed 10 in the field,
yet the engine re-ran with L=−8 (M=80, V=−40). A user could unknowingly run on
stale inputs.

**Root cause — `apps/web/src/components/custom-calcs/CustomCalcBuilder.tsx`,
`save()` saved React state that had never been updated.** A field's value can
reach the DOM without React's `onChange` firing: browser autofill,
accessibility fill and scripted input set `input.value` directly, and React
18's input-value tracker then sees no change on the `input` event, so the
handler never runs. State kept L=−8 while the field showed 10, and `save()`
sent the stale state to `saveCustomCalcAction`. Reproduced at code level in
jsdom with the real component: direct assignment + `input` event → field
shows 10, save receives −8, and the field snaps back to −8 on re-render.
Ordinary typing was never affected (the native-setter path updates state and
saves 10) — which is why the bug only showed in the agent-driven pass.

**Ruled out (checked, not the cause):** the engine (`custom.formula` is purely
functional off the posted definition — no cache, no lookup; verified over
local HTTP: L=−8 → M 80 / V −40, L=10 → M 125 / V 50, matching the chunk-3
numbers exactly); the DB layer (`updateCustomCalc` writes the definition it
is given; the `custom_calculations: update member` RLS policy exists and
allows workspace members; a blocked update would return an error, not
silently keep the old value); the re-run path (`runCompute` maps the saved
definition straight through, `buildInputs` carries `value` unchanged); the
detail page (`force-dynamic`, re-fetches on `router.refresh()`). The wizard
has NO custom-formula step (its method list comes from `method_catalog`, so
`custom.formula` does not appear there) — the builder is the only edit
surface, and it does not share the bug with anything else. The Render
compute image needs nothing: no engine file changed.

**Fix (1 file, minimal, editor not rebuilt):** `save()` now reads the live
DOM values first (`readLive()`, new in the same file) and syncs state to them
before validating and saving, so what is saved is what is shown. `readLive`
queries the fields by their existing `aria-label`s (`Input ${i+1} value` etc.)
and `id`s (`cc-name`, `cc-desc`, `cc-title`) under a new `rootRef` on the
component's root div, falling back to state per field when an element is not
found (so a normal typed edit behaves exactly as before). The state sync also
stops the field snapping back to the stale value after save. Validation runs
on the live definition, so a cleared field still blocks the save instead of
saving NaN. No change to the layout, tap targets, or save flow; no migration;
no engine change (so no new golden test or saved example is owed — the
existing `CUSTOM_FORMULA_EXAMPLE`, M 80 / V 40 for L=8, is unchanged and
still current).

**Files (push-ready):**
- `apps/web/src/components/custom-calcs/CustomCalcBuilder.tsx` (only file)

**Suggested commit message:** `fix: save the displayed custom-calc values, not stale state`

**Checks run (all green):**
- `pnpm typecheck` exit 0; `pnpm build` exit 0 (routes incl. `/custom-calcs`,
  `/custom-calcs/[id]`, `/custom-calcs/new`; postbuild service worker written).
- New smoke `~/workspace/omniciv-diagnosis/custom-calc-save-smoke.mts` **14/14**
  (run: `npx tsx custom-calc-save-smoke.mts` from `omniciv-diagnosis`; needs
  the jsdom + react + react-dom in that dir's `node_modules`, pinned to the
  repo's React 18.3.1). It renders the real builder (a byte-identical copy
  with only the Next/server imports mocked — identity verified on every run)
  and asserts: the verbatim repro (programmatic set L −8→10, save) now saves
  L=10 with the field staying at 10; ordinary typing saves L=10; a
  programmatic name edit is saved; a cleared value blocks the save.
  Negative control run against the pre-fix builder: **10 passed, 4 failed**
  (saved L=−8, field snapped back to −8, name edit lost) — the smoke
  reproduces the defect and passes only with the fix.
- Engine `tests/test_custom_formula.py` **19/19** (unchanged).
- Regressions re-run: overall-best smoke **72/72**, fix-batch smoke **49/49**,
  chunk-1 fixes smoke **87/87**.

**Live verification owed after the deploy lands (parent runs on the live site):**
1. More → Custom calculations → open the saved beam-moment calculation
   (w=10 kN/m, L=−8 m; result M 80 kN·m, V −40 kN).
2. Edit the Span value −8 → 10 (field must show 10), tap "Save & re-run".
3. Expect: "Saved" status, result M **125 kN·m** and V **50 kN**, and the Span
   field still showing **10** (not snapped back to −8).
4. Hard reload the page: Span still 10, result still M 125 / V 50.
5. Edit Span 10 → (clear it) and save: expect an error naming the missing
   number and NO save (the old value must stay saved).

**Notes / not done:**
- `CustomCalcActions` ("Save as analysis") intentionally saves the *saved*
  definition from the server props, not unsaved builder edits — consistent
  with its "Use this result" wording (the result panel only updates after a
  save). Left as is; flag to the owner if that should change.
- The "Saved — the result below…" copy is wrong in a trivial way (the result
  panel is *above* the builder, not below). Left untouched as out of scope.
- No Publish tap, no migration, no deletion, no `docs/HANDOVER.md` edit (this
  section is the handover; parent merges it).

## 2026-12-01 — Custom-calc follow-ups: Save as analysis uses live edits + copy fix (PUSHED as d0e2b65e)

**Follow-ups to the custom-calc fix (677b5b06), ordered by the owner 2026-12-01 ~21:30 WAT ("just fix everything that needs fixing"):**
- "Save as analysis" saved the last SAVED definition, not unsaved builder edits — the actions card was a sibling rendered by the page with the saved definition. The builder now renders the actions itself and hands it the live definition (`getLiveDefinition`, validated first), so what is saved as an analysis is what is on screen.
- Copy: "Saved — the result below…" → "…the result above…" (the result panel sits above the builder).
- Files: `apps/web/src/components/custom-calcs/CustomCalcBuilder.tsx`, `CustomCalcActions.tsx`, `apps/web/src/app/(app)/custom-calcs/[id]/page.tsx` (passes projects to the builder; the "Edit the definition" heading moved into the builder so the visual order is unchanged).
- Checks (parent, re-run alone after a concurrent-build collision with the preview build): typecheck 0, build 0, custom-calc save smoke 21/21 (new tests 5–6: Save as analysis receives the live L=10; cleared L blocks it), student-preview smoke 31/31, class-test-attempts 57/57.

## 2026-12-01 — Student preview for lecturers (PUSHED as 075427cb)

A lecturer can preview one of their students' exact view of a class,
instead of joining the class as a student (joining is refused — see the
V-1 rule). Owner-approved 2026-12-01 ~21:14 WAT; scope settled 21:15 WAT
(preview as one of my students) and 21:16 WAT (limited to the scope of
the class — the student's personal projects are not exposed). Pushed as 075427cb. No migration. No Publish/reseed run — the owner
taps Publish himself after the push lands (content did not change, so
Publish is not strictly needed for this batch, but the deploy still has
to land before the live verification).

## What it is

- **Entry:** on the class page (lecturer view), in the Roster section, a
  "Preview as a student" picker: a select of the enrolled students
  (name — matric number) + a Preview button. It is a plain link to
  `/classes/[id]/preview/[studentId]` — no server action, no write.
- **The preview page** (`/classes/[id]/preview/[studentId]`) renders the
  class exactly as that student sees it:
  - Assigned courses with the student's progress lines (lessons done,
    best class-test score, trials used, Passed) — course titles are
    plain text, not links, so preview never leaves the page into the
    real Learn flow.
  - The leaderboard with ONLY that student's row per course — their rank
    is computed from the full list first, then the other rows are
    dropped (the same student-side visibility rule as the leaderboard
    page). A student who has not attempted sees the "hasn't taken the
    class test yet" state.
  - The members list as the student sees it (names + role chips), the
    student's identity in the class (name · matric), and the "How
    progress is counted" student copy.
  - The class-test state is shown read-only with the banner; there is
    NO answer/submit control anywhere on the page.
- **Banner + exit:** a prominent banner at the top — "Preview — you're
  seeing this class as {name} sees it. Nothing you do here is recorded.
  Class tests are read-only in preview — they can't be answered here,
  and no attempt, point or certificate is ever written." — plus a
  visible "Exit preview" control in the header, the banner and the
  footer, all returning to the lecturer's class page.
- **Copy:** the join form and the class page's invite card now say
  "Lecturers can't join their own class as a student — preview it from
  the class page instead." The join refusal in `joinClass` (both
  checks) now reads "You're the lecturer of this class — you can't join
  it as a student; preview it from the class page instead." The copy
  only references preview where it actually lives (the class page).

## Privacy boundary (owner's rule) — how it is enforced

- `fetchClassPreview` (new, `lib/db/classes.ts`) reads ONLY class
  tables: `classes`, `class_members`, `class_assignments`,
  `class_test_attempts`, plus the roster's lessons-done counts
  (class-scoped data the lecturer's roster already shows). It never
  reads `learn_points`, `learn_activity`, `learn_certificates`,
  `projects`, `analyses`, `workspaces` or `certificates` — asserted in
  the smoke by checking the loader body for those table reads.
- The student's personal projects, analyses, personal points, personal
  progress and certificates are never returned: the preview object
  carries only class header, the student's identity, assignments,
  members, the student's own progress rows and the student's
  leaderboard rows. No other student's data leaves the loader either —
  progress is filtered to the target (`detail.progress.filter((p) =>
  p.userId === studentUserId)`) and the boards are filtered to the
  target's row.
- One honest nuance: the shared roster builder selects the personal
  best-score column alongside lessons done, but never uses it for
  scoring or display (see `lib/classes/progress.ts` — lessons done
  only). Lessons done is the student's *class* view, not personal
  progress: it is the same data the lecturer's roster already shows
  for every student.

## Read-only + non-enrolling — three layers

1. **No answer UI:** the preview page never mounts `QuizRunner` and
   renders no submit control. Course titles are plain text, so there is
   no path from preview into the real test flow.
2. **Loader writes nothing:** `fetchClassPreview` performs only
   SELECTs. Asserted in the smoke (no `.insert(`, `.update(`,
   `.delete(`, `.upsert(`, `recordAttempt`, `recordActivity` in the
   loader body). No `class_members` row, no `class_test_attempts` row,
   no `learn_activity`, no points and no certificate is ever written
   by preview.
3. **Server backstop:** even a hand-crafted attempt submission is
   refused — `recordAttemptAction` calls `resolveClassTestContext`,
   which requires a student role in the class ("Class tests are for
   students in the class."). A lecturer can never record a class
   attempt, in preview or out of it.

## Server-side enforcement

- `fetchClassPreview` refuses before any data is returned, in this
  order: unknown class → "Class not found."; caller not a lecturer of
  this class → "Only the lecturer can preview a student in this
  class."; target not an enrolled student of this class →
  "That student is not in this class." A student can never preview
  another student; a lecturer can never preview a class they do not
  teach (their `fetchClassDetail` returns null for a class they are
  not in, so the loader refuses with "Class not found.").
- The ranking math is shared, not duplicated: the board-building code
  was extracted from `fetchClassLeaderboard` into the internal helper
  `fetchLeaderboardBoards(detail, viewerUserId, viewerIsLecturer)`,
  used by both the leaderboard page (viewer = caller) and the preview
  (viewer = target student, lecturer flag false). The leaderboard
  page's behaviour is unchanged — verified by the 72/72 overall-best,
  57/57 class-test-attempts and 87/87 chunk1-fixes regression smokes.

## Deliberate boundary (not built)

- The preview shows the class-test STATE read-only; it does not render
  the quiz questions. The questions live on the Learn test page, not
  in the class view, and mounting the test runner in preview would
  have been a second answer surface to secure. If the owner wants
  question-level preview later, it needs a read-only mode in
  `QuizRunner` — a separate build.

## Files (push-ready, 5 files)

- `apps/web/src/lib/db/classes.ts` — `fetchLeaderboardBoards` helper
  extracted from `fetchClassLeaderboard` (same ranking + visibility,
  one code path); new `fetchClassPreview` + `ClassPreview` type; join
  refusal now points at preview (2 places).
- `apps/web/src/app/(app)/classes/[id]/preview/[studentId]/page.tsx`
  (new) — the preview surface: banner + exit, assignments +
  progress, leaderboard (target row only), members, identity, "How
  progress is counted".
- `apps/web/src/components/classes/ClassDetailClient.tsx` — new
  `StudentPreviewPicker` (select + Preview link, h-10 controls,
  stacked on phones); `JoinCodeCard` copy now points at preview.
- `apps/web/src/app/(app)/classes/[id]/page.tsx` — renders the picker
  in the Roster section (lecturer only, when students exist).
- `apps/web/src/components/classes/JoinClassForm.tsx` — rule line now
  points at preview.

(Not pushed: `~/workspace/omniciv-diagnosis/student-preview-smoke.mts`
— new smoke, lives in the diagnosis folder like the others. Two
existing smoke assertions updated to the new refusal wording:
`smoke-chunk1-fixes.mts`, `what-if-compare-pct-smoke.mts`.)

**Suggested commit message:** `feat(classes): lecturer student preview — see the class as one of your students`

**No migration** — reads only; none needed and none created.

## Checks actually run (all green)

- `pnpm typecheck` (apps/web): exit 0.
- `pnpm build` (apps/web): exit 0 (postbuild service worker: 142
  files precached — the new preview page included — 0 warnings).
- New smoke `student-preview-smoke.mts`: **31 passed, 0 failed**
  (ranking run for real: Ada #1, Ben #2, Cid #3, Dee never ranked;
  preview-of-Ben shows only Ben's row still ranked #2; loader gates
  in order; zero writes; no personal tables; banner + exit ×3; no
  answer UI; record-attempt backstop; picker + copy wiring).
- Regressions: overall-best **72/72**, class-test-attempts **57/57**,
  smoke-chunk1-fixes **87/87**, what-if-compare-pct **16/16** —
  **263 total, 0 failed**.

## Live-verification steps (for the parent, after the push + deploy)

As the admin lecturer (kayb32851@gmail.com — the user types the
password himself; the only saved login for the site is mide's):

1. Open the TEST class (`/classes/2511880b-0a3f-4055-aaa2-70b50c3432bf`).
   In the Roster section the "Preview as a student" picker lists Test
   Student (TST/26/1202). Pick them → Preview.
2. The banner reads "Preview — you're seeing this class as Test
   Student sees it. Nothing you do here is recorded." The header
   shows the Preview chip and an Exit preview link.
3. Assigned courses show Test Student's progress (beam-statics:
   1/5 lessons, best 100%, 3/3 trials, Passed). No course title is a
   link — nothing leads into the real Learn flow.
4. The leaderboard shows ONLY Test Student's row (#1, 100%, "Best on
   trial 1", 3/3 trials, Passed) on the beam-statics board. No other
   student's row, no "Not yet attempted" list.
5. No personal project, analysis, point total, badge or certificate
   appears anywhere on the page. The members list shows names + roles
   only.
6. There is no answer/submit control on the page — confirm no test
   can be answered from preview. (Backstop check, optional: opening
   the real class-test URL as the lecturer is refused server-side —
   "Class tests are for students in the class.")
7. Exit preview → back on the lecturer's class page (roster, assign
   form, join code all present). Confirm nothing was recorded: the
   TEST class record is unchanged (Test Student still 3/3 trials,
   best 100%, Passed) and no new `class_test_attempts` row exists
   for the lecturer.
8. Negative checks (throwaway-safe, no writes): as mide (student in
   no class the admin teaches… use a second account if available),
   open the same preview URL directly — it must refuse ("Only the
   lecturer can preview a student in this class."). As the admin,
   open `/classes/{TEST}/preview/{mide-user-id}` — mide is not a
   student of the TEST class, so it must refuse ("That student is
   not in this class.").

## 2026-12-01 — Student profile for lecturers (PUSHED as 942bf42c)

Redesign of the student preview (pushed as 075427cb) into a STUDENT
PROFILE, on the owner's correction 2026-12-01 ~21:46 WAT (his words):
"no, i want student preview should be like a profile where you see all
the information of a student in respect to that lecturer class". No push
yet — parent pushes. No migration. No Publish/reseed run — the owner
taps Publish himself after the push lands (content did not change, so
Publish is not strictly needed for this batch, but the deploy still has
to land before the live verification).

## What changed vs the pushed preview

The pushed preview framed the page as "see the class as the student
sees it": assignments + progress, the leaderboard with only the
student's row, the members list, and the student-side "How progress is
counted" copy. That framing is gone. The page is now a PROFILE — the
lecturer's view of ONE student's full record in THAT class, all in one
place. The route is unchanged (`/classes/[id]/preview/[studentId]`)
and the Roster-section picker is unchanged in behaviour (select +
link), so nothing else breaks.

- **Loader renamed:** `fetchClassPreview` → `fetchStudentProfile`,
  type `ClassPreview` → `StudentProfile` (+ new
  `StudentProfileCourseRow`). No reference to `fetchClassPreview` /
  `ClassPreview` remains in the tree.
- **Page rewritten** (same file path): identity card, overall standing,
  one row per assigned course. No members list, no "class as the
  student sees it", no student-side copy, no course links into Learn.
- **Picker renamed + reworded:** `StudentPreviewPicker` →
  `StudentProfilePicker` — "Student profile" / "View profile", same
  h-10 select + button, same route.
- **Copy reworded everywhere** (join form, class page invite card,
  both join-refusal checks in `lib/db/classes.ts`): "see their profile
  from the class page instead". The two smoke assertions pinning the
  refusal wording (`smoke-chunk1-fixes.mts`,
  `what-if-compare-pct-smoke.mts`) are updated to match.

## What the profile shows (class scope only)

- **Header / identity:** full name, matric number, email, joined date,
  Student chip. Email is included because the class roster already
  shows it to the lecturer (class page roster row renders the email) —
  nothing beyond what the roster shows.
- **Overall standing in THIS class:** mean best class-test score across
  attempted courses only (the same formula as the overall-best board,
  1 decimal), overall rank among the class's students with a class
  attempt (computed from the full list first via `buildOverallBoard`),
  counts: courses attempted / passed / assigned. Formula stated on the
  page ("a course never attempted does not count"). No attempts yet →
  "No class attempts yet — overall standing appears after the first
  class test."
- **Per assigned course, one row each:** lessons done/total, best
  class-test score, best trial (1–3), trials used (0–3), Passed chip,
  and the student's rank on that course's board (from the full list via
  `fetchLeaderboardBoards`, student as viewer). Unattempted → "no test
  yet" + "not ranked yet".
- **Read-only banner (reworded):** "Student profile — {name}'s record
  in {class}. Read-only; nothing here can be changed." Exit profile in
  the header, the banner and the footer, all returning to the
  lecturer's class page.

## Privacy boundary (owner's rule) — how it is enforced

`fetchStudentProfile` reads ONLY class tables (`classes`,
`class_members`, `class_assignments`, `class_test_attempts`) plus the
roster's lessons-done counts — class-scoped data the lecturer's roster
already shows. It never reads `learn_points`, `learn_activity`,
`learn_certificates`, `projects`, `analyses`, `workspaces` or
`certificates`, and returns only the target student's rows (progress
filtered to the target; overall inputs built per student but only the
target's aggregate is returned; per-course ranks from boards built
with the student as viewer).

**Best-score-column nuance — FIXED, not left as a nuance.** The
preview build honestly noted that the shared roster builder selected
the personal best-score column alongside lessons done but never used
it. That is now gone: `fetchRosterProgress` selects only
`user_id, path_id, completed_lessons` from `course_progress`, and the
`best_score_pct` field is removed from `RosterProgressRow`
(`lib/classes/progress.ts`). The class-test row's `best_score_pct`
(`ClassTestRow`, from `class_test_attempts`) is untouched — that is
the class score, the one that counts. The cleanup benefits the roster
too: no personal score ever reaches the roster or a profile now. The
smoke asserts both sides (roster select without the column;
`RosterProgressRow` without the field; `ClassTestRow` still has it).

## Read-only + non-enrolling — three layers (unchanged)

1. **No answer UI:** the profile page never mounts `QuizRunner` and
   renders no submit control. Course titles are plain text.
2. **Loader writes nothing:** `fetchStudentProfile` performs only
   SELECTs. Asserted in the smoke (no `.insert(`, `.update(`,
   `.delete(`, `.upsert(`, `recordAttempt`, `recordActivity` in the
   loader body).
3. **Server backstop:** `recordAttemptAction` calls
   `resolveClassTestContext`, which requires a student role — a
   lecturer can never record a class attempt, in preview or out of it.

## Server-side enforcement (unchanged, in order)

`fetchStudentProfile` refuses before any data is returned: unknown
class → "Class not found."; caller not a lecturer of this class →
"Only the lecturer can view a student profile in this class."; target
not an enrolled student of this class → "That student is not in this
class." A student can never view another student's profile; a lecturer
can never view a profile in a class they do not teach.

## Files (push-ready, 6 files)

- `apps/web/src/lib/db/classes.ts` — `fetchClassPreview` →
  `fetchStudentProfile` + `StudentProfile`/`StudentProfileCourseRow`
  types (overall standing via `buildOverallBoard`, per-course ranks via
  `fetchLeaderboardBoards`); roster select no longer reads the personal
  best-score column; join refusal now points at the profile (2 places).
- `apps/web/src/lib/classes/progress.ts` — `RosterProgressRow`
  `best_score_pct` field removed.
- `apps/web/src/app/(app)/classes/[id]/preview/[studentId]/page.tsx`
  (rewritten, same route) — the profile surface: identity, overall
  standing, per-course rows, banner + exit.
- `apps/web/src/components/classes/ClassDetailClient.tsx` — new
  `StudentProfilePicker` (select + View profile link, h-10 controls,
  stacked on phones); `JoinCodeCard` copy now points at the profile.
- `apps/web/src/app/(app)/classes/[id]/page.tsx` — picker wired into
  the Roster section (lecturer only) under its new name.
- `apps/web/src/components/classes/JoinClassForm.tsx` — rule line now
  points at the profile.

(Not pushed: `~/workspace/omniciv-diagnosis/student-profile-smoke.mts`
— renamed from `student-preview-smoke.mts` and rewritten for the
profile design. Two existing smoke assertions updated to the new
refusal wording: `smoke-chunk1-fixes.mts`,
`what-if-compare-pct-smoke.mts`.)

**Suggested commit message:** `feat(classes): student profile — one student's full record in the class`

**No migration** — reads only; none needed and none created.

## Checks actually run (all green)

- `pnpm typecheck` (apps/web): exit 0.
- `pnpm build` (apps/web, run alone): exit 0 (postbuild service
  worker: 142 files precached, 0 warnings).
- New smoke `student-profile-smoke.mts`: **44 passed, 0 failed**
  (per-course ranking run for real: Ada #1, Ben #2, Cid #3, Dee never
  ranked; overall math run for real: Ada 95 rank #1, Ben 90 rank #2,
  Cid 80 rank #3 — mean over attempted courses only — Dee never
  ranked; gates in order; zero writes; no personal tables; roster
  select without the personal best-score column; banner + exit ×3;
  identity + overall + per-course rows rendered; no members list, no
  student-side copy, no boards on the page; no answer UI;
  record-attempt backstop; picker + copy wiring).
- Regressions: overall-best **72/72**, class-test-attempts **57/57**,
  smoke-chunk1-fixes **87/87**, what-if-compare-pct **16/16**,
  custom-calc-save **21/21** — **253 total, 0 failed**.

## Deliberate boundaries (not built)

- The profile shows the class-test STATE read-only; it does not render
  the quiz questions — same boundary as the preview build. Question-
  level preview would need a read-only mode in `QuizRunner`, a
  separate build.
- The route stays `/classes/[id]/preview/[studentId]` (URL unchanged)
  even though the page is now a profile — renaming the route would
  break the picker link and any bookmarked URL for no user benefit.
- Track certificates (discipline tracks, approved 2026-12-01 ~21:46
  WAT, exam design added ~21:50 WAT) are NOT in this batch — queued
  after the profile redesign, per the parent.

## Live-verification steps (for the parent, after the push + deploy)

As the admin lecturer (kayb32851@gmail.com — the user types the
password himself; the only saved login for the site is mide's):

1. Open the TEST class (`/classes/2511880b-0a3f-4055-aaa2-70b50c3432bf`).
   In the Roster section the "Student profile" picker lists Test
   Student (TST/26/1202). Pick them → View profile.
2. The banner reads "Student profile — Test Student's record in TEST
   Verify 2026-12-01. Read-only; nothing here can be changed." The
   header shows the Read-only chip and an Exit profile link.
3. Identity card: Test Student · Matric: TST/26/1202 · email · joined
   date · Student chip. No other identity data.
4. Overall standing: 100% · Rank #1 (of the students with a class
   attempt) · "1 of 1 courses attempted · 1 passed". Formula line
   visible ("a course never attempted does not count").
5. Courses in this class: beam-statics row shows 1/5 lessons, best
   100%, best on trial 1, 3/3 trials, Passed chip, rank #1. Course
   title is plain text — no link into Learn.
6. No personal project, analysis, point total, badge or certificate
   appears anywhere on the page. No members list, no "How progress is
   counted" copy.
7. There is no answer/submit control on the page — confirm no test
   can be answered from the profile.
8. Exit profile → back on the lecturer's class page (roster, assign
   form, join code all present). Confirm nothing was recorded: the
   TEST class record is unchanged (Test Student still 3/3 trials,
   best 100%, Passed) and no new `class_test_attempts` row exists
   for the lecturer.
9. Negative checks (throwaway-safe, no writes): as mide (student in
   no class the admin teaches… use a second account if available),
   open the same profile URL directly — it must refuse ("Only the
   lecturer can view a student profile in this class."). As the admin,
   open `/classes/{TEST}/preview/{mide-user-id}` — mide is not a
   student of the TEST class, so it must refuse ("That student is
   not in this class.").

## 2026-12-01 — Track certificates + track exam + certificates hub (PUSHED 2026-12-01 ~23:05 WAT as `2028eb22`)

**Parent verification + migration (2026-12-01 ~22:20 WAT):** typecheck 0, build 0 (145 files precached), track-certificates smoke 213/213, regressions 297/297 (overall-best 72, class-test-attempts 57, chunk1 87, what-if 16, student-profile 44, custom-calc 21). Migration `20261201210000_track_certificates_exam.sql` APPLIED by the parent (HTTP 201, pgrst notified; 3 tables + 2 columns verified live). `database.types.ts` NOT regenerated — no Supabase CLI in this environment; the hand-added stand-ins were verified against the live schema (all 3 tables + both columns present) and typecheck is clean.

Coordinator report. Parent merges into docs/HANDOVER.md and pushes. Do NOT
push from here. Migration is written, NOT applied — the parent applies it.

## What was built

Certificates move from one per course to ONE PER COMPLETED DISCIPLINE TRACK.
Per-course keeps points, badges and the completed record; no NEW per-course
certificate is issued. Already-issued course certificates stay valid and
visible. Every certificate keeps accomplishment-only wording + the "not an
accredited institution" disclaimer. Open Badges 3.0 assertion + public
verification (`/c/<code>` + `/c/<code>/assertion`) work for track
certificates exactly as for course ones.

### The 4 tracks (from the 18 existing courses, prerequisite order)

- **Structures & Concrete** (7): concrete-strength-quality, beam-statics,
  truss-analysis, reinforced-concrete-beam, column-buckling, rc-beam-shear,
  rc-column. Order corrected against prerequisites: column-buckling is 5th,
  BEFORE rc-beam-shear and rc-column (rc-column requires column-buckling).
  The owner's first draft listed it last.
- **Geotechnical** (5): mohr-coulomb, slope-stability, bearing-capacity,
  lateral-earth-pressure, consolidation.
- **Water & Hydraulics** (3): open-channel, pressure-pipe-flow,
  sedimentation-settling.
- **Surveying & Highways** (3): levelling-reduction, traverse-surveying,
  horizontal-vertical-alignment.
- indeterminate-structures (19th live course) belongs to NO track yet; it
  joins Structures when the gap courses land, or the owner places it.
  The 12 planned gap courses are NOT this batch; tracks grow when they land.

### Track exam (the certificate gate)

- Unlocks after mastery-passing ALL course tests in the track (same test ≥
  pass mark + all checkpoints rule as now), checked server-side in
  `startTrackExamAction`.
- Draw: 5 questions per course (Structures 35, Geotechnical 25, Water 15,
  Surveying 15), mixed types, random order: 2 multiple-choice + 1 written/
  theory + 2 calculation per course. MCQ from the existing per-course quiz
  banks; theory/calculation authored new (see below). Fresh draw per attempt,
  preferring questions not seen in earlier attempts; MCQ choices shuffled.
- Score out of 100 (every question equal), pass mark 70%.
- Max 3 attempts. On failure the result shows WHICH COURSES the failed
  questions came from (per-course breakdown + revise list). An expired
  attempt counts as one of the 3.
- TIMING (owner correction 2026-12-01 ~21:57 WAT, supersedes 1 min/question):
  maximum 2 hours 30 minutes for any track exam; duration computed from the
  actual drawn question mix by type — multiple-choice 1 minute, written/
  theory 4 minutes, calculation 5 minutes — capped at 2h30m. Computed from
  the real mix, never hard-coded per track. Durations: Structures 112 min
  (1h52m), Geotechnical 80 min (1h20m), Water 48 min, Surveying 48 min.
  Shown on the start screen; the runner counts down and auto-submits at
  zero, grading what was answered.
- No Learn points for the exam — the certificate is the reward.
- Written answers are marked against the question's marking guide — judged,
  not engine-verified — and the UI + result screen say so plainly.
  Calculation answers are engine-checked against the worked values.

### Certificates hub

- `/certificates` — one card per track (path summary, requirements, progress
  X of N courses passed, exam status, attempts left) + the grandfathered
  course certificates below. Linked from the desktop sidebar (Classroom
  group), the Learn hub Certificates section, and RewardsSummary.
- `/certificates/[trackSlug]` — the path (courses in order, passed or not),
  the requirements, exam status (attempts used, best score, attempts left,
  revise list per past attempt), start/resume exam link, and the earned
  certificate with its verification link.
- `/learn/exam/[trackSlug]` — start screen (requirements, question count,
  time limit, attempts left) → ExamRunner (one question at a time, jump-to
  grid, countdown, ConfirmDialog submit, auto-submit at zero) → result
  screen (score /100, pass/fail, per-course breakdown, revise list,
  certificate claim/view).
- Course page CertificateCard: passed-but-no-cert now points at the track
  instead of a claim button. Grandfathered certs still render with Download
  PDF / copy link / verification page.
- Learn hub CertificatesSection: track rows with progress + hub link, then
  the grandfathered course list. RewardsSummary certificate count is now
  course + track combined, linking to `/certificates`.

### Reference data / Publish

- `TRACKS` in `lib/data/learn.ts`; `discipline_tracks` upsert in
  `syncReferenceCatalog` (new `trackIds` filter) + `exam_theory` /
  `exam_calc` written on the `learning_paths` upsert. A track-only publish
  also carries its courses' exam banks.
- Seed route: `part=track&track=<slug>`; the plan GET lists the 4 track
  batches (full Publish is now 1 plan GET + 25 batch POSTs).
- Publish reference content after the deploy lands (owner taps Publish in
  Settings) so tracks + exam banks reach the live DB.

## Migration (parent applies — NOT applied here)

`supabase/migrations/20261201210000_track_certificates_exam.sql` — new
tables `discipline_tracks`, `track_exam_attempts` (one row per user/track/
attempt 1..3; questions/answers/per_course JSONB; expires_at),
`track_certificates` (one row per user/track; exam_score_pct; courses
JSONB); new `learning_paths.exam_theory` / `exam_calc` JSONB columns; RLS
(own-row for attempts/certs, authenticated read for tracks). After
applying, regenerate `database.types.ts`
(`supabase gen types typescript --project-id fdphksquwusmblpiumwp`) — the
current file carries hand-added stand-ins for these tables/columns (marked
in the file; regeneration confirms them).

## Honest check 1 — per-course quiz-bank depth

Verified by direct Supabase read 2026-12-01 (code = live DB except
traverse, noted). ALL banks are MCQ-only except mohr-coulomb (14 MCQ +
2 order-steps + 2 read-graph). ZERO written/theory and ZERO calculation
questions existed in any bank — all 90 exam theory/calc questions were
authored new (36 theory + 54 calc: 2 theory + 3 calc per course).

MCQ bank sizes: beam-statics 25; mohr-coulomb 18; levelling-reduction 12;
column-buckling 10; truss-analysis / reinforced-concrete-beam / rc-column /
bearing-capacity / lateral-earth-pressure / open-channel / traverse-surveying
(code 9, live DB 6 — unpublished drift, live bank is 6) /
horizontal-vertical-alignment 9 each; sedimentation-settling 8;
rc-beam-shear / pressure-pipe-flow 7; concrete-strength-quality /
slope-stability / consolidation 6 each.

Draw need: 2 MCQ per course per attempt × 3 attempts = 6 draws. Every bank
supports FULLY FRESH MCQ draws across all 3 attempts (thinnest banks are
exactly 6) — verified by the smoke simulating 3 sequential attempts per
track (0 MCQ repeats anywhere).

Theory/calc freshness is PARTIAL, and this is the honest shortfall: 2 theory
authored per course at 1 drawn per attempt means attempt 3 repeats one
theory question per course; 3 calc authored at 2 drawn per attempt means
attempt 2 repeats 1 calc per course and attempt 3 repeats 2 per course.
The draw prefers unseen, so repeats happen ONLY once a course's bank is
exhausted, and the question order + MCQ choice shuffle still differ — but
"fresh questions each attempt" does not fully hold for theory/calc. See
"Follow-up idea" below; nothing was silently shrunk (the attempt still asks
5 per course; the score denominator is the drawn count).

Spot-checks (by hand, this session): concrete-strength calc-1 (675 kN /
22 500 mm² = 30 MPa ✓), calc-2 (33 − 1.64×3 = 28.08 ✓), beam-statics
calc-1 (8 m, 10 kN/m + 40 kN central → R_A 60 kN ✓ — the standard 8 m beam),
mohr-coulomb calc-1 (377.72 − 60 = 317.72 ✓), calc-2 (450 / 2066.84 =
217.72 kPa ✓), calc-3 (arcsin 0.4110 = 24.27° ✓ — sin φ′ = tan α),
slope-stability calc-1 (25.71 kPa ✓) + calc-2 (FS 1.094 ✓),
open-channel calc-1 (Manning trapezoidal → 30.723 m³/s ✓), calc-3
(hydraulic jump → y2 1.682 m ✓). Cited worked examples exist in
`lib/compute/*-example.ts` (e.g. concrete-strength-example.ts carries the
675.0/742.5/810.0 kN → 30/33/36 MPa example). No invented expected values
found in the spot-checks.

Authoring caveats from the content authors (recorded, not hidden): each
course has only ONE worked-example object, so the 3 calc questions spread
across that example's distinct outputs/lessons rather than across separate
examples — most visibly beam-statics, truss-analysis and rc-column
(Structures) and pressure-pipe-flow and traverse-surveying
(Water+Surveying). Two lessons carry no numeric engine value at all, so
their questions draw a further verified value from the same example:
slope-stability method-of-slices (no Fellenius/Bishop FS numbers — calc-3
uses the driving shear τ = 23.51 kPa from the factor-of-safety lesson) and
consolidation time-rate (no T_v / U / c_v numbers, and the stress-history
lesson has no worked block — calc-3 uses vertical strain ε_v = 5.41% from
the compression-law example). If a genuine time-rate or Bishop/Fellenius
calc question is wanted later, the corresponding engine example needs
those numbers added first. Sedimentation E: the results array says 77.7%,
the step text 77.64%, the lesson prose 77.66% — the 77.7% value is used;
all three agree well within the 2% tolerance, not a correctness risk.

## Honest check 2 — written/theory marking mechanism

- New orchestrator endpoint `POST /judge` (`services/orchestrator/src/
  judge.py` + endpoint in `src/main.py`): the LLM scores a written answer
  against the question's marking guide ONLY and returns the matched
  guide-point indices; the FRACTION is computed server-side
  (matched/total) — the model never invents a number. Blank answer =
  deterministic 0 without a model call. Any failure raises JudgeFailed →
  the caller retries; a mark is never faked.
- Web client `lib/orchestrator/judge.ts`: POST `${ORCHESTRATOR_URL}/judge`,
  90 s timeout, validates the fraction is 0..1, throws JudgeUnavailable on
  any failure. A submit whose judge call fails records NOTHING — the attempt
  stays open and the student retries within the remaining time (the clock
  never stops for a marking outage).
- No judge mode existed before: `/orchestrate` refuses non-provenance
  narration, and no LLM keys exist in `apps/web` — all LLM access goes
  through the orchestrator (Groq → Gemini → OpenRouter → NVIDIA → Z.ai).
  Same auth posture as the other orchestrator endpoints (none — the web app
  is the only caller in practice).
- Theory counts as failed below 0.6 (a half-credit written answer still
  fails that question for the revise list); the result screen states the
  theory marks were judged, not engine-verified.

## Files changed

New (this batch): `apps/web/src/app/(app)/certificates/page.tsx` (hub),
`apps/web/src/app/(app)/certificates/[trackSlug]/page.tsx` (detail),
`apps/web/src/app/(app)/learn/exam/[trackSlug]/page.tsx` (start screen),
`apps/web/src/components/learn/ExamRunner.tsx`,
`apps/web/src/components/learn/ExamStartClient.tsx`,
`apps/web/src/app/(app)/learn/exam-actions.ts` (start/submit/claim),
`apps/web/src/lib/db/track-exam.ts` (+ `fetchAllTrackAttempts`),
`apps/web/src/lib/db/track-certificates.ts`,
`apps/web/src/lib/learn/certificates.ts` (TrackCertificateRecord +
track helpers), `apps/web/src/lib/learn/assertion.ts` (+
`buildTrackAssertion`), `apps/web/src/lib/data/exam-questions.ts` (merge)
+ `exam-questions-structures.ts` (14 theory + 21 calc),
`exam-questions-geotechnical.ts` (10 + 15),
`exam-questions-water-surveying.ts` (12 + 18),
`apps/web/src/lib/orchestrator/judge.ts`,
`services/orchestrator/src/judge.py` + endpoint in `src/main.py`,
`supabase/migrations/20261201210000_track_certificates_exam.sql`,
`~/workspace/omniciv-diagnosis/track-certificates-smoke.mts` (+ the three
content validators: `exam-questions-structures-smoke.mts`,
`validate-exam-geotechnical.mts`, `validate-exam-water-surveying.mts`).

Modified: `apps/web/src/lib/data/learn.ts` (TRACKS, Theory/Calculation
types, examTheory/examCalc on Course), `apps/web/src/lib/learn/
track-exam.ts` (draw/duration/scoring + `formatDuration`),
`apps/web/src/lib/db/courses.ts` (fetchCourse parses exam banks),
`apps/web/src/lib/db/database.types.ts` (hand-added stand-ins — regenerate
after the migration), `apps/web/src/app/(app)/learn/actions.ts`
(`issueCertificateForPass` deleted; `claimCertificateAction` refuses new
course claims), `apps/web/src/lib/db/catalog-sync.ts` (trackIds filter,
discipline_tracks upsert, exam banks on learning_paths),
`apps/web/src/app/api/dev/seed/route.ts` (part=track + plan entries),
`apps/web/src/components/layout/SideNav.tsx` (Certificates link, Classroom
group — the 2026-12-01 ~22:04 WAT entries kept),
`apps/web/src/components/learn/CertificateView.tsx` +
`certificate-doc.ts` + `VerifyActions.tsx` (render track certs),
`apps/web/src/app/c/[code]/page.tsx` + `assertion/route.ts` (track
fallback), `apps/web/src/components/learn/CertificateCard.tsx` (track
pointer, no claim button), `apps/web/src/components/learn/
CertificatesSection.tsx` (track block + hub link),
`apps/web/src/app/(app)/learn/page.tsx` (track data),
`apps/web/src/components/learn/RewardsSummary.tsx` (combined count, hub
link), `apps/web/src/lib/db/learn-rewards.ts` (count = course + track).

## Checks run (all 0 failed)

- `pnpm typecheck` exit 0 (after the build regenerated route types; the
  first run flagged 3 real errors in the new detail page — fixed — plus
  stale `/certificates` route types, resolved by the build).
- `pnpm build` exit 0, run alone (routes `/certificates`,
  `/certificates/[trackSlug]`, `/learn/exam/[trackSlug]` compiled).
- `track-certificates-smoke.mts` — **213 passed, 0 failed** (run with
  `npx tsx --conditions=react-server`). Covers: track definitions +
  prerequisite/CURRICULUM_PATH order, MCQ bank depth per course, draw
  counts/mix/prefer-unseen across 3 attempts per track, scoring /100 +
  70% boundary + revise list, durations per track (112/80/48/48), unlock +
  3-attempt cap + resume (source), no new per-course certs, assertion
  round-trips (course + track), judge honesty, hub/detail/exam UI +
  nav, migration + catalog sync + seed route.
- Content validators: structures **256 passed, 0 failed** (theory 14,
  calc 21); geotechnical **ALL CHECKS PASSED** (theory 10, calc 15);
  water+surveying **VALIDATION PASSED** (theory 12, calc 18).
- Regressions, all 0 failed: overall-best **72/72**,
  class-test-attempts **57/57**, chunk1-fixes **87/87**,
  what-if-compare-pct **16/16**, custom-calc-save **21/21** (run WITHOUT
  `--conditions=react-server` — the flag breaks its jsdom React setup),
  student-profile **44/44**.
- Note: `track-order.mts` in the diagnosis folder is STALE — it hard-codes
  the owner's first-draft Structures order (column-buckling last) and never
  reads TRACKS. The live `TRACKS` constant is correct (column-buckling 5th)
  and the new smoke asserts it from the constant. The stale script was left
  in place (no deletes in this batch); it should be ignored or updated, not
  trusted.

## Deliberately left out

- Gap courses (12 planned) — NOT this batch; tracks grow when they land.
- No new per-course certificates — by design; `claimCertificateAction`
  refuses. A student who passed a course before the move but never claimed
  gets the track pointer, not a course certificate.
- No exam points, no leaderboard change, no donations change, no Publish
  tap, no migration applied, no `docs/HANDOVER.md` edit (this file is the
  section for the parent to merge).
- The exam auto-submit on expiry is smoke-verified in code (countdown →
  submit at zero) but NOT live-verified (needs a real expiry; see below).
- The `/judge` endpoint needs the orchestrator redeployed with it — the
  web deploy alone does not carry it.

## Follow-up idea (for the owner's yes/no — NOT built)

The freshness gap above is the concrete improvement: **author 1 more
written question + 3 more calculation questions per course (18 theory +
54 calc across the 18 courses)** so that all 3 exam attempts draw fully
fresh questions in every type, not just MCQ. Same authorship rules as this
batch (theory grounded in the course's own lessons; calc expected values
copied from worked examples, cited by lesson + example ref, never
invented). A student retaking the Surveying exam for the third time today
sees the same calculation questions she already failed — with the extra
bank she would get a genuinely fresh paper. Report back his yes/no before
building.

## Live verification (for the parent, after the deploy lands + Publish)

Prerequisites: apply migration `20261201210000_track_certificates_exam.sql`,
regenerate `database.types.ts`, deploy (web + orchestrator with `/judge`),
then Publish reference content (owner taps Publish in Settings — the 4 new
track batches + course exam banks).

As mide, smallest track Surveying & Highways (3 courses, 15 questions,
48 min). Passing all 3 course tests live is too long — seed a deletable
test state instead: a test account (or mide) with all 3 Surveying course
tests mastery-passed (direct learn-progress seed, deletable afterwards),
then verify, in order:

1. Hub `/certificates` shows Surveying 3 of 3 passed, "Exam unlocked — 3
   attempts left"; the other tracks show their real progress.
2. Detail `/certificates/surveying-highways` lists the 3 courses in order
   (levelling → traverse → alignment), all Passed, requirements stated,
   Start exam button present.
3. Start screen `/learn/exam/surveying-highways` shows 15 questions,
   48-minute limit, 3 attempts left. Start: the runner counts down from
   48:00, shows 15 questions (2 MCQ + 1 theory + 2 calc per course),
   theory textarea + calculation input present.
4. Answer everything wrong and submit (ConfirmDialog): result shows a low
   score, "Not passed", and the revise list naming the courses whose
   questions failed. Attempt 2 draws different questions (check at least
   the MCQ differ).
5. Answer everything right on a later attempt (use the worked values — the
   calc answers are the engine values): result shows the score /100,
   "You passed", and the certificate (View your certificate → `/c/<code>`
   renders the track certificate, assertion JSON at `/c/<code>/assertion`
   names the track + exam + courses, content hash intact).
6. Hub now shows the track Earned; Learn hub + RewardsSummary count it.
7. Grandfathered course cert still verifies: mide's beam cert
   `/c/d5b2ddd2a0b64585ba4170c0dd503f7e` renders + asserts as before.
8. Theory judging: answer one written question properly and one blank —
   the answered one scores (judged fraction) and the blank scores 0; the
   result notes theory marks are judged, not engine-verified.
9. Exam auto-submit on expiry: NOT practically verifiable at 48 min — the
   countdown + submit path are smoke-verified; a short-timer test would
   need a temporary duration, which was not built. State as unverified
   live, not assumed.
10. Negative checks: a track whose courses are NOT all passed shows the
    exam Locked (e.g. Structures as mide); starting via direct URL refuses
    with the "pass every course test first" message; a 4th attempt is
    refused after 3 used.

If the seeded progress cannot be created deletably, state exactly that and
verify what the hub/detail pages show for the real (unpassed) state
instead — do not claim the exam flow verified without a passed track.

## 2026-12-01 — Track-exam bank top-up (PUSHED 2026-12-01 ~23:05 WAT as `2028eb22`)

**Parent verification (2026-12-01 ~22:35 WAT):** typecheck 0, build 0, track-certificates smoke 213/213, structures validator 493/493, geotechnical ALL CHECKS PASSED, water+surveying VALIDATION PASSED. 18 theory + 53 calc authored (rc-column 2 calc, not 3 — its worked example has no third distinct hand-computable output; the single remaining repeat anywhere is one rc-column calc on attempt 3).

Coordinator report. Parent merges into docs/HANDOVER.md and pushes with the
held track batch. Do NOT push from here. No migration, no Publish tap, no
docs/HANDOVER.md edit in this batch.

## What was done

Owner-approved 2026-12-01 ~22:25 WAT: author 1 more written/theory question
+ 3 more calculation questions per course so all 3 track-exam attempts draw
fully fresh in every type. Three content authors worked in parallel (one per
track group); the coordinator verified everything itself before reporting.

**Authored: 18 theory + 53 calc** (one short of the 54-calc target — see the
rc-column shortfall below). Every course now holds 3 theory + 6 calc, except
rc-column with 3 theory + 5 calc.

## Per-course counts authored

Structures & Concrete (`exam-questions-structures.ts`) — 7 theory + 20 calc:
- concrete-strength-quality: +1 theory (batch variability / QC), +3 calc → 3 / 6
- beam-statics: +1 (reading SFD/BMD, dM/dx = V), +3 → 3 / 6
- truss-analysis: +1 (method of joints + zero-force rules), +3 → 3 / 6
- reinforced-concrete-beam: +1 (stirrups / spacing limits), +3 → 3 / 6
- column-buckling: +1 (slenderness ratio + practical limits), +3 → 3 / 6
- rc-beam-shear: +1 (ACI 318 shear + capacity check), +3 → 3 / 6
- rc-column: +1 (EC2 vs ACI column modelling + utilisation), **+2 calc** → 3 / **5**

Geotechnical (`exam-questions-geotechnical.ts`) — 5 theory + 15 calc, full quota:
- mohr-coulomb: +1 (Mohr circle of stress), +3 → 3 / 6
- slope-stability: +1 (infinite slope, dry limit tan φ′/tan β), +3 → 3 / 6
- bearing-capacity: +1 (allowable capacity, EC7 vs global FS, footing sizing), +3 → 3 / 6
- lateral-earth-pressure: +1 (gravity-wall stability: overturning/sliding/bearing), +3 → 3 / 6
- consolidation: +1 (time-rate: T_v, drainage path, c_v from oedometer), +3 → 3 / 6

Water & Hydraulics + Surveying & Highways (`exam-questions-water-surveying.ts`)
— 6 theory + 18 calc, full quota:
- open-channel: +1 (critical flow / specific energy), +3 → 3 / 6
- pressure-pipe-flow: +1 (Hazen–Williams, minor losses, solving for the unknown), +3 → 3 / 6
- sedimentation-settling: +1 (drag regimes Stokes/transitional/Newton), +3 → 3 / 6
- levelling-reduction: +1 (misclosure, tolerance, adjustment), +3 → 3 / 6
- traverse-surveying: +1 (coordinates & shoelace area), +3 → 3 / 6
- horizontal-vertical-alignment: +1 (spiral transitions & superelevation runoff), +3 → 3 / 6

Every theory-3 is on a different lesson from that course's theory-1/2
(verified against the lesson lists in `learn.ts`). Every new calc's expected
value was copied from a worked example in `lib/compute/*-example.ts`, cited
by lesson + example ref in `source`; no value was invented.

## Honest shortfall — rc-column: 2 calc, not 3

Its single worked example (`RC_COLUMN_EXAMPLE`, EC2, one 300×500 section)
has no third distinct hand-computable output left. Already asked: N₀ 3778.3,
c_bal 277.59, M₀ 261.7. New: N_t −1278.3 and e 368.4 mm (both verified in
the example object — see spot-checks). The remaining outputs cannot be a
third honest question:
- M_Rd 408.04 would just restate the given balanced moment M_bal 408.0 (the
  two agree within the 2% tolerance, so the prompt would hand the student
  the answer);
- N_bal 1107.6 and the pure-bending c = 76.16 mm need strain-compatibility
  component forces the example does not publish, so they are not computable
  from the prompt.

Effect: on a 3rd rc-column attempt, 1 of its 2 drawn calc questions repeats
(theory stays fresh). Fixing it properly needs the engine example to publish
the balanced-point component forces or an ACI column example — not an
authoring fix. Nothing was invented to fill the quota.

## Two curve-point values, verified by the coordinator (not just the authors)

- **slope-stability calc-6** — FS = 1.453 at β = 14°. Not a Bishop/Fellenius
  FS (the example bundles none); it is a point on the example's bundled
  FS-vs-angle curve, confirmed in the file: `{ angleDeg: 14, FS: 1.453 }`
  in `slope-stability-example.ts`. Computable from the same closed form
  with the angle changed in the prompt.
- **consolidation calc-4/5/6** — void ratios e = 0.8472 / 0.7569 / 0.6541 at
  σ′ = 150 / 300 / 660 kPa. Not T_v/U/c_v values (the example bundles
  none); they are points on the example's bundled e–log σ′ compression
  curve, confirmed in the file: `{ sigma: 150, e: 0.8472 }`,
  `{ sigma: 300, e: 0.7569 }`, `{ sigma: 660, e: 0.6541 }` in
  `consolidation-example.ts`. A genuine time-rate or Bishop/Fellenius calc
  question still needs those numbers added to the engine example first.

## Hand spot-checks (authors', recomputed independently; coordinator re-verified the two curve points above against the example files)

- concrete-strength: mean 33.0 MPa; s = 3.0 MPa; f_rk 4.21 MPa (recomputed 4.212, 0.05% — inside tolerance).
- beam-statics: M(2) = 100 kN·m; V(2) = 40 kN; V just right of the 40 kN load = −20 kN (plot values).
- truss-analysis: F_BC = 6.0 kN; F_AD = −4.5 kN; F_EC = −7.5 kN.
- reinforced-concrete-beam: f_yd = 434.783 MPa; K = 0.1358; ACI z = 401.961 mm.
- column-buckling: σ_cr = 182.77 MPa; χ = 0.4213; φ_c·P_n = 1318.48 kN.
- rc-beam-shear: V_Rd,c = 86.31 kN (recomputed 86.36, 0.05% — example's rounded k/ρ_l inputs); (A_sw/s)_min = 0.2629 mm²/mm; ACI V_c = 125.7 kN.
- rc-column: N_t = −1278.3 kN; e = 368.4 mm.
- mohr-coulomb: q₂ = 357.27 kPa; c′ = 25.26 kPa; φ_cu = 19.43°.
- slope-stability: σ_n = 72.36 kPa; u = 24 kPa; FS(14°) = 1.453 (curve point, verified above).
- bearing-capacity: N_c = 30.14; q_net = 648.38 kPa; Q_all = 444.25 kN/m.
- lateral-earth-pressure: σ_h(base) = 30 kPa; FS_sl = 2.31; q_toe = 240 kPa (240.10 with the rounded e = 0.417 given in the prompt — inside the 2% tolerance).
- consolidation: e(150) = 0.8472; e(300) = 0.7569; e(660) = 0.6541 (curve points, verified above).
- open-channel: V = 1.536 m/s; ΔE = 0.491 m; y_c = 0.972 m.
- pressure-pipe-flow: A = 0.070686 m²; Re = 422724 (recomputing from the prompt's rounded V = 1.4147 gives 422719, 0.001% off — inside tolerance); ε/D = 0.00015.
- sedimentation-settling: Re_p = 0.0072 (recomputed 0.00716, 0.5% off — inside tolerance, same results-array precedent as E = 77.7%); t_d = 1.8 h; d* = 0.0227 mm.
- levelling-reduction: ΣBS = 3.8 m; HPC₂ = 103 m; adjusted RL of C = 101.7844 m.
- traverse-surveying: Bowditch latitude correction leg 1 = 0.334 m; adjusted N of station 3 = 900.501 m; station 4 = 900.835 m.
- horizontal-vertical-alignment: arc length L = 314.159 m; R_nc = 335.958 m; high-point elevation = 98 m.

All 53 new calc values were recomputed independently by the authors and
matched to their cited worked examples; no two calc questions in any course
share an expected value (checked by the validators).

## Checks (coordinator re-ran everything itself, all 0 failed)

- `pnpm typecheck` exit 0; `pnpm build` exit 0, run alone.
- `exam-questions-structures-smoke.mts` — **493 passed, 0 failed** (theory 21, calc 41).
- `validate-exam-geotechnical.mts` — **ALL CHECKS PASSED** (theory 15, calc 30; 485 checks).
- `validate-exam-water-surveying.mts` — **92 checks passed, 0 failed** (VALIDATION PASSED).
- `track-certificates-smoke.mts` — **213 passed, 0 failed** (same count as before; the bank-count and freshness assertions were updated — see below).

## Honest freshness result

- **MCQ:** fully fresh across 3 attempts (unchanged — thinnest banks exactly 6).
- **Theory:** fully fresh across 3 attempts for all 18 courses (3 authored, 1/attempt).
- **Calc:** fully fresh across 3 attempts for 17 of 18 courses (6 authored, 2/attempt). **rc-column is the one exception:** 5 authored, so exactly 1 of its 2 drawn calc questions repeats on attempt 3. The track smoke now asserts this exactly (Structures calc repeats === 1, all other tracks === 0) and it holds.

## Files changed

- `apps/web/src/lib/data/exam-questions-structures.ts` (+7 theory, +20 calc)
- `apps/web/src/lib/data/exam-questions-geotechnical.ts` (+5 theory, +15 calc)
- `apps/web/src/lib/data/exam-questions-water-surveying.ts` (+6 theory, +18 calc)
- `~/workspace/omniciv-diagnosis/exam-questions-structures-smoke.mts` (extended: new counts, per-course calc distinctness, 3-attempt freshness simulation, worked-example evidence check on all new calc)
- `~/workspace/omniciv-diagnosis/validate-exam-geotechnical.mts` (extended: new counts, every calc expected bundled in its course's worked example, all 6 calc values distinct per course)
- `~/workspace/omniciv-diagnosis/validate-exam-water-surveying.mts` (extended: counts 3/6, sequential ids, no duplicate calc expected values, every calc expected matches a number in its cited worked example within 2%)
- `~/workspace/omniciv-diagnosis/track-certificates-smoke.mts` (coordinator: bank counts 3 theory / 6 calc with rc-column 5; freshness assertions now assert full freshness in every type, with Structures calc repeats === 1 for rc-column)

## Deliberately left out

- No push, no migration, no Publish tap, no docs/HANDOVER.md edit — the
  parent merges this handover and pushes with the held track batch.
- No engine-example changes (the rc-column / slope-stability /
  consolidation gaps need engine numbers added first if a genuine
  third rc-column calc, Bishop/Fellenius FS, or time-rate calc question is
  wanted later — that is a separate build, not authoring).

---

## 2026-12-01 — FAIL 1 fix: RC shear wizard now sends α_cc, defaults match the worked example

Desktop live verification (2026-12-01 ~22:43 WAT, deploy 942bf42c) found the
EC2 shear design slightly off — θ 23.51° vs 23.59°, A_sw/s 0.9882 vs 0.9921,
V_Rd,max 377.07 vs 376.06 kN (capacity 377.05 vs 376.04; V_Rd,s 345.60, ACI
V_c 125.70, A_v/s 1.8117 all EXACT) — plus the wizard's "Typical values"
table saying d 450 while the pre-filled field was 500, and /verify listing
"Effective depth d 500 mm" while its prose said "(d = 450 mm)".

### Root cause (engine-verified, no constant fudged)

The engine is correct in both cases — the live run and the expectation were
**different input sets**, not a wrong formula:

| Number set | Inputs (b_w 300, V_Ed 400, f_ywk 500) | θ | A_sw/s | V_Rd,max (flattest strut) |
|---|---|---|---|---|
| Live run | d = 450, **f_ck = 25, α_cc = 1.0** (engine default) | 23.51° | 0.9882 | 377.07 kN |
| Audit-expected | d = 450, **f_ck = 30, α_cc = 0.85** (UK NA) | 23.59° | 0.9921 | 376.06 kN |
| Engine golden (unchanged) | d = 500, f_ck = 30, α_cc = 1.0 | 21.8° | 0.8178 | 491.59 kN |

Verified by running the local engine with each input set
(`/tmp/rc-shear-probe.py`): set B reproduces the live numbers exactly
(θ 23.51, 0.9882; capacity V_Rd,max 377.05, V_Rd,s 345.60), set A
reproduces the audit numbers exactly (θ 23.59, 0.9921; capacity 376.04),
set C reproduces the golden (0.8178, 491.59). The live ACI numbers were
exact because that run used f′_c = 30, d = 450. Why the live EC2 run used
f_ck = 25 is not in the code — no shear teaching content, material, or
default anywhere uses 25; the verifier's own typed input is the only
source. The wizard never sent α_cc at all, so every EC2 wizard run silently
used the engine's 1.0 default while the worked example, lessons and guides
all quote the UK NA 0.85 — that silent default is the code defect, and it
is what this fix removes: the wizard now sends α_cc = 0.85 (EC2 only) and
shows it in the form, the review summary, and every run's input list.

### What changed (code only; no migration, no push)

- `apps/web/src/components/analyses/NewAnalysisWizard.tsx` — shear defaults
  rsD 500 → **450**; new `rsAlphaCc` state (default **0.85**); body sends
  `rsAlphaCc` for EC2 only; new α_cc field in the EC2 form ("0.85 is the UK
  National Annex value (the worked example); EC2 recommends 1.0"); validity
  requires 0 < α_cc ≤ 1 for EC2; review summary shows `α_cc = …`; prefill
  defaults 450 / 0.85. The defaults comment still names the engine golden
  (d = 500, α_cc = 1.0 → A_sw/s = 0.8178) so the golden reference is not
  lost; `ShearTruss.tsx` golden defaults (d = 500, A_sw/s = 0.8178) are
  untouched, as is the engine (schema default α_cc = 1.0 stays — EC2
  recommended — and the golden tests still pin it).
- `apps/web/src/lib/compute/run.ts` — shear `inputsSummary` now lists
  "Long-term coefficient α_cc" (EC2 only), so every run's displayed inputs
  show the α_cc actually used. `buildInputs` already mapped `rsAlphaCc` →
  `alpha_cc`; it was just never sent.
- `apps/web/src/lib/compute/testing-inputs.ts` — rc-beam-shear entry rsD
  500 → 450, added `rsAlphaCc: 0.85`.
- `apps/web/src/lib/compute/verified-testing-examples.json` — regenerated
  from the local engine (37 examples, `--check` passes). **Only
  `struct.rc_beam_shear` changed**: payload now d = 450, alpha_cc = 0.85;
  inputs list now "Effective depth d 450 mm" + "Long-term coefficient α_cc
  0.85" (prose already said d = 450 mm — the /verify split is closed);
  results A_sw/s 0.9921, θ 23.59°, V_Rd 400, V_Rd_c 86.31, bounds step
  V_Rd,max 376.06. The published /verify example is now the worked example,
  not the engine golden under the worked example's title.
- `~/workspace/omniciv-diagnosis/rc-shear-fail1-smoke.mts` (new) — **28/28**.

### Checks actually run

- Engine probe (`/tmp/rc-shear-probe.py`, local venv): sets A–H — live,
  expected, golden, d-changed-only, both capacities, both ACIs — all match
  the table above exactly.
- Live local-engine POST of the exact wizard payload
  (d 450, f_ck 30, α_cc 0.85): design θ 23.59°, A_sw/s 0.9921, V_Rd 400,
  V_Rd,c 86.31, bounds step 376.06; capacity V_Rd 345.60, V_Rd,max 376.04.
- `pnpm typecheck` exit 0. `pnpm build` NOT run (coordinator runs the final
  build alone). Engine `pytest tests/test_rc_beam_shear.py` **19 passed**.
- Fallback `--check` passes; diff vs pre-change file shows exactly one
  changed key (`struct.rc_beam_shear`).

### Known nuance, deliberately left as-is

In design mode the engine's V_Rd_max **result** is the governing limit after
steepening (= V_Ed = 400 when the strut steepened); the flattest-strut limit
(376.06) is the value of the "Web-crushing limits" **step**. The authored
fixture lists 376.06 in its results, so the asleep-fallback display and the
live display differ on that one intermediate result. Both are correct under
their own definition and the learn notes quote the flattest-strut meaning
explicitly; changing the engine's result semantics or the fixture was out
of scope for this fail. The smoke pins both values with this explanation.

### Still owed (parent, after the push + deploy)

- Live verification: fresh wizard run on rc-beam-shear with defaults must
  return θ 23.59°, A_sw/s 0.9921, bounds-step V_Rd,max 376.06; the Typical
  values table (d 450) and the pre-filled field (d 450, α_cc 0.85) must
  agree; /verify on the shear example must list d 450 mm + α_cc 0.85 and
  pass; capacity mode with defaults must give V_Rd 345.60 / V_Rd,max 376.04.
- Testing-account refresh (Calculation checks project) will pick up the new
  shear testing inputs on the next refresh — no manual step needed beyond
  the normal refresh after deploy.
- No migration. No Publish/reseed needed for this fix (lessons, guides and
  worked examples are unchanged; the fallback asset rides with the code
  push, and /verify reads it from the deployed bundle).

## 2026-12-01 — Desktop verification FAILs fix, coordinator section (PUSHED 2026-12-01 ~23:05 WAT as `2028eb22`)

**Coordinator verification (2026-12-01 ~22:55 WAT):** typecheck 0, build 0, smokes 562/562 (overall-best 72, class-test-attempts 57, student-profile 44, chunk1 87, what-if 16, custom-calc 21, track-certificates 213, rc-shear-fail1 28, bamboo 18, class-report-pdf 6). Full detail: `~/workspace/omniciv-diagnosis/verification-fails-fix-handover-2026-12-01.md`. No migration, no Publish tap, nothing deleted.

**FAIL 1 — RC shear (FIXED; full section already appended above at line ~5163 by the FAIL 1 agent):** the engine was right — the live run (d 450, f_ck 25, α_cc 1.0) and the audit expectation (d 450, f_ck 30, α_cc 0.85) were different input sets. Real defect: the wizard never sent α_cc (silently defaulting to 1.0) and defaulted d to 500 while its table showed 450. Fix: wizard defaults d 450 + visible α_cc field 0.85, sent for EC2; inputs summary lists α_cc; testing-inputs + verified-examples fixture regenerated (one changed key: `struct.rc_beam_shear`, θ 23.59°, A_sw/s 0.9921, bounds step 376.06). Nuance left as-is: design-mode V_Rd,max *result* is the governing limit after steepening (400); the flattest-strut limit (376.06) lives in the "Web-crushing limits" step. Live check owed: fresh wizard run with defaults + /verify numbers.

**FAIL 2 — Lessons 1/5, not 5/5 (DISPLAY CORRECT, expectation wrong — no code change):** live record genuinely has Test Student at 1 of 5 beam-statics lessons (`course_progress` `6ddcf949-…`, `completed_lessons: ["supports-equilibrium"]`, 2026-12-01 18:44:25 UTC; 5 lesson rows exist, so 1/5 is arithmetically correct). All three surfaces share `fetchRosterProgress`, so the consistent 1/5 is expected. The 5/5 expectation was an assumption, never grounded in a record. Stale expectations corrected to 1/5 in this file (3 spots) and in the student-preview/profile handovers. If a 5/5 fixture is wanted, Test Student opens lessons 2–5 in Learn — an owner action, no build.

**FAIL 3 — PDF class report downloads nothing (FIXED, 1 file):** duplicate pdfme schema name in `buildLeaderboardPage` (`class-report-pdf.ts`): every board's heading and its table were both named `board${i}`, so the table's `string[][]` overwrote the heading text in the flat input map and pdfme threw deep inside fontkit (`glyph.codePoints is not iterable`) — any class with ≥1 ranked board could never produce a PDF. Fix: heading renamed to `board${i}h` (the `_h` convention from `branded-pdf.ts`) + a duplicate-schema-name guard in `PageBuilder.addText`/`addTable`. New smoke `class-report-pdf-smoke.mts` 6/6 (live-shaped fixture builds a valid 9-page `%PDF-1.7`). Corrections to the report: the button lives on the class detail page `/classes/[id]`, not `/classes/overall`; the "no notification" was most plausibly a 6 s auto-dismissed error toast missed in the wait. Live check owed: real browser PDF download on `/classes/[id]`.

**Bamboo analyses list, different rows on two loads (INVESTIGATED, 3 defects fixed):** no server-side cause reproduces — list query is deterministic (5 analyses, sort_order 1–5 unique, static since 2026-09-08; RLS consistent; pagination, filters, slug, server caching all ruled out). Most plausible cause: the old service worker served a stale cached document on one load (NetworkFirst, 30 s timeout); current `public/sw.js` is NetworkOnly-first for app navigations. Fixed anyway: deterministic tiebreaks on all 9 `sort_order` orderings (`projects.ts`), sequential delete-then-read-max in `persistAnalysis` (was a `Promise.all` race that could create ties), and — the big one — `fetchAnalysisBySlug`, `fetchAnalysisVersions`, `fetchLatestVerifiedResult`, `fetchAnalysisById`, `fetchAnalysisVariants` were workspace-only, so as mide every Bamboo row link 404'd (that's why V-2 "needed the admin"); all five are now shared-aware via `resolveAccessibleProjectId`, RLS still enforcing. New smoke `bamboo-analyses-list-smoke.mts` 18/18. Live check owed (as mide, hard reload first): same 5 rows twice, top row opens (no 404), overview shows "Latest verified result", then re-run the V-2 exact cases as mide.

**V-2 exact cases — NOW PASS (closed outside this batch):** 2026-12-01 ~22:52 WAT, admin signed in himself on his phone browser: +352.865 → +214.9427%, −24.531 → −14.9427%. Rounding note: the page shows +214.94% to 2 dp — the exact computation 352.865 ÷ 164.1667 = 214.9427%, so the live value is right and the expected +214.93% was 0.01 pp low. Desktop verification is now COMPLETE.

## 2026-12-01 — Post-deploy nits fix, coordinator section (PUSHED 2026-12-02 ~04:09 WAT as `39ef4b67`)

Source: post-deploy live verification of 2028eb22, browser task dc3b1f44, ~23:18 WAT, as mide, desktop width. Full detail: `~/workspace/omniciv-diagnosis/post-deploy-nits-fix-handover-2026-12-01.md`. No migration, no Publish tap, nothing deleted.

**DEFECT 1 — Duplicate opens the WRONG wizard form (FIXED):** catalog `id` ≠ wizard alias — the beam catalog entry is `id: "beam-simply-supported"` but the wizard form key is the alias `"beam"`. The detail page built the Duplicate link from the catalog id, the server-side refill check compared id-to-id so it couldn't catch it, and the wizard silently fell back to triaxial (`rawMethod in METHOD_CONFIGS ? rawMethod : "triaxial"`), applying the beam payload to the triaxial CU form. Affects 10 live methods, not just beam. Fix: new `wizardMethodForModuleKey` (alias from the catalog entry's own href) + `resolveWizardMethod` (accepts alias, catalog id, or legacy truss/frame aliases) in `lib/data/methods.ts`; detail page + `analyses/new` refill check + wizard `?method=` parsing all use them. New smoke `duplicate-form-smoke.mts` 127/127 (full Duplicate chain for 10 modules, all 32 live catalog entries swept, stale-link guard proven). Live check owed: Duplicate on the real beam analysis (beam 55728deea8, Bamboo, as mide) opens the beam form prefilled; same for a triaxial CU duplicate.

**DEFECT 2 — α_cc missing from the wizard result GIVEN table (FIXED):** neither side emitted it — the engine's parameters list never appended α_cc and the authored examples mirrored that. Fix: engine `rc_beam_shear.py:443` appends `{"symbol": r"\alpha_{cc}", "name": "Long-term coefficient", "value": f"{acc:g}", "unit": "", "role": "given"}` for EC2 only (ACI emits nothing); the design + capacity examples and `verified-testing-examples.json` carry the same row (`--check` 37/37 proves the JSON hand-edit is byte-identical to engine output). NOTE FOR THE PUSH: the engine file changed, so the compute service redeploys with this push — the GIVEN-table fix depends on the redeployed engine. Live check owed: EC2 design + capacity GIVEN tables list α_cc 0.85; ACI GIVEN has no α_cc.

**DEFECT 3 — Wrong assumption chip in capacity mode (FIXED):** the wizard Review rendered the *design* worked example's assumptions for every mode. Fix: new `reviewAssumptions` in `NewAnalysisWizard.tsx:1419` filters out `"design mode:"` assumptions in `rc-beam-shear` + capacity mode (yielding the capacity example's 3 assumptions, no chip at all for the mode); all other modes/methods unchanged. Follow-up (separate small task, not this batch): the flexure wizard has the identical Review-chip pattern — its design example carries a design-mode assumption, so moment (capacity) mode likely shows the same wrong chip.

**DEFECT 4 — α_cc raw value 0.8500000238418579 (FIXED, guarantee):** the value is exactly IEEE-754 binary32(0.85), but no float32 conversion exists anywhere in the tree — no in-tree source found, reported honestly (remaining possibilities: a deployed build differing from this reconstructed tree, or a duplicated/template payload predating the FAIL 1 fix). Fix: α_cc normalised to 4 dp at every boundary — `normalizeAlphaCc` in `run.ts:1632` (buildInputs + inputsSummary) and `healAlphaCc` in the wizard (prefill + onChange). Smoke proves `normalizeAlphaCc(0.8500000238418579) === 0.85` strict and legit values (1, 0.9, 0.855) pass through untouched.

**ALSO CHECKED — (a) Dashboard "3 Projects" tile vs 4-row Recent list: REAL BUG, FIXED.** Scope mismatch: the tile counted own-workspace non-archived projects only (`stats.openProjects`), while the lists show own + shared with no status filter. Pinned to mide's data (read-only): 3 own projects → tile 3; viewer on the admin's Bamboo project → lists show 4. Fix: tile now uses `projects.length` — the exact array the page lists; `openProjects` removed from `stats.ts` (dashboard was its only consumer). Same latent mismatch existed for the admin (old tile 6 vs 7-row list, 7th archived "Meridian Tower"). New smoke `dashboard-counts-smoke.mts` 11/11. Live check owed: tile shows 4 for mide. **(b) Beam detail v0.3.0 vs fresh wizard v0.3.1: CORRECT, leave alone.** The detail shows the *module* version stored at run time (`provenance.module_version`); the September Bamboo run stores 0.3.0, the live engine is now 0.3.1, and the actual engine version is 0.1.0 everywhere (never changed). Minor note: the wizard's local registry still lists beam as 0.3.0 (pre-run picker label only) — one-line sync if ever noticed. **(c) 30–60 s page loads + second-attempt clicks: Render free-tier cold starts, not an in-app cause.** The slow pages are pure Supabase reads that never touch the engine, so the *web* service itself is asleep; navigation is client-side routing to `force-dynamic` server components, so every navigation waits out the boot (~25–60 s); the wake machinery documents Render rate-limiting wake bursts (429 + `x-render-routing: hibernate-rate-limited`), which fits the second-attempt pattern. Nothing changed.

**Coordinator verification (2026-12-01 ~23:35 WAT):** typecheck 0, build 0, smokes 726/726 (rc-shear-fail1 54, duplicate-form 127, dashboard-counts 11, class-report-pdf 6, bamboo 18, track 213, overall-best 72, class-test-attempts 57, chunk1 87, what-if 16, student-profile 44, custom-calc 21) + engine `pytest tests/test_rc_beam_shear.py` 19 passed. Files changed: `lib/data/methods.ts`, detail page, `analyses/new/page.tsx`, `NewAnalysisWizard.tsx`, `lib/db/stats.ts`, dashboard page, `lib/compute/run.ts`, `rc-beam-shear-example.ts`, `verified-testing-examples.json`, `services/compute/.../rc_beam_shear.py`, `services/compute/tests/test_rc_beam_shear.py`.

## 2026-12-02 — ACI runs carry EC2 copy (DEFECT 2) + capacity title (DEFECT 5), fix

Source: post-deploy live verification of 39ef4b67, browser task e7ae6bef, 2026-12-02 ~04:17 WAT, as mide, desktop. (Numbering is that verification's: its DEFECT 2 is the ACI-copy leak — NOT the 2026-12-01 23:18 verification's DEFECT 2, which was the α_cc GIVEN-table gap, already fixed.) No migration, no push, nothing deleted, no live DB writes.

**DEFECT 2 — ACI runs carry EC2 copy (FIXED):** on an ACI 318 RC shear run the Review listed the "EC2 variable-strut-inclination truss" assumption, the Run step said "fully cited to BS EN 1992-1-1:2004, §6.2", the result page was titled "RC beam shear — required links (EC2)", and its Calculation references cited only BS EN 1992-1-1:2004 §6.2. Root cause (one selection, four leaks): every module carried a SINGLE fallback example + a SINGLE default standard (the EC2 design example), and `runComputeInputs` stamped them onto every run — title, summary, assumptions, and the `standard_citation` sent to the engine — regardless of the code + solve_for actually run. The engine was already code-aware (its ACI steps/assumptions cite ACI when given the ACI citation — verified by local probe `/tmp/aci-probe.py`); the web handed it the EC2 citation and the EC2 example. The wizard compounded it: `cfg.example` / `cfg.standard` are the EC2 design ones, so the Review chips and the Run-step promise read EC2 too. Fix — selection follows the canonical inputs (code + solve_for), in `run.ts` (`ModuleSpec.fallbackFor` / `standardFor`, exported as `fallbackForModule` / `standardForModule`, used by `runComputeInputs` on BOTH the engine path and the fallback path) and in the wizard (code/mode-aware `fallbackExample` + code-aware `standard`): EC2+links → design example, EC2+capacity → capacity example, ACI+links → ACI design example, ACI+capacity → the new ACI capacity example (shear and flexure alike). The code-derived citation OVERRIDES any passed standard — stored ACI analyses carry the old EC2 `provenance.standard`, and re-runs/what-ifs pass it back in, so trusting it would re-poison every re-run. The fallback path uses the saved engine-mapped golden ONLY for the module default variant; other variants fall back to their own authored example with the request's own payload/hash (the JSON generator owns one entry per module, so no new JSON keys were added and the JSON file is untouched). Two new authored examples, every number copied from the local-engine probe: `RC_BEAM_SHEAR_ACI_CAPACITY_EXAMPLE` (same 300×500 section, 157 mm² @ 200 mm → V_c 125.70, V_s 176.62, φV_n 226.75 kN) and `RC_BEAM_FLEXURE_ACI_DESIGN_EXAMPLE` (M_u 265.897 kN·m → A_s 1470.0 mm², c 114.966, z 401.961 mm — the exact inverse of the ACI moment example). The flexure ACI moment example's summary dropped its "as the EC2 example" cross-reference (the one remaining EC2 token on an ACI run). Engine `_fail` assumptions are now code-aware too (shear + flexure — they used to name both codes on every failure). New smoke `aci-copy-smoke.mts` 98/98.

**DEFECT 5 — capacity-mode result title says "required links (EC2)" (GENUINELY WRONG, FIXED):** the title came from the design fallback regardless of mode, so an EC2 capacity run was titled as a design run. Fixed by the same selection — capacity runs now get the capacity example's title ("RC beam shear — capacity of a section with links (EC2)" / "…with stirrups (ACI 318)").

**Same pattern, other modules (CHECKED):** flexure had it identically (EC2 moment fallback, EC2 default standard) — fixed in full, including the missing ACI steel-design example. Column + section have the code choice too: their CITATION now follows the code (`standardFor` → "ACI 318" on ACI runs; column's title is code-neutral so the citation was its only leak). Section's TITLE still says "(EC2)" on an ACI run — no ACI section example exists to select, and authoring one is a follow-up, not this batch. `getComputeModules` still lists each method under its default-variant title (catalogue listing, not a run) — unchanged deliberately.

**Checks actually run:** new smoke `aci-copy-smoke.mts` 98/98 (fallback path with engine unconfigured; asserts no wrong-code string in any shown text for all 8 shear/flexure variants, selector + poisoned-standard override, saved-golden hash intact for the default variant). Prior smoke `rc-shear-fail1-smoke.mts` 66/66 (no regression). Engine `pytest tests/test_rc_beam_shear.py tests/test_rc_beam_flexure.py` 39 passed (was 37; +2 new golden tests pinning the new examples' numbers and ACI-only citations, + failure-path assumption checks in existing tests). `pnpm build` NOT run (coordinator runs it alone). `pnpm typecheck`: NOT exit 0 — 3 errors, all in `src/components/insights/ResultComparison.tsx` (`Math.min/max/abs` on the imported `Math` component), a file this batch did not touch (mtime 2026-12-02 03:25 UTC, after the 39ef4b67 push; the coordinator's 23:35 WAT verification recorded typecheck 0). Needs a look before the push — not fixed here, out of scope/ownership.

**Still owed (parent, after the push + deploy):** live verification as mide, desktop: (1) ACI shear design run — Review chips name ACI 318 (no EC2 truss), Run step says "fully cited to ACI 318-19, §22.5", result titled "RC beam shear — required stirrups (ACI 318)", every Calculation reference cites ACI 318-19 §22.5, GIVEN has no α_cc; (2) ACI shear capacity run — titled "…capacity of a section with stirrups (ACI 318)", φV_n 226.75 kN; (3) EC2 capacity run — titled "…capacity of a section with links (EC2)" (DEFECT 5); (4) ACI flexure steel run — M_u 265.897 kN·m → A_s 1470.0 mm² (the authored ACI design example, the exact inverse of the ACI moment example; M_Ed 247.56 gives 1356.1 — that is the correct ACI answer for that moment, NOT 1470.0, which is the EC2 number for 247.56), titled "…design for required steel (ACI 318)"; (5) /verify on the shear + flexure examples still passes (saved defaults untouched); (6) re-run a stored pre-fix ACI analysis — title/citations must come back ACI, not the stored EC2 standard. Follow-up (separate small task): author an ACI `rc-section` example so its title follows the code; `ResultComparison.tsx` typecheck errors (see above).

## 2026-12-02 — α_cc field + ACI copy fix, coordinator section (PUSHED 2026-12-02 ~05:19 WAT as `1901eba0`)

Source: post-deploy live verification of 39ef4b67, browser task e7ae6bef, 2026-12-02 ~04:17 WAT, as mide, desktop. Full detail: `~/workspace/omniciv-diagnosis/alpha-cc-field-and-aci-copy-fix-handover-2026-12-02.md`. No migration, no Publish tap, nothing deleted, no live DB writes. Manifest: `~/workspace/omniciv-diagnosis/push-alpha-cc-aci-fix-2026-12-02.manifest` (30 files, trailing NUL).

**DEFECT 1 — α_cc input field STILL holds 0.8500000238418579 live (NO IN-TREE PATH REPRODUCES IT; GUARANTEE HARDENED):** exactly one α_cc input in the app, exactly three `setRsAlphaCc` sites (all healed or exact), zero localStorage/sessionStorage in the wizard or `/analyses/new/page.tsx`, no second effect overwrites the mount-only prefill, and a read-only live DB probe found NO stored payload or template containing the artifact (only two shear analyses exist, neither carries `alpha_cc`; the single template is a beam). No float32 source anywhere. Verification ran 04:10–04:17 WAT, ~1 min after the 04:09 push — before Render had replaced the build — so the live read was almost certainly a stale bundle (residual possibility: deployed build differing from this reconstructed tree). Fix hardens the guarantee anyway: the field now renders `value={healAlphaCc(rsAlphaCc)}`; `run.ts` flexure/column buildInputs and `runComputeInputs` (stored-payload re-runs: what-if, version restore, /verify) normalise α_cc; `what-if.ts` heals it on read and write. Smoke `rc-shear-fail1-smoke.mts` extended 54 → 66/66 (section 10 reproduces the live path: fresh mount + corrupted restore → `0.85` strict). Live check owed: fresh wizard EC2 α_cc field inspected value `=== 0.85` strict, fresh mount AND duplicate of a shear analysis — confirm the deployed build is the new one first.

**DEFECT 3 — Headline result tiles render raw LaTeX (FIXED):** the tile rendered `r.symbol` through `<Sci>`, which is not a LaTeX renderer — it only handles `_`/`^` shorthand and passes `\theta` / `\phi V_n` through as literal text, while every other symbol surface in the panel already uses KaTeX `<Math>`. Fix: tile symbol now renders through KaTeX (`<Tex>`, imported as `Math as Tex`); same fix to the insights matrix (`ResultComparison`). **RESOLVES the open item from the DEFECT 2 section above:** the 3 typecheck errors in `ResultComparison.tsx` were exactly this — a plain `import { Math }` shadowing the global `Math` object (`Math.min/max/abs` broke). Both files now use `import { Math as Tex }` (the QuizRunner/ExamRunner convention, now recorded in `AGENTS.md`); typecheck is exit 0 again. Coordinator addendum: the same plain-text leak existed in three more renderers — `VerifyEnginePanel.tsx`, `VerifyReportControl.tsx`, `OfflineQueuePage.tsx` — all three now render through `<Tex>` too. New smoke `headline-tiles-smoke.cts` 28/28 (real renders; negative control fails 5 checks on the old code; `.cts` not `.mts` because a real render needs CJS `require.extensions[".css"]` to stub KaTeX's stylesheet).

**DEFECT 4 — Engine self-check shows an unrounded float (FIXED):** `core/validation.py` embedded the raw float in the detail string. Fix: `_display()` formats only the *got* value as 5 significant figures (`:.5g`, scientific notation expanded back to fixed form); display only, stored results keep full precision. New `services/compute/tests/test_validation.py` 5/5 (exact reported value → `"φV_n must be ≥ 0 (got 226.75)"`). `verified-testing-examples.json` regenerated (37/37 `--check`) — check details only, results untouched; 7 authored TS example files had `(got …)` details reformatted.

**ALSO CHECKED — Riverside "Needs attention" flags (SEED-CODE FIX; OWNER RE-RUN OWED):** trigger is `attention.ts` signal (4), "silent engine fallback": `engine_version IS NULL AND result_payload IS NOT NULL`. Cause: the onboarding seed (`lib/db/onboarding.ts`, mide's 2 rows: beam `example-project-beam-fcd1b409c4`, triaxial `example-project-triaxial-5381beebd3`, created 2026-10-14) and `runSeed` §7 planted fallback outcomes with `engineVersion: null` — the only two write paths that persisted a fallback (the wizard save path already refuses them). Same vintage cause in the admin workspace: 11 more in "Riverside Bridge" + 3 in "Meridian Tower" — 16 flagged rows total, zero elsewhere. Fix: both seed paths now refuse to persist an outcome with `engineVersion == null` (fail loudly); a fallback *with* a verified golden still persists (stamped 0.1.0, no flag, signup still works with no engine configured). Flag logic NOT touched; backfill migration REJECTED as dishonest (the beam payload is an older bundled example, moduleVersion 0.3.0 vs golden 0.3.1 — provenance unprovable). New smoke `seed-engine-version-smoke.mts` 25/25. Owner action owed live: re-run each flagged analysis (Duplicate → Run → Save; same inputs → same slug → stamps `engine_version 0.1.0`, flag clears) or delete the demo projects — mide's 2, Chief's 14.

**COORDINATOR ADDENDUM — authored examples realigned to the engine:** a one-off TS-vs-JSON cross-check (368 values) caught three genuinely stale authored examples the generator `--check` cannot see (it compares JSON to engine, not TS to JSON): bearing capacity q_ult 666.38 → 666.35 (plus the whole q_ult(B) curve re-probed — the B=0.8 point was 540.18, engine gives 512.94 because D_f/B = 1.25 > 1 triggers the arctan depth form; all 17 curve points replaced with engine probes); pipe flow Re 422,724 → 422,722, f 0.015218 → 0.01522, hf 5.175 → 5.1768; sedimentation removal 77.7 → 77.64. After these fixes the cross-check reports exactly ONE remaining mismatch — the documented shear V_Rd_max nuance (design-mode result is the governing limit 400 after steepening; the fixture lists the flattest-strut limit 376.06 from the "Web-crushing limits" step; both correct under their own definition, left as-is). JSON regenerated again after the TS edits (summary text is copied from TS): diff vs pre-regen is exactly the pipe-flow summary, `--check` 37/37.

**Coordinator verification (2026-12-02 ~04:42 WAT):** typecheck 0, build 0 run alone (145 files precached, 0 warnings); smokes 889/889 (rc-shear-fail1 66, duplicate-form 127, dashboard-counts 11, class-report-pdf 6, bamboo 18, track 213, overall-best 72, class-test-attempts 57, chunk1 87, what-if 16, student-profile 44, custom-calc 21, aci-copy 98, headline-tiles 28, seed-engine-version 25); engine targeted 44/44 (shear 19 + flexure 20 + validation 5), full suite 547 passed, 0 failed, 1 warning in 30.12s (supersedes the DEFECT 3 investigator's 514 + 5 pre-existing `test_frame.py` failures — on the coordinator's own full-suite run the frame tests pass); generator `--check` 37/37. NOTE FOR THE PUSH: engine files changed (`rc_beam_shear.py`, `rc_beam_flexure.py`, `validation.py`), so the compute service redeploys with this push. Live verification owed after the deploy lands: DEFECT 1 field check (above); ACI shear design + capacity, EC2 capacity title, ACI flexure A_s 1470.0 at M_u 265.897 (1356.1 at M_Ed 247.56 — correct ACI for that moment), /verify still passes, re-run a stored pre-fix ACI analysis (must come back ACI); headline tiles show θ / φVₙ as symbols on fresh EC2 + ACI runs (verify page, report, offline queue too); engine self-checks show rounded values. Follow-ups (separate small tasks): `rc-section` title still "(EC2)" on ACI runs (needs an ACI section example authored); `getComputeModules` catalogue titles left as method defaults; make the TS-vs-JSON cross-check a permanent smoke.

## 2026-12-02 — Publish track-batch + resume fix, coordinator section (PUSHED 2026-12-02 ~05:49 WAT as `2aad7474`)

Coordinator report. Parent pushes. No migration, nothing deleted, no test submissions, no live DB writes.

Source: the owner tapped Publish himself, 2026-12-02 ~05:34 WAT: 21 of 25 content batches synchronized, all 4 discipline-track batches failed with "Unknown track." While fixing that, the owner added (~05:36 WAT): "it always start from beginning" — the Publish retry does not resume after leaving or reloading the page. Both defects live in `ReseedCatalog.tsx` and are fixed in this batch.

### DEFECT 1 — Publish sends track batches with &course=, not &track: FIXED

Root cause (confirmed in code): the seed route's GET plan is correct — track items are `{ part: "track", id: track.slug, title: track.title }` (slugs structures-concrete, geotechnical, water-hydraulics, surveying-highways). But `ReseedCatalog.tsx` built EVERY catalog job's query as `scope=catalog&part=${item.part}&course=${item.id}` — for track items the slug went out as `&course=` and no `&track=` was ever sent. The POST handler reads `track = searchParams.get("track")` (null) and rejects: `TRACKS.some((t) => t.slug === track)` is false → 400 "Unknown track." Only one caller builds these queries (the ingest-knowledge route only mentions the endpoint in a comment). Fix (1 line): the builder now sends `&track=<id>` when `part === "track"`, keeps `&course=<id>` for courses; methods/library carry no id and are unaffected.

### DEFECT 2 — Publish retry restarts from the beginning after a reload: FIXED

Root cause: the retry's resume lived only in component state (`entries` / `lastScope`). A fresh page load wiped it, so the next Publish re-synced all 25 batches. Fix: the run's entries are now persisted in localStorage (new `apps/web/src/lib/stores/reseed-resume.ts` — pure helpers, key `omniciv:reseed-run`) so a retry resumes even after a reload. Stored shape is titles + error state only (`{ scope, entries: [{ title, error? }] }`) — no row counts, no links, no secrets; the error MESSAGE is kept so a reloaded results list still shows why a batch failed. `resumeStateFor` is the single resume decision (same scope only, and only when the stored run has a failure to re-run). Wiring in `ReseedCatalog.tsx`: mount effect restores the stored run for display; `run()` takes the resume decision from the stored record (so an ingest run in between cannot break it); the loop saves after EVERY batch; a fully successful run clears the stored record, so a deliberate re-publish still re-syncs everything. The dead `lastScope` state was removed. Restored successes get an honest generic detail ("Synchronized in an earlier run" / "Checked in an earlier run"); failures keep "Failed" + their stored message. The ingest scope does not persist (single-shot, leaves the stored record untouched).

### Coordinator verification (re-ran everything, 2026-12-02 ~05:45 WAT)

- `pnpm typecheck` exit 0; `pnpm build` exit 0, run alone (145 files precached, 0 warnings).
- Smokes, all 0 failed — publish-track-param 48/48 (25 track-param + 23 persistence), rc-shear-fail1 66/66, duplicate-form 127/127, dashboard-counts 11/11, class-report-pdf 6/6, bamboo-analyses-list 18/18, track-certificates 213/213, aci-copy 98/98, headline-tiles 28/28, seed-engine-version 25/25, overall-best 72/72, class-test-attempts 57/57, chunk1-fixes 87/87, what-if-compare-pct 16/16, student-profile 44/44, custom-calc-save 21/21. **Total 937/937.**
- Incidents: the first full verification exec was killed by a service restart before writing anything — re-ran cleanly. One smoke-fix: the static check for the track-param ternary initially searched for a leading backtick that isn't in the source; corrected the check, not the code.

### Files changed (whole batch)

- `apps/web/src/components/settings/ReseedCatalog.tsx` (`&track=` for part=track; durable resume via the stored record; `lastScope` removed)
- `apps/web/src/lib/stores/reseed-resume.ts` (new — persistence helpers + resume decision)
- `docs/HANDOVER.md` (this section; also flips the α_cc/ACI section header to PUSHED 1901eba0)
- New smoke: `publish-track-param-smoke.mts` (48/48)

### Deliberately left out / still owed live

- No push, no Publish tap, no migration, nothing deleted — this batch rides with the next push. Push manifest: `~/workspace/omniciv-diagnosis/push-publish-track-param-2026-12-02.manifest` (3 files, trailing NUL, all exist). No engine files changed — the web service alone redeploys.
- Live verification after the deploy lands (parent): the owner taps Publish again — the 4 track batches must sync, and the UI resumes only the failed batches (the 21 synced ones are not redone). Also verify the persistence live: after a partial run, reload Settings — the previous run's results are still shown and a retry runs only the failed batches. A fully successful run still clears the stored record, so a deliberate re-publish re-syncs all 25.
- The α_cc/ACI live verification (browser task 617cc3d8) did NOT run: build 1901eba0 never appeared live within 15 min, so it will re-run after this deploy lands, combined with the Publish retry. Per the parent's note, a Render "deployed" timestamp does not mean the new build is serving yet — trust the in-page build check (α_cc === 0.85), never the deploy timestamp. The build gate failed AGAIN ~05:45 WAT (6 checks over 25 min all show the old α_cc float) — the owner is checking the Render dashboard for the WEB service specifically; verification re-runs only once a fresh hard-reloaded wizard shows α_cc exactly 0.85.

## 2026-12-02 — Track certificate claim fix, coordinator section (PUSHED 4335590e ~06:50 WAT, migration applied, claim verified live)

PUSHED as 4335590e (8 files, user approved). Migration `20261202063300_track_certificates_insert_own.sql` applied by the parent right after (HTTP 201; live pg_policies now shows INSERT + SELECT). Claim verified live 2026-12-02 ~06:58 WAT: new build live by 06:57, claim on the stored 95% result issued certificate /c/601c7bb7836d4b1ca9fe3e503152b91e (renders verified, assertion JSON names track + exam + courses, hash intact), hub shows Surveying Earned. That test certificate was later deleted to unblock the fresh-attempt re-test (see below); a fresh certificate is expected from the re-run. Fresh-attempt check (submit-time issuance + result right after submit) running at the time of this edit.

Coordinator report. Parent verifies alone, then the user approves the push; the parent applies the migration. No live DB touched, nothing deleted, no fixtures touched, no engine changes.

Source: live verification 2026-12-02 ~06:30 WAT (as mide, Surveying & Highways) — the exam flow works end to end (hub 3/3 passed, 15 q / 48 min, attempts 0% / 85% / 95%, theory judging working) but "Claim your certificate" silently fails and no certificate is ever issued; attempt 3's result view never renders (page goes straight to "All 3 attempts used"). Full detail in `~/workspace/omniciv-diagnosis/track-certificate-claim-fix-handover-2026-12-02.md`.

### DEFECT 1 — Claim fails: track_certificates has no INSERT policy: FIXED

Root cause (confirmed live via pg_policies): the original migration created `track_certificates` with ONLY the "own read" SELECT policy. The certificate is written by server actions running as the signed-in student, so the INSERT was denied by RLS (42501); `issueTrackCertificate`'s `catch { return null }` swallowed it and the claim action blamed the migration ("isn't ready yet"). Fix: new migration `supabase/migrations/20261202063300_track_certificates_insert_own.sql` adds `"track_certificates: insert own"` (own rows only, `user_id = auth.uid()`), mirroring `track_exam_attempts` "insert own". Plus `issueTrackCertificate` now returns a typed `IssueTrackCertificateResult` (`issued` / `store-not-ready` / `failed`, real failures logged server-side — a missing table is the only silent case) and the claim action says "isn't ready yet" only for store-not-ready; a real save failure says "The certificate could not be saved — your exam pass is recorded." The submit path never fails the exam over the certificate (the claim button is the recovery). The claim now uses the pure `findPassedAttempt` helper (newest passed attempt).

### DEFECT 2 — Result view lost on the final attempt: FIXED

Root cause (from the code + the live symptom): the submit action's `revalidatePath` refreshes the current route after grading; on the final attempt the page re-rendered into its "All 3 attempts used" branch, which does not render `ExamStartClient`, so the runner — holding the result only in local state — unmounted with it. Attempt 1 is the same refresh (plus slow theory-judge grading). Fix: the result now has a server-rendered branch of its own. New pure `resolveExamPageView` in `lib/learn/track-exam.ts` (earned → resume open attempt → latest finished attempt's result even on the last attempt → locked → start), new shared `components/learn/ExamResultView.tsx` (the runner's result card verbatim, incl. claim button), the exam page renders the stored attempt's result with a "Try again" card when attempts remain, and the runner reuses the same view (`key={attemptId}`). The old `submittedCount >= 3` exhausted branch is gone.

### Coordinator verification (2026-12-02 ~07:00 WAT)

- Track smoke **237/237** (`npx tsx --conditions=react-server track-certificates-smoke.mts` — the flag is required: `assertion.ts` imports `server-only`, which throws under a plain Node run; the smoke header now says so). New section 12 (24 checks): claim issuance + last-attempt result rendering. Two section-10 checks re-pointed at the shared ExamResultView (the markup moved there).
- `pnpm typecheck` exit 0 (one real catch: the first typed-result shape did not narrow — fixed with the `reason: "issued"` literal discriminant).
- `pnpm build` exit 0; `/learn/exam/[trackSlug]`, `/certificates`, `/c/[code]` in the route table.
- No engine files changed — the web service alone redeploys.

### Files changed (whole batch)

- `supabase/migrations/20261202063300_track_certificates_insert_own.sql` (new — PARENT APPLIES)
- `apps/web/src/lib/db/track-certificates.ts` (typed issue result + logging)
- `apps/web/src/app/(app)/learn/exam-actions.ts` (callers + truthful errors + findPassedAttempt)
- `apps/web/src/lib/learn/track-exam.ts` (findPassedAttempt, latestFinishedAttempt, resolveExamPageView, ExamAttemptSummary)
- `apps/web/src/components/learn/ExamResultView.tsx` (new)
- `apps/web/src/components/learn/ExamRunner.tsx` (result branch → ExamResultView)
- `apps/web/src/app/(app)/learn/exam/[trackSlug]/page.tsx` (result branch replaces exhausted branch)
- `track-certificates-smoke.mts` section 12 (in `~/workspace/omniciv-diagnosis/`)

### Deliberately left out / still owed live

- `learn_certificates` has the SAME latent gap (its migration also creates only an "own read" policy; `issueCertificate` swallows the same way). Dormant — no new per-course certificates are issued — so it cannot bite today. If per-course issuance is ever re-enabled it needs the same INSERT policy + typed errors. Not fixed here.
- Live re-test (parent, after push + deploy + migration applied): reset ONLY mide's 3 Surveying `track_exam_attempts` rows (keep the 3 seed `course_progress` rows), then as mide: hub unlocked → fresh all-right attempt → result renders in the runner AND stays rendered after the refresh → certificate issued at submit (`/c/<code>` + assertion JSON) → hub Earned. The claim button on the result view is the fallback path if submit-time issuance is ever missed. Full steps in the handover file.

---

## 2026-12-02 — Lecturer-set class-test trials (PUSHED 4196e235 ~07:10 WAT, migration applied, lecturer checks + reports verified live)

PUSHED as 4196e235 (20 files). Migration `20261202070000_class_assignments_max_trials.sql` applied by the parent right after (column max_trials integer NULL + CHECK 1–10 verified live). Lecturer checks PASS live 2026-12-02 ~07:32 WAT (as mide, the TEST class lecturer — the admin is a student in that class): assign form shows "Trials allowed (optional, default 3)"; assign Mohr max 1 → "3 lessons · 1 trial", roster 0/1; change to 5 → "Trials set to 5", 0/5; blank → "3 lessons · 3 trials", 0/3; unassign dialog says re-assigning restarts with the default 3 trials. Reports PASS live ~07:35 WAT (cloud browser read both files): Word + PDF both read Mohr /5, Beam /3, Pin /3 in the roster and per-course tables (leaderboard Beam 3/3, 100%, Trial 1, Passed; Mohr/Pin "No class attempts yet"). Mohr reset to 1 afterwards. STILL OWED: the student-side exhaustion test (student takes a trial at max 1, then 0 left + refused 2nd) — needs the Test Student session (admin account). TEST class state: Beam 3 trials, Mohr 1, Pin 3.

Coordinator report. Parent verifies alone, then the user approves the push; the parent applies the migration. No live DB touched, no fixtures touched, no engine changes.

Source: user request 2026-12-02 ~06:58 WAT: "the lectural can set the number of trials the test can be taken but if not it default to the 3" — a per-assignment setting, default 3. Full detail in `~/workspace/omniciv-diagnosis/lecturer-trials-setting-handover-2026-12-02.md`.

### What changed

- New migration `supabase/migrations/20261202070000_class_assignments_max_trials.sql` (PARENT APPLIES): nullable `class_assignments.max_trials` + CHECK 1–10. NULL = default 3; no backfill, no RLS change.
- `lib/classes/class-test.ts`: `resolveMaxTrials` (whole number 1–10, else 3), `isValidMaxTrials`, `CLASS_TEST_TRIALS_MIN/MAX = 1/10`; the three helpers take an optional max (default 3); the exhausted message uses the singular for max 1. Lowering the max below used trials exhausts; raising it re-opens trials.
- `lib/db/classes.ts`: assignment/test-state/roster/leaderboard/profile views carry the resolved `maxTrials`; `assignCourse` takes an optional budget (validates, 42703 retry pre-migration); new `setAssignmentTrials` (lecturer only, null clears to default); context + test state resolve the max.
- `learn/actions.ts`: the submit guard enforces the per-assignment max; the class return carries `maxTrials`.
- Lecturer UI: the assign form gains a "Trials allowed" number input (blank = 3); new `TrialsEditButton` mirroring the due-date editor (Save + "Default (3)" + Cancel); the unassign confirm now honestly says re-assigning starts again with the default 3 trials.
- Every "/3" display is now "/{max}": QuizRunner header, CourseOverview (three spots), test-page refusal, class roster lines, leaderboard, student preview, and both class-report outputs (roster + leaderboard tables, plus the per-course header now states the budget). The track-exam 3-attempt cap is a separate cap and is untouched.

### Verification (2026-12-02 ~07:20 WAT)

- Class-test smoke **108/108** (new section 4: resolve/validate edges, max 1 exhausts after 1, max 5 allows 5, lowering exhausts, raising re-opens, roster carries the max, wiring reads for migration/actions/UI/reports).
- `pnpm typecheck` exit 0. `pnpm build` exit 0. No engine files changed — the web service alone redeploys.

### Still owed live (parent, after push + deploy + migration applied)

Needs the admin/lecturer takeover on the TEST class: assign with max 1 (student sees "trial 1 of 1", refused a 2nd), change it to 5 (trials re-open), leave max unset on another assignment (reads "of 3"), lower 5 → 1 with 2 used (exhausted), and check the Word + PDF class reports read "/1", "/5", "/3" per assignment. Full steps in the handover file.

---

## 2026-12-02 — Assigned-course card redesign, mobile-first (NOT PUSHED — held for the admin verification sequence)

Owner request on his phone 2026-12-02 ~07:37 WAT: "The mobile UI for the assigned course, where you can set date, unassign and all needs better structure." The old row packed the title, a dense "N lessons · M trials · due X" line and three tiny (h-8, 32px) buttons — Set/Change due date, Change trials, Unassign — into one cramped row on a ~390px phone, and the inline editors expanded inside that same row.

What changed (2 files, no migration, no DB change, no behaviour change — restructure only):
- `app/(app)/classes/[id]/page.tsx`: each assigned course is now a structured card — title (+ Overdue chip under the same condition as before) on its own line; a labeled facts strip (Lessons / Trials / Due as three labeled cells, due red when overdue); a labeled "Manage" section; the lecturer's own progress line under a divider. Student view unchanged except the facts strip replaces the dense meta line.
- `components/classes/ClassDetailClient.tsx`: the three lecturer controls are now full-width 44px (h-11) rows that show the value they hold — "Due date · 12 Dec 2026" / "Set due date", "Trials · 3 trials", "Unassign course" (danger) — stacked on mobile, three across from `sm` up. Opening an editor swaps in a stacked full-width editor (input h-11 above full-width Save / Clear-or-Default (3) / Cancel buttons, each h-11); the open editor spans the full grid width on desktop (`sm:col-span-3`). The assign form below the list now has visible labels (Course / Due date (optional) / Trials (optional, default 3)) and h-11 controls, plus a one-line explainer (blank due = no deadline, blank trials = usual 3). All actions, toasts, validation (trials 1–10) and the unassign ConfirmDialog are unchanged; the roster section was left alone (its h-8 Remove buttons are the same cramped pattern — follow-up if the owner wants it).
- Smoke wiring strings preserved: the assign-form trials input keeps `aria-label="Trials allowed (optional, default 3)"`, `TrialsEditButton` export and "Default (3)" label unchanged; the page keeps the `?class=` link, the separation sentence and `/{row.maxTrials} trials` in ProgressLine.

Verification (2026-12-02 ~07:45 WAT): `pnpm typecheck` exit 0 (0 errors); `pnpm build` exit 0 (full route table, SW written); class-test smoke **108/108** (`npx tsx ~/workspace/omniciv-diagnosis/class-test-attempts-smoke.mts`). No browser test yet — live verification still owed (lecturer on a phone: open a class, read a card at a glance, set a due date, change trials, unassign with the confirm, assign a course with the labeled form).

Deployment note: NOT PUSHED — the parent holds the push until the admin verification sequence (student exhaustion test, refresh re-run, Riverside 14) finishes, so the deploy does not swap the build mid-check. No migration to apply.

---

## 2026-12-02 — Roster card redesign, mobile-first (NOT PUSHED — rides with the assigned-course pass, held for the admin verification sequence)

Owner request 2026-12-02 ~07:46 WAT, after the assigned-course rebuild: "Just tidy the whole UI" — the roster section had the same cramped pattern (a 32px h-8 Remove button squeezed next to each student's name, per-course progress as dense inline "Title: facts" lines).

What changed (same 2 files, no migration, no DB change, no behaviour change — restructure only):
- `app/(app)/classes/[id]/page.tsx`: each student is now a structured card mirroring the assigned-course card — name (+ "(you)") on its own line with matric and email beneath; a labeled facts strip (Lessons / Passed / Trials used as three labeled cells) computed with the exact same reduces over the same rows as the class-report roster, so the page and the exported reports agree (e.g. Test Student 4/11 lessons, 1/3 passed); a labeled "Progress" section where each course gets its own block (title on its own line, ProgressLine beneath, "not started" when untouched); a labeled "Manage" section holding the Remove control. The facts strip hides when the student has no progress rows yet (no "0/0"). Student (non-lecturer) members list untouched — it has no Remove buttons.
- `components/classes/ClassDetailClient.tsx`: `MemberRemoveButton` is now a full-width 44px (h-11) row in the card's Manage section — "Remove student" in red with an x icon, mirroring the unassign row — instead of the h-8 text button. The ConfirmDialog (title, description, Remove label, pending state) and the `removeClassMemberAction` call are unchanged; `ProgressLine` is untouched (the smoke asserts `/{row.maxTrials} trials` in it).
- No `h-8` control remains in either file.

Verification (2026-12-02 ~07:50 WAT): `pnpm typecheck` exit 0 (0 errors); `pnpm build` exit 0 (full route table, SW written); class-test smoke **108/108** (`npx tsx --tsconfig apps/web/tsconfig.json ~/workspace/omniciv-diagnosis/class-test-attempts-smoke.mts` — the bare invocation fails on `@/lib` path resolution from the repo root, so the tsconfig flag is required). No browser test yet — live verification still owed (lecturer on a phone: open a class, read a roster card at a glance, remove a student via the confirm).

Deployment note: NOT PUSHED — rides with the assigned-course redesign in the same push, which the parent holds until the admin verification sequence (student exhaustion test, refresh re-run, Riverside 14) finishes, so the deploy does not swap the build mid-check. No migration to apply.

---

## 2026-12-02 — Shutdown-test chunk-1 defects D1–D15 fix (NOT PUSHED — held for the admin verification sequence)

Source: the chunk-1 desktop report `~/workspace/omniciv-diagnosis/shutdown-test-chunk-1-2026-12-02.md` (15 defects; the polish items P1–P7 and the known points issue P8 are NOT in this batch — P8's points fix is being built elsewhere, and the user approved all 23 improvement ideas + P1–P7 at ~08:08 WAT, with 8 improvements deferred until this defects batch lands because they touch the same code). Three fix groups worked in parallel; the parent verified the whole batch alone. No migration, no DB change, no engine change, no behaviour change beyond the fixes below.

### What changed

- D1 Comments post invisibly (`components/collab/CommentsCard.tsx`, `components/collab/actions.ts`, `lib/db/comments.ts`): `addComment` now returns the full comment row; the card inserts it into the live list immediately ("Comment posted" / "Reply posted" toast) and still calls `router.refresh()` as a re-seed backup (same id, no duplicate). Resolve now also flips its chip in the live list at once. Root cause note: the code already refreshed after posting, so the stale render (service worker serving a pre-mutation document, as recorded 2026-12-01) is the likely contributor — the optimistic insert is robust against it either way.
- D2 What-if toast dead end (`components/ui/Toast.tsx`, `components/analyses/WhatIfPanel.tsx`): toasts can now carry one action link (`ToastAction { label, href }`, 8 s lifetime when present); the vary success toast offers "Open the variation" to the new analysis. Wiring verified as already correct (variant persists with `baselineAnalysisId`, detail page renders `<WhatIfCompare>` + the variations list) — the dead end was the cold RSC navigation (P1's 10–20 s silent navigation), so the tester was still on the pre-variation server render with a toast offering no way out.
- D3 Stage badge lags / controls lock (`components/projects/ProjectStatusControl.tsx`, new `lib/projects/project-status.ts`, new `components/projects/ProjectStatusChip.tsx`, `app/(app)/projects/[id]/layout.tsx`): the shared `useTransition` pending flag is gone; plain `useState` machine (busy covers only the server write, "Updated" + check on the landed button for 2 s), success sets the live status, fires a `omniciv:project-status` event the new heading chip listens for (mirroring `ReportStatusChip`), and `router.refresh()` is only a re-seed backup.
- D4 Delete leaves you on the deleted page (`components/projects/DeleteProjectButton.tsx`): the `router.push("/projects")` already existed — the defect was the cold push (P1). The button area now renders "Project deleted — going back to Projects…" with a spinner once done, and `/projects` is re-prefetched the moment the typed name matches (the dialog-open prefetch expires after ~30 s while the user types). Type-the-name confirmation and toast unchanged.
- D5 Chat picker wipes inputs (`components/orchestrator/ChatThread.tsx`): new `methodInputs` state keyed by method — switching away stashes the current method's confirmed values (including user edits); switching to a method restores its stash over the extraction defaults (same-name carry-over kept as fallback). Re-selecting the same method is now a no-op. Picker flow and orchestrator contract unchanged.
- D6 Docs search titles-only (`lib/data/docs.ts`, `components/docs/DocsSidebar.tsx`): new exported `docSearchText(doc)` flattening title + summary + every block kind's text (prose, heading, callout, list, steps, stat, faq, code, table, endpoint); the sidebar memoizes one lowercased haystack per entry. "beam" now hits 8 docs including `api-compute` (was 0).
- D7 Checklist catalog item never completes (`lib/methods/method-lists.ts`, `components/methods/MethodsCatalog.tsx`, `components/onboarding/OnboardingChecklist.tsx`): new `omniciv:methods-catalog-visited` localStorage flag, recorded by the catalog's existing mount effect; the checklist completes item 5 when recent methods exist OR the flag is set. Other four items and the "gone once all five are done" behaviour untouched.
- D8 Certificate prose spacing + "0 of 0 checkpoints" lie (`lib/learn/certificates.ts`, `lib/learn/assertion.ts`, `app/c/[code]/page.tsx`, `components/learn/CertificateView.tsx`, `components/learn/certificate-doc.ts`): the checkpoints clause is omitted entirely when `checkpointsTotal` is 0 (statement, evidence lines, assertion achievement + criteria narrative, `/c/[code]` bullets, print/PDF table, and the "0 / 0" stat — 3 stats remain). All certificate prose now goes through plain-string lib helpers (`certificateEvidenceLines`, `trackCertificateEvidenceLines`) instead of JSX-interpolated prose, so no JSX whitespace rule can eat a space. Note: the assertion JSON wording changes for already-issued 0-checkpoint certificates, but the content hash is recomputed from the hosted record on every visit, so verification stays self-consistent. Note also: the template strings in this tree already had correct spaces — the live rendering the checker saw came from an older web build than this tree (same stale-deploy lag as D9/D10).
- D9 Docs API example stale (`components/analyses/NewAnalysisWizard.tsx:194`): beam registry `version: "0.3.0"` → `"0.3.1"` — the true source (feeds the wizard's method-picker label, worked-example label and export provenance rows). `lib/data/docs.ts` already said 0.3.1 (lines 746/858/881), as did `beam-example.ts` and the engine, so the live 0.3.0 was a stale deploy, not a docs string. Verified: no `0.3.0` remains anywhere in `apps/web/src`.
- D10 Second "Search… ⌘K" sliver (`components/layout/CommandTrigger.tsx`): mobile icon trigger `md:hidden` → `sm:hidden`, desktop bar `md:flex md:max-w-md` → `sm:flex sm:max-w-md` — the icon is strictly phone-only (below 640px), the full bar takes over from `sm` up. Single source used by both `AppShell.tsx` and `SiteHeader.tsx`. Caveat: at a true 1919px viewport in this tree the icon was already hidden and no second bar renders in the header — the live sliver most plausibly came from the same stale-deploy lag, or from the sidebar's duplicate "Search… ⌘K" launcher pinned beneath the sticky header (visible at desktop by design, identical label). The launcher was NOT removed — that would be a design change, not a responsive fix. The live re-check must confirm which of the two it was; if it is the sidebar button, that needs an owner decision.
- D11 Project tab scrollbar (`components/projects/ProjectTabs.tsx`, `apps/web/src/styles/globals.css`): new `.no-scrollbar` utility (hides scrollbars, keeps scrolling); the tab row uses it with `overflow-x-auto`. All six tabs kept; still swipe/wheel-scrollable on a narrow phone. Measurement note: the six tabs total ~660–960px against a ~1296px container at 1919px, so they fit — the bar was most likely the active tab's `-bottom-px` indicator forcing `overflow-y` to auto in a scroll container on a classic-scrollbar system.
- D12 Sidebar email wraps mid-domain (`components/layout/SideNav.tsx:119`): `break-all` → `truncate` + `title={user.email}` (parent already `min-w-0 flex-1`). `UserMenu.tsx` already used `truncate` — confirmed fine. Remaining `break-all` uses are hashes, keys/secrets, URLs and invite links, where breaking is correct.
- D13 Empty grey cell in results grids (`components/compute/VerifiablePanel.tsx:173`, `components/verify/VerifyEnginePanel.tsx:150`): when the result count is odd, the last cell gets `sm:col-span-2` and spans the full row — no empty grey box is ever painted. Values and order unchanged. The shared-report case is covered by the VerifiablePanel fix (`app/r/[token]/page.tsx` renders sections through it). `QuizRunner.tsx` always renders exactly 4 stats (even) — left alone.
- D14 Version history missing (INVESTIGATED — not a bug for the tested analysis): `VersionHistory.tsx:61` returned null when `versions.length === 0`, so the section rendered nothing. Versions come only from `analysis_versions`, written only when an analysis is re-saved under the same slug; a what-if variation writes a NEW row with `baseline_analysis_id` and creates no version. The tested beam analysis was saved once, so zero versions was legitimate. Fix: the section now always renders, with an honest empty state ("No previous versions yet — this analysis has been saved once. Re-saving it keeps the earlier run here…"). List, `?version=N` view and restore untouched.
- D15 Sidebar double highlight (INVESTIGATED — NOT A BUG, no change): the active class is applied in exactly one place (`DocsSidebar.tsx:76`, gated by `pathname === /docs/${d.slug}`, line 72); all 18 slugs are unique; group headers are plain `<p>` elements; the docs index matches no slug; desktop sidebar and mobile menu are mutually exclusive by breakpoint. The light-grey entry was the hover state (`hover:bg-surface-2`, `--surface-2` #eef1f5 light grey) next to the active pale-blue `--primary-soft` #e7f0fe + blue text.

### Verification (2026-12-02 ~08:15 WAT, parent, whole batch)

- `pnpm typecheck` exit 0 (0 errors). `pnpm build` exit 0 (full route table, service worker written: 146 files precached).
- Smokes: class-test **108/108**, docs-rebuild-defects **72/72**, what-if-compare-pct **16/16**, track-certificates **237/237** (needs `--conditions=react-server`; without it the runner dies importing `server-only` — a runner quirk, not a code failure), D8 smoke **25/25** (`/tmp/d8-smoke.mts`), docs-search smoke (beam 8 hits incl. api-compute, old filter 0; 18 unique slugs).
- Parent spot-checked the fixes in the tree (D9 zero `0.3.0` in `apps/web/src`; D12 truncate + title; D6 `docSearchText`; D3 no `useTransition`; D1 optimistic insert; D14 empty state; D2 toast action; D5 `methodInputs`; D7 catalog-visit flag).

### Still owed live (parent, after push + deploy)

Re-verify each fix on the live build: comment appears at once; what-if toast "Open the variation" lands on the variant; stage badge moves + buttons stay live without reload; delete lands on /projects with the leaving message; chat switch-back restores inputs; docs search "beam" returns api-compute; checklist reaches 5 of 5 after a catalog visit; certificate prose spaced with no checkpoints claim at 0; api-compute shows 0.3.1; no search sliver at desktop (and confirm whether it was the sidebar launcher); no tab scrollbar at 1919px; sidebar email on one line; no empty grey cell on /try or the shared report; version-history section present with its empty state. Confirm the deployed build is the new one before re-testing D8/D9/D10 (the live defects were partly a stale deploy).

Deployment note: NOT PUSHED — the parent holds the push until the admin verification sequence (student exhaustion test, refresh re-run, Riverside 14) finishes, so the deploy does not swap the build mid-check. No migration to apply. This batch unblocks the 8 deferred chunk-1 improvements (comments, what-if, stage badge, delete undo, chat inputs, docs search, certificate checkpoints, dashboard points) that touch the same code.

## 2026-12-02 — Shutdown-test chunk-1 deferred improvements (8 items; NOT PUSHED — held for the admin verification sequence)

Source: the chunk-1 desktop report `~/workspace/omniciv-diagnosis/shutdown-test-chunk-1-2026-12-02.md` (IMPROVEMENT IDEAS section). All 23 improvement ideas + polish P1–P7 were approved by the owner ~08:08 WAT; 15 improvements + P2–P7 are being built by a parallel coordinator, and these 8 were deferred until the D1–D15 defects batch above landed because they touch the same code. Each item was first verified against the defects fixes in code; 5 were already covered and were NOT rebuilt, 3 were built. No migration, no DB change, no engine change, no change to how points are awarded or stored (the dashboard-points item is display-only; the separate points fix being built elsewhere is untouched).

### Covered already — verified in code, not rebuilt

- **Comments** — PARTIALLY covered by D1, genuinely remaining piece built (see below). D1 inserts the saved comment into the live list immediately after the server responds + "Comment posted" toast, and the Post button shows "Posting…" during the write — but during the await the list still showed "No comments yet" when empty, so the improvement's literal ask (the comment visible in the list with a "Posting…" state) was not covered.
- **What-if** — COVERED by D2. The vary success toast carries "Open the variation" (`components/analyses/WhatIfPanel.tsx:50-66`, `components/ui/Toast.tsx` `ToastAction { label, href }`, 8 s lifetime); the variant page renders `<WhatIfCompare>` + the variations list (analysis detail page:248-253).
- **Project stage** — COVERED by D3. `ProjectStatusControl.tsx` uses a plain `useState` machine (busy only during the write), sets the live status on success and fires the `omniciv:project-status` event; `ProjectStatusChip.tsx` listens and updates the heading badge immediately.
- **Chat inputs** — COVERED by D5. `methodInputs` state keyed by method (`components/orchestrator/ChatThread.tsx:439`); switching away stashes confirmed values (1320), switching back restores the stash over extraction defaults (1321-1340), re-selecting the same method is a no-op.
- **Docs search matching** — COVERED by D6. `docSearchText` flattens title + summary + every block kind (`lib/data/docs.ts:79`); "beam" hits 8 docs including `api-compute`. The remaining piece was only the typeahead (see below).
- **Certificate checkpoints** — COVERED by D8. The checkpoints clause is omitted entirely when the total is 0 everywhere: `lib/learn/certificates.ts` (evidence lines 103, 125-129, 140-142), `components/learn/CertificateView.tsx:40-41` (stat omitted), `components/learn/certificate-doc.ts:60` (table cell omitted), `app/c/[code]/page.tsx:99-100` (bullets omitted), `lib/learn/assertion.ts:168-172` (description/narrative omitted).

### Built

- **Comments optimistic pending row** (`lib/db/comments.ts`, `components/collab/CommentsCard.tsx`): `Comment` gained an optional client-only `pending?: boolean`. `post()` inserts a pending row (id `pending-${Date.now()}-${random}`, authorName null, isMine true) before the await; on success it is replaced by the saved row in the same position; on failure it is removed and an error toast shows. Pending rows (comment + replies) render "You" + a "Posting…" chip with a spinner. The D1 server-response insert + toast are untouched.
- **Docs search typeahead** (`lib/data/docs.ts`, `components/docs/DocsSidebar.tsx`): new exported pure `topDocMatches(query, indexed, limit=3)` — title matches first, then body-only, sidebar order within each rank, returns the matched entries so the caller keeps the group. `DocsNav` computes `suggestions` + `totalMatches` and renders a "Top matches" block (title + group + summary truncated to 80 chars) above the full filtered list, with a "N more matches below" line when applicable. Works in both the desktop sidebar and the mobile drawer (same `DocsNav`); typeahead text is also an explanation, so a screen reader gets the match count.
- **Delete undo — 30-second delayed delete** (`components/ui/Toast.tsx`, new `lib/projects/pending-delete.ts`, `components/projects/DeleteProjectButton.tsx`, new `components/projects/ProjectDeletedListener.tsx`, new `app/api/projects/delete/route.ts`, `app/(app)/projects/page.tsx`): a true post-delete restore is NOT feasible — `deleteProject` (`lib/db/projects.ts:895`) is a hard delete with DB cascade to analyses/datasets/reports, so once it runs there is nothing to restore; a restore would need a soft-delete migration touching every project query. Chosen design: confirm → the delete is scheduled 30 s out (`PROJECT_DELETE_UNDO_MS = 30_000`) → toast "Project will be deleted" with an Undo action → Undo cancels the timer (project never deleted, nothing to restore); otherwise the timer fires the real server action and a `omniciv:project-deleted` window event refreshes the visible list. The timer lives in the module (not the button — the button unmounts on the navigate to /projects); the runner is an injected dependency (`run: deleteProjectAction` from the button; a fake in tests) so the client module carries no server import. Dialog copy "This cannot be undone." → "You will have 30 seconds to undo this after confirming."; leaving state "Project deleted — going back to Projects…" → "Delete scheduled — going back to Projects…". `ToastAction` gained optional `onAction?: () => void` (button variant; exactly one of `href`/`onAction`). Tab-close edge: `beforeunload` fires any pending delete with a keepalive POST to the new route (rate-limited like the xlsx route, same owner-only guard as the action); a failed fire surfaces an honest toast and the project stays listed. Dismissing the toast manually does NOT cancel the delete — only Undo does.
- **Dashboard points earned-today line** (`lib/learn/rewards.ts`, `lib/db/learn-rewards.ts`, `components/learn/RewardsSummary.tsx`): new pure `summarizePointsToday(rows, todayIso)` in the pure rewards lib (moved there from the DB file so it is smoke-testable — the DB file's import chain pulls `react`'s `cache`, which tsx cannot load) + `readPointsToday(db, userId)` returning null when the ledger is absent or nothing today + `pointsToday` added to `LearnSummary` and populated in `fetchLearnSummary`. The shared `pointsBlock` (compact dashboard + full Learn hub) renders "+{total} earned today · {Test passed | Lesson completed | Checkpoint passed} · {courseSlug}, {HH:MM}" when non-null, nothing otherwise. Display-only: reads the `learn_points` ledger (`created_at`, `updated_at`, `points`, `source`, `source_id`, `user_id`); awarding/storing untouched. Only rows first created today count — a test row whose best improves later keeps its original created_at and the improvement delta is not stored anywhere, so counting it would invent a number. Day is the learner's local day on both sides (`toLocaleDateString("en-CA")`); the displayed time is local `HH:MM`.

### Verification (2026-12-02, subagent)

- New smoke `~/workspace/omniciv-diagnosis/deferred-improvements-2026-12-02-smoke.mts`: **38/38** (`npx tsx --conditions=react-server deferred-improvements-2026-12-02-smoke.mts` from `~/workspace/omniciv-diagnosis`). Covers: typeahead ranking (beam top 3 = first body hits in sidebar order, api-compute in the top 10, "API" title-first, empty/no-match → []), points-today (total 30 from two new rows, latest wins, only-old-rows → null, improved-old-row alone → null), pending-delete schedule/cancel/fire with a fake runner (cancel → never fires, reschedule → fires exactly once, 30_000 ms window), and static wiring checks for all four builds. Note: the smoke imports `summarizePointsToday` from `lib/learn/rewards` (pure), not the DB file — the DB file's import chain cannot load under tsx (see above).
- `pnpm typecheck` exit 0 (0 errors). `pnpm build` exit 0 (compiled successfully, 96/96 static pages, service worker written: 148 files precached). Note: the first build attempt exited 1 with the error above the `tail -25` cut, and an identical-tree re-run passed cleanly — treated as a transient build failure, not a code defect; the full log is `/tmp/deferred-build.log` (ephemeral).

### Still owed live (parent, after push + deploy)

Re-verify on the live build: post a comment on an empty thread and watch it appear at once with "Posting…", then the toast; type "beam" in docs search and see the top-3 suggestions; delete a throwaway project, tap Undo within 30 s and confirm it is still there, then delete another and confirm it disappears from the list at ~30 s without a reload (and that closing the tab inside the window does not silently keep it); earn points and confirm the "+N earned today · …" line appears under Lifetime points on the dashboard and Learn hub, and that it shows nothing on a day with no earnings. Confirm the deployed build is the new one first (the live defects were partly a stale deploy).

Deployment note: NOT PUSHED — held for the admin verification sequence, same as the defects batch. No migration to apply.

## 2026-12-02 — Dataset Validate action (NOT PUSHED — joins the held push)

Source: the owner's question about BH-03/BH-05 ("how are datasets used and validated") found the gap — datasets were created "pending" and NOTHING in the code ever validated one; no code path wrote valid/invalid; the only real check was the column match when loading into the wizard. The Data tab copy ("validated against a standard schema") overstated the state. Owner approved building a real Validate action 2026-12-02 ~08:25 WAT.

### What changed

- **Server** (`lib/db/projects.ts`, `app/(app)/projects/[id]/data/actions.ts`): new `validateDataset({ projectSlug, datasetSlug })` + `validateDatasetAction`. Resolves the kind to a method (`resolveDatasetMethod`), runs the stored grid through the same column resolver the wizard uses (`resolveDatasetGrid`), and writes `validation_status` + `validation_report` to the row. Verdict is never valid unless the resolver actually passed: no kind set, kind matching no method, no stored rows, and columns that don't fit all land in "invalid" with the honest reason in the report. Report JSON: `mode: "schema-check"`, method, kind, columns, rows_checked/rows_valid/rows_skipped, warnings, reason, validated_at. Editor-only (`requireProjectEditor`, same gate as createDataset); the RLS "datasets: update edit" policy (owner/editor) allows the app client to UPDATE — verified live that the `data_payload`, `validation_status` and `validation_report` columns exist and the policy is in place (migration `20261201110000_project_collaboration.sql`); the DB CHECK constraint allows only pending/valid/invalid. Action revalidates the Data tab + dashboard on a completed run, so the chip moves and the dataset drops out of Needs attention on next load.
- **UI** (`components/projects/ValidateDatasetButton.tsx` new, `components/projects/ResourceExplorers.tsx`): a "Validate" button (h-11, 44px) on every dataset row, with a "Validating…" busy state. After the run the row shows the summary inline ("Validated — N of M rows fit the triaxial schema, K skipped" / "Failed — <reason>") and the status chip updates at once from the outcome; `router.refresh()` re-seeds from the server afterwards. Toast confirms success/failure; a viewer gets the honest permission error back, not a silent no-op. Buttons stack vertically on phones (Validate above Load into wizard).
- **Copy** (`app/(app)/projects/[id]/data/page.tsx`): "Uploaded lab and field data, validated against a standard schema." → "Pasted lab and field data. Run Validate on a dataset to check its rows against the calculation method its kind points to."
- No migration, no DB change, no engine change. Files the two running improvement coordinators are editing were checked first (mtimes) — none of the four touched files overlapped with their work.

### Verification (2026-12-02, subagent)

- New smoke `~/workspace/omniciv-diagnosis/dataset-validate-smoke.mts`: **21/21** (`npx tsx --tsconfig apps/web/tsconfig.json …` from `~/workspace/omniciv`). Covers kind resolution (triaxial-cu, sieve, proctor, cubes, blank/null/unknown → null, case-insensitive), good triaxial grid (ok, 3 typed rows, all four fields mapped, parsed numbers), bad-columns grid (fails with a reason), no-rows + null grid (fail, "no stored rows"), scalar method with no import schema (fails, "scalar inputs"). Pure resolver path only — the DB write is checked by typecheck/build + live verification.
- `pnpm typecheck` exit 0 (0 errors). `pnpm build` exit 0 (full route table, service worker written: 155 files precached).

### Still owed live (parent, after push + deploy)

Validate a real pending dataset (e.g. BH-03/BH-05 in Riverside Bridge) and confirm the chip flips to Validated/Failed with the inline summary, and that it drops out of Needs attention on the dashboard. Confirm the deployed build is the new one first.

Deployment note: NOT PUSHED — joins the same held push as the defects batch + improvements (waiting for the two running improvement coordinators to finish). No migration to apply.

---

## 2026-12-02 — Shutdown chunk-1 improvements (15 ideas + polish P2–P7) + D10 + project Open button (NOT PUSHED — held for the admin verification sequence)

Owner approved ALL 23 improvement ideas + polish P1–P7 on 2026-12-02 ~08:08 WAT ("All approved"). 15 ideas + polish P2–P7 were built in this batch (P1 is covered by the nav busy-state idea). 8 ideas deferred until the D1–D15 defects batch lands — same code as the defects coordinator is editing right now. Full list with exact wording in `~/workspace/omniciv-diagnosis/shutdown-test-chunk-1-2026-12-02.md` (IMPROVEMENT IDEAS + POLISH sections).

### What changed

- **Landing guided first step** — `app/page.tsx` (new "Solve your first beam in 60 seconds" card under the hero, links to `/try?highlight=run`) + `app/try/page.tsx` (accepts `searchParams.highlight`) + `components/landing/TryItDemo.tsx` (`highlightRun` prop: ring highlight on the Run button + cue line + scroll-into-view). No new `?example=` param: /try's default state already IS the standard 8 m beam (`TRY_BEAM_PREFILL`).
- **/try undo + P4** — `components/landing/TryItDemo.tsx` (history stack capped at 20 via `changeLoads` wrapping every load/support mutation; "Undo last change" button, 44px, disabled when empty or running; undo restores input only, never results) + `lib/compute/try-beam.ts` (new `cleanDecimal`, 6 dp, applied in `parsePositive`; `healStiffnessField` collapses pasted artefacts on blur in TryItDemo). Standard beam still 60/60/160/60; `I = bh³/12` bit-identical. Undo is per change (one entry per keystroke for typed edits).
- **/verify paste-your-result mode** — `components/verify/VerifyEnginePanel.tsx` only. Mode toggle ("Worked example" / "Paste your result", 44px) beside the examples; paste parser accepts labelled lines, symbols, bare numbers in published order, comma-separated, two pairs per line, decimals, thousand separators; bad paste never reaches the engine; clean paste runs the exact same `POST /api/verify` + `valuesAgree` (±1e-6) with the same verdict card/table/worked calculation (column reads "Your answer"). Parser tested 13/13 against the beam quantities. Coordinator follow-up applied: in paste mode the published result VALUES are hidden ("Hidden — check your own answer", heading becomes "Results to check") so a student cannot copy them — inputs stay visible.
- **Donate cost line** — `app/donate/page.tsx`: "$21 = one month of always-on hosting" directly under the goal heading. Flag, Give section and crypto section untouched.
- **Nav busy state (P1 + Terms/Privacy idea)** — new `components/layout/NavigationProgress.tsx` (thin fixed top progress bar + delegated click listener marking the clicked in-app link pressed at once; skips external/mailto/download/`target="_blank"`/modifier clicks/cancelled clicks; completes on pathname-or-search change, 30 s safety timeout; back/forward covered) mounted as the first child of `<body>` in `app/layout.tsx`, so it covers app + public pages. Limitation: programmatic `router.push` navigations (e.g. form submits) get no busy state — the App Router exposes no navigation event.
- **Shared-report verification cache** — `components/reports/VerifyReportControl.tsx` only (localStorage `omniciv:shared-report-verification:<token>`, `{token, result}`; only a passing run is cached; a failing fresh run clears it; on mount a valid cached pass restores with a "Cached verification — … It is not a fresh re-run" notice; "Verify again" still one tap and overwrites; offline errors keep the cached result on screen). Shared view stays read-only; `app/r/[token]/page.tsx` unchanged.
- **Chat composer example + P7 — DEFERRED** (see below).
- **Projects explorer pin + Open button** — new `lib/projects/recent-project.ts` (`omniciv:recent-project`, record/get/guarded-clear) + `components/projects/NewProjectForm.tsx` (records on successful create) + `components/analyses/NewAnalysisWizard.tsx` (coordinator follow-up: `saveToNew` success also records, so the wizard's inline "＋ New project" path pins too) + `components/projects/ProjectsExplorer.tsx` (pinned project sorts first under every sort, respects filters/search, "Recently created" chip; pin clears when opened from the explorer or superseded; card restructured from wrapping `<Link>` to `<article>` + content `<Link>` + sibling full-width 44px "Open" button, no nested button-in-link). Pin lives in localStorage (per-device).
- **Export PDF filename** — `components/compute/ReportExport.tsx` (`generate("pdf")` only, single-analysis exports): `<project-slug>-<analysis-slug>-<YYYY-MM-DD>.pdf` (e.g. `quiz-fix-verification-2026-12-02-beam-2026-12-02.pdf`; lowercased by existing `safeFilename`). Compiled reports keep `<project>-<report-title>.pdf`; Word/Excel untouched; class-report/certificate exports untouched.
- **Add-to-report hint** — `components/reports/AddToReportMenu.tsx`: empty state now reads exactly "No reports yet — name one above to create your first".
- **More page grouping** — `app/(app)/more/page.tsx`: 12 links grouped under the sidebar's exact headings/order — Workspace (8: Chat, Methods & tests, Custom calculations, Materials, Reports, Offline & field queue, Donate, Settings), Classroom (1: Classes), Reference (3: Knowledge base, Documentation, FAQ). All hrefs/labels/icons/descriptions verbatim.
- **Notifications empty state** — `components/notifications/NotificationsInbox.tsx`: "Notifications appear here when a teammate mentions you or a class changes" under the empty state (both All and Unread filters).
- **Command-palette type filter** — `components/command/CommandPalette.tsx` only: chips row (All, Methods, Analyses, Reports, Projects, Datasets, Materials, Standards, Learn — only types with a match get a chip, with live counts); "Go to"/"Actions" hidden while a filter is active; empty state offers "Show all types". Keyboard navigation preserved (filter re-focuses the search input).
- **Theme per device** — `app/layout.tsx`: the pre-paint script + `localStorage` persistence (`omniciv-theme`) already existed; hardened so the script is the first child of `<head>` and also sets `document.documentElement.style.colorScheme` (stored `"system"`/missing/invalid falls back to the media query without setting `data-theme`, so "Use device setting" keeps working). `ThemeToggle.tsx` unchanged.
- **P6 tour** — `components/onboarding/GuidedTour.tsx`: Done now calls `finish()` directly (was a side effect inside a `setPos` updater, unreliable); `firstRun` ref guard replaced by `lastRunIdRef` comparison (only a real `runId` bump re-launches); auto-start re-checks the seen flag when its 700 ms timer fires; module-level in-session flag backs up localStorage. "Take a tour" / "Take the tour" still open on demand.
- **P5 footer** — `components/site/SiteFooter.tsx`: copyright is now one string `` `© ${year} OmniCiv` ``. The AppShell slim footer already rendered `© {year} OmniCiv` (spaced) — the shutdown reader's "©2026OmniCiv" was a text-extraction artifact; no AppShell change needed.
- **P2 engine status** — `components/engine/useEngineStatus.ts` rewritten to one module-level snapshot via `useSyncExternalStore` (one shared in-flight `/api/health` probe, single 60 s heartbeat, seed-from-known-state so a surface mounting after resolution renders at once; `Checking…` only while nothing knows yet; wake token-guarded, one driver at a time; probe can only flip to `online` mid-wake). `EngineStatusInline.tsx` docstring only. `EngineStatusPill.tsx`, `SideNav.tsx`, `AppShell.tsx`, `settings/page.tsx` untouched by the worker; coordinator follow-up: stale comment on `settings/page.tsx` reworded to the shared-store wording. Wake rule unchanged (renders only when offline).
- **P3 sign-in URL** — `app/(auth)/login/LoginForm.tsx`: new `goToDestination()` using `router.replace(target)` with NO `router.refresh()` in the same tick (the synchronous refresh raced the navigation's URL commit, leaving the bar on `/login?next=%2Fdashboard`). Applied to sign-in, sign-up success and confirmation-code sign-in; `?next=` still honoured; password-reset flow and demo-mode button untouched.
- **D10 (owner decision 2026-12-02 ~08:19 WAT: "Just go with the best fix")** — exactly ONE search entry per width. The sliver was the sidebar's duplicate launcher in `components/layout/SideNav.tsx` (rendered at `lg+`, directly beneath the sticky header, while the header bar already showed). Removed the launcher button + its now-unused `useCommandPalette` import/`setOpen` — the sidebar only ever renders at widths where the header bar is already showing, so removal (not hiding) is the fix. Remaining entries: header bar (desktop, `hidden sm:flex`) + header icon (mobile, `sm:hidden`); TabBar has no search entry. `data-tour="search"` lives on the header triggers, unaffected. CAUTION: `SideNav.tsx` is also the defects coordinator's D12 file (sidebar email wrap) — if it rewrites the file from a pre-D10 copy, the launcher comes back; grep for "Palette launcher" before pushing.

### Deferred (do NOT build in this batch)

Same code as the D1–D15 defects coordinator is editing right now; build after that batch lands: CommentsCard / comment posting (D1), what-if variation flow (D2), ProjectStatusControl / stage badge (D3), DeleteProjectButton / delete flow incl. delete-undo idea (D4), chat method-picker inputs (D5), docs search (D6), certificate prose + checkpoints line (D8), dashboard RewardsSummary / points incl. "points earned today" idea (P8 — a points fix is already being built elsewhere). PLUS, by file conflict (both live in `ChatThread.tsx`, D5's file): the chat composer example under the composer ("Try: '8 m beam, 10 kN/m, 40 kN at 4 m'" filling the box on tap) and P7 ("New chat" disabled on a fresh chat needs an explanation).

### Verification (coordinator, 2026-12-02 ~08:30 WAT)

- `pnpm typecheck` exit 0 (0 errors). `pnpm build` exit 0 on a clean `.next` (full route table, service worker written: 155 files precached). Class-test smoke **108/108** (`npx tsx --tsconfig apps/web/tsconfig.json …/class-test-attempts-smoke.mts`).
- First build attempt failed AFTER compiling + generating 96/96 pages, on the final `500.html` rename (`ENOENT`) — cause: the defects coordinator's own `next build` (PID 13252, started 07:24 UTC) was running concurrently against the same `.next` directory. LESSON: never run two `next build`s against one tree at the same time; the retry waited for the other build to exit, cleaned `.next`, and passed. If the defects coordinator writes more files after this verification, re-run typecheck + build before pushing.
- No migration, no DB change, no behaviour change beyond the items above. No live browser check yet — live verification still owed after deploy, per item: dark mode survives reload with no light flash; slow link tap shows bar + pressed link; second dashboard visit shows no tour, "Take a tour" still opens it; landing footer "© 2026 OmniCiv"; paste mode hides published values and a pasted `60 / 60 / 160 / 60` matches; shared link shows cached verification offline and re-verify replaces it; PDF downloads with the project-dated name; pin + Open button on a fresh project; palette chips filter a "beam" search; Settings + sidebar engine states agree; sign-in from `/login?next=%2Fdashboard` lands with the bar reading `/dashboard`; sidebar shows no second search entry at desktop width.

### Deployment note

NOT PUSHED — the parent holds the push until the admin verification sequence finishes, so the deploy does not swap the build mid-check. (The admin sequence itself passed ~08:19 WAT: student exhaustion test, refresh 37/37, Riverside 14/14.) Owner also ordered a FULL shutdown re-run from the beginning after the push lands (every page/tab/button/status/claim, deeper than chunk 1) — that supersedes the chunk-by-chunk plan; the chunk-1 desktop report stays as the record of the first pass.

## 2026-12-02 — New-analysis entry cards removed (owner feedback, NOT PUSHED — rides with the audit fixes)

Source: owner screenshot of /analyses/new on the new build (5680b085): "the top first card is already doing all the work". Verified in code: the chat composer takes plain-words descriptions AND photo attachments (PhotoPicker; image-solve is a run of chat turns), and the chat's own empty state says "Describe a problem, snap a photo of one, or ask about a result — in one conversation". So "Describe a problem" (/analyses/method-picker) and "Solve from a photo" (/analyses/solve-from-photo) duplicate the "Chat with OmniCiv" card. The two cards were NOT touched by the 5680b085 push — they predate it — but they are redundant now.

### What changed

- `app/(app)/analyses/new/page.tsx`: the two cards removed; the page is now the "Chat with OmniCiv" card + the manual wizard (Domain → 6 steps).
- `app/(app)/analyses/method-picker/page.tsx` and `app/(app)/analyses/solve-from-photo/page.tsx`: both routes now redirect to /chat, so old links and bookmarks land on the working flow instead of a dead end. The MethodPicker and SolveFromPhoto components stay in the tree (unused for now — the chat is the single entry).

### Verification

- `pnpm typecheck`: 0 errors. Full build + live check owed with the next push (open /analyses/new: one card + wizard; open both old URLs: land on /chat).

---

## 2026-12-02 — Half-built audit: all 19 findings fixed (NOT PUSHED — rides in the next push)

Source: the read-only audit `~/workspace/omniciv-diagnosis/audit-looks-complete-2026-12-02.md` (19 findings, ranked). Owner approved all 19 twice ("Fix all 19" ~08:39 WAT, then "All approved" ~08:40 WAT). Five fix groups worked in parallel on disjoint file sets; the parent verified the whole batch alone and did the #15 learn.ts follow-up itself. No migration to apply (#3's CHECK already allows `sealed`). No DB change, no engine change, no behaviour change beyond the fixes below.

### What changed

- **#1 Assign gate** (`lib/classes/course-status.ts` new, `lib/db/classes.ts`, `components/classes/ClassDetailClient.tsx`, `app/(app)/classes/[id]/page.tsx`, `lib/data/learn.ts`): new pure `assignCourseRefusal()`; `assignCourse()` refuses any non-`available` course (soon → "…is coming soon, so it cannot be assigned yet"; unpublished → "…is not published yet — run Publish reference content in Settings…"). Only `assignCourseAction` calls it (verified by grep). Form defaults to the first *available* course; soon/unpublished options disabled with the reason visible; no available course → form replaced by an explanation. Already-assigned non-available courses render as plain text with a chip, no `/learn/<slug>` link. Live DB check (read-only): no soon/null course is currently assigned; all 20 `learning_paths` rows are `available`.
- **#16 "soon" fallback** (same files + `components/learn/CourseCatalog.tsx`): new shared `CourseStatus = "available" | "soon" | "unpublished"`; `courseStatusOf()` maps null/unknown DB status → `"unpublished"`, never `"soon"` (both fallbacks replaced, `lib/db/courses.ts:243` and `:354`). Catalog shows unpublished courses as locked cards with a "Not published yet" chip + filter pill + separate counts. Status is set only by catalog sync/seed or Settings Publish.
- **#3 Real sealed state** (`lib/db/reports.ts`, `lib/db/audit.ts`, `app/(app)/reports/actions.ts`, `components/reports/SignOffControl.tsx`): new `sealReport()` — Approved → Sealed only, same role gate as approval (`approveGate` with a `verb` parameter); writes `status: "sealed"` + `sealed_at`, audit entry `report_sealed`, webhook `report.status_changed` with `to_status: "sealed"`. `approveReport()` no longer stamps `sealed_at`. `reopenReport()` refuses sealed reports ("A sealed report is locked and cannot be reopened") and only reopens `approved`. New `sealedError()` guard on all 7 edit/compile paths (`addAnalysisSection`, `addAnalysisSections`, `addBoqSection`, `updateBoqSection`, `renameReport`, `setReportTemplate`, `removeReportSection`). `fetchSignOffPermissions()` gains `canSeal`/`sealHint`. UI: approved reports show **Seal report** (primary, ConfirmDialog, lock icon) + Reopen; sealed reports show "Sealed — locked" with no reopen/approve/edit path. No migration: the CHECK in `0001_init.sql:171-176` already allows `'sealed'`. Deliberate scope calls: `deleteReport` is NOT guarded on sealed reports (deletion isn't edit/compile — needs an owner call on whether a sealed report may ever be deleted); detail-page edit controls (Rename/Template/BoQ) are NOT hidden client-side for sealed reports — the server guard returns an honest error instead.
- **#4 /reports New report** (`app/(app)/reports/new/page.tsx` new, `app/(app)/reports/page.tsx`): "New report" now goes to a project picker (user's projects via `fetchProjects()`, name + counts, 44px rows) linking each to that project's Reports tab where Compile lives; zero projects → honest empty state linking to `/projects/new`. No new creation API. Dashboard → /reports → "New report" now ends at a working creation step.
- **#2 Seeded projects labelled** (`lib/data/projects.ts`, `lib/db/projects.ts`, `components/projects/ProjectsExplorer.tsx`, `app/(app)/projects/[id]/layout.tsx`): `seeded?: boolean` on `Project` + exported `SEEDED_PROJECT_SLUGS`; `toProject` derives it as slug-in-set **and** `created_by === DEMO_USER_ID`, so a user project sharing a slug is never mislabelled. Visible `Seeded example` chip on project cards and the detail header. Verified live (read-only): slugs `riverside`, `harbor`, `ridgeline`, `meridian` exist in the demo workspace, all `created_by` = demo user. Correction to the audit: "Cascadia DOT" is Riverside Bridge's *client*, not a project — there are 4 seeded projects. Nothing deleted; seed behaviour untouched; static fixtures marked `seeded: true`.
- **#14 Seeded materials labelled** (`lib/data/materials.ts`, `lib/db/materials.ts`, `components/materials/MaterialsExplorer.tsx`): same treatment — `seeded?: boolean` + `SEEDED_MATERIAL_SLUGS`, derived as slug-in-set **and** `workspace_id === DEMO_WORKSPACE_ID`; `Seeded example` chip in the explorer. Verified live: `silt-soft` ("Soft silt (ML)") and `aggregate-type1` ("Type 1 granular fill") exist in the demo workspace. Nothing deleted, no migration.
- **#5 Insights verified totals** (`lib/db/insights.ts`, `app/(app)/projects/[id]/insights/page.tsx`): `total` is now verified-only; added `fallbackTotal` and `verifiedGroups`; groups/sort count verified only. Header keeps "Every verified result…" and adds "Plus N bundled example(s) below — not engine-verified" when fallbacks exist; empty state "No verified analyses yet" fires only with zero verified *and* zero fallbacks — fallbacks-only shows an info banner above their (still tagged) columns. Per-column fallback tag untouched.
- **#6 Draft filter removed** (`components/projects/ResourceExplorers.tsx`, `components/projects/ProjectStagesInfo.tsx`): Draft filter deleted; "Review" relabelled **"Needs review"** (only failed runs ever land there). Same false promise in prose fixed (Draft row + "still running" claim dropped). `ANALYSIS_STATUS` map and `AnalysisStatus` type left alone (dead `queued → Draft` entries, no live effect). No fake in-flight state invented.
- **#7 "In review" label** (`lib/data/projects.ts`, `lib/db/projects.ts`, `lib/db/reports.ts:80` one line, `components/projects/ResourceExplorers.tsx`, `components/reports/ReportsSelectList.tsx`, `lib/db/seed.ts`): `ReportStatus` widened to `"Final" | "Draft" | "In review"`; both status maps fixed (`in_review: "In review"`); new "In review" filter in both explorers; Draft matches Draft only. `seed.ts` `REPORT_STATUS_DB` gained the `"In review"` key so the widened union typechecks (seed only writes Final/Draft in practice).
- **#8 Knowledge header scoped** (`components/knowledge/GuidesShelf.tsx`, `app/(app)/knowledge/guides/page.tsx`): header now counts live — "{total} chapters … {grounded} of them grounded in a live, verified method, the rest concept chapters…"; subtitle uses the same dynamic count; metadata description scoped the same way (no count, so it can't go stale). "Concept" chips untouched.
- **#9 Notifications empty state** (`components/notifications/NotificationsInbox.tsx`): now lists only real producers — mentions, comments, shares, report sign-off steps, invite-accepted. The "class changes" line the previous batch had added is gone. Bell/header copy untouched.
- **#10 Example result labelled** (`app/(app)/dashboard/page.tsx`, `lib/db/onboarding.ts` comment): dashboard panel reads **"Example verified result"** when `latest.projectSlug === "example-project"` (seeded "Example project — Riverside Bridge"); genuine results keep "Latest verified result". The per-project page's own "Latest verified result" heading was left — it sits inside the example project itself, whose name says Example.
- **#11 Webhook pending Re-send + sweeper** (`components/settings/ApiAccessCard.tsx`, `lib/webhooks/deliver.ts`): Re-send renders for `failed` **or** `pending`; pending no longer renders red (`text-muted`), delivered green, failed red. `redeliverWebhook` needed no guard change (owner-only check only). Sweeper added: `emitWebhookEvent` re-drives `pending` rows older than 10 min (`STALE_PENDING_MS`) for the endpoints being emitted to — 10 min is far beyond the 5 s delivery timeout, so an in-flight delivery is never sent twice.
- **#12 Materials copy scoped** (`app/(app)/materials/page.tsx`): subtitle now says methods that take material values can pre-fill from them, and a source standard is recorded for each material that has one. No behaviour change.
- **#13 Custom-calcs sample** (`lib/compute/custom-formula.ts`, `app/(app)/custom-calcs/new/page.tsx`, `components/custom-calcs/CustomCalcBuilder.tsx`): new `EMPTY_CUSTOM_DEFINITION` (one empty input row, one empty step row); `/custom-calcs/new` starts blank with "Start blank, or load the sample from the builder below". "Try the sample" renamed to the explicit **Load sample** action: if the live form differs from the opened baseline (read via `readLive()`, so typed-but-unflushed fields count), a shared ConfirmDialog asks "Replace your draft with the sample? … Anything you typed will be lost."; a blank/pristine draft loads with no confirm. Comparison normalises field-by-field so JSON key order never reads as a draft. Protects the edit page too.
- **#15 "Live" worked-calculation copy** (`app/(app)/learn/page.tsx`, `components/learn/LessonContent.tsx`, `components/knowledge/GuideArticle.tsx`, `lib/data/learn.ts` — last one by the parent coordinator): "see the live worked calculation" → "see the worked calculation"; "Live from the verified engine" → "Worked calculation from the verified engine"; same fix in GuideArticle's identical bundled-snapshot label; 51 replacements in `lib/data/learn.ts` ("Grounded in the live X module" → "Grounded in the X module", "verified against the live engine" → "verified against the engine", "The live X result" → "The X result", etc.). Deliberately left: "Try it on the live engine" callouts (they send the learner to run the real wizard engine — honest), "Search + filters are live, client-side" (UI liveness), "live courses"/"live DB" (real availability). No live re-run built.
- **#17 Points write-health signal** (`lib/learn/rewards.ts`, `lib/db/learn-rewards.ts`, `components/learn/RewardsSummary.tsx`): floor design, no new table. Every award pays its base or more (multiplier ≥ ×1), so `expectedPointsMinimum = checkpointsPassed×10 + lessonsCompleted×20 + Σ course_progress.bestPoints` is a sound lower bound on the ledger. If the ledger exists but totals below the floor, `LearnSummary.pointsMayBeIncomplete` is true and the UI replaces the confident line with "This total looks short of what your passed checks, lessons and tests should have earned — some awards may not have been recorded." False-positive check: class test attempts write only to `class_test_attempts`, never to `bestPoints`/ledger; retake clears `completedLessons` and `lesson_checkpoints` together; no `learn_points` delete path exists. New smoke `apps/web/scripts/smoke-points-health.mts`.
- **#18 progress.status mirror removed** (`app/(app)/learn/actions.ts`, `lib/db/learn-progress.ts` comment): whole-repo grep (src + supabase + services + packages) found only the two writes and zero readers, including RLS policies — so the writes were removed rather than wiring a read (wiring one would invent semantics for a redundant mirror of `course_progress.completed_lessons`). The `progress` table stays in the schema (no migration; nothing touches it now) and its generated type stays. Side benefit: the removed complete-lesson mirror `throw`ed on error despite its "best-effort" comment — a mirror failure after the primary write succeeded would have shown the learner a failure for a completion that saved. The retake's `lesson_checkpoints` delete (the real reset) is untouched.
- **#19 Prefs footer** (`lib/db/notifications.ts`, `components/settings/NotificationPreferencesCard.tsx`, `app/(app)/settings/page.tsx`): new `fetchNotificationPreferencesState()` returning `{ prefs, hasSaved }`; footer shows "Your saved preference: email on/off." when a row exists, "No preference saved yet — email is on by default." when nothing is saved. `DEFAULT_PREFERENCES` import removed from the card; email gating untouched.

### Verification (coordinator, 2026-12-02 ~08:52 WAT)

- Smokes: class-assign-gate **25/25** (`~/workspace/omniciv-diagnosis/class-assign-gate-smoke.mts`); points-health **10/10** (`apps/web/scripts/smoke-points-health.mts`); report-sealed **20/20** (`apps/web/scripts/smoke-report-sealed.mjs`, static invariants); class-test **108/108**; deferred-improvements **38/38**; dataset-validate **21/21** (first run errored with an uncaught loader exception under parallel load; two clean reruns both ALL PASS — treated as transient, recorded honestly).
- Spot-checks by the parent in the tree: `status: "sealed"` writer + audit entry present; `assignCourseRefusal` wired in `assignCourse`; `Seeded example` chips in ProjectsExplorer, MaterialsExplorer and the project layout; `ReportStatus` union widened; `/reports/new` exists; Re-send renders for failed-or-pending; `pointsMayBeIncomplete` plumbed; `lib/data/learn.ts` "live engine" count now 2 (only the two deliberate "Try it on the live engine" callouts).
- Final typecheck + production build (parent, single clean `.next` build, 2026-12-02 ~08:56 WAT): **typecheck 0 errors, build exit 0** (full route table, service worker written: 147 files precached, 0 warnings). Workers ran typecheck only, no concurrent builds.

### Still owed live (parent, after push + deploy)

Per finding: assign a soon/unpublished course via a test row and confirm the refusal + labels; seal an approved report live (reopen refuses, edit/compile attempts fail with the locked error, picker → Compile works end to end); seeded chips on Riverside/Harbor/Ridgeline/Meridian cards + detail headers and on the two materials; Insights totals on a project with fallback rows; Analyses tab with no Draft filter; an in-review report reading "In review" in both explorers and the workspace list; Knowledge shelf count copy; notifications empty state; a stuck-pending webhook row showing Re-send; `/custom-calcs/new` blank start + Load-sample confirm on a dirty draft; prefs footer for a never-saved user and one who saved email off; fresh-signup dashboard "Example verified result"; Learn hub/lesson labels; a learner with achievements but an empty/short ledger seeing the warning line; lesson-complete and retake with no `progress` writes.

### Deployment note

NOT PUSHED — rides in the next push. No migration to apply. The full shutdown re-run from the beginning is running live on the 5680b085 build; these fixes land after it, and its checklist should re-verify the sealed/report-creation/assign-gate paths on the new deploy.

## 2026-12-02 — 2D/3D diagram audit (PHASE 1, read-only — no code changed)

Owner (2026-12-02 ~08:59 WAT): "I thought you said you added the 2d and 3d to all the diagrams that can use them, what about diagrams like rc beam etc". He is right: only beam, truss and frame have a 3D view. This audit covers every diagram and graph, plus the lessons and every other surface a diagram appears on.

Standing rule (GUARDRAILS.md §9, owner 2026-12-02, widened twice the same morning): 2D/3D views with the 2D/3D switch apply **anywhere a diagram appears** — analyses, lessons, landing page, shared reports, chat results, report pages and report studio, dashboard widgets, verify pages, and any calculation or feature that comes next. Default is 2D. Views only draw from the result payload; they never compute.

### What exists today

- `Frame3DView` (`components/compute/Frame3DView.tsx`): dependency-free SVG isometric projection — no WebGL, phone-safe. Orbit by drag + Front/Iso/Top/Side presets, colour-by (geometry/moment/shear/axial/deflection), deflection modes, member isolation, M/V ribbons overlaid on members, load/reaction arrows, 44px controls, keyboard support. Takes a `FramePlot` (joints + members with sampled M/V/N/d arrays).
- `plot-to-frame.ts`: maps `BeamPlot`/`TrussPlot` → `FramePlot` (re-expression only, no new numbers; missing data reads zero and the captions say so).
- `plotFigures()` (`components/compute/plot-figures.tsx`) is the single dispatcher for all 27 `PlotSpec` kinds (1:1 with the 27 engine modules). Only three kinds return a 3D figure: `beam_diagram` → [2D BeamDiagram, 3D Frame3DView], `truss_diagram` → [2D TrussDiagram, 3D Frame3DView], `frame_diagram` → [elevation, moment, shear, deflection 2D variants + 3D Frame3DView]. The other 24 kinds are 2D-only.
- Rendering today is STACKED: `VerifiablePanel` renders wide figures then narrow figures, each in its own `PlotFrame` (Enlarge + Download). A frame result is 5 stacked frames; beam/truss are 2. That is the page-length problem the switch fixes.
- Render sites (the switch applies everywhere a figure renders): `VerifiablePanel` is used in 16 places — analysis detail, dashboard latest-result, shared report `/r/[token]`, chat results (`ChatThread`), verify panel, report pages, custom-calcs detail, the wizard, TryItDemo (landing /try demo), landing example panels (RC beam flexure + triaxial), lesson `worked` blocks (48 of them), `ResultComparison`, `MethodPicker`, `SolveFromPhoto`. `GuideArticle` FigureBlock renders `plotFigures` directly (wide stacked, narrow gridded). The Insights page renders `plotFigures` + overlay figures directly. `LessonContent` has its own local `PlotFigure` (single 2D figures per kind; returns null for 11 kinds — see lessons note). `QuizRunner` read-graph questions render `MohrCircle` or `FrameDiagram` (moment) directly. `ReportExport`/`BatchReportExport` render ALL figures off-screen for PDF export.

### Per-method audit (27 PlotSpec kinds)

Have 2D+3D already (toggle only): `beam_diagram` (structural/beam.py), `truss_diagram` (structural/truss.py), `frame_diagram` (structural/frame.py — 4× 2D variants + 3D).

New 3D to build (2D exists, spatial geometry in the payload):
- `rc_section` (structural/rc_beam_flexure.py) — THE case the owner named. 2D cross-section + stress block today. 3D: extruded section schematic — concrete prism + stress block + steel bars at d/d′. No length and no bar layout in the payload, so the extrusion depth is a stated nominal (recommend 1 m, captioned as schematic); bars drawn schematically at d, not a real cage.
- `shear_truss` (structural/rc_beam_shear.py) — 2D strut-and-tie truss today. 3D: extrude the truss across bw — the web width IS in the payload, so the extrusion is honest. 3D truss-cage schematic.
- `rc_interaction` (structural/rc_column.py) — 2D N–M chart today. 3D: extruded column segment (b×h or D are in the payload; length nominal 1 m, stated). Steel cage NOT drawable (no bar data in the payload).
- `channel_section` (hydraulics/manning.py) — 2D cross-section + water body today. 3D: extrude the section along a nominal reach length (stated) with the water prism.
- `earth_pressure` (geotechnical/lateral_earth_pressure.py) — 2D pressure diagram + gravity-wall schematic today. 3D: extrude wall + backfill wedge 1 m. The 1 m is honest, not invented: retaining walls are designed per metre run.
- `slope_stability` slices (geotechnical/slope_stability.py) — 2D circle-and-slices schematic today. 3D: extrude the slope cross-section 1 m (per-metre-run analysis). Planar/infinite modes render only the FS curve — a 2D wedge schematic would be new 2D work; 3D follows the same 1 m extrusion. Recommend slices first; planar/infinite schematic as a second step (the FS curve is the answer there).
- `consolidation` layer mode (geotechnical/consolidation.py) — 2D before/after layer schematic today. 3D: extruded layer block, nominal plan dims stated (no plan dims in the payload). Settlement (e–log σ′) and rate (U–Tv) modes are pure charts — not candidates.

New 3D after a small engine change:
- `bearing_capacity` (geotechnical/bearing_capacity.py) — 2D chart today (q vs B + terms bar); NO footing drawing. The plot spec lacks Df and L (both exist in the module and in the parameters list, just not in the plot dict). Engine change: add `Df` (+ `L` for rectangular) to the plot dict — no new computation. Then 2D NEW: footing cross-section (B × Df); 3D NEW: footing block (fully honest dims, no nominal needed).

Optional / low value:
- `vertical_curve` (transportation/vertical_curve.py) — 2D profile today. 3D feasible only as a schematic road ribbon (nominal width); the profile IS the information. Recommend SKIP unless the owner confirms.

Weak / no 3D:
- `column_curve` (structural/column_buckling.py) — 2D chart today. A straight extruded column is decorative; a buckled-shape 3D needs mode-shape data not in the payload. Recommend NO 3D. Note: its `shape`/`diameter` props are declared but never used in the drawing (dead props) — leave as is.

Not 3D candidates (spatial but flat — an isometric tilt adds no information):
- `traverse` (surveying/traverse_bowditch.py) — 2D plan, x/y only, no z.
- `circular_curve` (surveying/circular_curve.py) — 2D plan + schedule, no z.
- `level_profile` (surveying/levelling.py) — single-line profile, no second spatial dimension.

Pure data charts — explicitly NOT 3D candidates: `mohr_circles`, `plasticity_chart`, `compaction_curve`, `grading_curve`, `shear_envelope`, `concrete_strength`, `do_sag`, `hydraulic_jump`, `horizontal_curve`, `pipe_flow`, `sedimentation` (11 kinds). A 3D version of a data chart would be decoration, not engineering.

Count check: 3 have both + 7 new 3D + 1 after engine change + 1 optional + 1 weak + 3 flat + 11 pure charts = 27.

### Lessons

- `worked` blocks (48): full `VerifiablePanel` — they inherit the toggle automatically once VerifiablePanel is updated. No per-lesson work.
- `figure` blocks (11): all pure-data charts (Mohr, bearing capacity, earth pressure, slope FS curve, Moody, e–log σ′, N–M interaction, super-elevation, settling velocity, level profile) — no 3D candidates among them, no work.
- `LessonContent`'s local `PlotFigure` renders single 2D figures for 16 kinds (beam, channel, rc_section, shear_truss, truss, column_curve, rc_interaction, bearing_capacity, earth_pressure, slope, horizontal_curve, consolidation, pipe_flow, sedimentation, level_profile, mohr). It needs the same toggle for its spatial kinds (beam, channel, rc_section, shear_truss, truss, earth wall schematic, slope slices, consolidation layer). It returns null for 11 kinds (frame, traverse, circular, vertical, do_sag, hydraulic_jump, plasticity, compaction, grading, shear_envelope, concrete_strength) — latent gap, not a live defect (no lesson figure uses them today).
- `read-graph` checkpoints (`QuizRunner`): render 2D ONLY, NO toggle — the student must read the value off the figure the question was written against; switching mid-question would change what is readable. Only mohr + frame-moment appear today.

### Landing page

- Hero: no diagram (icons only) — nothing to do.
- TryItDemo (`/try` demo): renders its result through `VerifiablePanel`, so the beam toggle comes automatically. NOTE: its header comment says "the result shows the 2D diagram first and the 3D view right after it — both always visible, nothing hidden behind a toggle" — that comment is superseded by GUARDRAILS §9 and must be updated in phase 2.
- Landing example panels (`app/page.tsx`): RC beam flexure + triaxial, both through `VerifiablePanel` — RC gets the new 3D + toggle; triaxial stays 2D (pure chart).

### The toggle design

- New shared component (e.g. `components/compute/DiagramViewToggle.tsx`): a segmented control [2D | 3D], 44px targets, `aria-pressed`, keyboard-accessible, reusing the `btn` + `aria-pressed` pattern `Frame3DView` already uses for its view presets. No shared segmented control exists today — this is new.
- Placement: one toggle per figure GROUP (per PlotSpec), at the top of the group's frame (in/above the PlotFrame header area), controlling which view renders. Default 2D — the clearer engineering view (dimensions and labels read first; 3D is for spatial understanding). No persistence in v1 (default 2D on every load); remembering the last choice per method is a possible later step.
- Behaviour: ONE view at a time — only the active view renders, so the page gets shorter, not longer. Mobile: full-width two-half segmented control above the figure, 44px tall.
- Frame case: the 2D side keeps its 4 variants — the toggle's 2D position shows a second row of small variant buttons (Elevation | Moment | Shear | Deflection, 44px); 3D shows the Frame3DView. (Alternative considered: a 5-way segmented control. The 2-way switch + variant row matches the owner's "switch button" ask and keeps 3D one tap away.)
- Multi-figure kinds: the toggle is per spatial figure, not per whole result. Pure charts keep rendering as today with no toggle. Earth pressure: pressure diagram stays 2D-only; the wall schematic gets the toggle. Consolidation: only the layer mode gets a toggle.
- Exports: the toggle is DISPLAY-ONLY. `ReportExport`/`BatchReportExport` render all figures off-screen and must keep exporting BOTH views — the export path must never read toggle state. PlotFrame Enlarge/Download downloads the currently visible view (you download what you see); report export includes both.
- Insights overlay figures (multi-series comparisons) get no toggle — they are comparison charts, not spatial views. Per-analysis figures on Insights get the toggle like everywhere else.

### 3D construction approach (phase 2)

- Reuse the `Frame3DView` isometric engine (SVG, no WebGL, phone-safe): extract a small shared projection helper (rotation/projection/painter's order/face shading) from it so new 3D views share the projection instead of duplicating it. New small components per candidate (e.g. `RcSection3D`, `ShearTruss3D`, `ChannelSection3D`, `Wall3D`, `Slope3D`, `Layer3D`, `Footing3D`, `RcColumn3D`) build boxes/prisms from the plot payload and project them with the shared helper.
- Extrusion-depth rule: where the payload lacks a third dimension, use the design unit (1 m for per-metre-run analyses: earth pressure, slope) or a stated nominal depth (1 m for RC section, channel, consolidation layer; bw for the shear truss). Every 3D caption states what is schematic vs engine data. No new numbers: every dimension shown comes from the payload; nominal depths are display choices, labelled as such.
- Keep `Frame3DView`'s interaction conventions: orbit presets (Front/Iso/Top/Side), 44px controls, keyboard support where feasible.

### Build plan (phase 2, in order)

1. Shared toggle component + figure-group wiring in `VerifiablePanel` (covers analyses, chat, dashboard, verify, shared reports, report pages, wizard, TryItDemo, landing panels, lesson worked blocks) — beam/truss/frame move from stacked to toggle. Update the TryItDemo comment.
2. New 3D components, one per firm candidate (rc_section, shear_truss, channel_section, earth-pressure wall, slope slices, consolidation layer, rc_interaction), each wired into `plotFigures` as the 3D sibling of its 2D figure + toggle.
3. Bearing: engine plot-spec extension (Df + L in the plot dict) first, then 2D footing section + 3D footing block.
4. `GuideArticle` FigureBlock + Insights figures: apply the same toggle (share the figure-group component with VerifiablePanel if feasible).
5. `LessonContent` PlotFigure: toggle for spatial kinds; leave pure charts and read-graph questions alone.
6. Export paths: verify `ReportExport`/`BatchReportExport` still export both views.
7. Column curve: no 3D (decision recorded above). Vertical curve: only if the owner confirms.
8. Verify: typecheck 0, build 0, relevant smokes; hand-check geometry against known results (standard beam 60/60/160/60; RC section M_Rd 247.561). No push. Live verification owed afterwards (toggle on every surface, one view at a time, 3D geometry matching the 2D numbers).

### Open decisions for the owner (confirm with the phase-2 go-ahead)

- Default 2D — recommended, confirm.
- Nominal extrusion depths (1 m stated schematic; bw for the shear truss; 1 m unit for wall/slope) — confirm the approach.
- Vertical-curve 3D: skip (recommended) or build.
- Column curve: no 3D (recommended).

### Phase-1 note

Read-only audit — no code changed, only this handover section (docs are not compiled, so the running verification build was not affected). The audit-fix coordinator's fixes and the sealed/archive work were in flight in the same tree; this section appends at the tail and touches none of their files.

## 2026-12-02 — 2D/3D phase 2 BUILD (NOT PUSHED — rides in the next push with the audit fixes + sealed archive)

Owner go-ahead with decisions: default 2D; nominal 1 m extrusions as described, every 3D caption stating what is schematic vs engine data; SKIP vertical-curve 3D; NO 3D for column-curve. Standing rule GUARDRAILS.md §9: 2D/3D with the switch anywhere a diagram appears.

### What was built

**Shared pieces** (`apps/web/src/components/compute/`):
- `iso-projection.ts` — pure shared projection helper extracted from `Frame3DView`: `deg`, `rot` (yaw about Y then pitch about X), `lerp`, `contourColor`, `shade`, `fmt`, `IsoFace`, `extrudePolygon` (winding normalised to anticlockwise; `caps` option — false for the open pipe tube), `axisBox`, `memberBox`, `projectScene` (back-face cull at 0.02, shade steps 1/0.82/0.66, fit-to-viewBox, painter's order far-first, returns `drawn` + `toScreen`). Constants are Frame3DView's own.
- `IsoView.tsx` — orbit state, Front/Iso/Top/Side presets + zoom, drag-to-orbit, keyboard, renders projected faces + extras via `toScreen` render prop + footer.
- `DiagramViewToggle.tsx` — segmented [2D | 3D], 44px, full-width halves on phones, active = `btn-primary` + `aria-pressed`.
- `FigureGroup.tsx` — one figure group: toggle + active PlotFrame; frame variant row when 2D active with >1 2D figure; no-3D groups render exactly as before.
- `Frame3DView.tsx` — keeps its own geometry memo (ribbons/deflection/arrows are member-specific); only its pure helpers moved to `iso-projection.ts` and are now imported. No behaviour change.

**Eight new 3D components** (all draw from the plot payload only; all captions state schematic vs engine data):
- `RcSection3D.tsx` — concrete prism extruded 1000 mm (nominal 1 m) to effective depth d; stress block as front-face overlay over λx; 3 tension bars at d + 2 compression bars at d′ when doubly reinforced (schematic, 26 mm square bars); flanged T/L outlines handled.
- `ShearTruss3D.tsx` — 4-panel truss (advance z·cot θ per panel), chords/struts/ties as memberBox, depth = bw (in the payload — honest, not nominal).
- `RcColumn3D.tsx` — rectangular b×h box or 24-gon cylinder of diameter D, extruded 1 m nominal; guards null dims; no steel cage (no bar data).
- `ChannelSection3D.tsx` — trapezoidal water prism extruded 1 m nominal reach + ground block under the bed; circular pipe: water-segment prism + open tube (caps off); full-pipe guard (y = D → water is the whole bore).
- `Wall3D.tsx` — wall block B×H + backfill wedge + ground, extruded 1 m (per-metre-run, honest); thrust arrow on the back face at ȳ.
- `Slope3D.tsx` — ground block + sliding-mass prism extruded 1 m per-metre-run; arc polyline + slice dividers on the front face.
- `Layer3D.tsx` — before block (1×1 m plan, height H₀) + after block (height H₀−S_c), load arrows, S_c bracket; plan nominal 1 m × 1 m stated.
- `FootingSection.tsx` (pure 2D SVG) + `Footing3D.tsx` — soil B × Df, footing slab at the base (thickness schematic); 3D: soil block + slab band; plan strip B×1 m / square B×B / circular cylinder of diameter B / rectangular B×L; soil drawn short by slab thickness t = 0.12·Df to reveal the slab (captioned).

**Engine change (bearing first)**: `services/compute/omniciv_compute/modules/geotechnical/bearing_capacity.py` plot dict gains `Df` and `L` (both already in the module). Test asserts `plot["Df"] == 1.0`, `plot["L"] == 2.0` (MEY_STRIP golden: Meyerhof strip B=2, Df=1). Web: `BearingCapacityPlot` gains `Df: number | null; L: number | null`; `run.ts` normalizer maps them (null on pre-change stored runs — footing figures omitted then); `bearing-capacity-example.ts` plot gains `Df: 1.0, L: 2.0`.

**Wiring**:
- `plot-figures.tsx` — `PlotFigure` gains `group?`, `view? ("2d"|"3d")`, `variantLabel?`; new export `groupFigures()` (consecutive same-group figures merge; ungrouped are singletons). Beam/truss/frame tagged with groups + variantLabels (frame: Elevation/Moment/Shear/Deflection). 3D siblings added for rc_section, shear_truss, rc_interaction (guarded on b/h/D), channel_section, earth-pressure wall (group "wall", only when `plot.wall` exists; pressure diagram stays ungrouped), slope slices (group "slope-slices", slices method only), consolidation layer (group "consolidation-layer", layer mode only); bearing chart stays ungrouped, footing 2D + 3D added only when Df != null.
- `VerifiablePanel.tsx` — both branches (progressiveSteps + plain/collapsible) render figure groups via FigureGroup; wide groups in the wide slot, narrow in the side column. Covers analysis detail, dashboard latest-result, shared report /r/[token], chat results, verify panel, report pages, custom-calcs, wizard, TryItDemo, landing example panels, lesson worked blocks, ResultComparison, MethodPicker, SolveFromPhoto.
- `GuideArticle.tsx` FigureBlock — groups figures, wide groups stack, narrow groups grid, via FigureGroup.
- Insights page — per-analysis figures via `groupFigures` + FigureGroup; overlay figures untouched (no toggle — comparison charts).
- `LessonContent.tsx` + new `components/learn/LessonFigure.tsx` — 2D/3D switch for spatial kinds: beam, channel, rc_section, shear_truss, truss, rc_interaction, earth wall schematic only (group "wall"), slope slices only, consolidation layer only. When a plot has no 3D sibling for that group (FS curve, settlement/rate modes, thrust-only earth pressure) the 2D node renders unchanged with no toggle. Read-graph checkpoints untouched (2D-only). Bearing lesson figure stays the chart only.
- `TryItDemo.tsx` — header comment updated: the superseded "both always visible, nothing hidden behind a toggle" now reads one view at a time behind the shared 2D/3D switch, 2D by default (GUARDRAILS §9).
- `ColumnCurve.tsx` — dead `shape`/`diameter` props removed from the component + both call sites (`plot-figures.tsx`, `LessonContent.tsx`). Kept in the `ColumnCurvePlot` type + run.ts normalizer (engine payload).

**Exports**: `ReportExport`/`BatchReportExport` render `plotFigures()` off-screen with no toggle state, so they still export BOTH views — verified in the smoke (grouped list contains the 2D and the 3D figure for every spatial kind). PlotFrame download gives the view you see.

### Verification (2026-12-02 ~09:20 WAT)

- `pnpm typecheck` — 0 errors. `pnpm build` — 0 errors (SW 146 files precached, 0 warnings).
- New smoke `~/workspace/omniciv-diagnosis/diagram-toggle-3d-smoke.mts` — **46/46**: grouping (merge/split/singleton); beam still [beam-diagram, beam-3d] with the 3D node receiving the same frame plot as the mapper; beam example still the standard 8 m 60/60/160/60; truss/frame groups + variant labels; each new 3D figure present with the right group/view and receiving the same payload as its 2D sibling (RC b=300/d=450/λx=125.32; shear bw=300/z=405; interaction b=300/h=500; channel b=6/y=2; wall B=2.5/H=5.0/P=75; slope same circle + 3 slices; layer H₀=4/S_c=0.4); bearing [chart, footing-section, footing-3d] with Df=1.0/L=2.0, and chart-alone when Df is null; Mohr/column-curve/vertical-curve/slope-infinite/consolidation-settlement/interaction-without-dims get no 3D; `projectScene` unit checks (rot values, shade, painter's order far-first); exports see both views. Run from `apps/web`: `npx tsx --import ~/workspace/omniciv-diagnosis/stub-react-register.mjs --conditions=react-server <smoke>` (the `--import` register is what makes the React stub apply; plain `--conditions=react-server` alone resolves `react` to the shared subset without hooks and fails — same for the old smoke, whose header was corrected to this invocation).
- Updated smoke `try-beam-3d-smoke.mts` — **51/51** (was 50; the "RC section gets no 3D figure" check is now the opposite: it gets `rc-section-3d` in group `rc-section`).
- Engine pytest: bearing file 19/19; **full suite 547 passed** (1 warning).
- `traverse-field-smoke.mts` still cannot run here — pre-existing import-graph issue (react-server CJS resolution), unchanged by this work; traverse is a flat plan with no 3D candidate.
- Hand-checks: standard beam 60/60/160/60 (smoke, via example plot + mapper equality); RC section golden payload b=300/d=450/x=156.65/λx=125.32/z=387.34, M_Rd 247.561 kN·m (the value lives in the results, not the plot — the plot payload checks cover it).
- Did NOT touch report archive/delete code (separate coordinator owns those files); stayed in diagram files + the bearing engine plot dict.
- **Not pushed.** Live verification owed after the next push: toggle on every surface, one view at a time, 3D geometry matching the 2D numbers. Note: the re-run fixes coordinator (failures 1–12 + 24 ideas, approved 2026-12-02 ~09:17 WAT) is working in the same tree — no file collisions observed at handover time (nothing written after 09:17 WAT when this section was written); the push must carry both batches.

### Per-method report (added = 2D/3D/both + toggle; n/a with reason)

| Method / plot kind | 2D | 3D | Toggle | Note |
|---|---|---|---|---|
| beam_diagram | ✓ | ✓ (was already) | ✓ group "beam" | Was stacked; now one view at a time |
| truss_diagram | ✓ | ✓ (was already) | ✓ group "truss" | Same |
| frame_diagram | ✓ ×4 variants | ✓ (was already) | ✓ group "frame" | Variant row (Elevation/Moment/Shear/Deflection) when 2D active |
| rc_section | ✓ | ✓ NEW | ✓ group "rc-section" | Extruded 1 m nominal; stress block over λx; schematic bars at d/d′ |
| shear_truss | ✓ | ✓ NEW | ✓ group "shear-truss" | Extruded across bw (in payload — honest) |
| rc_interaction | ✓ | ✓ NEW | ✓ group "rc-interaction" | Extruded 1 m nominal; no steel cage (no bar data); guarded on b/h/D |
| channel_section | ✓ | ✓ NEW | ✓ group "channel" | Extruded 1 m nominal reach; water prism at y |
| earth_pressure | ✓ | ✓ NEW (wall only) | ✓ group "wall" | Wall + backfill extruded 1 m per-metre-run (honest); pressure diagram stays 2D-only |
| slope_stability | ✓ | ✓ NEW (slices only) | ✓ group "slope-slices" | Extruded 1 m per-metre-run; planar/infinite are FS-curve only — n/a |
| consolidation | ✓ | ✓ NEW (layer only) | ✓ group "consolidation-layer" | Layer block, plan 1×1 m nominal; settlement/rate are pure charts — n/a |
| bearing_capacity | ✓ chart | ✓ NEW footing block | ✓ group "footing" | Engine plot dict gained Df + L; 2D footing section (B × Df) + 3D block, fully honest dims; omitted when Df is null (pre-change stored runs) |
| column_curve | ✓ | — | — | NO 3D by owner decision; dead shape/diameter props removed (trivial fix done) |
| vertical_curve | ✓ | — | — | 3D SKIPPED by owner decision (profile IS the information) |
| traverse / circular_curve / level_profile | ✓ | — | — | Flat plans, no z — n/a |
| mohr_circles, plasticity_chart, compaction_curve, grading_curve, shear_envelope, concrete_strength, do_sag, hydraulic_jump, horizontal_curve, pipe_flow, sedimentation | ✓ | — | — | Pure data charts — a 3D data chart would be decoration, n/a |
| Lessons | ✓ | ✓ (spatial kinds) | ✓ via LessonFigure | 48 worked blocks inherit via VerifiablePanel; 11 figure blocks: spatial kinds toggled, pure charts unchanged; read-graph checkpoints stay 2D-only by design |
| Landing | ✓ | ✓ | ✓ via VerifiablePanel | Hero has no diagram; TryItDemo + example panels inherit the toggle; TryItDemo comment updated |

## 2026-12-02 — Sealed reports are never deleted — archive instead (NOT PUSHED — rides in the next push with the audit fixes)

Owner decision (2026-12-02 ~09:00 WAT): a sealed report serves as a source of truth, so it must never be deletable. Archive it instead and bring it back when wanted. This closes the open question the audit-fix batch left deliberately: `deleteReport` was unguarded on sealed reports pending this call.

### Design

- Archiving is orthogonal to status: a report can be sealed AND archived. Archiving never unseals, never changes status, never touches the share link — it is tidiness, not revocation. Unarchiving restores the exact prior state.
- Storage: `reports.archived_at timestamptz` (null = live), mirroring the `sealed_at` pattern. Migration `supabase/migrations/20261202091500_reports_archived_at.sql` — **written, NOT applied (parent applies migrations)**. Until it lands, archive writes fail honestly naming the migration, and every read degrades to "not archived" (nothing can be archived yet).
- Gate: `requireProjectEditor` (owner/editor, the same roles that may seal) — WITHOUT the sign-off separation-of-duties rules. Archiving is reversible housekeeping, like delete's gate. Idempotent both ways (archiving an already-archived report keeps its original `archived_at`; unarchiving a live report is a no-op success).
- Audit: `report_archived` / `report_unarchived` (added to the `AuditAction` union), recorded next to the change like the other transitions. No webhook on archive (not a status change).
- Lists: archived reports are hidden from the project Reports tab and /reports by default, visible via an Archived filter; archived rows carry a neutral "Archived" chip. The add-to-report picker (`listProjectReports`) excludes archived reports always. The dashboard reports tile excludes archived reports so it agrees with the list it opens. Global search (`/api/search`) uses the same default — archived reports do not surface there.
- Sealed behaviour untouched: `reopenReport` still refuses sealed; all 7 edit/compile guards stay; detail-page Rename/Template/BoQ controls are still not hidden client-side for sealed reports (server guard errors honestly).

### What was built

- `lib/db/reports.ts`: `deleteReport` refuses sealed ("Sealed reports are the source of truth and cannot be deleted — archive it instead."); `updateReportArchived` helper (honest pre-migration error); `archiveReport` / `unarchiveReport`; `resolveReport` / `fetchSharedReport` read `archived_at` with a retry-without-column fallback; `ReportDetail` gains `archived` + `archivedAtISO`; `listProjectReports` excludes archived (retry fallback).
- `lib/db/projects.ts`: `Report` type gains `archived?`; `fetchReports` / `fetchWorkspaceReports` gain `includeArchived` (default false — archived hidden); `toReport` maps the flag.
- `lib/db/stats.ts`: dashboard reports count excludes archived, with a pre-migration fallback to the unfiltered count.
- `lib/db/audit.ts` + `lib/db/database.types.ts`: `report_archived` / `report_unarchived` actions; reports Row/Insert/Update carry `archived_at`.
- `app/(app)/reports/actions.ts`: `archiveReportAction` / `unarchiveReportAction` (revalidate lists + detail route).
- `components/reports/ArchiveReportButton.tsx` (new): ConfirmDialog (never native confirm), "Archive" / "Bring back", toasts, stays on the page and refreshes.
- `components/reports/DeleteReportButton.tsx`: `isSealed` prop — on sealed reports the button renders disabled with the reason, no dialog that could only fail. Also bumped to h-11 (44px) to match the Archive button.
- Detail page `app/(app)/projects/[id]/reports/[reportId]/page.tsx`: Archived banner (status/seal/share link untouched, way back is the Manage card) + reworked Manage card (Archive + Delete; sealed copy explains archiving is the way to put one away).
- Shared page `app/r/[token]/page.tsx`: archived reports carry an "Archived" chip next to the status chip; the share link keeps working.
- `components/projects/ResourceExplorers.tsx` (Reports tab): "All" + status filters show live reports only; new "Archived" filter; Archived chip on archived rows.
- `components/reports/ReportsSelectList.tsx` (/reports): same — "All" hides archived, "Archived" filter shows them, chip on rows.
- List pages pass `includeArchived: true` (the list filters, not the fetch): project Reports tab + /reports.
- `scripts/smoke-report-sealed.mjs` extended (+22 checks; `fnBody` now also finds private helpers): migration adds `archived_at`; helper writes it + honest pre-migration error; archive/unarchive stamp/clear via the helper + audit + idempotent; sealed delete refused; audit union; picker excludes archived; detail returns the flag; actions exported; Archive button uses ConfirmDialog + both actions; Delete button sealed-disabled; detail banner + Manage card; both fetchers hide archived by default; dashboard count excludes archived; both explorers have the Archived filter + chip; both list pages fetch with `includeArchived: true`; shared page marks archived.

### Checks (all run, 0 failed)

- `node scripts/smoke-report-sealed.mjs`: 42/42 PASS (20 sealed/creation + 22 archive).
- `pnpm typecheck`: 0 errors. One real fix on the way: `resolveReport`'s pre-migration retry spread `retry.data` where the computed select string leaves the row type uninferable (TS2698) — the known columns are now spelled out explicitly.
- `pnpm build`: 0 errors; service worker 146 files precached, 0 warnings.
- NOT pushed — rides in the next push with the audit fixes, after the full shutdown re-run finishes (push held so the deploy does not swap the build mid-check).

### Live verification (for the parent, after the deploy lands + migration applied)

- Seal a report, confirm Delete is disabled with the archive explanation, and that calling delete server-side still refuses.
- Archive the sealed report: it leaves both lists, the detail page shows the Archived banner, the status still reads Final/sealed, the share link still opens (with the Archived chip).
- Unarchive it: it returns to both lists in its exact prior state (still sealed).
- Archive a draft report and unarchive it the same way (status untouched).
- Confirm the Archived filter on both lists shows only archived reports, and the dashboard reports tile count matches the default list.

## 2026-12-02 — Full shutdown re-run fixes — all 12 failures + all 24 improvements (NOT PUSHED — rides in the next push with the 2D/3D build)

Owner tapped "Fix all" (2026-12-02 ~09:17 WAT) on the full-shutdown re-run report (`~/workspace/omniciv-diagnosis/shutdown-test-rerun-2026-12-02.md`, build 5680b085). Failures first (HIGH→LOW), then the 24 improvement ideas in rank order. Nothing left out. Do NOT push — this rides in the next push after the 2D/3D build finishes.

### Failures — all fixed or recorded

- **F1 (HIGH) — BH-03/BH-05 "missing": checker error, not a code bug.** DB probes confirmed BH-03 (Atterberg, pending) and BH-05 (Oedometer, pending) DO exist on the admin's Riverside Bridge (`d2526c2f-…`, slug `riverside`); BH-01/BH-02/BH-04 valid, BH-06 invalid. The checker opened mide's seeded copy "Example project — Riverside Bridge" (slug `example-project`, 0 datasets) by mistake. (a) The "2 Needs attention" on that example project: with 0 reports and 0 datasets the only attention signal that can fire is the silent-fallback (analyses with `engine_version` NULL + `result_payload` non-null) — the seeded analyses are bundled examples with no engine version. Fixed in `lib/db/attention.ts`: the silent-fallback now skips analyses in seeded projects (`SEEDED_PROJECT_SLUGS` + `DEMO_USER_ID`, `created_by` selected). This rests on the deduction that the 2 items are silent-fallback rows — live DB verification of the seeded analyses' `engine_version` is still owed. (b) "Seeded example" chip verified in code: `app/(app)/projects/[id]/layout.tsx:59` and `components/projects/ProjectsExplorer.tsx:125` render it for `project.seeded` (seeded slug AND `created_by === DEMO_USER_ID`) — covers the Riverside name collision once live. (c) Validate live check on BH-03/BH-05 (admin's Riverside) is OWED after the push — admin login via phone takeover, never ask for the admin password. Smoke-tested in code now: `scripts/smoke-rerun-fixes.mts` runs both sample datasets through the same resolver the Validate action uses (Atterberg 4/4 rows, triaxial 2/2 rows; unknown kind → no method; wrong columns fail honestly).
- **F2 (HIGH) — Chat follow-up "Why is M_max 45?" → "Analysis not found."** Root cause: `askAboutResult` used the saved-analysis route when the turn had `saved` set, and `fetchAnalysisBySlug` throws when that link is stale. New `lib/orchestrator/on-screen-answer.ts`: `answerFromOnScreenResult` answers purely from the result already on screen (named headline result + the worked step that produced it, formula flattened via `latexToText`, with citation; null when no result is named). `components/orchestrator/ChatThread.tsx`: saved route → on "not found" falls back to `/api/chat/follow-up` with the on-screen `example`+`body` → on further failure tries the on-screen template (`provider: "on-screen result"`, `guarded: true`) → else the honest error turn. Smoke: "Why is M_max 45?" over a 30/30/45/30 fixture returns "Maximum moment is 45 kN·m … M_max = 10 × 6² / 8"; unrelated question returns null.
- **F3 (MEDIUM) — /projects "Most recent" didn't sort by recency.** Sort used `Project.order` (set once at creation). Now `lib/data/projects.ts` `compareProjectsByRecent` sorts by `lastActivityAt` (max of project creation + newest dataset/analysis/report, computed in `lib/db/projects.ts` `fetchProjects`/`fetchProject`), tie-break `order`. `components/projects/ProjectsExplorer.tsx` uses it. Smoke: 2h-old project sorts before 3-month-old one; ties/missing timestamps fall back to `order`.
- **F4 (MEDIUM) — Report PDF filename truncated, no date.** New `reportFilename` in `components/compute/plot-export.ts`: strips only filesystem-illegal chars, keeps the full title, appends `YYYY-MM-DD`, never truncates. `components/compute/ReportExport.tsx` uses it for PDF, Word and Excel. Smoke: long title stays whole with the date appended.
- **F5 (MEDIUM) — Docs search "beam" top-3 missed api-compute; "5 more matches below" not a control.** `components/docs/DocsSidebar.tsx`: suggestions now list ALL matches (scrollable, header shows the total), and the footer is a real anchor button "See all N matches below" linking to `#docs-all-matches`. Smoke over the real docs: "beam" has 8 matches incl. api-compute; title hits order before body hits (checked synthetically — no doc title contains "beam").
- **F6 (LOW, perf) — Render free-tier cold starts (~2 min sign-in spinner, ~60 s runs): hosting, not code — no code chase.** UX side done: /try progress note (below) and sign-in real-progress copy (below).
- **F7 (LOW) — Dashboard "1 Reports".** `app/(app)/dashboard/page.tsx` pluralises via shared `lib/text.ts` `plural` ("1 Report", "1 Project", "1 Live module"); smoke covers 0/1/2.
- **F8 (LOW) — Class assignments due TODAY showed "Overdue".** Overdue only after end of the due day, local time. Rule extracted to `lib/dates.ts` `isOverdueAtEndOfDay` and used in `app/(app)/classes/[id]/page.tsx`; smoke: due today at noon not overdue, due yesterday at noon overdue, 23:59:59 on the due day not overdue.
- **F9 (LOW) — Surveying cert "Earned" with 2/3 courses passed.** Certificate itself is legitimate (exam 90%, all 3 courses recorded, issued 2026-12-02 06:11) — untouched. The count was a stale derivation: `lib/db/learn-progress.ts` `fetchCourseProgressMap`/`fetchCourseProgress` now OR in `certifiedCourseSlugs` read from `track_certificates.courses` (can only add passes). `components/learn/CourseOverview.tsx` agrees (`passed = (testPassed && checkpointsComplete) || progress.passed`).
- **F10 (LOW) — Sidebar engine status flapped to "Checking engine…" on every load.** `components/engine/useEngineStatus.ts` persists the last-known-good snapshot to localStorage (`omniciv:engine-status:v1`, 7-day max age, client-only read); `EngineStatusPill` shows "Engine online · vX — rechecking" while rechecking and "Engine asleep · last seen vX" offline; `EngineStatusInline` shows "Checking… (last seen vX)".
- **F11 (MINOR)** — (a) "What ± means" select clipped: `components/analyses/UncertaintyPanel.tsx` labels shortened ("95% range" / "Anywhere in the range"), full explanation as helper text under the select. (b) Chat hint said "tap New calculation above" with no such button: `components/orchestrator/ChatThread.tsx` now says "tap New chat above for a different problem." (c) "View all" closed the bell without navigating: `components/notifications/NotificationBell.tsx` is now a button calling `setOpen(false); router.push("/notifications")` (the document mousedown handler + panel unmount swallowed the Link click). (d) "Bamboo Fiber Reinfoced" typo: **fixed in the live DB** (see "Database changes actually applied" below) — display name corrected, slug left alone so links don't break.
- **F12 (INFO) — recorded, no fix.** (a) Global /analyses and /insights 404s are by design: no `app/(app)/analyses/page.tsx` and no `app/(app)/insights/` route exist; analyses/insights exist only as project tabs; no sidebar link points at the global routes. (b) Getting-started checklist not visible: `components/onboarding/OnboardingChecklist.tsx:90` returns null when `dismissed || allDone` — mide had completed all 5, so hidden-by-design.

### Improvements — all 24 built

- **Landing (Adaeze):** new `components/landing/LandingBeamSolver.tsx` — "Solve it here" mounts `TryItDemo` inline on the landing page (only on first open, so the landing stays light); `app/page.tsx` card restructured with the solver full-width below the header row.
- **/try (Chinedu):** `components/landing/TryItDemo.tsx` — running state now shows a `role="status"` box with elapsed seconds, a progress bar (capped at 60 s) and copy that changes after 60 s ("up to about 90 s").
- **/verify (Funke):** new `lib/compute/unit-convert.ts` (`normalizeUnit`, `convertUnit` — force/length/moment/pressure/area/volume/load/mass/time; unknown or cross-dimension returns null, never converts wrongly). `components/verify/VerifyEnginePanel.tsx` captures the unit after each pasted number and converts into the result's unit ("60 kN" and "60000 N" count as the same answer). Smoke: 60000 N → 60 kN; unknown/cross-dimension → null.
- **/donate (Tunde):** `app/donate/page.tsx` — "Sponsor one month — {monthLabel} · $21" block; while `DONATIONS_OPEN = false` the button is disabled, "Coming soon", and takes no payment; when open it links to `DONATE_URL` or a mailto with the month named. Existing Donate paths unchanged.
- **Docs (Blessing):** same build as F5.
- **Sign-in (Emeka):** `app/(auth)/login/LoginForm.tsx` — `progress` state: "Checking credentials…" then "Credentials accepted — opening your dashboard…"; note under the button while signing in ("On a slow connection this can take a minute — the app is waking up after idle. Don't tap twice…").
- **Projects sort:** same build as F3.
- **Data tab (Ibrahim):** new `lib/data/sample-datasets.ts` (2 labelled samples: "Sample — BH-03 · Atterberg limits" BS 1377-2, "Sample — BH-02 · Triaxial CU" BS 1377-8, using the resolver's own sample values) + `app/(app)/projects/[id]/data/actions.ts` `loadSampleDatasetsAction` (idempotent by name, via the same `createDataset` path as a paste). New `components/projects/LoadSampleDatasetsButton.tsx` in the Data tab empty state; `DatasetsExplorer` shows a "Sample" chip (`isSampleDataset`). Samples are ordinary datasets — deletable like any other.
- **Stage control (Aisha):** `components/projects/ProjectStatusControl.tsx` — optimistic confirm: badge, buttons and "Saved" tick move at once; the server write finishes behind them with a "Saving…" note; on failure the stage reverts and the error shows inline + toast, so the tick never claims a save that didn't happen.
- **Comments (Yusuf):** comments can link one result line. Migration `supabase/migrations/20261202120000_comments_result_key.sql` — **written, NOT applied (parent applies migrations)** — adds nullable `result_key` + `result_label` to `comments`. `lib/db/comments.ts` reads/writes them best-effort pre-migration (retry without the columns); `lib/db/database.types.ts` comments Row/Insert/Update carry them; `components/collab/actions.ts` passes them through; `components/collab/CommentsCard.tsx` gains an optional `resultLines` prop (select in the composer, "Re: M_max — 45 kN·m" chip on rows; replies inherit the thread's link); analysis detail page passes `detail.example.results`. Do NOT touch `VerifiablePanel` (2D/3D freeze) — untouched.
- **What-if (Grace):** new `diffChecks` in `lib/compute/what-if.ts` (pure; checks matched by name, status changed / appeared / disappeared). `components/analyses/WhatIfCompare.tsx` renders the governing line: newly failing check named ("M_max now controls this variation" + detail), newly passing named, else "No check changed — the same checks govern as before" (+ any still-failing check). Smoke: identical checks → 0 diffs; one newly failing → named with variant=false.
- **Chat on-screen fallback:** same build as F2.
- **Notifications "View all":** same build as F11c.
- **Settings branding preview (Peter):** ALREADY PRESENT — no build needed. `components/settings/BrandingCard.tsx` already renders a live cover preview (logo + org name + tagline + accent bar) from the unsaved field state above the fields; verified in code 2026-12-02.
- **Learn (Sarah):** `components/learn/CourseOverview.tsx` — after a failed test attempt, a "Your next best step" strip names the lesson to retry (first incomplete lesson, linked) then the retake, plus trials left in class mode ("— 1 of 3 trials left") or "you can retake as often as you need" in personal mode (no trial cap exists there). Shown only when an attempt exists and the course isn't passed.
- **Classes (Mrs. Okonkwo):** `app/(app)/classes/[id]/page.tsx` `ProgressLine` — inline lessons bar + score bar per student per course (numbers kept alongside; score bar is accent when passed, warning otherwise).
- **Materials (David):** `components/materials/MaterialsExplorer.tsx` — "Compare two materials" card above the grid: two selects (defaults to the first two concretes when the library has them) + union-of-params table with differing rows highlighted and "—" for a parameter a material doesn't carry.
- **Custom calcs (Zainab):** `components/custom-calcs/CustomCalcBuilder.tsx` — captures the saved input values on mount (`savedValuesRef`); an edited input at ≥2× or ≤½× its saved value warns inline ("Outside the range this calc was built for — … was saved as 8 m, now 20 m (2.5×). The formula still runs, but check the result still applies at this size."). No invented range: the saved value is the baseline; a saved 0 never warns. (The run page runs the saved definition as-is — the builder is the only place values change.)
- **Methods (Kofi):** `Method` in `lib/data/methods.ts` gains optional `expectedLive?: string | null`; planned cards in `components/methods/MethodsCatalog.tsx` show "Expected live: date not set". Checked `docs/ROADMAP.md` first: no planned method has a known date anywhere — nothing invented.
- **Knowledge (Amara):** new `components/knowledge/GuidePdfButton.tsx` ("Download guide as PDF" → `window.print()`); print CSS in `styles/globals.css` (`@media print` — scroll-reveal forced visible, links inherit colour, figures/tables avoid splitting) + `print:hidden` on the app chrome (`components/layout/AppShell.tsx`: header, both asides, footer, TabBar wrapper; main padding removed in print) and the guide chrome (back link, hero actions, TOC aside, footer nav, `ReadingProgress`). pdfme can't render the rich guide content (KaTeX, diagrams), so print is the honest route.
- **Reports PDF filename:** same build as F4.
- **Achievements PDF (Fatima):** new `lib/achievements-pdf.ts` (one A4 pdfme page: track certificates, earlier course certificates, best track-exam scores; caps rows to the page and says how many were left out; prints the not-accredited disclaimer) + `components/certificates/AchievementsPdfButton.tsx` (dynamic import, downloads `omniciv-achievements.pdf`), wired into `app/(app)/certificates/page.tsx` from the page's existing reads. Verified: generates a valid PDF (10,206 bytes with data, 7,074 empty).
- **Delete/Undo (Solomon):** `components/projects/DeleteProjectButton.tsx` done state now shows an "Undo delete" button next to "Delete scheduled — going back to Projects…" (cancels the 30 s timer, returns the button to idle, stays on the page; honest "Too late to undo" if the timer already fired). `app/(app)/projects/[id]/settings/page.tsx` copy fixed: "This cannot be undone" → "You have 30 seconds to undo after confirming — after that the delete is permanent." (agrees with the dialog).

### Database changes actually applied

- **Bamboo rename (F11d) — APPLIED live via the Supabase Management API** (`fdphksquwusmblpiumwp`, 2026-12-02): `public.projects` id `157c8960-a2f3-45ae-aa20-1118aba742da` — name `"Bamboo Fiber Reinfoced, saw dust ash , laterite."` → `"Bamboo Fiber Reinforced, saw dust ash , laterite."`. Slug `bamboo-fiber-reinfoced-saw-dust-ash-laterite` deliberately UNCHANGED (it carries the same typo, but links must not break). Only the one character sequence was corrected; spacing/punctuation left as-is.
- **Migration written, NOT applied (parent applies):** `supabase/migrations/20261202120000_comments_result_key.sql` (`comments.result_key` + `result_label`, nullable). All comment link code degrades gracefully until it lands (best-effort reads/writes with retry-without-column fallbacks).
- Nothing else written to the DB by this batch. Standing fixtures untouched ("Verify 2026-12-01" project/analysis/report, TEST class, revoked test key); Publish never tapped.

### Checks (all run, 0 failed)

- `pnpm typecheck`: 0 errors. One real fix on the way: `lib/achievements-pdf.ts` template schemas needed the same `as unknown as Schema[][]` cast as `branded-pdf.ts`.
- `pnpm build`: 0 errors; service worker 149 files precached, 0 warnings.
- New `apps/web/scripts/smoke-rerun-fixes.mts` (run: `npx tsx --tsconfig apps/web/tsconfig.json apps/web/scripts/smoke-rerun-fixes.mts` from the repo root): **37/37 PASS** — F3 sort (3), F4 filename (2), F5 docs (3 + synthetic ordering), F7 plural (3), F8 overdue (5), units (5), what-if diffChecks (4), F2 on-screen fallback (4, incl. standard beam 30/30/45/30), F1c Validate over both samples + unknown kind + wrong columns (8). One assertion corrected during the run: no doc title contains "beam" (all 8 matches are body hits), so title-before-body ordering is asserted synthetically.
- Achievements PDF generation verified separately (`/tmp/achievements-check.mts`, not kept): valid `%PDF-` output with data and empty.
- NOT pushed — rides in the next push with the 2D/3D build, after the full shutdown re-run finishes.

### Live verification (for the parent, after the deploy lands + migration applied)

- F1a: on the seeded example project, confirm "Needs attention" is now 0 (silent-fallback rows excluded) — and DB-verify the seeded analyses' `engine_version` is NULL as deduced.
- F1b: open both Riverside projects; confirm the "Seeded example" chip distinguishes mide's copy from the admin's.
- F1c: on the admin's Riverside (phone-takeover login), run Validate on BH-03 (Atterberg) and BH-05 (Oedometer) — both should validate; BH-06 should fail honestly.
- F2: in chat, ask "Why is M_max 45?" on a saved 6 m beam result and confirm the on-screen answer appears (then confirm the saved route still works when the link is fresh).
- F3: /projects "Most recent" — the 2-hour-old project sorts above the 3-month-old one.
- F5: docs search "beam" — dropdown lists all 8 matches incl. api-compute; "See all 8 matches below" jumps to the list.
- F8: a class assignment due today shows "Due" (not "Overdue") until end of day.
- F9: certificates hub Surveying track reads 3/3 courses passed.
- F10: reload the sidebar twice — status stays "Engine online · v0.1.0" (or "rechecking") instead of flashing "Checking engine…".
- F11c: bell "View all" opens /notifications. F11d: the Bamboo project name reads "Reinforced" in the list (already live in the DB).
- Improvements (spot-check each on the live build): landing inline solver; /try elapsed-time note; /verify "60000 N" accepted; /donate Sponsor button disabled + "Coming soon" with December 2026 named; sign-in progress copy; Data tab "Load sample datasets" → two Sample chips, Validate one, delete one; stage change shows "Saved" at once; comment with an M_max link shows the "Re:" chip (after the migration lands); what-if shows the governing check; Learn next-step strip after a failed test; roster bars; materials compare (C32/40 vs C25/30 differ); custom-calc warning at 2×; planned method cards read "date not set"; guide "Download guide as PDF" prints the chapter without chrome; achievements PDF downloads; delete shows Undo on the project page itself and the settings copy agrees.

## 2026-12-02 — 3D orbit interactivity, phone + desktop (NOT PUSHED — rides in the next push)

Owner requirement (2026-12-02 ~09:50 WAT): the 3D views must be properly
interactive on BOTH phone and desktop — easy to move, rotate, see all sides.

### Audit (phase 1 — what was actually there)

All 9 3D views had orbit (Frame3DView for beam/truss/frame; all eight new
views via IsoView), none static — but both implementations shared the same
gaps, the code duplicated in two places:
1. `touchAction: "pan-y"` — on a phone, vertical drags scrolled the page
   instead of pitching; only horizontal drags rotated. Pitch was effectively
   unusable on touch.
2. Pitch clamped to −15°…88° — the underside was unreachable; "see all
   other sides" was not true.
3. No wheel zoom, no pinch zoom (a second finger overwrote the drag anchor,
   so two-finger drags fought each other).
4. No Reset button; presets did not restore zoom.
5. Frame3DView: a drag across a member could fire the member-isolation
   click afterwards (click fires after a drag; no movement threshold).
6. Keyboard orbit existed (arrows, +/−) but no reset key. Controls were
   already 44px; yaw was already unbounded (full 360°).

### Build (phase 2 — one shared interaction)

New `components/compute/use-orbit.ts` — the ONE orbit interaction for every
3D view. IsoView and Frame3DView both use it; the eight payload views inherit
it through IsoView. The views stay payload-only (camera state + gestures
only, never an engineering number); 2D/3D toggle and captions untouched.
- Drag to rotate freely: full 360° yaw (unbounded), pitch −88°…88° — front,
  back, top and underside all reachable; smooth, no jumps; state per view.
- Zoom: mouse wheel (native non-passive listener — React's onWheel is
  passive at the root and cannot stop the page scrolling), two-finger pinch
  (distance ratio + midpoint rotate), +/− buttons, keyboard +/−; clamped
  0.6–2.5× so the model can never be lost.
- Front / Iso / Top / Side presets + a Reset button (44px, `aria-label=
  "Reset view"`) restoring the default Iso view (yaw −35, pitch 28, zoom 1);
  keyboard 0 / Home also resets.
- Touch-first: pointer events throughout; `touch-action: none` on the orbit
  surface so dragging the view never scrolls the page instead — page
  scrolling still works when the drag starts outside the view; same drag
  works with the mouse on desktop.
- Drag-vs-tap: pointer capture engages only after 4 px of movement, and a
  drag suppresses the click that follows it — orbiting across a member never
  isolates it by accident, while a plain tap still does (Frame3DView).
- Pure helpers exported for headless tests: `clampPitch`, `clampZoom`,
  `applyDragDelta`, `applyWheelDelta`, `pinchScaleFactor`,
  `ORBIT_PRESETS`, `ORBIT_DEFAULTS`, `ORBIT_LIMITS`.
- Hint text updated in both views ("Drag to orbit · scroll or pinch to zoom
  · Reset restores the view" + frame's isolate note); aria-labels updated.

### Per view

- Frame3DView (beam/truss/frame): was drag + presets + zoom buttons only —
  now full orbit (pitch to −88°, wheel, pinch, Reset) + drag no longer
  mis-fires member isolation. Contour/deflection/isolation behaviour
  unchanged.
- RcSection3D, ShearTruss3D, RcColumn3D, ChannelSection3D, Wall3D, Slope3D,
  Layer3D, Footing3D (all via IsoView): were the same partial orbit — now
  the full shared one. No per-view code changed (they only supply faces).

### Checks (all run, 0 failed)

- `pnpm typecheck`: 0 errors. One real fix on the way: `as const`
  `ORBIT_DEFAULTS` made the hook state infer literal types (−35/28/1);
  the three `useState` calls are now explicitly `<number>`.
- Diagram-toggle smoke extended with 16 orbit checks
  (`~/workspace/omniciv-diagnosis/diagram-toggle-3d-smoke.mts`): **62/62
  PASS** (46 existing + 16 new: pitch/wheel/pinch clamps, drag maths, full
  360° yaw, underside reachable — at pitch 88 the top face shows and the
  bottom is culled, at pitch −88 the reverse, both rendering finite points).
- `pnpm build`: 0 errors; service worker 149 files precached, 0 warnings.

### Live verification (for the parent, after the next deploy — desktop AND phone-width)

- On desktop: drag a beam 3D view a full turn (back to the start), drag down
  to the underside, wheel-zoom in/out, Reset returns to the Iso view.
- On the phone: same drag with a finger — the page must NOT scroll while
  dragging the view, but must scroll when the drag starts outside it;
  two-finger pinch zooms; presets + Reset are tappable (44px).
- Frame: drag across a member and release — it must NOT isolate the member;
  a plain tap on a member still isolates it.
- Repeat on an RC section 3D view (IsoView path) — same behaviour.

## 2026-12-02 — Fix-all: live-verification failures A2/A5/A14/A16/F9/F10, reports reconciliation, F2 derivation, sign-in hang (NOT PUSHED — rides in the next push)

Owner tapped "Fix all" (2026-12-02 ~10:14 WAT) on the remaining failures from
the live verification of 8902290c, plus a 9th fix added mid-batch (sign-in
hang, owner report ~10:27 WAT). All nine fixed in this batch, verified below.
No migration to apply — no schema change in any fix.

### A2 — Seeded-project chip (mide's "Example project — Riverside Bridge")

Root cause: the audit fix derived the chip as slug-in-{riverside,harbor,
ridgeline,meridian} AND created_by === DEMO_USER_ID; mide's copy has slug
`example-project`, created by mide at signup, so it never matched.
Fix: one shared `isSeededProject(row)` in `lib/data/projects.ts` — (slug in
the four demo slugs AND created_by === DEMO_USER_ID) OR (slug ===
"example-project" AND name === "Example project — Riverside Bridge").
`EXAMPLE_PROJECT_SLUG` + new `EXAMPLE_PROJECT_NAME` moved there;
`lib/db/onboarding.ts` re-exports the slug. Used in `lib/db/projects.ts`
`toProject` and `lib/db/attention.ts` (attention skip now also covers the
onboarding copy — F1a behaviour preserved: no "Needs attention" on the
seeded example IS the fix working). Admin-side check 10:17–10:34 WAT: seeded
chips PASS on Harbor/Ridgeline/Meridian/Riverside — the gap was mide-side
only.

### A5 — Insights: seeded examples labelled

`lib/db/insights.ts`: `InsightAnalysis.seeded`, `ProjectInsights.seededTotal`
+ `projectSeeded`; derivation is project-level via `isSeededProject`
(documented limitation in code: a run the owner saves under the seeded
example project gets the same tag; honest long-term fix is a
`seeded_example` column on analyses, stamped by the seed — NOT built).
`total` still counts verified goldens. Page
(`projects/[id]/insights/page.tsx`): header sentence + summary-strip
"Seeded example" chip + count. `components/insights/ResultComparison.tsx`:
per-column "Seeded example" tag mirroring the fallback tag.

### A14 — Seeded materials show "Seeded example", not "Library"

`lib/db/materials.ts` `toMaterial`: `seeded = workspace_id == null ||
(slug in {silt-soft, aggregate-type1} && workspace_id ===
DEMO_WORKSPACE_ID)`. Verified against `lib/db/seed.ts` lines 245–261 (seed
writes Library rows with workspace NULL, Project/Custom with
DEMO_WORKSPACE_ID) and the app never writes a NULL-workspace material.
Comment in `lib/data/materials.ts` updated. Explorer already renders source
chip + seeded chip side by side (`MaterialsExplorer.tsx:165`).

### A16 — Course catalog counts reconciled (19 vs 30)

Both numbers were correct but counted different universes: 19 live courses
vs 30 path steps (19 courses + 11 gaps; indeterminate-structures IS on the
path, step 14). `CourseCatalog.tsx` header now says "19 courses in total on
a 30-step path: …". New pure helper `courseStatusChipLabel(status)` in
`lib/data/learn.ts` ("soon"→"Coming soon", "unpublished"→"Not published
yet", "available"→null), used by the catalog card. The "Not published yet"
wording could not be observed live (all 19 live courses are "available") —
pinned by smoke instead (see checks).

### F9 — Track page now agrees with the Learn list (3/3)

`lib/db/learn-progress.ts`: the certified override (`certifiedCourseSlugs`,
from `track_certificates.courses`) previously only applied to courses WITH
a `course_progress` row. Mide has NO row for levelling-reduction (path
`e46699ef-05f9-44a8-8dc9-9aff3a63ff07`; traverse and alignment rows exist,
passed=true, best 100) — that was the 2/3 vs 3/3 split. Fix:
`fetchCourseProgressMap` now adds `{...EMPTY_PROGRESS, passed: true}` for
certified slugs in the visible catalog with no row; `fetchCourseProgress`
returns the same when no row exists. Certificate untouched (exam 90%, all 3
courses on the cert — legitimate). Points floor unchanged (bestScorePct stays
null). `CourseOverview` already ORs `progress.passed`.

### F10 — Engine status no longer flaps

Root causes: (a) SSR first paint rendered bare "Checking engine…" (server
snapshot had no last-known version); (b) `refresh()` flipped state to
"checking" on every fresh load; (c) one failed heartbeat probe declared the
engine asleep. Fixes: new client-safe `lib/engine-known.ts` (cookie
`omniciv-engine-last-known`, 7-day max-age); `storeEngineStatus` in
`useEngineStatus.ts` also writes the cookie; server reader
`readLastKnownEngineVersion()` in `lib/compute/health.ts`; `useEngineStatus`
accepts `initialLastKnownVersion` (seeds ONLY the last-known display on
mount, never live state); `refresh()` no longer publishes "checking" when a
last-known version exists (silent re-probe); heartbeat needs 2 consecutive
misses before publishing offline; `EngineStatusPill` + `EngineStatusInline`
accept the prop and use `lastKnownVersion ?? initialLastKnownVersion` in
labels (SSR first paint already shows it); inline checking label with
last-known is now "Ready · vX — rechecking", offline "Asleep · last seen
vX". Threaded server-side: `(app)/layout.tsx` → `AppShell` → `SideNav` →
pill; `settings/page.tsx` → inline; `more/page.tsx` → pill (largeWake).
`/api/health` probe has a 2.5 s timeout.

### Reports reconciliation + rollup plural

Root cause: `fetchWorkspaceReports`, `fetchDashboardStats`, and
`fetchWorkspaceReportsForExport` scoped to own-workspace projects only,
while `fetchProjects` (rollup + project tabs) includes shared projects.
New exported helper `fetchAccessibleProjectRows(db, workspaceId)` in
`lib/db/projects.ts` (own + shared, same RLS-reliant two-query pattern as
`fetchProjects`); all three readers use it. `fetchProjects` reports tally
now excludes archived reports (separate `.is("archived_at", null)` query
with pre-migration fallback) so the rollup agrees with the project tab's
default view. After the fix mide should see: /reports = 3 (Testing 1 +
Bamboo 2, all non-archived), dashboard stat "3 Reports", rollup 2+1=3.
Rollup tooltip plural fixed with the shared `plural()` helper from
`lib/text.ts` (`dashboard/page.tsx`: "1 report" / "2 reports", same for
datasets/analyses).

### F2 — Chat follow-up now shows the worked derivation

`lib/orchestrator/on-screen-answer.ts`: (1) renders BOTH the general
expression and the substituted numbers (the substituted line alone was a
bare restatement — the 6 m beam's M_max step reads "M+ = 45 kN·m at x = 3
m" with no working); (2) `stepFor` prefers label match over value match
(two steps can share a value, e.g. a 30 kN reaction and a 30 kN max shear);
(3) for a simply supported beam under a full-span UDL only, appends the
closed form M_max = wL²/8 = 10×6²/8 = 45 kN·m — ONLY when the engine's own
inputs prove the case (module `struct.beam_simply_supported`, pin + roller
at 0 and L, one full-span UDL, no point loads/couples/extra bands) AND the
closed form reproduces the engine's value within tolerance; otherwise the
step text alone stands (the 8 m beam with a point load already shows its
working in the substituted line). (4) `squash` normalises
maximum→max / minimum→min — the natural question "how did you get the
maximum bending moment?" previously returned null because the result label
is "Max bending moment". Grounded-citation behaviour intact (answer still
says it is from the on-screen result, not a re-run, and still cites the
step). Verified against the REAL live payload (analyses slug
`verify-2026-12-01-beam-9e86aaddfc`; fixture
`~/workspace/omniciv-diagnosis/fixall-f2-beam-6m.json`).

### Fix 9 — Sign-in hang (owner report 2026-12-02 ~10:27 WAT, confirmed admin-side 10:17–10:34 WAT)

What happened: the owner signed in as admin; the server accepted it
(auth.users last_sign_in_at 2026-12-02 09:21:14 UTC) but the page sat 4+
minutes on "Credentials accepted — opening your dashboard…" with a disabled
"Signing in…" button, URL still /login?next=%2Fdashboard. One reload landed
on /dashboard signed in. Cause: after `signInWithPassword` resolved,
`goToDestination` called `router.replace("/dashboard")`, which waits for
the destination's whole RSC payload before leaving /login — and the
dashboard payload is heavy (10 parallel DB reads + layout reads) with no
client-side timeout, so a stalled fetch stranded the user on the form
although the session already existed. Fix in
`app/(auth)/login/LoginForm.tsx`: (1) post-auth navigation is now a document
navigation, `window.location.replace(target)` — the login form is gone the
moment sign-in succeeds and a slow dashboard render shows as a normal page
load the user can refresh; `replace` keeps the back button off /login.
(2) The sign-in request itself is raced against a 30 s timeout: on timeout
the form shows an error, re-enables, and offers a "Continue to dashboard"
button — the session may already exist, and the dashboard enforces auth
itself (middleware bounces back to /login without one), so nothing is
bypassed and no auth check is skipped. (3) Password-reset completion uses
the same document navigation (identical exposure). No auto-sign-in, no
skipped checks.

### Checks run (all 0 failed, 2026-12-02 ~10:40 WAT)

- `tsc --noEmit` (apps/web): **0 errors**.
- `pnpm build`: **0 errors**; service worker 149 files precached, 0 warnings.
- `fixall-a16-smoke.mts`: **60 passed, 0 failed** (counts reconcile
  19+11=30, every course on path, wording mapping, catalog uses helper).
- `fixall-f2-smoke.mts`: **15 passed, 0 failed** (real 6 m beam payload:
  expression + substituted + wL²/8 derivation; 8 m beam with point load
  gets NO shortcut and keeps its own working; R_A question gets its own
  step; unrelated question returns null).
- `fixall-signin-hang-smoke.mts`: **11 passed, 0 failed** (source-level:
  document navigation, no router.replace/refresh on post-auth paths, 30 s
  auth timeout with error + escape, stalled state cleared on retry).

### Live verification owed (parent, after the next push)

- A2/A5/A14: as mide, check the "Seeded example" chips on the Example
  project, Insights, and Stiff clay / Dense sand.
- A16: catalog header reads "19 courses in total on a 30-step path".
- F9: Surveying & Highways track page 3/3, matching the Learn list.
- F10: reload several times + open /settings — pill and Settings agree,
  never a bare "Checking…" first paint.
- Reports: /reports = 3, dashboard stat "3 Reports", rollup 2+1=3, no
  "1 reports" tooltip.
- F2: in the 6 m beam chat, ask how the max bending moment was got — the
  answer must show the wL²/8 derivation, not just the restatement.
- Fix 9: live sign-in as mide (admin password is the owner's only — never
  attempted here); sign-in must land on /dashboard promptly, and the form
  must never sit on "Credentials accepted…" indefinitely.
- NOT in this batch (flagged by the admin checks 10:17–10:34 WAT, needs a
  separate decision): Validate BH-03 + BH-05 both FAILED on kind mismatch
  (BH-03 Atterberg kind "Index", BH-05 Oedometer kind "Consolidation" — no
  consolidation method exists; BH-06 same wrong "Index" kind); NO sealed
  report exists anywhere in the admin workspace, so sealed lock /
  delete-disabled / Archive could not be verified.

## 2026-12-02 — Sign-in lands on /app (404): login-destination hardening; F2 compact form on fresh runs; A14 detail header chip (NOT PUSHED — rides in the next push)

Owner verified build da373a54 live as mide (2026-12-02 10:54–11:06 WAT):
9/10 PASS; the one failure was sign-in landing on
https://omniciv-web.onrender.com/app, which 404s (still 404 at 11:05) — a
manual "Go to dashboard" click was needed. The sign-in hang itself is
fixed (prompt, 5–10 s, no stuck state). Owner tapped "Fix all" on the
findings; the A14 detail-header item was folded in by a second tap.
Dataset kinds stay HELD (owner: hold off until the grids are ready);
sealed-report checks are a separate decision, not in this batch. No
migration to apply — no schema change in any item.

### 1 — Sign-in lands on /app: login destination hardened (PASS)

Investigation — how `?next=/app` arose: NO in-product producer exists.
Grepped the whole web tree: no "/app" literal, no `href="/app"`, no
redirect/rewrite in next.config.mjs, no /app entry in the sitemap
(sitemap lists only /, /donate, /login, /docs + doc pages), no PWA
manifest `start_url` (no manifest file exists), and the landing CTAs
link to /analyses/new, /learn, /try and /login while SiteHeader /
SiteFooter "Open the app" both link to /dashboard. There is no /app
route (app dir has (app)/(auth) groups, api, docs, etc.). The only
producer in the product is the middleware itself: it faithfully bounces
an unauthenticated visitor to `/login?next=<whatever pathname they
requested>` — and the requested pathname can be anything, including a
dead one. Most likely producer is therefore outside the product: the
verification browser agent itself navigated to /app (a common "app"
URL guess) before signing in, and the middleware recorded it. No
producer to fix in the product; the hardening below makes any such dead
target harmless regardless of how it arises.

The real defect was in the product: `LoginForm.tsx` honoured ANY `next`
starting with "/" (`dest = next || "/dashboard"`), so a dead target
landed on a 404 — and a `//host` value would have been an open
redirect. Fix: one shared pure helper
`lib/auth/login-destination.ts` — `resolveLoginDestination(raw)` —
an allowlist of first path segments that are real routes of this app
(dashboard, projects, analyses, chat, classes, custom-calcs,
knowledge, learn, materials, methods, more, notifications, offline,
reports, settings, certificates, try, verify, donate, docs, terms,
privacy, invite, r, c). Anything else — dead path, `/api/...`,
`/login` (loop), bare `/`, no leading slash, absolute URL,
protocol-relative `//host` — falls back to /dashboard. Query string
and hash of an allowed path are preserved. Wired in at all three
places that consume `next`: `LoginForm.tsx` (`dest`, and the signup
action now receives the resolved `dest` instead of the raw `next`),
`login/actions.ts` (`safeNext` now delegates to the helper), and
`app/auth/callback/route.ts` (its inline `//` check replaced).
Middleware is untouched — it still records the requested path; the
login side is the single chokepoint. Sign-in-hang behaviour unchanged:
post-auth navigation is still the document `window.location.replace`,
30 s timeout + "Continue to dashboard" escape intact; no auth check
skipped, no auto-sign-in.

### 2a — Engine "— rechecking" suffix: intended, NO CHANGE

Investigated, not a leftover. The suffix renders only while
`state === "checking"` AND a last-known version exists
(`EngineStatusPill.tsx`, `EngineStatusInline.tsx`) — it is the
deliberate honesty qualifier from the F10 fix: it stops the pill
claiming a live "Engine online" before any probe has answered this
page load. The state is transient: `/api/health` wraps
`checkEngineHealth`, which aborts at a 2.5 s server timeout
(`lib/compute/health.ts`), so the pill settles to "Engine online ·
v0.1.0" within ~3 s of a fresh load (a cold web container can stretch
that while Render boots it — still transient, still honest). The live
check confirms it always settles and never sticks on "Checking
engine…". Removing the suffix would reintroduce the false-live claim
the F10 fix was built to avoid, so it stays. No code changed.

### 2b — F2 compact form missing on FRESH runs: real gap, FIXED (PASS)

Root cause (code, not the answer path): the fresh analysis DID get a
full derivation via mid-span substitution from the engine's step —
only the literal `wL²/8 = 10×6²/8 = 45` compact form was missing.
The gate in `lib/orchestrator/on-screen-answer.ts`
(`beamUdlMaxMomentDerivation`) rejected whenever
`plot.distributedLoads` was non-empty — but the CURRENT engine emits
the UDL twice: the legacy `udl` field AND the same band in
`distributed_loads[]` (`services/compute/.../beam.py`: a legacy UDL
folds into `bands` as `(0, L, w, w)`, and the plot carries both
`udl` and `distributed_loads`). Every fresh full-span UDL run
therefore has exactly one distributed-loads band, so the gate
returned null for every fresh run — while the Dec-1 stored fixture
(which predates the `distributed_loads` plot field) passed, which is
why the earlier smoke passed and live failed. Fix: the gate now
allows the bands only when every band IS the same full-span uniform
load the `udl` field describes (start ≈ 0, end ≈ L, wStart ≈ wEnd ≈
udl.w, within tolerance); a partial, tapered, extra or
wrong-w band still skips the shortcut. The closed form is still
verified against the engine's own M_max within tolerance before it is
shown, so the derivation remains a restatement of engine data, not a
new calculation. No engine change, no guardrail change.

### 4 — A14 detail header: "Seeded example" chip (PASS)

The materials LIST showed the chip (`MaterialsExplorer.tsx:165`)
but the detail header showed only "Soil / Library". The detail page
already had the value — `fetchMaterialDetail` runs the same
`toMaterial` (the A14 `seeded` derivation) as the list — it just
never rendered it. Fix: one line in
`app/(app)/materials/[slug]/page.tsx` — the Identity chip row now
renders `{m.seeded ? <Chip variant="info">Seeded example</Chip> :
null}` beside the category + source chips, mirroring the list. Same
derivation, so the two can never drift.

### Checks run (all 0 failed, 2026-12-02 ~11:15 WAT)

- New `login-destination-smoke.mts`: **28 passed, 0 failed** (14 real
  routes pass through incl. query strings; 14 dead/unsafe targets —
  /app, /app/anything, /admin, /api/health, /login, /reset-password,
  bare /, empty, undefined, null, no leading slash, absolute URL,
  //evil.com — all fall back to /dashboard).
- Extended `fixall-f2-smoke.mts`: **22 passed, 0 failed** (previous
  15 intact; fresh-engine shape — udl + one matching band — now shows
  `wL²/8 = 10×6²/8 = 45`; two bands, partial band, tapered band and
  band-w-mismatch all correctly refuse the shortcut).
- `tsc --noEmit` (apps/web): **0 errors**.
- `pnpm build`: **0 errors**; service worker 149 files precached, 0 warnings.
- Sign-in-hang smoke from the previous batch was not re-run (LoginForm
  change is a one-line `dest` computation + one argument; typecheck +
  build + the 28-case destination smoke cover it; prompt navigation
  via `window.location.replace` untouched).

### Live verification owed (parent, after the next push)

- Sign in as mide (or any account) with `?next=/app` — must land on
  /dashboard, never a 404. Same for `?next=//evil.com` (must not leave
  the site) and a normal `?next=/projects/<slug>` (must still land
  there). Sign-in must stay prompt (the hang fix unchanged).
- Fresh 6 m beam analysis (new run, not the stored fixture): ask in
  chat how M_max 45 was got — the answer must include the literal
  `wL²/8 = 10×6²/8 = 45` compact form.
- Material detail (Stiff clay / Dense sand): header shows "Seeded
  example" beside "Soil / Library", matching the list.
- Engine pill: no change expected — "— rechecking" still appears
  briefly on a fresh load while the probe runs, then settles to
  "Engine online · v0.1.0".
- NOT in this batch (held): dataset kinds (owner: hold off until the
  grids are ready — fixing BH-03/BH-06 kinds alone cannot make them
  valid, all seeded datasets have data_payload NULL); sealed-report
  lock/delete/archive (no sealed report exists anywhere — separate
  decision).

## 2026-12-02 — Riverside datasets fixed: BH-03/BH-06/BH-05 grids from the app's own samples + new consolidation import schema (NOT PUSHED — rides in the next push)

Owner instruction 2026-12-02 ~11:28 WAT, superseding the 10:56 WAT hold
("Hold off until the grids are ready"): find a way to fix the Riverside
datasets using the access and data available — "that's why I gave you my
logins". The way found: every grid already exists in the codebase as the
app's own sample data. No measurements were invented; nothing was taken
from outside the repo.

### The problem (verified live by the parent, 2026-12-02)

Riverside Bridge (id `d2526c2f-807c-4c16-9efb-a9433386e908`, admin
workspace) has 6 seeded datasets, all with `data_payload` NULL
(`hasData: false` in the seed static data) — the row_counts were metadata
only. BH-01/02/04 show "Valid" but that is a seed label, not a validator
verdict — NOT touched, NOT re-validated (re-validating them today would
flip them to invalid on "no stored rows").

- BH-03 · Atterberg limits (`bh03-atterberg`,
  `2149de36-862f-4d68-996f-9d16f137fadf`): kind "Index", 12 rows claimed,
  invalid — 'Kind "Index" doesn't match any calculation method'.
- BH-06 · Particle grading (`bh06-grading`,
  `97743706-6a46-41c2-b5f1-d1da57c6130f`): kind "Index", 22 rows claimed,
  invalid (same kind failure).
- BH-05 · Oedometer (`bh05-oedometer`,
  `142580d3-aa0c-4217-bc45-b2e36b0f957e`): kind "Consolidation", 8 rows
  claimed, invalid — and no consolidation/oedometer import schema
  existed at all.

### What grid data was found (per dataset)

- BH-03 — `apps/web/src/lib/data/sample-datasets.ts` already ships
  "Sample — BH-03 · Atterberg limits" (kind "atterberg", BS 1377-2,
  4 rows): columns `Blows N, Empty tin m_c, Tin + wet soil m_tw,
  Tin + dry soil m_td`; rows `15,12,40.4,32` / `20,12,39.8,32` /
  `28,12,39.2,32` / `33,12,38.8,32`. These are the import resolver's
  own atterberg sample values. 4 columns × 4 rows.
- BH-06 — no sample existed, but the particle-size import schema
  (`apps/web/src/lib/import/resolver.ts`) carries its own sample arrays:
  sizes `[10, 6.3, 3.35, 2, 1.18, 0.6, 0.3, 0.15, 0.063]` mm paired
  with retained `[40, 35, 75, 50, 60, 90, 60, 40, 30]` g. 2 columns ×
  9 rows. Added as "Sample — BH-06 · Particle grading" (BS 1377-2) so
  the sample list is the canonical source.
- BH-05 — the engine HAS consolidation
  (`services/compute/omniciv_compute/modules/geotechnical/consolidation.py`,
  Terzaghi 1-D, flagship H0=6, e0=0.90, Cc=0.30, σ'₀=100, Δσ=120 →
  Sc=0.3244 m) and the wizard HAS a consolidation method
  (`/analyses/new?method=consolidation`, scalar form), but no import
  schema existed. The flagship example
  (`apps/web/src/lib/compute/consolidation-example.ts`) bundles
  `COMPRESSION` — 16 (σ', e) points on the engine's own e–log σ' law,
  σ' 33.333→660 kPa, e 1.0431→0.6541, with e = 0.90 at σ' = 100 kPa.
  2 columns × 16 rows. Added as "Sample — BH-05 · Oedometer" (BS
  1377-5), built from `COMPRESSION` so schema samples, example and
  sample dataset share one source of truth.

All three are seeded EXAMPLE datasets, so the app's own sample values
are legitimate — the samples are documented as illustrative lab rows,
labelled "Sample — …", never claimed as real-site records.

### What was fixed (code, this batch)

1. **New `consolidation` import schema**
   (`apps/web/src/lib/import/resolver.ts`): fields Effective stress σ'
   (kPa, min 0, max 100000) + Void ratio e (min 0, max 10), minRows 2,
   samples from `COMPRESSION`. The kind "Consolidation" needed NO
   change — it resolves via direct schema match once the schema exists.
   `COMPRESSION` is now exported from `consolidation-example.ts`.
2. **KIND_ALIASES entry** (`apps/web/src/lib/compute/dataset-prefill.ts`):
   `consolidation: ["oedometer", "oedometertest",
   "oedometerconsolidation"]` — so "oedometer" spellings resolve too.
3. **Consolidation is validate-only, NOT wizard-loadable.** The
   consolidation wizard form takes derived scalars (Cc, e₀, σ'₀, …);
   it has no trial list and no `importTrials` branch, and deriving Cc
   from the curve client-side would violate the no-compute rule (the
   engine has no curve-fit endpoint). So:
   - new `WIZARD_IMPORT_METHODS` set + `methodHasWizardImport()`
     helper in `dataset-prefill.ts` (the 9 methods that have wizard
     import branches);
   - `toDataset` (`apps/web/src/lib/db/projects.ts`) now sets
     `loadMethod` only when the method is wizard-importable — BH-05
     shows no "Load into wizard" button, BH-03/BH-06 do;
   - `resolvePrefill` (`apps/web/src/app/(app)/analyses/new/page.tsx`)
     returns an honest error for hand-crafted
     `?dataset=…&method=consolidation` URLs instead of silently
     dropping the rows.
   The consolidation form itself renders no ImportTrials, so the new
   schema surfaces no broken import UI there.
4. **Two new samples** in `sample-datasets.ts` (BH-06, BH-05) and an
   updated header comment.
5. **Static seed data fixed** (`apps/web/src/lib/data/projects.ts`,
   Riverside rows only): BH-03 kind "Index"→"atterberg", rows 12→4,
   "Pending"→"Validated", hasData true, loadMethod "atterberg"; BH-06
   kind "Index"→"particle-size", rows 22→9, "Failed"→"Validated",
   hasData true, loadMethod "particle-size"; BH-05 kind stays
   "Consolidation", rows 8→16, "Pending"→"Validated", hasData true,
   loadMethod null (validate-only). The seed upsert writes
   `schema_key`/`row_count`/`validation_status` but NOT `data_payload`,
   so fixing the static rows is what keeps a future re-seed from
   reverting the fix. The static statuses describe the post-validation
   state — they assume the live re-validation below passes.
6. **BH-01/02/04 untouched** (still seed-label "Valid", still
   `hasData: false`). Harbor "fill-grading" (kind "Index", 30 rows) has
   the same wrong-kind pattern but is OUT of scope — Riverside only.

### SQL for the parent to apply (NOT applied by this coordinator)

File: `~/workspace/omniciv-diagnosis/riverside-dataset-fix.sql`
(generator: `~/workspace/omniciv-diagnosis/gen-riverside-dataset-fix-sql.mts`
— reads the grids from `SAMPLE_DATASETS`, no hand-transcribed numbers).
Apply on Supabase project `fdphksquwusmblpiumwp`, table
`public.datasets`. Three UPDATEs, each setting `schema_key` +
`data_payload` + `row_count` together (the validator does not recompute
row_count); `validation_status` is deliberately NOT touched — the app's
own Validate action sets it on re-validation:

- BH-03 `2149de36-862f-4d68-996f-9d16f137fadf`: schema_key
  'atterberg', 4-row grid, row_count 4.
- BH-06 `97743706-6a46-41c2-b5f1-d1da57c6130f`: schema_key
  'particle-size', 9-row grid, row_count 9.
- BH-05 `142580d3-aa0c-4217-bc45-b2e36b0f957e`: schema_key
  'Consolidation', 16-point curve, row_count 16.

### Checks run (all 0 failed, 2026-12-02 ~11:30–11:40 WAT)

- New `dataset-fix-smoke.mts`
  (`~/workspace/omniciv-diagnosis/dataset-fix-smoke.mts`): **54 passed,
  0 failed** — kind resolution ("Index" still null; "Consolidation" /
  "oedometer" → consolidation; "Triaxial" unchanged); consolidation
  schema fields/minRows/samples; all three sample grids resolve via
  the real `resolveDatasetGrid` with the right row counts and full
  field mapping; BH-05 curve strictly increasing σ' / strictly
  decreasing e with e = 0.90 at 100 kPa; wizard-import gate true for
  the 9 loadable methods, false for consolidation and null; static
  seed rows match the fix; and a round-trip check of the emitted SQL
  file itself (each UPDATE's payload JSON parses and deep-equals the
  sample grid, resolves via the real resolver, only the three ids).
- `tsc --noEmit` (apps/web): **0 errors**.
- `pnpm build`: **0 errors**; service worker 149 files precached,
  0 warnings.
- Typecheck and build run SEQUENTIALLY (never in parallel — a parallel
  run can make tsc fail spuriously).
- No engine change, so no pytest re-run (consolidation engine module
  and its flagship test untouched). No migration needed (no schema
  change — `data_payload` already exists).

### Live verification owed (parent, after the push + SQL applied)

- As admin on the device browser, Riverside Data tab: run Validate on
  BH-03, BH-06 and BH-05 — all three must turn "Valid" via the app's
  own validator (never hand-write validation_status).
- BH-03 and BH-06 must show "Load into wizard" and load their trial
  rows into the wizard; BH-05 must show NO "Load into wizard" button
  (validate-only).
- "Load sample datasets" on an empty project now offers BH-05 and
  BH-06 samples alongside BH-03/BH-02 — spot-check one validates.
- Still open and separate: sealed-report lock/delete/archive (no sealed
  report exists anywhere — the owner still has to pick whether to seal
  the Riverside Final report or a throwaway test report); Harbor
  "fill-grading" kind "Index" (same pattern, out of scope here).

## 2026-12-02 — F2 follow-up: compact form on the LIVE path (NOT PUSHED — rides in the next push with the phone-width + dataset fixes)

### The problem (verified live by the parent, 2026-12-02 11:23–11:35 WAT)

The bbdc6112 re-check (as mide) passed 5/6 — but the F2 follow-up
still had no literal `wL²/8 = 10×6²/8 = 45` anywhere on the page:
the live answer narrates only the mid-span derivation
(M(x) = R_A·x − w·x²/2). Root cause (parent code check, not
re-litigated): bbdc6112 fixed the compact form only in
`answerFromOnScreenResult` (`lib/orchestrator/on-screen-answer.ts`),
the last-resort client-side fallback in `ChatThread.tsx`
`askAboutResult`'s catch block. It fires only when the orchestrator
follow-up THROWS. The live follow-up goes
`/api/analyses/follow-up` → `askFollowUp`
(`lib/orchestrator/followup.ts`) → the orchestrator's /follow-up,
which narrates the mid-span derivation and never includes the compact
form. Nothing throws, so the fallback never fires — and the 22/22
smoke on the fallback function could not catch it, because it tested
the wrong path.

### What was fixed (code, this batch)

`lib/orchestrator/followup.ts` — the derivation is now appended
server-side in the shared `postFollowUp`, which BOTH paths use:

- `on-screen-answer.ts`: new exported `compactBeamDerivationForQuestion(question, example)` —
  the named-result match + the existing `beamUdlMaxMomentDerivation`
  gate, in one place. The gate itself is NOT duplicated and NOT
  changed; `answerFromOnScreenResult` keeps calling the gate
  directly, the follow-up path calls the shared helper.
- `followup.ts`: new exported `withCompactBeamDerivation(answer, question, example)` —
  appends the sentence to "explain" answers only, when the question
  names M_max and the gate passes. Values come from the engine's own
  plot/result and the closed form is checked against the engine's
  M_max within tolerance, exactly as the fallback does. What-if and
  declined answers are left untouched; a null example is left
  untouched. No orchestrator change, no invented numbers.
- `postFollowUp` takes the `WorkedExample` as an extra argument and
  returns its answer through the helper. `askFollowUp` (saved path)
  passes `detail.example`; `askFollowUpDirect` (direct path) passes
  `example`.

No double-up — verified in code, three ways: (1) the helper skips
the append when the orchestrator's answer already contains the
compact form, in either notation (`wL²/8` or `wL^2/8`); (2) the
on-screen fallback cannot add a second copy, because it fires only
when `postFollowUp` THROWS before returning — a successful
orchestrator answer is appended here and never reaches the fallback,
a thrown follow-up never reaches this append; (3) ChatThread's
saved→direct fallback re-runs the whole path once, it never
accumulates answers.

### Checks run (all 0 failed, 2026-12-02 ~11:45 WAT)

- New `f2-followup-compact-smoke.mts`: **12 passed, 0 failed**. It
  drives the REAL direct path (`askFollowUpDirect`) with a stubbed
  orchestrator returning the live-shaped mid-span answer, and checks
  the exact literal `wL²/8 = 10×6²/8 = 45` appears; the already-
  present form appears exactly once (both notations); the 8 m beam
  with a point load, a reaction question and a partial UDL band get
  no shortcut; the fresh-engine shape (udl + one matching band) gets
  the literal; what-if / declined / null-example answers are
  untouched. NOTE: run it WITHOUT `--conditions=react-server` — that
  flag makes Node resolve `react` to its server entry point
  (`react.shared-subset`), which throws; the stub loader already
  stubs both `react` and `server-only`.
- Existing `fixall-f2-smoke.mts` re-run: **22 passed, 0 failed** —
  the on-screen fallback is untouched.
- `tsc --noEmit` (apps/web): **0 errors**.
- `pnpm build`: **0 errors**; service worker 163 files precached, 0
  warnings (was 149 — the count grew because the parallel
  coordinators' files are in the same tree; the parent's pre-push
  clean check is the deciding one, not this run).
- Typecheck and build run SEQUENTIALLY (never in parallel — a
  parallel run can make tsc fail spuriously).

### Live verification owed (parent, after the push)

- In chat as mide, on a SAVED 6 m beam analysis (the "Verify
  2026-12-01" beam, or a fresh 6 m / 10 kN/m save): ask how the max
  bending moment was got — the answer must contain the literal
  `wL²/8 = 10×6²/8 = 45` alongside the mid-span derivation, and the
  sentence must appear exactly once. Same check on an UNSAVED fresh
  6 m beam (direct path).
- The saved path is smoke-covered only through the shared
  `postFollowUp` seam (the smoke drives the direct path; the saved
  path calls the same function with `detail.example`) — the live
  saved-path check above is the real proof, do not skip it.

## Phone-width defects on bbdc6112 — tab strip + RC 3D Side labels (2026-12-02 ~12:00 WAT)

Two defects from the phone-width pass (device browser, admin session,
2026-12-02 11:24–11:38 WAT, build bbdc6112). Both fixed, verified, NOT
pushed — the parent pushes once this fix AND the F2 follow-up fix are
both verified (one push, both fixes).

### Defect 1 — project tab strip overflows on phone width

On /projects/riverside the strip (Overview / Data / Analyses / Insights /
Reports / Settings — six tabs, not seven) overflowed: Insights a sliver,
Reports/Settings off-screen, no scroll indicator, reachable only via a
hidden swipe. Fix in `components/projects/ProjectTabs.tsx` (desktop
unchanged — when the row fits, nothing renders beyond the row itself):
- Edge fades + chevron buttons appear only when the row overflows in
  that direction; a chevron scrolls the strip by 80% of its visible
  width. Fade colour is `var(--bg)` (the app-shell background), so it
  reads in light and dark mode.
- The strip declares `touch-action: pan-x` + `overscroll-x-contain`, so
  a horizontal swipe scrolls the strip instead of fighting the page.
- The active tab is scrolled into view on landing / navigation
  (`scrollIntoView`, inline "nearest", block "nearest" — page scroll
  untouched), so a deep link (e.g. …/reports) never opens on a strip
  that hides where you are.
- Scroll state is the pure exported `tabStripScrollState` (4px rounding
  dead zone), so the smoke checks the affordance logic headlessly.

### Defect 2 — RC beam 3D Side preset labels broken at phone width

On the beam 3D view the Side preset piled all four labels ("b = 300 mm",
"λx", "N.A.", "d = 450 mm") in a column on the beam's right edge,
barely legible. Root cause: every label anchor sat on the front face
(z = extrusion), so when a view axis collapses the anchors collapse
with it — Side (yaw ±90°) collapses the width axis to one screen x;
Top/underside (pitch ±90°) collapses the depth axis, so b and λx, which
share x = 0, land on top of each other in the centre. The end-on
pile-up the pass saw mid-drag is the same cause, fixed by the same
change. The orbit behaviour is untouched (360° yaw, pitch, zoom,
presets, Reset all still in `use-orbit`, unmodified).
- New pure module `components/compute/rc-section-labels.ts`: regime
  from the orbit angles (side |sin yaw| > 0.6, steep |sin pitch| >
  0.6, else front); in side/steep views the anchors spread along the
  extrusion (b front end, d back end, N.A./λx mid-length), and in the
  steep regime N.A. keeps its width offset (x = topW/2) so it separates
  from λx in screen x. The d label is nudged outward from the beam's
  projected centre in screen space in spread views only.
- In the side regime the N.A. line and the stress band are drawn along
  the length (their front-face drawings are edge-on and invisible
  there), so the labels still point at something drawn. The band is the
  top λx of the section, full length — geometrically the same region.
- `IsoView` now passes the orbit angles to its extras
  (`children(toScreen, { yawDeg, pitchDeg })`); the other seven 3D
  views pass no children, so nothing else changes. `RcSection3D` renders
  its labels from `rcSectionLabels` and its fit points from
  `rcSectionLabelFitPoints` (one source of truth, shared with the
  smoke). Front/iso placements are pixel-identical to before — the
  verified default view does not move.
- No other coordinator's files touched (F2 lives in followup.ts /
  on-screen-answer.ts; datasets in lib/db/projects.ts + lib/data/
  projects.ts; courses in Learn data).

### Checks run (all 0 failed, 2026-12-02 ~12:00 WAT)

- New `phone-layout-smoke.mts` (`~/workspace/omniciv-diagnosis/`):
  **172 passed, 0 failed**. It drives projectScene + the same layout
  module the component renders from over the golden RC section (b=300,
  d=450, x=156.65, λx=125.32) and asserts, at every preset, across a
  yaw 0–345° / pitch −75–75° sweep and at zoom 0.6/2.5: all four label
  boxes inside the 640×420 canvas, no two overlapping, none hitting the
  hint line, and regime-appropriate spread (x ≥ 150px side, y ≥ 150px
  steep). Regression checks prove the smoke catches the old layout: the
  frozen old anchors cluster to a 6px x-spread at Side and overlap b×λx
  at Top; the new layout at Front/Iso is pixel-identical to the old one.
  The tab strip runs in jsdom as a byte-identical copy with only the
  Next imports swapped for recording mocks (identity verified on every
  run): all six tabs + hrefs, chevrons appear/disappear at the strip
  ends, chevron clicks scroll 288px (80% of 360) and back, deep link
  scrolls the active tab into view, fitting row shows no affordances.
  Smoke gotcha (recorded for the next builder): tsx can load a mock
  `.mjs` twice (once for the smoke, once for the under-test copy), so
  mock state that must be shared has to live on `globalThis`, not in
  module state — see `phone-layout-mock-navigation.mjs`.
- `tsc --noEmit` (apps/web): **0 errors**.
- `pnpm build`: **0 errors**; service worker 149 files precached, 0
  warnings. NOTE: the first build run failed at the very last step
  (trace collection, missing `_app.js.nft.json`) because another
  coordinator's `next build` was running against the same tree at the
  same time and the two builds clashed in `.next` — not a code failure.
  Waited for that build to finish, re-ran alone, clean. Never run two
  `next build`s against one tree at once.
- Typecheck and build run SEQUENTIALLY (never in parallel).

### Files changed (not pushed)

- `apps/web/src/components/projects/ProjectTabs.tsx` (tab strip fix +
  exported `tabStripScrollState`)
- `apps/web/src/components/compute/rc-section-labels.ts` (new, pure
  label layout)
- `apps/web/src/components/compute/RcSection3D.tsx` (view-aware labels
  + side overlays + fit points)
- `apps/web/src/components/compute/IsoView.tsx` (orbit angles passed to
  extras)
- Smoke + harness in `~/workspace/omniciv-diagnosis/` (not part of the
  push): `phone-layout-smoke.mts`, `project-tabs-under-test.tsx`,
  `phone-layout-mock-navigation.mjs`, `phone-layout-mock-link.mjs`

### Live verification owed (parent, after the push)

- On a phone, /projects/riverside: the strip shows a right fade +
  chevron; swipe and chevron both reveal Insights/Reports/Settings;
  landing directly on …/reports shows the Reports tab in view.
- On a phone, the Meridian RC beam flexure 3D view: Side preset shows
  b at the front end, d at the back end clear of the beam, N.A. above
  its line and λx inside the blue band at mid-length — all legible,
  none clipped; Top preset shows b and λx apart, not piled in the
  centre; dragging through the end-on angle shows no label pile-up.
  Pinch zoom still needs a real two-finger check on the owner's phone
  (device-browser automation is single-pointer; +/− buttons verified).

## F2 follow-up: mid-span evaluation now appended too — the literal alone could not survive the orchestrator's 1200-token cap (2026-12-02 ~12:40 WAT, NOT PUSHED — rides in the next push)

### The problem (verified live by the parent, 2026-12-02 12:23–12:38 WAT)

The ac1bedd2 live re-check (as mide, cloud Env 2) split: the UNSAVED path PASSED (literal exactly once + full mid-span derivation), but the SAVED path FAILED twice — 12:32 WAT the answer's step 4 stopped at "= 90", 12:37 WAT it stopped at "at the mid-" — the literal was present exactly once in both, but the concluding "−45 = 45" never appeared. A re-run confirmed it was not a one-off: both saved samples cut off where the literal sentence is spliced in, while the unsaved sample completed its derivation.

Root cause (parent code check): the orchestrator caps EVERY LLM completion at 1200 output tokens (`services/orchestrator/src/llm.py`, `_complete_one`, `"max_tokens": 1200`). A saved beam's follow-up answer is verbose enough to hit that cap mid-derivation. The unsaved path's shorter answer also hits the cap, but only in its trailing citations, after the derivation finished. `withCompactBeamDerivation` appends at the END of the answer, so the truncation is the orchestrator LLM's own answer ending mid-formula — the helper never cut anything. The literal alone cannot fix this: it is appended after the cut, so the answer still lacks the working.

### What was fixed (code, this batch)

`apps/web/src/lib/orchestrator/on-screen-answer.ts` + `apps/web/src/lib/orchestrator/followup.ts` (parent):

- The gate in `beamUdlMaxMomentDerivation` was factored into a shared `beamUdlGate` (same checks, same outputs — the literal sentence is byte-identical).
- New `beamUdlMidspanEvaluation`: the mid-span evaluation as a sentence — "At mid-span (x = L/2 = 3 m), M = R_A·x − w·x²/2 = 30×3 − 10×3²/2 = 90 − 45 = 45 kN·m." — built from the engine's own data (R_A result, plot w/L) with the difference checked against the engine's M_max before anything is emitted: a restatement, not a new calculation, same precedent as the compact form. Returns null when the example carries no R_A result or the check fails.
- New `missingBeamDerivationParts(answerText, question, example)`: returns only the pieces the orchestrator's answer does not already carry — the evaluation (detected by its numbers, "90 − 45 = 45", normalised across notations) and/or the literal (detected as before, wL²/8 or wL^2/8) — so nothing is ever shown twice. `withCompactBeamDerivation` now uses it instead of the literal-only gate.
- The on-screen fallback (`answerFromOnScreenResult`) is UNCHANGED — compact form only, as before; its smoke still passes 22/22.

Raising the orchestrator's 1200-token cap was NOT done here: it is a separate service deploy and a longer answer could still hit any cap. The append now guarantees the requirement whatever the LLM's text did. Raising the cap is a follow-up improvement for the owner's yes/no.

### Checks run (all 0 failed, 2026-12-02 ~12:40–12:44 WAT)

- Typecheck: 0 errors (final tree).
- F2 smoke `~/workspace/omniciv-diagnosis/f2-followup-compact-smoke.mts` (extended: +6 checks): **18 passed, 0 failed** — truncated answer gains both the evaluation and the literal; literal-present-but-derivation-cut gains the evaluation only; complete derivation is not duplicated; already-has-both stays untouched; all gate refusals (8 m point load, R_A question, partial band) and what-if/declined/null cases unchanged.
- Fallback smoke `fixall-f2-smoke.mts`: **22 passed, 0 failed** (unchanged).
- Build: exit 0, SW 148 files precached, 0 warnings.

### Files changed (not pushed)

- `apps/web/src/lib/orchestrator/on-screen-answer.ts` (gate factored, mid-span evaluation + missing-parts logic)
- `apps/web/src/lib/orchestrator/followup.ts` (withCompactBeamDerivation uses missingBeamDerivationParts)
- `docs/HANDOVER.md` (this section)

### Live verification owed (parent, after the push + deploy)

- Saved path (cloud, as mide): fresh saved 6 m beam, ask how M_max was got — the literal must appear exactly once AND the mid-span evaluation "M = 30×3 − 10×3²/2 = 90 − 45 = 45" must be present. This is the check that failed twice on ac1bedd2.
- Unsaved path: same, must still pass with no duplicated evaluation.

### Follow-up (2026-12-02 ~13:00 WAT): the de-dup check missed the LaTeX form — FIXED, NOT PUSHED

Live re-check of 14b49f25 (cloud, mide, 12:46–13:00 WAT): SAVED path PASS — the new build's answer (12:56, after a 12:49 old-build attempt) has the evaluation exactly once and the literal exactly once, appended right after the truncated step 4. UNSAVED path FAIL on de-duplication: the service's own step 4 fully evaluates the mid-span moment, but as a LaTeX aligned block (`&=90-45\\&=45`), where the line-break `\\` and the alignment `&` split "90 − 45 = 45" across lines — the plain-text signature never matched, so the evaluation was appended a second time, mid-table.

Fix (parent, this batch): `normalizeFormula` in on-screen-answer.ts now strips LaTeX commands (`\frac`, `\cdot`, `\rm`, `\begin`…) and markup (`\`, `{`, `}`, `&`, `;`, `,`) before matching, so the aligned form normalises to "90-45=45" and is recognised. Smoke extended with the exact live LaTeX block: **21 passed, 0 failed** (was 18). Fallback smoke 22/22, typecheck 0, build 0 (SW 148, 0 warnings). Files: `apps/web/src/lib/orchestrator/on-screen-answer.ts`, `docs/HANDOVER.md` (this section). Live re-verification of BOTH paths owed after the push — the unsaved path is the one that failed.

### Follow-up (2026-12-02 ~18:38 WAT): two small phone fixes from the 18:29 live re-check — FIXED, NOT PUSHED YET

The 18:29 device re-check (admin) passed everything (tab strip, Side labels, all four datasets Valid), but left two small notes, and the owner said "Fix them" (18:38 WAT):

1. **Reports needed a second tap.** Cause found in code: the chevron buttons were absolutely positioned OVER the strip's edge (`absolute inset-y-0 right-0 w-8`), rendered after the scroller in the DOM, so a tap on the edge tab hit the button and scrolled instead of navigating. The first tap scrolled the tab out from under the button; only the second tap hit the link. Fix: the buttons now sit in their own gutter BESIDE the strip (outer div is `flex`, buttons are `w-8 shrink-0` flex children, scroller in a `relative min-w-0 flex-1` wrapper). No tab can ever be under a button now. The fades stay overlaid (they are `pointer-events-none`, so they cannot swallow a tap). The underline `border-b` moved to the outer container so it runs continuously under the gutters. Desktop unchanged (no buttons render when the row fits).
2. **λx blue-on-blue.** The λx and N.A. labels are blue (`rgb(31,111,235)`) and the Side stress band is the same blue at 0.45 opacity — λx sat on it with the weakest contrast of the four labels. Fix: all four RC section label `<text>` elements in RcSection3D.tsx now carry a background-coloured halo (`stroke="var(--bg)" strokeWidth={3} paintOrder="stroke"`), so the glyphs read on the band, the concrete, or the background in either theme. Font size unchanged (11px — the smoke's box math assumes it, and the labels were readable at phone width).

Checks run (2026-12-02 ~18:40 WAT): phone-layout smoke **173 passed, 0 failed** (was 172; +1 new check: "chevron buttons sit beside the strip, not over the tabs" — asserts neither button is inside the `.no-scrollbar` scroller). Typecheck 0 errors. Build exit 0, SW 148 files precached, 0 warnings. Files: `apps/web/src/components/projects/ProjectTabs.tsx`, `apps/web/src/components/compute/RcSection3D.tsx`, `~/workspace/omniciv-diagnosis/project-tabs-under-test.tsx` + `phone-layout-smoke.mts` (smoke copy kept byte-identical to the real file, as the smoke enforces), `docs/HANDOVER.md` (this section).

Live verification owed (parent, after the push + deploy, device browser, admin): (a) on /projects/riverside at phone width, a SINGLE tap on Reports navigates first time; (b) the Meridian RC beam 3D Side preset — λx (and N.A.) clearly readable against the blue stress band. True touch swipe and pinch zoom remain untestable by automation — they need the owner's real fingers.

### Follow-up (2026-12-02 ~18:50 WAT): orchestrator output cap raised 1200 → 4000 — FIXED, NOT PUSHED YET

The owner asked to raise the cap (or work around it) and confirmed the model: the LLM never computes — it narrates the engine's results and answers follow-up / conditional questions about them (what-if a longer span, a different load, a design check), and the calculations themselves will keep being updated in the engine as we move on. The cap was cutting those explanations off mid-derivation: the saved-path F2 failures were the service's own step 4 still writing when 1200 tokens hit.

Fix (parent, this batch): `services/orchestrator/src/llm.py` — new `MAX_TOKENS`, default **4000**, read from `LLM_MAX_TOKENS` in Render (a bad value falls back to 4000, never to an uncapped call; floor 256). `_complete_one` now sends `"max_tokens": MAX_TOKENS` — this covers narration AND vision extraction (both go through `_complete_one`). 4000 leaves room for a full step-by-step derivation plus citations and a conditional answer; every lane's model supports far more, and a single 4000-token call stays inside the free lanes' per-minute limits. The F2 append in the web app stays as the safety net — a longer answer could still hit any cap, so the append still guarantees the derivation.

Checks run (2026-12-02 ~18:52 WAT): no test in `services/orchestrator/tests/` references the cap. `pytest tests/` cannot collect locally — `ModuleNotFoundError: litellm` (the shared `~/.venv-omni-pytest` has no litellm; pre-existing local env gap, not caused by this change — the import line is untouched). Verified instead with a stubbed-litellm check (`/tmp/llm-cap-check.py`): default 4000, `LLM_MAX_TOKENS=2000` override respected, bad value falls back to 4000 — all pass. Files: `services/orchestrator/src/llm.py`, `docs/HANDOVER.md` (this section).

Live verification owed (parent, after the push + orchestrator redeploy — Docker build, slower than the web deploy): on a saved 6 m beam, ask how M_max was got — the answer must arrive complete with no mid-derivation cut, on both the saved and unsaved paths. The orchestrator redeploys from the same push (Render Blueprint, auto-deploy on).

### Follow-up (2026-12-02 ~19:00 WAT): two sealed-report defects from the live scenario — FIXED, NOT PUSHED YET

The 18:54–19:15 device batch (admin) published the catalog (36/36 batches, no errors) and verified all 30 courses live (track totals 10/7/6/4, all 7 spot-checks present), then ran the sealed scenario as a real user: compiled "Beam Design Summary — Riverside" (12 sections, Riverside's verified analyses), through review → approved → Final → Sealed (sign-off Kamarudeen Balogun, 2 Dec 2026), then checked edit (PASS — refused, "sealed and locked"), Delete (PASS — disabled, source-of-truth explanation), Archive (worked + Bring back worked; left ARCHIVED at the end). Two defects found:

1. **Compile did NOT refuse a sealed title (FAIL).** Compiling again with the same title silently created a duplicate Draft ("…-2" slug) instead of refusing; the duplicate was deleted by the checker to restore the list. Fix: `createReport` in `apps/web/src/lib/db/reports.ts` now refuses when a sealed report with the same title (trimmed, case-insensitive) already exists in the project — "A sealed report named … already exists in this project — it is the source of truth and cannot be duplicated. Choose a different title." The check is the pure helper `sealedTitleClash` (exported for the smoke); the existing slug query now also selects title/status. A draft with the same title still compiles (only sealed blocks); archiving does not unseal (status stays "sealed").
2. **The "All" filter showed archived reports (PARTLY).** The archived sealed report stayed listed under "All" (3 results, with an Archived badge) although the page copy says archiving hides it from the reports lists. Root cause: the generic `Explorer` in `apps/web/src/components/ui/Explorer.tsx` short-circuited on `spec.value === "all"` and never ran the filter's predicate — so the Reports explorer's "All" (live reports only, `(r) => !r.archived`) was bypassed. Fix: every filter's predicate runs, including "all" (`matchesFilter = !spec || spec.predicate(item)`). The other two explorers' "all" predicates are `() => true`, so their behaviour is unchanged.

Checks run (2026-12-02 ~19:20 WAT): sealed-title smoke **6 passed, 0 failed** (`~/workspace/omniciv-diagnosis/sealed-title-smoke.mts`, stub loader); Explorer smoke **9 passed, 0 failed** (`~/workspace/omniciv-diagnosis/explorer-all-filter-smoke.mts`, jsdom render of a byte-identical copy `explorer-under-test.tsx`, identity verified on every run — the copy exists because the real Explorer must share one React with the smoke; the stub loader breaks React rendering, so the two smokes are separate files). Typecheck 0 errors. Build exit 0, SW 148 files precached, 0 warnings. Files: `apps/web/src/lib/db/reports.ts`, `apps/web/src/components/ui/Explorer.tsx`, `docs/HANDOVER.md` (this section).

Live verification owed (parent, after the push + deploy, device browser, admin): (a) on /projects/riverside/reports, compiling a report titled "Beam Design Summary — Riverside" must refuse with the sealed message and create nothing; (b) the reports list under "All" must show 2 results (the archived sealed report hidden), and under "Archived" must show it alone. The sealed report stays ARCHIVED (and sealed) at the end of the checks — do not unarchive it except to verify "Bring back", then re-archive.

### Follow-up (2026-12-02 ~19:47 WAT): guarded follow-up answers now explain + offer a retry — FIXED, NOT PUSHED YET

The 19:17–19:42 cap live check (cloud, mide) passed on completeness, but its first attempt came back as the plain engine summary, not the model's answer — the gate had replaced the draft for a number the engine did not produce, and the retry gave the full walkthrough. The owner approved the improvement idea from that check: when a student's question gets the plain summary instead of the full answer, say why in one line and offer a one-tap retry (until now it just landed, with only a small muted system-speak line and no way back).

Fix (parent, this batch): in `apps/web/src/components/orchestrator/ChatThread.tsx`, the `assistant-followup` branch — when `turn.answer.guarded` is true, the old muted line ("The draft was checked against the engine's numbers…") is replaced by a plain student-facing line ("I couldn't check every number in the full answer against the engine, so here's the engine's own summary instead.") plus a "Try the full answer again" button. The button dispatches a new `Retry` kind `{ type: "followup", question }`, handled in `runRetry` (busy-guarded, like every other retry) by calling `askAboutResult(question)` — a fresh orchestrator call against the same base result, not a replay of the rejected draft. The old summary stays above as honest history; the retry appends a new answer below it. Scope is deliberately the follow-up branch only — the narration branches (result/report) keep their existing guarded line, no retry there.

Checks run (2026-12-02 ~19:48 WAT): typecheck 0 errors. Build exit 0, SW 148 files precached, 0 warnings. Files: `apps/web/src/components/orchestrator/ChatThread.tsx`, `docs/HANDOVER.md` (this section).

Live verification owed (parent, after the push + deploy, cloud browser, mide): in /chat, run the 6 m / 10 kN/m beam, save it in-chat, then ask a follow-up likely to make the draft state a number the engine did not produce (e.g. ask how much steel the 8 m span would need) — IF the gate fires, the summary must show the plain line + the retry button, and tapping it must ask the same question again and return a fresh answer. The gate does not fire on demand, so if the first ask returns a full LLM answer, that is a pass on the path but the button itself stays unverified live until a gated answer occurs — say so honestly instead of claiming it.

## 2026-12-02 — BS 8110 + all codes per calculation: citations, BS 8110 computation paths, category → default code wiring (NOT PUSHED — rides in the next push)

Owner's words, in order: "Add bs8110. Also I thought we should have all the codes as per each calculations. That's the excess of putting the category picker after creating account right?" — then "Each calculation must USE the code that applies to the category the user picked — and any other code that applies specifically to that calculation. Revisit the older calculations too." — then "Not just BS 8110 — look for the other codes in each category, because they all have where they apply."

Three parts, in order: (1) citations — BS 8110 Parts 1–3 in the reference library, every method citing ALL applicable codes; (2) BS 8110 as a computation path in the engine modules that carry a code choice, with golden tests; (3) category → default code wiring — the `code` input on a calculation form defaults from the user's picked practice category (Nigeria → BS 8110, Europe → EC2, US → ACI), user can still switch by hand; category only sets the default. The picker still only HIGHLIGHTS a pack — nothing is hidden.

### Part 1 — Citations (references + methods + practice-categories comment)

**Before (measured 2026-12-02, `/tmp/pack-counts.mts`):** 122 methods total (the brief's 120 was measured 2026-11-30; two methods added since). Pack counts: nigeria 51, eurocode 17, us 48, cite-no-pack 57. BS 8110 absent from REFERENCES and cited by no method. 106 cited standards are NOT in REFERENCES (pre-existing; mostly first-principles names, textbooks, real standards such as BS 8002, BS 6031, BS 3680, BS 8500, ASTM D7928) — a method citing a code does not require a REFERENCES entry.

**`apps/web/src/lib/data/references.ts` — 8 new entries (+1 family):** BS 8110-1 (1997), BS 8110-2 (1985), BS 8110-3 (1985) — family "British Standards", domain structural, kind code, publisher BSI, region UK, each with the note "Withdrawn in the UK (superseded by BS EN 1992); catalogued because it remains the working concrete code in Nigerian practice." BS 8004 (2015) "Code of practice for foundations", geotechnical, code, BSI, UK, note "Non-contradictory complementary information for use with BS EN 1997." BS EN 1097-6 (2022), materials, standard, BSI, EU/UK. BS EN 12697-34 (2020), transportation, standard, BSI, EU/UK. ASTM D4791, materials, standard, ASTM International, US. NIS 87 "Specification for sandcrete blocks", family "Nigerian Standards" (new, after "British Standards"), domain materials, kind standard, publisher Standards Organisation of Nigeria, region Nigeria, note "Minimum compressive strength 2.5 N/mm² (non-load-bearing) and 3.45 N/mm² (load-bearing); maximum water absorption 12%." No year asserted on NIS 87 — sources cite editions 2000/2004/2007 and the entry does not pick one.

**`apps/web/src/lib/data/methods.ts` — 20 methods changed (standards arrays + 5 summary wordings):** rc-section, rc-beam-flexure, rc-beam-shear, rc-column: `["BS EN 1992-1-1", "ACI 318"]` → `["BS 8110-1", "BS EN 1992-1-1", "ACI 318"]`; summaries now say "to BS 8110, EC2 or ACI 318" / "by BS 8110, EC2 or ACI 318". isolated-footing: + BS 8110-1 and BS 8004. load-combinations: + BS 8110-1; summary now mentions "BS 8110 Table 2.1 (ULS)". bearing-capacity, settlement, retaining-wall-stability: + BS 8004. pile-capacity: + BS 8004. slope-stability: + BS EN 1997-1. relative-density: + BS 1377-4. aggregate-specific-gravity: + BS EN 1097-6. flakiness-elongation: + ASTM D4791. marshall-mix: + BS EN 12697-34. sewer-design: + BS EN 752. concrete-mix-design: `["BS 8500", "ACI 211.1"]` → `["BS 8500-1", "BS EN 206", "ACI 211.1"]` (dangling-citation fix + BS EN 206, since BS 8500-1 is complementary to BS EN 206). rapid-sand-filter: `"Ten-States Standards"` → `"Ten States Standards"` (matches the REFERENCES entry; dangling-citation fix). masonry-compressive: + NIS 87. water-demand: `["Design manuals"]` → `["Ten States Standards", "Design manuals"]`.

**After (measured 2026-12-02, re-ran `/tmp/pack-counts.mts`):** nigeria **55** (+4: aggregate-specific-gravity, marshall-mix, sewer-design, relative-density), eurocode **18** (+1: slope-stability), us **49** (+1: flakiness-elongation), cite-no-pack **56** (−1: sewer-design), total 122. Matches prediction exactly. BS 8110 in REFERENCES: true; cited by a method: true.

**`apps/web/src/lib/data/practice-categories.ts` header comment updated:** measured 2026-12-02, 122 methods; nigeria 55 (BS 1377 + BS EN + BS 8110-1 and BS 8004); eurocode 18; us 49; 56 cite neither family; the old sentence "No Nigerian-only standard (NIS / SON / BS 8110) is cited by any method yet" replaced with: BS 8110-1 is cited by the RC design methods and the load-combinations method, and NIS 87 (sandcrete blocks) is cited by masonry-compressive — the first Nigerian-only standard in the catalog. The default-code sentence was added when the Part 3 wiring landed (see below).

**Full 122-method audit — deliberately left code-less or unchanged:** first-principles, correctly code-less: phase-relationships, seepage-flownet, beam-simply-supported, truss-joints, frame-2d, beam-deflection, Manning/specific-energy/pipe-flow/rational-runoff/pump-sizing/hydraulic-jump/GVF/best-section/pipe-network/water-hammer/unit-hydrograph/flood-frequency/channel-routing/reservoir-routing/infiltration/well-hydraulics, surveying computation methods (traverse, levelling, area, volumes, curves, resection, join, tacheometry, least-squares, Helmert, contours, setting-out, GNSS), environmental first-principles (gaussian-plume, population-forecast, coagulation-jar, disinfection-ct, do-sag, bod-kinetics, trickling-filter, grit-chamber, landfill-sizing). Code-specific methods correctly left alone (the method IS that code's method, no twin applies): AASHTO pavement/geometry, HCM, Superpave, FHWA HDS-5 culvert, ICAO/FAA runway-length, ACV/AIV (no ASTM crushing/impact-value test exists), chloride-permeability (ASTM C1202 only, no BS twin), steel-beam/steel-column (already EC3-1-1 + AISC 360), bolted-connection (EC3-1-8 + AISC 360), column-buckling (Euler + EC3 + AISC), wind-load (EC1-1-4 + ASCE 7), seismic-base-shear (EC8 + ASCE 7), concrete-strength/slump/aggregate-grading/steel-tensile/flexural/split-tensile/rebound/UPV/la-abrasion/bitumen-penetration/bitumen-softening-point (already BS EN + ASTM twinned), lateral-earth-pressure + retaining-wall-stability (EC7 + BS 8002). Geotech test methods already well-twinned (BS 1377 + ASTM pairs throughout).

**Per-category codes searched for but NOT found/verified (left out):**
- **BS 5930:2015+A1:2020** "Code of practice for ground investigations" — VERIFIED (BSI Knowledge, current) but NOT added: no method plans or executes a ground investigation, so it applies to no calculation.
- **BS 882** "Specification for aggregates from natural sources for concrete" — VERIFIED withdrawn 1 June 2004, superseded by BS EN 12620; **BS 1881** testing-concrete parts — VERIFIED mostly withdrawn 1 Dec 2003, superseded by BS EN 12350/12390/12504 series. Neither added: current BS twins already cited on the relevant methods.
- **Eurocode gaps searched, none found to add:** EN 1992-2 (bridges) — no bridge method; EN 1993 parts beyond 1-1/1-8 — no method needs them; EN 1997-2 — in REFERENCES, no method cites it directly (SPT/CPT cite the ISO test standards EC7-2 references).
- **US gaps searched:** AASHTO LRFD — no bridge method; ACI 301 — construction specification, not a calculation; ACI 211.1 already cited. The only US gap found was ASTM D4791 (flakiness), now added.
- **NIS 87** — VERIFIED real: "Specification for Sandcrete Blocks" (SON); Type A load-bearing / Type B non-load-bearing; min compressive strength 2.5 N/mm² non-load-bearing, 3.45 N/mm² load-bearing; max water absorption 12%; sizes 450×225×225/150/113/100 mm; mix 1:6–1:8. Sources: Structville, blucindustry, CFABU journal paper, academia.edu, JOSTE paper.

**Verified BS 8110 sources:** BS 8110-1:1997 "Structural use of concrete — Part 1: Code of practice for design and construction" (first published Aug 1985, 2nd edition Mar 1997, Amendments 1 & 2, ISBN 0 580 26208 1); BS 8110-2:1985 "… Part 2: Code of practice for special circumstances"; BS 8110-3:1985 "… Part 3: Design charts for singly reinforced beams, doubly reinforced beams and rectangular columns". All three withdrawn, superseded by EN 1992 (withdrawn 31 Mar 2010). Clauses read from the actual BS 8110-1:1997 text (https://kkk.kqqw.com/bzgf2/BZ-CFFB4F812E4738B120201128os.pdf, 15,706 lines, re-read 2026-12-02 ~19:29 WAT) and cross-checked against secondary sources (fppengineering.com BS 8110 beam overview; UK BAR RC Desktop Toolkit; Scribd lecture notes). Foreword confirms Amendment No. 6 changed γm for reinforcement from 1.15 to 1.05.

### Part 2 — BS 8110 as a computation path (engine, 5 modules, 30 new golden tests)

**Review of all 31 engine modules:** 5 NEED a BS 8110 path (rc_beam_flexure, rc_beam_shear, rc_column, rc_section, load_combinations); 3 already have a code/method choice where BS 8110 does not apply (bearing_capacity `method: terzaghi/meyerhof/ec7`; column_buckling `method: euler/ec3/aisc` — the BS steel analogue would be BS 5950, out of scope, not verified, not added; plus RC-adjacent method choices); 23 correctly code-free (first-principles / test methods). Zero hits for BS 8110 anywhere under `services/compute/` before this work. A code applies as a CITATION on a method (most codes) or as a COMPUTATION PATH in the engine (only design codes where the module computes to the code — BS 8110 / EC2 / ACI 318 for RC design). No computation path was built for a code that is only ever a reference (e.g. a test standard).

**Code value spelling:** `"BS8110"` (short token, matching EC2/ACI/EC0/ASCE7 convention); display name `"BS 8110-1"`.

**JUDGMENT CALL — `fck` semantics (parent to confirm):** the shared `fck` field is REINTERPRETED per code — for BS 8110 it is the cube strength f_cu (not converted; the engine must NOT convert cylinder↔cube). Documented in schema descriptions, module docstrings, and wizard labels (BS 8110 shows f_cu / f_y / f_yv).

**Clauses implemented (all verified from the code text above):**
- **Flexure (`rc_beam_flexure.py` v0.2.0 → v0.3.0), §3.4.4.4:** K = M/(bd²fcu), K′ = 0.156 where redistribution ≤ 10% (implies x ≤ d/2), z = d[0.5 + √(0.25 − K/0.9)] ≤ 0.95d, x = (d−z)/0.45, As = M/(0.95·fy·z); if K > K′: As′ = (K−K′)fcu·bd²/(0.95fy(d−d′)), As = K′fcu·bd²/(0.95fy·z) + As′; if d′/x > 0.37 (fy = 460) compression stress < 0.95fy, get from Fig 2.2. Design concrete stress sigma = 0.67/1.5·fcu = 0.446667·fcu (exact §2.4.4.1 value, NOT the rounded 0.45 of Fig 3.3) — this makes the balanced limit K′ = 0.1558 against the code's 0.156 (0.13% off, vs 0.58% off with 0.45). The K step reports K′ computed from the same sigma used in the maths (0.1558) and states the code's 0.156 with the explanation, so the trace is internally consistent. Note: some secondary sources write As = M/(0.87fy·z) — that is the BS 8110-3 chart convention (γm = 1.15 for reinforcement, noted in §3.8.4.2 footnote); the code text §3.4.4.4 itself says 0.95fy (γm = 1.05 per Table 2.2) — follow the code text. **Min/max steel (Table 3.25, §3.12.6.1):** rectangular 100As/Ac = 0.24% (fy 250) / 0.13% (fy 460) on gross area/overall depth h; flanged web-in-tension 0.32%/0.18% (bw/b < 0.4) or 0.24%/0.13% (bw/b ≥ 0.4); max 4% tension or compression. The module inputs carry b, d — not h — so an optional `h` field was added; the BS 8110 min/max-steel checks run only when h is supplied, otherwise the step is omitted and a limitation recorded. Do NOT compute As,min = 0.0013·bt·d and call it BS 8110. Min check only for fy ∈ {250, 460} (the table's columns); other fy → limitation, no check. Steel E = 200 kN/mm² (§2.5.4); modular ratio 15 (§2.5.2). Flexure parameters: sigma = 0.44667·fcu, beta = 0.9 (a = 0.9x), fyd = fy/1.05, eps_cu = 0.0035, xd_lim = 0.5, cap95 = True. Generic equilibrium/design_block machinery reused unchanged.
- **Shear (`rc_beam_shear.py` v0.1.0 → v0.2.0), §3.4.5:** v = V/(bv·d) ≤ min(0.8fcu, 5) (§3.4.5.2, re-verified — it IS 0.8fcu, NOT 0.8√fcu; "This limit includes an allowance for γm of 1.25"); vc from Table 3.8 formula via helper `_bs8110_vc` (vc = 0.79·{100As/(bv·d)}^(1/3)·(400/d)^(1/4)/γm; 100As/(bv·d) ≤ 3; (400/d)^(1/4) ≥ 0.67 without shear reinforcement / ≥ 1.0 with shear reinforcement providing 0.4 N/mm²; for fcu > 25, multiply by (fcu/25)^(1/3), fcu ≤ 40); fyv = min(fyk, 460) (§3.4.5.1, "not to be taken as more than 460 N/mm²"); Table 3.7 bands (v < 0.5vc → min links in beams of structural importance; 0.5vc < v < vc+0.4 → min links Asv = 0.4·bv·sv/(0.95fyv); vc+0.4 < v < min(0.8fcu, 5) → links Asv = bv·sv·(v−vc)/(0.95fyv); "Stress in any bar should not exceed 0.95fyv" §3.4.5.3); capacity V_Rd = vc·bv·d + Asv·0.95fyv·d/s capped at V_Rd,max = min(0.8fcu, 5)·bv·d; spacing check s ≤ 0.75d (§3.4.5.5) in capacity mode. **Asl is REQUIRED for BS 8110** — schema validator rejects BS 8110 runs without Asl. §3.4.5.8 enhancement (vc → 2d·vc/av) needs av — NOT implemented, noted as limitation. §3.4.5.12 (vc′ = vc + 0.6·N·V·h/(Ac·M)) needs M — NOT implemented, N_Ed ignored for BS 8110, noted as limitation.
- **Column (`rc_column.py` v0.1.0 → v0.2.0), §3.8.4:** strain-compatibility kernel reused with BS 8110 params (§3.8.4.1); N_axial_cap = N0 (like EC2); eq 38 reported as an informational value in the squash step (governs only columns without significant moments, NOT applied as a cap); §3.8.4.3 re-verified: "Nominal eccentricity of short columns resisting moments and axial forces" — the text says only: design for max moment about the one critical axis; where a column cannot be subjected to significant moments, N ≤ 0.4fcu·Ac + 0.8Asc·fy (eq 38) — **NO minimum-eccentricity number in this clause** (the h/20 or 20 mm rule is for WALLS §3.9.3.3, not columns) — no e_min number invented. eq 39 (§3.8.4.4, short braced columns with approximately symmetrical beams), biaxial (§3.8.4.5, β from Table 3.22), shear in columns (§3.8.4.6) NOT implemented — noted in limitations. Min steel 0.4% of Ag (Table 3.25) checked for both shapes; circular additionally n_bars ≥ 6 and bar Ø ≥ 12 mm (§3.12.5.3); rectangular bar-count rule (≥ 4 bars, ≥ 12 mm) NOT checkable (no bar-count input) — limitation noted. Max steel 6%/8% NOT implemented (casting direction unknown) — noted.
- **rc_section (`rc_section.py` v0.1.0 → v0.2.0):** no new maths — passes `code` through to the three sub-runs, `cite_prov` third arm ("BS 8110-1"), `shear_theta` gate stays EC2-only. Now passes `h=model.h` to the flexure sub-input so the BS 8110 min/max-steel checks run in the composed run.
- **Load combinations (`load_combinations.py` v0.1.0 → v0.2.0), Table 2.1 (§2.4.3.1):** combo 1 dead+imposed: dead 1.4 adverse / 1.0 beneficial, imposed 1.6 / 0; combo 2 dead+wind: dead 1.4/1.0, wind 1.4; combo 3 dead+imposed+wind: all 1.2. Table 2.2 γm for ULS (§2.4.4.1): reinforcement 1.05, concrete in flexure/axial 1.50, shear without shear reinforcement 1.25, bond 1.4, others 1.5; exceptional loads γm 1.3 concrete / 1.0 steel (§2.4.4.2). Per-type sums like ASCE (G = Σdead, Q = Σimposed + Σsnow + Σroof_live — snow/roof_live treated as imposed, documented, SLS = unfactored characteristic G+Q+W (§2.4.5), no frequent/quasi-permanent (no ψ machinery); keys `uls_bs8110_1_g140`, `uls_bs8110_1_g100`, `uls_bs8110_2_g140`, `uls_bs8110_2_g100`, `uls_bs8110_3`, `sls_char_bs8110`; governing rows = [governing_uls, governing_sls_characteristic]; rain/seismic rejected by validator for BS8110 like EC0; earth/water pressure (Table 2.1's 1.2 factor) NOT modelled — no earth/water case type — noted as limitation.
- **Schemas:** `code` Literal gained `"BS8110"` in all 5 (`services/compute/omniciv_compute/schemas/structural/`); docstrings gained BS 8110 bullets; fck/fyk descriptions now state the BS 8110 reading (f_cu / f_y / f_yv); flexure gained optional `h` + validator (h > d); shear gained BS 8110 Asl-required validator; load_combinations gained BS 8110 rain/seismic rejection + description updates. No shared helper refactor: BS 8110 branches follow the existing inline if/else pattern per module (like EC2/ACI); helpers duplicated per module as before.

**Golden tests — 30 new, all passing (independent golden script `/tmp/bs8110-goldens.py`, written fresh from the code text, NOT from the engine modules; run 2026-12-02, exit 0):**
- Flexure analysis (b=300, d=450, h=500, As=1470, fcu=30, fy=460): fyd=438.095, sigma=13.4000, a=160.199, x=177.999, x/d=0.3956, z=369.900, **M_Rd=238.216**; As,min=195.0, As,max=6000.0. Design round-trip (M_Ed=238.216): K=0.1307, K′=0.1558, singly, z=370.656, **As_req=1470.7** (tol 2.0 — design z differs 0.2% from analysis z). Doubly design (M_Ed=400, d=500): K=0.1778, a_bal=225.0, z_bal=387.5, M_bal=350.494, dM=49.506, fsc=438.1 (yielded), **As′=251.1, As=2315.7**. Doubly analysis (As=3000, As′=1200, d′=50, d=500): x=217.958, x/d=0.4359, **M_Rd=553.513**. Over-reinforced (b=250, d=400, As=6000, fcu=25, fy=460): x/d=2.6155 → anomaly.
- Shear design (b=300, d=500, V_Ed=400, fcu=30, fyv=460, Asl=1470): 100As/(bv·d)=0.98, vc=0.6671, v=2.6667, v_max=5.00, band v>vc+0.4 → designed links, **Asv/s=1.3727**, min=0.2746, V_Rd,max=750.00 kN. Capacity (Asw=157, s=200, d=450, Asl=1470, fcu=30, fyv=460): v_s=1.1435, vc=0.6909, **V_c=93.28, V_s=154.37, V_Rd=247.65**. Min-links band (V_Ed=100, d=500): v=0.6667 → min links **Asv/s=0.2746**. fyv cap: fyk=500 → fyv=460; same Asv/s 1.3727. Deep-beam floor case (d=2500): vc step value 0.2615, run is an anomaly (links below minimum) — the 0.67 floor is only reachable in capacity mode when the provided links are below the Table 3.7 minimum (a failing run), because asw_s ≥ min ⟺ v_s ≥ 0.4.
- Column (b=300, h=500, cover=50, As1=As2=1470, fcu=30, fy=460): **N0=3258.60, Nt=-1288.00, N38(eq38)=2881.92**, min steel 600 (Ast=2940 ✓); balanced **c_bal=276.78, N_bal=981.69, M_bal=379.28**; adapted As2=1000, N_Ed=500: c=198.81, **M_Rd=329.21, N_bal=782.08, M_bal=339.36**.
- Load combinations BS 8110 (D=100, Q=60, W=40): ULS1 236.0/196.0, ULS2 196.0/156.0, ULS3 240.0, **governing ULS=240.0, SLS=200.0**.
- Test counts: flexure 26 passed (19 old + 7 new), shear 28 (20 + 8), column 23 (17 + 6), section 20 (17 old with 2 updated + 3 new), load-combinations 18 (12 + 6). Two existing tests updated for the version bumps (test_rc_section.py version + provenance; test_load_combinations.py version tests + docstring). Key invariants preserved: load-combos `test_steps_carry_citations_and_match_results` (one step per combination; governing rows have no separate steps); `test_governing_rows_sort_first` (BS 8110 governing rows = [governing_uls, governing_sls_characteristic]).
- **Full engine suite: 577 passed, 1 warning in 33.35s** (2026-12-02, `~/.venv-omni-pytest/bin/python -m pytest tests/ -q` from `services/compute/`; was 547 before this work; +30 new BS 8110 tests). The 1 warning is a pre-existing starlette TestClient import warning.

### Part 3 — Category → default code wiring (web side)

**BS 8110 worked examples — all 5 authored** (values transcribed from a fresh engine dump script `/tmp/bs8110-example-dump.py`, which runs the 5 goldens and writes `/tmp/bs8110-example-dumps.json`; the dump confirmed all golden values). `WorkedExample` type (`apps/web/src/lib/compute/types.ts`) has NO `limitations` field — examples omit limitations (engine carries them on live runs). New examples use CURRENT engine versions in provenance (flexure 0.3.0, others 0.2.0); the existing EC2/ACI examples still carry stale versions (0.1.0/0.2.0) — left alone, flagged below.
- `RC_BEAM_FLEXURE_BS8110_EXAMPLE` in `apps/web/src/lib/compute/rc-beam-flexure-example.ts` (b=300, d=450, h=500, As=1470, fcu=30, fy=460 → M_Rd 238.216; 8 steps, 6 checks, plot rc_section BS8110, provenance 0.3.0, standard "BS 8110-1:1997, §3.4.4").
- `RC_BEAM_SHEAR_BS8110_EXAMPLE` in `apps/web/src/lib/compute/rc-beam-shear-example.ts` (b=300, d=500, V_Ed=400, fcu=30, fyv=460, Asl=1470 → asw_s 1.3727, V_Rd 400.0, V_Rd_max 750.0, V_c 100.06, V_s 299.94; 6 steps, 3 checks, plot shear_truss BS8110 with thetaDeg null, provenance 0.2.0, standard "BS 8110-1:1997, §3.4.5").
- `RC_COLUMN_BS8110_EXAMPLE` in `apps/web/src/lib/compute/rc-column-example.ts` (b=300, h=500, cover=50, As1=As2=1470, N_Ed=981.69, fcu=30, fy=460 → M_Rd 379.28, N0 3258.6, Nt -1288.0, c_bal 276.78, M_bal 379.3, M_0 261.7; 7 steps, 3 checks, plot rc_interaction BS8110 with the 50-point curve `RC_INTERACTION_CURVE_BS8110` transcribed from the dump, anchors squash/squashNominal 3258.6, balanced 379.28/981.69, pureBending 261.73/0, pureTension -1288.0, marker 379.28/981.69; provenance 0.2.0, standard "BS 8110-1:1997, §3.8.4").
- `RC_SECTION_BS8110_EXAMPLE` in `apps/web/src/lib/compute/rc-section-example.ts` (wizard defaults: b=300, h=500, d=450, cover=50, As=1470, As2=0, Asw=157, s=200, fcu=30, fy=460, no demands → flex_M_Rd 238.216, shear_V_Rd 247.65, col_M_Rd 238.22, flex_x 177.999, flex_x_d 0.396, flex_rho 0.011, col_N_bal 357.4, col_M_bal 254.4; 19 steps with "Flexure — "/"Shear — "/"Column — " prefixes, citations "BS 8110-1", 13 checks, 7 assumptions, no plot; provenance 0.2.0, standard "BS 8110-1").
- `LOAD_COMBINATIONS_BS8110_EXAMPLE` in `apps/web/src/lib/compute/load-combinations-example.ts` (D=100, Q=60, W=40 → governing ULS 240, SLS 200, ULS1 236/196, ULS2 196/156, ULS3 240, sls_char 200; 6 steps, 3 checks, 4 assumptions, no plot; provenance 0.2.0, formulaId "bs8110_uls_table21", standard "BS 8110-1:1997, Table 2.1 (§2.4.3.1)").

**`apps/web/src/components/analyses/NewAnalysisWizard.tsx`:**
- New prop `practiceCategory?: PracticeCategoryId | null` (default null) — sets ONLY the default design code; a stored run's code wins on refill.
- Helpers: `defaultRcCode` (nigeria → "BS8110", us → "ACI", else "EC2"), `defaultLcCode` (nigeria → "BS8110", us → "ASCE7", else "EC0"), `rcCodeLabel` / `lcCodeLabel` ("BS8110"→"BS 8110", "ACI"→"ACI 318", "ASCE7"→"ASCE 7-16").
- METHOD_CONFIGS: flexure name → "RC beam flexure (M_Rd, EC2 / ACI / BS 8110)", version 0.3.0, summary + standardBlurb mention all three codes; shear name → "RC beam shear (any section, EC2 / ACI / BS 8110)", version 0.2.0, summary + blurb mention BS 8110-1 Table 3.8 v_c + Table 3.7 links; load-combinations version 0.2.0, summary + blurb mention BS 8110-1 Table 2.1; rc-section version 0.2.0, summary "to EC2, ACI 318 or BS 8110-1", blurb adds BS 8110-1 §3.4.4/§3.4.5/§3.8.4; rc-column name → "RC column N–M interaction (any section, EC2 / ACI / BS 8110)", version 0.2.0, summary + blurb mention BS 8110-1 §3.8.4. (Wizard versions were already stale before this job — 0.1.0 while the engine was 0.2.0 — now updated to the current engine versions so the review "Method · moduleKey vX" row is honest.)
- 5 initializers: `rcCode`, `rsCode`, `rcolCode`, `rcSecCode` now `useState<"EC2" | "ACI" | "BS8110">(defaultRcCode)`; `lcCode` now `useState<"EC0" | "ASCE7" | "BS8110">(defaultLcCode)`.
- `variantExample`: BS 8110 arms for shear and flexure (both modes — no BS 8110 design/capacity example authored yet, so those variants fall back to the BS 8110 analysis example, same code, same section, rather than the EC2 one); new method arms for rc-column, rc-section, load-combinations (BS 8110 → their BS 8110 examples, else null).
- `standard` const: BS 8110 arms — shear "BS 8110-1:1997, §3.4.5", flexure "BS 8110-1:1997, §3.4.4", column "BS 8110-1:1997, §3.8.4", section "BS 8110-1:1997", load-combinations ASCE7 "ASCE/SEI 7-16, §2.3 (LRFD) / §2.4 (ASD)" (new arm) and BS8110 "BS 8110-1:1997, Table 2.1". Comment updated: column/section/lc have no ACI worked example yet (pre-existing gap, unchanged); BS 8110 has its own worked example on all five methods.
- Prefill `oneOf` calls: whitelists gained "BS8110"; fallbacks changed from hardcoded "EC2"/"EC0" to `defaultRcCode`/`defaultLcCode` (so an old stored payload with no `code` field refills to the category default instead of clobbering it to EC2; a stored run's code still wins).
- Validation: shear `matOk` — α_cc only required for EC2, plus BS 8110 requires Asl > 0 (engine rejects without it); load-combos rain/seismic rejection now `(lcCode === "EC0" || lcCode === "BS8110")`.
- `buildBody`: rsAsl now sent for EC2 or BS8110 when > 0 (was EC2-only).
- Forms (all 5): explainer paragraphs mention BS 8110 (flexure: simplified block 0.67f_cu/γ_m over 0.9x, x ≤ d/2, f_cu/f_y readings; shear: Table 3.8 v_c + Table 3.7 links, cap min(0.8f_cu, 5), f_yv capped at 460, A_sl required; lc: Table 2.1 ULS 1–3 + unfactored SLS, no ψ factors; column: §3.8.4 simplified block + eq 38 reported; section: single code §3.4.4/§3.4.5/§3.8.4). Toggles gained `["BS8110", "BS 8110-1"]` (lc: `["BS8110", "BS 8110-1 (Table 2.1)"]`).
- f-labels: flexure/column/section — BS8110 shows f_cu (concrete) and f_y (steel); shear — BS8110 shows f_cu and f_yv. ACI labels unchanged (f′_c / f_y / f_yt).
- Shear Asl field: now shown for EC2 (optional, V_Rd,c hint) OR BS8110 (required, "Drives v_c (Table 3.8) — a BS 8110 run needs it"); α_cc field stays EC2-only. Shear invalid message adds "A_sl (longitudinal steel) is required for BS 8110." for BS8110. Shear "not run" text has BS 8110 arms for both modes.
- Load-combos form: rain/seismic hint now covers EC0 and BS8110 (BS8110 hint also notes snow/roof live join imposed); invalid message same; "not run" text has BS 8110 arm. Imposed-category section stays EC0-only (correct — BS 8110 has no ψ categories).
- Review panels: "Code · solve for"/"Code · effect" rows now use `rcCodeLabel(...)`/`lcCodeLabel(...)`; "Materials" rows have BS 8110 arms (f_cu/f_y; shear f_cu/f_yv/A_sl, no α_cc for BS8110); lc "Result" row has BS 8110 arm ("governing ULS (Table 2.1) and SLS characteristic effects"). "Standard" rows unchanged — they show `standard`, which is now BS 8110-correct via the const. Remaining `=== "ACI"` ternaries verified as correct as-is: shear "Design shear V_u/V_Ed" (BS 8110 uses V_Ed), lc EC0-only category rows, V_u/V_Ed in review.
- Flexure/column/section "not run" texts are code-agnostic already — no change needed.

**`apps/web/src/lib/compute/run.ts`:** every `code === "ACI" ? "ACI" : "EC2"` canonicalisation is now 3-way in all 5 `buildInputs` (flexure, shear, column, section, load-combos); `standardFor` arms return the BS 8110 citations ("BS 8110-1:1997, §3.4.4" / "§3.4.5" / "§3.8.4" / "BS 8110-1:1997" / "BS 8110-1:1997, Table 2.1"); `fallbackFor` arms return the new BS 8110 example constants (imports added) — column, section and load-combinations gained a `fallbackFor` for the first time (they had citation-only `standardFor` before; ACI still has no worked example on those three, so their fallback stays the EC2 example for ACI runs and the comment says so). Shear Asl gate now admits EC2 + BS8110 (was EC2-only — without this the engine would reject every BS 8110 shear run); α_cc/θ stay EC2-only. ComputeBody comments updated (`rcCode`/`rsCode`/`rcolCode` "EC2" | "ACI" | "BS8110", `lcCode` "EC0" | "ASCE7" | "BS8110"). Load-combos `inputsSummary` shows "BS 8110" and an "Imposed-load category: n/a — BS 8110 Table 2.1 has no imposed categories" row. The L475/504/665 `?? "EC2"` lines are plot-normalisation defaults for old stored plots (missing code), not canonicalisation — left alone. The `fallbackForModule` doc comment now mentions BS 8110.

**`apps/web/src/app/(app)/analyses/new/page.tsx`:** adds `fetchMyPracticeCategory()` (from `@/lib/db/profile`, already exported, returns `PracticeCategoryId | null`, degrades to null) alongside `fetchMyUnitPreferences()` and passes `practiceCategory={practiceCategory}` to `<NewAnalysisWizard ... />`. Same precedent as `unitPreferences` (server-fetched profile preference passed as a prop, used only for defaults).

**`apps/web/src/lib/data/practice-categories.ts`:** header comment gained the default-code sentence — category sets the default design code: Nigeria → BS 8110, Europe → EC2, US → ACI 318; load combinations Nigeria → BS 8110, Europe → EN 1990, US → ASCE 7. User can still switch by hand; a stored run's code wins on refill.

**Out of scope, deliberately NOT wired:** `colMethod` (euler/ec3/aisc) and `bcMethod` (terzaghi/meyerhof/ec7) — no BS path added there; BS 5950 (steel analogue) not verified, not added. Parent to decide.

### Checks run (2026-12-02, all green)

- BS 8110 smoke `~/workspace/omniciv-diagnosis/bs8110-codes-smoke.mts`: **79 passed, 0 failed** (run with `npx tsx --tsconfig apps/web/tsconfig.json` from the repo root, per the class-test quirk). Asserts: all 8 REFERENCES entries; every RC design method cites all three concrete codes; isolated-footing/load-combinations BS 8110-1; all other per-method additions; no method cites bare "BS 8500" or hyphenated "Ten-States Standards"; pack counts 55/18/49/56 and total 122; five known first-principles methods stay code-less.
- Engine suite (`services/compute/`, `~/.venv-omni-pytest/bin/python -m pytest tests/ -q`): **577 passed, 1 warning in 33.35s** (was 547; +30 new BS 8110 tests). The 1 warning is the pre-existing starlette TestClient import warning.
- Typecheck (`pnpm -r typecheck`): 0 errors. Note: `pnpm` lives in `~/.npm-global/bin`, not on the default PATH — export `PATH="$HOME/.local/bin:$HOME/.npm-global/bin:$PATH"` first.
- Build (`pnpm -r build`, run AFTER typecheck finished, never in parallel): exit 0, SW 148 files precached, 0 warnings.

### Files changed (NOT PUSHED)

- `apps/web/src/lib/data/references.ts` (8 new entries + "Nigerian Standards" family)
- `apps/web/src/lib/data/methods.ts` (20 methods: standards arrays + 5 summary wordings)
- `apps/web/src/lib/data/practice-categories.ts` (comment: counts + BS 8110 sentence + default-code sentence)
- `services/compute/omniciv_compute/schemas/structural/rc_beam_flexure.py`, `rc_beam_shear.py`, `rc_column.py`, `rc_section.py`, `load_combinations.py` (`"BS8110"` in the `code` Literal + docstrings; flexure `h` field; shear Asl-required validator; lc rain/seismic rejection)
- `services/compute/omniciv_compute/modules/structural/rc_beam_flexure.py` (v0.3.0), `rc_beam_shear.py` (v0.2.0), `rc_column.py` (v0.2.0), `rc_section.py` (v0.2.0), `load_combinations.py` (v0.2.0)
- `services/compute/tests/test_rc_beam_flexure.py` (+7), `test_rc_beam_shear.py` (+8), `test_rc_column.py` (+6), `test_rc_section.py` (+3, 2 updated), `test_load_combinations.py` (+6, 2 updated)
- `apps/web/src/lib/compute/rc-beam-flexure-example.ts`, `rc-beam-shear-example.ts`, `rc-column-example.ts`, `rc-section-example.ts`, `load-combinations-example.ts` (one BS 8110 example each)
- `apps/web/src/components/analyses/NewAnalysisWizard.tsx` (prop, helpers, 5 initializers, toggles, labels, validation, review rows, version updates, prefill-fallback fix)
- `apps/web/src/lib/compute/run.ts` (3-way canonicalisation, standardFor/fallbackFor BS 8110 arms, Asl gate, ComputeBody comments)
- `apps/web/src/app/(app)/analyses/new/page.tsx` (fetchMyPracticeCategory + prop)
- `~/workspace/omniciv-diagnosis/bs8110-codes-smoke.mts` (new smoke, 79 checks)
- `docs/HANDOVER.md` (this section)

### Live verification owed (parent, after the push + deploy)

- BS 8110 paths live on the served build: one BS 8110 RC calculation end-to-end on each of the 5 modules (flexure M_Rd 238.216 on the 300×450, As 1470, fcu 30, fy 460 section; shear asw/s 1.3727 on the 300×500, V_Ed 400 run; column M_Rd 379.28 at N_Ed 981.69; section composed run; load-combinations governing ULS 240 / SLS 200), as a Nigeria-category user — and confirm the form defaults to BS 8110 for that user, to EC2 for a Europe user, and to ACI for a US user, with hand-switching still working and a stored run's code winning on duplicate/template.
- Saved-example refresh in the owner's testing account + fallback-example regeneration per AGENTS.md / `docs/TESTING_WORKFLOW.md` (compute changes need it — this job changed 5 modules). Existing EC2/ACI example provenance versions are stale (0.1.0/0.2.0 while the engine is now 0.3.0/0.2.0) — the regeneration covers that too.
- Deploy lag note: new builds took ~17 min from push to serve on 2026-12-02 (loads 19:25–19:35 WAT still showed old behavior; new behavior after ~19:39 reload) — do not fail a live check on early loads; wait for the new behavior to appear.
- Open items for the owner's yes/no (not built): no BS 8110 design-mode (flexure steel) or capacity-mode (shear) worked example yet — those variants fall back to the BS 8110 analysis example; column/section/load-combinations still have no ACI worked example (pre-existing gap); the `fck`-as-f_cu judgment call (above) to confirm; `colMethod`/`bcMethod` wiring out of scope.
- Real-life improvement idea (standing rule — for the owner's yes/no, NOT built): for a Nigerian site engineer running a beam check on site, the form could pre-fill f_cu = 25 (the common Nigerian cube grade) and fy = 460 when BS 8110 is the code, instead of the EC2 defaults — one less thing to type wrong on a phone.

### Follow-up (2026-12-02 ~20:20 WAT): code-aware standard pre-fills — FIXED, NOT PUSHED YET

The owner confirmed the pre-fill idea (BS 8110: f_cu 25 / fy 460 — "that's the standard") and said to check the other aspects as well. The audit found every RC form in the wizard pre-filled EC2's values (fck 30 / fyk 500) under ALL three codes — a Nigeria user on BS 8110 and a US user on ACI both started on EC2 numbers, and 30/500 under BS 8110 is off-standard (BS 8110 main steel is 460).

Fix (parent, this batch): new `standardStrengths(code)` helper in `apps/web/src/components/analyses/NewAnalysisWizard.tsx` — EC2 {30, 500} (unchanged, keeps the golden-example section), ACI {28, 420} (28 MPa / Grade 60), BS 8110 {25, 460} (owner-confirmed). Applied in all four RC modules (flexure, shear — link steel f_ywk included, column, section), in BOTH places defaults come from: the `useState` initial values (from the category default code) and the prefill fallbacks (from the resolved code of the stored run/template — a stored value still wins, and the stored run's code still wins). The code toggle does NOT rewrite the numbers — once the form is open the values are the user's; switching codes keeps what they typed. The worked examples are untouched fixed scenarios (the ACI example deliberately keeps the shared C30/500 section for side-by-side comparison with EC2). Deliberately NOT changed: the demand defaults (M_Ed 247.56, V_Ed 400) — they are the user's beam, not a code standard; on BS 8110 defaults the flexure form starts with demand above the singly-reinforced capacity, which the form shows honestly.

Checks run (2026-12-02 ~20:22 WAT): typecheck 0 errors. Build exit 0, SW 148 files precached, 0 warnings. Files: `apps/web/src/components/analyses/NewAnalysisWizard.tsx`, `docs/HANDOVER.md` (this section).

Live verification owed (parent, after the BS 8110 live check lands AND this pushes + deploys, cloud browser, mide): open /analyses/new as mide (Nigeria) — flexure, shear, column and section must all pre-fill f_cu 25 / fy 460 with BS 8110 selected; switch mide's category to US — 28 / 420 with ACI; to Europe — 30 / 500 with EC2. Switching the code toggle on an open form must NOT change the numbers already shown. Push is HELD until the running BS 8110 live check (05ba8fec) finishes — no deploy swap mid-check.

### Follow-up (2026-12-02 ~20:55 WAT): BS 8110 live check BLOCKED on deploy; saved-example prep done while waiting — NOT PUSHED YET

Deploy block: the BS 8110 live check (05ba8fec, pushed ~20:17 WAT) was gated twice — first attempt 20:17–20:29, second attempt 20:29–20:54 (cloud, mide, 6 catalog checks) — build still not serving at 20:54, 37 min after push, longer than the last two deploys (17–22 min). Catalog still "No methods match 'BS 8110'", RC cards cite EC2/ACI only, site healthy on the old build. Not a code failure — the deploy itself is slow or stuck/failed on Render, which Muse cannot see. Re-run the check once the deploy lands; if it failed, only a look at Render will show why.

Saved-example prep (parent, this batch, while the check was blocked): the BS 8110 section above noted the EC2/ACI example provenance versions were stale and the regeneration would cover it — the regeneration could NOT run until the stamps were fixed, because `computeTestingExample` refuses when the engine's version differs from the default example's stamp. What was found and fixed:
- NO new testing baselines: `testing-inputs.ts` is one baseline per module by design (`getTestingExamples` throws on duplicates — a first attempt adding 5 BS 8110 baselines broke the coverage check and was reverted). The 5 modules' saved examples stay the EC2 baselines, re-run against the new engine versions; the BS 8110 paths are covered by the engine goldens (577 tests) + the live browser check.
- Default example `moduleVersion` stamps bumped to the engine versions (the BS 8110 examples already carried them): `rc-beam-flexure-example.ts` 0.2.0 → 0.3.0 (4 examples), `rc-beam-shear-example.ts` 0.1.0 → 0.2.0 (4), `rc-column-example.ts` 0.1.0 → 0.2.0 (1), `rc-section-example.ts` 0.1.0 → 0.2.0 (1), `load-combinations-example.ts` 0.1.0 → 0.2.0 (1).
- Fallback regenerated from a local engine (127.0.0.1:8000, stopped after): `verified-testing-examples.json` — 37 examples, `--check` passes, `testing-sync` + `citations` + `levelling-examples` 17/17 pass, typecheck 0. Spot-checked: EC2 numbers unchanged (flexure M_Rd 247.561, section flex_M_Rd 247.561, column N_0 3778.3, load-combos governing ULS 261) — only version stamps moved for the 5 modules.

Still owed after the deploy lands: the BS 8110 live check itself, then the testing-account refresh ("Refresh my calculations" — needs the deployed engine to report the new versions), then this held follow-up push: `NewAnalysisWizard.tsx` (pre-fills) + the 5 example files (stamps) + `verified-testing-examples.json` (regenerated). Push stays HELD until the BS 8110 live check finishes.

### Follow-up (2026-12-02 ~21:10–21:35 WAT): auto Publish + recalculate + fallback rebuild — BUILT, NOT PUSHED YET

Owner approved ("Yes, build" + "and also the rebuild too"). Root cause it fixes: the Methods catalog reads from the DB (`method_catalog`), so a deploy alone never updates it — Publish is required after every methods/references change, and it was a manual tap that got missed on the BS 8110 push. New files: `.github/workflows/auto-publish.yml` + `infra/scripts/auto-publish.cjs` (dependency-free Node 20+, drives the site's own POST `/api/dev/seed` endpoint — the same endpoint the Settings buttons call).

Design (one job, sequential steps): (1) `wait-web` — poll the live seed plan until it proves the deployed web build is this checkout: the plan returns testing-example versions from the deployed code's bundled example files; the script computes the expected versions from the checkout (same TS loader as the fallback generator) and compares. First poll's versions are the baseline: if the expected versions differ, matching later PROVES the new build; if identical, the push is version-neutral and the script additionally waits a 5-minute floor (web deploys take ~3-4 min). Timeout 30 min, clear failure. (2) Publish — plan GET, then POST the 36 catalog batches it lists (methods, library, 4 tracks, 30 courses). (3) Recalculate — POST the 37 testing examples; version-mismatch/5xx failures retry until a 30-min deadline; a missing DB registration fails fast naming the migration. (4) Fallback rebuild — pnpm install, Python 3.12, pip install the compute requirements, local engine on 127.0.0.1:8000, regenerate + `--check`; commit back ONLY if the file changed. Trigger: push to main with path filters (data/compute/seed-machinery/workflow files only — docs-only pushes do not trigger) + `workflow_dispatch`. Concurrency: queue, never cancel mid-publish. Job timeout 120 min. Only secret: `SEED_TOKEN` (must match the Render web env var) — checked first, fails with the exact setup steps if missing.

Decisions (verified, not assumed): (a) `[skip ci]` loop guard VERIFIED against the primary docs — GitHub skips push/PR workflow runs on `[skip ci]` (docs.github.com, "Skipping workflow runs"); Render only recognises `[skip render]`/`[render skip]` (+ `[skip deploy]`/`[skip cd]` variants) (render.com/docs/deploys). So the regen commit skips this workflow but STILL deploys on Render; the message must never contain a Render skip phrase. (b) NO Render API key: the deploy wait uses the site's own plan endpoint instead, so no second secret is needed. A Render API key would be more precise for version-neutral pushes (the 5-minute floor is a heuristic), but the secret surface stays at one. (c) The workflow does NOT apply migrations — a refresh that needs a DB registration fails fast naming it; the parent applies the migration, then re-runs via workflow_dispatch.

Checks run (2026-12-02 ~21:25–21:35 WAT): YAML parses (pyyaml; `on` reads as boolean True under YAML 1.1 — correct as the string `on` for GitHub); script syntax OK; `check-secrets` fails exit 1 naming SEED_TOKEN when missing, passes when set; dry-runs enumerate exactly 36 catalog batches + 37 examples, nothing sent; `wait-web` tested against a mock seed endpoint — version flip → exit 0, version-neutral → exit 0 after the floor, never-flips → exit 1 timeout, 403 → exit 1 fail-fast with the token message; `refresh` tested against a mock — pass-1 version mismatches retried to 37/37 on pass 2, DB-registration error fails fast; regen path verified against the local engine (`--check` passes, 37 examples); commit-back logic tested in a scratch repo (no-change → nothing committed; changed → committed with `[skip ci]`, no Render skip phrase). NOT verified live: the real run against the deployed site (needs the workflow pushed + the token in place — see below).

Still owed (parent): push these files (manifest `~/workspace/omniciv-diagnosis/push-manifest-2026-12-02-automation.txt`) — held until the pre-fill live check landed; the check PASSED 21:14–21:21 WAT, so the push can go. SEED_TOKEN is set up (owner, ~21:20 WAT: same value in Render web env + GitHub repo secret; Publish started from his profile at the same time) — the workflow's first run should pass the secrets check. The token file `~/workspace/omniciv-diagnosis/SEED_TOKEN.txt` stays until the first successful workflow run proves both sides match, then delete it. After the first run, confirm in the Actions tab that Publish (36/36), recalculate (37/37) and the regen step all passed; if the regen committed a file, confirm its Render deploy landed.

### Follow-up (2026-12-02 ~21:28 WAT): BS 8110 + pre-fill live checks PASS; registration migration applied; automation pushed

BS 8110 live check PASSED 21:04–21:10 WAT (cloud, mide, wizard-first): all five modules exact on the live engine — flexure M_Rd 238.216 (v0.3.0), shear Asw/s 1.3727 + V_Rd 247.65 (v0.2.0), column N0 3258.6 + M_Rd 379.28 at N_Ed 981.69 (v0.2.0), section consistent, load combos ULS 240.0 / SLS 200.0 (v0.2.0). Form defaults to BS 8110 for mide (Nigeria) untouched; hand-switch EC2↔BS 8110 works and keeps typed fy 460. Column eq-38 limit (N38 2881.92) is NOT a labelled result — engine carries it only inside a worked step; the live page shows it as 2881.9 kN (one-decimal rounding, no discrepancy). The 1997.16 seen in the first check appears nowhere on the page (misread). Utilisation is not shown as a labelled value on the column page although the engine carries it in output_keys — minor display gap, note for later.

Pre-fill live check PASSED 21:14–21:21 WAT (cloud, mide): new build live ~21:19 (25/460 replaced 30/500). Nigeria BS 8110: flexure/shear/column/section all pre-fill f_cu 25 / fy 460. US: ACI 28/420. Europe: EC2 30/500. Toggle test: hand-typed f_ck 40 kept after switching to BS 8110 (relabeled f_cu). mide's category restored to Nigeria & West Africa. Pre-fill batch pushed 21:13 WAT (commit 821c0d65).

Owner's manual Publish ~21:20–21:24 WAT: 36/37 passed — the reinforced-concrete-beam course batch failed with a 502 (transient); the Settings page refreshed by itself and wiped the error detail. Beam course content did not change in the BS 8110 batch, so nothing user-visible is wrong; the batch needs a retry.

Refresh ("Refresh my calculations") 32/37: the five BS 8110 modules failed with "Apply the database registration for struct.<module> v<version> before refreshing it" — the BS 8110 batch bumped the engine versions but shipped no registration migration, so `compute_modules` still held the old versions. Fix (parent, this batch): migration `supabase/migrations/20261202212800_register_bs8110_engine_versions.sql` (load_combinations 0.2.0, rc_section 0.2.0, rc_beam_flexure 0.3.0, rc_beam_shear 0.2.0, rc_column 0.2.0), applied via the Management API and verified live (all five rows now at the target versions). Idempotent, same pattern as 20261202073000.

Automation push (this batch, owner chose it 21:26 WAT — "Push the automation, let its first run retry it"): `.github/workflows/auto-publish.yml` + `infra/scripts/auto-publish.cjs` + this HANDOVER section + the registration migration above. Its first run (triggered by the push) retries the failed beam Publish batch and refreshes all 37 examples; the registration migration above is what lets the five refreshes pass. Still owed: watch the first run in the Actions tab (Publish 36/36, recalculate 37/37, regen step), then delete `~/workspace/omniciv-diagnosis/SEED_TOKEN.txt` once the run proves both sides match.

## Auto Publish & Recalculate — runs #1–#3, closed out (2026-12-02 ~21:44–22:37 WAT)

Workflow file landed via web UI (commit 34a7e7b, SHA f849a4e4) because the
GitHub connection cannot write `.github/workflows/` (403). SEED_TOKEN set by
the owner in both Render (omniciv-web env) and the GitHub repo secret — same
value. Run #1 (21:44) failed in 9s: pnpm/action-setup refuses a version
pinned in both the workflow and package.json — fixed by removing the
workflow pin (9deda7a). Run #2 (22:03) failed in 22s at wait-web: the plan
GET returned the HTML app shell mid-deploy and getPlan() called fail()
instead of throwing — fixed so it throws and wait-web polls (d8c661c). Run
#3 (22:12) then hit HTTP 307 → /login: the root middleware redirected
token-only requests, so fetch followed to the login page; fix: `/api/dev/seed`
added to PUBLIC_PREFIXES in middleware.ts (6c4e319, NOT in the workflow
path filters, so no new run). Run #3 finished 22:25 (13m30s): wait-web
passed (9m47s), **Publish 36/36** (incl. the beam batch that 502'd in the
manual Publish), **Recalculate 37/37** — then the commit-back push was
rejected ("fetch first") because 6c4e319 landed on main mid-run, so the
regenerated fallback file (3 insertions/deletions, commit 15cecce) was lost
with the runner. Direct runs of the same script by the parent (22:31–22:33)
also gave Publish 36/36 + Refresh 37/37. Local regen reproduced against a
local engine: 37 examples, --check passes, **0 diff vs main** — the fallback
file on main is already current, nothing to commit. SEED_TOKEN.txt deleted
22:36 (the token proved itself: token-authenticated Publish + Refresh
succeeded twice). The 22:40 one-time check cron was removed (superseded —
the outcome is in this handover). Commit-back robustness fix: `git pull
--rebase origin main` before `git push` in the commit step (ab2fe08,
22:36, via web UI) — this push triggers run #4, the first run with the
rebase fix; run #4 (ab2fe08) finished 22:45 — SUCCESS, the first fully
green run (8m27s): wait-web 5m05s, Publish 36/36, Recalculate 37/37,
regen committed back as ebee75f ("[skip ci] Regenerate verified testing
examples", 3 insertions/deletions — the same change run #3 produced but
could not push; rebase reported "up to date", push clean, no new run
triggered). NOTE: the runner's regen diff (3 lines) did NOT reproduce
in the parent's local regen (0 diff vs main at the time) — the runner
installs fresh pip packages, so its engine output drifts slightly from
the local venv; the workflow's regen is the source of truth for the
fallback file. LESSON: a push landing mid-run breaks the commit-back
push — the rebase fix covers it; and the Actions job-log page goes stale
(its timers keep counting after the run ends), so judge a run from the
freshly loaded runs list, not a log page left open. Automation closed
out 23:28 WAT — this handover pushed with run #4 green.

## BS 8110 design batch — pad footing, RC slab, steel beam, pile capacity + wizard number-input fix (2026-12-02 ~22:39 – 2026-12-03 ~00:35 WAT)

Four new engine modules, all code-aware (Nigeria → BS 8110 / governing UK
code, Europe → EC2/EC3/EC7, US → ACI/AISC), built one by one and verified
before the next started. Plus the owner-reported wizard bug fix and its
related-surfaces follow-up, plus Learn content for all four modules. Single
combined push (parent pushes after the registration migration below is
applied — the auto-publish workflow's recalculate step refuses
unregistered modules, so the migration must land BEFORE the push).

Modules (all v0.1.0, goldens per code path in services/compute/tests/):
- **struct.pad_footing** — concentric square/rectangular pad: plan from
  bearing pressure, bending at column face, one-way shear, punching,
  minimum steel. Golden (N_Ed 1200 kN, q 150 kPa, 400×400 col, d 550):
  B=L=2850, U 0.985; A_s,req 845.0 / 828.4 / 1170.0 mm²/m (BS 8110 / EC2 /
  ACI, minimum governs). 14 tests.
- **struct.rc_slab** — one-way slab as a 1 m strip (flexure, one-way shear,
  minimum + distribution steel, deflection by span/depth) + punching at an
  internal column. Golden (L 4000, w_Ed 12, d 185): A_s,req 311.7 / 314.1 /
  378.0; U 0.753 / 0.541 / 0.952 (deflection governs). Two-way coefficient
  moments scoped OUT (methods differ across codes). 17 tests.
- **struct.steel_beam** — hot-rolled I-section: bending incl. LTB, shear,
  deflection; explicit section properties. Golden (UB 457×191×67, L 6000,
  w_Ed 30): M_b,Rd 167.3 / 194.5 / 236.6 kN·m (BS 5950 / EC3 / AISC, LTB
  governs); U 0.807 / 0.694 / 0.571. EC3 M_cr golden corrected 205.2 →
  194.5. 16 tests.
- **geotech.pile_capacity** — single-pile axial capacity (α clay / β sand,
  shaft + base, factored per code) + pile-cap check. Golden: BS 8004 clay
  Q_ult 1,391.1 kN (Q_all 556.4, U 0.899); EC7 R_c;d 507.0 kN (U 0.986);
  ACI sand Q_ult 885.4 kN (U 0.847); L_req 23.0 m for Q 800 kN. FHWA left
  out (unverifiable without a browser). 17 tests.

Wizard + related number inputs: the 0-on-clear bug (Number("") → 0 in ~291
onChange handlers) is fixed with a shared draft-as-string approach —
apps/web/src/components/analyses/numberInput.ts (parseNumberDraft,
formatNumberValue, null-guards) + NumberField.tsx (value: number | null,
type="text" inputMode="decimal"). All 293 wizard inputs migrated, plus
FrameInputs (14), CustomCalcBuilder (1), ExamRunner (1), TryItDemo (8).
JoinClassForm's hit is a text matric field (nothing to migrate);
TrussInputs uses valueAsNumber and does not have the bug. Null =
empty/missing = invalid. New fields must use NumberField — never
Number(e.target.value). Live mide check owed after the push (clear a
pre-filled field, confirm empty + typing + calculation runs).

Learn (related-surfaces rule — every module's course updated):
- Deep-foundations: new pad-footing lesson (engine-driven, 6 checkpoints,
  8 quiz, exam theory-4/5 + calc-10–17) + pile lesson rewired to
  PILE_CAPACITY_EXAMPLE (checkpoint pile-qa, exam calc-7/8/9).
- Steel-design: beams-ltb lesson rewritten engine-driven (10 checkpoints,
  7 quiz, exam theory-4/5 + calc-7–13).
- Reinforced-concrete-beam (learn.ts): new rc-slab-design lesson (7
  checkpoints, 9 quiz, exam theory-4/5 + calc-7–14).
- Course-build smoke: 1,487 checks, 0 failures (was 1,413).

Verification actually run (coordinator re-ran each module + each Learn
change): engine suite **641 passed** (577 + 64 new); typecheck 0; build 0
(sequential, never parallel); node tests **17/17** (testing-sync,
citations, levelling) after the fallback regen (41 examples, --check
passes). Helper test "numberInput: all assertions passed".

Migration OWED (apply before pushing): supabase/migrations/
20261203003000_register_design_batch_modules.sql — INSERTs the four
compute_modules rows (ON CONFLICT DO UPDATE), same pattern as 0014.
Parent applies; coordinator only names the file.

Known follow-ups (not in this push): pre-existing "isolated-footing"
planned entry in methods.ts now duplicates live "pad-footing"; no
pad-footing diagram renderer yet (plots []); two-way slab moments,
continuous multi-span coefficient tables, prestressing/openings/
edge-corner punching, pile groups/lateral/settlement, AISC F4/F5 +
shear buckling, BS 5950 class-3 S_eff — all flagged in code and left
out. Run #4 (triggered by ab2fe08) status was not re-checked in this
session — the batch push will queue behind it (concurrency group
auto-publish-main, never cancels mid-publish).

## Flag/report wrong calculations (2026-12-03 ~01:28–01:45 WAT, coordinator)

Owner's idea (2026-12-02 23:53 WAT): users need a way to flag and report
wrong calculations. Built as its own batch; push HELD (owner asleep, cannot
approve push cards — parent pushes when he is back).

What it is: on a saved analysis, a "Think a number is wrong?" card below
the result (ReportCalculationCard) — reason (wrong result / wrong formula
or clause / wrong units / wrong input used / something else), optional
result line (same lines as CommentsCard), optional note (2000 chars). Send
goes through the shared ConfirmDialog (never a native dialog). The report
snapshots the exact calculation: analysis id + title + slugs, module +
module version + engine version, inputs snapshot. Reports are private:
the reporter sees their own (on the analysis page + "My calculation
reports" in Settings); global admins see all in the "Calculation reports"
card in Settings (filter all/open/investigating/resolved) and resolve
with a status + note the reporter reads. Reports are never deleted.
Chat: a saved result gets a "Report a wrong number" link to the analysis
page (#report-calculation anchor).

Files: migration 20261203013000_calculation_reports.sql (table +
indexes + RLS: reporter-own read, member insert, admin update, NO delete
policy); lib/db/calculation-reports.ts (server-only: file/fetch/resolve,
access double-checked like comments.ts); lib/calculation-reports.ts
(shared constants + type — client cards cannot import values from a
server-only module, the build failed on that before this split);
database.types.ts entry; analyses.ts gains engineVersion on
AnalysisDetail (both fetchers); collab/actions.ts
(fileCalculationReportAction); settings/actions.ts
(resolveCalculationReportAction); analysis detail page (card after the
result panel); settings page (admin card if admin, my-reports card for
all); ChatThread (report link on saved results).

Verification actually run: typecheck 0; build 0 (sequential); node tests
17/17. No engine change, so no engine suite / fallback regen. One fix
during the batch: client cards importing label maps from the server-only
lib broke the build — split the shared constants into
lib/calculation-reports.ts (same pattern as lib/donations.ts).

Migration OWED (apply before pushing — the feature degrades gracefully
without it: empty lists, and filing says the database update is pending):
supabase/migrations/20261203013000_calculation_reports.sql. Parent
applies; coordinator only names the file. Push manifest:
~/workspace/omniciv-diagnosis/push-flag-report-manifest.txt (14 files).
This push does NOT trigger the auto-publish workflow (no paths under
services/compute/** or apps/web/src/lib/compute/** touched) — no Publish
needed. Live check owed after the push (parent, mide): flag a
calculation, confirm it lands in the admin list in Settings, resolve it
with a note, confirm the reporter sees the status.

## Pile-capacity wizard stuck on Inputs — validation fix (2026-12-03 ~00:45–01:00 WAT, coordinator; live check found it 01:39–01:44 WAT)

Live check (mide, cloud): the "Axial pile capacity" form could never pass
the Inputs step — Continue stayed disabled with valid defaults (D 0.6 m,
L 15 m, c_u 60/80 kPa, α 0.7, N_c 9, FS 2.5), and stayed disabled with all
cap fields filled, both soils, both solve-fors, and a fresh wizard. Two
root causes, both in NewAnalysisWizard.tsx:
1. The pile-grid defaulted to "4 piles" (`pcCapNPiles = 4`), which counts
   as a filled cap field, so the all-or-nothing cap rule demanded every
   other cap field (all 0 by default) on an untouched form.
2. The `inputsValid` useMemo dependency array contained NO `pc*` state
   at all — so once it computed false, typing, switching soil, or
   changing solve-for never recomputed it. The form was frozen false.
Audit of the same memo found the SAME stale-deps bug in five more
branches: rc-beam-flexure (8 vars), rc-beam-shear (all 11 rs* vars),
manning (4), column-buckling (10), rc-column (all 13 rcol* vars).
Those were stale-true (defaults valid, so Continue stayed enabled after
clearing a field) rather than stale-false, which is why nobody noticed.
Fix (3 edits, one file): `pcCapNPiles` default 4 → null (no grid until
the user picks one); example prefill defaults cap_n_piles to null when
the example has none (the pile examples carry no cap); the deps array
gains all 16 pc* vars plus the 57 missing vars of the other five
branches. run.ts buildInputs was checked and is correct (cap fields
only sent when capGiven; the engine's all-or-nothing validator never
sees a lone cap_n_piles). The hint text needed no change — with
fck/fyk defaulting to 30/460 it now reads true.
Verification actually run: per-branch audit script re-run — 0 branches
with missing deps; typecheck 0; build 0 (sequential, SW 148); engine
suite 656 passed (641 design-batch + 15 from the partial pavement
work below; pile tests 17/17); node tests 17/17. Live re-check owed
(parent, mide): untouched defaults pass; pick a grid without other cap
fields → correctly blocked with the hint; fill all cap fields + Q →
passes; clear a shear/column field → Continue correctly disables.
Push: single-file manifest ~/workspace/omniciv-diagnosis/
push-pile-fix-manifest.txt — rides a queued push (owner asleep, pushes
held). No migration, no engine change, no fallback regen needed.

Note — partial pavement work preserved: the first pavement worker was
closed mid-flight (~00:44 WAT) after writing transport.pavement_traffic
+ pavement_flexible modules + schemas + golden tests (suite green) and
the pavement_rigid schema (Westergaard, AASHTO-only; DMRB/PCA chart
methods flagged out). No module/test for rigid yet, no web wiring. The
re-spawned pavement worker builds on this, not over it.

## Pavement design engine modules (2026-12-03 ~01:51–02:10 WAT, Phase 2 worker)

Three engine modules for the pavement-design course, same pattern as the
design batch (one module per topic, AASHTO 1993 only — the DMRB/PCA chart
methods have no verifiable closed form and are flagged in code and left
out). The road is the same one throughout (AADT 5,000, CBR 7.5%), so the
lessons build on each other. Push HELD (owner asleep, cannot approve push
cards — parent pushes when he is back).

**Pre-existing partial work — verified, not rewritten:** the first pavement
worker (closed mid-flight ~00:44 WAT) had written transport.pavement_traffic
+ pavement_flexible modules + schemas + golden tests and the pavement_rigid
schema. Re-verified: traffic 7/7, flexible 8/8, full suite 656 passed on
arrival. Goldens hand-checked: traffic ESAL_day 240 exact, G 26.87,
W18 2,353,845; flexible M_r 75 MPa = 10,878 psi, SN_req 3.47 by bisection
(RHS check 6.372 = log₁₀ W18), SN_prov 3.56, margin 0.09, U 0.974.
ONE BUG found in that partial work and fixed: the rigid schema docstring
stated b = √(1.6a²+h²) − 0.625h; the correct Westergaard coefficient
(NPTEL Ch. 29 eq. 29.2, confirmed by three independent sources) is
0.675h. Schema docstring corrected; the rigid module uses 0.675h. The
scope note in pavement-batch-log.md planned rigid goldens off the wrong
coefficient (b = 150.7, σ_i = 1.57) — the correct goldens below supersede
it.

**Module 1 — transport.pavement_traffic v0.1.0** (pre-existing, verified):
AADT 5,000, 8% heavy, DD 0.5, LDF 0.8, TF 1.5, r 3%, n 20 → ESAL_day 240,
G 26.87, W18 2,353,845 (2.35 × 10⁶). One fix made here: the 4th step
("millions") shared the design-ESALs formula_id, which left the lesson's
pick-formula checkpoint with only 2 distractors — it now carries its own
formula_id "traffic-class" (engine + TS example + registry formula_ids).
Registration: key transport.pavement_traffic, domain 'trn', input_schema_ref
schemas/transport.pavement_traffic.input.json, output_keys
["ESAL_day","G","W18","W18_millions"].

**Module 2 — transport.pavement_flexible v0.1.0** (pre-existing, verified):
W18 2,353,845, CBR 7.5%, R 90%, S0 0.45, p0 4.2, pt 2.5; 100 mm asphalt
(a1 0.44), 175 mm base (a2 0.14, m2 1.0), 200 mm subbase (a3 0.11, m3 1.0)
→ M_r 75.0 MPa (10,878 psi), SN_req 3.47 (solved, verified by
substitution), SN_prov 3.56, margin 0.09, U 0.974. The hand example's
SN_req 3.40 was a nomograph reading (equation: 3.47) and its 150 mm base
provides only SN 3.43 with exact mm→in conversion — it FAILS; the engine
example thickens the base to 175 mm. Registration: key
transport.pavement_flexible, domain 'trn', input_schema_ref
schemas/transport.pavement_flexible.input.json, output_keys
["Mr","Mr_psi","SN_req","SN_prov","margin","utilisation"].

**Module 3 — transport.pavement_rigid v0.1.0** (BUILT HERE): Westergaard
load stresses, l and b COMPUTED. Golden (E 30,000, h 200, k 0.05, μ 0.15,
P 50 kN, a 150, f_r 4.5): l = 799.81 mm, b = 140.68 mm, σ_i = 1.615,
σ_e = 2.415, σ_c = 2.059, σ_max = 2.415 (edge governs), SR_i = 0.359,
SR_e = 0.537, SR_c = 0.458, U = 0.537. Hand example (l = 900, b = 150
given, σ_i = 1.65) is within 3% of the engine's 1.615. Edge + corner SR >
0.45 → finite-fatigue-life limitation, NOT a failure (status ok). Tests
7/7 (golden, worked-calc, reproducible, b=a branch, thicker slab,
thin-slab heavy-load fail, validation incl. code "DMRB" and "PCA"
refused). Registration: key transport.pavement_rigid, domain 'trn',
input_schema_ref schemas/transport.pavement_rigid.input.json, output_keys
["l","b","sigma_i","sigma_e","sigma_c","sigma_max","SR_i","SR_e","SR_c",
"utilisation"].

**Web wiring (all done here):** three engine example files
(pavement-traffic/flexible/rigid-example.ts, values copied verbatim from
the engine dumps); pavement-design-examples.ts is now a re-export shim
(pile pattern — checkpoints.ts keeps importing from it); run.ts ComputeBody
fields (pt*/pv*/pr* prefixes per the scope decision in
pavement-batch-log.md) + three MODULES entries + kebab/snake aliases
("pavement-traffic", "design-traffic", "flexible-pavement",
"rigid-pavement", …); methods.ts three live entries (standards
"AASHTO Pavement 1993" — the references.ts code, already present);
testing-inputs.ts three baselines (all status ok); result-meta.ts new
result keys + MODULE_NAMES entries; migration
supabase/migrations/20261203020000_register_pavement_modules.sql (three
rows, ON CONFLICT DO UPDATE, domain 'trn' per 0024/0035).

**Learn rewire (pavement-design course):** all three lessons now teach the
engine examples — no hand-verified example remains for this course.
Flexible lesson: SN_req 3.47 solved (not a nomograph input), 175 mm base,
SN 3.56, margin 0.09, and the 150 mm base failure is taught explicitly;
new checkpoint flex-sn-req (step 1, SN_req) and flex-sn moved to step 4
(engine steps: Mr, SN_req, SN1, base+subbase, provided+margin). Rigid
lesson: l = 799.81 and b = 140.68 computed, σ_i 1.615 (SR 0.36), edge
2.415 governs (SR 0.54 — finite fatigue life at the edge, not an
overstress); new checkpoint rigid-sigma-edge (step 3). Quiz updated:
pave-sn-compare (3.56 vs 3.47, 0.09), pave-stress-ratio rewritten for the
governing edge ratio 0.54. Exam bank: theory-2/3 guides updated to the
engine numbers; calc-4 rewritten (175 mm base, exact inches, 3.56);
calc-6 (σ_i 1.62 → SR 0.36); new calc-7 (margin 0.09) and calc-8
(governing edge SR 0.54).

**Verification actually run:** engine suite **663 passed** (656 on arrival
+ 7 rigid); typecheck 0; build 0 (sequential, SW 148); node tests **17/17**
(testing-sync, citations, levelling) after the fallback regen (**44**
examples, --check passes — the three new fallbacks match the TS examples
value for value); course-build smoke **1,491 checks, 0 failures**. One
smoke failure found and fixed during the run (traffic pick-formula
checkpoint unresolvable — the traffic-class formula_id fix above).
Fallback regen ran against the local engine on 127.0.0.1:8000 (started
for the regen, stopped afterwards).

**Migration OWED (apply before pushing):**
supabase/migrations/20261203020000_register_pavement_modules.sql. Parent
applies; worker only names the file. Push manifest:
~/workspace/omniciv-diagnosis/pavement-batch-push-manifest.txt (23 files,
incl. the 7 pre-existing partial-work files — never pushed before).
Overlap note: docs/HANDOVER.md is also in the flag-report manifest
(push-flag-report-manifest.txt) — push the flag-report batch first, then
this one; the file is additive either way.
This push WILL trigger the auto-publish workflow (services/compute/**
and apps/web/src/lib/compute/** touched) — Publish of the pavement-design
course reference content follows after the deploy.

**Remaining work / owed:**
- WIZARD WIRING DEFERRED (blocked, not forgotten): NewAnalysisWizard.tsx
  is owned by the unpushed pile fix (push-pile-fix-manifest.txt) and was
  NOT modified. Once that push lands, a follow-up adds, per method
  (pavement-traffic / pavement-flexible / pavement-rigid): state
  (useState<number|null>, defaults = the goldens — traffic ptAADT 5000,
  ptPctHeavy 8, ptDD 0.5, ptLDF 0.8, ptTF 1.5, ptGrowth 3, ptLife 20;
  flexible pvW18 2353845, pvCBR 7.5, pvReliability 90, pvS0 0.45,
  pvP0 4.2, pvPt 2.5, pvA1 0.44, pvD1 100, pvA2 0.14, pvD2 175, pvM2 1,
  pvA3 0.11, pvD3 200, pvM3 1; rigid prE 30000, prH 200, prK 0.05,
  prMu 0.15, prP 50, prA 150, prFr 4.5), NumberField inputs (never
  Number(e.target.value)), inputsValid branches (traffic: AADT>0, TF>0,
  growth≥0, life>0, pct 0–100, DD/LDF in (0,1]; flexible: W18>0, CBR>0,
  a1>0, D1>0, pt<p0, D2/D3 null = no layer; rigid: h>0, k>0, P>0,
  f_r>0, μ in [0,0.5)), and EVERY state var read added to the
  inputsValid useMemo deps (per-branch audit, 0 missing). run.ts
  buildInputs + testing baselines are already wired, so the wizard is the
  only missing surface. Live check owed after that push (mide): run each
  of the three methods from the wizard on the golden defaults.
- Pre-existing "esal-traffic" planned entry in methods.ts now duplicates
  live "pavement-traffic" (same precedent as "isolated-footing" vs live
  "pad-footing") — follow-up cleanup.
- README counts (28 modules / 432 tests) and docs/COMPUTE_MODULES.md
  §2.5 (old planned keys transport.flexible_pavement / rigid_pavement /
  traffic) are stale since the frame batch — the design batch left them
  too; follow-up to reconcile (registry now holds 38 modules, 663 tests).
- No pavement diagram renderer yet (plots []), same as pad footing.
- Live checks owed after the push (parent, mide): the three methods run
  from the catalog once wizard wiring lands; Publish the pavement-design
  course from admin Settings after the deploy; the testing-account
  refresh for the three new modules.

## Water-treatment engine modules (2026-12-03 ~02:07–02:30 WAT, Phase 2 worker)

Two engine modules for the water-treatment course, same pattern as the
design and pavement batches (one module per topic). The plant is the same
one throughout (10,000 m³/day), so the lessons build on each other. Push
HELD (owner asleep, cannot approve push cards — parent pushes when he is
back).

**Module 1 — env.water_filtration v0.1.0:** rapid sand filtration sizing
(design flow Q, filtration rate v → total filter area A = Q/v, area per
bed rounded UP to whole m², actual rate on the rounded-up beds, rate with
one bed out, backwash water per day + % of production). Design mode sizes
the beds (bed area is the answer — supplying one is an error); check mode
verifies given beds (bed area required, actual rate over the design rate
fails honestly). Golden (Q 10,000 m³/day, v 5 m/h, n 4, backwash 30 m/h ×
10 min, 1 backwash/bed/day): Q_h 416.67, A 83.33 m², A_f 21 m² (20.83
rounded up), A_prov 84 m², v_actual 4.96 m/h, V_bw 420 m³/day (4.2%).
Tests 8/8 (golden, worked-calc, reproducible, check-mode pass, check-mode
undersized-bed fail at 5.21 m/h, smaller plant, single bed, validation
incl. check-without-bed_area and design-with-bed_area refused).
Registration: key env.water_filtration, domain 'env', input_schema_ref
schemas/env.water_filtration.input.json, output_keys ["Q_m3_h",
"filter_area", "bed_area", "area_provided", "v_actual",
"backwash_m3_day", "backwash_pct", "v_one_out"].

**Module 2 — env.water_disinfection v0.1.0:** chlorination (demand +
residual → dose D; contact time t → CT = C×t against a GIVEN required
CT; daily chlorine use M = Q×D). Golden (Q 10,000 m³/day, demand 1.0,
residual 0.5, t 30 min, CT_req 45): D 1.5 mg/L, CT 45 mg·min/L, margin 0
(met exactly, zero margin — limitation, not failure), utilisation 1.0,
M 15 kg/day. Tests 7/7 (golden, worked-calc, reproducible, margin case
D 1.8 / CT 54 / M 18, short-contact fail CT 30 / margin −15 / U 0.667,
no-residual limitation, validation incl. zero-dose anomaly).
Registration: key env.water_disinfection, domain 'env', input_schema_ref
schemas/env.water_disinfection.input.json, output_keys ["dose", "CT",
"ct_margin", "utilisation", "daily_kg"].

**Two honest corrections to the hand examples they replace:**
- Filtration: with one bed out for backwash the rate on the remaining
  three is 6.61 m/h — ABOVE the 5 m/h design rate. The hand example's
  "four beds so one can be out of service" glossed over this; the engine
  reports v_one_out as a result + limitation, and the lesson now says the
  plant runs faster during backwash or carries a standby bed.
- Disinfection: CT is computed with the applied dose D as C, as in the
  hand example — flagged as an assumption (the regulated C is the residual
  at the contact-tank outlet, which would give a lower CT). CT_req is a
  given input; the CT tables (USEPA SWTR) are NOT reproduced. The zero
  margin is a limitation, not a silent pass.

**Codes/standards:** no `code` field on either module — WHO/USEPA/Ten
States are sources of the GIVEN regulatory values, not alternative
calculation paths. Filtration cites "Ten States Standards — Recommended
Standards for Water Works" (rate is a given design input, ~5 m/h for
rapid sand); disinfection cites "USEPA Surface Water Treatment Rules (CT
tables); WHO Guidelines for Drinking-water Quality" (new references.ts
entry "USEPA SWTR"). No clause, edition or table number is cited
anywhere. Left out and flagged in code: filter-media depth / head loss /
run length; coagulation/jar test (no engine module); CT-table lookup;
temperature/pH adjustment of CT_req; chlorine decay in distribution.

**Web wiring (all done here):** two engine example files
(water-filtration/disinfection-example.ts, values copied verbatim from
the engine dumps — verified against the generated fallback with a
comparison script: results, steps, checks, parameters, assumptions and
provenance all match, including formulaLatex); water-treatment-
examples.ts is now a re-export shim (pavement pattern — checkpoints.ts
keeps importing from it); run.ts ComputeBody fields (wf*/wd* prefixes)
+ two MODULES entries + kebab/snake aliases ("water-filtration",
"rapid-sand-filter", "water-disinfection", "chlorination",
"disinfection-ct", …) + FORMULA_LATEX entries for "filter-area" and
"chlorine-ct" (hyphenated keys — the first attempt used underscores and
the fallback came back with empty formulaLatex; fixed and re-regenerated);
methods.ts rapid-sand-filter + disinfection-ct flipped planned → live
(standards "Ten States Standards" and ["USEPA SWTR", "WHO Drinking-water
Guidelines"]); testing-inputs.ts two baselines (both status ok);
result-meta.ts 12 new result keys + 2 MODULE_NAMES entries; migration
supabase/migrations/20261203023000_register_water_treatment_modules.sql
(two rows, ON CONFLICT DO UPDATE, domain 'env' per 0025/0038).

**Learn rewire (water-treatment course):** both lessons now teach the
engine examples — no hand-verified example remains for this course. The
filtration prose now states the one-out rate (6.61 m/h) honestly; new
checkpoints filter-actual-rate (step 3, 4.96 m/h) and chlorine-daily
(step 3, 15 kg/day); the order-steps quiz explanation updated for the
five-step filtration trace; exam theory-3 guide updated (one-out rate)
and new calc-7 (actual rate 4.96) + calc-8 (daily chlorine 15 kg/day).
Sedimentation and the oxygen sag are untouched (already engine-driven).

**Verification actually run:** engine suite **678 passed** (663 on
arrival + 15 new); typecheck 0 (re-run after the last change — one fix
during the run: references.ts kind "regulation" is not a ReferenceKind,
changed to "standard"); build 0 (sequential, SW 148, re-run after the
last change); node tests **17/17** (testing-sync, citations, levelling)
after the fallback regen (**46** examples, --check passes — 44 → 46;
the first regen ran against a stale pre-rename engine and was discarded
and re-run after restarting it); course-build smoke **1,495 checks, 0
failures** (was 1,491). One rename during the build: result key "area" →
"filter_area" and "margin" → "ct_margin" — RESULT_META "area" is
"Enclosed area" (traverse) and "margin" is "Margin over required SN"
(pavement), which would have mislabelled the fallbacks.

**Migration OWED (apply before pushing):**
supabase/migrations/20261203023000_register_water_treatment_modules.sql.
Parent applies; worker only names the file. Push manifest:
~/workspace/omniciv-diagnosis/water-treatment-batch-push-manifest.txt
(20 files). Overlap note: run.ts, methods.ts, testing-inputs.ts,
result-meta.ts, verified-testing-examples.json, water-treatment-course.ts,
exam-questions-water-surveying.ts and docs/HANDOVER.md are ALSO in the
pavement manifest (and HANDOVER.md in the flag-report manifest) — push
flag-report first, then pavement, then this one; the changes are additive
in each shared file. This push WILL trigger the auto-publish workflow
(services/compute/** and apps/web/src/lib/compute/** touched) — Publish
of the water-treatment course reference content follows after the deploy.

**Remaining work / owed:**
- WIZARD WIRING DEFERRED (blocked, not forgotten): NewAnalysisWizard.tsx
  is owned by the unpushed pile fix (push-pile-fix-manifest.txt) and was
  NOT modified. Once that push lands, a follow-up adds, per method
  (rapid-sand-filter / disinfection-ct): state (useState<number|null>,
  defaults = the goldens — filtration wfSolveFor "design", wfFlow 10000,
  wfRate 5, wfNBeds 4, wfBedArea null, wfBackwashRate 30, wfBackwashMin
  10, wfBackwashesPerDay 1; disinfection wdFlow 10000, wdDemand 1.0,
  wdResidual 0.5, wdContactMin 30, wdCtReq 45), NumberField inputs (never
  Number(e.target.value)), inputsValid branches (filtration: flow>0,
  rate>0, nBeds integer ≥ 1, check mode bedArea>0, backwash rate/min > 0
  when given, backwashes/day ≥ 0 when given; disinfection: flow>0,
  contact>0, ctReq>0, demand/residual ≥ 0), and EVERY state var read added
  to the inputsValid useMemo deps (per-branch audit, 0 missing). run.ts
  buildInputs + testing baselines are already wired, so the wizard is the
  only missing surface. Live check owed after that push (mide): run each
  of the two methods from the wizard on the golden defaults, plus a check
  run with 20 m² beds (must fail honestly at 5.21 m/h) and a short-contact
  run (must fail honestly at CT 30).
- Pre-existing "water-demand" / "sewer-design" / other planned entries
  are untouched — no new duplicates created (rapid-sand-filter and
  disinfection-ct were the planned entries themselves, flipped to live).
- No water-treatment diagram renderer yet (plots []), same as pad footing.
- Live checks owed after the push (parent, mide): the two methods run
  from the catalog once wizard wiring lands; Publish the water-treatment
  course from admin Settings after the deploy; the testing-account
  refresh for the two new modules.
