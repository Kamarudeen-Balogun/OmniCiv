-- 0036_consolidation_module.sql
-- Register the geotech.consolidation compute module (one-dimensional primary
-- consolidation of a saturated clay layer, Terzaghi, for ANY layer configuration
-- and whichever question is asked — the settlement magnitude Sc, the time to reach
-- a target degree U, the degree U reached at an elapsed time (with S(t) = U·Sc), or
-- the coefficient of consolidation cv an oedometer implies) so the module can be
-- 'live' (its module_key FKs compute_modules.key) and analyses can record its
-- provenance. Mirrors 0032 (bearing_capacity), 0033 (lateral_earth_pressure) and
-- 0034 (slope_stability) — the geotech siblings. Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the formulas behind the worked steps for the reference library.
-- The DB registry uses the short domain 'geotech' (matching the sibling geotech
-- modules); the engine registers the long form 'geotechnical' — a pre-existing
-- split kept intact here.
--
-- The compression / index law is cited to Das (Principles of Geotechnical
-- Engineering, which presents the e-log sigma settlement method used here); the
-- time-rate theory (time factor, average degree of consolidation, oedometer
-- curve-fitting for cv) is cited to Terzaghi. standard_id is resolved by the
-- natural key `code`; formula_id on a step is a nullable FK, so a derivation still
-- records cleanly even if the reference library is not seeded. The `variables`
-- jsonb is written BACKSLASH-FREE (0024 style — plain ASCII keys with underscore
-- subscripts) so it casts to jsonb cleanly; the canonical LaTeX (with \dfrac,
-- \sigma, \log_{10}, etc.) lives in the latex column, apostrophes doubled.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'geotech.consolidation', '0.1.0', 'geotech',
  'schemas/geotech.consolidation.input.json',
  '["Sc","strain","delta_e","sigma_f","OCR","t_years","Tv","H_dr","U","S_t","cv","cv_lab"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The formulas behind the worked steps.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'cons_settlement_nc',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Primary consolidation settlement (normally consolidated)',
    'S_c = \dfrac{H_0}{1+e_0}\,C_c\,\log_{10}\dfrac{\sigma''_f}{\sigma''_0}',
    '{"S_c":"primary consolidation settlement (m)","H_0":"initial thickness of the compressible layer (m)","e_0":"initial void ratio","C_c":"compression index — slope of the virgin line on the e vs log sigma plot","sigma_0":"initial vertical effective stress at mid-layer (kPa)","sigma_f":"final vertical effective stress after loading (kPa)"}'::jsonb,
    'geotech.consolidation', '0.1.0',
    'The one-dimensional primary settlement is the change in void ratio spread over the layer, Sc = H0/(1+e0)*delta_e. For a normally consolidated clay the void ratio falls along the straight virgin compression line, so delta_e = Cc*log10(sigma_f/sigma_0). All the volume change is vertical, so the vertical strain is delta_e/(1+e0).'
  ),
  (
    'cons_settlement_oc',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Primary settlement, over-consolidated (recompression only)',
    'S_c = \dfrac{H_0}{1+e_0}\,C_r\,\log_{10}\dfrac{\sigma''_f}{\sigma''_0}\qquad(\sigma''_f \le \sigma''_p)',
    '{"S_c":"primary consolidation settlement (m)","H_0":"initial layer thickness (m)","e_0":"initial void ratio","C_r":"recompression index — slope of the flat reloading line (typically Cc/5 to Cc/10)","sigma_0":"initial vertical effective stress (kPa)","sigma_f":"final vertical effective stress (kPa)","sigma_p":"preconsolidation stress — the greatest effective stress the soil has carried (kPa)"}'::jsonb,
    'geotech.consolidation', '0.1.0',
    'When the final stress stays at or below the preconsolidation stress sigma_p, the clay merely re-compresses on the much flatter recompression line of slope Cr, so it settles far less than a normally consolidated clay under the same load. Setting Cr = Cc and sigma_p = sigma_0 recovers the normally consolidated case.'
  ),
  (
    'cons_settlement_oc_crossing',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Primary settlement, load crossing the preconsolidation stress',
    'S_c = \dfrac{H_0}{1+e_0}\left[\,C_r\log_{10}\dfrac{\sigma''_p}{\sigma''_0} + C_c\log_{10}\dfrac{\sigma''_f}{\sigma''_p}\right]',
    '{"S_c":"primary consolidation settlement (m)","H_0":"initial layer thickness (m)","e_0":"initial void ratio","C_r":"recompression index below sigma_p","C_c":"compression index above sigma_p","sigma_0":"initial vertical effective stress (kPa)","sigma_p":"preconsolidation stress (kPa)","sigma_f":"final vertical effective stress (kPa)"}'::jsonb,
    'geotech.consolidation', '0.1.0',
    'The general two-part law for an over-consolidated clay whose load carries the stress from below the preconsolidation stress to above it: recompression on the flat Cr line up to sigma_p, then virgin compression on the steep Cc line from sigma_p to sigma_f. This is the parent expression — dropping the first term (sigma_p = sigma_0) gives the normally consolidated form and dropping the second (sigma_f <= sigma_p) gives the recompression-only form.'
  ),
  (
    'cons_settlement_mv',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Primary settlement from the coefficient of volume compressibility',
    'S_c = m_v\,\Delta\sigma''\,H_0',
    '{"S_c":"primary consolidation settlement (m)","m_v":"coefficient of volume compressibility (m^2/MN)","delta_sigma":"vertical effective stress increment (kPa)","H_0":"layer thickness (m)"}'::jsonb,
    'geotech.consolidation', '0.1.0',
    'When the oedometer is reported as a coefficient of volume compressibility mv instead of the indices, the settlement is a one-liner, Sc = mv*delta_sigma*H0. It is quick and routine, but because mv falls as stress rises it is valid only over the stress range it was measured on. (With mv in m^2/MN and delta_sigma in kPa the product carries a factor of 1/1000.)'
  ),
  (
    'cons_ocr',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Over-consolidation ratio',
    'OCR = \dfrac{\sigma''_p}{\sigma''_0}',
    '{"OCR":"over-consolidation ratio","sigma_p":"preconsolidation stress — greatest past effective stress (kPa)","sigma_0":"current vertical effective stress (kPa)"}'::jsonb,
    'geotech.consolidation', '0.1.0',
    'The over-consolidation ratio classifies the stress history of a clay. OCR = 1 is normally consolidated (it has never carried more than its present stress); OCR > 1 is over-consolidated and follows the flat recompression line until the load pushes it back past sigma_p onto the virgin line.'
  ),
  (
    'cons_time_factor',
    (select id from public.standards where code = 'Terzaghi — Soil Mechanics' limit 1),
    'Time factor and drainage path',
    'T_v = \dfrac{c_v\,t}{H_{dr}^{2}},\qquad H_{dr} = \tfrac{H_0}{2}\ (\text{double})\ \ \text{or}\ \ H_0\ (\text{single})',
    '{"T_v":"dimensionless time factor","c_v":"coefficient of consolidation (m^2/yr)","t":"elapsed time (yr)","H_dr":"longest path water must travel to a drained face (m)","H_0":"layer thickness (m)"}'::jsonb,
    'geotech.consolidation', '0.1.0',
    'Terzaghi one-dimensional theory collapses the pore-pressure dissipation onto a single curve linking the average degree of consolidation to the dimensionless time factor Tv = cv*t/Hdr^2. The drainage path Hdr is decisive: with a permeable boundary on both faces water travels at most half the layer (Hdr = H0/2), with one drained face the full thickness (Hdr = H0). Because time scales with Hdr^2, double drainage is four times faster to the same degree.'
  ),
  (
    'cons_degree_terzaghi',
    (select id from public.standards where code = 'Terzaghi — Soil Mechanics' limit 1),
    'Average degree of consolidation (Terzaghi)',
    'U\le 60\%:\ T_v=\dfrac{\pi}{4}\Big(\dfrac{U}{100}\Big)^{2};\quad U>60\%:\ T_v = 1.781 - 0.933\log_{10}(100-U\%);\qquad S(t)=U\,S_c',
    '{"U":"average degree of consolidation (percent)","T_v":"time factor","S(t)":"settlement reached at time t (m)","S_c":"ultimate primary settlement (m)"}'::jsonb,
    'geotech.consolidation', '0.1.0',
    'The two-branch relation between the average degree of consolidation U and the time factor Tv, invertible either way: given a target U it returns Tv (and hence the time), and given an elapsed time it returns Tv and hence U. The settlement reached so far is simply S(t) = U*Sc, so the same module that gives the ultimate settlement also gives the timetable.'
  ),
  (
    'cons_cv_oedometer',
    (select id from public.standards where code = 'Terzaghi — Soil Mechanics' limit 1),
    'Coefficient of consolidation from an oedometer fitting point',
    'c_v = \dfrac{T_v\,H_{dr}^{2}}{t},\qquad t_{50}:\ T_v=0.197\ (\text{Casagrande}),\quad t_{90}:\ T_v=0.848\ (\text{Taylor})',
    '{"c_v":"coefficient of consolidation (converted to m^2/yr)","T_v":"time factor at the fitting point (0.197 at t50, 0.848 at t90)","H_dr":"specimen drainage path — half the specimen height for double drainage (mm)","t":"time to the fitting degree of consolidation (min)"}'::jsonb,
    'geotech.consolidation', '0.1.0',
    'The coefficient of consolidation is back-figured from one oedometer load stage by matching it to the theory: Casagrande log-time construction at t50 (Tv = 0.197) or Taylor root-time construction at t90 (Tv = 0.848), with cv = Tv*Hdr^2/t on the specimen drainage path. The laboratory value in mm^2/min is converted to field m^2/yr by the factor 0.5256.'
  )
on conflict (id) do nothing;

commit;
