-- Register the highway-operations engine modules (v0.1.0 each).
--
-- Group 6 adds three brand-new compute modules (sight distance,
-- highway capacity, signal timing). Unlike a version bump, there are
-- no existing rows to update: "Refresh my calculations" refuses a module
-- with no registration at all ("Apply the database registration for
-- <key> v<version> before refreshing it"), so these three refreshes would
-- fail until the rows exist. The auto-publish workflow's recalculate step
-- hits the same check, so this migration must be applied BEFORE the
-- batch's push lands (the workflow runs on the push).
--
-- Idempotent: inserts the three rows, or updates them if they already
-- exist (same ON CONFLICT pattern as 0014_rc_beam_flexure_module.sql
-- and 20261203113000_register_footing_family_modules.sql).
-- No formula rows are inserted here (formula_id on a step is a nullable
-- FK, so the derivation still records cleanly) — same as the BS 8110
-- registration migration 20261202212800.
--
-- Domain short form follows the existing rows: 'trn' for all three
-- transportation modules (cf. the horizontal/vertical curve
-- registrations).
--
-- Each module returns the suitability signals the orchestrator needs to
-- re-judge after inputs: sight distance carries the required SSD against
-- the provided sight distance (provided_sight_distance is a parameter),
-- capacity carries v/c, density and LOS (LOS is a derived parameter),
-- signal timing carries Y against 1.0 and the pedestrian minimum green
-- against the allocated green.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'trn.sight_distance', '0.1.0', 'trn',
    'schemas/trn.sight_distance.input.json',
    '["d_reaction","d_braking","SSD","DSD","PSD"]'::jsonb, 'default'
  ),
  (
    'trn.highway_capacity', '0.1.0', 'trn',
    'schemas/trn.highway_capacity.input.json',
    '["f_HV","v_p","FFS","capacity_per_lane","capacity_total","vc_ratio","density"]'::jsonb, 'default'
  ),
  (
    'trn.signal_timing', '0.1.0', 'trn',
    'schemas/trn.signal_timing.input.json',
    '["Y","Co","cycle","green_1","green_2","green_3","green_4","delay_1","delay_2","delay_3","delay_4","ped_min_green"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
