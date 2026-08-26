-- ── OmniCiv 0006: live-data schema completion ───────────────────────
-- Goal: give every hardcoded catalog in apps/web/src/lib/data/* a real
-- home in Postgres so the app reads LIVE data, not fixtures. This is
-- DDL only + a few tiny reference rows (the beam compute module, its
-- formula, and a statics reference standard). Bulk catalog data
-- (materials, method catalog, courses, projects) is loaded idempotently
-- by the guarded dev seed route (/api/dev/seed), which upserts from the
-- same lib/data/* modules.
--
-- Conventions:
--   * New/altered domain tables carry a stable text `slug` (unique) seeded
--     from the app's string id, so the seed can upsert idempotently and the
--     UI can route by slug. The uuid PK stays for FKs.
--   * Reference content (materials library, method catalog) is world-readable
--     under RLS (matching the existing paths/lessons/standards policies);
--     workspace-owned rows are member-scoped. Demo mode uses the service-role
--     client (bypasses RLS); these policies are for when auth returns.
--   * "order", counts and "updated" that the UI shows are DERIVED at read
--     time (count(), relative-time over created_at, sort_order) — not stored
--     as fabricated strings.

begin;

-- ── 1. projects: fields the UI shows (client, location, standards) ───
alter table public.projects
  add column if not exists client     text,
  add column if not exists location   text,
  add column if not exists standards  text[] not null default '{}';

-- Extend status to include the 'draft' state the UI already models.
alter table public.projects drop constraint if exists projects_status_check;
alter table public.projects
  add constraint projects_status_check
  check (status = any (array['active'::text, 'draft'::text, 'archived'::text]));

-- (project.domain is stored in the existing domain_tags text[]; the read
--  layer takes domain_tags[1] as the primary domain.)

-- ── 2. datasets: the standard label the UI shows ────────────────────
-- kind → schema_key (exists); Validated/Pending/Failed → validation_status
-- valid/pending/invalid (exists); rows → row_count (exists).
alter table public.datasets
  add column if not exists standard text;

-- ── 3. learning_paths (courses): catalog metadata + course-level quiz ─
alter table public.learning_paths
  add column if not exists slug       text,
  add column if not exists summary    text,
  add column if not exists icon       text,
  add column if not exists outcomes   text[] not null default '{}',
  add column if not exists pass_pct   int    not null default 70,
  add column if not exists status     text   not null default 'available',
  add column if not exists sort_order int    not null default 0,
  add column if not exists quiz       jsonb  not null default '[]',
  add column if not exists created_at timestamptz not null default now();

alter table public.learning_paths drop constraint if exists learning_paths_status_check;
alter table public.learning_paths
  add constraint learning_paths_status_check
  check (status = any (array['available'::text, 'soon'::text]));

create unique index if not exists learning_paths_slug_uniq
  on public.learning_paths (slug) where slug is not null;

-- ── 4. lessons: minutes, summary, objectives (plural) ───────────────
alter table public.lessons
  add column if not exists slug       text,
  add column if not exists minutes    int,
  add column if not exists summary    text,
  add column if not exists objectives text[] not null default '{}',
  add column if not exists created_at timestamptz not null default now();

create unique index if not exists lessons_slug_uniq
  on public.lessons (slug) where slug is not null;

-- ── 5. lesson_blocks: stable slug so blocks upsert idempotently ─────
alter table public.lesson_blocks
  add column if not exists slug text;

create unique index if not exists lesson_blocks_slug_uniq
  on public.lesson_blocks (slug) where slug is not null;

-- ── 6. materials (new) ──────────────────────────────────────────────
-- Library rows (source='Library') are global reference (workspace_id null,
-- world-readable). Project/Custom rows belong to a workspace.
create table if not exists public.materials (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  workspace_id uuid references public.workspaces(id) on delete cascade,
  key          text not null,
  name         text not null,
  category     text not null check (category = any (array['Soil','Rock','Concrete','Steel','Aggregate'])),
  source       text not null default 'Library' check (source = any (array['Library','Project','Custom'])),
  standard     text,
  summary      text,
  params       jsonb not null default '[]',
  sort_order   int   not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.materials enable row level security;

create policy "materials: read" on public.materials
  for select to authenticated
  using (workspace_id is null or private.is_workspace_member(workspace_id));

create policy "materials: member write" on public.materials
  for all to authenticated
  using (workspace_id is not null and private.is_workspace_member(workspace_id))
  with check (workspace_id is not null and private.is_workspace_member(workspace_id));

-- ── 7. method catalog (new): browsable roadmap of every test/method ──
-- method_domains: the 7 engineering departments.
create table if not exists public.method_domains (
  key        text primary key,
  name       text not null,
  icon       text,
  blurb      text,
  sort_order int not null default 0
);

-- method_catalog: every method/test across departments. status 'live'
-- rows link to a real compute_modules row via module_key.
create table if not exists public.method_catalog (
  id         text primary key,
  domain     text not null references public.method_domains(key) on delete cascade,
  category   text,
  name       text not null,
  abbrev     text,
  standards  text[] not null default '{}',
  summary    text,
  outputs    text[] not null default '{}',
  status     text not null default 'planned' check (status = any (array['live','planned'])),
  module_key text references public.compute_modules(key) on delete set null,
  href       text,
  sort_order int not null default 0
);

alter table public.method_domains  enable row level security;
alter table public.method_catalog  enable row level security;

create policy "method_domains: read" on public.method_domains
  for select to authenticated using (true);
create policy "method_catalog: read" on public.method_catalog
  for select to authenticated using (true);

-- ── 8. course_progress (new): course-level points / attempts / passed ─
-- Per-lesson state stays in public.progress; this rolls up a whole course.
create table if not exists public.course_progress (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles(id) on delete cascade,
  path_id           uuid not null references public.learning_paths(id) on delete cascade,
  best_score_pct    numeric,
  best_points       int not null default 0,
  attempts          int not null default 0,
  passed            boolean not null default false,
  completed_lessons text[] not null default '{}',
  updated_at        timestamptz not null default now(),
  unique (user_id, path_id)
);

alter table public.course_progress enable row level security;

create policy "course_progress: own all" on public.course_progress
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ── 9. reference rows: beam statics module + formula + standard ─────
-- The compute engine already serves struct.beam_simply_supported; register
-- it here so analyses can FK to it and the catalog can flip it to 'live'.
insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'struct.beam_simply_supported', '0.1.0', 'struct',
  'schemas/struct.beam_simply_supported.input.json',
  '["R_A","R_B","M_max","V_max"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- A minimal statics reference standard (mirrors the geo manuals row) so the
-- beam formula and future structural lessons/analyses can cite something.
insert into public.standards (id, family, code, title, edition_year, region, license_note)
values (
  '00000000-0000-0000-0000-0000000000a2', 'manuals', 'OMNICIV-STR-01',
  'Statics of simply supported beams (reference notes)', 2025, 'global',
  'OmniCiv internal reference notes'
)
on conflict (id) do nothing;

insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values (
  'beam_ss_reactions',
  '00000000-0000-0000-0000-0000000000a2',
  'Simply supported beam — reactions and peak internal forces',
  'R_A = \frac{\sum W_i\,(L - a_i)}{L}, \quad R_B = \sum W_i - R_A',
  '{"R_A":"left reaction (kN)","R_B":"right reaction (kN)","M_max":"max bending moment (kN·m)","V_max":"max shear (kN)","L":"span (m)","W_i":"point load i (kN)","a_i":"load position from A (m)"}'::jsonb,
  'struct.beam_simply_supported',
  '0.1.0',
  'Static equilibrium: sum of moments about A gives R_B, vertical equilibrium gives R_A.'
)
on conflict (id) do nothing;

commit;
