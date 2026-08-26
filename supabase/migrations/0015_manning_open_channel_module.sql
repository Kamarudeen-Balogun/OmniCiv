-- 0015_manning_open_channel_module.sql
-- Register the hyd.manning compute module so the manning-open-channel row in
-- method_catalog can be 'live' (its module_key FKs compute_modules.key) and
-- analyses can reference it. Mirrors 0014 (rc_beam_flexure). Idempotent.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'hyd.manning', '0.1.0', 'hyd',
  'schemas/hyd.manning.input.json',
  '["Q","V","R","Fr"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The seven formulas behind the worked steps, cited to Chow, Open-Channel
-- Hydraulics (the standard reference for the Manning uniform-flow relation).
-- standard_id is resolved by the natural key `code`; formula_id on a step is a
-- nullable FK, so the derivation still records cleanly even if the reference
-- library hasn't been seeded.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'manning_area',
    (select id from public.standards where code = 'Chow — Open-Channel Hydraulics' limit 1),
    'Flow cross-sectional area (trapezoidal section)',
    'A = (b + z\,y)\,y',
    '{"A":"flow cross-sectional area (m^2)","b":"channel bottom width (m)","z":"side slope, horizontal run per unit rise","y":"flow (normal) depth (m)"}'::jsonb,
    'hyd.manning', '0.1.0',
    'Area of a trapezoid of base b and top width b+2zy at depth y. Reduces to b*y for a rectangle (z=0) and z*y^2 for a triangle (b=0).'
  ),
  (
    'manning_wetted_perimeter',
    (select id from public.standards where code = 'Chow — Open-Channel Hydraulics' limit 1),
    'Wetted perimeter (trapezoidal section)',
    'P = b + 2y\sqrt{1 + z^2}',
    '{"P":"wetted perimeter (m)","b":"channel bottom width (m)","y":"flow (normal) depth (m)","z":"side slope, horizontal run per unit rise"}'::jsonb,
    'hyd.manning', '0.1.0',
    'Length of the solid boundary in contact with the water: the bed b plus the two sloping sides, each of length y*sqrt(1+z^2).'
  ),
  (
    'manning_hydraulic_radius',
    (select id from public.standards where code = 'Chow — Open-Channel Hydraulics' limit 1),
    'Hydraulic radius',
    'R = \dfrac{A}{P}',
    '{"R":"hydraulic radius (m)","A":"flow cross-sectional area (m^2)","P":"wetted perimeter (m)"}'::jsonb,
    'hyd.manning', '0.1.0',
    'The ratio of flow area to wetted perimeter; the characteristic length in Manning''s resistance law.'
  ),
  (
    'manning_velocity',
    (select id from public.standards where code = 'Chow — Open-Channel Hydraulics' limit 1),
    'Mean velocity (Manning''s equation)',
    'V = \dfrac{1}{n}\,R^{2/3}\,S^{1/2}',
    '{"V":"mean flow velocity (m/s)","n":"Manning roughness coefficient (s.m^{-1/3})","R":"hydraulic radius (m)","S":"channel bed slope (m/m)"}'::jsonb,
    'hyd.manning', '0.1.0',
    'SI form of the Manning (Gauckler-Manning-Strickler) equation, k=1.0. Valid for steady uniform flow where the friction slope equals the bed slope.'
  ),
  (
    'manning_discharge',
    (select id from public.standards where code = 'Chow — Open-Channel Hydraulics' limit 1),
    'Discharge (continuity)',
    'Q = V\,A',
    '{"Q":"discharge (m^3/s)","V":"mean flow velocity (m/s)","A":"flow cross-sectional area (m^2)"}'::jsonb,
    'hyd.manning', '0.1.0',
    'Volumetric flow rate from the continuity equation: mean velocity times flow area.'
  ),
  (
    'manning_froude',
    (select id from public.standards where code = 'Chow — Open-Channel Hydraulics' limit 1),
    'Froude number and flow regime',
    'Fr = \dfrac{V}{\sqrt{g\,A/T}}',
    '{"Fr":"Froude number (dimensionless)","V":"mean flow velocity (m/s)","g":"gravitational acceleration (9.81 m/s^2)","A":"flow cross-sectional area (m^2)","T":"top (free-surface) width (m)"}'::jsonb,
    'hyd.manning', '0.1.0',
    'Ratio of inertial to gravitational forces using the hydraulic (mean) depth A/T. Fr<1 subcritical, Fr=1 critical, Fr>1 supercritical.'
  ),
  (
    'manning_specific_energy',
    (select id from public.standards where code = 'Chow — Open-Channel Hydraulics' limit 1),
    'Specific energy',
    'E = y + \dfrac{V^2}{2g}',
    '{"E":"specific energy head (m)","y":"flow (normal) depth (m)","V":"mean flow velocity (m/s)","g":"gravitational acceleration (9.81 m/s^2)"}'::jsonb,
    'hyd.manning', '0.1.0',
    'Energy head measured relative to the channel bed: depth plus velocity head. The minimum specific energy occurs at critical depth.'
  )
on conflict (id) do nothing;

commit;
