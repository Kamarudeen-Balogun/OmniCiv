# OmniCiv handover

Updated **2026-10-28** (Africa/Lagos). Workspace `D:\OmniCiv`, branch `main`,
starting commit `ef6b986`. The user has now authorized committing/pushing the
completed work and beginning the next calculation expansion. This record is
included in the release commit; its hash and push outcome will be recorded in
the next task update after the push completes.

## Current state

Completed the truss implementation, its live database registration/content,
current calculation examples for the owner's testing account, compact Settings
controls, and shorter calculation references. The user approved the release and
resumed realistic example expansion. Preserve existing edits and running servers.

The latest UI adjustment moves the full reference list directly above the worked
steps, with linked **Ref. 1** labels inside steps. Definitions are visible without
hovering. Copy/export retains full references once per calculation. Mobile
reference navigation and the final auth-enabled production build passed.

Read `AGENTS.md`, `docs/TESTING_WORKFLOW.md`, and `docs/TRUSS.md` to continue.

## Completed changes

- Deterministic `struct.truss` solver, validation, worked traces, force/moment
  checks, editable wizard, diagrams, method catalog, three-lesson course,
  nine-question bank, guide and generated fixture.
- Restored the missing lesson `Block` declaration; fixed Pydantic validation-error
  serialization that caused HTTP 500; fixed Windows metadata image builds using
  the edge runtime for apple/Open Graph/Twitter image routes.
- Admin update controls now appear first in Settings. Removed the long module
  inventory and unsupported Ready indicator. Reference publishing and calculation
  refresh are separate actions with real progress, failure details and result links.
- Catalog publishing is confined to reference content, batched by methods,
  library or course. Feature work can filter individual methods/courses. Stable
  lesson/block identifiers preserve progress. Workspace data is not broadly seeded.
- Calculation refresh uses the signed-in admin's workspace, verifies app/engine/DB
  versions and refuses fallback results. Each changed calculation gets a new
  snapshot; identical complete snapshots retain their IDs and links.
- Appearance has working Light/Dark/device controls, browser persistence and
  synchronization with the toolbar. Report branding is collapsed by default.
- Full references appear once above worked steps; numbered links replace repeated
  long citation chips. Distinct clauses remain distinct. Standalone lessons,
  calculation panels, copied text, PDF and Word share the same numbering rules.
- Added 27 baseline inputs plus an engine-generated fallback asset. Fallback
  responses now retain the example's own input payload/hash/version, rather than
  attaching the failed request's inputs to an unrelated example.
- The wizard's opt-in worked example and baseline assumptions also use that
  generated asset, keeping its fallback view aligned with the saved examples.

## Supabase deployment — applied

Target **`fdphksquwusmblpiumwp`** confirmed through MCP's project URL and local app
configuration. MCP tools work after the VS Code reload. The CLI still lists the
unrelated LeadFlowX account and has no local link; do not use it blindly.

Remote migration history was inspected before applying **`truss_module`** through
Supabase MCP. Its actual remote version is **`20261028051436`**. The local file was
renamed to match: `supabase/migrations/20261028051436_truss_module.sql`.
It is data-only; schema, grants and RLS were not changed. Older local numbered
migrations differ from remote timestamped versions; do not bulk-repair history.

Migration SHA-256:
`495F8966E480329BE98BF5AFCBDEC95E3DD9616575BB8A6B221516D12E52FBC7`.

Verified remote state:

| Item | Verified result |
| --- | --- |
| `struct.truss` | Registered v0.1.0 |
| Truss formulas | 9, all linked to the Hibbeler standard |
| `truss-joints` method | Live and linked to `struct.truss` |
| `truss-analysis` course | 3 lessons, 17 blocks, 9 quiz questions |
| Owner's Calculation checks project | 27 completed analyses covering all 27 modules |
| Normalized example records | 153 results, 230 steps, 27 provenance records, 26 plots |
| Current registered versions without an example | None |
| Example results not marked engine-computed | None |
| Repeat refresh | All 27 returned unchanged; no duplicate snapshots |
| Reads with the owner's authenticated RLS identity | 27 analyses and all 3 truss lessons visible |

The testing account was matched to the email the user supplied and verified as
owner/admin. It is the existing `DEMO_USER_ID` / `DEMO_WORKSPACE_ID` identity in
`apps/web/src/lib/demo.ts`; no profile/role changes were needed. The project slug
is `calculation-checks-c9adac0c-3422-4d58-b167-53bc7b3c1eb2`. Previous personal
projects/calculations were preserved. Credentials are not stored in this record.

Supabase's baseline security advisor reported only the existing
[leaked-password protection setting](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)
as disabled. This unrelated Auth setting was not changed.

## Verification

| Check | Result |
| --- | --- |
| Python compute suite from truss implementation | 400 passed, including 32 truss and 6 registry-error tests |
| All current baseline examples | 27 engine successes, matching expected versions |
| Fallback generation and `--check` | 27 reproducible examples |
| Node maintenance/citation regression tests | 13 passed |
| Web typecheck | Passed |
| Production build | Passed in isolated app copy with auth enabled, including final reference placement and wizard fallback wiring |
| Browser: Settings at 1280 px and 390 px | Real 27-module refresh, saved result navigation, no horizontal overflow or JS errors |
| Browser: Appearance/branding | Theme change/persistence, toolbar synchronization, device theme and collapsed/expandable branding passed |
| Browser: reference content | Real scoped truss course publish passed |
| Browser: failed refresh | Failure remained visible while another module completed |
| Browser: citations | Full source once directly above the worked steps, working reference link, complete deduplicated clipboard transcript and no mobile overflow passed |
| Browser: wizard fallback | Engine-unavailable response followed by opt-in example displays the generated truss example with visible reference definitions |
| `git diff --check` | Passed |
| Standalone lint command | Not configured in this repository; earlier `pnpm lint` prompted for ESLint setup |

Earlier truss checks also covered desktop/mobile editable loads (doubling the
load produced F_DB=15 kN and R_Ay=9 kN), blank input validation, invalid geometry,
unavailable sections, fixture parity, lesson serialization, repeatable local
migration execution and valid production metadata images.

Browser tests used an isolated app copy with a process-only demo-mode override;
normal local environment files and user servers were not changed. Production
build used the actual auth-enabled configuration. Authenticated database
visibility was checked separately under RLS; a real browser password login was
not performed by the assistant.

Temporary assistant test servers on ports 8011 and 3101 were stopped after
verification. User-started servers were left running. The final reference UI
and wizard fallback changes required no additional database writes.

Ignored evidence/scripts are in `.scratch/`, including `settings-browser.cjs`,
`settings-secondary.cjs`, `citations-browser.cjs`, `fallback-browser.cjs`,
Settings/citation screenshots, and the earlier truss evidence. Maintenance tests and reproducible generators
are intentionally source-controlled under `infra/`.

## Handoff and commit scope

- The user approved committing/pushing the completed work. Deploy matching web
  and Python versions for the new truss route and updated controls to appear on
  the hosted site. Live data is already prepared.
- Update examples whenever compute logic changes: generate/check the fallback
  asset, update affected lesson fixtures, apply required migrations, refresh the
  owner's testing account and record verification. See `TESTING_WORKFLOW.md`.
- Commit relevant source, formula packs, migrations, runtime fallback JSON,
  regression tests, maintenance scripts and docs. Keep environment files,
  dependencies, build output, screenshots and `.scratch/` out of Git.
- The pre-existing README formatting-only edit was preserved and should not be
  included in this feature's commit.

## Next task — authorized

After pushing the completed work, expand engineering methods,
worked examples, lessons, quizzes and related website content toward realistic
engineering scenarios, with appropriate validation coverage. Current baseline
refresh work uses existing examples; it does not complete that broader expansion.

Truss limitations remain: statically determinate planar pin-jointed models,
horizontal/vertical automatic cuts, and no capacity/buckling/connection-strength
or deflection checks. Sources and the golden geometry are documented in `TRUSS.md`.
