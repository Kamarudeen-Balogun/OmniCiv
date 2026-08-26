-- ── OmniCiv 0008: plain (non-partial) unique indexes on slug ──────────────────
-- Why this migration exists:
--   PostgREST's upsert(onConflict:"slug") emits a bare `ON CONFLICT (slug)`.
--   Postgres will only use a UNIQUE index as that conflict arbiter if the index
--   is NOT partial. Migrations 0006/0007 created PARTIAL unique indexes
--   (`... (slug) WHERE slug IS NOT NULL`), which cannot serve as the arbiter, so
--   the guarded idempotent seed's slug-based upserts fail with
--   "there is no unique or exclusion constraint matching the ON CONFLICT".
--
--   A plain unique index on a nullable column is a valid arbiter: in Postgres
--   NULLs are distinct, so many NULL slugs are still allowed. We therefore
--   convert every partial `*_slug_uniq` index to a plain unique index.
--
-- Index-only change — no columns, types, or data are touched.
-- (`materials_slug_key` is already plain; not listed here.)

begin;

drop index if exists public.projects_slug_uniq;
create unique index if not exists projects_slug_uniq on public.projects (slug);

drop index if exists public.datasets_slug_uniq;
create unique index if not exists datasets_slug_uniq on public.datasets (slug);

drop index if exists public.analyses_slug_uniq;
create unique index if not exists analyses_slug_uniq on public.analyses (slug);

drop index if exists public.reports_slug_uniq;
create unique index if not exists reports_slug_uniq on public.reports (slug);

drop index if exists public.learning_paths_slug_uniq;
create unique index if not exists learning_paths_slug_uniq on public.learning_paths (slug);

drop index if exists public.lessons_slug_uniq;
create unique index if not exists lessons_slug_uniq on public.lessons (slug);

drop index if exists public.lesson_blocks_slug_uniq;
create unique index if not exists lesson_blocks_slug_uniq on public.lesson_blocks (slug);

commit;
