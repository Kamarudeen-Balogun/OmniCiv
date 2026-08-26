-- 0018_triaxial_cu_raw_lab_formulas.sql
-- The triaxial module now accepts RAW bench readings for a consolidated-undrained
-- (CU) test with pore-pressure measurement — per specimen the cell pressure σ₃,
-- proving-ring reading R, axial deformation ΔL and pore pressure u, plus the
-- specimen geometry (D₀, L₀) and ring calibration C — and reduces them itself to
-- BOTH the total (φ_cu, c_cu) and effective (φ′, c′) Mohr-Coulomb envelopes,
-- instead of the operator supplying σ₁/σ₃ pre-computed. This bumps the module to
-- 0.2.0 and registers the seven reduction formulas that now appear as worked
-- steps ahead of the two envelope fits, cited to BS 1377-8 (effective-stress
-- shear). Mirrors 0016/0017 (compaction / direct-shear raw-lab formulas).
-- Idempotent.

begin;

-- The input model changed (principal stresses → raw readings + geometry): a
-- minor version bump.
update public.compute_modules
  set version = '0.2.0'
  where key = 'geotech.triaxial';

-- The reduction formulas now shown as worked steps. standard_id is resolved by
-- the natural key `code`; formula_id on a step is a nullable FK, so the
-- derivation records cleanly even if BS 1377-8 is absent from the library. The
-- envelope-fit formula (mohr_coulomb_shear) is already seeded and untouched here.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'specimen_initial_area',
    (select id from public.standards where code = 'BS 1377-8' limit 1),
    'Initial specimen area (right cylinder)',
    'A_0 = \dfrac{\pi D_0^2}{4}',
    '{"A_0":"initial cross-sectional area (mm^2)","D_0":"initial specimen diameter (mm)"}'::jsonb,
    'geotech.triaxial', '0.2.0',
    'Circular specimen: the initial area is derived from the measured diameter, not entered directly.'
  ),
  (
    'axial_strain',
    (select id from public.standards where code = 'BS 1377-8' limit 1),
    'Axial strain at failure',
    '\varepsilon_a = \dfrac{\Delta L}{L_0}',
    '{"\\varepsilon_a":"axial strain at failure (-)","\\Delta L":"axial deformation at failure (mm)","L_0":"initial specimen length (mm)"}'::jsonb,
    'geotech.triaxial', '0.2.0',
    'Engineering axial strain: the shortening at failure over the initial specimen length.'
  ),
  (
    'corrected_area',
    (select id from public.standards where code = 'BS 1377-8' limit 1),
    'Corrected cross-sectional area',
    'A_c = \dfrac{A_0}{1 - \varepsilon_a}',
    '{"A_c":"corrected area at failure (mm^2)","A_0":"initial cross-sectional area (mm^2)","\\varepsilon_a":"axial strain at failure (-)"}'::jsonb,
    'geotech.triaxial', '0.2.0',
    'Right-cylinder (constant-volume) area correction: as the specimen shortens it bulges, so the load acts over a larger area.'
  ),
  (
    'deviator_force_proving_ring',
    (select id from public.standards where code = 'BS 1377-8' limit 1),
    'Deviator (axial) force from the proving-ring reading',
    'P = R\,C',
    '{"P":"deviator (axial) force at failure (N)","R":"proving-ring reading at failure (divisions)","C":"proving-ring calibration (N per division)"}'::jsonb,
    'geotech.triaxial', '0.2.0',
    'Linear proving-ring calibration: the dial reading times the calibration constant gives the axial force.'
  ),
  (
    'deviator_stress',
    (select id from public.standards where code = 'BS 1377-8' limit 1),
    'Deviator stress at failure',
    'q = \dfrac{P}{A_c}',
    '{"q":"deviator stress at failure, \\sigma_1-\\sigma_3 (kPa)","P":"deviator (axial) force at failure (N)","A_c":"corrected area at failure (mm^2)"}'::jsonb,
    'geotech.triaxial', '0.2.0',
    'Deviator force over the corrected area; N/mm^2 is multiplied by 1000 to report kPa.'
  ),
  (
    'major_principal_stress',
    (select id from public.standards where code = 'BS 1377-8' limit 1),
    'Major principal stress (total)',
    '\sigma_1 = \sigma_3 + q',
    '{"\\sigma_1":"major principal (axial) stress, total (kPa)","\\sigma_3":"cell / confining pressure, total (kPa)","q":"deviator stress at failure (kPa)"}'::jsonb,
    'geotech.triaxial', '0.2.0',
    'In the triaxial cell the axial (major) stress is the confining pressure plus the applied deviator stress.'
  ),
  (
    'effective_stress',
    (select id from public.standards where code = 'BS 1377-8' limit 1),
    'Terzaghi effective stress',
    '\sigma'' = \sigma - u',
    '{"\\sigma''":"effective normal stress (kPa)","\\sigma":"total normal stress (kPa)","u":"pore-water pressure (kPa)"}'::jsonb,
    'geotech.triaxial', '0.2.0',
    'Terzaghi principle: effective stress is total stress minus the pore-water pressure; applied to both principal stresses.'
  )
on conflict (id) do nothing;

commit;
