-- Register the structural-safety engine modules (v0.1.0 each).
--
-- Group 3 of the coverage expansion adds three brand-new compute modules
-- (wind load, seismic base shear, steel column to BS 5950-1). Unlike a
-- version bump, there are no existing rows to update: "Refresh my
-- calculations" refuses a module with no registration at all ("Apply the
-- database registration for <key> v<version> before refreshing it"), so
-- these three refreshes would fail until the rows exist. The auto-publish
-- workflow's recalculate step hits the same check, so this migration must
-- be applied BEFORE the batch's push lands (the workflow runs on the push).
--
-- Idempotent: inserts the three rows, or updates them if they already
-- exist (same ON CONFLICT pattern as 0014_rc_beam_flexure_module.sql).
-- No formula rows are inserted here (formula_id on a step is a nullable
-- FK, so the derivation still records cleanly) — same as the BS 8110
-- registration migration 20261202212800 and the footing-family migration
-- 20261203113000.
--
-- Domain short forms follow the existing rows: 'struct' for all three
-- structural modules (cf. the pad-footing registration).
--
-- Each module returns the suitability signals the orchestrator needs to
-- re-judge after inputs: wind load returns the reference pressure and
-- the total force (q_ref / F_wind); seismic base shear returns the
-- response coefficient and the base shear (Cs / V_base, Sd / F_b);
-- steel column returns the resistance and the utilisation
-- (P_c / utilisation, with the governing axis named in the parameters).

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'struct.wind_load', '0.1.0', 'struct',
    'schemas/struct.wind_load.input.json',
    '["q_ref","exposure_factor","p_windward","p_leeward","F_wind","F_external"]'::jsonb, 'default'
  ),
  (
    'struct.seismic_base_shear', '0.1.0', 'struct',
    'schemas/struct.seismic_base_shear.input.json',
    '["SDS","SD1","T","Cs","V_base","Sd","lambda","F_b"]'::jsonb, 'default'
  ),
  (
    'struct.steel_column', '0.1.0', 'struct',
    'schemas/struct.steel_column.input.json',
    '["P_c","p_c","lambda","lambda_x","lambda_y","utilisation"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
