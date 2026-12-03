-- Register the materials-lab engine modules (v0.1.0 each).
--
-- Group 7 of the coverage expansion adds three brand-new compute modules
-- (aggregate grading, steel tensile test, slump class). Unlike a version
-- bump, there are no existing rows to update: "Refresh my calculations"
-- refuses a module with no registration at all ("Apply the database
-- registration for <key> v<version> before refreshing it"), so these
-- three refreshes would fail until the rows exist. The auto-publish
-- workflow's recalculate step hits the same check, so this migration must
-- be applied BEFORE the batch's push lands (the workflow runs on the push).
--
-- Idempotent: inserts the three rows, or updates them if they already
-- exist (same ON CONFLICT pattern as 0014_rc_beam_flexure_module.sql and
-- 20261203113000_register_footing_family_modules.sql).
-- No formula rows are inserted here (formula_id on a step is a nullable
-- FK, so the derivation still records cleanly) — same as the BS 8110
-- registration migration 20261202212800.
--
-- Domain short form: 'mat' for all three materials modules (cf. the
-- concrete-strength registration).
--
-- Each module returns the suitability signals the orchestrator needs to
-- re-judge the material after inputs: aggregate grading carries the
-- fineness modulus and the worst envelope margin (FM + envelope_margin,
-- with the per-sieve passing in the parameters); steel tensile carries
-- yield / ultimate / elongation against the user-supplied specification
-- minima (f_y, f_u, elongation, with the minima in the parameters); slump
-- carries the reported slump and the consistence class number
-- (slump_reported + class_no, with the class label in the parameters).

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'mat.aggregate_grading', '0.1.0', 'mat',
    'schemas/mat.aggregate_grading.input.json',
    '["total_mass","FM","envelope_margin"]'::jsonb, 'default'
  ),
  (
    'mat.steel_tensile', '0.1.0', 'mat',
    'schemas/mat.steel_tensile.input.json',
    '["area","f_y","f_u","elongation","E","fu_fy_ratio"]'::jsonb, 'default'
  ),
  (
    'mat.slump', '0.1.0', 'mat',
    'schemas/mat.slump.input.json',
    '["slump_measured","slump_reported","class_no"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
