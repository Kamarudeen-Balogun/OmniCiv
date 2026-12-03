-- Register the hydrology engine modules (v0.1.0 each).
--
-- The hydrology batch adds four brand-new compute modules (rational
-- method + Kirpich Tc, triangular hydrograph, Gumbel flood frequency,
-- Φ-index losses — the four hand-verified examples of the hydrology
-- course, now engine-driven). Unlike a version bump, there are no
-- existing rows to update: "Refresh my calculations" refuses a module
-- with no registration at all ("Apply the database registration for
-- <key> v<version> before refreshing it"), so these four refreshes would
-- fail until the rows exist. The auto-publish workflow's recalculate step
-- hits the same check, so this migration must be applied BEFORE the
-- batch's push lands (the workflow runs on the push).
--
-- Idempotent: inserts the four rows, or updates them if they already
-- exist (same ON CONFLICT pattern as 0014_rc_beam_flexure_module.sql).
-- No formula rows are inserted here (formula_id on a step is a nullable
-- FK, so the derivation still records cleanly) — same as the BS 8110
-- registration migration 20261202212800.
--
-- Domain short form follows the existing hydraulics rows: 'hyd'
-- (cf. 0015_manning_open_channel_module.sql); the engine registers the
-- long form 'hydraulics' — a pre-existing split kept for consistency.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'hyd.rational_runoff', '0.1.0', 'hyd',
    'schemas/hyd.rational_runoff.input.json',
    '["Tc","Qp","q"]'::jsonb, 'default'
  ),
  (
    'hyd.unit_hydrograph', '0.1.0', 'hyd',
    'schemas/hyd.unit_hydrograph.input.json',
    '["Pe","runoff_volume","Qp","Qavg"]'::jsonb, 'default'
  ),
  (
    'hyd.flood_frequency', '0.1.0', 'hyd',
    'schemas/hyd.flood_frequency.input.json',
    '["beta","gumbel_location","y_T","Q_T"]'::jsonb, 'default'
  ),
  (
    'hyd.infiltration', '0.1.0', 'hyd',
    'schemas/hyd.infiltration.input.json',
    '["losses","phi_index"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
