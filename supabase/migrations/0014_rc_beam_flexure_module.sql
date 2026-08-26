-- 0014_rc_beam_flexure_module.sql
-- Register the struct.rc_beam_flexure compute module so the rc-beam-flexure row
-- in method_catalog can be 'live' (its module_key FKs compute_modules.key) and
-- analyses can reference it. Mirrors 0013 (direct_shear). Idempotent.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'struct.rc_beam_flexure', '0.1.0', 'struct',
  'schemas/struct.rc_beam_flexure.input.json',
  '["M_Rd","x","z","x_over_d","rho"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The five formulas behind the worked steps, cited to Eurocode 2
-- (BS EN 1992-1-1: §3.1.7 rectangular stress block, §6.1 ULS bending).
-- standard_id is resolved by the natural key `code`; formula_id on a step is a
-- nullable FK, so the derivation still records cleanly even if the reference
-- library hasn't been seeded.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'rc_fcd',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Design compressive strength of concrete',
    'f_{cd} = \dfrac{\alpha_{cc}\,f_{ck}}{\gamma_c}',
    '{"f_{cd}":"design concrete compressive strength (MPa)","\\alpha_{cc}":"long-term / loading coefficient (EC2 recommends 0.85)","f_{ck}":"characteristic cylinder strength (MPa)","\\gamma_c":"partial factor for concrete (1.5)"}'::jsonb,
    'struct.rc_beam_flexure', '0.1.0',
    'EC2 §3.1.6. alpha_cc accounts for long-term effects and the way the load is applied; gamma_c is the concrete material partial factor at the ULS.'
  ),
  (
    'rc_fyd',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Design yield strength of reinforcement',
    'f_{yd} = \dfrac{f_{yk}}{\gamma_s}',
    '{"f_{yd}":"design steel yield strength (MPa)","f_{yk}":"characteristic yield strength (MPa)","\\gamma_s":"partial factor for reinforcing steel (1.15)"}'::jsonb,
    'struct.rc_beam_flexure', '0.1.0',
    'EC2 §3.2.7. The horizontal top branch of the design stress-strain curve is assumed (no strain hardening).'
  ),
  (
    'rc_neutral_axis',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Neutral-axis depth from horizontal equilibrium',
    'x = \dfrac{A_s\,f_{yd}}{\eta\,f_{cd}\,b\,\lambda}',
    '{"x":"neutral-axis depth (mm)","A_s":"area of tension reinforcement (mm^2)","f_{yd}":"design steel strength (MPa)","\\eta":"stress-block intensity factor (1.0 for f_ck<=50 MPa)","f_{cd}":"design concrete strength (MPa)","b":"section width (mm)","\\lambda":"stress-block depth factor (0.8 for f_ck<=50 MPa)"}'::jsonb,
    'struct.rc_beam_flexure', '0.1.0',
    'Equates the concrete compression eta*f_cd*b*(lambda*x) to the steel tension A_s*f_yd (EC2 §3.1.7). A ductile singly-reinforced section requires x/d <= 0.45.'
  ),
  (
    'rc_lever_arm',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Lever arm of the internal couple',
    'z = \min\!\left(d - \tfrac{\lambda x}{2},\; 0.95\,d\right)',
    '{"z":"lever arm (mm)","d":"effective depth to tension steel (mm)","\\lambda":"stress-block depth factor","x":"neutral-axis depth (mm)"}'::jsonb,
    'struct.rc_beam_flexure', '0.1.0',
    'Distance between the concrete compression resultant (at lambda*x/2 below the compression face) and the steel tension. Capped at 0.95d per common EC2 detailing practice.'
  ),
  (
    'rc_moment_resistance',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Design moment of resistance',
    'M_{Rd} = A_s\,f_{yd}\,z',
    '{"M_{Rd}":"design moment of resistance (kN.m)","A_s":"area of tension reinforcement (mm^2)","f_{yd}":"design steel strength (MPa)","z":"lever arm (mm)"}'::jsonb,
    'struct.rc_beam_flexure', '0.1.0',
    'The steel tension force acting over the lever arm z. Governs when the section is under-reinforced (steel yields first), which the engine verifies.'
  )
on conflict (id) do nothing;

commit;
