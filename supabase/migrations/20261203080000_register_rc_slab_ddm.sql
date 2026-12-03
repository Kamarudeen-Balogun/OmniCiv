-- Register the ACI 318 Direct Design Method two-way slab engine module (v0.1.0).
--
-- struct.rc_slab_ddm designs a two-way flat-plate floor by the ACI 318
-- Direct Design Method (§8.10, ACI 318-19): total static moment
-- M_o = q_u·l2·ln²/8 (§8.10.3.2), longitudinal distribution (§8.10.4),
-- lateral distribution to column/middle strips (§8.10.5/§8.10.6), Whitney
-- flexure steel with the §8.6.1.1 minimum, beam shear (Table 22.5.5.1(c)),
-- punching shear (Table 22.6.5.2) and minimum thickness (Table 8.3.1.1).
-- Flat plate WITHOUT beams, exterior edge WITHOUT edge beam, one direction
-- per run. ACI 318 ONLY — EC2 has no coefficient method for two-way slabs
-- (EN 1992-1-1 Annex I requires a proven analysis) and BS 8110's
-- single-panel coefficient tables live in the sibling
-- struct.rc_slab_two_way.
--
-- Like the two-way registration migration 20261203062000, this must be
-- applied BEFORE the batch's push lands: "Refresh my calculations" refuses
-- a module with no registration at all, and the auto-publish recalculate
-- step hits the same check.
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
    'struct.rc_slab_ddm', '0.1.0', 'struct',
    'schemas/struct.rc_slab_ddm.input.json',
    '["M0","M_ext_neg","M_pos_end","M_int_neg","M_neg_int","M_pos_int","A_s_req","V_Ed","V_Rd","Vp_Ed","Vp_Rd","h_min","utilisation"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
