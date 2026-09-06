-- 0031_rc_column_module.sql
-- Register the struct.rc_column compute module (axial–moment N–M interaction of
-- a short RC column, EC2 rectangular stress block + ACI 318 Whitney block, for a
-- rectangular or circular section, solving for the moment capacity at an axial
-- load or checking a demand pair) so the rc-column method can be 'live' (its
-- module_key FKs compute_modules.key) and analyses can record its provenance.
-- Mirrors 0030 (rc_beam_shear) — the direct column sibling. Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the formulas behind the worked steps for the reference library.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'struct.rc_column', '0.1.0', 'struct',
  'schemas/struct.rc_column.input.json',
  '["M_Rd","N_Ed","c","e","N_0","N_bal","M_bal","M_0","N_t","phi","utilization"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- ACI 318 as a citable standard (US practice) so the ACI formulas resolve their
-- standard_id. Idempotent by natural key `code` (also inserted by 0030).
insert into public.standards (id, family, code, title, edition_year, region, license_note)
values (
  '00000000-0000-0000-0000-0000000000a3', 'building-codes', 'ACI 318',
  'Building Code Requirements for Structural Concrete', 2019, 'US',
  'Citation only — consult the official ACI 318 for design use'
)
on conflict (id) do nothing;

-- The formulas behind the worked steps. The EC2 interaction is cited to
-- BS EN 1992-1-1 §6.1; the ACI terms to ACI 318 §22.2 / §22.4. standard_id is
-- resolved by the natural key `code`; formula_id on a step is a nullable FK, so a
-- derivation still records cleanly even if the reference library isn't seeded.
-- variables{} doubles every backslash so it casts to jsonb; the canonical LaTeX
-- with \dfrac, \sqrt etc. lives in the latex column.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'rc_col_fcd',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Design strengths and stress-block factors (EC2)',
    'f_{cd}=\dfrac{\alpha_{cc}f_{ck}}{\gamma_c},\ f_{yd}=\dfrac{f_{yk}}{\gamma_s},\ (\lambda,\eta,\varepsilon_{cu})',
    '{"f_{cd}":"design concrete compressive strength (MPa)","\\alpha_{cc}":"long-term/loading coefficient (0.85)","f_{ck}":"characteristic cylinder strength (MPa)","\\gamma_c":"partial factor for concrete","f_{yd}":"design steel yield strength (MPa)","f_{yk}":"characteristic steel yield (MPa)","\\gamma_s":"partial factor for steel","\\lambda":"stress-block depth factor","\\eta":"stress-block intensity factor","\\varepsilon_{cu}":"ultimate concrete strain"}'::jsonb,
    'struct.rc_column', '0.1.0',
    'EC2 §3.1.7 rectangular stress block: effective depth lambda*x at stress eta*f_cd, with the crushing strain eps_cu.'
  ),
  (
    'aci_beta1',
    (select id from public.standards where code = 'ACI 318' limit 1),
    'Whitney stress-block factors (ACI 318)',
    '\sigma = 0.85 f''_c,\quad \beta_1,\quad \varepsilon_{cu}=0.003',
    '{"\\sigma":"uniform stress in the Whitney block (MPa)","f''_c":"specified compressive strength (MPa)","\\beta_1":"stress-block depth factor a = beta_1*c","\\varepsilon_{cu}":"ultimate concrete strain (0.003)"}'::jsonb,
    'struct.rc_column', '0.1.0',
    'ACI 318 §22.2.2.4: equivalent rectangular (Whitney) block of depth a = beta_1*c at 0.85 f''c, with eps_cu = 0.003.'
  ),
  (
    'rc_col_section',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Section properties and reinforcement layers',
    'A_g,\ A_{st},\ \text{layers }(A_{si}, d_i),\ y_c',
    '{"A_g":"gross concrete area (mm^2)","A_{st}":"total longitudinal steel area (mm^2)","A_{si}":"area of a reinforcement layer (mm^2)","d_i":"depth of a layer from the compression face (mm)","y_c":"depth of the section centroid (mm)"}'::jsonb,
    'struct.rc_column', '0.1.0',
    'The gross area, total steel and the depth of each reinforcement layer set up the strain-compatibility integration.'
  ),
  (
    'rc_col_squash',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Squash load and pure-tension anchors',
    'N_0 = \sigma(A_g-A_{st}) + f_{yd}A_{st},\quad N_t = -f_{yd}A_{st}',
    '{"N_0":"squash (pure axial) load (kN)","\\sigma":"concrete design stress (MPa)","A_g":"gross concrete area (mm^2)","A_{st}":"total steel area (mm^2)","f_{yd}":"design steel yield (MPa)","N_t":"pure-tension capacity (kN, negative)"}'::jsonb,
    'struct.rc_column', '0.1.0',
    'The two axial anchors of the interaction diagram: full concrete + steel in compression (N_0), and all steel yielding in tension (N_t).'
  ),
  (
    'rc_col_balanced',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Balanced point (extreme steel yields as concrete crushes)',
    'c_{bal} = \dfrac{\varepsilon_{cu}}{\varepsilon_{cu}+\varepsilon_{y}}\,d',
    '{"c_{bal}":"neutral-axis depth at the balanced point (mm)","\\varepsilon_{cu}":"ultimate concrete strain","\\varepsilon_{y}":"steel yield strain f_yd/E_s","d":"effective depth to the extreme tension steel (mm)"}'::jsonb,
    'struct.rc_column', '0.1.0',
    'The balanced point is where the extreme tension steel just reaches yield as the concrete crushes — the transition between tension- and compression-controlled behaviour.'
  ),
  (
    'rc_col_pure_bending',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Pure-bending capacity (N = 0)',
    '\text{find } c:\; N_{d}(c) = 0 \Rightarrow M_0',
    '{"c":"neutral-axis depth (mm)","N_d(c)":"design axial force at depth c (kN)","M_0":"pure-bending moment capacity (kN.m)"}'::jsonb,
    'struct.rc_column', '0.1.0',
    'The moment capacity when the net axial force is zero — the section acting as a beam.'
  ),
  (
    'rc_col_capacity',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Moment capacity at the axial demand',
    '\text{find } c:\; N_d(c) = N_{Ed} \Rightarrow M_{Rd} = M_d(c)',
    '{"c":"neutral-axis depth (mm)","N_d(c)":"design axial force at depth c (kN)","N_{Ed}":"factored axial demand (kN)","M_{Rd}":"moment of resistance at N_Ed (kN.m)","M_d(c)":"design moment at depth c (kN.m)"}'::jsonb,
    'struct.rc_column', '0.1.0',
    'The design question: the neutral-axis depth whose design axial force matches N_Ed gives the moment capacity M_Rd at that axial load.'
  ),
  (
    'rc_col_utilization',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'Utilisation against the interaction envelope',
    '\text{util} = \dfrac{M_{Ed}}{M_{Rd}} \le 1',
    '{"util":"demand/capacity ratio","M_{Ed}":"factored moment demand (kN.m)","M_{Rd}":"moment of resistance at the same axial load (kN.m)"}'::jsonb,
    'struct.rc_column', '0.1.0',
    'A demand pair (N_Ed, M_Ed) is inside the envelope when M_Ed does not exceed the moment capacity M_Rd found at that axial load.'
  ),
  (
    'rc_col_interaction',
    (select id from public.standards where code = 'BS EN 1992-1-1' limit 1),
    'N–M interaction diagram (strain compatibility)',
    'M_{Rd} = M(c)\big|_{N(c) = N_{Ed}}',
    '{"M_{Rd}":"moment of resistance (kN.m)","N(c)":"axial force as a function of neutral-axis depth (kN)","N_{Ed}":"factored axial demand (kN)","c":"neutral-axis depth (mm)"}'::jsonb,
    'struct.rc_column', '0.1.0',
    'The interaction envelope is swept by varying the neutral-axis depth c from pure tension to the squash load, each c a compatible (N, M) pair.'
  )
on conflict (id) do nothing;

commit;
