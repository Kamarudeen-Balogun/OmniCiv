-- 0024_vertical_curve_module.sql
-- Register the trn.vertical_curve compute module — Transportation & Highway
-- Engineering's FIRST live module (the department was previously dark: 0 live
-- modules). Lets the vertical-curve method reference the engine module and lets
-- analyses record its provenance. Mirrors 0023 (traverse_bowditch). Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the five formulas behind the worked steps for the reference library.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'trn.vertical_curve', '0.1.0', 'trn',
  'schemas/trn.vertical_curve.input.json',
  '["grade_diff","K","turning_station","turning_elevation","bvc_elevation","evc_elevation"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The five formulas behind the worked steps of an equal-tangent parabolic
-- vertical curve, cited to the AASHTO Green Book. standard_id is resolved by the
-- natural key `code`; formula_id on a step is a nullable FK, so the derivation
-- still records cleanly if a reference is absent. variables{} is kept
-- backslash-free (plain sub/superscript notation) so it casts to jsonb; the
-- canonical LaTeX with \dfrac etc. lives in the latex column.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'grade_difference',
    (select id from public.standards where code = 'AASHTO Green Book' limit 1),
    'Algebraic difference in grades',
    'A = \left| g_2 - g_1 \right|',
    '{"A":"algebraic grade difference (percent)","g_1":"incoming grade (percent)","g_2":"outgoing grade (percent)"}'::jsonb,
    'trn.vertical_curve', '0.1.0',
    'The magnitude of the change in grade the curve must absorb. It sets the sharpness of the curve: a crest has g1 > g2, a sag has g1 < g2.'
  ),
  (
    'k_value',
    (select id from public.standards where code = 'AASHTO Green Book' limit 1),
    'Rate of vertical curvature (K value)',
    'K = \dfrac{L}{A}',
    '{"K":"rate of vertical curvature — horizontal length per percent of grade change (m/%)","L":"curve length, BVC to EVC (m)","A":"algebraic grade difference (percent)"}'::jsonb,
    'trn.vertical_curve', '0.1.0',
    'The horizontal distance needed to change the grade by one percent. K is the design control compared against the AASHTO minimum-K tables for stopping/passing sight distance at a given design speed.'
  ),
  (
    'bvc_evc',
    (select id from public.standards where code = 'AASHTO Green Book' limit 1),
    'Begin- and end-of-curve stations and elevations',
    '\text{sta}_{BVC} = \text{sta}_{PVI} - \tfrac{L}{2}, \quad y_{BVC} = y_{PVI} - g_1\tfrac{L}{2}; \qquad \text{sta}_{EVC} = \text{sta}_{PVI} + \tfrac{L}{2}, \quad y_{EVC} = y_{PVI} + g_2\tfrac{L}{2}',
    '{"sta_BVC":"station at begin of curve (m)","y_BVC":"elevation at begin of curve (m)","sta_EVC":"station at end of curve (m)","y_EVC":"elevation at end of curve (m)","sta_PVI":"station of the point of vertical intersection (m)","y_PVI":"elevation of the PVI (m)","L":"curve length (m)","g_1":"incoming grade (fraction)","g_2":"outgoing grade (fraction)"}'::jsonb,
    'trn.vertical_curve', '0.1.0',
    'For an equal-tangent curve the length is split equally about the PVI. The tangent points BVC and EVC sit L/2 back and ahead along the incoming and outgoing grade lines.'
  ),
  (
    'vertical_curve_elevation',
    (select id from public.standards where code = 'AASHTO Green Book' limit 1),
    'Elevation on the parabolic curve',
    'y(x) = y_{BVC} + g_1\,x + \dfrac{g_2 - g_1}{2L}\,x^{2}',
    '{"y(x)":"elevation on the curve at distance x from BVC (m)","y_BVC":"elevation at begin of curve (m)","g_1":"incoming grade (fraction)","g_2":"outgoing grade (fraction)","L":"curve length (m)","x":"horizontal distance measured from BVC (m)"}'::jsonb,
    'trn.vertical_curve', '0.1.0',
    'A constant rate of grade change (g2 - g1)/L integrates to a parabola. The elevation at any station is the tangent-grade term plus the quadratic offset; it meets each tangent exactly at BVC and EVC.'
  ),
  (
    'turning_point',
    (select id from public.standards where code = 'AASHTO Green Book' limit 1),
    'Turning (high/low) point of the curve',
    'x_t = \dfrac{-g_1\,L}{g_2 - g_1}',
    '{"x_t":"distance from BVC to the high/low point (m)","g_1":"incoming grade (fraction)","g_2":"outgoing grade (fraction)","L":"curve length (m)"}'::jsonb,
    'trn.vertical_curve', '0.1.0',
    'The vertex of the parabola, where the grade is momentarily zero — the crest high point or sag low point that governs drainage and sight distance. It is an interior point only when the grades reverse sign (0 <= x_t <= L); otherwise the profile is monotonic and the extreme is an endpoint.'
  )
on conflict (id) do nothing;

commit;
