-- Register the pavement-design engine modules (v0.1.0 each).
--
-- The pavement batch adds three brand-new compute modules (design
-- traffic, flexible pavement, rigid pavement — all AASHTO 1993).
-- Unlike a version bump, there are no existing rows to update:
-- "Refresh my calculations" refuses a module with no registration at
-- all ("Apply the database registration for <key> v<version> before
-- refreshing it"), so these three refreshes would fail until the rows
-- exist. The auto-publish workflow's recalculate step hits the same
-- check, so this migration must be applied BEFORE the batch's push
-- lands (the workflow runs on the push).
--
-- Idempotent: inserts the three rows, or updates them if they already
-- exist (same ON CONFLICT pattern as 0014_rc_beam_flexure_module.sql).
-- No formula rows are inserted here (formula_id on a step is a nullable
-- FK, so the derivation still records cleanly) — same as the BS 8110
-- registration migration 20261202212800.
--
-- Domain short form follows the existing transportation rows: 'trn'
-- (cf. 0024_vertical_curve_module.sql, 0035_horizontal_curve_module.sql);
-- the engine registers the long form 'transportation' — a pre-existing
-- split kept for consistency.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'transport.pavement_traffic', '0.1.0', 'trn',
    'schemas/transport.pavement_traffic.input.json',
    '["ESAL_day","G","W18","W18_millions"]'::jsonb, 'default'
  ),
  (
    'transport.pavement_flexible', '0.1.0', 'trn',
    'schemas/transport.pavement_flexible.input.json',
    '["Mr","Mr_psi","SN_req","SN_prov","margin","utilisation"]'::jsonb, 'default'
  ),
  (
    'transport.pavement_rigid', '0.1.0', 'trn',
    'schemas/transport.pavement_rigid.input.json',
    '["l","b","sigma_i","sigma_e","sigma_c","sigma_max","SR_i","SR_e","SR_c","utilisation"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
