-- Calculation reports — a user flags a saved calculation as wrong, an admin
-- reviews it (flag/report feature, 2026-12-03).
--
-- A report snapshots the exact calculation for reproducibility: the analysis
-- id + title + slugs (so the admin link survives the analysis being
-- deleted), the module + engine version, the inputs snapshot, and the result
-- line the report is about (key + label, like comments). The reporter picks
-- one reason and may add a note (2000 chars). Reports are private: the
-- reporter sees their own, global admins see all — never public. Reports
-- are never deleted; an admin moves them open -> investigating -> resolved
-- with a resolution note the reporter can read.
--
-- analysis_id carries no foreign key on purpose (mirrors comments'
-- target_id): a report must survive the analysis being deleted, and the
-- title/slug snapshots keep it readable and linkable either way.
-- project_id is a real FK (null only when the project is gone).

create table if not exists public.calculation_reports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid references public.projects (id) on delete cascade,
  analysis_id uuid not null,
  project_slug text,
  analysis_slug text,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (reason in ('wrong_result', 'wrong_formula', 'wrong_units', 'wrong_input', 'other')),
  note text not null default '' check (char_length(note) <= 2000),
  status text not null default 'open' check (status in ('open', 'investigating', 'resolved')),
  result_key text,
  result_label text,
  module_key text not null,
  module_version text,
  engine_version text,
  analysis_title text not null,
  inputs_snapshot jsonb,
  resolution_note text check (resolution_note is null or char_length(resolution_note) <= 2000),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists calculation_reports_analysis_idx
  on public.calculation_reports (analysis_id, created_at);
create index if not exists calculation_reports_reporter_idx
  on public.calculation_reports (reporter_id, created_at);
create index if not exists calculation_reports_status_idx
  on public.calculation_reports (status, created_at);

alter table public.calculation_reports enable row level security;

-- The reporter reads their own reports; a global admin (profiles.
-- role_global = 'admin') reads all of them.
drop policy if exists "calculation_reports: reporter or admin read" on public.calculation_reports;
create policy "calculation_reports: reporter or admin read" on public.calculation_reports
  for select using (
    reporter_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role_global = 'admin'
    )
  );

-- Any workspace member files a report as themselves (mirrors the comments
-- member-insert policy).
drop policy if exists "calculation_reports: member insert" on public.calculation_reports;
create policy "calculation_reports: member insert" on public.calculation_reports
  for insert with check (
    reporter_id = (select auth.uid())
    and exists (
      select 1 from public.memberships m
      where m.workspace_id = calculation_reports.workspace_id
        and m.user_id = (select auth.uid())
    )
  );

-- Only a global admin moves a report's status or writes the resolution
-- note. There is deliberately no DELETE policy: reports are never deleted.
drop policy if exists "calculation_reports: admin update" on public.calculation_reports;
create policy "calculation_reports: admin update" on public.calculation_reports
  for update using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role_global = 'admin'
    )
  ) with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role_global = 'admin'
    )
  );
