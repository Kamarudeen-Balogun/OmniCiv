-- 0030_rc_beam_shear_module.sql
-- Register the struct.rc_beam_shear compute module (shear resistance / required
-- links of an RC beam, EC2 variable-strut-inclination truss + ACI 318 V_c+V_s)
-- so the rc-beam-shear method can be 'live' (its module_key FKs
-- compute_modules.key) and analyses can record its provenance. Mirrors 0014
-- (rc_beam_flexure) — the direct shear sibling. Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the formulas behind the worked steps for the reference library.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'struct.rc_beam_shear', '0.1.0', 'struct',
  'schemas/struct.rc_beam_shear.input.json',
  '["V_Rd","asw_s","theta","V_Rd_max","V_Rd_c","V_c","V_s"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- ACI 318 as a citable standard (US practice) so the ACI shear formulas resolve
-- their standard_id. Idempotent by natural key `code`.
insert into public.standards (id, family, code, title, edition_year, region, license_note)
values (
  '00000000-0000-0000-0000-0000000000a3', 'building-codes', 'ACI 318',
  'Building Code Requirements for Structural Concrete', 2019, 'US',
  'Citation only — consult the official ACI 318 for design use'
)
on conflict (id) do nothing;

-- The formulas behind the worked steps. EC2 variable-strut-inclination method is
-- cited to BS EN 1992-1-1 §6.2; the ACI terms to ACI 318 §22.5. standard_id is
-- resolved by the natural key `code`; formula_id on a step is a nullable FK, so a
-- derivation still records cleanly even if the reference library isn't seeded.
-- variables{} doubles every backslash so it casts to jsonb; the canonical LaTeX
-- with \dfrac, \sqrt etc. lives in the latex column.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'rcs_lever_arm',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Lever arm for shear',
    'z \approx 0.9\,d',
    '{"z":"inner lever arm of the truss (mm)","d":"effective depth to the tension steel (mm)"}'::jsonb,
    'struct.rc_beam_shear', '0.1.0',
    'The tension chord and compression chord of the truss are z apart; EC2 §6.2.3 permits z = 0.9 d for members without axial force.'
  ),
  (
    'rcs_nu1',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Strength-reduction factor for cracked concrete in shear',
    '\nu_1 = 0.6\left(1 - \dfrac{f_{ck}}{250}\right)',
    '{"\\nu_1":"strength reduction factor for concrete cracked in shear","f_{ck}":"concrete cylinder strength (MPa)"}'::jsonb,
    'struct.rc_beam_shear', '0.1.0',
    'Diagonally cracked web concrete carries less than its uniaxial strength; nu_1 reduces f_cd for the strut-crushing check (EC2 §6.2.3(3)).'
  ),
  (
    'rcs_fywd',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Design yield strength of shear links',
    'f_{ywd} = \dfrac{f_{ywk}}{\gamma_s}',
    '{"f_{ywd}":"design yield strength of the links (MPa)","f_{ywk}":"characteristic yield strength of the links (MPa)","\\gamma_s":"partial factor for reinforcing steel"}'::jsonb,
    'struct.rc_beam_shear', '0.1.0',
    'The links are assumed to reach their design yield strength at the ultimate limit state.'
  ),
  (
    'rcs_vrd_c',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Concrete-alone shear resistance',
    'V_{Rd,c} = \left[C_{Rd,c}\,k\,(100\,\rho_l\,f_{ck})^{1/3} + 0.15\,\sigma_{cp}\right] b_w\,d',
    '{"V_{Rd,c}":"shear resistance without designed links (kN)","C_{Rd,c}":"0.18/gamma_c","k":"size factor 1+sqrt(200/d)<=2.0","\\rho_l":"longitudinal tension-steel ratio A_sl/(b_w d)<=0.02","\\sigma_{cp}":"axial stress N_Ed/A_c (MPa)","b_w":"web width (mm)","d":"effective depth (mm)"}'::jsonb,
    'struct.rc_beam_shear', '0.1.0',
    'If V_Ed <= V_Rd,c the member needs only minimum links; otherwise the full variable-strut truss carries the shear (EC2 §6.2.2).'
  ),
  (
    'rcs_vrd_s',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Shear link (tie) resistance',
    'V_{Rd,s} = \dfrac{A_{sw}}{s}\,z\,f_{ywd}\,\cot\theta',
    '{"V_{Rd,s}":"resistance governed by the yielding links (kN)","A_{sw}":"area of the links per set (mm^2)","s":"link spacing along the member (mm)","z":"lever arm (mm)","f_{ywd}":"design yield strength of links (MPa)","\\theta":"strut inclination (deg)"}'::jsonb,
    'struct.rc_beam_shear', '0.1.0',
    'The links act as the tension members of the truss; a flatter strut (larger cot theta) engages more links and raises this resistance.'
  ),
  (
    'rcs_vrd_max',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Web-crushing (strut) limit',
    'V_{Rd,max} = \dfrac{\alpha_{cw}\,b_w\,z\,\nu_1\,f_{cd}}{\cot\theta + \tan\theta}',
    '{"V_{Rd,max}":"resistance limited by crushing of the concrete struts (kN)","\\alpha_{cw}":"coefficient for the stress state in the compression chord","b_w":"web width (mm)","z":"lever arm (mm)","\\nu_1":"strength reduction factor","f_{cd}":"design concrete strength (MPa)","\\theta":"strut inclination (deg)"}'::jsonb,
    'struct.rc_beam_shear', '0.1.0',
    'The diagonal concrete struts must not crush. If V_Ed exceeds V_Rd,max even at theta=45deg the web is too small — no amount of links helps.'
  ),
  (
    'rcs_strut_angle',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Strut inclination selection',
    '\cot\theta + \tan\theta = \dfrac{\alpha_{cw}\,b_w\,z\,\nu_1\,f_{cd}}{V_{Ed}}',
    '{"\\theta":"strut inclination, 21.8deg (cot=2.5) to 45deg (cot=1.0)","V_{Ed}":"design shear force (kN)"}'::jsonb,
    'struct.rc_beam_shear', '0.1.0',
    'The flattest strut (theta=21.8deg) minimises the links; it is steepened only when the strut-crushing limit at cot theta=2.5 is exceeded.'
  ),
  (
    'rcs_asw_req',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Required link intensity',
    '\dfrac{A_{sw}}{s} = \dfrac{V_{Ed}}{z\,f_{ywd}\,\cot\theta}',
    '{"A_{sw}/s":"required link area per unit length (mm^2/mm)","V_{Ed}":"design shear force (kN)","z":"lever arm (mm)","f_{ywd}":"design yield of links (MPa)","\\theta":"strut inclination (deg)"}'::jsonb,
    'struct.rc_beam_shear', '0.1.0',
    'Rearranges V_Rd,s = V_Ed for the link intensity; the chosen bar area and spacing must give at least this A_sw/s and meet the minimum.'
  ),
  (
    'rcs_min_links',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Minimum shear reinforcement',
    '\left(\dfrac{A_{sw}}{s}\right)_{min} = \dfrac{0.08\sqrt{f_{ck}}}{f_{ywk}}\,b_w',
    '{"(A_{sw}/s)_{min}":"minimum link intensity (mm^2/mm)","f_{ck}":"concrete strength (MPa)","f_{ywk}":"link yield strength (MPa)","b_w":"web width (mm)"}'::jsonb,
    'struct.rc_beam_shear', '0.1.0',
    'EC2 §9.2.2 minimum shear reinforcement for beams (vertical links), independent of the demand.'
  ),
  (
    'aci_vc',
    (select id from public.standards where code = 'ACI 318' limit 1),
    'Concrete shear contribution (ACI 318)',
    'V_c = 0.17\,\lambda\sqrt{f''_c}\,b_w\,d',
    '{"V_c":"concrete shear contribution (kN)","\\lambda":"lightweight-concrete factor (1.0 normalweight)","f''_c":"specified compressive strength (MPa)","b_w":"web width (mm)","d":"effective depth (mm)"}'::jsonb,
    'struct.rc_beam_shear', '0.1.0',
    'ACI 318 §22.5 simplified concrete contribution for non-prestressed members (SI form).'
  ),
  (
    'aci_vs',
    (select id from public.standards where code = 'ACI 318' limit 1),
    'Stirrup shear contribution (ACI 318)',
    'V_s = \dfrac{A_v\,f_{yt}\,d}{s}',
    '{"V_s":"stirrup shear contribution (kN)","A_v":"area of shear reinforcement per set (mm^2)","f_{yt}":"stirrup yield strength (MPa)","d":"effective depth (mm)","s":"stirrup spacing (mm)"}'::jsonb,
    'struct.rc_beam_shear', '0.1.0',
    'ACI 318 §22.5.10.5.3 — the truss/stirrup term, capped at 0.66 sqrt(f''c) b_w d to prevent web crushing.'
  ),
  (
    'aci_vn',
    (select id from public.standards where code = 'ACI 318' limit 1),
    'Design shear strength (ACI 318)',
    '\phi V_n = \phi\,(V_c + V_s)',
    '{"\\phi V_n":"design shear strength (kN)","\\phi":"strength-reduction factor 0.75 for shear","V_c":"concrete contribution (kN)","V_s":"stirrup contribution (kN)"}'::jsonb,
    'struct.rc_beam_shear', '0.1.0',
    'ACI 318 §22.5.1: the factored shear V_u must not exceed phi V_n = phi (V_c + V_s).'
  )
on conflict (id) do nothing;

commit;
