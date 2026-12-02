-- Register the BS 8110 engine module versions.
--
-- The BS 8110 batch bumped five engine modules (flexure 0.2.0 -> 0.3.0,
-- shear/column/section/load-combinations 0.1.0 -> 0.2.0) but shipped no
-- registration migration, so the database still held the old versions.
-- "Refresh my calculations" refuses a module whose registered version does
-- not match the engine's, so those five refreshes failed with "Apply the
-- database registration for struct.<module> v<version> before refreshing
-- it" (32 of 37 checked, 2026-12-02).
--
-- Idempotent: only touches the five rows, only when not already at the
-- target version.

update public.compute_modules
set version = v.version
from (values
  ('struct.load_combinations', '0.2.0'),
  ('struct.rc_section', '0.2.0'),
  ('struct.rc_beam_flexure', '0.3.0'),
  ('struct.rc_beam_shear', '0.2.0'),
  ('struct.rc_column', '0.2.0')
) as v(key, version)
where compute_modules.key = v.key
  and compute_modules.version <> v.version;
