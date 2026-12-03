-- Calculation reports — capture the flagged result's value and the
-- engine's own input rows at filing time (detail-page fix, 2026-12-03).
--
-- Before this, filing stored only result_key + result_label: the admin
-- detail page had no number to show for the flagged result and no stored
-- result to compare a re-run against, so every re-run row was badged
-- "Differs" against a blank Reported column. result_value + result_unit
-- are the numeric value and unit of the result line the reporter picked
-- (null when the report concerns the whole calculation, or when it was
-- filed before this landed). inputs_display is the engine's own input
-- rows ({label, value} with units, e.g. "300 mm") exactly as the reporter
-- saw them on the analysis page, so the detail page renders units
-- without inventing any. The raw inputs_snapshot stays the re-run input;
-- this column is display only.
--
-- No RLS change: the existing reporter-or-admin read, member insert and
-- admin update policies cover the new columns.

alter table public.calculation_reports
  add column if not exists result_value double precision,
  add column if not exists result_unit text,
  add column if not exists inputs_display jsonb;

comment on column public.calculation_reports.result_value is
  'Numeric value of the flagged result line at filing time; null when the report concerns the whole calculation or was filed before values were captured.';
comment on column public.calculation_reports.result_unit is
  'Unit of the flagged result line at filing time (e.g. kN·m), null when there is no captured value.';
comment on column public.calculation_reports.inputs_display is
  'Engine input rows ({label, value} with units) exactly as shown on the analysis page at filing time; display only, never a re-run input.';
