"""Phase 1 stated-conditions — FINAL SWEEP, group E (transportation +
surveying + mathematics + general).

Every conditional step in these modules states the condition tested, the
numbers compared, the branch taken and the clause — phrased for the exact
condition happening, whether it bites or not. Step text only: the goldens
below are the engine's own outputs, asserted so a future edit that moves
a value fails here.

Modules: trn.highway_capacity, trn.horizontal_curve, trn.vertical_curve,
transport.pavement_traffic, transport.pavement_flexible,
transport.pavement_rigid, trn.sight_distance, trn.signal_timing,
svy.circular_curve, svy.levelling, svy.traverse_bowditch,
math.beam_calculus, math.beam_ode, math.linear_system_2x2,
general.bar_bending_schedule, general.earthwork_volumes, custom.formula.

Audit number-level findings are NOT pinned here: W4 (multilane capacity
table missing the 65/70 mph band — no multilane FFS 65/70 golden is
asserted) and C7 (pavement_traffic note hardcoded DD/LDF — fixed as a
text interpolation in this pass, no number involved). No test below
asserts a value an audit finding disputes.

No-conditional-step modules, verified by reading: math.beam_ode (the
two boundary conditions fix C2 = 0 and C1 unconditionally; no branch),
math.beam_calculus (the trapezoidal below/above branch was already
stated in the step note; Simpson is exact for the quadratic, no branch),
general.bar_bending_schedule (hook-allowance and wastage branches were
already stated in the step text) — their goldens are pinned below only.
"""

import math

from omniciv_compute.core import registry

_HC = registry.get("trn.highway_capacity")
_HORIZ = registry.get("trn.horizontal_curve")
_VERT = registry.get("trn.vertical_curve")
_TRAFFIC = registry.get("transport.pavement_traffic")
_FLEX = registry.get("transport.pavement_flexible")
_RIGID = registry.get("transport.pavement_rigid")
_SD = registry.get("trn.sight_distance")
_SIG = registry.get("trn.signal_timing")
_CURVE = registry.get("svy.circular_curve")
_LEVEL = registry.get("svy.levelling")
_TRAV = registry.get("svy.traverse_bowditch")
_CALC = registry.get("math.beam_calculus")
_ODE = registry.get("math.beam_ode")
_LIN = registry.get("math.linear_system_2x2")
_BBS = registry.get("general.bar_bending_schedule")
_EW = registry.get("general.earthwork_volumes")
_CUSTOM = registry.get("custom.formula")


def _step(out, label):
    return next(s for s in out["steps"] if s["label"] == label)


def _text(out, label):
    return _step(out, label)["substituted"]


def _note(out, label):
    return _step(out, label).get("note") or ""


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _check(out, key):
    return next(c for c in out["checks"] if c.get("name") == key)


# ── trn.highway_capacity ─────────────────────────────────────────────────────

def _hc(**kw):
    base = {"volume": 4500.0, "phf": 0.92, "num_lanes": 3,
            "pct_trucks": 10.0, "terrain": "level", "free_flow_speed": 70.0}
    base.update(kw)
    return _HC.run(base, standard_citation="test")


def test_highway_freeway_golden_and_los_band():
    out = _hc()
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["v_p"], 1711.96, abs_tol=0.5)
    assert vals["capacity_per_lane"] == 2400
    assert math.isclose(vals["density"], 24.46, abs_tol=0.05)
    assert "2400" in _text(out, "Capacity per lane and for the segment")
    note = _note(out, "Capacity per lane and for the segment")
    assert "≥ 70 mph band" in note and "c_lane = 2400" in note
    note = _note(out, "Level of service from the density")
    assert "≤ 26" in note and "C band governs" in note
    assert "LOS C" in _text(out, "Level of service from the density")
    note = _note(out, "Volume-to-capacity ratio")
    assert "≤ 1" in note and "undersaturated" in note


def test_highway_oversaturated_forces_los_f():
    out = _hc(volume=9000.0)
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert vals["vc_ratio"] > 1.0
    assert "LOS F" in _text(out, "Level of service from the density")
    note = _note(out, "Level of service from the density")
    assert "> 1" in note and "forced" in note
    note = _note(out, "Volume-to-capacity ratio")
    assert "> 1" in note and "oversaturated" in note


def test_highway_ffs_from_base_speed():
    out = _hc(volume=3000.0, phf=0.95, num_lanes=2, pct_trucks=0.0,
              free_flow_speed=None, base_free_flow_speed=75.0,
              lane_width_adj=1.9, lateral_clearance_adj=0.4)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["FFS"], 72.70, abs_tol=0.05)
    assert vals["capacity_per_lane"] == 2400
    assert "≥ 70 mph band" in _note(out, "Capacity per lane and for the segment")


def test_highway_below_capacity_floor_is_refused():
    out = _hc(free_flow_speed=40.0)
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("below the HCM capacity table" in lim for lim in out["limitations"])


def test_highway_multilane_band_stated_not_disputed():
    # FFS 55 multilane → 2100 pc/h/ln, a band the audit does not dispute
    # (W4 concerns only the missing 65/70 mph band, which is not pinned).
    out = _hc(facility_type="multilane", volume=3000.0, phf=0.95, num_lanes=2,
              pct_trucks=0.0, free_flow_speed=55.0)
    assert out["status"] == "ok"
    assert _vals(out)["capacity_per_lane"] == 2100
    assert "≥ 55 mph band" in _note(out, "Capacity per lane and for the segment")


# ── trn.horizontal_curve ─────────────────────────────────────────────────────

def _horiz(**kw):
    base = {"unit_system": "metric", "solve_for": "min_radius",
            "design_speed": 80.0, "e_max": 0.07, "side_friction_max": 0.15}
    base.update(kw)
    return _HORIZ.run(base, standard_citation="test")


def test_horizontal_min_radius_golden():
    out = _horiz()
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["R_min"], 229.062, abs_tol=0.01)
    assert math.isclose(vals["R_nc"], 335.958, abs_tol=0.01)


def test_horizontal_fmax_interpolated_between_nodes():
    out = _horiz(design_speed=55.0, side_friction_max=None)
    assert math.isclose(_vals(out)["R_min"], 95.276, abs_tol=0.02)
    note = _note(out, "Allowable side friction from the design table")
    assert "between the table speeds 50 and 60" in note
    assert "linearly interpolated" in note


def test_horizontal_fmax_clamped_below_table():
    out = _horiz(design_speed=20.0, side_friction_max=None)
    note = _note(out, "Allowable side friction from the design table")
    assert "below the table's first speed" in note
    assert "clamped" in note and "not interpolated" in note


def test_horizontal_superelevation_too_sharp_both_closures_fail():
    out = _horiz(solve_for="superelevation", radius=200.0, side_friction_max=0.14)
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["e_required"], 0.112, abs_tol=0.001)
    assert math.isclose(vals["e_design"], 0.07, abs_tol=1e-9)
    note = _note(out, "Alternative: super-elevation at e_max, friction takes the rest")
    assert "0.1820 > f_max = 0.140" in note and "fails too" in note
    assert "EXCEEDS e_max" in _text(out, "Design super-elevation to adopt")


def test_horizontal_superelevation_no_banking_needed():
    out = _horiz(solve_for="superelevation", radius=600.0, side_friction_max=0.14)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["e_required"], -0.056, abs_tol=0.001)
    assert vals["e_design"] == 0.0
    assert "side friction alone suffices" in _text(out, "Design super-elevation to adopt")


def test_horizontal_runoff_zero_when_no_superelevation():
    out = _horiz(solve_for="superelevation", radius=600.0, side_friction_max=0.14,
                 lane_width=3.65, relative_gradient=0.005, num_lanes_rotated=1)
    assert _vals(out)["L_runoff"] == 0.0
    note = _note(out, "Super-elevation runoff length")
    assert "nothing to run off" in note and "L_r = 0" in note


def test_horizontal_safe_speed_short_and_side_friction_unsafe():
    out = _horiz(solve_for="safe_speed", radius=200.0, superelevation=0.07,
                 side_friction_max=None)  # f_max from the table, refined by iteration
    vals = _vals(out)
    assert math.isclose(vals["V_safe"], 74.06, abs_tol=0.05)
    assert "SHORT by" in _text(out, "Compare with the intended design speed")
    out = _horiz(solve_for="side_friction", radius=200.0, superelevation=0.07,
                 side_friction_max=0.14)
    vals = _vals(out)
    assert math.isclose(vals["utilization"], 1.3, abs_tol=0.01)
    assert "UNSAFE" in _text(out, "Check against the allowable side friction")


# ── trn.vertical_curve ───────────────────────────────────────────────────────

def _vert(**kw):
    base = {"g1": 2.0, "g2": -4.0, "length": 300.0,
            "pvi_station": 1000.0, "pvi_elevation": 100.0, "length_unit": "m"}
    base.update(kw)
    return _VERT.run(base, standard_citation="test")


def test_vertical_crest_interior_golden():
    out = _vert()
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["K"], 50.0, abs_tol=0.01)
    assert math.isclose(vals["turning_elevation"], 98.00, abs_tol=0.01)
    note = _note(out, "Turning point (high point of the crest curve)")
    assert "g1 = 2% > g2 = -4%" in note and "crest (convex)" in note
    assert "lies inside [0, 300]" in note


def test_vertical_sag_monotonic_no_interior_turning_point():
    out = _vert(g1=2.0, g2=4.0)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["turning_station"], 850.0, abs_tol=0.01)  # BVC
    note = _note(out, "Turning point (low point of the sag curve)")
    assert "g1 = 2% < g2 = 4%" in note and "sag (concave)" in note
    assert "lies outside [0, 300]" in note and "no interior turning point" in note


def test_vertical_sag_interior_low_point():
    out = _vert(g1=-2.0, g2=2.0)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["turning_station"], 1000.0, abs_tol=0.01)
    assert math.isclose(vals["turning_elevation"], 101.50, abs_tol=0.01)
    note = _note(out, "Turning point (low point of the sag curve)")
    assert "lies inside [0, 300]" in note


# ── transport.pavement_traffic ───────────────────────────────────────────────

_TRAFFIC_BASE = {
    "AADT": 5000.0, "pct_heavy": 8.0, "directional_distribution": 0.5,
    "lane_distribution": 0.8, "truck_factor": 1.5,
    "growth_rate": 3.0, "design_life": 20.0,
}


def _traffic(**kw):
    base = dict(_TRAFFIC_BASE)
    base.update(kw)
    return _TRAFFIC.run(base, standard_citation="test")


def test_traffic_golden_and_actual_dd_ldf_stated():
    out = _traffic()
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["ESAL_day"], 240.0, abs_tol=0.01)
    assert math.isclose(vals["G"], 26.87, abs_tol=0.01)
    assert math.isclose(vals["W18"], 2353845.0, abs_tol=1.0)
    note = _note(out, "Daily ESALs in the design lane")
    # C7 fix: the note now interpolates the actual DD/LDF, not "half / 80%".
    assert "50% of them go each way (DD = 0.5)" in note
    assert "80% use the design lane (LDF = 0.8)" in note


def test_traffic_non_default_dd_ldf_stated():
    out = _traffic(directional_distribution=0.6, lane_distribution=0.9)
    vals = _vals(out)
    assert math.isclose(vals["ESAL_day"], 5000 * 0.08 * 0.6 * 0.9 * 1.5, abs_tol=0.01)
    note = _note(out, "Daily ESALs in the design lane")
    assert "60% of them go each way (DD = 0.6)" in note
    assert "90% use the design lane (LDF = 0.9)" in note


def test_traffic_no_growth_factor_equals_life():
    out = _traffic(growth_rate=0.0)
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["G"], 20.0, abs_tol=0.01)
    assert "no growth (r = 0) → G = n = 20" in _text(out, "Growth factor over the design life")


def test_traffic_class_not_asserted():
    # The old step text claimed "a medium-traffic road" for any W18; no
    # class band exists in this module, so the step now says so.
    out = _traffic()
    note = _note(out, "Design traffic in millions of ESALs")
    assert "No traffic class" in note


# ── transport.pavement_flexible ──────────────────────────────────────────────

_FLEX_BASE = {
    "W18": 2353845.0, "CBR": 7.5, "a1": 0.44, "D1_mm": 100.0,
    "a2": 0.14, "D2_mm": 175.0, "m2": 1.0,
    "a3": 0.11, "D3_mm": 200.0, "m3": 1.0,
}


def _flex(**kw):
    base = dict(_FLEX_BASE)
    base.update(kw)
    return _FLEX.run(base, standard_citation="test")


def test_flexible_adequate_golden():
    out = _flex()
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["SN_req"], 3.47, abs_tol=0.01)
    assert math.isclose(vals["SN_prov"], 3.56, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 0.974, abs_tol=0.002)
    note = _note(out, "Provided structural number and margin")
    assert "≥ SN_req" in note and "adequate" in note


def test_flexible_inadequate_states_shortfall():
    out = _flex(D2_mm=100.0)
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["SN_prov"], 3.15, abs_tol=0.01)
    note = _note(out, "Provided structural number and margin")
    assert "< SN_req" in note and "inadequate" in note and "short by" in note


def test_flexible_cbr_above_10_correlation_flagged():
    out = _flex(CBR=15.0)
    assert out["status"] == "ok"
    note = _note(out, "Subgrade resilient modulus from CBR")
    assert "above 10" in note and "edge of its range" in note
    out = _flex()
    note = _note(out, "Subgrade resilient modulus from CBR")
    assert "CBR = 7.5 ≤ 10" in note


# ── transport.pavement_rigid ─────────────────────────────────────────────────

_RIGID_BASE = {"E": 30000.0, "h": 200.0, "k": 0.05, "mu": 0.15,
               "P": 50.0, "a": 150.0, "f_r": 4.5}


def _rigid(**kw):
    base = dict(_RIGID_BASE)
    base.update(kw)
    return _RIGID.run(base, standard_citation="test")


def test_rigid_golden_and_fatigue_positions_named():
    out = _rigid()
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["sigma_e"], 2.415, abs_tol=0.005)
    assert math.isclose(vals["sigma_max"], 2.415, abs_tol=0.005)
    assert math.isclose(vals["SR_e"], 0.537, abs_tol=0.002)
    assert math.isclose(vals["utilisation"], 0.537, abs_tol=0.002)
    note = _note(out, "Stress ratios against flexural strength")
    assert "governing" in _text(out, "Stress ratios against flexural strength")
    assert "is not overstressed" in note
    assert "above 0.45 at the edge, corner position(s)" in note


def test_rigid_contact_radius_branch_and_no_fatigue():
    out = _rigid(a=400.0)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["b"], 400.0, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 0.248, abs_tol=0.002)
    note = _note(out, "Equivalent radius of resisting section")
    assert "≥ 1.724h" in note and "b = a" in note
    note = _note(out, "Stress ratios against flexural strength")
    assert "every stress ratio is at or below 0.45" in note
    assert "never fatigues" in note


def test_rigid_small_contact_radius_branch():
    out = _rigid()
    note = _note(out, "Equivalent radius of resisting section")
    assert "a = 150 mm < 1.724h = 344.8 mm" in note
    assert "b = √(1.6a² + h²) − 0.675h" in note


# ── trn.sight_distance ───────────────────────────────────────────────────────

def _sd(**kw):
    base = {"design_speed": 100.0, "grade_percent": -4.0}
    base.update(kw)
    return _SD.run(base, standard_citation="test")


def test_sight_ssd_golden_and_provided_adequate():
    out = _sd(provided_sight_distance=210.0)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["SSD"], 196.50, abs_tol=0.05)
    assert "ADEQUATE" in _text(out, "Check the sight distance available")


def test_sight_dsd_longer_decision_time_exceeds_ssd():
    out = _sd(decision_time=5.0)
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["DSD"], 266.00, abs_tol=0.05)
    note = _note(out, "Decision sight distance")
    assert "t_dec = 5 s vs t = 2.5 s" in note and "exceeds SSD" in note


def test_sight_dsd_shorter_decision_time_buys_nothing():
    out = _sd(decision_time=2.0)
    assert out["status"] == "anomaly"
    assert math.isclose(_vals(out)["DSD"], 182.60, abs_tol=0.05)
    note = _note(out, "Decision sight distance")
    assert "no longer than the SSD reaction time" in note
    assert "does not exceed SSD" in note


def test_sight_provided_inadequate():
    out = _sd(provided_sight_distance=150.0)
    assert out["status"] == "anomaly"
    assert "INADEQUATE" in _text(out, "Check the sight distance available")
    assert _check(out, "provided_adequate")["passed"] is False


# ── trn.signal_timing ────────────────────────────────────────────────────────

_SIG_GOLDEN = {
    "phases": [
        {"name": "North-South", "demand_flow": 600.0, "saturation_flow": 1800.0},
        {"name": "East-West", "demand_flow": 450.0, "saturation_flow": 1800.0},
    ],
    "lost_time_total": 8.0,
    "pedestrian_phase": "North-South",
    "pedestrian_crossing_distance": 14.0,
}


def _sig(**kw):
    base = dict(_SIG_GOLDEN)
    base.update(kw)
    return _SIG.run(base, standard_citation="test")


def test_signal_golden_and_cycle_rounded_up():
    out = _sig()
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["Y"], 0.5833, abs_tol=0.0005)
    assert math.isclose(vals["Co"], 40.80, abs_tol=0.05)
    assert math.isclose(vals["cycle"], 45.0, abs_tol=0.05)
    assert math.isclose(vals["green_1"], 21.14, abs_tol=0.05)
    note = _note(out, "Practical cycle length")
    assert "rounded UP to 45 s" in note


def test_signal_cycle_already_multiple_of_five():
    out = _sig(phases=[
        {"name": "A", "demand_flow": 600.0, "saturation_flow": 1800.0},
        {"name": "B", "demand_flow": 400.0, "saturation_flow": 1800.0},
    ], lost_time_total=10.0, pedestrian_phase=None, pedestrian_crossing_distance=None)
    vals = _vals(out)
    assert math.isclose(vals["Co"], 45.0, abs_tol=0.01)
    assert math.isclose(vals["cycle"], 45.0, abs_tol=0.01)
    note = _note(out, "Practical cycle length")
    assert "already a multiple of 5 s" in note and "no rounding up was needed" in note


def test_signal_oversaturated_refused():
    out = _sig(phases=[
        {"name": "North-South", "demand_flow": 1200.0, "saturation_flow": 1800.0},
        {"name": "East-West", "demand_flow": 900.0, "saturation_flow": 1800.0},
    ], lost_time_total=8.0, pedestrian_phase=None, pedestrian_crossing_distance=None)
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert _check(out, "undersaturated")["passed"] is False


def test_signal_pedestrian_short_flagged():
    out = _sig(pedestrian_crossing_distance=30.0)
    assert out["status"] == "anomaly"
    assert "INADEQUATE" in _text(out, "Pedestrian minimum green — North-South")


# ── svy.circular_curve ───────────────────────────────────────────────────────

def _curve(**kw):
    base = {"deflection_angle": 60.0, "radius": 300.0, "pi_station": 1000.0,
            "peg_interval": 20.0, "length_unit": "m"}
    base.update(kw)
    return _CURVE.run(base, standard_citation="test")


def test_circular_curve_golden_and_pegs_stated():
    out = _curve()
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["tangent"], 173.205, abs_tol=0.01)
    assert math.isclose(vals["curve_length"], 314.159, abs_tol=0.01)
    note = _note(out, "Setting-out deflection angles (Rankine's method)")
    assert "pegs in total" in note and "deflection grows linearly" in note


def test_circular_curve_short_curve_no_interior_peg():
    out = _curve(deflection_angle=5.0, radius=100.0, pi_station=1010.0)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["curve_length"], 8.727, abs_tol=0.01)
    note = _note(out, "Setting-out deflection angles (Rankine's method)")
    assert "no whole-chainage peg falls inside this short curve" in note
    assert "only PC and PT are set out" in note


# ── svy.levelling ────────────────────────────────────────────────────────────

_LEVEL_BASE = {
    "method": "both", "datum_rl": 100.0,
    "stations": [
        {"station": "BM", "bs": 2.000, "distance": 0.0},
        {"station": "A", "intermediate": 1.500, "distance": 30.0},
        {"station": "B", "intermediate": 1.000, "distance": 60.0},
        {"station": "CP1", "bs": 1.800, "fs": 0.800, "distance": 100.0},
        {"station": "C", "intermediate": 1.200, "distance": 140.0},
        {"station": "D", "fs": 2.500, "distance": 180.0},
    ],
    "closing_rl": 100.480, "adjust": True, "permissible_mm": 25.0,
    "length_unit": "m",
}


def _level(**kw):
    base = dict(_LEVEL_BASE)
    base.update(kw)
    return _LEVEL.run(base, standard_citation="test")


def test_levelling_golden_and_positive_misclosure():
    out = _level()
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["last_rl"], 100.500, abs_tol=1e-3)
    assert math.isclose(vals["misclosure"], 0.020, abs_tol=1e-4)
    assert math.isclose(vals["adjusted_last_rl"], 100.480, abs_tol=1e-4)
    note = _note(out, "Misclosure — computed minus known closing level")
    assert "sits above the known benchmark by 20.0 mm" in note
    assert "adjustment below removes exactly this much" in note


def test_levelling_negative_misclosure():
    out = _level(closing_rl=100.520)
    vals = _vals(out)
    assert math.isclose(vals["misclosure"], -0.020, abs_tol=1e-4)
    note = _note(out, "Misclosure — computed minus known closing level")
    assert "sits below the known benchmark by 20.0 mm" in note


def test_levelling_exceeds_tolerance_adjustment_withheld():
    out = _level(permissible_mm=10.0)
    assert out["status"] == "anomaly"
    assert _check(out, "permissible_misclosure")["passed"] is False
    assert "EXCEEDS tolerance" in _text(out, "Permissible-misclosure check")
    assert not any(s["label"].startswith("Adjustment — distribute") for s in out["steps"])
    assert any("Adjustment withheld" in lim for lim in out["limitations"])


# ── svy.traverse_bowditch ────────────────────────────────────────────────────

_TRAV_BASE = {
    "legs": [
        {"bearing": 90.0, "length": 200.0},
        {"bearing": 180.0, "length": 100.0},
        {"bearing": 270.0, "length": 200.0},
        {"bearing": 0.0, "length": 99.0},
    ],
    "start_e": 1000.0, "start_n": 1000.0, "length_unit": "m",
}


def _trav(**kw):
    base = dict(_TRAV_BASE)
    base.update(kw)
    return _TRAV.run(base, standard_citation="test")


def test_traverse_golden_and_misclosure_direction():
    out = _trav(adjust=True)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["misclosure"], 1.0, abs_tol=1e-3)
    assert math.isclose(vals["precision"], 599.0, abs_tol=1.0)
    assert math.isclose(vals["area"], 19899.83, abs_tol=0.1)
    note = _note(out, "Closing error and linear misclosure")
    assert "does not close" in note and "mostly in latitude" in note
    assert "distribute exactly this error" in note


def test_traverse_exact_close_nothing_to_distribute():
    out = _trav(legs=[
        {"bearing": 90.0, "length": 200.0},
        {"bearing": 180.0, "length": 100.0},
        {"bearing": 270.0, "length": 200.0},
        {"bearing": 0.0, "length": 100.0},
    ], adjust=True)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["misclosure"], 0.0, abs_tol=1e-9)
    assert math.isclose(vals["area"], 20000.0, abs_tol=0.1)
    note = _note(out, "Closing error and linear misclosure")
    assert "closes exactly" in note and "nothing to distribute" in note


# ── math.beam_calculus / math.beam_ode (no conditional steps) ───────────────

def test_beam_calculus_trapezoidal_below_branch_already_stated():
    out = _CALC.run({"span_m": 6.0, "udl_kn_m": 10.0, "intervals": 6},
                    standard_citation="test")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["area_M"] == 180 and vals["area_trap"] == 175
    assert vals["area_simpson"] == 180
    note = _note(out, "Area under the moment diagram (trapezoidal, h = 1 m)")
    assert "below the exact 180" in note
    assert "Exact here" in _note(out, "Area under the moment diagram (Simpson)")


def test_beam_ode_golden_no_conditional_steps():
    # Verified by reading: y(0) = 0 fixes C2 = 0 and y(L) = 0 fixes C1
    # unconditionally — there is no branch in this module to state.
    out = _ODE.run({"span_m": 6.0, "udl_kn_m": 10.0, "ei_knm2": 20000.0},
                   standard_citation="test")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["C1"] == -90 and vals["delta_mid"] == 8.44
    assert vals["slope_A"] == -0.0045


# ── math.linear_system_2x2 ───────────────────────────────────────────────────

def test_linear_y_from_equation_2_when_b2_nonzero():
    out = _LIN.run({"a1": 2.0, "b1": 3.0, "c1": 13.0, "a2": 5.0, "b2": -1.0, "c2": 7.0},
                   standard_citation="test")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["x_sol"] == 2.0 and vals["y_sol"] == 3.0
    note = _note(out, "Solve for y")
    assert "b₂ = −1 ≠ 0" in note and "y comes from equation (2)" in note


def test_linear_y_from_equation_1_when_b2_zero():
    out = _LIN.run({"a1": 2.0, "b1": 3.0, "c1": 13.0, "a2": 4.0, "b2": 0.0, "c2": 8.0},
                   standard_citation="test")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["x_sol"] == 2.0 and vals["y_sol"] == 3.0
    note = _note(out, "Solve for y")
    assert "b₂ = 0" in note and "y comes from equation (1) instead" in note


# ── general.bar_bending_schedule (branches already stated) ──────────────────

_BBS_GOLDEN = {
    "bars": [
        {"mark": "B1", "diameter_mm": 16.0, "shape_code": "00", "segments_mm": [6000.0], "count": 4},
        {"mark": "B2", "diameter_mm": 12.0, "shape_code": "00", "segments_mm": [6000.0], "count": 2},
        {"mark": "S1", "diameter_mm": 8.0, "shape_code": "51", "segments_mm": [300.0, 500.0, 300.0, 500.0], "hook_allowance_mm": 160.0, "count": 20},
    ],
    "waste_pct": 5.0,
}


def test_bbs_golden_hook_and_waste_branches_stated():
    out = _BBS.run(_BBS_GOLDEN, standard_citation="test")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["total_weight_kg"], 62.499, abs_tol=0.01)
    assert math.isclose(vals["total_weight_with_waste_kg"], 65.624, abs_tol=0.01)
    assert "160 (hook allowance)" in _text(out, "Mark S1 — cutting length and weight")
    assert "with 5% wastage" in _text(out, "Schedule total weight")
    out0 = _BBS.run({"bars": [_BBS_GOLDEN["bars"][0]], "waste_pct": 0.0},
                    standard_citation="test")
    assert "no wastage allowance supplied (0%)" in _text(out0, "Schedule total weight")


# ── general.earthwork_volumes ────────────────────────────────────────────────

_EW_GOLDEN = {
    "segments": [{
        "length_m": 50.0,
        "area1_cut_m2": 12.0, "area2_cut_m2": 18.0, "area_mid_cut_m2": 16.0,
        "area1_fill_m2": 3.0, "area2_fill_m2": 1.0, "area_mid_fill_m2": 2.5,
    }]
}


def test_earthwork_golden_net_cut_named():
    out = _EW.run(_EW_GOLDEN, standard_citation="test")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["cut_end_area_m3"], 750.0, abs_tol=0.01)
    assert math.isclose(vals["fill_end_area_m3"], 100.0, abs_tol=0.01)
    assert math.isclose(vals["net_end_area_m3"], 650.0, abs_tol=0.01)
    assert math.isclose(vals["cut_prismoidal_m3"], 783.33, abs_tol=0.01)
    text = _text(out, "Totals and net (cut − fill)")
    assert "(net cut)" in text


def test_earthwork_net_fill_named_not_net_cut():
    # The old totals step said "(net cut)" for both nets whatever the sign.
    out = _EW.run({"segments": [{
        "length_m": 50.0,
        "area1_cut_m2": 1.0, "area2_cut_m2": 3.0, "area_mid_cut_m2": 2.0,
        "area1_fill_m2": 12.0, "area2_fill_m2": 18.0, "area_mid_fill_m2": 16.0,
    }]}, standard_citation="test")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["net_end_area_m3"], -650.0, abs_tol=0.01)
    text = _text(out, "Totals and net (cut − fill)")
    assert "(net fill)" in text and "(net cut)" not in text


def test_earthwork_no_mid_section_prismoidal_not_computed():
    out = _EW.run({"segments": [{
        "length_m": 50.0,
        "area1_cut_m2": 12.0, "area2_cut_m2": 18.0,
        "area1_fill_m2": 3.0, "area2_fill_m2": 1.0,
    }]}, standard_citation="test")
    assert out["status"] == "anomaly"  # prismoidal_partial check
    assert "no mid-section areas supplied" in _text(out, "Segment 1 — prismoidal not computed")
    assert any("PARTIAL" in lim for lim in out["limitations"])


# ── custom.formula (module-applied conditions only) ──────────────────────────

_CUSTOM_SAMPLE = {
    "title": "Beam moment — wL²/8",
    "inputs": [
        {"key": "w", "label": "Uniform load", "value": 10, "unit": "kN/m"},
        {"key": "L", "label": "Span", "value": 8, "unit": "m"},
    ],
    "steps": [
        {"key": "M", "label": "Maximum moment", "expression": "w * L ** 2 / 8", "unit": "kN*m"},
        {"key": "V", "label": "Maximum shear", "expression": "w * L / 2", "unit": "kN"},
    ],
    "checks": [
        {"name": "Moment within capacity", "expression": "M <= 100",
         "message": "M must not exceed 100 kN·m"},
    ],
}


def test_custom_formula_check_pass_states_passed():
    out = _CUSTOM.run(_CUSTOM_SAMPLE, standard_citation="test")
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert vals["M"] == 80.0 and vals["V"] == 40.0
    (chk,) = out["checks"]
    assert chk["passed"] is True
    assert chk["detail"].startswith("PASSED: 80 kN⋅m ≤ 100 kN⋅m")


def test_custom_formula_check_fail_states_failed():
    payload = dict(_CUSTOM_SAMPLE)
    payload["checks"] = [
        {"name": "Moment within capacity", "expression": "M <= 50",
         "message": "M must not exceed 50 kN·m"},
    ]
    out = _CUSTOM.run(payload, standard_citation="test")
    assert out["status"] == "ok"
    (chk,) = out["checks"]
    assert chk["passed"] is False
    assert chk["detail"].startswith("FAILED: 80 kN⋅m ≤ 50 kN⋅m")
