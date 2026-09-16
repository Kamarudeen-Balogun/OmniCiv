-- 0033_lateral_earth_pressure_module.sql
-- Register the geotech.lateral_earth_pressure compute module (lateral earth
-- pressure on a retaining structure for ANY wall/backfill configuration, under
-- Rankine or Coulomb theory, in the active / passive / at-rest state, solving for
-- the resultant thrust OR the stability of a gravity wall — σ_h(z) = K·σ'_v ∓ 2c√K
-- + u integrated exactly over the height) so the lateral-earth-pressure method can
-- be 'live' (its module_key FKs compute_modules.key) and analyses can record its
-- provenance. Mirrors 0032 (bearing_capacity) — the geotech sibling. Idempotent.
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
  'geotech.lateral_earth_pressure', '0.1.0', 'geotech',
  'schemas/geotech.lateral_earth_pressure.input.json',
  '["K","P","P_h","P_v","y_bar","M_overturn","sigma_base","z_crack","P_water","W","FS_overturning","FS_sliding","e","q_toe","q_heel"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The formulas behind the worked steps. Rankine's and Coulomb's classical limit-
-- equilibrium theory, Jaky's at-rest coefficient, the pressure profile and the
-- global-factor-of-safety gravity-wall checks are cited to Das (a standard geotech
-- reference that presents all of them by the working-stress method this engine
-- uses); the ULS verification of the wall is additionally the concern of Eurocode 7
-- (BS EN 1997-1 §9). standard_id is resolved by the natural key `code`; formula_id
-- on a step is a nullable FK, so a derivation still records cleanly even if the
-- reference library isn't seeded. variables{} doubles every backslash so it casts
-- to jsonb; the canonical LaTeX (with \dfrac, \tan, \varphi, etc.) lives in the
-- latex column.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'lep_rankine',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Rankine active/passive earth-pressure coefficient',
    'K_a=\tan^2\!\left(45-\tfrac{\varphi}{2}\right),\quad K_p=\tan^2\!\left(45+\tfrac{\varphi}{2}\right);\quad K=\cos\beta\,\dfrac{\cos\beta\mp\sqrt{\cos^2\beta-\cos^2\varphi}}{\cos\beta\pm\sqrt{\cos^2\beta-\cos^2\varphi}}\ (\text{slope }\beta)',
    '{"K_a":"Rankine active coefficient","K_p":"Rankine passive coefficient","\\varphi":"angle of shearing resistance (degrees)","\\beta":"backfill slope from horizontal (degrees)","K":"coefficient for a sloping backfill (upper sign active, lower passive)"}'::jsonb,
    'geotech.lateral_earth_pressure', '0.1.0',
    'Rankine (1857): a smooth, vertical wall retaining a cohesionless backfill. For a level surface K_a and K_p are reciprocals (tan^2(45-phi/2) and tan^2(45+phi/2)). A backfill sloping at beta uses the cos-beta form, which requires beta < phi or no cohesionless wedge exists. The resultant acts parallel to the backfill surface.'
  ),
  (
    'lep_coulomb',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Coulomb wedge earth-pressure coefficient',
    'K_a=\dfrac{\cos^2(\varphi-\theta)}{\cos^2\theta\,\cos(\delta+\theta)\left[1+\sqrt{\tfrac{\sin(\varphi+\delta)\sin(\varphi-\beta)}{\cos(\delta+\theta)\cos(\theta-\beta)}}\right]^2}',
    '{"K_a":"Coulomb active coefficient","\\varphi":"angle of shearing resistance (degrees)","\\delta":"wall friction angle (degrees)","\\theta":"wall batter — back face from vertical (degrees)","\\beta":"backfill slope from horizontal (degrees)"}'::jsonb,
    'geotech.lateral_earth_pressure', '0.1.0',
    'Coulomb (1776) wedge analysis with wall friction delta, wall batter theta and backfill slope beta. Shown here for the active state; the passive coefficient replaces (phi-theta) by (phi+theta), (delta+theta) by (delta-theta), (phi-beta) by (phi+beta) and the [1+sqrt(...)]^2 by [1-sqrt(...)]^2. Reduces exactly to Rankine at delta=theta=beta=0; the resultant acts at delta+theta to the wall-normal.'
  ),
  (
    'lep_k0',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'At-rest earth-pressure coefficient (Jaky)',
    'K_0=(1-\sin\varphi)\,\mathrm{OCR}^{\sin\varphi}',
    '{"K_0":"at-rest earth-pressure coefficient","\\varphi":"angle of shearing resistance (degrees)","\\mathrm{OCR}":"overconsolidation ratio (1 for normally consolidated)"}'::jsonb,
    'geotech.lateral_earth_pressure', '0.1.0',
    'Jaky''s formula for a non-yielding (at-rest) wall. For normally consolidated soil (OCR = 1) K_0 = 1 - sin phi; overconsolidation raises it by OCR^sin(phi). A measured value may be supplied directly, overriding the correlation.'
  ),
  (
    'lep_pressure',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Vertical effective stress and lateral pressure with depth',
    '\sigma''_v=q+\gamma z\;(-\,\gamma_w\text{ below }d_w),\quad \sigma_h=K\sigma''_v\mp 2c\sqrt{K}+u',
    '{"\\sigma''_v":"vertical effective stress at depth z (kPa)","q":"surcharge at the surface (kPa)","\\gamma":"soil unit weight (kN/m^3)","z":"depth below the top of the wall (m)","d_w":"depth to the water table (m)","\\sigma_h":"horizontal (lateral) pressure (kPa)","K":"earth-pressure coefficient","c":"cohesion (kPa)","u":"pore-water pressure (kPa)","\\gamma_w":"unit weight of water (9.81 kN/m^3)"}'::jsonb,
    'geotech.lateral_earth_pressure', '0.1.0',
    'The lateral pressure at any depth is the coefficient times the vertical effective stress, shifted by the cohesion term (minus in the active state, plus in the passive) and with hydrostatic pore pressure added below the water table. The surcharge is folded into the vertical effective stress; below d_w the submerged unit weight gamma'' = gamma_sat - gamma_w governs the effective term.'
  ),
  (
    'lep_cohesion',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Active tension-crack depth in a cohesive backfill',
    'z_c=\dfrac{2c/\sqrt{K_a}-q}{\gamma}',
    '{"z_c":"depth of the tension crack (m)","c":"cohesion (kPa)","K_a":"active earth-pressure coefficient","q":"surcharge at the surface (kPa)","\\gamma":"soil unit weight (kN/m^3)"}'::jsonb,
    'geotech.lateral_earth_pressure', '0.1.0',
    'In the active state a cohesive backfill carries negative (tensile) lateral pressure near the surface, which soil cannot sustain; the pressure is taken as zero down to z_c. A surface surcharge q reduces the crack depth. Below z_c the positive pressure block gives the thrust.'
  ),
  (
    'lep_thrust',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Resultant earth thrust (integral of the pressure profile)',
    'P=\int_0^H \sigma_h\,dz,\qquad P=\tfrac12 K\gamma H^2\ \text{(dry cohesionless)}',
    '{"P":"resultant thrust per metre run (kN/m)","\\sigma_h":"horizontal pressure at depth z (kPa)","H":"retained height (m)","K":"earth-pressure coefficient","\\gamma":"soil unit weight (kN/m^3)"}'::jsonb,
    'geotech.lateral_earth_pressure', '0.1.0',
    'The resultant thrust is the exact integral of the horizontal-pressure profile over the retained height. For a dry, cohesionless, level backfill this reduces to the familiar P = 1/2 K gamma H^2 acting at H/3. Surcharge, cohesion, a water table or a slope shift the profile, so the engine integrates the piecewise-linear profile exactly (soil and water parts reported separately).'
  ),
  (
    'lep_line_of_action',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Line of action of the thrust and overturning moment',
    '\bar y=\dfrac{\int_0^H \sigma_h (H-z)\,dz}{P},\qquad M=P_h\,\bar y',
    '{"\\bar y":"height of the resultant above the base (m)","\\sigma_h":"horizontal pressure at depth z (kPa)","H":"retained height (m)","z":"depth below the top (m)","P":"resultant thrust (kN/m)","M":"overturning moment about the base (kN·m/m)","P_h":"horizontal component of the thrust (kN/m)"}'::jsonb,
    'geotech.lateral_earth_pressure', '0.1.0',
    'The line of action is the first moment of the pressure profile about the base divided by the resultant; for a triangular profile it is H/3. The overturning moment about the base is the horizontal thrust component times this lever arm. A trapezoidal or crack-truncated profile raises or lowers the lever arm accordingly.'
  ),
  (
    'lep_wall_weight',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Gravity-wall self-weight',
    'W=\gamma_{wall}\,B\,H',
    '{"W":"weight of the wall per metre run (kN/m)","\\gamma_{wall}":"unit weight of the wall material (kN/m^3)","B":"base width of the wall (m)","H":"height of the wall (m)"}'::jsonb,
    'geotech.lateral_earth_pressure', '0.1.0',
    'The stabilising self-weight of a rectangular mass-gravity (concrete or masonry) wall, acting through its centroid at B/2 from the toe. Any downward vertical component of an inclined thrust adds to the vertical base load near the heel.'
  ),
  (
    'lep_overturning',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Factor of safety against overturning about the toe',
    'FS_{ot}=\dfrac{\sum M_{resist}}{\sum M_{overturn}}',
    '{"FS_{ot}":"factor of safety against overturning","\\sum M_{resist}":"resisting moment about the toe — wall weight and vertical thrust (kN·m/m)","\\sum M_{overturn}":"overturning moment about the toe — horizontal thrust (kN·m/m)"}'::jsonb,
    'geotech.lateral_earth_pressure', '0.1.0',
    'Overturning is taken about the toe: the horizontal thrust drives it, the wall weight and any downward thrust component resist it. A global factor of safety of about 2.0 is typically required. Eurocode 7 (BS EN 1997-1 §9) verifies the same EQU/GEO limit state instead with partial factors on actions and resistances.'
  ),
  (
    'lep_sliding',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Factor of safety against sliding on the base',
    'FS_{sl}=\dfrac{N\tan\delta_b + c_bB + P_p}{P_h}',
    '{"FS_{sl}":"factor of safety against sliding","N":"total vertical load on the base (kN/m)","\\delta_b":"base friction angle (degrees)","c_b":"base adhesion (kPa)","B":"base width (m)","P_p":"passive resistance at the toe (kN/m)","P_h":"horizontal driving thrust (kN/m)"}'::jsonb,
    'geotech.lateral_earth_pressure', '0.1.0',
    'Sliding resistance along the base is base friction (N tan delta_b) plus base adhesion (c_b B) plus any mobilised passive resistance at an embedded toe, over the horizontal driving thrust. A global factor of safety of about 1.5 is typically required. Passive toe resistance is often discounted where the soil in front may be removed.'
  ),
  (
    'lep_base_pressure',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Resultant eccentricity and base bearing pressures',
    'e=\tfrac{B}{2}-\dfrac{\sum M}{N},\qquad q=\dfrac{N}{B}\Big(1\pm\dfrac{6e}{B}\Big)',
    '{"e":"eccentricity of the base resultant from the centre (m)","B":"base width (m)","\\sum M":"net moment about the toe (kN·m/m)","N":"total vertical load on the base (kN/m)","q":"toe (+) and heel (-) base bearing pressures (kPa)"}'::jsonb,
    'geotech.lateral_earth_pressure', '0.1.0',
    'The base resultant acts at an eccentricity e from the centre; the toe and heel bearing pressures follow from the linear N/B (1 ± 6e/B) distribution. Keeping the resultant within the middle third (|e| ≤ B/6) avoids base uplift; outside it the bearing acts on a reduced triangular width 3·x_bar and the heel lifts.'
  )
on conflict (id) do nothing;

commit;
