-- 0023_traverse_bowditch_module.sql
-- Register the svy.traverse_bowditch compute module — Surveying & Geomatics'
-- FIRST live module (the department was previously dark: 0 live modules). Lets
-- the traverse-bowditch method reference the engine module and lets analyses
-- record its provenance. Mirrors 0019 (concrete_strength). Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the six formulas behind the worked steps for the reference library.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'svy.traverse_bowditch', '0.1.0', 'svy',
  'schemas/svy.traverse_bowditch.input.json',
  '["misclosure","precision","area","perimeter","sum_lat","sum_dep"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The six formulas behind the worked steps, all cited to Ghilani & Wolf,
-- Elementary Surveying. standard_id is resolved by the natural key `code`;
-- formula_id on a step is a nullable FK, so the derivation still records cleanly
-- if a reference is absent. variables{} is kept backslash-free (plain
-- sub/superscript notation) so it casts to jsonb; the canonical LaTeX with
-- \dfrac, \sqrt etc. lives in the latex column.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'lat_dep',
    (select id from public.standards where code = 'Ghilani — Elementary Surveying' limit 1),
    'Latitude and departure of a traverse leg',
    '\Delta N = L\cos\theta, \qquad \Delta E = L\sin\theta',
    '{"Delta N":"latitude — northing component of the leg (m)","Delta E":"departure — easting component of the leg (m)","L":"horizontal length of the leg (m)","theta":"whole-circle bearing, clockwise from north (deg)"}'::jsonb,
    'svy.traverse_bowditch', '0.1.0',
    'Each leg is resolved into its north (latitude) and east (departure) components from its whole-circle bearing. Around a closed loop the latitudes and departures each sum to zero when measurement is perfect.'
  ),
  (
    'misclosure',
    (select id from public.standards where code = 'Ghilani — Elementary Surveying' limit 1),
    'Linear misclosure of the traverse',
    'e = \sqrt{\left(\sum \Delta N\right)^2 + \left(\sum \Delta E\right)^2}',
    '{"e":"linear misclosure — length of the closing gap (m)","sum Delta N":"closing error in latitude (m)","sum Delta E":"closing error in departure (m)"}'::jsonb,
    'svy.traverse_bowditch', '0.1.0',
    'The resultant of the closing errors in latitude and departure: how far the raw traverse fails to return to its start. Zero for a perfectly measured loop.'
  ),
  (
    'relative_precision',
    (select id from public.standards where code = 'Ghilani — Elementary Surveying' limit 1),
    'Relative precision of the traverse',
    '\text{precision} = 1 : \dfrac{P}{e}',
    '{"P":"perimeter — total traverse length, sum of the leg lengths (m)","e":"linear misclosure (m)"}'::jsonb,
    'svy.traverse_bowditch', '0.1.0',
    'Misclosure expressed as a fraction of the perimeter, reported as 1 : (P/e). A larger denominator is a better-quality traverse; typical acceptance thresholds run from about 1:3000 (ordinary) to 1:10000+ (control).'
  ),
  (
    'bowditch_correction',
    (select id from public.standards where code = 'Ghilani — Elementary Surveying' limit 1),
    'Bowditch (compass) rule correction',
    '\delta\Delta N_i = -e_N\,\dfrac{L_i}{P}, \qquad \delta\Delta E_i = -e_E\,\dfrac{L_i}{P}',
    '{"delta Delta N_i":"correction to the latitude of leg i (m)","delta Delta E_i":"correction to the departure of leg i (m)","e_N":"closing error in latitude (m)","e_E":"closing error in departure (m)","L_i":"length of leg i (m)","P":"perimeter (m)"}'::jsonb,
    'svy.traverse_bowditch', '0.1.0',
    'The Bowditch (compass) rule distributes the misclosure to each leg in proportion to its length, assuming angular and linear precision are comparable. The corrections sum to minus the closing error, so the adjusted latitudes and departures each close to zero.'
  ),
  (
    'adjusted_coordinates',
    (select id from public.standards where code = 'Ghilani — Elementary Surveying' limit 1),
    'Adjusted station coordinates by running sum',
    'E_i = E_{i-1} + \Delta E_i'', \qquad N_i = N_{i-1} + \Delta N_i''',
    '{"E_i":"easting of station i (m)","N_i":"northing of station i (m)","Delta E_i (adjusted)":"adjusted departure of leg i (m)","Delta N_i (adjusted)":"adjusted latitude of leg i (m)"}'::jsonb,
    'svy.traverse_bowditch', '0.1.0',
    'Coordinates are propagated from the known start station by accumulating the adjusted departures (easting) and latitudes (northing). Because the adjusted components close, the loop returns exactly to the start.'
  ),
  (
    'area_shoelace',
    (select id from public.standards where code = 'Ghilani — Elementary Surveying' limit 1),
    'Enclosed area by the coordinate (shoelace) method',
    'A = \tfrac{1}{2}\left|\sum_{i=1}^{n} \left(E_i N_{i+1} - E_{i+1} N_i\right)\right|',
    '{"A":"enclosed area of the traverse polygon (m^2)","E_i":"easting of station i (m)","N_i":"northing of station i (m)","n":"number of stations"}'::jsonb,
    'svy.traverse_bowditch', '0.1.0',
    'The area enclosed by the adjusted (closed) polygon, from the cross-products of successive station coordinates. Indices wrap so station n+1 is station 1.'
  )
on conflict (id) do nothing;

commit;
