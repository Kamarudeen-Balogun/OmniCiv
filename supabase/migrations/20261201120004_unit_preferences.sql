-- ── unit_preferences (new): the user's preferred unit system + per-quantity defaults ──
-- Stored on profiles so it travels with the account (not the browser): it
-- decides how headline results and report documents are DISPLAYED (metric or
-- imperial, per quantity kind). It never changes a computation — the engine
-- always runs in its own canonical units, and the worked calculation,
-- parameters and stored records keep those units. Null until the user picks
-- one (Settings); the default is metric, which is the engine's own units, so
-- nothing changes until a choice is made.
-- Values are the shape in lib/units.ts: { system: "metric" | "imperial",
-- overrides: { <kind>: <unit> } }. The CHECK only guards the system field;
-- the per-kind overrides are validated in code (resolveUnitPreferences).
-- No RLS change: the existing "profiles: update self" policy covers this
-- column like full_name and practice_category.

alter table public.profiles
  add column if not exists unit_preferences jsonb;

alter table public.profiles
  drop constraint if exists profiles_unit_preferences_check;

alter table public.profiles
  add constraint profiles_unit_preferences_check
  check (
    unit_preferences is null
    or (
      jsonb_typeof(unit_preferences) = 'object'
      and unit_preferences ->> 'system' in ('metric', 'imperial')
    )
  );

comment on column public.profiles.unit_preferences is
  'Unit preferences picked in Settings ({ system, overrides }); null until chosen, metric by default. Display only — headline results and report documents are re-expressed in these units; the engine and the worked calculation keep their canonical units.';
