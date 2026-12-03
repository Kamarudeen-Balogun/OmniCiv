-- Register the fluid-mechanics engine modules (v0.1.0 each).
--
-- The fluid-mechanics batch converts the course's two hand-verified
-- examples into engine-driven ones: hydrostatic pressure and the force
-- on a vertical gate (p = ρgh, F = p_c·A), and the Venturi meter
-- (continuity through the contraction, Bernoulli for the pressure
-- drop). Unlike a version bump, there are no existing rows to update:
-- "Refresh my calculations" refuses a module with no registration at
-- all ("Apply the database registration for <key> v<version> before
-- refreshing it"), so these two refreshes would fail until the rows
-- exist. The auto-publish workflow's recalculate step hits the same
-- check, so this migration must be applied BEFORE the batch's push
-- lands (the workflow runs on the push).
--
-- Idempotent: inserts the two rows, or updates them if they already
-- exist (same ON CONFLICT pattern as 0014_rc_beam_flexure_module.sql).
-- No formula rows are inserted here (formula_id on a step is a nullable
-- FK, so the derivation still records cleanly) — same as the BS 8110
-- registration migration 20261202212800.
--
-- Domain short form 'hyd' follows the existing hydrology rows (the
-- engine registers the long form 'hydraulics').

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'hyd.hydrostatic_pressure', '0.1.0', 'hyd',
    'schemas/hyd.hydrostatic_pressure.input.json',
    '["p_gauge","p_centroid","F","p_abs","head"]'::jsonb, 'default'
  ),
  (
    'hyd.venturi_meter', '0.1.0', 'hyd',
    'schemas/hyd.venturi_meter.input.json',
    '["V1","V2","dp","dh"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
