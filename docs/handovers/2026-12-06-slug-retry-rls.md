# Handover — Slug collision retry: RLS-blind pre-check vs global unique index (structural test finding)

Date: 2026-12-06. Found by the owner's structural-card test (16:33–16:36,
cloud browser as mide): a Structural-frame project promised "2 random
samples (Triaxial CU, Oedometer)" and the load failed — first tap hung on
"Loading samples…" ~30 s and silently reverted with 0 results; second tap
errored "Could not load the samples / Could not create dataset: duplicate
key value violates unique constraint "datasets_slug_uniq"".

## Root cause (confirmed by DB read)

`sample-bh-02-triaxial-cu` already exists — in Water check (project
62cac20d, the owner's workspace). The slug pre-check in `createDataset`
queries `.like("slug", base%)` through the caller's RLS-scoped client, so
it only sees rows the caller can read. mide cannot read the owner's
workspace, so the check saw nothing, tried the base slug, and the GLOBAL
unique index refused the insert. The owner never hits this: as admin he
sees all rows, so his pre-check finds the collision and mints a `-2`
slug (that is why the 16:11 Geotech-check load worked). Any non-admin
user loading a sample whose slug another workspace already holds hits it
— and the same hole existed in `createProject` (projects_slug_uniq is
also global).

This is the same bug class as the 2026-12-06 slug fix (per-project check
→ global check), one layer deeper: the check was global in scope but
still RLS-blind.

## Fix (1 file: `apps/web/src/lib/db/projects.ts`)

- NEW `isUniqueViolation(error)`: matches Postgres "duplicate key value
  violates unique constraint".
- `createDataset` and `createProject`: the insert is now the authority.
  On a unique violation the slug suffix is bumped and the insert retried
  (at most 10 attempts); other errors return at once. The pre-check stays
  (it avoids the retry in the common case) and the suffix counter carries
  across from it, so retries never re-offer a slug the pre-check already
  saw taken.
- No change to the sample loader, the selector, or the fallback copy —
  the structural project still correctly promises 2 random samples
  (Triaxial CU + Oedometer); with the fix they now actually load, as
  `sample-bh-02-triaxial-cu-2` and `sample-bh-05-oedometer`.

## Verification

- Typecheck: 0 errors (TSC_EXIT:0).
- Build: BUILD_EXIT:0 (~181 s).
- Push: 7f644f34 (2 files: projects.ts + this handover).
- Deploy: buildId jtOMVr3t4ujho_4UkwzvX (flipped ~16:58, from
  g2HyBMgwvhetyjlj8ph9y).
- Live: VERIFIED 2026-12-06 16:58–17:00 (cloud browser as mide,
  buildId jtOMVr3t4ujho_4UkwzvX). "Structural check" from the
  Structural-frame card; empty state quoted the 2-random promise
  (Triaxial CU, Oedometer); "Load sample datasets" loaded exactly those
  2 (Oedometer BH-05 + Triaxial CU BH-02) with the success toast in a
  few seconds — no duplicate-key error, no hang (the first run's 30 s
  silent hang did not recur: transient). Test project deleted after
  (list 7 → 6). The structural question is answered: NO structural
  samples exist, so the fallback loads 2 random geotech samples — and
  the fallback now works for non-admin users too. STRUCTURAL TEST
  CLOSED. (Handover file updated on disk after the push; rides the
  next batch.)

## Note

The first tap's ~30 s silent hang (no toast, 0 results) is still
unexplained — possibly a slow server action rather than the collision
itself. If the re-test loads promptly, treat it as transient; if it
hangs again, it is a second defect to chase.
