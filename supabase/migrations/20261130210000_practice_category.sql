-- ── practice_category (new): the region/standards pack a user picks at join ──
-- Stored on profiles so it travels with the account (not the browser): it
-- decides which methods the catalog highlights first ("Your practice pack").
-- It hides nothing — every method stays reachable — and is null until the
-- user picks one (signup, the dashboard checklist, or Settings).
-- Values are the ids in lib/data/practice-categories.ts. No RLS change: the
-- existing "profiles: update self" policy covers this column like full_name.

alter table public.profiles
  add column if not exists practice_category text;

alter table public.profiles
  drop constraint if exists profiles_practice_category_check;

alter table public.profiles
  add constraint profiles_practice_category_check
  check (practice_category is null or practice_category in ('nigeria', 'eurocode', 'us'));

comment on column public.profiles.practice_category is
  'Practice category (region/standards pack) picked at join; null until chosen. Drives the Methods catalog highlight only — nothing is hidden.';
