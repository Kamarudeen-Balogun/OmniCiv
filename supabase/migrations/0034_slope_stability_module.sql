-- 0034_slope_stability_module.sql
-- Register the geotech.slope_stability compute module (the factor of safety of a
-- soil slope for ANY slope configuration — infinite slope, Culmann planar wedge,
-- or a circular slip by the Fellenius & Bishop method of slices — with cohesion,
-- friction, a pore-pressure ratio or slope-parallel seepage and a surcharge,
-- solving for the factor of safety OR the critical height at limiting equilibrium:
-- FS = Σ(resisting)/Σ(driving) with τ_f = c' + (σ_n − u)·tanφ') so the
-- slope-stability method can be 'live' (its module_key FKs compute_modules.key)
-- and analyses can record its provenance. Mirrors 0032 (bearing_capacity) and
-- 0033 (lateral_earth_pressure) — the geotech siblings. Idempotent.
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
  'geotech.slope_stability', '0.1.0', 'geotech',
  'schemas/geotech.slope_stability.input.json',
  '["FS","FS_fellenius","FS_bishop","H_c","theta_crit","sigma_n","tau","tau_f","u","sum_driving","sum_resisting"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The formulas behind the worked steps. Classical limit-equilibrium slope
-- stability — the infinite-slope closed form, Culmann's (1866) planar wedge, and
-- the Fellenius (1936, ordinary) and Bishop (1955, simplified) methods of slices —
-- all cited to Das (a standard geotech reference that presents them by the
-- working-stress / global-factor method this engine uses). standard_id is resolved
-- by the natural key `code`; formula_id on a step is a nullable FK, so a derivation
-- still records cleanly even if the reference library isn't seeded. variables{}
-- doubles every backslash so it casts to jsonb; the canonical LaTeX (with \dfrac,
-- \tan, \varphi, etc.) lives in the latex column.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'ss_strength',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Drained shear strength and the factor of safety',
    '\tau_f=c''+\sigma''\tan\varphi'',\qquad FS=\dfrac{\sum \text{resisting}}{\sum \text{driving}}',
    '{"\\tau_f":"available shear strength on the slip surface (kPa)","c''":"effective cohesion (kPa)","\\sigma''":"effective normal stress on the slip surface (kPa)","\\varphi''":"angle of shearing resistance (degrees)","FS":"factor of safety = resisting/driving"}'::jsonb,
    'geotech.slope_stability', '0.1.0',
    'The Mohr-Coulomb drained strength on the assumed slip surface is a cohesion intercept plus a frictional part driven by the effective normal stress sigma'' = sigma_n - u. The factor of safety is the ratio of the total resisting strength to the total driving shear the surface must carry. Every method (infinite, planar, slices) forms this same ratio; only the bookkeeping of the surface and the forces differs.'
  ),
  (
    'ss_porepressure',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Pore water pressure on the slip surface',
    'u=r_u\,\gamma z\qquad\text{or}\qquad u=\gamma_w z\cos^2\beta\ (\text{slope-parallel seepage})',
    '{"u":"pore water pressure on the slip surface (kPa)","r_u":"pore-pressure ratio u/(\\gamma z)","\\gamma":"soil unit weight (kN/m^3)","z":"vertical depth to the slip surface (m)","\\gamma_w":"unit weight of water (9.81 kN/m^3)","\\beta":"slope angle (degrees)"}'::jsonb,
    'geotech.slope_stability', '0.1.0',
    'Water on the slip surface is specified either as a pore-pressure ratio r_u = u/(gamma z), a convenient dimensionless average used across a whole slope, or from steady seepage parallel to the slope, where the flow net gives u = gamma_w z cos^2(beta). Setting r_u = 0 (and no seepage) recovers the dry slope. Raising the pore pressure cuts the effective normal stress and so the frictional strength, lowering FS.'
  ),
  (
    'ss_infinite',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Infinite-slope factor of safety',
    'FS=\dfrac{c''+(\gamma z\cos^2\beta-u)\tan\varphi''}{\gamma z\sin\beta\cos\beta}',
    '{"FS":"factor of safety","c''":"effective cohesion (kPa)","\\gamma":"soil unit weight (kN/m^3)","z":"vertical slip depth (m)","\\beta":"slope angle (degrees)","u":"pore pressure on the slip plane (kPa)","\\varphi''":"angle of shearing resistance (degrees)"}'::jsonb,
    'geotech.slope_stability', '0.1.0',
    'For a long, uniform slope with a failure plane parallel to the surface at depth z, the ends cancel and one unit-width column captures the whole problem: the weight resolves into a normal component gamma z cos^2(beta) and a shear gamma z sin(beta)cos(beta). For a dry cohesionless slope (c'' = 0, u = 0) this collapses to the classic FS = tan(phi'')/tan(beta) — the slope stands while its angle is below the friction angle, independent of height.'
  ),
  (
    'ss_culmann',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Culmann planar-wedge factor of safety',
    'FS(\theta)=\dfrac{c''L+N\tan\varphi''}{T},\qquad \theta_{cr}\approx\tfrac{\beta+\varphi''}{2}',
    '{"FS":"factor of safety on the trial plane","\\theta":"trial plane angle from horizontal (degrees)","c''":"effective cohesion (kPa)","L":"length of the failure plane (m)","N":"normal force on the plane (kN/m)","\\varphi''":"angle of shearing resistance (degrees)","T":"driving (tangential) force on the plane (kN/m)","\\theta_{cr}":"critical plane angle giving the lowest FS (degrees)"}'::jsonb,
    'geotech.slope_stability', '0.1.0',
    'Culmann (1866) analyses a single plane through the toe of a finite slope of height H and face angle beta. The wedge weight W = 0.5 gamma H^2 sin(beta-theta)/(sin(theta) sin(beta)) resolves into a normal N = V cos(theta) and a driving T = V sin(theta) on a plane of length L = H/sin(theta); the engine minimises FS over the trial angle theta, whose critical value sits near (beta+phi'')/2. Exact only for a planar face and a plane failure — the right tool for a steep cohesive cut.'
  ),
  (
    'ss_slice_forces',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Slice weight, base inclination and pore pressure',
    'W_i=\gamma b\,h_i,\quad \alpha_i=\arcsin\!\dfrac{x_i-x_c}{R},\quad u_i=r_u\gamma h_i',
    '{"W_i":"weight of slice i (kN/m)","\\gamma":"soil unit weight (kN/m^3)","b":"slice width (m)","h_i":"mid-slice height (m)","\\alpha_i":"inclination of slice i base (degrees)","x_i":"mid-slice x-coordinate (m)","x_c":"circle centre x (m)","R":"circle radius (m)","u_i":"pore pressure on slice i base (kPa)","r_u":"pore-pressure ratio"}'::jsonb,
    'geotech.slope_stability', '0.1.0',
    'For a circular slip the sliding mass is cut into n vertical slices of equal width b. Each slice has a weight W_i = gamma b h_i acting at its centroid, a base inclined at alpha_i = arcsin((x_i - x_c)/R) to the horizontal, and a base length ell_i = b/cos(alpha_i); the pore pressure on the base is u_i = r_u gamma h_i. The down-slope component W_i sin(alpha_i) drives the failure, summed around the arc.'
  ),
  (
    'ss_fellenius',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Fellenius (ordinary) method-of-slices factor of safety',
    'FS=\dfrac{\sum\left[c''\ell_i+(W_i\cos\alpha_i-u_i\ell_i)\tan\varphi''\right]}{\sum W_i\sin\alpha_i}',
    '{"FS":"Fellenius factor of safety","c''":"effective cohesion (kPa)","\\ell_i":"base length of slice i (m)","W_i":"weight of slice i (kN/m)","\\alpha_i":"base inclination of slice i (degrees)","u_i":"pore pressure on slice i (kPa)","\\varphi''":"angle of shearing resistance (degrees)"}'::jsonb,
    'geotech.slope_stability', '0.1.0',
    'The Fellenius (1936) ordinary method resolves each slice normal to its own base and ignores the forces between slices entirely. This needs no iteration and always errs on the safe side, so it is the quick lower bound. Summed as a moment balance about the circle centre, the resisting term is the strength on each base and the driving term is the sum of the down-slope weight components.'
  ),
  (
    'ss_bishop',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Bishop simplified method-of-slices factor of safety',
    'FS=\dfrac{1}{\sum W_i\sin\alpha_i}\sum\dfrac{c''b_i+(W_i-u_ib_i)\tan\varphi''}{m_{\alpha,i}},\quad m_{\alpha,i}=\cos\alpha_i+\dfrac{\sin\alpha_i\tan\varphi''}{FS}',
    '{"FS":"Bishop factor of safety","c''":"effective cohesion (kPa)","b_i":"width of slice i (m)","W_i":"weight of slice i (kN/m)","u_i":"pore pressure on slice i (kPa)","\\varphi''":"angle of shearing resistance (degrees)","\\alpha_i":"base inclination of slice i (degrees)","m_{\\alpha,i}":"Bishop factor for slice i"}'::jsonb,
    'geotech.slope_stability', '0.1.0',
    'Bishop''s (1955) simplified method assumes the inter-slice forces are horizontal and enforces vertical equilibrium of each slice. Because FS appears on both sides of the equation through m_alpha, it is solved by fixed-point iteration started from the Fellenius value. It typically comes out a few percent above Fellenius and much closer to rigorous methods, which is why it is the everyday design value.'
  ),
  (
    'ss_critical_height',
    (select id from public.standards where code = 'Das — Geotechnical Engineering' limit 1),
    'Critical height / slip depth at limiting equilibrium',
    '\text{find }H:\ FS(H)=FS_{target}',
    '{"H":"critical height or slip depth (m)","FS":"factor of safety as a function of height","FS_{target}":"target factor of safety (default 1.0)"}'::jsonb,
    'geotech.slope_stability', '0.1.0',
    'Inverting the problem: instead of grading a slope of a given size, find the limiting height H (or slip depth z for the infinite slope) at which FS falls to a target value (default 1.0), by bisection on the monotone FS(H). Available for the infinite and planar methods. For a cohesionless slope FS is independent of height, so no finite critical height exists — only the slope angle matters.'
  )
on conflict (id) do nothing;

commit;
