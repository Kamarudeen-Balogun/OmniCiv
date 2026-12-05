"""Phase 1 stated-conditions — FINAL SWEEP, group D: ENVIRONMENTAL + MATERIALS.

Every conditional step in these modules states the condition tested, the
numbers compared, the branch taken and the clause — phrased for the exact
condition happening, whether it bites or not. Step text only: the goldens
pinned at the end of this file are the engine's own outputs, asserted so a
future edit that moves a value fails here.

Modules: env.do_sag, env.sedimentation, env.water_disinfection,
env.water_filtration, mat.aggregate_grading, mat.concrete_mix_design,
mat.concrete_strength, mat.flexural_strength, mat.slump, mat.steel_tensile.

Audit number-level findings S12/S13 (water disinfection: CT computed with
the applied dose, not the residual; CT_req 45 claimed as the 3-log Giardia
requirement at 10 °C, EPA Table D-3 says 112) were fixed in the S12+S13
audit batch: CT now uses the residual and CT_req comes from Table B-1.
The tests below assert the corrected step wording — still no CT, margin
or utilisation VALUE is pinned here.
"""

import math

from omniciv_compute.core import registry

_SAG = registry.get("env.do_sag")
_SED = registry.get("env.sedimentation")
_DIS = registry.get("env.water_disinfection")
_FILT = registry.get("env.water_filtration")
_AGG = registry.get("mat.aggregate_grading")
_MIX = registry.get("mat.concrete_mix_design")
_CSTR = registry.get("mat.concrete_strength")
_FLEX = registry.get("mat.flexural_strength")
_SLUMP = registry.get("mat.slump")
_TENS = registry.get("mat.steel_tensile")


def _step(out, label):
    return next(s for s in out["steps"] if s["label"] == label)


def _text(out, label):
    return _step(out, label)["substituted"]


def _note(out, label):
    return _step(out, label).get("note") or ""


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _checks(out):
    return {c["name"]: c["passed"] for c in out["checks"]}


# ── env.do_sag ───────────────────────────────────────────────────────────────

def _sag(**kw):
    base = {"l0": 20.0, "d0": 2.0, "kd": 0.30, "kr": 0.60, "do_sat": 9.0, "velocity": 0.4}
    base.update(kw)
    return _SAG.run(base, standard_citation="test")


def test_do_sag_interior_peak_states_bracket():
    out = _sag()
    assert "bracket" in _note(out, "Critical time (bottom of the sag)")
    assert "> 0, so the deficit first rises to a peak downstream" in _note(out, "Critical time (bottom of the sag)")
    assert "the peak deficit is reached at t_c downstream, not at the outfall" in _note(out, "Critical (maximum) deficit")
    assert "D_c = 5.5556 mg/L < DO_sat = 9 mg/L, so the water stays oxygenated" in _note(out, "Minimum dissolved oxygen")


def test_do_sag_no_interior_peak_states_branch():
    out = _sag(l0=5.0, d0=5.0, do_sat=9.0, velocity=None)
    assert "≤ 0, so the initial deficit already exceeds any sag maximum" in _note(out, "Critical time (bottom of the sag)")
    assert "no interior peak, so the largest deficit is the initial one at the outfall" in _note(out, "Critical (maximum) deficit")
    assert _vals(out)["critical_time"] == 0.0


def test_do_sag_anoxic_states_branch():
    out = _sag(do_sat=5.0, velocity=None)
    assert "≥ DO_sat = 5 mg/L, so the deficit swallows all the oxygen" in _note(out, "Minimum dissolved oxygen")
    assert _vals(out)["do_min"] == 0.0


# ── env.sedimentation ────────────────────────────────────────────────────────

def _sed(**kw):
    base = {"solve_for": "efficiency", "diameter": 0.02, "particle_density": 2650.0,
            "temperature": 20.0, "flow": 8000.0, "surface_area": 200.0, "depth": 3.0}
    base.update(kw)
    return _SED.run(base, standard_citation="test")


def test_sed_stokes_accept_states_no_iteration_needed():
    out = _sed()
    step = _step(out, "Regime: Stokes (laminar) — accept the closed form")
    assert "≤ 1, so the laminar closed form applies — no iteration is needed" in step["note"]


def test_sed_forced_stokes_gets_its_own_step():
    out = _SED.run({"solve_for": "velocity", "drag_law": "stokes", "diameter": 1.0,
                    "particle_density": 2650.0, "temperature": 20.0}, standard_citation="test")
    step = _step(out, "Regime: Stokes forced — outside its Re ≤ 1 range")
    assert "Re_p = " in step["substituted"] and "> 1, so Stokes' law does not strictly apply" in step["substituted"]
    assert any("forced" in lim.lower() for lim in out["limitations"])


def test_sed_transitional_states_regime_band():
    out = _sed(solve_for="velocity", diameter=1.0)
    step = _step(out, "Settling velocity (converged, transitional)")
    assert "1 < Re_p = " in step["note"] and "< 1000, so the transitional regime applies" in step["note"]


def test_sed_newton_states_regime_band():
    out = _sed(solve_for="velocity", diameter=5.0)
    step = _step(out, "Settling velocity (converged, Newton (turbulent))")
    assert "≥ 1000, so the Newton regime applies" in step["note"]


def test_sed_diameter_stokes_states_direct_inversion():
    out = _sed(solve_for="diameter")
    step = _step(out, "Invert Stokes' law for the diameter")
    assert "≤ 1, so the Stokes closed form inverts directly — no bisection is needed" in step["note"]


def test_sed_diameter_bisection_states_regime():
    out = _SED.run({"solve_for": "diameter", "particle_density": 2650.0, "temperature": 20.0,
                    "flow": 8000.0, "surface_area": 0.2}, standard_citation="test")
    step = _step(out, "Critical diameter (converged)")
    assert "Newton regime" in step["note"] and "found by bisection" in step["note"]


def test_sed_removal_both_branches_stated():
    full = _SED.run({"solve_for": "efficiency", "diameter": 0.02, "particle_density": 2650.0,
                     "temperature": 20.0, "flow": 8000.0, "surface_area": 400.0, "depth": 3.0},
                    standard_citation="test")
    assert "≥ 1 ⇒ completely removed, E = 100%" in _text(full, "Removal efficiency (ideal horizontal-flow basin)")
    partial = _sed()
    assert "< 1 ⇒ E = " in _text(partial, "Removal efficiency (ideal horizontal-flow basin)")


# ── env.water_disinfection ───────────────────────────────────────────────────
# No CT / margin / utilisation value is pinned here (audit S12/S13).

def _dis(**kw):
    base = {"flow_m3_day": 10000.0, "chlorine_demand": 1.0, "residual_required": 0.5,
            "contact_time_min": 30.0, "ct_required": 45.0}
    base.update(kw)
    return _DIS.run(base, standard_citation="test")


def test_disinfection_ct_step_states_residual_branch():
    # S12: C is the residual at the outlet, NOT the applied dose.
    out = _dis()
    assert "C = residual = 0.5 mg/L" in _text(out, "CT achieved")
    assert "NOT the applied dose D" in _note(out, "CT achieved")


def test_disinfection_exact_met_states_zero_margin_branch():
    # CT = 15 with a given requirement of 15: met exactly, zero margin.
    out = _dis(ct_required=15.0)
    assert "met exactly, with no margin" in _text(out, "CT against the requirement")
    assert "zero margin" in _note(out, "CT against the requirement")


def test_disinfection_margin_branch_states_excess():
    out = _dis(ct_required=10.0)
    assert "met, with" in _text(out, "CT against the requirement") and "of margin" in _text(out, "CT against the requirement")
    assert "exceeds the requirement" in _note(out, "CT against the requirement")


def test_disinfection_shortfall_branch_states_failure():
    out = _dis(ct_required=60.0)
    assert "NOT met — short by" in _text(out, "CT against the requirement")
    assert "falls short of the requirement" in _note(out, "CT against the requirement")
    assert out["status"] == "anomaly"


def test_disinfection_zero_residual_states_no_protection():
    out = _dis(residual_required=0.0, ct_required=30.0)
    assert "no residual is carried (residual = 0)" in _note(out, "Chlorine dose")
    assert any("no residual is carried to the tap" in lim for lim in out["limitations"])


# ── env.water_filtration ─────────────────────────────────────────────────────

def _filt(**kw):
    base = {"solve_for": "design", "flow_m3_day": 10000.0, "filtration_rate": 5.0,
            "n_beds": 4, "backwash_rate": 30.0, "backwash_duration_min": 10.0,
            "backwashes_per_day": 1.0}
    base.update(kw)
    return _FILT.run(base, standard_citation="test")


def test_filtration_actual_rate_states_one_bed_out_above():
    out = _filt()
    note = _note(out, "Actual filtration rate")
    assert "≤ the design rate 5 m/h, so the rate stands" in note
    assert "With one bed out of service the rate rises to 6.61 m/h, above the 5 m/h design rate" in note


def test_filtration_actual_rate_states_one_bed_out_within():
    out = _filt(solve_for="check", bed_area=28.0)
    note = _note(out, "Actual filtration rate")
    assert "≤ the design rate 5 m/h, so the rate stands" in note
    assert "still at or under the 5 m/h design rate, so the plant meets the rate even with one bed out" in note


def test_filtration_single_bed_states_no_one_out_case():
    out = _filt(n_beds=1)
    assert "With only one bed there is no one-bed-out case to check." in _note(out, "Actual filtration rate")


def test_filtration_check_mode_states_area_shortfall_and_rate_fail():
    out = _filt(solve_for="check", bed_area=20.0)
    assert "provide only 80.00 m² against 83.33 m² required — the provided area falls short" in _note(out, "Area provided by the given beds")
    assert "> the design rate 5 m/h, so the beds FAIL the rate check" in _note(out, "Actual filtration rate")
    assert out["status"] == "anomaly"


def test_filtration_check_mode_states_area_enough():
    out = _filt(solve_for="check", bed_area=21.0)
    assert "provide 84.00 m² against 83.33 m² required — the provided area is enough" in _note(out, "Area provided by the given beds")


# ── mat.aggregate_grading ────────────────────────────────────────────────────

_SIEVES = [
    {"size_mm": 4.75, "mass_retained_g": 10.0},
    {"size_mm": 2.36, "mass_retained_g": 60.0},
    {"size_mm": 1.18, "mass_retained_g": 150.0},
    {"size_mm": 0.600, "mass_retained_g": 280.0},
    {"size_mm": 0.300, "mass_retained_g": 280.0},
    {"size_mm": 0.150, "mass_retained_g": 150.0},
]
_ENVELOPE = [
    {"size_mm": 4.75, "min_passing_pct": 95.0, "max_passing_pct": 100.0},
    {"size_mm": 2.36, "min_passing_pct": 80.0, "max_passing_pct": 100.0},
    {"size_mm": 1.18, "min_passing_pct": 50.0, "max_passing_pct": 85.0},
    {"size_mm": 0.600, "min_passing_pct": 25.0, "max_passing_pct": 60.0},
    {"size_mm": 0.300, "min_passing_pct": 10.0, "max_passing_pct": 30.0},
    {"size_mm": 0.150, "min_passing_pct": 2.0, "max_passing_pct": 10.0},
]


def _agg(**kw):
    base = {"aggregate_type": "fine", "sieves": _SIEVES, "pan_mass_g": 70.0, "envelope": _ENVELOPE}
    base.update(kw)
    return _AGG.run(base, standard_citation="test")


def test_agg_fm_window_pass_states_comparison():
    out = _agg()
    assert "2.3 ≤ FM = 2.51 ≤ 3.1 → within the window, so the fine aggregate passes" in _text(
        out, "Fineness modulus against the ASTM C33 window (fine aggregate)")


def test_agg_fm_window_fail_states_comparison():
    coarse_sieves = [
        {"size_mm": 4.75, "mass_retained_g": 400.0},
        {"size_mm": 2.36, "mass_retained_g": 300.0},
        {"size_mm": 1.18, "mass_retained_g": 150.0},
        {"size_mm": 0.600, "mass_retained_g": 80.0},
        {"size_mm": 0.300, "mass_retained_g": 40.0},
        {"size_mm": 0.150, "mass_retained_g": 20.0},
    ]
    out = _agg(sieves=coarse_sieves, pan_mass_g=10.0, envelope=None)
    assert "lies outside 2.3–3.1 → the fine aggregate FAILS the ASTM C33 window" in _text(
        out, "Fineness modulus against the ASTM C33 window (fine aggregate)")
    assert math.isclose(_vals(out)["FM"], 4.84, abs_tol=0.01)


def test_agg_coarse_no_window_reports_not_judged():
    out = _agg(aggregate_type="coarse", envelope=None)
    assert "Coarse aggregate with no user-supplied FM limits — the FM is reported, not judged" in _note(out, "Fineness modulus")


def test_agg_coarse_specified_range_states_comparison():
    out = _agg(aggregate_type="coarse", fm_min=2.0, fm_max=3.0, envelope=None)
    assert "2.0 ≤ FM = 2.51 ≤ 3.0 → within the specified range" in _text(out, "Fineness modulus against the specified range")


def test_agg_envelope_states_overall_verdict():
    out = _agg()
    assert "worst margin 1.0 percentage points ≥ 0, so the grading is within the specified envelope" in _note(out, "Grading against the specified envelope")


def test_agg_envelope_breach_states_outside():
    envelope = [dict(b) for b in _ENVELOPE]
    envelope[4] = {"size_mm": 0.300, "min_passing_pct": 25.0, "max_passing_pct": 30.0}
    out = _agg(envelope=envelope)
    assert "worst margin" in _note(out, "Grading against the specified envelope")
    assert "< 0, so the grading is OUTSIDE the specified envelope" in _note(out, "Grading against the specified envelope")


def test_agg_envelope_unmatched_sieve_states_not_checked():
    envelope = [dict(b) for b in _ENVELOPE]
    envelope.append({"size_mm": 9.5, "min_passing_pct": 95.0, "max_passing_pct": 100.0})
    out = _agg(envelope=envelope)
    assert "envelope bands for apertures not in the stack were not checked: 9.5 mm" in _note(out, "Grading against the specified envelope")


# ── mat.concrete_mix_design ──────────────────────────────────────────────────

def _mix(**kw):
    base = {"fck": 30.0, "std_dev": 4.0, "wc_ratio": 0.50, "water_kg_m3": 185.0,
            "air_pct": 2.0, "sg_cement": 3.15, "sg_fine": 2.65, "sg_coarse": 2.70,
            "fine_fraction": 0.40}
    base.update(kw)
    return _MIX.run(base, standard_citation="test")


def test_mix_second_target_term_governs():
    out = _mix()
    assert "the second term governs: f'_c + 2.33s − 3.45 = 35.87 MPa > f'_c + 1.34s = 35.36 MPa" in _note(out, "Target mean strength")


def test_mix_first_target_term_governs():
    out = _mix(std_dev=1.0)
    assert "the first term governs: f'_c + 1.34s = 31.34 MPa ≥ f'_c + 2.33s − 3.45 = 28.88 MPa" in _note(out, "Target mean strength")
    assert math.isclose(_vals(out)["f_cr"], 31.34, abs_tol=0.01)


def test_mix_no_room_for_aggregate_has_a_step():
    out = _mix(wc_ratio=0.12, water_kg_m3=300.0, air_pct=5.0)
    assert out["status"] == "anomaly"
    assert "≥ 1 m³, so V_agg = " in _text(out, "Aggregate volume — no volume left")
    assert "no volume is left for aggregate" in _text(out, "Aggregate volume — no volume left")


# ── mat.concrete_strength ────────────────────────────────────────────────────

def _cstr(**kw):
    base = {"specimen": "cube_150",
            "specimens": [{"failure_load": 675.0}, {"failure_load": 742.5}, {"failure_load": 810.0}],
            "specified_strength": 25.0, "fractile_k": 1.64}
    base.update(kw)
    return _CSTR.run(base, standard_citation="test")


def test_cstr_cube_area_states_shape():
    out = _cstr()
    assert "cube specimen — the loaded area is the square of the side" in _note(out, "Cross-sectional area")


def test_cstr_cylinder_area_states_shape():
    out = _cstr(specimen="cylinder_150x300",
                specimens=[{"failure_load": 530.14}, {"failure_load": 583.16}, {"failure_load": 636.17}])
    assert "cylinder specimen — the loaded area is the circular cross-section" in _note(out, "Cross-sectional area")
    assert math.isclose(_vals(out)["f_cm"], 33.0, abs_tol=0.05)


def test_cstr_single_specimen_states_no_statistics():
    out = _cstr(specimens=[{"failure_load": 675.0}], specified_strength=None)
    step = _step(out, "Sample standard deviation — not computed")
    assert "only one specimen, so there is no spread to measure" in step["substituted"]
    assert _vals(out)["f_cm"] == 30.0


def test_cstr_initial_production_states_margin_branch():
    out = _cstr()
    assert "n = 3 < 15, so initial production applies — the margin is a flat 4 MPa" in _note(
        out, "EN 206 criterion 1 — mean of each group of 3 consecutive results (initial production)")
    assert "criterion 1 and criterion 2 both pass, so the concrete CONFORMS" in _note(
        out, "EN 206 criterion 2 — any individual result")


def test_cstr_continuous_production_states_margin_branch():
    loads = [{"failure_load": f} for f in (675.0, 742.5, 810.0) * 5]
    out = _cstr(specimens=loads)
    assert "n = 15 ≥ 15, so continuous production applies — the margin is 1.48·s" in _note(
        out, "EN 206 criterion 1 — mean of each group of 15 consecutive results (continuous production)")


def test_cstr_criterion1_fail_states_nonconformity():
    out = _cstr(specified_strength=32.0)
    assert "criterion 1 fails, so the concrete does NOT conform" in _note(out, "EN 206 criterion 2 — any individual result")


# ── mat.flexural_strength ────────────────────────────────────────────────────

def _flex(**kw):
    base = {"loading": "third_point", "span": 300.0, "width": 100.0, "depth": 100.0,
            "specimens": [{"failure_load": 15.0}, {"failure_load": 16.5}, {"failure_load": 18.0}],
            "specified_strength": 4.0, "fractile_k": 1.64}
    base.update(kw)
    return _FLEX.run(base, standard_citation="test")


def test_flex_centre_point_states_loading_branch():
    out = _flex(loading="centre_point")
    step = next(s for s in out["steps"] if s["label"] == "Specimen 1: modulus of rupture")
    assert "centre-point loading — the maximum moment is at midspan" in step["note"]


def test_flex_third_point_states_middle_third_condition():
    out = _flex()
    step = next(s for s in out["steps"] if s["label"] == "Specimen 1: modulus of rupture")
    assert "valid only if the fracture occurred within the middle third" in step["note"]


def test_flex_single_prism_states_spot_value_governs():
    out = _flex(specimens=[{"failure_load": 15.0}])
    assert "only one prism, so there is no spread to measure" in _text(out, "Sample standard deviation — not computed")
    assert "only one prism, so the spot value f_r = 4.50 MPa governs the check" in _note(out, "Acceptance — specified minimum modulus of rupture")


def test_flex_acceptance_states_characteristic_governs():
    out = _flex()
    assert "the characteristic estimate f_rk = 4.21 MPa governs the check" in _note(out, "Acceptance — specified minimum modulus of rupture")
    assert "the concrete meets the specification" in _note(out, "Acceptance — specified minimum modulus of rupture")


def test_flex_acceptance_fail_states_shortfall():
    out = _flex(specified_strength=5.0)
    assert "it falls short of the specified minimum 5 MPa" in _note(out, "Acceptance — specified minimum modulus of rupture")


# ── mat.slump ────────────────────────────────────────────────────────────────

def _slump(**kw):
    base = {"slump_mm": 75.0, "slump_type": "true", "specified_class": "S2"}
    base.update(kw)
    return _SLUMP.run(base, standard_citation="test")


def test_slump_class_states_band():
    out = _slump()
    assert "reported 80 mm lies in the S2 band (50–90 mm)" in _text(out, "Consistence class (BS EN 206)")


def test_slump_s5_states_open_band():
    out = _slump(slump_mm=225.0, specified_class=None)
    assert "reported 230 mm lies in the S5 band (≥ 220 mm)" in _text(out, "Consistence class (BS EN 206)")
    assert _vals(out)["class_no"] == 5


def test_slump_below_s1_states_no_class():
    out = _slump(slump_mm=3.0, specified_class=None)
    assert "reported 0 mm is below the S1 band (10–40 mm)" in _text(out, "Consistence class (BS EN 206)")
    assert out["status"] == "anomaly"


def test_slump_specified_class_fail_states_outside():
    out = _slump(specified_class="S3")
    assert "reported 80 mm lies outside the specified S3 range (100–150 mm)" in _note(out, "Check against the specified class")
    assert "does NOT meet the class it was ordered to" in _note(out, "Check against the specified class")


def test_slump_specified_class_met_states_inside():
    out = _slump()
    assert "lies inside the specified S2 range (50–90 mm), so the mix meets the class it was ordered to" in _note(out, "Check against the specified class")


# ── mat.steel_tensile ────────────────────────────────────────────────────────

def _tens(**kw):
    base = {"shape": "round", "diameter_mm": 12.0, "gauge_length_mm": 60.0,
            "yield_load_kN": 55.0, "max_load_kN": 68.0, "final_length_mm": 69.0,
            "elastic_readings": [
                {"load_kN": 10.0, "extension_mm": 0.0265},
                {"load_kN": 20.0, "extension_mm": 0.0531},
                {"load_kN": 30.0, "extension_mm": 0.0796},
            ]}
    base.update(kw)
    return _TENS.run(base, standard_citation="test")


def test_tens_refusal_below_yield_has_a_step():
    out = _tens(max_load_kN=50.0)
    assert out["status"] == "anomaly"
    assert "P_max = 50 kN < P_y = 55 kN, so the maximum load is below the yield load" in _text(out, "Strengths — not reported")


def test_tens_refusal_short_final_length_has_a_step():
    out = _tens(final_length_mm=58.0)
    assert out["status"] == "anomaly"
    assert "L_u = 58 mm < L_0 = 60 mm — a broken coupon cannot shrink" in _text(out, "Elongation — not reported")


def test_tens_ratio_states_hardening_branch():
    out = _tens()
    assert "f_u/f_y = 1.236 > 1, as it must be" in _note(out, "Ultimate-to-yield ratio")


def test_tens_ratio_one_states_no_reserve():
    out = _tens(max_load_kN=55.0)
    assert "f_u/f_y = 1.000: the bar breaks as soon as it yields, with no strain-hardening reserve." in _note(out, "Ultimate-to-yield ratio")


def test_tens_non_monotonic_modulus_has_a_step():
    out = _tens(elastic_readings=[
        {"load_kN": 10.0, "extension_mm": 0.0265},
        {"load_kN": 20.0, "extension_mm": 0.0200},
    ])
    assert out["status"] == "ok"
    assert "the elastic readings do not rise together" in _text(out, "Modulus of elasticity — not computed")
    assert _vals(out)["E"] is None


def test_tens_modulus_in_range_states_branch():
    out = _tens()
    assert "lies in the 100–300 GPa range expected for steel" in _note(out, "Modulus of elasticity (least squares through the origin)")


def test_tens_modulus_out_of_range_states_branch():
    out = _tens(elastic_readings=[{"load_kN": 10.0, "extension_mm": 0.0050},
                                   {"load_kN": 20.0, "extension_mm": 0.0100}])
    assert "lies OUTSIDE the 100–300 GPa range expected for steel — check the readings" in _note(out, "Modulus of elasticity (least squares through the origin)")
    assert out["status"] == "anomaly"


def test_tens_spec_minima_step_states_each_verdict():
    out = _tens(min_yield_mpa=460.0, min_ultimate_mpa=550.0, min_elongation_pct=12.0)
    assert "f_y = 486.31 MPa vs minimum 460 MPa → OK" in _text(out, "Specification minima (user-supplied)")
    assert "f_u = 601.25 MPa vs minimum 550 MPa → OK" in _text(out, "Specification minima (user-supplied)")
    assert "A = 15.00% vs minimum 12% → OK" in _text(out, "Specification minima (user-supplied)")
    assert "every supplied minimum is met" in _note(out, "Specification minima (user-supplied)")


def test_tens_spec_minima_fail_states_verdict():
    out = _tens(min_yield_mpa=500.0)
    assert "f_y = 486.31 MPa vs minimum 500 MPa → FAIL" in _text(out, "Specification minima (user-supplied)")
    assert "at least one supplied minimum is NOT met" in _note(out, "Specification minima (user-supplied)")


def test_tens_flat_coupon_states_shape():
    out = _tens(shape="rectangular", diameter_mm=None, width_mm=20.0, thickness_mm=5.0,
                yield_load_kN=50.0, max_load_kN=60.0, final_length_mm=69.0,
                elastic_readings=None)
    assert "A = 20·5 = 100.00 mm²" in _text(out, "Cross-sectional area")
    assert math.isclose(_vals(out)["f_y"], 500.0, abs_tol=0.01)


# ── Golden pins (engine's own outputs; disinfection values excluded, S12/S13) ─

def test_goldens_do_sag():
    v = _vals(_sag())
    assert math.isclose(v["do_min"], 3.444, abs_tol=0.001)
    assert math.isclose(v["critical_deficit"], 5.556, abs_tol=0.001)
    assert math.isclose(v["critical_time"], 1.959, abs_tol=0.001)
    assert math.isclose(v["critical_distance"], 67.713, abs_tol=0.01)


def test_goldens_sedimentation():
    v = _vals(_sed())
    assert math.isclose(v["vs"], 0.3594, abs_tol=0.01)
    assert math.isclose(v["vo"], 40.0, abs_tol=1e-6)
    assert math.isclose(v["removal"], 77.6, abs_tol=1.5)
    assert math.isclose(v["t_detention"], 1.8, abs_tol=0.05)


def test_goldens_filtration():
    v = _vals(_filt())
    assert math.isclose(v["filter_area"], 83.33, abs_tol=0.01)
    assert v["bed_area"] == 21
    assert math.isclose(v["v_actual"], 4.96, abs_tol=0.01)
    assert math.isclose(v["v_one_out"], 6.61, abs_tol=0.01)
    assert math.isclose(v["backwash_m3_day"], 420.0, abs_tol=0.01)


def test_goldens_aggregate_grading():
    v = _vals(_agg())
    assert math.isclose(v["total_mass"], 1000.0, abs_tol=0.01)
    assert math.isclose(v["FM"], 2.51, abs_tol=0.005)
    assert math.isclose(v["envelope_margin"], 1.0, abs_tol=0.05)


def test_goldens_mix_design():
    v = _vals(_mix())
    assert math.isclose(v["f_cr"], 35.87, abs_tol=0.01)
    assert math.isclose(v["cement_kg_m3"], 370.0, abs_tol=0.1)
    assert math.isclose(v["fine_kg_m3"], 718.2, abs_tol=0.5)
    assert math.isclose(v["coarse_kg_m3"], 1097.6, abs_tol=0.5)
    assert math.isclose(v["total_mass_kg_m3"], 2370.8, abs_tol=0.5)


def test_goldens_concrete_strength():
    v = _vals(_cstr())
    assert math.isclose(v["f_cm"], 33.0, abs_tol=0.01)
    assert math.isclose(v["s"], 3.0, abs_tol=0.01)
    assert math.isclose(v["f_ck_est"], 28.08, abs_tol=0.01)


def test_goldens_flexural_strength():
    v = _vals(_flex())
    assert math.isclose(v["f_rm"], 4.95, abs_tol=0.01)
    assert math.isclose(v["s"], 0.45, abs_tol=0.01)
    assert math.isclose(v["f_rk_est"], 4.212, abs_tol=0.01)


def test_goldens_slump():
    v = _vals(_slump())
    assert math.isclose(v["slump_reported"], 80.0, abs_tol=0.01)
    assert v["class_no"] == 2


def test_goldens_steel_tensile():
    v = _vals(_tens())
    assert math.isclose(v["f_y"], 486.31, abs_tol=0.01)
    assert math.isclose(v["f_u"], 601.25, abs_tol=0.01)
    assert math.isclose(v["E"], 199925.0, abs_tol=500.0)
    assert math.isclose(v["elongation"], 15.0, abs_tol=0.01)
    assert math.isclose(v["fu_fy_ratio"], 1.236, abs_tol=0.001)
