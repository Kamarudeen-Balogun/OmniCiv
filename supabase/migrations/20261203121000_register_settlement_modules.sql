-- Register the geotech.settlement compute module (immediate elastic settlement
-- of a shallow footing by Boussinesq theory, Schmertmann (1970) settlement for
-- sands, and the total — immediate plus a supplied primary consolidation
-- settlement — checked against an allowable settlement) so the settlement
-- method can go 'live' (its module_key FKs compute_modules.key) and analyses
-- can record its provenance. Mirrors 0032_bearing_capacity_module.sql — the
-- geotech sibling. Idempotent.
--
-- ONE row only: geotech.bearing_capacity is already registered
-- (0032_bearing_capacity_module.sql) and geotech.consolidation is already
-- registered (0036_consolidation_module.sql) — neither is re-registered here.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so
-- this migration deliberately does NOT touch method_catalog; it only seeds the
-- engine module row. The DB registry uses the short domain 'geotech' (matching
-- the sibling geotech modules); the engine registers the long form
-- 'geotechnical' — a pre-existing split kept intact here.
--
-- No formula rows are inserted here (formula_id on a step is a nullable FK,
-- so the derivation still records cleanly) — same as the BS 8110 registration
-- migration 20261202212800 and the footing-family migration
-- 20261203113000. The framing standards are BS 8004:2015 (Code of practice
-- for foundations) and BS EN 1997-1 §6.4 (settlement analysis at the
-- serviceability limit state); the methods are elastic theory (Boussinesq /
-- Steinbrenner) and Schmertmann (1970) — no clause number is claimed for
-- either method or for the 25 mm assumed-default allowable.
--
-- The module returns the suitability signals the orchestrator needs to
-- re-judge the footing choice after inputs: the total settlement against the
-- allowable (S_total_mm / utilisation), the immediate settlement S_i_mm, and
-- the supplied consolidation settlement S_c_mm when one was given.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'geotech.settlement', '0.1.0', 'geotech',
  'schemas/geotech.settlement.input.json',
  '["S_i_mm","S_c_mm","S_total_mm","utilisation","I_factor","I_zp","C1","C2","z_inf_m","sum_Iz_E_dz"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
