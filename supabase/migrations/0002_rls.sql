-- ── OmniCiv RLS, helpers & auto-provisioning ─────────────────────
-- Fulfils the RLS TODO from 0001_init.sql (docs/DATA_MODEL.md §9).
--
-- Design notes:
--  • Membership/ownership checks go through SECURITY DEFINER helpers so
--    they bypass RLS internally — this is what prevents the classic
--    "policy on A queries B whose policy queries A" infinite recursion.
--  • Reference tables (standards, formulas, modules, learning content,
--    knowledge chunks) are readable by any authenticated user; writes
--    have no policy, so only the service_role (which bypasses RLS) can
--    write them via server-side ingestion.
--  • auth.uid() is wrapped as (select auth.uid()) in policy bodies so
--    Postgres caches it once per query (Supabase performance guidance).

-- ═══════════════════════════════════════════════════════════════
--  1. Helper functions (SECURITY DEFINER — run with owner rights)
-- ═══════════════════════════════════════════════════════════════

create or replace function public.is_workspace_member(ws uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.memberships m
    where m.workspace_id = ws and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_workspace_admin(ws uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.memberships m
    where m.workspace_id = ws
      and m.user_id = (select auth.uid())
      and m.role in ('owner','admin')
  );
$$;

create or replace function public.shares_workspace_with(other uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1
    from public.memberships m1
    join public.memberships m2 on m1.workspace_id = m2.workspace_id
    where m1.user_id = (select auth.uid()) and m2.user_id = other
  );
$$;

create or replace function public.can_access_project(p uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.projects pr
    join public.memberships m on m.workspace_id = pr.workspace_id
    where pr.id = p and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.can_access_analysis(a uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.analyses an
    join public.projects pr on pr.id = an.project_id
    join public.memberships m on m.workspace_id = pr.workspace_id
    where an.id = a and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.can_access_result(r uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.analysis_results ar
    join public.analyses an on an.id = ar.analysis_id
    join public.projects pr on pr.id = an.project_id
    join public.memberships m on m.workspace_id = pr.workspace_id
    where ar.id = r and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.can_access_report(rep uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.reports r
    join public.projects pr on pr.id = r.project_id
    join public.memberships m on m.workspace_id = pr.workspace_id
    where r.id = rep and m.user_id = (select auth.uid())
  );
$$;

-- ═══════════════════════════════════════════════════════════════
--  2. Auto-provisioning triggers
-- ═══════════════════════════════════════════════════════════════

-- Create a profile row automatically when an auth user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Give the workspace creator an 'owner' membership immediately, so the
-- membership-based SELECT policy can see the row they just inserted.
create or replace function public.handle_new_workspace()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.memberships (workspace_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (workspace_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_workspace_created on public.workspaces;
create trigger on_workspace_created
  after insert on public.workspaces
  for each row execute function public.handle_new_workspace();

-- ═══════════════════════════════════════════════════════════════
--  3. Enable RLS on every public table
-- ═══════════════════════════════════════════════════════════════
alter table public.profiles           enable row level security;
alter table public.workspaces          enable row level security;
alter table public.memberships         enable row level security;
alter table public.projects            enable row level security;
alter table public.datasets            enable row level security;
alter table public.standards           enable row level security;
alter table public.standard_clauses    enable row level security;
alter table public.compute_modules     enable row level security;
alter table public.formulas            enable row level security;
alter table public.analyses            enable row level security;
alter table public.analysis_results    enable row level security;
alter table public.provenance_records  enable row level security;
alter table public.calculation_steps   enable row level security;
alter table public.plots               enable row level security;
alter table public.reports             enable row level security;
alter table public.report_sections     enable row level security;
alter table public.learning_paths      enable row level security;
alter table public.lessons             enable row level security;
alter table public.lesson_blocks       enable row level security;
alter table public.progress            enable row level security;
alter table public.knowledge_chunks    enable row level security;
alter table public.audit_log           enable row level security;

-- ═══════════════════════════════════════════════════════════════
--  4. Policies
-- ═══════════════════════════════════════════════════════════════

-- ── profiles: own row, plus co-members (so names render) ──────────
create policy "profiles: select self or co-member" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.shares_workspace_with(id));
create policy "profiles: insert self" on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()));
create policy "profiles: update self" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ── workspaces ────────────────────────────────────────────────────
create policy "workspaces: select member" on public.workspaces
  for select to authenticated
  using (public.is_workspace_member(id));
create policy "workspaces: insert own" on public.workspaces
  for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "workspaces: update admin" on public.workspaces
  for update to authenticated
  using (public.is_workspace_admin(id))
  with check (public.is_workspace_admin(id));
create policy "workspaces: delete owner" on public.workspaces
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- ── memberships ───────────────────────────────────────────────────
create policy "memberships: select member" on public.memberships
  for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy "memberships: admin write" on public.memberships
  for insert to authenticated
  with check (public.is_workspace_admin(workspace_id));
create policy "memberships: admin update" on public.memberships
  for update to authenticated
  using (public.is_workspace_admin(workspace_id))
  with check (public.is_workspace_admin(workspace_id));
create policy "memberships: admin delete" on public.memberships
  for delete to authenticated
  using (public.is_workspace_admin(workspace_id));

-- ── projects (workspace members have full access) ─────────────────
create policy "projects: member all" on public.projects
  for all to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

-- ── datasets / analyses / reports (project-scoped) ────────────────
create policy "datasets: project access" on public.datasets
  for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

create policy "analyses: project access" on public.analyses
  for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

create policy "reports: project access" on public.reports
  for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

-- ── analysis children (analysis-scoped) ───────────────────────────
create policy "results: analysis access" on public.analysis_results
  for all to authenticated
  using (public.can_access_analysis(analysis_id))
  with check (public.can_access_analysis(analysis_id));

create policy "plots: analysis access" on public.plots
  for all to authenticated
  using (public.can_access_analysis(analysis_id))
  with check (public.can_access_analysis(analysis_id));

create policy "provenance: analysis access" on public.provenance_records
  for all to authenticated
  using (public.can_access_analysis(analysis_id))
  with check (public.can_access_analysis(analysis_id));

create policy "steps: result access" on public.calculation_steps
  for all to authenticated
  using (public.can_access_result(result_id))
  with check (public.can_access_result(result_id));

create policy "report_sections: report access" on public.report_sections
  for all to authenticated
  using (public.can_access_report(report_id))
  with check (public.can_access_report(report_id));

-- ── progress: strictly per-user ───────────────────────────────────
create policy "progress: own all" on public.progress
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ── audit_log: workspace members read; writes via service_role ────
create policy "audit: member read" on public.audit_log
  for select to authenticated
  using (workspace_id is not null and public.is_workspace_member(workspace_id));

-- ── Reference / catalog tables: read for all authenticated ─────────
-- (No write policies → only the service_role can ingest/update them.)
create policy "standards: read" on public.standards
  for select to authenticated using (true);
create policy "clauses: read" on public.standard_clauses
  for select to authenticated using (true);
create policy "modules: read" on public.compute_modules
  for select to authenticated using (true);
create policy "formulas: read" on public.formulas
  for select to authenticated using (true);
create policy "chunks: read" on public.knowledge_chunks
  for select to authenticated using (true);

-- ── Learning content: read for all authenticated ──────────────────
create policy "paths: read" on public.learning_paths
  for select to authenticated using (true);
create policy "lessons: read" on public.lessons
  for select to authenticated using (true);
create policy "lesson_blocks: read" on public.lesson_blocks
  for select to authenticated using (true);