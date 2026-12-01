-- 20261201120001_register_rc_section_module.sql
-- Register the struct.rc_section compute module (one RC section analysed for
-- flexure + shear + axial-moment together, with a combined utilisation
-- verdict) so the RC-section-analysis method can be 'live' (its module_key
-- FKs compute_modules.key) and analyses can record its provenance. Mirrors
-- 20261130211500 (frame).
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so
-- this migration deliberately does NOT touch method_catalog; it only seeds
-- the engine module row. No new formulas: the module composes the three
-- live RC modules (rc_beam_flexure, rc_beam_shear, rc_column) in-process and
-- reuses their worked steps and formula_ids, which their own migrations
-- already registered.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'struct.rc_section', '0.1.0', 'struct',
  'schemas/struct.rc_section.input.json',
  '["verdict","governing_utilisation","flex_M_Rd","shear_V_Rd","col_M_Rd","util_M","util_V","util_NM"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
