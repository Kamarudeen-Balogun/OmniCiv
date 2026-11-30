-- ── Report sign-off timestamps + analysis version history ─────────────
-- Report verify + sign-off + version history (2026-11-30).
--
-- reports gains reviewed_at / approved_at so the sign-off block in the
-- formal export can show WHO signed each step and WHEN (reviewed_by /
-- approved_by already existed; only the timestamps were missing). Code
-- degrades gracefully until this is applied: the sign-off card shows names
-- without dates, and the audit log still carries the exact timestamp of
-- every step.
alter table public.reports
  add column if not exists reviewed_at timestamptz,
  add column if not exists approved_at timestamptz;

-- analysis_versions: an append-only archive of superseded analyses. A
-- re-save of the same analysis (same project + slug) archives the outgoing
-- row's snapshots here BEFORE it is replaced, so no computed result is ever
-- lost. Versions are keyed by (project_id, slug) — not by the analysis row
-- id — because the replace deletes the row; the logical analysis (the slug)
-- is what survives. The current row is always the latest; this table is the
-- history. Restoring a version re-runs the engine on its stored inputs, so
-- the restored row is a fresh computation, not a stale snapshot.
create table if not exists public.analysis_versions (
  id             uuid primary key default gen_random_uuid(),
  project_id     uuid not null references public.projects (id) on delete cascade,
  slug           text not null,
  version        int not null,
  method_key     text not null,
  domain         text not null,
  status         text not null default 'complete',
  input_payload  jsonb not null default '{}'::jsonb,
  result_payload jsonb,
  engine_version text,
  created_by     uuid references public.profiles (id),
  note           text,
  created_at     timestamptz not null default now(),
  unique (project_id, slug, version)
);

create index if not exists analysis_versions_project_slug_idx
  on public.analysis_versions (project_id, slug, version desc);

alter table public.analysis_versions enable row level security;

create policy "analysis_versions: project access" on public.analysis_versions
  for all to authenticated
  using (
    exists (
      select 1 from public.projects p
      join public.memberships m on m.workspace_id = p.workspace_id
      where p.id = analysis_versions.project_id
        and m.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.projects p
      join public.memberships m on m.workspace_id = p.workspace_id
      where p.id = analysis_versions.project_id
        and m.user_id = (select auth.uid())
    )
  );
