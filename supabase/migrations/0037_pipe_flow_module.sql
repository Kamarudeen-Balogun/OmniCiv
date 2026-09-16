-- 0037_pipe_flow_module.sql
-- Register the hyd.pipe_flow compute module (head loss in a pressurised, full-bore
-- pipe — by Darcy–Weisbach with a Colebrook–White or Swamee–Jain friction factor,
-- or by the empirical water-only Hazen–Williams power law — for ANY pipe / fluid
-- configuration and whichever quantity is unknown: the head loss driving a known
-- flow, the discharge a known available head can drive, or the smallest diameter
-- that keeps the loss within a budget) so the module can be 'live' (its module_key
-- FKs compute_modules.key) and analyses can record its provenance. Mirrors 0035
-- (horizontal_curve) and 0036 (consolidation) — the recent module siblings.
-- Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the formulas behind the worked steps for the reference library.
-- The DB registry uses the short domain 'hyd' (matching the sibling hydraulics
-- modules hyd.manning / hyd.hydraulic_jump); the engine registers the long form
-- 'hydraulics' — a pre-existing split kept intact here.
--
-- Every relation is cited to Chadwick, Morfett & Borthwick (Hydraulics in Civil
-- and Environmental Engineering), which presents the Darcy–Weisbach / Colebrook /
-- Swamee–Jain and Hazen–Williams pipe-flow methods used here. standard_id is
-- resolved by the natural key `code`; formula_id on a step is a nullable FK, so a
-- derivation still records cleanly even if the reference library is not seeded. The
-- `variables` jsonb is written BACKSLASH-FREE (0024 style — plain ASCII keys with
-- underscore subscripts) so it casts to jsonb cleanly; the canonical LaTeX (with
-- \dfrac, \varepsilon, \log_{10}, etc.) lives in the latex column.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'hyd.pipe_flow', '0.1.0', 'hyd',
  'schemas/hyd.pipe_flow.input.json',
  '["hf","h_minor","h","V","Re","f","Q","D","S"]'::jsonb, 'default'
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
    'pipe_area',
    (select id from public.standards where code = 'Chadwick — Hydraulics' limit 1),
    'Full-bore flow area',
    'A = \dfrac{\pi}{4}\,D^{2}',
    '{"A":"cross-sectional flow area of the full pipe (m^2)","D":"internal pipe diameter (m)"}'::jsonb,
    'hyd.pipe_flow', '0.1.0',
    'A pipe running full flows over its entire circular cross-section, so the flow area is simply A = (pi/4)*D^2. This is the area continuity uses to turn a discharge into a mean velocity.'
  ),
  (
    'pipe_velocity',
    (select id from public.standards where code = 'Chadwick — Hydraulics' limit 1),
    'Mean velocity from continuity',
    'V = \dfrac{Q}{A}',
    '{"V":"mean (section-average) velocity (m/s)","Q":"volumetric discharge (m^3/s)","A":"full-bore flow area (m^2)"}'::jsonb,
    'hyd.pipe_flow', '0.1.0',
    'Continuity for an incompressible fluid in a full pipe: the mean velocity is the discharge divided by the flow area, V = Q/A. Everything downstream — the Reynolds number, the friction factor and the head loss — follows from this velocity.'
  ),
  (
    'pipe_continuity',
    (select id from public.standards where code = 'Chadwick — Hydraulics' limit 1),
    'Discharge from velocity (continuity)',
    'Q = V\,A',
    '{"Q":"volumetric discharge (m^3/s)","V":"mean velocity (m/s)","A":"full-bore flow area (m^2)"}'::jsonb,
    'hyd.pipe_flow', '0.1.0',
    'The inverse form of continuity, used when the velocity is given directly instead of the discharge: Q = V*A. The two forms are the same statement of mass conservation for a constant-diameter full pipe.'
  ),
  (
    'pipe_reynolds',
    (select id from public.standards where code = 'Chadwick — Hydraulics' limit 1),
    'Reynolds number',
    'Re = \dfrac{V\,D}{\nu}',
    '{"Re":"pipe Reynolds number (dimensionless)","V":"mean velocity (m/s)","D":"internal diameter (m)","nu":"kinematic viscosity of the fluid (m^2/s)"}'::jsonb,
    'hyd.pipe_flow', '0.1.0',
    'The Reynolds number Re = V*D/nu is the ratio of inertial to viscous forces and sorts the flow regime: laminar at Re <= 2300, transitional between 2300 and 4000, and turbulent at Re >= 4000. It selects which friction-factor law applies.'
  ),
  (
    'pipe_friction_laminar',
    (select id from public.standards where code = 'Chadwick — Hydraulics' limit 1),
    'Friction factor, laminar (Hagen–Poiseuille)',
    'f = \dfrac{64}{Re}',
    '{"f":"Darcy friction factor (dimensionless)","Re":"pipe Reynolds number"}'::jsonb,
    'hyd.pipe_flow', '0.1.0',
    'In fully laminar flow (Re <= 2300) the Darcy friction factor is exactly f = 64/Re, independent of wall roughness because the roughness is buried within the viscous sublayer. This is the Hagen–Poiseuille result written as a friction factor.'
  ),
  (
    'pipe_friction_colebrook',
    (select id from public.standards where code = 'Chadwick — Hydraulics' limit 1),
    'Friction factor, turbulent (Colebrook–White)',
    '\dfrac{1}{\sqrt{f}} = -2\log_{10}\!\left(\dfrac{\varepsilon}{3.7\,D} + \dfrac{2.51}{Re\sqrt{f}}\right)',
    '{"f":"Darcy friction factor (dimensionless)","epsilon":"absolute wall roughness (m; input in mm)","D":"internal diameter (m)","Re":"pipe Reynolds number"}'::jsonb,
    'hyd.pipe_flow', '0.1.0',
    'The Colebrook–White law gives the turbulent friction factor as a function of the relative roughness epsilon/D and the Reynolds number. It is implicit — f appears on both sides — so the engine solves it by fixed-point iteration to a tolerance of 1e-10, seeded from the explicit Swamee–Jain estimate.'
  ),
  (
    'pipe_friction_swamee_jain',
    (select id from public.standards where code = 'Chadwick — Hydraulics' limit 1),
    'Friction factor, turbulent (Swamee–Jain, explicit)',
    'f = \dfrac{0.25}{\left[\log_{10}\!\left(\dfrac{\varepsilon}{3.7\,D} + \dfrac{5.74}{Re^{0.9}}\right)\right]^{2}}',
    '{"f":"Darcy friction factor (dimensionless)","epsilon":"absolute wall roughness (m; input in mm)","D":"internal diameter (m)","Re":"pipe Reynolds number"}'::jsonb,
    'hyd.pipe_flow', '0.1.0',
    'The Swamee–Jain formula is an explicit approximation to Colebrook–White, reproducing it to within about 2 percent over the usual range in a single evaluation. It is offered as an alternative turbulent friction model and used to seed the Colebrook iteration.'
  ),
  (
    'pipe_darcy_weisbach',
    (select id from public.standards where code = 'Chadwick — Hydraulics' limit 1),
    'Friction head loss (Darcy–Weisbach)',
    'h_f = f\,\dfrac{L}{D}\,\dfrac{V^{2}}{2g}',
    '{"h_f":"friction (major) head loss (m)","f":"Darcy friction factor","L":"pipe length (m)","D":"internal diameter (m)","V":"mean velocity (m/s)","g":"gravitational acceleration (9.81 m/s^2)"}'::jsonb,
    'hyd.pipe_flow', '0.1.0',
    'Darcy–Weisbach is the physically general statement of pipe friction loss, valid for any fluid and any regime once the friction factor f is known: the loss grows with length, with the inverse of the bore, and with the square of the velocity, hf = f*(L/D)*V^2/(2g).'
  ),
  (
    'pipe_hazen_williams',
    (select id from public.standards where code = 'Chadwick — Hydraulics' limit 1),
    'Friction head loss (Hazen–Williams, SI)',
    'h_f = \dfrac{10.67\,L\,Q^{1.852}}{C^{1.852}\,D^{4.87}}',
    '{"h_f":"friction head loss (m)","L":"pipe length (m)","Q":"discharge (m^3/s)","C":"Hazen–Williams roughness coefficient (higher = smoother)","D":"internal diameter (m)"}'::jsonb,
    'hyd.pipe_flow', '0.1.0',
    'The Hazen–Williams formula is an empirical, water-only power law that skips the friction factor: one roughness coefficient C (cast iron ~130, PVC ~150) drives the loss. The SI constant is 10.67. It is quick and standard for clean-water distribution mains but, unlike Darcy–Weisbach, is dimensional, water-specific and inaccurate outside ordinary distribution velocities.'
  ),
  (
    'pipe_minor_losses',
    (select id from public.standards where code = 'Chadwick — Hydraulics' limit 1),
    'Minor (local) losses',
    'h_{minor} = \textstyle\sum K\,\dfrac{V^{2}}{2g}',
    '{"h_minor":"minor (local) head loss from fittings (m)","K":"loss coefficient of one fitting; summed over all fittings as sum K","V":"mean velocity (m/s)","g":"gravitational acceleration (9.81 m/s^2)"}'::jsonb,
    'hyd.pipe_flow', '0.1.0',
    'Bends, valves, entries, exits and other fittings each shed a local head K*V^2/(2g); their coefficients sum to sum K. For a long transmission main friction dominates and the minor losses are often neglected; for a short, fitting-rich run they can be the larger part.'
  ),
  (
    'pipe_total_head',
    (select id from public.standards where code = 'Chadwick — Hydraulics' limit 1),
    'Total head loss',
    'h = h_f + h_{minor}',
    '{"h":"total head loss (m)","h_f":"friction (major) head loss (m)","h_minor":"minor (local) head loss (m)"}'::jsonb,
    'hyd.pipe_flow', '0.1.0',
    'The total head loss along the pipe is the friction (major) loss plus the sum of the minor (fitting) losses, h = hf + h_minor. With no fittings specified it reduces to h = hf.'
  ),
  (
    'pipe_hydraulic_gradient',
    (select id from public.standards where code = 'Chadwick — Hydraulics' limit 1),
    'Hydraulic gradient (energy slope)',
    'S = \dfrac{h}{L}',
    '{"S":"hydraulic gradient — slope of the energy grade line (m/m)","h":"total head loss (m)","L":"pipe length (m)"}'::jsonb,
    'hyd.pipe_flow', '0.1.0',
    'The hydraulic gradient S = h/L is the slope of the energy (hydraulic) grade line — the head lost per unit length. It is the driving fall that the pipe friction dissipates, and a convenient check on whether a design is within a normal range.'
  ),
  (
    'pipe_solve_flow',
    (select id from public.standards where code = 'Chadwick — Hydraulics' limit 1),
    'Discharge from an available head',
    'Q = \left(\dfrac{h_f\,C^{1.852}\,D^{4.87}}{10.67\,L}\right)^{1/1.852}',
    '{"Q":"discharge the available head can drive (m^3/s)","h_f":"available head (m)","C":"Hazen–Williams coefficient (Hazen–Williams closed form)","D":"internal diameter (m)","L":"pipe length (m)"}'::jsonb,
    'hyd.pipe_flow', '0.1.0',
    'The discharge a known available head can drive through a known pipe. For Hazen–Williams with no minor losses this inverts in closed form (shown). For Darcy–Weisbach the friction factor depends on the very velocity being solved for, so h(Q) is implicit; the engine solves it by bisection on the monotone-increasing h(Q), with the iterations shown in the steps.'
  ),
  (
    'pipe_solve_diameter',
    (select id from public.standards where code = 'Chadwick — Hydraulics' limit 1),
    'Diameter for a head-loss budget',
    'D = \left(\dfrac{10.67\,L\,Q^{1.852}}{C^{1.852}\,h_f}\right)^{1/4.87}',
    '{"D":"smallest diameter that holds the loss within budget (m)","L":"pipe length (m)","Q":"discharge (m^3/s)","C":"Hazen–Williams coefficient (Hazen–Williams closed form)","h_f":"available-head budget (m)"}'::jsonb,
    'hyd.pipe_flow', '0.1.0',
    'The smallest pipe bore that keeps the head loss within a budget for a known discharge. For Hazen–Williams with no minor losses this inverts in closed form (shown). For Darcy–Weisbach h(D) is implicit and monotone-decreasing in D, so the engine brackets the root between 1 mm and 10 m and squeezes it by bisection, with the iterations shown in the steps.'
  )
on conflict (id) do nothing;

commit;
