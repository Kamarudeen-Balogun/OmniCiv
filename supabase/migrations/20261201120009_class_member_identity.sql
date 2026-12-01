-- Class member identity: full name + matric number on the member row.
--
-- Joining already requires a signed-in account, so the gap was recognition,
-- not anonymous join: a lecturer could only see a profile name (or an
-- email) and had no checkable identity for a student. Students now give
-- their full name and matric number when they join; the lecturer's roster
-- shows both. The matric number is unique within a class, so two accounts
-- cannot claim the same identity — a duplicate join is refused with a
-- friendly error. Lecturer rows (written at class creation) keep NULLs.
-- Normalisation (upper-case, no spaces) happens in the server function
-- before the write, so "cve/22/9918" and "CVE/22/9918" are the same claim.

alter table public.class_members
  add column if not exists full_name text,
  add column if not exists matric_number text;

-- Partial unique index: one matric number per class; NULLs (lecturer rows
-- and members who joined before this change) never conflict.
create unique index if not exists class_members_matric_unique_idx
  on public.class_members (class_id, matric_number)
  where matric_number is not null;
