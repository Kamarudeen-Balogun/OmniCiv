-- 0028_column_buckling_module.sql
-- Register the struct.column_buckling compute module (Euler critical buckling
-- load of an axially loaded column) so the column-buckling method can be 'live'
-- (its module_key FKs compute_modules.key) and analyses can record its
-- provenance. Mirrors 0014 (rc_beam_flexure). Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the formulas behind the worked steps for the reference library.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'struct.column_buckling', '0.1.0', 'struct',
  'schemas/struct.column_buckling.input.json',
  '["P_cr","sigma_cr","lambda","L_e","r"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The six formulas behind the worked steps, cited to Eurocode 3
-- (BS EN 1993-1-1: §6.3 buckling of members). standard_id is resolved by the
-- natural key `code`; formula_id on a step is a nullable FK, so the derivation
-- still records cleanly even if the reference library hasn't been seeded.
-- variables{} doubles every backslash so it casts to jsonb; the canonical LaTeX
-- with \dfrac, \sqrt etc. lives in the latex column.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'effective_length',
    (select id from public.standards where code = 'BS EN 1993-1-1' limit 1),
    'Effective (buckling) length',
    'L_e = K\,L',
    '{"L_e":"effective (buckling) length (mm)","K":"effective-length factor for the end restraints","L":"unbraced member length (mm)"}'::jsonb,
    'struct.column_buckling', '0.1.0',
    'The length of an equivalent pin-ended column with the same buckling load. Theoretical K: 1.0 pinned-pinned, 0.5 fixed-fixed, 0.7 fixed-pinned, 2.0 fixed-free (cantilever).'
  ),
  (
    'radius_of_gyration',
    (select id from public.standards where code = 'BS EN 1993-1-1' limit 1),
    'Radius of gyration',
    'r = \sqrt{\dfrac{I}{A}}',
    '{"r":"radius of gyration about the buckling axis (mm)","I":"second moment of area about the buckling axis (mm^4)","A":"cross-sectional area (mm^2)"}'::jsonb,
    'struct.column_buckling', '0.1.0',
    'Distribution of the section area about the buckling axis; the smaller principal radius of gyration governs unless bracing prevents that mode.'
  ),
  (
    'slenderness',
    (select id from public.standards where code = 'BS EN 1993-1-1' limit 1),
    'Slenderness ratio',
    '\lambda = \dfrac{L_e}{r}',
    '{"\\lambda":"slenderness ratio (dimensionless)","L_e":"effective length (mm)","r":"radius of gyration (mm)"}'::jsonb,
    'struct.column_buckling', '0.1.0',
    'Effective length in radii of gyration. The higher the slenderness, the lower the critical stress and the more likely elastic (Euler) buckling governs.'
  ),
  (
    'critical_load',
    (select id from public.standards where code = 'BS EN 1993-1-1' limit 1),
    'Euler critical buckling load',
    'P_{cr} = \dfrac{\pi^2\,E\,I}{L_e^2}',
    '{"P_{cr}":"Euler critical buckling load (kN)","E":"modulus of elasticity (MPa = N/mm^2)","I":"second moment of area (mm^4)","L_e":"effective length (mm)"}'::jsonb,
    'struct.column_buckling', '0.1.0',
    'Elastic critical load of an ideal, initially straight, concentrically loaded column, generalised to any end restraint through the effective length L_e.'
  ),
  (
    'critical_stress',
    (select id from public.standards where code = 'BS EN 1993-1-1' limit 1),
    'Critical (Euler) stress',
    '\sigma_{cr} = \dfrac{P_{cr}}{A} = \dfrac{\pi^2 E}{\lambda^2}',
    '{"\\sigma_{cr}":"critical (Euler) stress (MPa)","P_{cr}":"critical load (N)","A":"cross-sectional area (mm^2)","E":"modulus of elasticity (MPa)","\\lambda":"slenderness ratio"}'::jsonb,
    'struct.column_buckling', '0.1.0',
    'The average axial stress at the critical load. Expressed through the slenderness it is pi^2*E/lambda^2, independent of the section size - the two routes must agree.'
  ),
  (
    'limiting_slenderness',
    (select id from public.standards where code = 'BS EN 1993-1-1' limit 1),
    'Limiting slenderness (Euler validity)',
    '\lambda_1 = \pi\sqrt{\dfrac{E}{f_y}}',
    '{"\\lambda_1":"limiting slenderness separating elastic buckling from yielding","E":"modulus of elasticity (MPa)","f_y":"yield strength (MPa)"}'::jsonb,
    'struct.column_buckling', '0.1.0',
    'At lambda = lambda_1 the Euler stress equals the yield strength. For lambda >= lambda_1 elastic buckling governs; below it the column squashes/yields (inelastic buckling) and the Euler load overestimates capacity.'
  )
on conflict (id) do nothing;

commit;
