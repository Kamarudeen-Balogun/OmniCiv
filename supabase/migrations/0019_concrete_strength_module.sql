-- 0019_concrete_strength_module.sql
-- Register the mat.concrete_strength compute module (Materials' first live
-- module) so the concrete-strength method can reference it and analyses can
-- record its provenance. Mirrors 0015 (manning). Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the formulas behind the worked steps for the reference library.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'mat.concrete_strength', '0.1.0', 'mat',
  'schemas/mat.concrete_strength.input.json',
  '["f_cm","f_ck_est","s","f_ci_min"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The seven formulas behind the worked steps. The specimen reduction is cited to
-- BS EN 12390-3 (compressive strength of hardened concrete); the sample
-- statistics / characteristic-strength fractile to BS EN 1990 (basis of
-- structural design); the two acceptance criteria to BS EN 206 (conformity).
-- standard_id is resolved by the natural key `code`; formula_id on a step is a
-- nullable FK, so the derivation still records cleanly if a reference is absent.
-- variables{} is kept backslash-free (plain sub/superscript notation) so it casts
-- to jsonb; the canonical LaTeX with \dfrac, \sqrt etc. lives in the latex column.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'specimen_area',
    (select id from public.standards where code = 'BS EN 12390-3' limit 1),
    'Loaded cross-sectional area of the specimen',
    'A = d^2 \;\text{(cube)}, \qquad A = \dfrac{\pi D^2}{4} \;\text{(cylinder)}',
    '{"A":"loaded cross-sectional area (mm^2)","d":"cube side / nominal dimension (mm)","D":"cylinder diameter (mm)"}'::jsonb,
    'mat.concrete_strength', '0.1.0',
    'Area over which the failure load acts, from the nominal specimen geometry: a square d*d for a cube, a circle pi*D^2/4 for a cylinder.'
  ),
  (
    'compressive_strength',
    (select id from public.standards where code = 'BS EN 12390-3' limit 1),
    'Compressive strength of a specimen',
    'f_{c,i} = \dfrac{P_i}{A}',
    '{"f_c,i":"compressive strength of specimen i (MPa = N/mm^2)","P_i":"maximum (failure) load on specimen i (N)","A":"loaded cross-sectional area (mm^2)"}'::jsonb,
    'mat.concrete_strength', '0.1.0',
    'Peak load divided by the loaded area. 1 MPa = 1 N/mm^2, so a load in kN over an area in mm^2 is scaled by 1000.'
  ),
  (
    'mean_strength',
    (select id from public.standards where code = 'BS EN 1990' limit 1),
    'Mean compressive strength of the sample',
    'f_{cm} = \dfrac{1}{n}\sum_{i=1}^{n} f_{c,i}',
    '{"f_cm":"mean compressive strength of the sample (MPa)","f_c,i":"compressive strength of specimen i (MPa)","n":"number of specimens"}'::jsonb,
    'mat.concrete_strength', '0.1.0',
    'Arithmetic mean of the individual specimen strengths; the central estimate of the batch strength.'
  ),
  (
    'std_dev_strength',
    (select id from public.standards where code = 'BS EN 1990' limit 1),
    'Sample standard deviation of strength',
    's = \sqrt{\dfrac{\sum_{i=1}^{n} (f_{c,i} - f_{cm})^2}{n - 1}}',
    '{"s":"sample standard deviation of strength (MPa)","f_c,i":"compressive strength of specimen i (MPa)","f_cm":"mean compressive strength (MPa)","n":"number of specimens"}'::jsonb,
    'mat.concrete_strength', '0.1.0',
    'Unbiased (n-1) sample standard deviation, measuring the scatter of the specimen strengths about the mean. Needs at least two specimens.'
  ),
  (
    'characteristic_strength',
    (select id from public.standards where code = 'BS EN 1990' limit 1),
    'Characteristic (5% lower-fractile) compressive strength',
    'f_{ck} = f_{cm} - k\,s',
    '{"f_ck":"characteristic compressive strength, 5% lower fractile (MPa)","f_cm":"mean compressive strength (MPa)","k":"lower-fractile factor (1.64 for the 5% fractile of a normal distribution)","s":"sample standard deviation (MPa)"}'::jsonb,
    'mat.concrete_strength', '0.1.0',
    'The strength expected to be exceeded by 95% of the material. k=1.64 gives the 5% fractile of a normal distribution (EN 1990 Annex D, known coefficient of variation / large sample).'
  ),
  (
    'en206_criterion_mean',
    (select id from public.standards where code = 'BS EN 206' limit 1),
    'EN 206 conformity criterion 1 (mean of the group)',
    'f_{cm} \ge f_{ck} + \Delta',
    '{"f_cm":"mean strength of the assessed group (MPa)","f_ck":"specified characteristic strength (MPa)","Delta":"conformity margin: 1.48*s for continuous production (n>=15), otherwise 4 MPa for initial production"}'::jsonb,
    'mat.concrete_strength', '0.1.0',
    'The group mean must clear the specified characteristic strength by a margin that accounts for production scatter. Initial production (n<15) uses a fixed 4 MPa margin; continuous production uses 1.48*s.'
  ),
  (
    'en206_criterion_individual',
    (select id from public.standards where code = 'BS EN 206' limit 1),
    'EN 206 conformity criterion 2 (any individual result)',
    'f_{ci,\min} \ge f_{ck} - 4',
    '{"f_ci,min":"lowest individual specimen strength (MPa)","f_ck":"specified characteristic strength (MPa)"}'::jsonb,
    'mat.concrete_strength', '0.1.0',
    'No single specimen may fall more than 4 MPa below the specified characteristic strength, bounding the worst acceptable result regardless of the mean.'
  )
on conflict (id) do nothing;

commit;
