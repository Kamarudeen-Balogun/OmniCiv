-- 0039_levelling_module.sql
-- Register the svy.levelling compute module — differential (spirit) levelling
-- reduction: reducing a full level-book run to reduced levels (RLs) by BOTH the
-- rise-and-fall and the height-of-collimation methods, running all three
-- arithmetic checks (ΣBS−ΣFS = last−first, ΣRise−ΣFall = last−first, and the
-- collimation Σ-check that alone catches a mis-reduced intermediate sight), and —
-- when the run closes on a benchmark — reporting the misclosure, testing it
-- against a permissible tolerance and distributing it (by chainage when
-- distances are given, else equally per set-up) so the last level closes exactly.
-- Works for ANY sequence of staff readings, any number of set-ups and change
-- points, whichever quantity is unknown. Lets the module be 'live' (its
-- module_key FKs compute_modules.key) and lets analyses record its provenance.
-- Mirrors 0029 (circular_curve, the surveying sibling) and 0038 (sedimentation).
-- Idempotent.
--
-- The rich, user-facing method catalogue lives in apps/web (methods.ts), so this
-- migration deliberately does NOT touch method_catalog; it only seeds the engine
-- module row + the nine formulas behind the worked steps for the reference library.
-- The DB registry uses the short domain 'svy' (matching svy.circular_curve); the
-- engine registers the long form 'surveying' — a pre-existing split kept intact here.
--
-- Every relation is cited to Schofield & Breach (Engineering Surveying), which
-- presents the rise-and-fall / height-of-collimation reduction and the
-- misclosure-adjustment used here (Ghilani and Uren give the same). standard_id is
-- resolved by the natural key `code`; formula_id on a step is a nullable FK, so a
-- derivation still records cleanly even if the reference library is not seeded. The
-- `variables` jsonb is written BACKSLASH-FREE (0029/0038 style — plain ASCII keys
-- with underscore subscripts) so it casts to jsonb cleanly; the canonical LaTeX
-- (with \sum, \text, \le, etc.) lives in the latex column.

begin;

insert into public.compute_modules (key, version, domain, input_schema_ref, output_keys, sandbox_profile)
values (
  'svy.levelling', '0.1.0', 'svy',
  'schemas/svy.levelling.input.json',
  '["last_rl","misclosure","misclosure_mm","adjusted_last_rl","total_rise","total_fall","sum_bs","sum_fs","n_setups","within_permissible"]'::jsonb, 'default'
)
on conflict (key) do update
  set version = excluded.version,
      domain = excluded.domain,
      input_schema_ref = excluded.input_schema_ref,
      output_keys = excluded.output_keys;

-- The nine formulas behind the worked steps of differential levelling reduction,
-- cited to Schofield & Breach, Engineering Surveying. variables{} is kept
-- backslash-free (plain sub/superscript notation) so it casts to jsonb; the
-- canonical LaTeX with \sum, \text etc. lives in the latex column.
insert into public.formulas (id, standard_id, name, latex, variables, module_key, version, notes)
values
  (
    'lvl_rf',
    (select id from public.standards where code = 'Schofield — Engineering Surveying' limit 1),
    'Reduced level by rise and fall',
    'RL_i = RL_{i-1} + \text{rise} - \text{fall}',
    '{"RL_i":"reduced level at the current point (m)","RL_prev":"reduced level at the previous point of the same set-up (m)","rise":"positive difference r_prev - r_i, when the ground rises (m)","fall":"magnitude of a negative difference, when the ground falls (m)"}'::jsonb,
    'svy.levelling', '0.1.0',
    'In the rise-and-fall method each staff reading is differenced against the previous reading of the SAME instrument set-up: diff = r_prev - r_i. A smaller current reading (diff > 0) is a rise, a larger one (diff < 0) is a fall. The reduced level is carried forward by adding the rise or subtracting the fall. Every intermediate sight is reduced, so this method checks the whole book.'
  ),
  (
    'lvl_hpc',
    (select id from public.standards where code = 'Schofield — Engineering Surveying' limit 1),
    'Height of the plane of collimation',
    'HPC = RL + BS',
    '{"HPC":"height of the plane of collimation for the set-up (m)","RL":"reduced level of the point the backsight was taken on (m)","BS":"backsight reading opening the set-up (m)"}'::jsonb,
    'svy.levelling', '0.1.0',
    'The height of collimation method fixes the height of the levelled line of sight once per instrument set-up: add the backsight to the known reduced level of the point it was read on, HPC = RL + BS. A new HPC is established at every change point, where a backsight opens the next set-up on a point whose RL has just been carried across by its foresight.'
  ),
  (
    'lvl_col',
    (select id from public.standards where code = 'Schofield — Engineering Surveying' limit 1),
    'Reduced level by height of collimation',
    'RL_i = HPC - (\text{IS or FS})',
    '{"RL_i":"reduced level at the point (m)","HPC":"height of the plane of collimation for the set-up (m)","IS":"intermediate sight reading at the point (m)","FS":"foresight reading at the point (m)"}'::jsonb,
    'svy.levelling', '0.1.0',
    'Once the plane height HPC is fixed, every point in the set-up — each intermediate sight and the closing foresight — is simply HPC minus its own staff reading. It is quicker than rise-and-fall when a set-up has many intermediate sights (one subtraction each), and gives identical reduced levels; the two methods differ only in the arithmetic check they carry.'
  ),
  (
    'lvl_arith_check',
    (select id from public.standards where code = 'Schofield — Engineering Surveying' limit 1),
    'Arithmetic check (sum of backsights minus foresights)',
    '\sum BS - \sum FS = RL_{\text{last}} - RL_{\text{first}}',
    '{"sum_BS":"sum of all backsight readings (m)","sum_FS":"sum of all foresight readings (m)","RL_last":"last reduced level in the run (m)","RL_first":"first reduced level (datum) of the run (m)"}'::jsonb,
    'svy.levelling', '0.1.0',
    'The check common to both reduction methods: the sum of the backsights minus the sum of the foresights must equal the last reduced level minus the first. Intermediate sights never enter it. It proves the set-up-to-set-up spine of the reduction, but says nothing about a mis-reduced intermediate sight — no BS or FS changes when an IS is reduced wrongly.'
  ),
  (
    'lvl_rf_check',
    (select id from public.standards where code = 'Schofield — Engineering Surveying' limit 1),
    'Rise-and-fall check',
    '\sum \text{Rise} - \sum \text{Fall} = RL_{\text{last}} - RL_{\text{first}}',
    '{"sum_Rise":"sum of all rises down the run (m)","sum_Fall":"sum of all falls down the run (m)","RL_last":"last reduced level (m)","RL_first":"first reduced level (datum) (m)"}'::jsonb,
    'svy.levelling', '0.1.0',
    'The rise-and-fall method carries its own second check: the sum of the rises minus the sum of the falls must equal the last reduced level minus the first — the same net height change expressed in that method''s terms. Because every reading (including intermediate sights) contributes a rise or a fall, this check does cover the intermediate sights that the ΣBS−ΣFS check ignores.'
  ),
  (
    'lvl_col_check',
    (select id from public.standards where code = 'Schofield — Engineering Surveying' limit 1),
    'Collimation (sum-of-reduced-levels) check',
    '\sum RL_{\text{reduced}} = \sum HPC\cdot n_i - \sum (IS + FS)',
    '{"sum_RL_reduced":"sum of the reduced levels of all points obtained from an HPC (m)","sum_HPC_ni":"sum over set-ups of HPC times the number of points reduced from it (m)","sum_IS_FS":"sum of all intermediate-sight and foresight readings so reduced (m)"}'::jsonb,
    'svy.levelling', '0.1.0',
    'The check that guards the height-of-collimation method: the sum of the reduced levels of every point obtained from a plane height equals the sum of each HPC times the number of points reduced from it, minus the sum of those intermediate and foresight readings. Unlike ΣBS−ΣFS it involves the intermediate sights, so it alone catches a mis-reduced intermediate sight — the blind spot of the arithmetic check.'
  ),
  (
    'lvl_misclosure',
    (select id from public.standards where code = 'Schofield — Engineering Surveying' limit 1),
    'Misclosure of a closed level run',
    'e = RL_{\text{computed}} - RL_{\text{known}}',
    '{"e":"misclosure — reported in mm (m internally)","RL_computed":"reduced level of the closing point as levelled (m)","RL_known":"known reduced level of the closing benchmark (m)"}'::jsonb,
    'svy.levelling', '0.1.0',
    'When a run closes on a benchmark of known reduced level (or returns to its start), the misclosure is the computed closing level minus the known one — the accumulated effect of small reading, refraction and collimation errors. It is reported in millimetres. Only a run with a known closing level can be checked this way; an open run reports reduced levels but no misclosure.'
  ),
  (
    'lvl_permissible',
    (select id from public.standards where code = 'Schofield — Engineering Surveying' limit 1),
    'Permissible-misclosure (tolerance) check',
    '|e| \le e_{\text{allow}}',
    '{"e":"misclosure (mm)","e_allow":"permissible misclosure for the class of work (mm), commonly of order 12*sqrt(K) for K km levelled"}'::jsonb,
    'svy.levelling', '0.1.0',
    'The misclosure is judged against a permissible value set by the class of levelling — commonly of the order of 12*sqrt(K) mm for K kilometres run. If the magnitude of the misclosure is within the allowance the work is accepted and adjusted; if it exceeds the allowance the run is rejected and re-levelled. The tolerance decides acceptance only — it never changes the reduced levels.'
  ),
  (
    'lvl_adjustment',
    (select id from public.standards where code = 'Schofield — Engineering Surveying' limit 1),
    'Misclosure distribution (adjustment)',
    'RL_i'' = RL_i - e\cdot w_i,\quad \sum w_i \text{ to the close} = 1',
    '{"RL_i_adj":"adjusted reduced level at the point (m)","RL_i":"unadjusted reduced level (m)","e":"misclosure (m)","w_i":"cumulative weight from 0 at the start to 1 at the close — distance fraction, or set-ups completed / total set-ups"}'::jsonb,
    'svy.levelling', '0.1.0',
    'An accepted misclosure is distributed back through the run by a weight that grows from zero at the start to one at the closing point, so the corrections total minus the misclosure and the last adjusted level lands exactly on the benchmark. With a chainage at every station the error is spread in proportion to distance (errors accumulate with the length levelled); with no distances it is spread equally per instrument set-up. Neither is a rigorous least-squares adjustment.'
  )
on conflict (id) do nothing;

commit;
