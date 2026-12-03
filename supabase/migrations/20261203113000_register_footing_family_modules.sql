-- Register the footing-family engine modules (v0.1.0 each).
--
-- The footing family adds three brand-new compute modules (strip footing,
-- raft foundation, combined footing). Unlike a version bump, there are
-- no existing rows to update: "Refresh my calculations" refuses a module
-- with no registration at all ("Apply the database registration for
-- <key> v<version> before refreshing it"), so these three refreshes would
-- fail until the rows exist. The auto-publish workflow's recalculate step
-- hits the same check, so this migration must be applied BEFORE the
-- batch's push lands (the workflow runs on the push).
--
-- Idempotent: inserts the three rows, or updates them if they already
-- exist (same ON CONFLICT pattern as 0014_rc_beam_flexure_module.sql).
-- No formula rows are inserted here (formula_id on a step is a nullable
-- FK, so the derivation still records cleanly) — same as the BS 8110
-- registration migration 20261202212800.
--
-- Domain short forms follow the existing rows: 'struct' for all three
-- structural modules (cf. the pad-footing registration).
--
-- Each module supports all three codes (BS 8110 / EC2 / ACI) and returns
-- the suitability signals the orchestrator needs to re-judge the footing
-- choice after inputs: bearing pressure vs allowable (q_applied / q_max
-- against q_allow, which is carried in the parameters), the governing
-- plan size (B_prov / L_prov) and the utilisation.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'struct.strip_footing', '0.1.0', 'struct',
    'schemas/struct.strip_footing.input.json',
    '["B_prov","q_applied","M_face","A_s_req","V_Ed","V_Rd","utilisation"]'::jsonb, 'default'
  ),
  (
    'struct.raft_foundation', '0.1.0', 'struct',
    'schemas/struct.raft_foundation.input.json',
    '["B_prov","L_prov","q_avg","q_max","q_min","M_face","A_s_req","V_Ed","V_Rd","v_Ed_punch","v_Rd_punch","utilisation"]'::jsonb, 'default'
  ),
  (
    'struct.combined_footing', '0.1.0', 'struct',
    'schemas/struct.combined_footing.input.json',
    '["B_prov","L_prov","B1_prov","B2_prov","q_applied","M_max_pos","M_max_neg","A_s_long_req","A_s_trans_req","V_Ed","V_Rd","v_Ed_punch","v_Rd_punch","utilisation"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
