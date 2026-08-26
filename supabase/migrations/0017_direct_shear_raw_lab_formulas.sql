-- 0017_direct_shear_raw_lab_formulas.sql
-- The direct-shear module now accepts RAW bench readings (applied normal load N
-- and peak proving-ring reading R, on a box of side L with ring calibration C)
-- and reduces them to stresses itself, instead of the operator supplying σₙ and
-- τ pre-computed. This bumps the module to 0.2.0 and registers the four
-- reduction formulas that now appear as worked steps, cited to BS 1377-7.
-- Mirrors 0016 (compaction raw-lab formulas). Idempotent.

begin;

-- The input model changed (stresses → raw load/reading): a minor version bump.
update public.compute_modules
  set version = '0.2.0'
  where key = 'geotech.direct_shear';

-- The four reduction formulas now shown as worked steps ahead of the envelope
-- fit. standard_id is resolved by the natural key `code`; formula_id on a step
-- is a nullable FK, so the derivation records cleanly even if BS 1377-7 has not
-- been seeded into the reference library.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'shear_box_area',
    (select id from public.standards where code = 'BS 1377-7' limit 1),
    'Shear-box plan area (square box)',
    'A = L^2',
    '{"A":"shear-box plan area (mm^2)","L":"internal side length of the square shear box (mm)"}'::jsonb,
    'geotech.direct_shear', '0.2.0',
    'Square split box, so the plan area over which the loads act is the side length squared.'
  ),
  (
    'normal_stress_from_load',
    (select id from public.standards where code = 'BS 1377-7' limit 1),
    'Normal stress from the applied load',
    '\sigma_n = \dfrac{N}{A}',
    '{"\\sigma_n":"normal (effective) stress (kPa)","N":"applied normal load on the specimen (N)","A":"shear-box plan area (mm^2)"}'::jsonb,
    'geotech.direct_shear', '0.2.0',
    'Applied normal load over the plan area; N/mm^2 is multiplied by 1000 to report kPa.'
  ),
  (
    'shear_force_proving_ring',
    (select id from public.standards where code = 'BS 1377-7' limit 1),
    'Shear force from the proving-ring reading',
    'F = R\,C',
    '{"F":"shear force at failure (N)","R":"proving-ring reading at failure (divisions)","C":"proving-ring calibration (N per division)"}'::jsonb,
    'geotech.direct_shear', '0.2.0',
    'Linear proving-ring calibration: the dial reading times the calibration constant gives the shear force.'
  ),
  (
    'shear_stress_from_force',
    (select id from public.standards where code = 'BS 1377-7' limit 1),
    'Shear stress from the shear force',
    '\tau = \dfrac{F}{A}',
    '{"\\tau":"peak shear stress at failure (kPa)","F":"shear force at failure (N)","A":"shear-box plan area (mm^2)"}'::jsonb,
    'geotech.direct_shear', '0.2.0',
    'Shear force over the plan area; N/mm^2 is multiplied by 1000 to report kPa.'
  )
on conflict (id) do nothing;

commit;
