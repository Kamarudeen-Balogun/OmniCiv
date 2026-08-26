-- 0012_particle_size_module.sql
-- Register the geotech.particle_size compute module so the particle-size row in
-- method_catalog can be 'live' (its module_key FKs compute_modules.key) and
-- analyses can reference it. Mirrors 0011 (compaction). Idempotent.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'geotech.particle_size', '0.1.0', 'geotech',
  'schemas/geotech.particle_size.input.json',
  '["D10","D30","D60","Cu","Cc"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The five formulas behind the worked steps, cited to BS 1377-2 (Classification
-- tests — particle-size distribution by sieving). standard_id is resolved by the
-- natural key `code`; if the reference library hasn't been seeded yet it resolves
-- to null (formula_id on a step is a nullable FK, so the derivation still records
-- cleanly).
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'psd_percent_passing',
    (select id from public.standards where code = 'BS 1377-2' limit 1),
    'Percent passing each sieve',
    'P_j = 100\,\frac{M - \sum_{i \le j} m_i}{M}',
    '{"P_j":"percent passing sieve j (%)","M":"total dry mass (g)","m_i":"mass retained on sieve i (g)"}'::jsonb,
    'geotech.particle_size', '0.1.0',
    'Cumulative mass retained down to sieve j is subtracted from the total; the pan closes the balance so the finest sieve reads the fines fraction.'
  ),
  (
    'psd_d_value',
    (select id from public.standards where code = 'BS 1377-2' limit 1),
    'Characteristic size by log-linear interpolation',
    '\log_{10} D_n = \log_{10} s_{lo} + \frac{n - P_{lo}}{P_{hi} - P_{lo}}\,(\log_{10} s_{hi} - \log_{10} s_{lo})',
    '{"D_n":"particle size at n% passing (mm)","n":"target percent passing (%)","s_{lo}":"aperture bracketing below (mm)","s_{hi}":"aperture bracketing above (mm)","P_{lo}":"percent passing at s_lo (%)","P_{hi}":"percent passing at s_hi (%)"}'::jsonb,
    'geotech.particle_size', '0.1.0',
    'Interpolation is linear in log(size), i.e. a straight segment on the semi-log grading chart; D_n is null when n% passing lies outside the tested range.'
  ),
  (
    'uniformity_coefficient',
    (select id from public.standards where code = 'BS 1377-2' limit 1),
    'Uniformity coefficient',
    'C_u = \frac{D_{60}}{D_{10}}',
    '{"C_u":"uniformity coefficient","D_{60}":"60% passing size (mm)","D_{10}":"10% passing size (mm)"}'::jsonb,
    'geotech.particle_size', '0.1.0',
    'Spread of sizes; Cu >= 4 (gravel) or >= 6 (sand) is one of the two well-graded conditions.'
  ),
  (
    'coefficient_of_curvature',
    (select id from public.standards where code = 'BS 1377-2' limit 1),
    'Coefficient of curvature',
    'C_c = \frac{D_{30}^2}{D_{10}\,D_{60}}',
    '{"C_c":"coefficient of curvature","D_{30}":"30% passing size (mm)","D_{10}":"10% passing size (mm)","D_{60}":"60% passing size (mm)"}'::jsonb,
    'geotech.particle_size', '0.1.0',
    'Shape of the grading curve; 1 <= Cc <= 3 is the second well-graded condition.'
  ),
  (
    'psd_fractions',
    (select id from public.standards where code = 'BS 1377-2' limit 1),
    'Gravel / sand / fines fractions',
    '\text{gravel}=100-P(2),\; \text{sand}=P(2)-P(0.063),\; \text{fines}=P(0.063)',
    '{"gravel":"gravel fraction (%)","sand":"sand fraction (%)","fines":"fines fraction, silt+clay (%)","P":"percent passing at a boundary aperture (%)"}'::jsonb,
    'geotech.particle_size', '0.1.0',
    'Mass fractions read from the curve at the 2 mm and 0.063 mm boundaries; they sum to 100%.'
  )
on conflict (id) do nothing;

commit;
