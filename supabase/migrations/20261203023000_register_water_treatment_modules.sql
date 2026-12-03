-- Register the water-treatment engine modules (v0.1.0 each).
--
-- The water-treatment batch adds two brand-new compute modules (rapid sand
-- filtration and chlorination — the two hand-verified examples of the
-- water-treatment course, now engine-driven). Unlike a version bump, there
-- are no existing rows to update: "Refresh my calculations" refuses a
-- module with no registration at all ("Apply the database registration for
-- <key> v<version> before refreshing it"), so these two refreshes would
-- fail until the rows exist. The auto-publish workflow's recalculate step
-- hits the same check, so this migration must be applied BEFORE the
-- batch's push lands (the workflow runs on the push).
--
-- Idempotent: inserts the two rows, or updates them if they already
-- exist (same ON CONFLICT pattern as 0014_rc_beam_flexure_module.sql).
-- No formula rows are inserted here (formula_id on a step is a nullable
-- FK, so the derivation still records cleanly) — same as the BS 8110
-- registration migration 20261202212800.
--
-- Domain short form follows the existing environmental rows: 'env'
-- (cf. 0025_do_sag_module.sql, 0038_sedimentation_module.sql); the
-- engine registers the long form 'environmental' — a pre-existing split
-- kept for consistency.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'env.water_filtration', '0.1.0', 'env',
    'schemas/env.water_filtration.input.json',
    '["Q_m3_h","filter_area","bed_area","area_provided","v_actual","backwash_m3_day","backwash_pct","v_one_out"]'::jsonb, 'default'
  ),
  (
    'env.water_disinfection', '0.1.0', 'env',
    'schemas/env.water_disinfection.input.json',
    '["dose","CT","ct_margin","utilisation","daily_kg"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
