-- Lesson ↔ knowledge-base link: one row per (lesson, reference) pair.
--
-- The knowledge base is the textbook: when a lesson is assigned in a class,
-- the student viewing the lesson should see the reference entries that cover
-- the same topic. The mapping is authored in
-- `apps/web/src/lib/data/lesson-references.ts` and seeded into this table by
-- `syncReferenceCatalog` on Publish (the same step that seeds `lessons` and
-- `standards`); the lesson page reads it back from here, and the reference
-- detail page reads its lessons from here too (replacing the never-populated
-- `lessons.standard_id` link — that column stays, unused, for now).
--
-- No write policy: like the other reference tables, only the service_role
-- (the seed) writes here. Any authenticated user may read, matching the
-- `lessons` / `standards` read policies.
--
-- Parent applies this migration BEFORE the lesson-knowledge-base push
-- deploys: the lesson page queries this table, and the detail page joins
-- through it. The auto-publish workflow's Publish step then fills the rows;
-- until it runs, the table exists but is empty and the lesson section
-- simply does not render (no error).

create table if not exists public.lesson_references (
  lesson_id   uuid not null references public.lessons(id) on delete cascade,
  standard_id uuid not null references public.standards(id) on delete cascade,
  sort_order  int not null default 0,
  primary key (lesson_id, standard_id)
);

create index if not exists lesson_references_standard_idx
  on public.lesson_references (standard_id);

alter table public.lesson_references enable row level security;

drop policy if exists "lesson_references: read" on public.lesson_references;
create policy "lesson_references: read" on public.lesson_references
  for select to authenticated using (true);

comment on table public.lesson_references is
  'Lesson → knowledge-base mapping (one row per lesson × reference, ordered by sort_order). Authored in lib/data/lesson-references.ts, seeded by syncReferenceCatalog on Publish.';
