-- Register the custom.formula engine module in the database.
--
-- Every engine module needs a row in public.compute_modules: the
-- "Refresh my calculations" flow refuses a module whose registered version
-- does not match the engine's. The custom-calc builder shipped the engine
-- module (custom.formula v0.1.0) and the web catalog entry but skipped this
-- registration — and the testing-examples plan also requires a testing input
-- for every registered module, so the missing row would have failed the
-- custom.formula refresh batch once the plan covered it.
--
-- Idempotent: inserts only when the row does not exist yet.
--
-- Output keys are the sample definition's results (M, V); a saved
-- definition's outputs are definition-defined, so this row only records the
-- golden example's keys.

insert into public.compute_modules (key, version, domain, output_keys)
select 'custom.formula', '0.1.0', 'general',
  '["M", "V"]'::jsonb
where not exists (select 1 from public.compute_modules where key = 'custom.formula');
