"""H13 full rollout — materials + surveying + transportation + general.

For every module touched here, the alternate-unit run must give results
IDENTICAL to the direct run (same canonical inputs after conversion), and
the conversion must appear as an explicit worked step (formula_id
``unit-*``). A default-unit run adds no conversion step at all.

Hand goldens are copied from each module's own golden test and the hand
calculation is restated in the test comment, so the alternate-unit run is
checked against numbers worked by hand, not against the engine itself.

Not covered here (see the batch report): the pure-maths modules and
custom.formula (dimensionless / free-form — no unit fields apply),
svy.levelling (already unit-aware via its pint ``length_unit``),
trn.horizontal_curve and trn.sight_distance (already governed by their
metric/us_customary ``unit_system``), and trn.highway_capacity (HCM
mph-based; no SI length/force/stress scalar in the converters).
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

# Make sure every module under test is registered even when this file runs
# alone (some domains self-register only on import).
import omniciv_compute.modules.general.bar_bending_schedule  # noqa: F401
import omniciv_compute.modules.general.earthwork_volumes  # noqa: F401
import omniciv_compute.modules.materials.aggregate_grading  # noqa: F401
import omniciv_compute.modules.materials.concrete_mix_design  # noqa: F401
import omniciv_compute.modules.materials.concrete_strength  # noqa: F401
import omniciv_compute.modules.materials.flexural_strength  # noqa: F401
import omniciv_compute.modules.materials.slump  # noqa: F401
import omniciv_compute.modules.materials.steel_tensile  # noqa: F401
import omniciv_compute.modules.surveying.circular_curve  # noqa: F401
import omniciv_compute.modules.surveying.traverse_bowditch  # noqa: F401
import omniciv_compute.modules.transportation.pavement_flexible  # noqa: F401
import omniciv_compute.modules.transportation.pavement_rigid  # noqa: F401
import omniciv_compute.modules.transportation.pavement_traffic  # noqa: F401
import omniciv_compute.modules.transportation.signal_timing  # noqa: F401
import omniciv_compute.modules.transportation.vertical_curve  # noqa: F401


def _run(key, inputs, citation="H13"):
    module = registry.get(key)
    assert module is not None, f"{key} should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _step_ids(out):
    return [s["formula_id"] for s in out["steps"]]


def _assert_identical(direct, alt, expect_step):
    """Alternate-unit results must equal the direct results, result for result."""
    assert alt["status"] == "ok", alt.get("limitations")
    assert direct["status"] == "ok"
    assert [r["key"] for r in alt["results"]] == [r["key"] for r in direct["results"]]
    for d, a in zip(direct["results"], alt["results"]):
        assert d["key"] == a["key"]
        assert a["value"] == d["value"], f"{d['key']}: alt {a['value']} != direct {d['value']}"
        assert a["unit"] == d["unit"]
    assert expect_step in _step_ids(alt), f"{expect_step} missing from { _step_ids(alt)}"
    # The direct run converts nothing and shows no conversion step.
    assert not any(fid.startswith("unit-") for fid in _step_ids(direct))


# ── mat.concrete_strength ────────────────────────────────────────────────────
# Hand calc — three 150 mm cubes, A = 22 500 mm²; loads 675 / 742.5 / 810 kN
# → f_c = 30 / 33 / 36 MPa; f_cm = 33.0; s = √[(9+0+9)/2] = 3.0;
# f_ck = 33 − 1.64·3 = 28.08 MPa. Specified 25 MPa conforms (EN 206).
CS_DIRECT = {
    "specimen": "cube_150",
    "specimens": [{"failure_load": 675.0}, {"failure_load": 742.5}, {"failure_load": 810.0}],
    "specified_strength": 25.0,
    "fractile_k": 1.64,
}
CS_ALT = {
    "specimen": "cube_150",
    "specimens": [{"failure_load": 675000.0}, {"failure_load": 742500.0}, {"failure_load": 810000.0}],
    "load_unit": "N",
    "specified_strength": 25000.0,
    "specified_strength_unit": "kPa",
    "fractile_k": 1.64,
}


def test_concrete_strength_alt_units_identical():
    direct = _run("mat.concrete_strength", CS_DIRECT, "BS EN 12390-3:2019")
    alt = _run("mat.concrete_strength", CS_ALT, "BS EN 12390-3:2019")
    _assert_identical(direct, alt, "unit-load-n-kn")
    assert "unit-stress-kpa-mpa" in _step_ids(alt)
    vals = _vals(alt)
    assert math.isclose(vals["f_cm"], 33.0, abs_tol=0.01)
    assert math.isclose(vals["s"], 3.0, abs_tol=0.001)
    assert math.isclose(vals["f_ck_est"], 28.08, abs_tol=0.01)
    # The converted failure-load parameter is marked derived, not given.
    assert next(p for p in alt["parameters"] if p["symbol"] == "P")["role"] == "derived"


def test_concrete_strength_over_cap_refused():
    bad = _run("mat.concrete_strength", {**CS_DIRECT, "specified_strength": 201000.0,
                                         "specified_strength_unit": "kPa"})
    assert bad["status"] == "validation_error"


# ── mat.flexural_strength ────────────────────────────────────────────────────
# Hand calc — 100×100 mm prisms, third-point, span 300 mm:
# Z = 100·100²/6 = 166 666.67 mm³; f_r = 0.30·F(kN) → 4.50 / 4.95 / 5.40 MPa;
# f_rm = 4.95; s = 0.45; f_rk = 4.95 − 1.64·0.45 = 4.212 MPa. Spec 4.0 met.
FS_DIRECT = {
    "loading": "third_point",
    "span": 300.0, "width": 100.0, "depth": 100.0,
    "specimens": [{"failure_load": 15.0}, {"failure_load": 16.5}, {"failure_load": 18.0}],
    "specified_strength": 4.0, "fractile_k": 1.64,
}
FS_ALT = {
    "loading": "third_point",
    "span": 0.3, "span_unit": "m",
    "width": 0.1, "width_unit": "m",
    "depth": 0.1, "depth_unit": "m",
    "specimens": [{"failure_load": 15000.0}, {"failure_load": 16500.0}, {"failure_load": 18000.0}],
    "load_unit": "N",
    "specified_strength": 4000.0, "specified_strength_unit": "kPa",
    "fractile_k": 1.64,
}


def test_flexural_strength_alt_units_identical():
    direct = _run("mat.flexural_strength", FS_DIRECT, "BS EN 12390-5:2019")
    alt = _run("mat.flexural_strength", FS_ALT, "BS EN 12390-5:2019")
    _assert_identical(direct, alt, "unit-length-m-mm")
    assert "unit-load-n-kn" in _step_ids(alt)
    assert "unit-stress-kpa-mpa" in _step_ids(alt)
    vals = _vals(alt)
    assert math.isclose(vals["f_rm"], 4.95, abs_tol=0.01)
    assert math.isclose(vals["s"], 0.45, abs_tol=0.001)
    assert math.isclose(vals["f_rk_est"], 4.212, abs_tol=0.01)
    assert next(p for p in alt["parameters"] if p["symbol"] == "L")["role"] == "derived"


# ── mat.concrete_mix_design ──────────────────────────────────────────────────
# Hand calc — f'_c 30 MPa, s 4 MPa: f_cr = max(30+1.34·4, 30+2.33·4−3.45)
# = max(35.36, 35.87) = 35.87 MPa; cement 185/0.50 = 370 kg/m³; fine 718.2,
# coarse 1097.6 kg/m³; total 2370.8 kg/m³.
MIX_DIRECT = {
    "fck": 30.0, "std_dev": 4.0, "wc_ratio": 0.50, "water_kg_m3": 185.0,
    "air_pct": 2.0, "sg_cement": 3.15, "sg_fine": 2.65, "sg_coarse": 2.70,
    "fine_fraction": 0.40,
}
MIX_ALT = {**MIX_DIRECT, "fck": 30000.0, "fck_unit": "kPa",
           "std_dev": 4000.0, "std_dev_unit": "kPa"}


def test_concrete_mix_design_alt_units_identical():
    direct = _run("mat.concrete_mix_design", MIX_DIRECT, "ACI 211.1")
    alt = _run("mat.concrete_mix_design", MIX_ALT, "ACI 211.1")
    _assert_identical(direct, alt, "unit-stress-kpa-mpa")
    vals = _vals(alt)
    assert math.isclose(vals["f_cr"], 35.87, abs_tol=0.01)
    assert math.isclose(vals["cement_kg_m3"], 370.0, abs_tol=0.1)
    assert math.isclose(vals["fine_kg_m3"], 718.2, abs_tol=0.5)
    assert math.isclose(vals["coarse_kg_m3"], 1097.6, abs_tol=0.5)
    assert math.isclose(vals["total_mass_kg_m3"], 2370.8, abs_tol=0.5)


# ── mat.aggregate_grading ────────────────────────────────────────────────────
# Hand calc — 1 000 g sample; cumulative % retained 1/7/22/50/78/93;
# FM = (1+7+22+50+78+93)/100 = 2.51 (ASTM C33 window 2.3–3.1 → passes).
AGG_SIEVES = [
    {"size_mm": 4.75, "mass_retained_g": 10.0},
    {"size_mm": 2.36, "mass_retained_g": 60.0},
    {"size_mm": 1.18, "mass_retained_g": 150.0},
    {"size_mm": 0.600, "mass_retained_g": 280.0},
    {"size_mm": 0.300, "mass_retained_g": 280.0},
    {"size_mm": 0.150, "mass_retained_g": 150.0},
]
AGG_ENVELOPE = [
    {"size_mm": 4.75, "min_passing_pct": 95.0, "max_passing_pct": 100.0},
    {"size_mm": 2.36, "min_passing_pct": 80.0, "max_passing_pct": 100.0},
    {"size_mm": 1.18, "min_passing_pct": 50.0, "max_passing_pct": 85.0},
    {"size_mm": 0.600, "min_passing_pct": 25.0, "max_passing_pct": 60.0},
    {"size_mm": 0.300, "min_passing_pct": 10.0, "max_passing_pct": 30.0},
    {"size_mm": 0.150, "min_passing_pct": 2.0, "max_passing_pct": 10.0},
]
AGG_DIRECT = {"aggregate_type": "fine", "sieves": AGG_SIEVES,
              "pan_mass_g": 70.0, "envelope": AGG_ENVELOPE}
AGG_ALT = {
    "aggregate_type": "fine", "sieve_unit": "m",
    "sieves": [{"size_mm": s["size_mm"] / 1000.0, "mass_retained_g": s["mass_retained_g"]}
               for s in AGG_SIEVES],
    "pan_mass_g": 70.0,
    "envelope": [{"size_mm": b["size_mm"] / 1000.0, "min_passing_pct": b["min_passing_pct"],
                  "max_passing_pct": b["max_passing_pct"]} for b in AGG_ENVELOPE],
}


def test_aggregate_grading_alt_units_identical():
    direct = _run("mat.aggregate_grading", AGG_DIRECT, "ASTM C136")
    alt = _run("mat.aggregate_grading", AGG_ALT, "ASTM C136")
    _assert_identical(direct, alt, "unit-length-m-mm")
    vals = _vals(alt)
    assert math.isclose(vals["FM"], 2.51, abs_tol=0.01)
    assert math.isclose(vals["total_mass"], 1000.0, abs_tol=0.01)


# ── mat.steel_tensile ────────────────────────────────────────────────────────
# Hand calc — 12 mm round bar, L_0 60 mm: A = π·12²/4 = 113.097 mm²;
# f_y = 55 000/113.097 = 486.31 MPa; f_u = 68 000/113.097 = 601.25 MPa;
# elongation (69−60)/60 = 15.00%; E ≈ 199 925 MPa from the elastic readings.
# (Elastic readings stay in kN/mm — no unit field covers them; see report.)
STEEL_DIRECT = {
    "shape": "round", "diameter_mm": 12.0, "gauge_length_mm": 60.0,
    "yield_load_kN": 55.0, "max_load_kN": 68.0, "final_length_mm": 69.0,
    "elastic_readings": [
        {"load_kN": 10.0, "extension_mm": 0.0265},
        {"load_kN": 20.0, "extension_mm": 0.0531},
        {"load_kN": 30.0, "extension_mm": 0.0796},
    ],
    "min_yield_mpa": 400.0, "min_ultimate_mpa": 500.0,
}
STEEL_ALT = {
    "shape": "round", "diameter_mm": 0.012, "diameter_unit": "m",
    "gauge_length_mm": 0.06, "gauge_length_unit": "m",
    "yield_load_kN": 55000.0, "yield_load_unit": "N",
    "max_load_kN": 68000.0, "max_load_unit": "N",
    "final_length_mm": 0.069, "final_length_unit": "m",
    "elastic_readings": [
        {"load_kN": 10.0, "extension_mm": 0.0265},
        {"load_kN": 20.0, "extension_mm": 0.0531},
        {"load_kN": 30.0, "extension_mm": 0.0796},
    ],
    "min_yield_mpa": 400000.0, "min_yield_unit": "kPa",
    "min_ultimate_mpa": 500000.0, "min_ultimate_unit": "kPa",
}


def test_steel_tensile_alt_units_identical():
    direct = _run("mat.steel_tensile", STEEL_DIRECT, "BS EN ISO 6892-1")
    alt = _run("mat.steel_tensile", STEEL_ALT, "BS EN ISO 6892-1")
    _assert_identical(direct, alt, "unit-length-m-mm")
    assert "unit-load-n-kn" in _step_ids(alt)
    assert "unit-stress-kpa-mpa" in _step_ids(alt)
    vals = _vals(alt)
    assert math.isclose(vals["area"], 113.10, abs_tol=0.01)
    assert math.isclose(vals["f_y"], 486.31, abs_tol=0.01)
    assert math.isclose(vals["f_u"], 601.25, abs_tol=0.01)
    assert math.isclose(vals["elongation"], 15.00, abs_tol=0.01)
    assert math.isclose(vals["E"], 199925.0, abs_tol=500.0)


# ── mat.slump ────────────────────────────────────────────────────────────────
# Hand calc — measured 75 mm, true slump → reported round(75/10)·10 = 80 mm
# → S2 (50–90 mm); specified S2 met.
def test_slump_alt_units_identical():
    direct = _run("mat.slump", {"slump_mm": 75.0, "slump_type": "true",
                                "specified_class": "S2"}, "BS EN 206")
    alt = _run("mat.slump", {"slump_mm": 0.075, "slump_unit": "m", "slump_type": "true",
                             "specified_class": "S2"}, "BS EN 206")
    _assert_identical(direct, alt, "unit-length-m-mm")
    vals = _vals(alt)
    assert math.isclose(vals["slump_measured"], 75.0, abs_tol=0.01)
    assert math.isclose(vals["slump_reported"], 80.0, abs_tol=0.01)
    assert vals["class_no"] == 2


def test_slump_over_cap_refused():
    bad = _run("mat.slump", {"slump_mm": 0.31, "slump_unit": "m", "slump_type": "true"})
    assert bad["status"] == "validation_error"


# ── svy.traverse_bowditch ────────────────────────────────────────────────────
# Hand calc — cardinal loop: ΣΔN = −1.000, ΣΔE = 0, misclosure e = 1.000,
# perimeter 599, precision 1:599, enclosed area 19 899.83 units².
TRAV_DIRECT = {
    "legs": [
        {"bearing": 90.0, "length": 200.0},
        {"bearing": 180.0, "length": 100.0},
        {"bearing": 270.0, "length": 200.0},
        {"bearing": 0.0, "length": 99.0},
    ],
    "start_e": 1000.0, "start_n": 1000.0, "length_unit": "m",
}
TRAV_ALT = {
    "legs": [
        {"bearing": 90.0, "length": 200000.0},
        {"bearing": 180.0, "length": 100000.0},
        {"bearing": 270.0, "length": 200000.0},
        {"bearing": 0.0, "length": 99000.0},
    ],
    "start_e": 1000000.0, "start_n": 1000000.0,
    "length_unit": "m", "lengths_unit": "mm",
}


def test_traverse_bowditch_alt_units_identical():
    direct = _run("svy.traverse_bowditch", TRAV_DIRECT, "Ghilani — Elementary Surveying")
    alt = _run("svy.traverse_bowditch", TRAV_ALT, "Ghilani — Elementary Surveying")
    _assert_identical(direct, alt, "unit-length-mm-m")
    vals = _vals(alt)
    assert math.isclose(vals["misclosure"], 1.0, abs_tol=1e-3)
    assert math.isclose(vals["precision"], 599.0, abs_tol=1.0)
    assert math.isclose(vals["area"], 19899.83, abs_tol=0.1)
    assert math.isclose(vals["perimeter"], 599.0, abs_tol=1e-9)


# ── svy.circular_curve ───────────────────────────────────────────────────────
# Hand calc — Δ 60°, R 300 m, PI 1000 m, pegs every 20 m:
# T = 300·tan30° = 173.2051; L = 100π = 314.1593; C = 300 (chord = radius);
# E = 46.4102; M = 40.1924; PC 826.7949; PT 1140.9542.
CURVE_DIRECT = {"deflection_angle": 60.0, "radius": 300.0, "pi_station": 1000.0,
                "peg_interval": 20.0, "length_unit": "m"}
CURVE_ALT = {"deflection_angle": 60.0, "radius": 300000.0, "pi_station": 1000000.0,
             "peg_interval": 20000.0, "length_unit": "m", "lengths_unit": "mm"}


def test_circular_curve_alt_units_identical():
    direct = _run("svy.circular_curve", CURVE_DIRECT, "Ghilani — Elementary Surveying")
    alt = _run("svy.circular_curve", CURVE_ALT, "Ghilani — Elementary Surveying")
    _assert_identical(direct, alt, "unit-length-mm-m")
    vals = _vals(alt)
    for key, expected in {"tangent": 173.205, "curve_length": 314.159, "long_chord": 300.0,
                          "external": 46.410, "mid_ordinate": 40.192,
                          "pc_station": 826.795, "pt_station": 1140.954}.items():
        assert math.isclose(vals[key], expected, abs_tol=1e-3), f"{key}: {vals[key]}"


# ── trn.vertical_curve ───────────────────────────────────────────────────────
# Hand calc — g1 +2 %, g2 −4 %, L 300 m, PVI 1000 m / 100.00 m:
# A = 6 %, K = 50 m/%; BVC 850 / 97.00; EVC 1150 / 94.00;
# high point 100 m past BVC at station 950, elevation 98.00 m.
VERT_DIRECT = {"g1": 2.0, "g2": -4.0, "length": 300.0,
               "pvi_station": 1000.0, "pvi_elevation": 100.0, "length_unit": "m"}
VERT_ALT = {"g1": 2.0, "g2": -4.0, "length": 300000.0,
            "pvi_station": 1000000.0, "pvi_elevation": 100000.0,
            "length_unit": "m", "lengths_unit": "mm"}


def test_vertical_curve_alt_units_identical():
    direct = _run("trn.vertical_curve", VERT_DIRECT, "AASHTO Green Book")
    alt = _run("trn.vertical_curve", VERT_ALT, "AASHTO Green Book")
    _assert_identical(direct, alt, "unit-length-mm-m")
    vals = _vals(alt)
    assert math.isclose(vals["grade_diff"], 6.0, abs_tol=1e-6)
    assert math.isclose(vals["K"], 50.0, abs_tol=1e-6)
    assert math.isclose(vals["turning_station"], 950.0, abs_tol=1e-3)
    assert math.isclose(vals["turning_elevation"], 98.0, abs_tol=1e-3)
    assert math.isclose(vals["bvc_elevation"], 97.0, abs_tol=1e-3)
    assert math.isclose(vals["evc_elevation"], 94.0, abs_tol=1e-3)


# ── transport.pavement_traffic (axles) ───────────────────────────────────────
# Hand calc — 53.4 kN single + 151.2 kN tandem + 213.5 kN tridem, 4th-power
# rule → TF 2.3085 ESALs/HV; ESAL_day = 5000×0.08×0.5×0.8×2.3085 = 369.36;
# G = (1.03²⁰−1)/0.03 = 26.8704; W18 = 369.36×365×26.8704 ≈ 3 622 571.
TRAFFIC_AXLES = [
    {"kind": "single", "load_kn": 53.4},
    {"kind": "tandem", "load_kn": 151.2},
    {"kind": "tridem", "load_kn": 213.5},
]
TRAFFIC_DIRECT = {
    "AADT": 5000.0, "pct_heavy": 8.0, "directional_distribution": 0.5,
    "lane_distribution": 0.8, "axles": TRAFFIC_AXLES,
    "growth_rate": 3.0, "design_life": 20.0,
}
TRAFFIC_ALT = {
    "AADT": 5000.0, "pct_heavy": 8.0, "directional_distribution": 0.5,
    "lane_distribution": 0.8,
    "axles": [{"kind": a["kind"], "load_kn": a["load_kn"] * 1000.0} for a in TRAFFIC_AXLES],
    "axle_load_unit": "N",
    "growth_rate": 3.0, "design_life": 20.0,
}


def test_pavement_traffic_axles_alt_units_identical():
    direct = _run("transport.pavement_traffic", TRAFFIC_DIRECT,
                  "AASHTO 1993 Guide for Design of Pavement Structures")
    alt = _run("transport.pavement_traffic", TRAFFIC_ALT,
               "AASHTO 1993 Guide for Design of Pavement Structures")
    _assert_identical(direct, alt, "unit-load-n-kn")
    vals = _vals(alt)
    tf = next(p for p in alt["parameters"] if p["symbol"] == "TF")["value"]
    assert math.isclose(float(tf), 2.3085, abs_tol=0.001)
    assert math.isclose(vals["ESAL_day"], 369.36, abs_tol=0.01)
    assert math.isclose(vals["W18"], 3622571.0, abs_tol=5.0)


# ── transport.pavement_flexible ──────────────────────────────────────────────
# Hand calc — W18 2 353 845, CBR 7.5 % → M_r = 75 MPa = 10 878 psi;
# SN_req = 3.47 (bisection); SN_prov = 0.44·(100/25.4) + 0.14·(175/25.4)
# + 0.11·(200/25.4) = 1.73+0.96+0.87 = 3.56; margin 0.09; U = 0.974.
FLEX_DIRECT = {"W18": 2353845.0, "CBR": 7.5, "a1": 0.44, "D1_mm": 100.0,
               "a2": 0.14, "D2_mm": 175.0, "m2": 1.0,
               "a3": 0.11, "D3_mm": 200.0, "m3": 1.0}
FLEX_ALT = {"W18": 2353845.0, "CBR": 7.5, "a1": 0.44, "D1_mm": 0.1, "D1_unit": "m",
            "a2": 0.14, "D2_mm": 0.175, "D2_unit": "m", "m2": 1.0,
            "a3": 0.11, "D3_mm": 0.2, "D3_unit": "m", "m3": 1.0}


def test_pavement_flexible_alt_units_identical():
    direct = _run("transport.pavement_flexible", FLEX_DIRECT,
                  "AASHTO 1993 Guide for Design of Pavement Structures")
    alt = _run("transport.pavement_flexible", FLEX_ALT,
               "AASHTO 1993 Guide for Design of Pavement Structures")
    _assert_identical(direct, alt, "unit-length-m-mm")
    vals = _vals(alt)
    assert math.isclose(vals["Mr"], 75.0, abs_tol=0.05)
    assert math.isclose(vals["SN_req"], 3.47, abs_tol=0.01)
    assert math.isclose(vals["SN_prov"], 3.56, abs_tol=0.01)
    assert math.isclose(vals["margin"], 0.09, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 0.974, abs_tol=0.002)


# ── transport.pavement_rigid ─────────────────────────────────────────────────
# Hand calc — E 30 000 MPa, h 200 mm, k 0.05, μ 0.15, P 50 kN, a 150 mm,
# f_r 4.5 MPa: l = [30 000·200³/(12·0.9775·0.05)]^¼ = 799.81 mm;
# b = √(1.6·150²+200²) − 0.675·200 = 140.68 mm;
# σ_i = 1.615, σ_e = 2.415, σ_c = 2.059 MPa; edge governs, U = 0.537.
RIGID_DIRECT = {"E": 30000.0, "h": 200.0, "k": 0.05, "mu": 0.15,
                "P": 50.0, "a": 150.0, "f_r": 4.5}
RIGID_ALT = {"E": 30000000.0, "E_unit": "kPa", "h": 0.2, "h_unit": "m",
             "k": 0.05, "mu": 0.15, "P": 50000.0, "P_unit": "N",
             "a": 0.15, "a_unit": "m", "f_r": 4500.0, "f_r_unit": "kPa"}


def test_pavement_rigid_alt_units_identical():
    direct = _run("transport.pavement_rigid", RIGID_DIRECT,
                  "AASHTO 1993 Guide for Design of Pavement Structures")
    alt = _run("transport.pavement_rigid", RIGID_ALT,
               "AASHTO 1993 Guide for Design of Pavement Structures")
    _assert_identical(direct, alt, "unit-stress-kpa-mpa")
    assert "unit-length-m-mm" in _step_ids(alt)
    assert "unit-load-n-kn" in _step_ids(alt)
    vals = _vals(alt)
    assert math.isclose(vals["l"], 799.81, abs_tol=0.05)
    assert math.isclose(vals["b"], 140.68, abs_tol=0.05)
    assert math.isclose(vals["sigma_i"], 1.615, abs_tol=0.01)
    assert math.isclose(vals["sigma_e"], 2.415, abs_tol=0.01)
    assert math.isclose(vals["sigma_c"], 2.059, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 0.537, abs_tol=0.002)
    assert next(p for p in alt["parameters"] if p["symbol"] == "E")["role"] == "derived"


# ── trn.signal_timing ────────────────────────────────────────────────────────
# Hand calc — y_NS = 600/1800 = 0.3333, y_EW = 0.25, Y = 0.5833;
# C_o = (1.5·8+5)/(1−0.5833) = 40.80 s; C = 45 s;
# g_NS = 21.14 s, g_EW = 15.86 s; t_ped = 14/1.2 = 11.67 s.
SIGNAL_DIRECT = {
    "phases": [
        {"name": "North-South", "demand_flow": 600.0, "saturation_flow": 1800.0},
        {"name": "East-West", "demand_flow": 450.0, "saturation_flow": 1800.0},
    ],
    "lost_time_total": 8.0,
    "pedestrian_phase": "North-South",
    "pedestrian_crossing_distance": 14.0,
}
SIGNAL_ALT = {**SIGNAL_DIRECT, "pedestrian_crossing_distance": 14000.0,
              "crossing_unit": "mm"}


def test_signal_timing_alt_units_identical():
    direct = _run("trn.signal_timing", SIGNAL_DIRECT, "Webster (1958)")
    alt = _run("trn.signal_timing", SIGNAL_ALT, "Webster (1958)")
    _assert_identical(direct, alt, "unit-length-mm-m")
    vals = _vals(alt)
    assert math.isclose(vals["Y"], 0.5833, abs_tol=0.0005)
    assert math.isclose(vals["Co"], 40.80, abs_tol=0.05)
    assert math.isclose(vals["cycle"], 45.0, abs_tol=0.05)
    assert math.isclose(vals["green_1"], 21.14, abs_tol=0.05)
    assert math.isclose(vals["green_2"], 15.86, abs_tol=0.05)
    assert math.isclose(vals["ped_min_green"], 11.67, abs_tol=0.05)


# ── general.bar_bending_schedule ─────────────────────────────────────────────
# Hand calc — w = d²/162 kg/m: B1 4×Y16×6.000 m → 37.926 kg;
# B2 2×Y12×6.000 m → 10.667 kg; S1 20×Y8, L_c = 300+500+300+500+160
# = 1760 mm → 13.906 kg; totals 26 bars, 71.200 m, 62.499 kg net,
# 65.624 kg with 5 % wastage.
BBS_DIRECT = {
    "bars": [
        {"mark": "B1", "diameter_mm": 16.0, "shape_code": "00", "segments_mm": [6000.0], "count": 4},
        {"mark": "B2", "diameter_mm": 12.0, "shape_code": "00", "segments_mm": [6000.0], "count": 2},
        {"mark": "S1", "diameter_mm": 8.0, "shape_code": "51",
         "segments_mm": [300.0, 500.0, 300.0, 500.0], "hook_allowance_mm": 160.0, "count": 20},
    ],
    "waste_pct": 5.0,
}
BBS_ALT = {
    "segment_unit": "m",
    "bars": [
        {"mark": "B1", "diameter_mm": 16.0, "shape_code": "00", "segments_mm": [6.0], "count": 4},
        {"mark": "B2", "diameter_mm": 12.0, "shape_code": "00", "segments_mm": [6.0], "count": 2},
        {"mark": "S1", "diameter_mm": 8.0, "shape_code": "51",
         "segments_mm": [0.3, 0.5, 0.3, 0.5], "hook_allowance_mm": 0.16, "count": 20},
    ],
    "waste_pct": 5.0,
}


def test_bar_bending_schedule_alt_units_identical():
    direct = _run("general.bar_bending_schedule", BBS_DIRECT, "BS 8666")
    alt = _run("general.bar_bending_schedule", BBS_ALT, "BS 8666")
    _assert_identical(direct, alt, "unit-length-m-mm")
    vals = _vals(alt)
    assert math.isclose(vals["total_weight_kg"], 62.499, abs_tol=0.01)
    assert math.isclose(vals["total_weight_with_waste_kg"], 65.624, abs_tol=0.01)
    assert math.isclose(vals["total_length_m"], 71.2, abs_tol=0.01)
    assert vals["total_bars"] == 26


# ── general.earthwork_volumes ────────────────────────────────────────────────
# Hand calc — one 50 m segment, cut 12/16/18 m², fill 3/2.5/1 m²:
# end-area cut 50·(12+18)/2 = 750.00, fill 50·(3+1)/2 = 100.00, net 650.00;
# prismoidal cut 50/6·(12+64+18) = 783.33, fill 50/6·(3+10+1) = 116.67,
# net 666.67 m³.
EARTH_DIRECT = {
    "segments": [{
        "length_m": 50.0, "area1_cut_m2": 12.0, "area2_cut_m2": 18.0,
        "area_mid_cut_m2": 16.0, "area1_fill_m2": 3.0, "area2_fill_m2": 1.0,
        "area_mid_fill_m2": 2.5,
    }]
}
EARTH_ALT = {
    "length_unit": "mm",
    "segments": [{
        "length_m": 50000.0, "area1_cut_m2": 12.0, "area2_cut_m2": 18.0,
        "area_mid_cut_m2": 16.0, "area1_fill_m2": 3.0, "area2_fill_m2": 1.0,
        "area_mid_fill_m2": 2.5,
    }]
}


def test_earthwork_volumes_alt_units_identical():
    direct = _run("general.earthwork_volumes", EARTH_DIRECT, "End-area / prismoidal rules")
    alt = _run("general.earthwork_volumes", EARTH_ALT, "End-area / prismoidal rules")
    _assert_identical(direct, alt, "unit-length-mm-m")
    vals = _vals(alt)
    assert math.isclose(vals["cut_end_area_m3"], 750.0, abs_tol=0.01)
    assert math.isclose(vals["fill_end_area_m3"], 100.0, abs_tol=0.01)
    assert math.isclose(vals["net_end_area_m3"], 650.0, abs_tol=0.01)
    assert math.isclose(vals["cut_prismoidal_m3"], 783.33, abs_tol=0.01)
    assert math.isclose(vals["fill_prismoidal_m3"], 116.67, abs_tol=0.01)
    assert math.isclose(vals["net_prismoidal_m3"], 666.67, abs_tol=0.01)


def test_earthwork_over_cap_refused():
    bad = _run("general.earthwork_volumes",
               {"length_unit": "mm", "segments": [{**EARTH_DIRECT["segments"][0],
                                                   "length_m": 100_000_001.0}]})
    assert bad["status"] == "validation_error"
