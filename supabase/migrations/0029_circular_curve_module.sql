-- 0029_circular_curve_module.sql
-- Register the svy.circular_curve compute module — Surveying & Geomatics' SECOND
-- live module (after svy.traverse_bowditch, 0023). Lets the circular-curve
-- setting-out method reference the engine module and lets analyses record its
-- provenance. Mirrors 0023 (traverse_bowditch) / 0024 (vertical_curve). Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the eight formulas behind the worked steps for the reference library.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'svy.circular_curve', '0.1.0', 'svy',
  'schemas/svy.circular_curve.input.json',
  '["tangent","curve_length","long_chord","external","mid_ordinate","degree_of_curve","pc_station","pt_station"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The eight formulas behind the worked steps of a simple circular horizontal
-- curve set out by the deflection-angle (Rankine's) method, all cited to Ghilani,
-- Elementary Surveying. standard_id is resolved by the natural key `code`;
-- formula_id on a step is a nullable FK, so the derivation still records cleanly
-- if a reference is absent. variables{} is kept backslash-free (plain
-- sub/superscript notation) so it casts to jsonb; the canonical LaTeX with
-- \dfrac, \sec etc. lives in the latex column.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'curve_tangent',
    (select id from public.standards where code = 'Ghilani — Elementary Surveying' limit 1),
    'Tangent length of a circular curve',
    'T = R\,\tan\dfrac{\Delta}{2}',
    '{"T":"tangent length — PI to each tangent point (m)","R":"curve radius (m)","Delta":"deflection (intersection) angle between the two straights (deg)"}'::jsonb,
    'svy.circular_curve', '0.1.0',
    'The distance back from the point of intersection (PI) to each tangent point (PC and PT) along the straights. It locates the PC once the PI chainage is known: ch_PC = ch_PI - T.'
  ),
  (
    'curve_arc_length',
    (select id from public.standards where code = 'Ghilani — Elementary Surveying' limit 1),
    'Arc (curve) length',
    'L = R\,\Delta_{\text{rad}} = \dfrac{\pi R\,\Delta}{180}',
    '{"L":"arc length of the curve, PC to PT (m)","R":"curve radius (m)","Delta":"deflection angle (deg)","Delta_rad":"deflection angle in radians"}'::jsonb,
    'svy.circular_curve', '0.1.0',
    'The length measured along the curve itself (not the chord). Chainage runs continuously through the arc, so ch_PT = ch_PC + L.'
  ),
  (
    'curve_long_chord',
    (select id from public.standards where code = 'Ghilani — Elementary Surveying' limit 1),
    'Long chord',
    'C = 2R\,\sin\dfrac{\Delta}{2}',
    '{"C":"long chord — straight-line distance PC to PT (m)","R":"curve radius (m)","Delta":"deflection angle (deg)"}'::jsonb,
    'svy.circular_curve', '0.1.0',
    'The straight line joining the two tangent points. At Delta = 60 deg the long chord equals the radius. It is the base the mid-ordinate is measured from.'
  ),
  (
    'curve_external',
    (select id from public.standards where code = 'Ghilani — Elementary Surveying' limit 1),
    'External distance',
    'E = R\left(\sec\dfrac{\Delta}{2} - 1\right)',
    '{"E":"external distance — PI to the mid-point of the curve (m)","R":"curve radius (m)","Delta":"deflection angle (deg)"}'::jsonb,
    'svy.circular_curve', '0.1.0',
    'The clearance from the apex (PI) in to the mid-curve point MC, measured along the bisector of the deflection angle. It governs sight lines and obstruction clearance at the apex.'
  ),
  (
    'curve_mid_ordinate',
    (select id from public.standards where code = 'Ghilani — Elementary Surveying' limit 1),
    'Mid-ordinate',
    'M = R\left(1 - \cos\dfrac{\Delta}{2}\right)',
    '{"M":"mid-ordinate — long chord to the mid-point of the curve (m)","R":"curve radius (m)","Delta":"deflection angle (deg)"}'::jsonb,
    'svy.circular_curve', '0.1.0',
    'The offset from the middle of the long chord out to the curve (point MC). It satisfies the identity M = E·cos(Delta/2), which the engine verifies as a self-check.'
  ),
  (
    'curve_degree',
    (select id from public.standards where code = 'Ghilani — Elementary Surveying' limit 1),
    'Degree of curve (arc definition)',
    'D = \dfrac{5729.578}{R}',
    '{"D":"degree of curve — central angle subtended by a 100-unit arc (deg per 100 units)","R":"curve radius (m)"}'::jsonb,
    'svy.circular_curve', '0.1.0',
    'The arc-definition degree of curve: the central angle subtended by a 100-unit length of arc, D = (100/R)·(180/pi). A sharper (smaller-radius) curve has a larger D.'
  ),
  (
    'curve_chainages',
    (select id from public.standards where code = 'Ghilani — Elementary Surveying' limit 1),
    'Chainages of the tangent points',
    '\text{ch}_{PC} = \text{ch}_{PI} - T,\quad \text{ch}_{PT} = \text{ch}_{PC} + L',
    '{"ch_PC":"chainage of the point of curvature PC (m)","ch_PT":"chainage of the point of tangency PT (m)","ch_PI":"chainage of the point of intersection PI (m)","T":"tangent length (m)","L":"arc length (m)"}'::jsonb,
    'svy.circular_curve', '0.1.0',
    'The curve is chained from the known PI: subtract the tangent to reach the start (PC), then add the arc length to reach the end (PT). Chainage is continuous along the arc, not along the tangents.'
  ),
  (
    'curve_deflection',
    (select id from public.standards where code = 'Ghilani — Elementary Surveying' limit 1),
    'Setting-out deflection angle (Rankine''s method)',
    '\delta_i = \dfrac{l_i}{L}\cdot\dfrac{\Delta}{2}',
    '{"delta_i":"deflection angle to peg i, turned from the back tangent (deg)","l_i":"arc distance from PC to peg i (m)","L":"total arc length (m)","Delta":"deflection angle (deg)"}'::jsonb,
    'svy.circular_curve', '0.1.0',
    'The theodolite occupies PC, sights the back tangent, and turns delta_i to set each peg; equivalently delta = l/(2R) in radians. The cumulative deflection to PT is exactly Delta/2 — the classic field check the engine verifies.'
  )
on conflict (id) do nothing;

commit;
