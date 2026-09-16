-- 0032_bearing_capacity_module.sql
-- Register the geotech.bearing_capacity compute module (ultimate, net and
-- allowable bearing capacity of a SHALLOW foundation from the three-term
-- equation q_ult = c·N_c·s_c·d_c·i_c + q·N_q·s_q·d_q·i_q + ½γB·N_γ·s_γ·d_γ·i_γ —
-- for any footing shape (strip / square / circular / rectangular), drained or
-- undrained, by Terzaghi, Meyerhof or Eurocode 7, solving for the capacity of a
-- footing OR the least footing size that carries a load) so the bearing-capacity
-- method can be 'live' (its module_key FKs compute_modules.key) and analyses can
-- record its provenance. Mirrors 0031 (rc_column) — the geotech sibling. Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the formulas behind the worked steps for the reference library.
-- The DB registry uses the short domain 'geotech' (matching the sibling geotech
-- modules); the engine registers the long form 'geotechnical' — a pre-existing
-- split kept intact here.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'geotech.bearing_capacity', '0.1.0', 'geotech',
  'schemas/geotech.bearing_capacity.input.json',
  '["B","L","q_ult","q_net_ult","q_allow","Q_allow","q_Rd","R_d","utilization","FS_mob","Nc","Nq","Ngamma"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The formulas behind the worked steps. Terzaghi's superposition is cited to his
-- own text; the general Meyerhof factors, corrections and working-stress terms to
-- Das (a standard geotech reference); the Eurocode 7 partial-factor and design-
-- resistance terms to BS EN 1997-1 Annex D. standard_id is resolved by the natural
-- key `code`; formula_id on a step is a nullable FK, so a derivation still records
-- cleanly even if the reference library isn't seeded. variables{} doubles every
-- backslash so it casts to jsonb; the canonical LaTeX (with \dfrac, \tan, etc.)
-- lives in the latex column.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'bc_factors',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Bearing-capacity factors N_c, N_q, N_γ',
    'N_q=e^{\pi\tan\varphi}\tan^2\!\left(45+\tfrac{\varphi}{2}\right),\ N_c=(N_q-1)\cot\varphi,\ N_\gamma=(N_q-1)\tan(1.4\varphi)',
    '{"N_c":"cohesion bearing-capacity factor","N_q":"surcharge bearing-capacity factor","N_\\gamma":"self-weight bearing-capacity factor","\\varphi":"angle of shearing resistance (degrees)"}'::jsonb,
    'geotech.bearing_capacity', '0.1.0',
    'The factors depend only on phi. Meyerhof and EC7 share N_q = e^(pi*tan phi)*tan^2(45+phi/2) and N_c = (N_q-1)cot phi; Meyerhof N_gamma=(N_q-1)tan(1.4 phi), EC7 N_gamma=2(N_q-1)tan phi, Terzaghi its own closed form. Undrained phi=0: N_c=5.14 (5.7 Terzaghi), N_q=1, N_gamma=0.'
  ),
  (
    'bc_terzaghi_general',
    (select id from public.standards where code = 'Terzaghi — Soil Mechanics' limit 1),
    'Terzaghi three-term bearing capacity',
    'q_{ult}=c\,N_c\,s_c + q\,N_q + \tfrac12\,\gamma B\,N_\gamma\,s_\gamma,\qquad q=\gamma D_f',
    '{"q_{ult}":"ultimate bearing capacity (kPa)","c":"cohesion c-prime or c_u (kPa)","N_c":"cohesion factor","s_c":"cohesion shape factor","q":"surcharge = gamma*D_f (kPa)","N_q":"surcharge factor","\\gamma":"soil unit weight (kN/m^3)","B":"footing width (m)","N_\\gamma":"self-weight factor","s_\\gamma":"self-weight shape factor","D_f":"founding depth (m)"}'::jsonb,
    'geotech.bearing_capacity', '0.1.0',
    'Terzaghi (1943) three-term superposition with empirical shape constants (square uses 0.4*gamma*B*N_gamma, circular 0.3); no depth or inclination factors in his theory.'
  ),
  (
    'bc_meyerhof_general',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Meyerhof general bearing-capacity equation',
    'q_{ult}=c\,N_c s_c d_c i_c + q\,N_q s_q d_q i_q + \tfrac12\,\gamma B\,N_\gamma s_\gamma d_\gamma i_\gamma',
    '{"q_{ult}":"ultimate bearing capacity (kPa)","c":"cohesion (kPa)","q":"surcharge gamma*D_f (kPa)","\\gamma":"unit weight (kN/m^3)","B":"footing width (m)","s_{c,q,\\gamma}":"shape factors","d_{c,q,\\gamma}":"depth factors","i_{c,q,\\gamma}":"load-inclination factors"}'::jsonb,
    'geotech.bearing_capacity', '0.1.0',
    'Meyerhof (1963) general equation: each of the cohesion, surcharge and self-weight terms is multiplied by a shape (s), depth (d) and load-inclination (i) factor.'
  ),
  (
    'bc_ec7_general',
    (select id from public.standards where code = 'BS EN 1997-1' limit 1),
    'Eurocode 7 drained/undrained bearing resistance (Annex D)',
    'R/A'' = c''\,N_c s_c i_c + q''\,N_q s_q i_q + \tfrac12\,\gamma'' B''\,N_\gamma s_\gamma i_\gamma',
    '{"R/A-prime":"bearing resistance per unit effective area (kPa)","c-prime":"design effective cohesion (kPa)","q-prime":"design effective overburden at base (kPa)","\\gamma-prime":"design effective unit weight (kN/m^3)","B-prime":"effective footing width (m)","N_{c,q,\\gamma}":"bearing factors on design phi","s,i":"Annex-D shape and inclination factors"}'::jsonb,
    'geotech.bearing_capacity', '0.1.0',
    'BS EN 1997-1 Annex D closed form: same three-term structure on the DESIGN strengths (phi_d, c_d), with N_gamma = 2(N_q-1)tan phi and Annex-D shape factors; depth factors are omitted.'
  ),
  (
    'bc_ec7_partial',
    (select id from public.standards where code = 'BS EN 1997-1' limit 1),
    'Eurocode 7 partial factors on the ground strength',
    '\varphi_d=\arctan\!\left(\dfrac{\tan\varphi''}{\gamma_\varphi}\right),\quad c_d=\dfrac{c''}{\gamma_c},\quad c_{u,d}=\dfrac{c_u}{\gamma_{cu}}',
    '{"\\varphi_d":"design angle of shearing resistance (degrees)","\\varphi-prime":"characteristic effective friction angle","\\gamma_\\varphi":"partial factor on tan phi","c_d":"design effective cohesion (kPa)","c-prime":"characteristic effective cohesion (kPa)","\\gamma_c":"partial factor on c-prime","c_{u,d}":"design undrained strength (kPa)","c_u":"characteristic undrained strength (kPa)","\\gamma_{cu}":"partial factor on c_u"}'::jsonb,
    'geotech.bearing_capacity', '0.1.0',
    'EC7 material-factor approach (Design Approach 1 combination 2 / DA3): the ground strength is reduced by partial factors BEFORE the capacity is computed, giving a design resistance rather than a working-stress allowable.'
  ),
  (
    'bc_correction',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Shape, depth and inclination correction factors',
    's_{c,q,\gamma}\ (\text{shape}),\quad d_{c,q,\gamma}\ (\text{depth}),\quad i_{c,q,\gamma}\ (\text{inclination})',
    '{"s_{c,q,\\gamma}":"shape factors (footing plan geometry)","d_{c,q,\\gamma}":"depth factors (embedment)","i_{c,q,\\gamma}":"load-inclination factors","B/L":"width-to-length ratio","D_f/B":"embedment ratio","\\alpha":"load inclination from vertical (degrees)"}'::jsonb,
    'geotech.bearing_capacity', '0.1.0',
    'Each term is multiplied by a shape (s), depth (d) and load-inclination (i) factor so a real footing is captured. A strip footing under vertical load has every factor equal to 1.'
  ),
  (
    'bc_surcharge',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Surcharge at founding level and the water table',
    'q = \gamma\,D_f;\qquad \gamma'' = \gamma_{sat}-\gamma_w\ \text{below the water table}',
    '{"q":"effective overburden (surcharge) at the base (kPa)","\\gamma":"soil unit weight above the base (kN/m^3)","D_f":"founding depth (m)","\\gamma-prime":"submerged (effective) unit weight (kN/m^3)","\\gamma_{sat}":"saturated unit weight (kN/m^3)","\\gamma_w":"unit weight of water (9.81 kN/m^3)"}'::jsonb,
    'geotech.bearing_capacity', '0.1.0',
    'The surcharge is the overburden pressure of the soil beside the footing at founding level. A water table within the failure zone replaces gamma with the submerged gamma-prime in the self-weight term, roughly halving it.'
  ),
  (
    'bc_net',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Net ultimate bearing capacity',
    'q_{net,ult}=q_{ult}-q',
    '{"q_{net,ult}":"net ultimate bearing capacity (kPa)","q_{ult}":"gross ultimate bearing capacity (kPa)","q":"overburden surcharge gamma*D_f (kPa)"}'::jsonb,
    'geotech.bearing_capacity', '0.1.0',
    'The net capacity subtracts the overburden already present before construction; settlement and the net factor of safety are judged on q_net, not the gross value.'
  ),
  (
    'bc_allowable',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Allowable bearing capacity and load (working stress)',
    'q_{all}=\dfrac{q_{ult}}{FS},\qquad Q_{all}=q_{all}\,A',
    '{"q_{all}":"allowable bearing pressure (kPa)","q_{ult}":"ultimate bearing capacity (kPa)","FS":"global factor of safety (typically ~3)","Q_{all}":"allowable load (kN, or kN/m for a strip)","A":"footing plan area (m^2, or m per metre run)"}'::jsonb,
    'geotech.bearing_capacity', '0.1.0',
    'The working-stress allowable pressure divides the ultimate capacity by a single global factor of safety covering all uncertainty at once; the allowable load is that pressure times the plan area.'
  ),
  (
    'bc_ec7_resistance',
    (select id from public.standards where code = 'BS EN 1997-1' limit 1),
    'Eurocode 7 design bearing resistance',
    'q_{Rd}=\dfrac{q_{ult}}{\gamma_{R;v}},\qquad R_d=q_{Rd}\,A',
    '{"q_{Rd}":"design bearing resistance pressure (kPa)","q_{ult}":"ultimate capacity on design strengths (kPa)","\\gamma_{R;v}":"partial resistance factor (vertical, DA2)","R_d":"design bearing resistance (kN, or kN/m for a strip)","A":"footing plan area"}'::jsonb,
    'geotech.bearing_capacity', '0.1.0',
    'EC7 applies an optional resistance factor gamma_R;v to the capacity computed on the design strengths, giving a design resistance checked directly against the design action.'
  ),
  (
    'bc_ec7_verify',
    (select id from public.standards where code = 'BS EN 1997-1' limit 1),
    'Eurocode 7 ULS verification',
    'V_d \le R_d \;\Leftrightarrow\; V_d/R_d \le 1',
    '{"V_d":"design vertical action (kN, or kN/m for a strip)","R_d":"design bearing resistance (kN, or kN/m)","V_d/R_d":"utilisation (must not exceed 1)"}'::jsonb,
    'geotech.bearing_capacity', '0.1.0',
    'The bearing ULS is satisfied when the design action does not exceed the design bearing resistance; the ratio V_d/R_d is the utilisation.'
  ),
  (
    'bc_fs_mobilised',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Mobilised factor of safety for a working load',
    'FS_{mob}=\dfrac{q_{ult}}{q_{applied}},\qquad q_{applied}=Q/A',
    '{"FS_{mob}":"mobilised factor of safety","q_{ult}":"ultimate bearing capacity (kPa)","q_{applied}":"applied contact pressure (kPa)","Q":"working load (kN, or kN/m for a strip)","A":"footing plan area"}'::jsonb,
    'geotech.bearing_capacity', '0.1.0',
    'For a stated working load the mobilised factor of safety is the ultimate capacity divided by the applied contact pressure; it should be at least the target FS.'
  ),
  (
    'bc_footing_size',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Sizing a footing for a load',
    '\text{find }B:\; q_{all}(B)\cdot A(B) = Q',
    '{"B":"footing width or diameter to be found (m)","q_{all}(B)":"allowable pressure as a function of B (kPa)","A(B)":"plan area as a function of B (m^2)","Q":"required load (kN, or kN/m for a strip)"}'::jsonb,
    'geotech.bearing_capacity', '0.1.0',
    'The least footing width whose allowable capacity carries the required load, found by bisection because the self-weight term (½*gamma*B*N_gamma) itself grows with B.'
  ),
  (
    'bc_geometry',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Footing plan area by shape',
    'A=\begin{cases}B & \text{strip (per m run)}\\ B^2 & \text{square}\\ \pi B^2/4 & \text{circular}\\ B\,L & \text{rectangular}\end{cases}',
    '{"A":"footing plan area (m^2, or m per metre run for a strip)","B":"footing width or diameter (m)","L":"footing length for a rectangular footing (m)"}'::jsonb,
    'geotech.bearing_capacity', '0.1.0',
    'The plan area used for the load capacity depends on the footing shape; a strip footing is taken per metre run.'
  )
on conflict (id) do nothing;

commit;
