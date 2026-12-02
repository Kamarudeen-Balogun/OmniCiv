-- Let a report be archived (hidden from the reports lists) and brought back.
--
-- Owner decision 2026-12-02: a sealed report is the source of truth and must
-- NEVER be deleted. Archiving is the way to put one away instead. Archived is
-- orthogonal to status: a report can be sealed AND archived, and archiving
-- never changes the status (or sealed_at) — unarchiving restores the exact
-- prior state. `archived_at` null = active; set = archived (and when).
--
-- Idempotent: only adds the column, only when it is not already there.

alter table public.reports add column if not exists archived_at timestamptz;
