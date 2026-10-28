# Calculation examples and reference updates

Every compute change needs a saved calculation in the owner's testing account
and a current platform fallback. The account keeps review history; the bundled
fallback works when the engine is unavailable. Both come from deterministic
Python, with inputs, units, worked steps and provenance.

## Settings

Admin controls are at the top of Settings:

- **Refresh my calculations** runs one baseline per registered module plus its
  registered field examples and saves
  results in **Calculation checks** in the signed-in admin's workspace. Progress,
  failures, versions and saved-result links reflect actual requests.
- **Publish reference content** updates methods, lessons, library materials and
  standards from the deployed app. It does not rewrite workspace projects,
  datasets, reports or analyses. Each course is a separate request.

Calculation refresh requires a reachable engine matching app/database versions.
Unexpected failures are reported; bundled fallbacks never count as successful
refreshes. Intentional failure examples must fail exactly their declared checks
and remain visibly marked as anomalies in saved results.
Identical complete snapshots retain their IDs/links. Changed results, inputs or
versions create a new snapshot, preserving previous calculations.

Appearance provides persistent Light, Dark and device-theme choices synchronized
with the top-bar toggle. Report branding starts collapsed.

## Developer workflow

1. Finish the compute change and its golden/validation tests. Add/update its
   baseline in `apps/web/src/lib/compute/testing-inputs.ts` and expected module
   version. Missing registry coverage fails before seeding.
2. Regenerate the fallback asset using the current local Python engine:

   ```powershell
   $env:COMPUTE_URL = 'http://127.0.0.1:8000'
   node infra/scripts/generate-testing-fallbacks.cjs
   node infra/scripts/generate-testing-fallbacks.cjs --check
   ```

   `verified-testing-examples.json` is required runtime data. Never hand-edit its
   numbers. Fallback responses carry the example's own inputs/hash/version, not
   the failed request's inputs. Update authored lesson/guide fixtures when their
   calculation changes; for trusses also run
   `python infra/scripts/generate_truss_example.py`; for levelling run
   `node infra/scripts/generate-levelling-example.cjs` (also supports `--check`).
3. Confirm Supabase project `fdphksquwusmblpiumwp`, inspect migration history and
   apply only required migrations. Remote versions are timestamped while older
   local files are numbered; do not blindly repair or push all history. Match new
   local filenames to the actual remote migration entry.
4. Refresh the testing account. The script verifies project, email and ownership;
   without `--apply` it only reports a plan:

   ```powershell
   node --env-file=apps/web/.env.local infra/scripts/refresh-testing-account.cjs --email "<testing account email>"
   node --env-file=apps/web/.env.local infra/scripts/refresh-testing-account.cjs --email "<testing account email>" --apply
   ```

   Add `--module struct.truss --method truss-joints --course truss-analysis` for a
   targeted truss refresh. For levelling use `--module svy.levelling --method
   level-reduction --course levelling-reduction`; this refreshes its baseline and
   three field cases. Omit `--module` to refresh every module. Optional method
   and course arguments synchronize only those reference entries.
5. Verify saved versions, normalized results/steps/provenance, lesson reads and
   repeat-run behavior. Record the outcome in `docs/HANDOVER.md`. Release matching
   web/compute versions through the user's normal deployment process.

Scripts use Node 20+ and the web project's installed TypeScript compiler. No
extra runtime dependencies are required. Keep credentials in local environment
configuration and use an isolated engine port when the user is testing locally.

## Checks and API

```powershell
node --test infra/tests/testing-sync.test.cjs infra/tests/citations.test.cjs infra/tests/levelling-examples.test.cjs
pnpm typecheck
pnpm build
```

`GET /api/dev/seed` now returns a read-only update plan. POST accepts
`scope=examples&module=<key>` (add `example=<id>` for a registered field case),
or `scope=catalog` with `part=methods`,
`part=library`, or `part=course&course=<slug>`. Old state-changing GET/full-demo
endpoint behavior was removed; `runSeed` remains for explicit bootstrap use.

Session admins can use Settings even with a separately configured `SEED_TOKEN`.
Ops requests use `x-seed-token` and the established testing identity. The API
does not accept a caller-selected account ID.

## Production commit scope

Include relevant app/engine source, generated runtime fallback data, migrations,
formula references, tests, reproducible maintenance scripts and docs. Exclude
credentials, `.scratch/`, `.next/`, dependencies, logs and temporary screenshots.
Review `git diff --cached --stat` and `git diff --cached` before committing.
README is tracked product documentation; include its relevant updates. Its
earlier formatting change was committed and pushed as `8196323` at the user's request.
