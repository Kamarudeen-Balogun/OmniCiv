-- ── materials + datasets into the wizard ──
-- 1) An analysis remembers the material it was run with: a snapshot (slug +
--    name at save time), NOT a live foreign key — deleting or renaming a
--    material never rewrites or breaks a past analysis (see deleteMaterial).
--    The detail page shows "Material: <name>" and links to the material while
--    it still exists.
-- 2) A dataset keeps the rows it was registered with, so "Load into wizard"
--    has real data to load: { columns: string[], rows: string[][] } as
--    pasted, capped at 500 data rows by createDataset. Datasets registered
--    before this migration have no payload and simply offer no load button.
--    (analyses.dataset_id already exists; no change needed for the dataset
--    link — persistAnalysis now writes it when the wizard was loaded from
--    one.)
--
-- Code degrades gracefully until applied: the material link write is
-- best-effort (a save never fails for a missing column), the detail page
-- reads the link best-effort, and datasets without a payload show no
-- "Load into wizard" button. No existing rows are touched.
alter table public.analyses
  add column if not exists material_slug text,
  add column if not exists material_name text;

create index if not exists analyses_material_idx
  on public.analyses (material_slug);

alter table public.datasets
  add column if not exists data_payload jsonb;
