-- Custom calculations (the eleven, 6 of 11): user-defined formulas the
-- Python engine evaluates (module custom.formula). A definition is named
-- inputs (value + unit), a sequence of steps (each one expression over the
-- inputs and earlier steps, with a declared result unit) and optional
-- boolean checks. The engine evaluates it with a whitelisted AST walker
-- (never eval()) and pint dimensional checking — a formula whose units
-- don't work is refused, not answered wrong.
--
-- The definition jsonb is the engine payload verbatim (title / inputs /
-- steps / checks, the same shape the engine schema validates). Nothing
-- stored here is ever trusted as a result: running a saved calculation
-- re-sends the definition to the engine, and the engine re-validates
-- names, units and dimensions before it runs.
--
-- Workspace-scoped (a formula is reusable across projects, like a project
-- template). Any workspace member reads; any member can create, edit or
-- delete the workspace's formulas; created_by records who authored it.

create table if not exists public.custom_calculations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  definition jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists custom_calculations_unique_name
  on public.custom_calculations (workspace_id, name);
create index if not exists custom_calculations_workspace_idx
  on public.custom_calculations (workspace_id, updated_at desc);

alter table public.custom_calculations enable row level security;

drop policy if exists "custom_calculations: select member" on public.custom_calculations;
create policy "custom_calculations: select member" on public.custom_calculations
  for select to authenticated using (private.is_workspace_member(workspace_id));
drop policy if exists "custom_calculations: insert member" on public.custom_calculations;
create policy "custom_calculations: insert member" on public.custom_calculations
  for insert to authenticated with check (private.is_workspace_member(workspace_id));
drop policy if exists "custom_calculations: update member" on public.custom_calculations;
create policy "custom_calculations: update member" on public.custom_calculations
  for update to authenticated using (private.is_workspace_member(workspace_id));
drop policy if exists "custom_calculations: delete member" on public.custom_calculations;
create policy "custom_calculations: delete member" on public.custom_calculations
  for delete to authenticated using (private.is_workspace_member(workspace_id));

comment on table public.custom_calculations is
  'User-defined formulas (title / inputs / steps / checks) evaluated by the custom.formula engine module. Running one re-sends the definition to the engine; nothing stored is trusted as a result.';
