-- Analysis input templates (the eleven, 4 of 11): named, reusable input
-- sets per project + method, saved from a computed analysis and applied
-- back into the wizard. Duplicate is the same mechanism one-off: an
-- analysis's stored input_payload refilled into the wizard, never a
-- server-side copy — re-running identical inputs in the same project would
-- replace the original row (persistAnalysis is idempotent on the slug), so
-- a duplicate always goes through the wizard, where the user reviews, tweaks
-- or picks another project, and the engine re-runs on save.
--
-- Templates are immutable: save new / delete; no edit. A template stores the
-- engine input payload verbatim (the same jsonb the analyses row stores), so
-- applying it is a pure refill — the engine re-runs when the new analysis is
-- saved, and nothing stored is ever trusted as a result.
--
-- Access mirrors datasets: anyone with project access reads; only editors
-- save/delete. One name per (project, method) — the save reports a friendly
-- duplicate-name error instead of a raw constraint violation.

create table if not exists public.analysis_input_templates (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  method_key text not null,
  input_payload jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists analysis_input_templates_unique_name
  on public.analysis_input_templates (project_id, method_key, name);
create index if not exists analysis_input_templates_picker_idx
  on public.analysis_input_templates (project_id, method_key, created_at desc);

alter table public.analysis_input_templates enable row level security;

drop policy if exists "analysis_input_templates: select access" on public.analysis_input_templates;
create policy "analysis_input_templates: select access" on public.analysis_input_templates
  for select to authenticated using (private.can_access_project(project_id));
drop policy if exists "analysis_input_templates: insert edit" on public.analysis_input_templates;
create policy "analysis_input_templates: insert edit" on public.analysis_input_templates
  for insert to authenticated with check (private.can_edit_project(project_id));
drop policy if exists "analysis_input_templates: delete edit" on public.analysis_input_templates;
create policy "analysis_input_templates: delete edit" on public.analysis_input_templates
  for delete to authenticated using (private.can_edit_project(project_id));

comment on table public.analysis_input_templates is
  'Named input sets saved from a computed analysis (one per project + method + name). Applying one refills the new-analysis wizard; the engine always re-runs on save.';
