-- 0027_flexural_strength_module.sql
-- Register the mat.flexural_strength compute module (concrete modulus of rupture)
-- so the flexural-strength method can be 'live' (its module_key FKs
-- compute_modules.key) and analyses can record its provenance. Mirrors 0019
-- (concrete_strength). Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the formulas behind the worked steps for the reference library.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'mat.flexural_strength', '0.1.0', 'mat',
  'schemas/mat.flexural_strength.input.json',
  '["f_rm","f_rk_est","s","f_r_min"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The six formulas behind the worked steps. The section modulus, the modulus of
-- rupture and the specified-minimum acceptance are cited to BS EN 12390-5
-- (flexural strength of test specimens); the sample statistics and the
-- characteristic-value fractile to BS EN 1990 (basis of structural design).
-- standard_id is resolved by the natural key `code`; formula_id on a step is a
-- nullable FK, so the derivation still records cleanly if a reference is absent.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'section_modulus',
    (select id from public.standards where code = 'BS EN 12390-5' limit 1),
    'Elastic section modulus of the prism',
    'Z = \dfrac{b\,d^2}{6}',
    '{"Z":"elastic section modulus (mm^3)","b":"specimen width (mm)","d":"specimen depth (mm)"}'::jsonb,
    'mat.flexural_strength', '0.1.0',
    'Elastic section modulus of a rectangular cross-section, Z = b*d^2/6, used to turn the peak bending moment into an extreme-fibre stress.'
  ),
  (
    'modulus_of_rupture',
    (select id from public.standards where code = 'BS EN 12390-5' limit 1),
    'Modulus of rupture (flexural strength)',
    'f_r = \dfrac{M}{Z} = \dfrac{F\,L}{b\,d^2}\ \text{(third-point)}, \qquad f_r = \dfrac{3\,F\,L}{2\,b\,d^2}\ \text{(centre-point)}',
    '{"f_r":"modulus of rupture (MPa = N/mm^2)","M":"maximum bending moment at failure (N.mm)","Z":"section modulus (mm^3)","F":"failure load (N)","L":"span between supports (mm)","b":"width (mm)","d":"depth (mm)"}'::jsonb,
    'mat.flexural_strength', '0.1.0',
    'Nominal extreme-fibre tensile stress at failure. Third-point loading gives M = F*L/6 so f_r = F*L/(b*d^2); centre-point loading gives M = F*L/4 so f_r = 3*F*L/(2*b*d^2).'
  ),
  (
    'mean_mor',
    (select id from public.standards where code = 'BS EN 1990' limit 1),
    'Mean modulus of rupture of the sample',
    'f_{rm} = \dfrac{1}{n}\sum_{i=1}^{n} f_{r,i}',
    '{"f_rm":"mean modulus of rupture (MPa)","f_r,i":"modulus of rupture of specimen i (MPa)","n":"number of specimens"}'::jsonb,
    'mat.flexural_strength', '0.1.0',
    'Arithmetic mean of the individual specimen moduli of rupture; the central estimate of the batch flexural strength.'
  ),
  (
    'std_dev_mor',
    (select id from public.standards where code = 'BS EN 1990' limit 1),
    'Sample standard deviation of modulus of rupture',
    's = \sqrt{\dfrac{\sum_{i=1}^{n} (f_{r,i} - f_{rm})^2}{n - 1}}',
    '{"s":"sample standard deviation (MPa)","f_r,i":"modulus of rupture of specimen i (MPa)","f_rm":"mean modulus of rupture (MPa)","n":"number of specimens"}'::jsonb,
    'mat.flexural_strength', '0.1.0',
    'Unbiased (n-1) sample standard deviation, measuring the scatter of the specimen results about the mean. Needs at least two specimens.'
  ),
  (
    'characteristic_mor',
    (select id from public.standards where code = 'BS EN 1990' limit 1),
    'Characteristic (5% lower-fractile) modulus of rupture',
    'f_{rk} = f_{rm} - k\,s',
    '{"f_rk":"characteristic modulus of rupture, 5% lower fractile (MPa)","f_rm":"mean modulus of rupture (MPa)","k":"lower-fractile factor (1.64 for the 5% fractile of a normal distribution)","s":"sample standard deviation (MPa)"}'::jsonb,
    'mat.flexural_strength', '0.1.0',
    'The flexural strength expected to be exceeded by 95% of the material. k=1.64 gives the 5% fractile of a normal distribution (EN 1990 Annex D, known coefficient of variation / large sample).'
  ),
  (
    'specified_check',
    (select id from public.standards where code = 'BS EN 12390-5' limit 1),
    'Acceptance against a specified minimum modulus of rupture',
    'f_{rk} \ge f_{r,spec}',
    '{"f_rk":"characteristic modulus of rupture (MPa)","f_r,spec":"specified minimum modulus of rupture (MPa)"}'::jsonb,
    'mat.flexural_strength', '0.1.0',
    'Optional acceptance check: the characteristic estimate must clear the specified minimum flexural strength (e.g. a pavement flexural class).'
  )
on conflict (id) do nothing;

commit;
