-- 0013_direct_shear_module.sql
-- Register the geotech.direct_shear compute module so the direct-shear row in
-- method_catalog can be 'live' (its module_key FKs compute_modules.key) and
-- analyses can reference it. Mirrors 0012 (particle_size). Idempotent.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'geotech.direct_shear', '0.1.0', 'geotech',
  'schemas/geotech.direct_shear.input.json',
  '["phi","c","R2"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The three formulas behind the worked steps, cited to BS 1377-7 (Shear strength
-- tests — total stress, small shear box). standard_id is resolved by the natural
-- key `code`; formula_id on a step is a nullable FK, so the derivation still
-- records cleanly even if the reference library hasn't been seeded.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'coulomb_envelope',
    (select id from public.standards where code = 'BS 1377-7' limit 1),
    'Mohr–Coulomb failure envelope (peak strength)',
    '\tau = c + \sigma_n\,\tan\varphi',
    '{"\\tau":"peak shear stress at failure (kPa)","c":"cohesion intercept (kPa)","\\sigma_n":"normal (effective) stress (kPa)","\\varphi":"angle of shearing resistance (deg)"}'::jsonb,
    'geotech.direct_shear', '0.1.0',
    'Straight least-squares line fitted to the peak (sigma_n, tau) points; its slope is tan(phi) and its tau-axis intercept is c. R^2 measures how linear the envelope is over the tested range.'
  ),
  (
    'friction_angle',
    (select id from public.standards where code = 'BS 1377-7' limit 1),
    'Angle of shearing resistance from the envelope slope',
    '\varphi = \arctan(m)',
    '{"\\varphi":"angle of shearing resistance (deg)","m":"envelope slope, tan(phi)"}'::jsonb,
    'geotech.direct_shear', '0.1.0',
    'The fitted slope m equals tan(phi); phi is its arctangent, reported in degrees.'
  ),
  (
    'cohesion_intercept',
    (select id from public.standards where code = 'BS 1377-7' limit 1),
    'Cohesion intercept from the envelope',
    'c = b = \tau\big|_{\sigma_n = 0}',
    '{"c":"cohesion intercept (kPa)","b":"fitted intercept of the envelope (kPa)","\\sigma_n":"normal stress (kPa)"}'::jsonb,
    'geotech.direct_shear', '0.1.0',
    'The envelope intercept at zero normal stress; a small negative value from scatter is reported as-is, not clipped.'
  )
on conflict (id) do nothing;

commit;
