-- Register the two-way slab engine module (v0.1.0).
--
-- The two-way slab batch closes the biggest remaining flagged scope item
-- from the BS 8110 design batch ("two-way slab moments scoped OUT"):
-- struct.rc_slab_two_way designs a two-way solid RC slab by the BS 8110-1
-- coefficient tables (Table 3.14 restrained panels, Table 3.13 simply
-- supported, Table 3.15 shear, §3.5.7 deflection). BS 8110 only — EC2 and
-- ACI 318 do not codify two-way moments the same way.
--
-- Unlike a version bump, there is no existing row to update: "Refresh my
-- calculations" refuses a module with no registration at all ("Apply the
-- database registration for <key> v<version> before refreshing it"), so
-- the refresh would fail until the row exists. The auto-publish workflow's
-- recalculate step hits the same check, so this migration must be applied
-- BEFORE the batch's push lands (the workflow runs on the push).
--
-- Idempotent: inserts the row, or updates it if it already exists (same
-- ON CONFLICT pattern as 0014_rc_beam_flexure_module.sql). No formula rows
-- are inserted here (formula_id on a step is a nullable FK, so the
-- derivation still records cleanly) — same as the BS 8110 registration
-- migration 20261202212800.
--
-- Domain short form 'struct' follows the existing rows (the engine
-- registers the long form 'structural').

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'struct.rc_slab_two_way', '0.1.0', 'struct',
    'schemas/struct.rc_slab_two_way.input.json',
    '["M_sx_sup","M_sx_span","M_sy_sup","M_sy_span","A_sx_req","A_sy_req","V_Ed","V_Rd","d_req","utilisation"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
