# OmniCiv handover

Updated **2026-10-28** (Africa/Lagos). Workspace `D:\OmniCiv`.
Current branch: **`main`**. Levelling implementation **`465db36`** was committed
and pushed to both `origin/main` and `origin/feat/levelling-field-examples`.
Main advanced by fast-forward from `8196323`; no merge conflicts or force pushes.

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
