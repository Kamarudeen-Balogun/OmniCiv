-- 0011_compaction_module.sql
-- Register the geotech.compaction compute module so the proctor-compaction row
-- in method_catalog can be 'live' (its module_key FKs compute_modules.key) and
-- analyses can reference it. Mirrors 0010 (atterberg). Idempotent.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'geotech.compaction', '0.1.0', 'geotech',
  'schemas/geotech.compaction.input.json',
  '["MDD","OMC","S_opt"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The five formulas behind the worked steps, cited to BS 1377-4 (Compaction-
-- related tests). standard_id is resolved by the natural key `code`; if the
-- reference library hasn't been seeded yet it resolves to null (formula_id on a
-- step is a nullable FK, so the derivation still records cleanly).
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'compaction_dry_density',
    (select id from public.standards where code = 'BS 1377-4' limit 1),
    'Dry density from bulk density and water content',
    '\rho_d = \frac{\rho}{1 + w/100}',
    '{"\\rho_d":"dry density (Mg/m^3)","\\rho":"bulk (wet) density (Mg/m^3)","w":"water content (%)"}'::jsonb,
    'geotech.compaction', '0.1.0',
    'Each compacted specimen is reduced to its dry density before the curve is fitted.'
  ),
  (
    'compaction_curve_fit',
    (select id from public.standards where code = 'BS 1377-4' limit 1),
    'Compaction curve — quadratic least-squares fit',
    '\rho_d = a\,w^2 + b\,w + c',
    '{"\\rho_d":"dry density (Mg/m^3)","w":"water content (%)","a":"quadratic coefficient","b":"linear coefficient","c":"intercept"}'::jsonb,
    'geotech.compaction', '0.1.0',
    'Least-squares parabola through the (w, dry density) points; a < 0 gives a concave peak.'
  ),
  (
    'optimum_moisture_content',
    (select id from public.standards where code = 'BS 1377-4' limit 1),
    'Optimum moisture content (curve peak)',
    'w_{opt} = -\frac{b}{2a}',
    '{"w_{opt}":"optimum moisture content (%)","a":"quadratic coefficient","b":"linear coefficient"}'::jsonb,
    'geotech.compaction', '0.1.0',
    'Water content at the vertex of the fitted compaction curve.'
  ),
  (
    'zero_air_voids',
    (select id from public.standards where code = 'BS 1377-4' limit 1),
    'Zero-air-voids density',
    '\rho_{d,zav} = \frac{G_s\,\rho_w}{1 + G_s\,w/100}',
    '{"\\rho_{d,zav}":"zero-air-voids dry density (Mg/m^3)","G_s":"particle specific gravity","\\rho_w":"density of water (Mg/m^3)","w":"water content (%)"}'::jsonb,
    'geotech.compaction', '0.1.0',
    'The S = 100% ceiling the maximum dry density must lie below (some air always remains).'
  ),
  (
    'degree_of_saturation',
    (select id from public.standards where code = 'BS 1377-4' limit 1),
    'Degree of saturation at the optimum',
    'S = \frac{w_{opt}\,G_s}{100\,e},\; e = \frac{G_s\,\rho_w}{\rho_{d,max}} - 1',
    '{"S":"degree of saturation (%)","w_{opt}":"optimum moisture content (%)","G_s":"particle specific gravity","e":"void ratio at optimum","\\rho_{d,max}":"maximum dry density (Mg/m^3)","\\rho_w":"density of water (Mg/m^3)"}'::jsonb,
    'geotech.compaction', '0.1.0',
    'Void ratio then saturation at the maximum dry density; typically 80-90% for a Proctor optimum.'
  )
on conflict (id) do nothing;

commit;
