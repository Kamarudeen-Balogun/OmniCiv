-- Register the strength-of-materials engine modules (v0.1.0 each).
--
-- The strength-of-materials batch adds four brand-new compute modules
-- (axial stress / strain / extension, bending stress by the flexure
-- formula, shear stress in a rectangular beam, torsion of a solid
-- circular shaft — the four hand-verified examples of the
-- strength-of-materials course, now engine-driven). Unlike a version
-- bump, there are no existing rows to update: "Refresh my calculations"
-- refuses a module with no registration at all ("Apply the database
-- registration for <key> v<version> before refreshing it"), so these
-- four refreshes would fail until the rows exist. The auto-publish
-- workflow's recalculate step hits the same check, so this migration
-- must be applied BEFORE the batch's push lands (the workflow runs on
-- the push).
--
-- Idempotent: inserts the four rows, or updates them if they already
-- exist (same ON CONFLICT pattern as 0014_rc_beam_flexure_module.sql).
-- No formula rows are inserted here (formula_id on a step is a nullable
-- FK, so the derivation still records cleanly) — same as the BS 8110
-- registration migration 20261202212800.
--
-- Domain short form follows the existing structural rows: 'struct'
-- (cf. 0006_live_data_schema.sql, 0014_rc_beam_flexure_module.sql,
-- 0028_column_buckling_module.sql); the engine registers the long form
-- 'structural' — a pre-existing split kept for consistency.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'struct.axial_stress', '0.1.0', 'struct',
    'schemas/struct.axial_stress.input.json',
    '["sigma","epsilon","extension"]'::jsonb, 'default'
  ),
  (
    'struct.bending_stress', '0.1.0', 'struct',
    'schemas/struct.bending_stress.input.json',
    '["I","Z","sigma_max_bend"]'::jsonb, 'default'
  ),
  (
    'struct.shear_stress', '0.1.0', 'struct',
    'schemas/struct.shear_stress.input.json',
    '["tau_avg","tau_max"]'::jsonb, 'default'
  ),
  (
    'struct.torsion', '0.1.0', 'struct',
    'schemas/struct.torsion.input.json',
    '["J","tau_max","twist_angle"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
