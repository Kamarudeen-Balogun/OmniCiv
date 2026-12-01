-- 20261201120000_register_load_combinations_module.sql
-- Register the struct.load_combinations compute module (load-case
-- combinations to EN 1990 Eq. 6.10 / SLS and ASCE/SEI 7-16 §2.3/§2.4) so the
-- load-combinations method can be 'live' (its module_key FKs
-- compute_modules.key) and analyses can record its provenance. Mirrors 0028
-- (column_buckling) and 20261130211500 (frame).
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so
-- this migration deliberately does NOT touch method_catalog; it only seeds the
-- engine module row + the formulas behind the worked steps for the reference
-- library.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'struct.load_combinations', '0.1.0', 'struct',
  'schemas/struct.load_combinations.input.json',
  '["governing_uls","governing_sls_characteristic","governing_sls_frequent","sls_quasi_permanent","governing_lrfd","governing_asd","combinations"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The seven formulas behind the worked steps. standard_id is resolved by the
-- natural key `code`; formula_id on a step is a nullable FK, so the derivation
-- still records cleanly even if the reference library hasn't been seeded.
-- variables{} doubles every backslash so it casts to jsonb; the canonical LaTeX
-- with \dfrac etc. lives in the latex column.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'ec0_uls_610',
    (select id from public.standards where code = 'BS EN 1990' limit 1),
    'ULS combination — EN 1990 Eq. 6.10',
    'E_d = \\gamma_G\\,G_k + \\gamma_Q\\,Q_{k,1} + \\sum \\gamma_Q\\,\\psi_{0,i}\\,Q_{k,i}',
    '{"E_d":"design value of the effect (ULS)","\\\\gamma_G":"partial factor on permanent actions (1.35 unfavourable, 1.0 favourable)","G_k":"characteristic permanent (dead) effect","\\\\gamma_Q":"partial factor on variable actions (1.5)","Q_{k,1}":"characteristic leading variable effect","\\\\psi_{0,i}":"combination factor of the i-th accompanying variable action","Q_{k,i}":"characteristic accompanying variable effect"}'::jsonb,
    'struct.load_combinations', '0.1.0',
    'EN 1990 §6.4.3.2 Eq. 6.10: the general ULS expression for persistent and transient design situations. Each variable action is taken as leading in turn; γG = 1.35 unfavourable, 1.0 favourable. The 6.10a/6.10b twin expressions are not in v0.1.0.'
  ),
  (
    'ec0_sls_characteristic',
    (select id from public.standards where code = 'BS EN 1990' limit 1),
    'SLS characteristic combination — EN 1990 Eq. 6.14b',
    'E_d = G_k + Q_{k,1} + \\sum \\psi_{0,i}\\,Q_{k,i}',
    '{"E_d":"design value of the effect (SLS, characteristic)","G_k":"characteristic permanent (dead) effect","Q_{k,1}":"characteristic leading variable effect","\\\\psi_{0,i}":"combination factor of the i-th accompanying variable action","Q_{k,i}":"characteristic accompanying variable effect"}'::jsonb,
    'struct.load_combinations', '0.1.0',
    'EN 1990 §6.5.3 Eq. 6.14b: the characteristic combination, used for irreversible limit states (e.g. crack control in some checks).'
  ),
  (
    'ec0_sls_frequent',
    (select id from public.standards where code = 'BS EN 1990' limit 1),
    'SLS frequent combination — EN 1990 Eq. 6.15b',
    'E_d = G_k + \\psi_{1,1}\\,Q_{k,1} + \\sum \\psi_{2,i}\\,Q_{k,i}',
    '{"E_d":"design value of the effect (SLS, frequent)","G_k":"characteristic permanent (dead) effect","\\\\psi_{1,1}":"frequent factor of the leading variable action","Q_{k,1}":"characteristic leading variable effect","\\\\psi_{2,i}":"quasi-permanent factor of the i-th accompanying variable action","Q_{k,i}":"characteristic accompanying variable effect"}'::jsonb,
    'struct.load_combinations', '0.1.0',
    'EN 1990 §6.5.3 Eq. 6.15b: the frequent combination, used for reversible limit states.'
  ),
  (
    'ec0_sls_quasi_permanent',
    (select id from public.standards where code = 'BS EN 1990' limit 1),
    'SLS quasi-permanent combination — EN 1990 Eq. 6.16b',
    'E_d = G_k + \\sum \\psi_{2,i}\\,Q_{k,i}',
    '{"E_d":"design value of the effect (SLS, quasi-permanent)","G_k":"characteristic permanent (dead) effect","\\\\psi_{2,i}":"quasi-permanent factor of the i-th variable action","Q_{k,i}":"characteristic variable effect"}'::jsonb,
    'struct.load_combinations', '0.1.0',
    'EN 1990 §6.5.3 Eq. 6.16b: the quasi-permanent combination, used for long-term effects (deflection, settlement).'
  ),
  (
    'ec0_psi_factors',
    (select id from public.standards where code = 'BS EN 1990' limit 1),
    'Combination factors ψ — EN 1990 Table A1.1',
    '\\psi_0,\\ \\psi_1,\\ \\psi_2\\ \\text{per imposed-load category}',
    '{"\\\\psi_0":"combination factor (characteristic combination)","\\\\psi_1":"frequent factor","\\\\psi_2":"quasi-permanent factor"}'::jsonb,
    'struct.load_combinations', '0.1.0',
    'EN 1990 Table A1.1: ψ factors by imposed-load category — A/B domestic & office 0.7/0.5/0.3, C/D congregation & shopping 0.7/0.7/0.6, E storage 1.0/0.9/0.8, H roofs 0/0/0; wind 0.6/0.2/0, snow (altitude ≤ 1000 m) 0.5/0.2/0.'
  ),
  (
    'asce_lrfd',
    (select id from public.standards where code = 'ASCE 7' limit 1),
    'LRFD load combinations — ASCE/SEI 7-16 §2.3',
    '1.4D;\\ 1.2D+1.6L+0.5(L_r,S,R);\\ 1.2D+1.6(L_r,S,R)+(L,0.5W);\\ 1.2D+1.0W+L+0.5(L_r,S,R);\\ 1.2D+1.0E+L+0.2S;\\ 0.9D+1.0W;\\ 0.9D+1.0E',
    '{"D":"dead load effect","L":"live (imposed) load effect","L_r":"roof live load effect","S":"snow load effect","R":"rain load effect","W":"wind load effect","E":"seismic (earthquake) load effect"}'::jsonb,
    'struct.load_combinations', '0.1.0',
    'ASCE/SEI 7-16 §2.3.1: the seven LRFD combinations. Where the code writes (Lr, S or R) the largest of the three sums governs; where it writes (L or 0.5W) the larger governs.'
  ),
  (
    'asce_asd',
    (select id from public.standards where code = 'ASCE 7' limit 1),
    'ASD load combinations — ASCE/SEI 7-16 §2.4',
    'D;\\ D+L;\\ D+(L_r,S,R);\\ D+0.75L+0.75(L_r,S,R);\\ D+(0.6W,0.7E);\\ D+0.75L+0.75(0.6W)+0.75(L_r,S,R);\\ D+0.75L+0.75(0.7E)+0.75S;\\ 0.6D+0.6W;\\ 0.6D+0.7E',
    '{"D":"dead load effect","L":"live (imposed) load effect","L_r":"roof live load effect","S":"snow load effect","R":"rain load effect","W":"wind load effect","E":"seismic (earthquake) load effect"}'::jsonb,
    'struct.load_combinations', '0.1.0',
    'ASCE/SEI 7-16 §2.4.1: the nine ASD combinations. Where the code writes (Lr, S or R) the largest of the three sums governs; where it writes (0.6W or 0.7E) the larger governs.'
  )
on conflict (id) do nothing;

commit;
