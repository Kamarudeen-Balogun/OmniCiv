-- Comments can link to a specific result line (shutdown re-run, 2026-12-02).
-- A comment on an analysis may name the result it is about (e.g. M_max),
-- so the author sees exactly which number the question concerns. Both
-- columns are nullable: older comments simply have no link, and the code
-- degrades gracefully until this migration is applied (the link is stored
-- best-effort; a comment without it still saves).
alter table public.comments
  add column if not exists result_key text,
  add column if not exists result_label text;
