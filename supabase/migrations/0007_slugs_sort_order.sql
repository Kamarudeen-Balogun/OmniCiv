-- ── OmniCiv 0007: stable slugs + explicit sort_order on demo domain tables ──
-- projects / datasets / analyses / reports have uuid PKs but no human key.
-- Give each a stable `slug` (seeded from the app's string id, e.g. "riverside")
-- so:
--   * the guarded seed can upsert idempotently on slug (like materials/courses),
--   * the UI routes by slug (/projects/riverside) instead of a raw uuid, and
--   * cross-references stay legible.
-- `sort_order` makes the UI's curated ordering explicit and honest — we sort by
-- it rather than fabricating timestamps ("updated" is still derived from
-- created_at, which is truthful: right after a seed everything is "just now").

begin;

alter table public.projects
  add column if not exists slug       text,
  add column if not exists sort_order int not null default 0;
create unique index if not exists projects_slug_uniq
  on public.projects (slug) where slug is not null;

alter table public.datasets
  add column if not exists slug       text,
  add column if not exists sort_order int not null default 0;
create unique index if not exists datasets_slug_uniq
  on public.datasets (slug) where slug is not null;

alter table public.analyses
  add column if not exists slug       text,
  add column if not exists sort_order int not null default 0;
create unique index if not exists analyses_slug_uniq
  on public.analyses (slug) where slug is not null;

alter table public.reports
  add column if not exists slug       text,
  add column if not exists sort_order int not null default 0;
create unique index if not exists reports_slug_uniq
  on public.reports (slug) where slug is not null;

commit;
