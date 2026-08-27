-- 0025_do_sag_module.sql
-- Register the env.do_sag compute module — Environmental Engineering's FIRST live
-- module (the department was previously dark: 0 live modules). Lets the DO-sag
-- method reference the engine module and lets analyses record its provenance.
-- Mirrors 0024 (vertical_curve). Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the five formulas behind the worked steps for the reference library.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'env.do_sag', '0.1.0', 'env',
  'schemas/env.do_sag.input.json',
  '["do_min","critical_deficit","critical_time","critical_distance","initial_do"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The five formulas behind the worked steps of the Streeter–Phelps oxygen-sag
-- model, cited to Davis & Cornwell, Introduction to Environmental Engineering.
-- standard_id is resolved by the natural key `code`; formula_id on a step is a
-- nullable FK, so the derivation still records cleanly if a reference is absent.
-- variables{} is kept backslash-free (plain sub/superscript notation) so it casts
-- to jsonb; the canonical LaTeX with \dfrac etc. lives in the latex column.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'do_deficit',
    (select id from public.standards where code = 'Davis — Environmental Engineering' limit 1),
    'Streeter–Phelps dissolved-oxygen deficit',
    'D(t) = \dfrac{k_d L_0}{k_r - k_d}\left(e^{-k_d t} - e^{-k_r t}\right) + D_0\,e^{-k_r t}',
    '{"D(t)":"dissolved-oxygen deficit at travel time t (mg/L)","k_d":"deoxygenation-rate constant (1/day)","k_r":"reaeration-rate constant (1/day)","L_0":"ultimate BOD at the mix point (mg/L)","D_0":"initial DO deficit at the mix point (mg/L)","t":"travel time downstream (day)"}'::jsonb,
    'env.do_sag', '0.1.0',
    'The deficit is the difference between saturation and actual dissolved oxygen. Deoxygenation (first term) draws it down as the BOD is exerted; reaeration (the decay on D_0 and the second exponential) restores it. The balance produces the characteristic sag then recovery.'
  ),
  (
    'critical_time',
    (select id from public.standards where code = 'Davis — Environmental Engineering' limit 1),
    'Critical time (travel time to the DO minimum)',
    't_c = \dfrac{1}{k_r - k_d}\,\ln\!\left[\dfrac{k_r}{k_d}\left(1 - \dfrac{D_0\,(k_r - k_d)}{k_d\,L_0}\right)\right]',
    '{"t_c":"critical time — travel time to the DO minimum (day)","k_d":"deoxygenation-rate constant (1/day)","k_r":"reaeration-rate constant (1/day)","L_0":"ultimate BOD at the mix point (mg/L)","D_0":"initial DO deficit (mg/L)"}'::jsonb,
    'env.do_sag', '0.1.0',
    'Setting dD/dt = 0 gives the time at which deoxygenation and reaeration balance — the bottom of the sag. Requires kr > kd; when the initial deficit already exceeds the sag maximum the minimum falls at the outfall (t_c = 0).'
  ),
  (
    'critical_deficit',
    (select id from public.standards where code = 'Davis — Environmental Engineering' limit 1),
    'Critical (maximum) dissolved-oxygen deficit',
    'D_c = \dfrac{k_d}{k_r}\,L_0\,e^{-k_d t_c}',
    '{"D_c":"critical (maximum) DO deficit (mg/L)","k_d":"deoxygenation-rate constant (1/day)","k_r":"reaeration-rate constant (1/day)","L_0":"ultimate BOD at the mix point (mg/L)","t_c":"critical time (day)"}'::jsonb,
    'env.do_sag', '0.1.0',
    'Evaluating the sag equation at t_c collapses to this compact form. It is the largest oxygen deficit anywhere along the reach, and equals D(t_c) from the full equation — the module cross-checks the two.'
  ),
  (
    'do_minimum',
    (select id from public.standards where code = 'Davis — Environmental Engineering' limit 1),
    'Minimum dissolved oxygen',
    'DO_{min} = DO_{sat} - D_c',
    '{"DO_min":"minimum dissolved oxygen along the reach (mg/L)","DO_sat":"saturation dissolved oxygen at the stream temperature (mg/L)","D_c":"critical (maximum) deficit (mg/L)"}'::jsonb,
    'env.do_sag', '0.1.0',
    'The lowest dissolved oxygen the reach experiences. Compared against the applicable aquatic-life standard (commonly a warm-water minimum near 4–5 mg/L) it decides whether the discharge is acceptable.'
  ),
  (
    'critical_distance',
    (select id from public.standards where code = 'Davis — Environmental Engineering' limit 1),
    'Critical distance downstream',
    'x_c = u\,t_c',
    '{"x_c":"distance downstream to the DO minimum","u":"mean stream velocity","t_c":"critical time (day)"}'::jsonb,
    'env.do_sag', '0.1.0',
    'Advecting the critical time at the mean stream velocity locates the sag as a distance below the outfall — where a monitoring station or the most sensitive reach would be assessed.'
  )
on conflict (id) do nothing;

commit;
