-- Register the final two hand-verified-example modules (v0.1.0 each).
--
-- The final hand-verified batch converts the platform's last two
-- hand-verified examples into engine-driven ones: soil phase
-- relationships (porosity, degree of saturation, dry and bulk unit
-- weights from the phase diagram) and the pile group (individual piles
-- versus block failure). After this batch no hand-verified example
-- remains anywhere on the platform. Unlike a version bump, there are no
-- existing rows to update: "Refresh my calculations" refuses a module
-- with no registration at all ("Apply the database registration for
-- <key> v<version> before refreshing it"), so these two refreshes would
-- fail until the rows exist. The auto-publish workflow's recalculate
-- step hits the same check, so this migration must be applied BEFORE
-- the batch's push lands (the workflow runs on the push).
--
-- Idempotent: inserts the two rows, or updates them if they already
-- exist (same ON CONFLICT pattern as 0014_rc_beam_flexure_module.sql).
-- No formula rows are inserted here (formula_id on a step is a nullable
-- FK, so the derivation still records cleanly) — same as the BS 8110
-- registration migration 20261202212800.
--
-- Domain short form 'geotech' follows the existing geotechnical rows
-- (the engine registers the long form 'geotechnical').

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'geotech.phase_relationships', '0.1.0', 'geotech',
    'schemas/geotech.phase_relationships.input.json',
    '["porosity","Sr","gamma_d","gamma"]'::jsonb, 'default'
  ),
  (
    'geotech.pile_group', '0.1.0', 'geotech',
    'schemas/geotech.pile_group.input.json',
    '["block_width","block_length","Qu_ind","Qs_block","Qb_block","Qu_block","Qu_group"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
