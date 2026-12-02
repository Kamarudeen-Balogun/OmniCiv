-- Bump the beam solver engine module registration to v0.3.1.
--
-- The engine bumped struct.beam_simply_supported to 0.3.1 (beam-example
-- moduleVersion + engine provenance), but the database registration was
-- still 0.3.0 (seeded in 0006_live_data_schema.sql). "Refresh my
-- calculations" refuses a module whose registered version does not match
-- the engine's, so the Beam analysis refresh failed with "Apply the
-- database registration for struct.beam_simply_supported v0.3.1 before
-- refreshing it" (36 of 37 checked, 2026-12-02).
--
-- Idempotent: only touches the beam row, only when it is not already 0.3.1.

update public.compute_modules
set version = '0.3.1'
where key = 'struct.beam_simply_supported'
  and version <> '0.3.1';
