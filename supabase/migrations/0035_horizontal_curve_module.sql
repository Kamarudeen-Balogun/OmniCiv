-- 0035_horizontal_curve_module.sql
-- Register the trn.horizontal_curve compute module — the geometric DESIGN of a
-- highway horizontal curve from the point-mass balance e + f = V^2/(K R), for
-- EITHER unit system, solving whichever design question is asked: the minimum
-- radius for a speed, the super-elevation a radius needs, the safe speed of a
-- built curve, or the side-friction a curve demands (plus the optional sight-
-- distance clearance and super-elevation runoff length). Lets the horizontal-
-- curve method reference the engine module and lets analyses record its
-- provenance. Mirrors 0024 (vertical_curve) — the transportation sibling.
-- Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the eight formulas behind the worked steps for the reference
-- library. The DB registry uses the short domain 'trn' (matching trn.vertical_curve);
-- the engine registers the long form 'transportation' — a pre-existing split kept
-- intact here. standard_id is resolved by the natural key `code`; formula_id on a
-- step is a nullable FK, so a derivation still records cleanly even if the
-- reference library is not seeded. variables{} is kept backslash-free (plain
-- sub/superscript notation) so it casts to jsonb; the canonical LaTeX with \dfrac,
-- \sqrt etc. lives in the latex column.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'trn.horizontal_curve', '0.1.0', 'trn',
  'schemas/trn.horizontal_curve.input.json',
  '["R_min","e_required","f_required","e_design","V_safe","f_demand","utilization","ef_demand","R_nc","M_clearance","L_runoff"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'hc_superelevation_eq',
    (select id from public.standards where code = 'AASHTO Green Book' limit 1),
    'Point-mass equation for a highway curve',
    'e + f = \dfrac{V^2}{gR} = \dfrac{V^2}{K\,R}',
    '{"e":"super-elevation (transverse banking of the pavement, as a slope)","f":"side-friction factor mobilised between tyre and pavement","V":"design speed (km/h metric, mph US)","R":"curve radius (m metric, ft US)","g":"acceleration of gravity","K":"unit constant: 127 metric (V in km/h, R in m), 15 US (V in mph, R in ft)"}'::jsonb,
    'trn.horizontal_curve', '0.1.0',
    'A vehicle on a curve needs a centripetal force V^2/R; it is supplied by the pavement banking e plus the side friction f. Balancing them as a point mass gives e + f = V^2/(gR). Folding g and the speed-unit conversion into one constant K gives the working form e + f = V^2/(KR), with K = 127 in metric (3.6^2 times g) and 15 in US customary (g times 1.4667^2). Fixing any three of V, R, e, f makes the fourth a closed form, so every horizontal-curve design question is one rearrangement of this single equation.'
  ),
  (
    'hc_min_radius',
    (select id from public.standards where code = 'AASHTO Green Book' limit 1),
    'Minimum curve radius for a design speed',
    'R_{min} = \dfrac{V^2}{K\,(e_{max}+f_{max})}',
    '{"R_min":"sharpest (smallest) radius allowed at the design speed","V":"design speed","K":"unit constant (127 metric, 15 US)","e_max":"maximum super-elevation the standard allows","f_max":"maximum (allowable) side-friction factor"}'::jsonb,
    'trn.horizontal_curve', '0.1.0',
    'The sharpest curve a design speed permits spends the full super-elevation and side-friction budget at once, with e = e_max and f = f_max. Rearranging the point-mass balance for R gives the minimum radius. A larger radius is always acceptable; a smaller one cannot be held at the design speed without exceeding e_max or f_max.'
  ),
  (
    'hc_superelevation',
    (select id from public.standards where code = 'AASHTO Green Book' limit 1),
    'Required super-elevation for a radius',
    'e = \dfrac{V^2}{K\,R} - f_{max}, \qquad e_{design} = \min(e,\, e_{max})',
    '{"e":"super-elevation the radius requires (side friction taken at f_max)","V":"design speed","K":"unit constant (127 metric, 15 US)","R":"curve radius","f_max":"allowable side-friction factor","e_max":"maximum super-elevation the standard allows","e_design":"super-elevation to adopt, capped into 0..e_max"}'::jsonb,
    'trn.horizontal_curve', '0.1.0',
    'For a chosen radius the banking must supply whatever the side friction (taken at its allowable maximum) does not. If the required e comes out at or below zero the radius is gentle enough for a normal crown; if it exceeds e_max the radius is too sharp for the speed and must be increased to at least R_min. The design value is the required e clamped into the range 0 to e_max.'
  ),
  (
    'hc_safe_speed',
    (select id from public.standards where code = 'AASHTO Green Book' limit 1),
    'Greatest safe speed on a built curve',
    'V = \sqrt{K\,R\,(e + f_{max})}',
    '{"V":"greatest safe speed on the existing curve","K":"unit constant (127 metric, 15 US)","R":"radius of the built curve","e":"built super-elevation of the curve","f_max":"allowable side-friction factor at that speed"}'::jsonb,
    'trn.horizontal_curve', '0.1.0',
    'Solving the balance for V gives the fastest speed a built curve can carry with its actual radius and banking, using side friction up to its allowable value. Because f_max itself falls with speed, when it is read from the AASHTO table the engine iterates V and f_max to a consistent pair. The result is compared with the intended design speed to report the spare margin or the shortfall.'
  ),
  (
    'hc_side_friction',
    (select id from public.standards where code = 'AASHTO Green Book' limit 1),
    'Side-friction demand on a curve',
    'f = \dfrac{V^2}{K\,R} - e, \qquad \dfrac{f}{f_{max}} \le 1',
    '{"f":"side friction the curve demands at the speed","V":"speed being checked","K":"unit constant (127 metric, 15 US)","R":"radius of the curve","e":"built super-elevation","f_max":"allowable side-friction factor","f/f_max":"utilisation: demand as a fraction of the allowable"}'::jsonb,
    'trn.horizontal_curve', '0.1.0',
    'For an existing curve and speed the friction the tyres must supply is whatever the banking does not. Dividing by the allowable f_max gives a utilisation ratio: at or below 1 the curve is safe, above 1 the demand exceeds the comfortable side friction and the curve is too sharp or too fast for the speed. A negative f means the curve is over-banked for the speed (the vehicle tends to slide inward), which is still safe.'
  ),
  (
    'hc_no_superelevation_radius',
    (select id from public.standards where code = 'AASHTO Green Book' limit 1),
    'No-super-elevation (normal-crown) radius',
    'R_{nc} = \dfrac{V^2}{K\,f_{max}}',
    '{"R_nc":"largest radius that still needs more than a normal crown","V":"design speed","K":"unit constant (127 metric, 15 US)","f_max":"allowable side-friction factor"}'::jsonb,
    'trn.horizontal_curve', '0.1.0',
    'Setting e = 0 in the balance gives the radius at which side friction alone carries the curve. For any radius at or above R_nc a flat, normally-crowned pavement is adequate at the design speed; below it some super-elevation is required. It is the upper companion to R_min, bracketing the range where banking is actually needed.'
  ),
  (
    'hc_sight_clearance',
    (select id from public.standards where code = 'AASHTO Green Book' limit 1),
    'Sight-distance clearance (middle ordinate)',
    'M = R\left[1 - \cos\dfrac{28.65\,S}{R}\right]',
    '{"M":"middle-ordinate clearance from the centreline to a sight obstruction","R":"curve radius","S":"available sight distance along the curve","28.65":"90/pi, converting the half-arc angle S/(2R) to degrees"}'::jsonb,
    'trn.horizontal_curve', '0.1.0',
    'A roadside obstruction (barrier, cut face, wall) limits how far a driver sees around a horizontal curve. The lateral clearance needed is the middle ordinate of the arc that subtends the sight distance S: the half-angle is S/(2R) and M = R times (1 - cos) of it. The factor 28.65 = 90/pi expresses that half-angle in degrees. Compare M against the actual offset to the obstruction to confirm the sight line is clear.'
  ),
  (
    'hc_runoff_length',
    (select id from public.standards where code = 'AASHTO Green Book' limit 1),
    'Super-elevation runoff length',
    'L_r = \dfrac{w\,n\,e}{\Delta}',
    '{"L_r":"length over which the super-elevation is introduced","w":"width of one rotated lane","n":"number of lanes rotated about the axis","e":"design super-elevation to attain","Delta":"maximum relative gradient between pavement edge and axis of rotation"}'::jsonb,
    'trn.horizontal_curve', '0.1.0',
    'The banking cannot be applied abruptly; it is ramped in over a runoff length as the outer edge is raised relative to the axis of rotation. Limiting the relative gradient between the edge and the axis to a maximum value (which tightens with more lanes rotated) sets the length needed to reach the design super-elevation smoothly.'
  )
on conflict (id) do nothing;

commit;
