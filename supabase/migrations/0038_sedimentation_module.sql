-- 0038_sedimentation_module.sql
-- Register the env.sedimentation compute module — discrete (Type I) particle
-- settling in a sedimentation basin (grit chamber, plain settling tank, primary
-- clarifier): the terminal settling velocity of a particle by Stokes' law (laminar)
-- or the general drag law across the transitional and Newton regimes, and the basin
-- surface overflow rate, removal efficiency, required area or smallest fully-removed
-- particle that follow — for ANY particle / fluid / basin configuration and whichever
-- quantity is unknown. Lets the module be 'live' (its module_key FKs
-- compute_modules.key) and lets analyses record its provenance. Mirrors 0037
-- (pipe_flow) and 0025 (do_sag, the environmental sibling). Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the ten formulas behind the worked steps for the reference library.
-- The DB registry uses the short domain 'env' (matching env.do_sag); the engine
-- registers the long form 'environmental' — a pre-existing split kept intact here.
--
-- Every relation is cited to Davis & Cornwell (Introduction to Environmental
-- Engineering), which presents the discrete-settling / Stokes / Newton drag and
-- overflow-rate methods used here (Reynolds & Richards give the same). standard_id
-- is resolved by the natural key `code`; formula_id on a step is a nullable FK, so a
-- derivation still records cleanly even if the reference library is not seeded. The
-- `variables` jsonb is written BACKSLASH-FREE (0025 style — plain ASCII keys with
-- underscore subscripts) so it casts to jsonb cleanly; the canonical LaTeX (with
-- \dfrac, \sqrt, \rho, etc.) lives in the latex column.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'env.sedimentation', '0.1.0', 'env',
  'schemas/env.sedimentation.input.json',
  '["removal","vs","vo","Re_p","Cd","surface_area","d_crit","t_detention"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The ten formulas behind the worked steps of discrete (Type I) settling, cited to
-- Davis & Cornwell, Introduction to Environmental Engineering. variables{} is kept
-- backslash-free (plain sub/superscript notation) so it casts to jsonb; the
-- canonical LaTeX with \dfrac etc. lives in the latex column.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'sed_fluid_props',
    (select id from public.standards where code = 'Davis — Environmental Engineering' limit 1),
    'Water properties from temperature',
    '\rho,\ \mu = f(T);\qquad \nu = \dfrac{\mu}{\rho}',
    '{"rho":"fluid (water) density (kg/m^3)","mu":"dynamic viscosity (Pa.s)","nu":"kinematic viscosity (m^2/s)","T":"water temperature (deg C)"}'::jsonb,
    'env.sedimentation', '0.1.0',
    'Settling depends strongly on the fluid. Water density and dynamic viscosity are taken from the temperature by standard correlations (mu falls sharply as water warms, so warm water settles particles faster), then combined into the kinematic viscosity nu = mu/rho used by the Reynolds number. Either property may be overridden to model a non-water fluid.'
  ),
  (
    'sed_stokes',
    (select id from public.standards where code = 'Davis — Environmental Engineering' limit 1),
    'Settling velocity, laminar (Stokes'' law)',
    'v_s = \dfrac{g\,(\rho_p - \rho)\,d^{2}}{18\,\mu}',
    '{"v_s":"terminal settling velocity (m/s)","g":"gravitational acceleration (9.81 m/s^2)","rho_p":"particle density (kg/m^3)","rho":"fluid density (kg/m^3)","d":"particle diameter (m; input in mm)","mu":"dynamic viscosity (Pa.s)"}'::jsonb,
    'env.sedimentation', '0.1.0',
    'For a small particle settling slowly (particle Reynolds number Re_p <= 1) the drag coefficient is C_D = 24/Re_p and the force balance collapses to the closed form vs = g(rho_p - rho)d^2/(18 mu). The velocity scales with the square of the diameter and with the density difference, and inversely with viscosity. Valid only in the laminar (Stokes) range; the module checks Re_p and switches laws when it is exceeded.'
  ),
  (
    'sed_reynolds',
    (select id from public.standards where code = 'Davis — Environmental Engineering' limit 1),
    'Particle Reynolds number',
    'Re_p = \dfrac{v_s\,d}{\nu} = \dfrac{\rho\,v_s\,d}{\mu}',
    '{"Re_p":"particle Reynolds number (dimensionless)","v_s":"settling velocity (m/s)","d":"particle diameter (m)","nu":"kinematic viscosity (m^2/s)","rho":"fluid density (kg/m^3)","mu":"dynamic viscosity (Pa.s)"}'::jsonb,
    'env.sedimentation', '0.1.0',
    'The particle Reynolds number Re_p = vs*d/nu sorts the settling regime: Stokes (laminar) at Re_p <= 1, transitional for 1 < Re_p < 1000, and Newton (turbulent) at Re_p >= 1000. Because Re_p contains the settling velocity being solved for, it is evaluated from the Stokes trial value first to decide which drag law applies.'
  ),
  (
    'sed_drag_cd',
    (select id from public.standards where code = 'Davis — Environmental Engineering' limit 1),
    'Drag coefficient (Stokes–transitional–Newton)',
    'C_D = \dfrac{24}{Re_p} + \dfrac{3}{\sqrt{Re_p}} + 0.34',
    '{"C_D":"drag coefficient (dimensionless)","Re_p":"particle Reynolds number"}'::jsonb,
    'env.sedimentation', '0.1.0',
    'A single correlation for the drag coefficient of a sphere spanning all three regimes: as Re_p -> 0 the 24/Re_p term reproduces Stokes, and at large Re_p it tends to the near-constant Newton value of about 0.34-0.4. In the transitional range C_D depends on the velocity, so the settling velocity is implicit and the engine iterates it to a tight tolerance from the Stokes seed.'
  ),
  (
    'sed_settling_velocity',
    (select id from public.standards where code = 'Davis — Environmental Engineering' limit 1),
    'Settling velocity, general (drag balance)',
    'v_s = \sqrt{\dfrac{4\,g\,(\rho_p - \rho)\,d}{3\,C_D\,\rho}}',
    '{"v_s":"terminal settling velocity (m/s)","g":"gravitational acceleration (9.81 m/s^2)","rho_p":"particle density (kg/m^3)","rho":"fluid density (kg/m^3)","d":"particle diameter (m)","C_D":"drag coefficient (dimensionless)"}'::jsonb,
    'env.sedimentation', '0.1.0',
    'The general terminal-velocity law, from balancing submerged weight against drag on a sphere: vs = sqrt(4 g (rho_p - rho) d / (3 C_D rho)). It holds in every regime once C_D is known; substituting C_D = 24/Re_p recovers Stokes. Outside the laminar range C_D itself depends on vs, so the engine solves this by fixed-point iteration, converging in a handful of steps.'
  ),
  (
    'sed_overflow_rate',
    (select id from public.standards where code = 'Davis — Environmental Engineering' limit 1),
    'Surface overflow rate (surface loading)',
    'v_o = \dfrac{Q}{A}',
    '{"v_o":"surface overflow rate / surface loading (m/d; equivalently m^3 per m^2 per day)","Q":"design flow through the basin (m^3/d)","A":"plan (surface) area of the basin (m^2)"}'::jsonb,
    'env.sedimentation', '0.1.0',
    'In an ideal horizontal-flow basin the surface overflow rate vo = Q/A is the design settling velocity: it is the settling velocity of the slowest particle that is still completely removed. Notably it depends only on the surface area, not the depth — the basis of the classic result that a shallower, larger-footprint tank removes the same particles.'
  ),
  (
    'sed_removal_efficiency',
    (select id from public.standards where code = 'Davis — Environmental Engineering' limit 1),
    'Removal efficiency of a discrete particle',
    'E = \min\!\left(\dfrac{v_s}{v_o},\,1\right)\times 100\%',
    '{"E":"removal efficiency of the particle (percent)","v_s":"settling velocity of the particle (m/d)","v_o":"surface overflow rate (m/d)"}'::jsonb,
    'env.sedimentation', '0.1.0',
    'A discrete particle with vs >= vo reaches the floor within the tank and is completely removed (E = 100 percent). A slower particle (vs < vo) is removed only in the fraction vs/vo, because only those entering low enough in the inlet reach the sludge zone before the outlet. This is the ideal-basin removal rule; short-circuiting and turbulence reduce it in practice.'
  ),
  (
    'sed_required_area',
    (select id from public.standards where code = 'Davis — Environmental Engineering' limit 1),
    'Required surface area for a design particle',
    'v_o = v_s \;\Rightarrow\; A = \dfrac{Q}{v_s}',
    '{"A":"surface area needed to fully remove the design particle (m^2)","Q":"design flow (m^3/d)","v_s":"settling velocity of the design particle (m/d)","v_o":"design surface overflow rate (m/d)"}'::jsonb,
    'env.sedimentation', '0.1.0',
    'To remove a chosen design particle completely, the basin is sized so the overflow rate equals that particle''s settling velocity: setting vo = vs gives A = Q/vs. This is the standard sizing step for a grit chamber or primary clarifier once the target particle (size and density) is fixed.'
  ),
  (
    'sed_critical_diameter',
    (select id from public.standards where code = 'Davis — Environmental Engineering' limit 1),
    'Smallest fully-removed particle (invert at v_s = v_o)',
    'd^{*} = \sqrt{\dfrac{18\,\mu\,v_o}{g\,(\rho_p - \rho)}}',
    '{"d_star":"smallest particle diameter that is completely removed (m; reported in mm)","mu":"dynamic viscosity (Pa.s)","v_o":"surface overflow rate (m/s)","g":"gravitational acceleration (9.81 m/s^2)","rho_p":"particle density (kg/m^3)","rho":"fluid density (kg/m^3)"}'::jsonb,
    'env.sedimentation', '0.1.0',
    'The critical diameter is the particle whose settling velocity equals the overflow rate; particles this size or larger are fully removed. It is found by inverting the settling law at vs = vo. In the laminar range this is the closed form d* = sqrt(18 mu vo / (g (rho_p - rho))) shown here; outside it, vs(d) is monotone in d and the engine finds the root by bisection.'
  ),
  (
    'sed_detention_time',
    (select id from public.standards where code = 'Davis — Environmental Engineering' limit 1),
    'Detention (retention) time',
    't_d = \dfrac{V}{Q} = \dfrac{A\,H}{Q}',
    '{"t_d":"hydraulic detention (retention) time (h)","V":"basin volume (m^3)","A":"surface area (m^2)","H":"basin side water depth (m)","Q":"design flow (m^3/d)"}'::jsonb,
    'env.sedimentation', '0.1.0',
    'The mean time a parcel of water spends in the basin, td = V/Q = A*H/Q. Typical primary-clarifier detention is roughly 1.5-2.5 hours. Together with the overflow rate it characterises the tank: the overflow rate governs which particles are removed, while the detention time governs flocculation opportunity and scour.'
  )
on conflict (id) do nothing;

commit;
