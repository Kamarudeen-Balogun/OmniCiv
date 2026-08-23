-- ── OmniCiv initial schema ───────────────────────────────────────
-- Conceptual model in docs/DATA_MODEL.md. This is a starting migration;
-- refine constraints, RLS policies, and indexes as features land.

create extension if not exists vector;      -- pgvector for RAG
create extension if not exists "pgcrypto";  -- gen_random_uuid()

-- ── Identity & workspaces ────────────────────────────────────────
create table profiles (
  id           uuid primary key,             -- = auth.users.id
  full_name    text,
  role_global  text not null default 'engineer'
                 check (role_global in ('student','engineer','educator','admin')),
  locale       text default 'en',
  created_at   timestamptz not null default now()
);

create table workspaces (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  type       text not null default 'personal' check (type in ('personal','team','edu')),
  owner_id   uuid not null references profiles(id),
  branding   jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table memberships (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id      uuid not null references profiles(id) on delete cascade,
  role         text not null default 'engineer'
                 check (role in ('owner','admin','engineer','reviewer','educator','student','viewer')),
  created_at   timestamptz not null default now(),
  unique (workspace_id, user_id)
);

-- ── Projects, data, analyses ─────────────────────────────────────
create table projects (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name         text not null,
  description  text,
  domain_tags  text[] default '{}',
  status       text not null default 'active' check (status in ('active','archived')),
  created_by   uuid references profiles(id),
  created_at   timestamptz not null default now()
);

create table datasets (
  id                uuid primary key default gen_random_uuid(),
  project_id        uuid not null references projects(id) on delete cascade,
  name              text not null,
  source            text not null default 'upload' check (source in ('upload','webhook','manual')),
  storage_path      text,
  schema_key        text,
  validation_status text not null default 'pending'
                      check (validation_status in ('pending','valid','invalid')),
  validation_report jsonb,
  row_count         int,
  created_by        uuid references profiles(id),
  created_at        timestamptz not null default now()
);

-- ── Standards, formulas, modules (multi-standard, divided) ───────
create table standards (
  id           uuid primary key default gen_random_uuid(),
  family       text not null,   -- eurocode | bs | aci | astm | aashto | is | local_africa | manuals
  code         text not null,   -- e.g. "BS 1377-8"
  title        text,
  edition_year int,
  region       text,
  license_note text
);

create table standard_clauses (
  id          uuid primary key default gen_random_uuid(),
  standard_id uuid not null references standards(id) on delete cascade,
  clause_ref  text,
  page        int,
  heading     text,
  text        text,
  domain      text
);

create table compute_modules (
  key             text primary key,          -- e.g. "geotech.triaxial"
  version         text not null,
  domain          text not null,
  input_schema_ref text,
  output_keys     jsonb default '[]'::jsonb,
  sandbox_profile text default 'default'
);

create table formulas (
  id            text primary key,            -- e.g. "mohr_coulomb_shear"
  standard_id   uuid references standards(id),
  clause_id     uuid references standard_clauses(id),
  name          text not null,
  latex         text,
  variables     jsonb,
  module_key    text references compute_modules(key),  -- implemented_by
  version       text,
  notes         text
);

create table analyses (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references projects(id) on delete cascade,
  dataset_id    uuid references datasets(id),
  domain        text not null,
  method_key    text not null references compute_modules(key),
  standard_id   uuid references standards(id),
  input_payload jsonb not null,
  status        text not null default 'queued'
                  check (status in ('queued','running','complete','failed')),
  engine_version text,
  created_by    uuid references profiles(id),
  created_at    timestamptz not null default now(),
  completed_at  timestamptz
);

create table analysis_results (
  id             uuid primary key default gen_random_uuid(),
  analysis_id    uuid not null references analyses(id) on delete cascade,
  key            text not null,
  value          numeric,
  unit           text,
  computed       boolean not null default true,
  classification text not null default 'result'
                   check (classification in ('result','assumption','limitation')),
  display_order  int default 0
);

create table provenance_records (
  id                uuid primary key default gen_random_uuid(),
  result_id         uuid references analysis_results(id) on delete cascade,
  analysis_id       uuid references analyses(id) on delete cascade,
  input_hash        text not null,
  formula_id        text references formulas(id),
  module_key        text,
  module_version    text,
  standard_citation text,
  engine_version    text,
  created_at        timestamptz not null default now()
);

-- The viewable Worked Calculation: step-by-step derivation per result.
create table calculation_steps (
  id          uuid primary key default gen_random_uuid(),
  result_id   uuid not null references analysis_results(id) on delete cascade,
  "order"     int not null,
  label       text not null,
  expression  text,          -- symbolic (LaTeX)
  substituted text,          -- with values + units
  value       numeric,
  unit        text,
  formula_id  text references formulas(id),
  note        text
);

create table plots (
  id           uuid primary key default gen_random_uuid(),
  analysis_id  uuid not null references analyses(id) on delete cascade,
  kind         text,
  storage_path text,
  spec         jsonb,
  created_at   timestamptz not null default now()
);

-- ── Reports ──────────────────────────────────────────────────────
create table reports (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references projects(id) on delete cascade,
  title        text not null,
  status       text not null default 'draft'
                 check (status in ('draft','in_review','approved','sealed')),
  template_key text,
  created_by   uuid references profiles(id),
  reviewed_by  uuid references profiles(id),
  approved_by  uuid references profiles(id),
  sealed_at    timestamptz,
  created_at   timestamptz not null default now()
);

create table report_sections (
  id         uuid primary key default gen_random_uuid(),
  report_id  uuid not null references reports(id) on delete cascade,
  "order"    int not null,
  kind       text not null,   -- narrative | result_block | plot | citation | assumptions | audit_trail
  content    jsonb not null default '{}'::jsonb
);

-- ── Learning layer ───────────────────────────────────────────────
create table learning_paths (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  domain       text,
  level        text check (level in ('intro','core','advanced')),
  workspace_id uuid references workspaces(id),
  created_by   uuid references profiles(id)
);

create table lessons (
  id          uuid primary key default gen_random_uuid(),
  path_id     uuid references learning_paths(id) on delete cascade,
  "order"     int,
  title       text not null,
  objective   text,
  domain      text,
  standard_id uuid references standards(id)
);

create table lesson_blocks (
  id        uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references lessons(id) on delete cascade,
  "order"   int,
  kind      text not null,   -- concept | formula | citation | sandbox | checkpoint
  content   jsonb not null default '{}'::jsonb
);

create table progress (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles(id) on delete cascade,
  lesson_id  uuid not null references lessons(id) on delete cascade,
  status     text not null default 'not_started'
               check (status in ('not_started','in_progress','complete')),
  score      numeric,
  updated_at timestamptz not null default now(),
  unique (user_id, lesson_id)
);

-- ── RAG chunks (divided by standard × domain) ────────────────────
create table knowledge_chunks (
  id          uuid primary key default gen_random_uuid(),
  source_type text not null,  -- clause | lesson | manual
  source_id   uuid,
  standard_id uuid references standards(id),
  domain      text,
  content     text not null,
  embedding   vector(1536),
  metadata    jsonb default '{}'::jsonb
);

-- ── Audit (append-only) ──────────────────────────────────────────
create table audit_log (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid references workspaces(id),
  actor_id     uuid references profiles(id),
  action       text not null,
  target_type  text,
  target_id    uuid,
  before       jsonb,
  after        jsonb,
  created_at   timestamptz not null default now()
);

-- ── Indexes ──────────────────────────────────────────────────────
create index idx_analyses_project_status on analyses (project_id, status);
create index idx_results_analysis on analysis_results (analysis_id);
create index idx_steps_result on calculation_steps (result_id, "order");
create index idx_audit_ws_time on audit_log (workspace_id, created_at);
create index idx_chunks_std_domain on knowledge_chunks (standard_id, domain);
-- Vector index (tune lists/params for data size):
create index idx_chunks_embedding on knowledge_chunks
  using ivfflat (embedding vector_cosine_ops) with (lists = 100);

-- TODO: enable Row-Level Security and add policies (docs/DATA_MODEL.md §9).
