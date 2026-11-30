-- What-if baseline link: a re-run that varies one input of a saved analysis
-- records the analysis it varies, so the detail page can show the baseline
-- vs variant comparison side by side. The original is never overwritten —
-- the variant is a new row whose slug is deterministic from its own
-- (changed) inputs. The link is written best-effort by the save path, so
-- the code degrades gracefully until this migration is applied: the variant
-- still saves, it just isn't linked to its baseline yet.
alter table public.analyses
  add column if not exists baseline_analysis_id uuid references public.analyses (id) on delete set null;

create index if not exists analyses_baseline_idx
  on public.analyses (baseline_analysis_id);
