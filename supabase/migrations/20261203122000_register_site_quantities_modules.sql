-- Register the site-quantities engine modules (v0.1.0 each).
--
-- Group 2 (everyday site quantities) adds four brand-new compute modules:
-- a bar bending schedule, a concrete mix design, earthwork volumes and a
-- closed-form beam deflection. Unlike a version bump, there are no existing
-- rows to update: "Refresh my calculations" refuses a module with no
-- registration at all ("Apply the database registration for <key>
-- v<version> before refreshing it"), so these four refreshes would fail
-- until the rows exist. The auto-publish workflow's recalculate step hits
-- the same check, so this migration must be applied BEFORE the batch's
-- push lands (the workflow runs on the push).
--
-- Idempotent: inserts the four rows, or updates them if they already
-- exist (same ON CONFLICT pattern as
-- 20261203113000_register_footing_family_modules.sql).
-- No formula rows are inserted here (formula_id on a step is a nullable
-- FK, so the derivation still records cleanly) — same as the BS 8110
-- registration migration 20261202212800.
--
-- Domain short forms follow the existing rows: 'general' for the two
-- general modules, 'materials' for the mix design, 'struct' for the
-- beam deflection (cf. the pad-footing registration).
--
-- Suitability signals the orchestrator needs to re-judge after inputs:
-- BBS — total weight per mark (parameters carry each mark's weight) and
-- the total weight with wastage; mix design — target mean strength f_cr
-- against the specified f'_c and the cement content; earthwork — net
-- cut/fill under each rule (end-area vs prismoidal); beam deflection —
-- maximum deflection, span/deflection ratio and utilisation against the
-- supplied limit.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'general.bar_bending_schedule', '0.1.0', 'general',
    'schemas/general.bar_bending_schedule.input.json',
    '["total_weight_kg","total_weight_with_waste_kg","total_length_m","total_bars","marks_count"]'::jsonb, 'default'
  ),
  (
    'mat.concrete_mix_design', '0.1.0', 'materials',
    'schemas/mat.concrete_mix_design.input.json',
    '["f_cr","cement_kg_m3","water_kg_m3","fine_kg_m3","coarse_kg_m3","total_mass_kg_m3","wc_ratio"]'::jsonb, 'default'
  ),
  (
    'general.earthwork_volumes', '0.1.0', 'general',
    'schemas/general.earthwork_volumes.input.json',
    '["cut_end_area_m3","fill_end_area_m3","net_end_area_m3","cut_prismoidal_m3","fill_prismoidal_m3","net_prismoidal_m3"]'::jsonb, 'default'
  ),
  (
    'struct.beam_deflection', '0.1.0', 'struct',
    'schemas/struct.beam_deflection.input.json',
    '["delta_max_mm","delta_at_load_mm","x_max_m","span_deflection_ratio","delta_allow_mm","utilisation"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
