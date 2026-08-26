-- 0010_atterberg_module.sql
-- Register the geotech.atterberg compute module so method_catalog can flip the
-- Atterberg row to 'live' (its module_key FKs compute_modules.key) and analyses
-- can reference it. Mirrors the beam registration in 0006. Idempotent.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'geotech.atterberg', '0.1.0', 'geotech',
  'schemas/geotech.atterberg.input.json',
  '["LL","PL","PI","LI"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The four formulas behind the worked steps, cited to BS 1377-2 (Classification
-- tests). standard_id is resolved by the natural key `code`; if the reference
-- library hasn't been seeded yet it resolves to null (formula_id on a step is a
-- nullable FK, so the derivation still records cleanly).
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'atterberg_flow_line',
    (select id from public.standards where code = 'BS 1377-2' limit 1),
    'Atterberg flow line — liquid limit at 25 blows',
    'w_L = m\,\log_{10}(25) + b',
    '{"w_L":"liquid limit (%)","m":"flow-line slope (%/decade)","b":"flow-line intercept (%)","N":"blows to close the groove"}'::jsonb,
    'geotech.atterberg', '0.1.0',
    'Least-squares fit of water content against log10(blows); the liquid limit is read at N = 25.'
  ),
  (
    'plasticity_index',
    (select id from public.standards where code = 'BS 1377-2' limit 1),
    'Plasticity index',
    'I_P = w_L - w_P',
    '{"I_P":"plasticity index (%)","w_L":"liquid limit (%)","w_P":"plastic limit (%)"}'::jsonb,
    'geotech.atterberg', '0.1.0',
    'Range of water content over which the soil is plastic.'
  ),
  (
    'casagrande_classification',
    (select id from public.standards where code = 'BS 1377-2' limit 1),
    'Casagrande A-line classification',
    'I_{P,A} = 0.73\,(w_L - 20)',
    '{"I_{P,A}":"A-line plasticity index (%)","w_L":"liquid limit (%)"}'::jsonb,
    'geotech.atterberg', '0.1.0',
    'Clays plot above the A-line, silts below; w_L = 50 splits low from high plasticity.'
  ),
  (
    'liquidity_index',
    (select id from public.standards where code = 'BS 1377-2' limit 1),
    'Liquidity index',
    'I_L = \frac{w_n - w_P}{I_P}',
    '{"I_L":"liquidity index","w_n":"natural water content (%)","w_P":"plastic limit (%)","I_P":"plasticity index (%)"}'::jsonb,
    'geotech.atterberg', '0.1.0',
    'In-situ consistency: near 0 at the plastic limit, near 1 at the liquid limit.'
  )
on conflict (id) do nothing;

commit;
