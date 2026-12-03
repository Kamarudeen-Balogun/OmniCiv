-- Register the steel-design engine modules (v0.1.0 each).
--
-- The steel-design batch converts the course's two hand-verified
-- examples into engine-driven ones: the tension member (flat bar,
-- gross vs net section) and the bolted connection (shear against
-- bearing, checked against the member). Unlike a version bump, there
-- are no existing rows to update: "Refresh my calculations" refuses a
-- module with no registration at all ("Apply the database registration
-- for <key> v<version> before refreshing it"), so these two refreshes
-- would fail until the rows exist. The auto-publish workflow's
-- recalculate step hits the same check, so this migration must be
-- applied BEFORE the batch's push lands (the workflow runs on the
-- push).
--
-- Idempotent: inserts the two rows, or updates them if they already
-- exist (same ON CONFLICT pattern as 0014_rc_beam_flexure_module.sql).
-- No formula rows are inserted here (formula_id on a step is a nullable
-- FK, so the derivation still records cleanly) — same as the BS 8110
-- registration migration 20261202212800.
--
-- Domain short form 'struct' follows the existing rows (the engine
-- registers the long form 'structural').

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'struct.steel_tension', '0.1.0', 'struct',
    'schemas/struct.steel_tension.input.json',
    '["A_gross","A_net","A_eff","N_pl_Rd","N_u_Rd","N_t_Rd"]'::jsonb, 'default'
  ),
  (
    'struct.steel_bolted_connection', '0.1.0', 'struct',
    'schemas/struct.steel_bolted_connection.input.json',
    '["F_v_Rd","F_b_Rd","F_Rd"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
