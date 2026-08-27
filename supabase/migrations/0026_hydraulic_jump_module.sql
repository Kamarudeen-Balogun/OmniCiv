-- 0026_hydraulic_jump_module.sql
-- Register the hyd.hydraulic_jump compute module — Hydraulics' SECOND live module
-- (deepening a thin department: it previously had only hyd.manning). Lets the
-- hydraulic-jump method reference the engine module and lets analyses record its
-- provenance. Mirrors 0015 (manning) / 0025 (do_sag). Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the formulas behind the worked steps for the reference library.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'hyd.hydraulic_jump', '0.1.0', 'hyd',
  'schemas/hyd.hydraulic_jump.input.json',
  '["y2","energy_loss","Fr1","V1","Fr2","critical_depth"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The formulas behind the worked steps of the hydraulic-jump analysis, cited to
-- Chow, Open-Channel Hydraulics (the standard reference for the sequent-depth and
-- energy-loss relations). standard_id is resolved by the natural key `code`;
-- formula_id on a step is a nullable FK, so the derivation still records cleanly
-- if a reference is absent. variables{} is kept backslash-free (plain sub/super
-- notation) so it casts to jsonb; the canonical LaTeX lives in the latex column.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'jump_velocity',
    (select id from public.standards where code = 'Chow — Open-Channel Hydraulics' limit 1),
    'Mean velocity from unit discharge (continuity)',
    'V = \dfrac{q}{y}',
    '{"V":"mean flow velocity (m/s)","q":"unit discharge, Q per unit width (m^2/s)","y":"flow depth (m)"}'::jsonb,
    'hyd.hydraulic_jump', '0.1.0',
    'Per unit width the discharge is q = V*y, so the mean velocity at any depth is simply q/y. Applied at y1 (upstream) and y2 (downstream).'
  ),
  (
    'jump_froude',
    (select id from public.standards where code = 'Chow — Open-Channel Hydraulics' limit 1),
    'Froude number and flow regime',
    'Fr = \dfrac{V}{\sqrt{g\,y}}',
    '{"Fr":"Froude number (dimensionless)","V":"mean flow velocity (m/s)","g":"gravitational acceleration (9.81 m/s^2)","y":"flow depth (m)"}'::jsonb,
    'hyd.hydraulic_jump', '0.1.0',
    'For a rectangular section the Froude number uses the flow depth as the length scale. A jump forms only from a supercritical approach (Fr1>1) and leaves subcritical (Fr2<1).'
  ),
  (
    'sequent_depth',
    (select id from public.standards where code = 'Chow — Open-Channel Hydraulics' limit 1),
    'Sequent (conjugate) depth — Belanger momentum equation',
    'y_2 = \dfrac{y_1}{2}\left(\sqrt{1 + 8\,Fr_1^{2}} - 1\right)',
    '{"y_2":"sequent (downstream) depth (m)","y_1":"upstream supercritical depth (m)","Fr_1":"upstream Froude number (dimensionless)"}'::jsonb,
    'hyd.hydraulic_jump', '0.1.0',
    'Equating the specific-force (momentum) function before and after the jump in a rectangular channel gives this relation between the two conjugate depths. Depends only on the approach depth and its Froude number.'
  ),
  (
    'specific_energy',
    (select id from public.standards where code = 'Chow — Open-Channel Hydraulics' limit 1),
    'Specific energy',
    'E = y + \dfrac{V^{2}}{2g}',
    '{"E":"specific energy head, relative to the bed (m)","y":"flow depth (m)","V":"mean flow velocity (m/s)","g":"gravitational acceleration (9.81 m/s^2)"}'::jsonb,
    'hyd.hydraulic_jump', '0.1.0',
    'Depth plus velocity head. Evaluated each side of the jump; the drop E1-E2 is the head the jump dissipates and cross-checks the closed-form energy loss.'
  ),
  (
    'energy_loss',
    (select id from public.standards where code = 'Chow — Open-Channel Hydraulics' limit 1),
    'Energy loss across the jump',
    '\Delta E = \dfrac{(y_2 - y_1)^{3}}{4\,y_1\,y_2}',
    '{"Delta E":"head dissipated in the jump (m)","y_1":"upstream depth (m)","y_2":"sequent depth (m)"}'::jsonb,
    'hyd.hydraulic_jump', '0.1.0',
    'The closed-form head loss of a jump in a rectangular channel, obtained by subtracting the two specific energies once the momentum relation fixes y2. Always non-negative; grows sharply with the depth ratio.'
  ),
  (
    'critical_depth',
    (select id from public.standards where code = 'Chow — Open-Channel Hydraulics' limit 1),
    'Critical depth and minimum specific energy',
    'y_c = \left(\dfrac{q^{2}}{g}\right)^{1/3},\quad E_{\min} = \tfrac{3}{2}\,y_c',
    '{"y_c":"critical depth (m)","q":"unit discharge (m^2/s)","g":"gravitational acceleration (9.81 m/s^2)","E_min":"minimum specific energy (m)"}'::jsonb,
    'hyd.hydraulic_jump', '0.1.0',
    'The depth at which specific energy is a minimum for a given unit discharge; Fr=1 there. A jump straddles it: y1 < y_c < y2. It is the nose of the specific-energy (E-y) curve.'
  ),
  (
    'jump_classification',
    (select id from public.standards where code = 'Chow — Open-Channel Hydraulics' limit 1),
    'Hydraulic-jump classification by approach Froude number',
    '\text{type} = f(Fr_1)\ \ (\text{undular} <1.7 \le \text{weak} <2.5 \le \text{oscillating} <4.5 \le \text{steady} <9 \le \text{strong})',
    '{"Fr_1":"upstream Froude number (dimensionless)","type":"USBR/Chow jump category"}'::jsonb,
    'hyd.hydraulic_jump', '0.1.0',
    'The USBR (Bradley-Peterka) / Chow scheme grading the jump by its approach Froude number, from an undular ripple through the well-defined steady jump to a strong, rough jump.'
  )
on conflict (id) do nothing;

commit;
