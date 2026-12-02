# Working on OmniCiv

Read `docs/HANDOVER.md` first for the current task, verification results, and
database deployment state. Read `docs/GUARDRAILS.md` and `docs/CONTRIBUTING.md`
before implementation.

## Standing user instructions

- Inspect and preserve existing uncommitted work when taking over.
- Keep handover records current after material changes: record what changed,
  checks actually run, database changes actually applied, and remaining work.
- Update the OmniCiv Supabase database when authorized code changes require it.
  The user authorized routine database synchronization on 2026-10-28; additional
  confirmation is not needed for those updates within the agreed task.
- Confirm the target project before database writes. This workspace uses
  `fdphksquwusmblpiumwp`. Do not assume the CLI account or linked project matches.
- Keep SQL migrations in `supabase/migrations/` and inspect remote migration
  history before applying them. Record actual deployment status in the handover.
- Scope reference updates with `syncReferenceCatalog` method/course filters.
  The Settings endpoint now updates reference content only. The older `runSeed`
  bootstrap function still changes demo projects, datasets, reports and lessons;
  do not use it for routine feature updates.
- Every compute change needs a current saved example in the owner's testing
  account (`DEMO_USER_ID` / `DEMO_WORKSPACE_ID`, verified against the supplied
  email). Refresh its Calculation checks project and regenerate the platform's
  fallback examples. See `docs/TESTING_WORKFLOW.md`; preserve prior snapshots.
- Never print or commit credentials. Use the configured connection locally.
- On 2026-10-28 the user approved committing/pushing the completed truss,
  Settings, example and citation work, then starting the next calculation
  expansion. Preserve unrelated edits and user-started local testing servers.
- When committing is requested, stage only relevant source, migrations, runtime
  assets, tests and documentation. Exclude credentials, local tooling, build
  output, screenshots and unrelated edits; review the staged diff first.
- README is tracked product documentation. Include its intended changes in
  commits; the user confirmed this on 2026-10-28.

## Engineering requirements

- All engineering calculations and plot data come from deterministic Python in
  `services/compute`; the frontend and language model do not derive results.
- Preserve explicit units, citations, worked steps, and provenance. Do not invent
  reference editions, clauses, or pages.
- Compute changes need meaningful golden/validation tests. Check web changes
  with the relevant typecheck, build, and browser checks.
- The KaTeX component is named `Math` — always import it as `Math as Tex`
  (the QuizRunner/ExamRunner convention). A plain `import { Math }` shadows
  the global `Math` object and breaks `Math.min/max/abs` at runtime.
- Distinguish verified facts from pending checks in reports and handovers.
