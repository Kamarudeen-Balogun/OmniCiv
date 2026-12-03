-- Register the BS 8110 design-batch engine modules (v0.1.0 each).
--
-- The design batch adds four brand-new compute modules (pad footing,
-- RC slab, steel beam, pile capacity). Unlike a version bump, there are
-- no existing rows to update: "Refresh my calculations" refuses a module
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
-- Domain short forms follow the existing rows: 'struct' for the three
-- structural modules, 'geotech' for pile capacity (cf. the
-- bearing-capacity registration).

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'struct.pad_footing', '0.1.0', 'struct',
    'schemas/struct.pad_footing.input.json',
    '["B_prov","L_prov","q_applied","M_face","A_s_req","V_Ed","V_Rd","v_Ed_punch","v_Rd_punch","utilisation"]'::jsonb, 'default'
  ),
  (
    'struct.rc_slab', '0.1.0', 'struct',
    'schemas/struct.rc_slab.input.json',
    '["M_Ed","A_s_req","A_s_dist","V_Ed","V_Rd","d_req","v_Ed_punch","v_Rd_punch","utilisation"]'::jsonb, 'default'
  ),
  (
    'struct.steel_beam', '0.1.0', 'struct',
    'schemas/struct.steel_beam.input.json',
    '["M_Ed","V_Ed","M_Rd","M_b_Rd","V_Rd","S_req","I_req","delta","utilisation"]'::jsonb, 'default'
  ),
  (
    'geotech.pile_capacity', '0.1.0', 'geotech',
    'schemas/geotech.pile_capacity.input.json',
    '["L_req","Qs","Qb","Qult","Qall","R_d","utilization","FS_mob","fs","qb","cap_M_face","cap_As_req","cap_V_Ed","cap_V_Rd","cap_v_Ed","cap_v_Rd","cap_utilization"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
