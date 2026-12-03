-- Register the water-supply & drainage engine modules (v0.1.0 each).
--
-- Group 4 of the coverage expansion adds three brand-new compute modules
-- (pump sizing, water demand, sewer design). Unlike a version bump, there
-- are no existing rows to update: "Refresh my calculations" refuses a
-- module with no registration at all ("Apply the database registration for
-- <key> v<version> before refreshing it"), so these three refreshes would
-- fail until the rows exist. The auto-publish workflow's recalculate step
-- hits the same check, so this migration must be applied BEFORE the
-- batch's push lands (the workflow runs on the push).
--
-- Idempotent: inserts the three rows, or updates them if they already
-- exist (same ON CONFLICT pattern as 0014_rc_beam_flexure_module.sql and
-- 20261203113000_register_footing_family_modules.sql). No formula rows are
-- inserted here (formula_id on a step is a nullable FK, so the derivation
-- still records cleanly) — same as the footing-family registration.
--
-- Domain short forms follow the existing rows: 'hyd' for all three
-- hydraulics modules (cf. the Manning / pipe-flow registrations).
--
-- Each module returns the suitability signals the orchestrator needs to
-- re-judge the choice after inputs: pump sizing reports TDH, shaft power
-- and the NPSH margin (NPSHa vs NPSHr); water demand reports the average,
-- peak-day and peak-hour demands and the storage volume; sewer design
-- reports the diameter, the flow depth at the design flow and the velocity
-- against the self-cleansing range.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'hyd.pump_sizing', '0.1.0', 'hyd',
    'schemas/hyd.pump_sizing.input.json',
    '["H","hf","h_minor","V","P_water","P_shaft","NPSHa","NPSH_margin","Re","f"]'::jsonb, 'default'
  ),
  (
    'hyd.water_demand', '0.1.0', 'hyd',
    'schemas/hyd.water_demand.input.json',
    '["ADD_m3d","ADD_Ls","ADD_gross_m3d","peak_day_m3d","peak_day_Ls","peak_hour_m3d","peak_hour_Ls","storage_m3"]'::jsonb, 'default'
  ),
  (
    'hyd.sewer_design', '0.1.0', 'hyd',
    'schemas/hyd.sewer_design.input.json',
    '["D","S","Q","V","Q_full","V_full","y","y_over_D","utilisation"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
