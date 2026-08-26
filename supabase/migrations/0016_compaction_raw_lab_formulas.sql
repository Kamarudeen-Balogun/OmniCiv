-- 0016_compaction_raw_lab_formulas.sql
-- The compaction module now accepts RAW bench weighings and derives the bulk
-- density and water content of each point itself (instead of the operator
-- supplying them pre-computed). This registers the two derivation formulas that
-- now appear as worked steps, cited to BS 1377-4. Mirrors 0011. Idempotent.

begin;

-- compute_modules row is unchanged (same key/version/output_keys), but re-list
-- the module's formula set intent in comments: the run() now exposes
-- bulk_density_mould and water_content_gravimetric ahead of compaction_dry_density.

insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'bulk_density_mould',
    (select id from public.standards where code = 'BS 1377-4' limit 1),
    'Bulk (wet) density from the compaction mould',
    '\rho = \frac{m_2 - m_1}{V}',
    '{"\\rho":"bulk (wet) density (Mg/m^3)","m_2":"mass of mould + wet soil (g)","m_1":"mass of empty mould (g)","V":"internal volume of the mould (cm^3)"}'::jsonb,
    'geotech.compaction', '0.1.0',
    'Wet soil mass (mould + soil minus the empty mould) over the mould volume; g/cm^3 = Mg/m^3.'
  ),
  (
    'water_content_gravimetric',
    (select id from public.standards where code = 'BS 1377-4' limit 1),
    'Water content by oven-drying (moisture tin)',
    'w = \frac{m_{tw} - m_{td}}{m_{td} - m_c}\times 100',
    '{"w":"water content (%)","m_{tw}":"mass of tin + wet soil (g)","m_{td}":"mass of tin + oven-dry soil (g)","m_c":"mass of the empty tin (g)"}'::jsonb,
    'geotech.compaction', '0.1.0',
    'Mass of water (wet minus dry) over the mass of dry soil (dry minus tin), per BS 1377-2; also reused by other lab tests.'
  )
on conflict (id) do nothing;

commit;
