-- Register struct.rc_column v0.3.0 (column biaxial-bending batch).
--
-- The biaxial batch adds a new solve_for="biaxial" mode to struct.rc_column
-- (BS 8110-1 §3.8.4.5 equivalent-moment check, rectangular sections only)
-- and bumps the module version 0.2.0 -> 0.3.0. No computed value changes on
-- existing inputs (all 25 pre-existing engine tests still pass), but a new
-- solve mode is a new computation path, so the version bump follows the
-- repo's convention and the provenance pinned on every biaxial result is
-- the new version.
--
-- "Refresh my calculations" refuses a module whose registered version does
-- not match the engine's (see 20261202212800_register_bs8110_engine_versions.sql:
-- the BS 8110 batch shipped no registration migration and 32 of 37 refreshes
-- failed until one was applied). This migration must be applied BEFORE the
-- batch's push lands — the auto-publish workflow's recalculate step hits the
-- same check, and the workflow runs on the push.
--
-- Idempotent: inserts the row, or updates version + output_keys if it
-- already exists (same ON CONFLICT pattern as
-- 20261203062000_register_slab_two_way.sql). output_keys gains the five new
-- biaxial result keys (M_eq, M_Rx, M_Ry, beta_biaxial, c_y). No formula
-- rows are inserted here (formula_id on a step is a nullable FK, so the
-- derivation still records cleanly) — same as the BS 8110 registration
-- migration 20261202212800.
--
-- Domain short form 'struct' follows the existing rows (the engine
-- registers the long form 'structural').

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values
  (
    'struct.rc_column', '0.3.0', 'struct',
    'schemas/struct.rc_column.input.json',
    '["M_Rd","N_Ed","c","e","N_0","N_bal","M_bal","M_0","N_t","phi","utilization","M_eq","M_Rx","M_Ry","beta_biaxial","c_y"]'::jsonb, 'default'
  )
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

commit;
