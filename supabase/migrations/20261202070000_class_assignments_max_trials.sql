-- ── Class tests: the lecturer sets the number of trials ──
-- 2026-12-02, owner request: "the lectural can set the number of trials
-- the test can be taken but if not it default to the 3".
--
-- Adds class_assignments.max_trials (integer, nullable). NULL means the
-- default 3 — every assignment made before this column existed behaves
-- exactly as today. A set value must be a whole number from 1 to 10
-- (the assign form and the in-place editor offer 1–10, and the server
-- actions validate the same range). No RLS change: lecturers already
-- write this table's rows and students only read their own class's
-- assignments.

alter table public.class_assignments
  add column if not exists max_trials integer;

do $$
begin
  alter table public.class_assignments
    add constraint class_assignments_max_trials_range
    check (max_trials is null or (max_trials >= 1 and max_trials <= 10));
exception when duplicate_object then null;
end $$;
