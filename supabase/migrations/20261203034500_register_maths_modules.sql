-- Register the engineering-maths engine modules (v0.1.0 each).
--
-- The engineering-maths batch adds three brand-new compute modules
-- (beam calculus: load to moment to area, 2×2 linear systems by
-- Cramer's rule and substitution, the beam equation integrated to the
-- deflection — the three hand-verified examples of the
-- engineering-mathematics course, now engine-driven). Unlike a version
-- bump, there are no existing rows to update: "Refresh my calculations"
-- refuses a module with no registration at all ("Apply the database
-- registration for <key> v<version> before refreshing it"), so these
-- three refreshes would fail until the rows exist. The auto-publish
-- workflow's recalculate step hits the same check, so this migration
-- must be applied BEFORE the batch's push lands (the workflow runs on
-- the push).
--
-- Idempotent: inserts the three rows, or updates them if they already
-- exist (same ON CONFLICT pattern as 0014_rc_beam_flexure_module.sql).
-- No formula rows are inserted here (formula_id on a step is a nullable
-- FK, so the derivation still records cleanly) — same as the BS 8110
-- registration migration 20261202212800.
--
-- Domain short form 'math' is NEW (the first mathematics-domain
-- modules; the engine registers the long form 'mathematics'). Parent to
-- confirm at apply time — same caveat as the hydrology batch's 'hyd'.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'math.beam_calculus', '0.1.0', 'math',
    'schemas/math.beam_calculus.input.json',
    '["R_A","R_B","M_max","area_V","area_M","area_trap","area_simpson"]'::jsonb, 'default'
  ),
  (
    'math.linear_system_2x2', '0.1.0', 'math',
    'schemas/math.linear_system_2x2.input.json',
    '["det","x_sol","y_sol"]'::jsonb, 'default'
  ),
  (
    'math.beam_ode', '0.1.0', 'math',
    'schemas/math.beam_ode.input.json',
    '["C1","delta_mid","slope_A"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
