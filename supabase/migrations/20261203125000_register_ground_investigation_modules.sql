-- Register the ground-investigation engine modules (v0.1.0 each).
--
-- Group 5 adds three brand-new compute modules (SPT/CPT correlation,
-- permeability, CBR). Unlike a version bump, there are no existing rows
-- to update: "Refresh my calculations" refuses a module with no
-- registration at all ("Apply the database registration for <key>
-- v<version> before refreshing it"), so these three refreshes would
-- fail until the rows exist. The auto-publish workflow's recalculate
-- step hits the same check, so this migration must be applied BEFORE
-- the batch's push lands (the workflow runs on the push).
--
-- Idempotent: inserts the three rows, or updates them if they already
-- exist (same ON CONFLICT pattern as
-- 20261203113000_register_footing_family_modules.sql).
-- No formula rows are inserted here (formula_id on a step is a nullable
-- FK, so the derivation still records cleanly) — same as the BS 8110
-- registration migration 20261202212800.
--
-- Domain short form follows the existing geotech rows: 'geotech'
-- (cf. the compaction registration 0011_compaction_module.sql).
--
-- output_keys list every key the module can return: the SPT/CPT module
-- returns the SPT keys in spt mode and the CPT keys in cpt mode; the
-- permeability module always returns k and k_cm_s; the CBR module
-- returns Mr only when the governing CBR is ≤ 10 (Heukelom & Klomp
-- range) and omits it above that.
--
-- Each module returns the suitability signals the orchestrator needs
-- to re-judge after inputs: the SPT/CPT module returns the corrected
-- (N1)60 against the raw N (and qt against qc, Ic against its zone);
-- the permeability module returns k against the indicative
-- typical-material band; the CBR module returns the governing CBR
-- against the 2.5 mm / 5.0 mm values and the repeat rule.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'geotech.spt_cpt_correlation', '0.1.0', 'geotech',
    'schemas/geotech.spt_cpt_correlation.input.json',
    '["N60","N1_60","phi","Dr","qt","su","Ic"]'::jsonb, 'default'
  ),
  (
    'geotech.permeability', '0.1.0', 'geotech',
    'schemas/geotech.permeability.input.json',
    '["k","k_cm_s"]'::jsonb, 'default'
  ),
  (
    'geotech.cbr', '0.1.0', 'geotech',
    'schemas/geotech.cbr.input.json',
    '["CBR_2_5","CBR_5_0","CBR","Mr"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
