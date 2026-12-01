-- Project templates (the eleven, 3 of 11): record which template a project
-- was started from, so the hub can suggest its first analyses. Nullable —
-- blank projects and projects created before templates have no key. No RLS
-- change: the column rides the existing projects policies.
alter table public.projects
  add column if not exists template_key text;

comment on column public.projects.template_key is
  'Key of the project template this project was started from (apps/web/src/lib/data/project-templates.ts), or null for blank / pre-template projects.';
