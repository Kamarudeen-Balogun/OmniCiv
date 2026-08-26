-- OmniCiv 0009: store the render-ready Worked Calculation snapshot on analyses.
--
-- The normalized children of an analysis (analysis_results / calculation_steps /
-- provenance_records / plots) remain the queryable, cross-checkable relational
-- truth for every saved result. This column ADDITIONALLY stores the exact
-- WorkedExample the engine produced, as JSON, so the UI can re-render a saved
-- analysis identically to the moment it was computed (title, summary,
-- parameters, plot and every worked step) without a lossy reconstruction from
-- the normalized rows. Nullable: rows written without a snapshot carry null.

alter table public.analyses
  add column if not exists result_payload jsonb;
