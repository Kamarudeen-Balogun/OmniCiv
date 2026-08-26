-- 0020_standards_slug_source.sql
-- Give the reference library a stable URL key (slug) so each standard/textbook
-- opens its own detail page at /knowledge/[slug], and an optional curated
-- source_url override for the rare case where a free, hosted PDF exists and we
-- want to link straight to it. `code` remains the unique natural key; slug is
-- derived from it. Idempotent.

begin;

alter table public.standards add column if not exists slug text;
alter table public.standards add column if not exists source_url text;

-- Backfill slug from code: lowercase, collapse runs of non-alphanumerics to a
-- single hyphen, trim leading/trailing hyphens. e.g.
--   'BS EN 12390-3'          -> 'bs-en-12390-3'
--   'FAA AC 150/5300-13'     -> 'faa-ac-150-5300-13'
--   "Craig's Soil Mechanics" -> 'craig-s-soil-mechanics'
update public.standards
set slug = trim(both '-' from regexp_replace(lower(code), '[^a-z0-9]+', '-', 'g'))
where slug is null or slug = '';

-- Fast slug lookups. Non-unique by design: code is already unique, so this only
-- needs to be an access path, and staying non-unique tolerates any future
-- near-collision rather than failing an insert.
create index if not exists standards_slug_idx on public.standards (slug);

commit;
