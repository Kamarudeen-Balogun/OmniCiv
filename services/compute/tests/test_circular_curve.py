"""Golden test for ``svy.circular_curve`` (simple circular curve, deflection-angle
setting-out).

A 60° curve of radius 300 m with the PI at chainage 1000 m — every element is a
clean hand calculation:

    Δ = 60°,  R = 300 m,  ch_PI = 1000 m,  peg interval 20 m
    T = R·tan(Δ/2) = 300·tan30°           = 173.2051 m
    L = πRΔ/180    = 300·(π/3)            = 314.1593 m  (= 100π)
    C = 2R·sin(Δ/2)= 600·sin30°           = 300.0000 m  (chord = radius at Δ = 60°)
    E = R(sec30° − 1)                     =  46.4102 m
    M = R(1 − cos30°)                     =  40.1924 m
    D = 5729.578/R                        =  19.0986° per 100 m
    ch_PC = 1000 − 173.2051               = 826.7949 m
    ch_PT = 826.7949 + 314.1593           = 1140.9542 m

Setting-out: pegs at every 20 m of chainage from PC (826.7949) to PT
(1140.9542) → PC + {840, 860, …, 1140} + PT = 18 rows. The deflection to a peg at
arc l from PC is δ = (l/L)·(Δ/2); at PT (l = L) it is exactly Δ/2 = 30° — the
classic field check. The peg at chainage 1000 has arc 173.2051 m and deflection
(173.2051/314.1593)·30 = 16.5399°.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {
    "deflection_angle": 60.0,
    "radius": 300.0,
    "pi_station": 1000.0,
    "peg_interval": 20.0,
    "length_unit": "m",
}

EXPECTED = {
    "tangent": 173.205,
    "curve_length": 314.159,
    "long_chord": 300.0,
    "external": 46.410,
    "mid_ordinate": 40.192,
    "degree_of_curve": 19.0986,
    "pc_station": 826.795,
    "pt_station": 1140.954,
}


def _result():
    module = registry.get("svy.circular_curve")
    assert module is not None, "svy.circular_curve should be registered"
    return module.run(INPUTS, standard_citation="Ghilani — Elementary Surveying")


def test_curve_elements_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    for key, expected in EXPECTED.items():
        assert math.isclose(vals[key], expected, abs_tol=1e-3), f"{key}: {vals[key]} != {expected}"
    assert out["status"] == "ok"


def test_long_chord_equals_radius_at_60_degrees():
    """A 60° curve is the equilateral case: the long chord equals the radius."""
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["long_chord"], 300.0, abs_tol=1e-6)


def test_setting_out_schedule():
    out = _result()
    plot = out["plots"][0]
    assert plot["kind"] == "circular_curve"
    pegs = plot["pegs"]
    # PC + 16 whole-chainage pegs (840..1140) + PT = 18 rows.
    assert len(pegs) == 18
    assert pegs[0]["kind"] == "pc"
    assert pegs[-1]["kind"] == "pt"
    assert sum(1 for p in pegs if p["kind"] == "peg") == 16

    # PC: zero deflection, chainage = ch_PC.
    assert math.isclose(pegs[0]["station"], 826.7949, abs_tol=1e-3)
    assert math.isclose(pegs[0]["deflection"], 0.0, abs_tol=1e-9)
    assert pegs[0]["deflection_dms"] == "0°00′00″"

    # PT: deflection closes on Δ/2 = 30°, chord from PC = the long chord.
    assert math.isclose(pegs[-1]["station"], 1140.9542, abs_tol=1e-3)
    assert math.isclose(pegs[-1]["deflection"], 30.0, abs_tol=1e-6)
    assert pegs[-1]["deflection_dms"] == "30°00′00″"
    assert math.isclose(pegs[-1]["chord"], 300.0, abs_tol=1e-3)

    # Interior peg at chainage 1000: arc 173.2051, deflection 16.5399°.
    peg1000 = next(p for p in pegs if math.isclose(p["station"], 1000.0, abs_tol=1e-6))
    assert math.isclose(peg1000["arc"], 173.2051, abs_tol=1e-3)
    assert math.isclose(peg1000["deflection"], 16.5399, abs_tol=1e-3)


def test_plan_geometry():
    out = _result()
    plot = out["plots"][0]
    # Symmetric plan frame: PC left, PT right, PI above the mid-curve point.
    assert math.isclose(plot["pc"]["x"], -150.0, abs_tol=1e-3)
    assert math.isclose(plot["pt"]["x"], 150.0, abs_tol=1e-3)
    assert math.isclose(plot["pc"]["y"], 259.8076, abs_tol=1e-3)
    assert math.isclose(plot["pt"]["y"], 259.8076, abs_tol=1e-3)
    assert math.isclose(plot["mc"]["y"], 300.0, abs_tol=1e-6)
    assert math.isclose(plot["pi"]["y"], 346.4102, abs_tol=1e-3)
    # External distance = PI − MC along the bisector; mid-ordinate = MC − chord.
    assert math.isclose(plot["pi"]["y"] - plot["mc"]["y"], plot["external"], abs_tol=1e-3)
    assert math.isclose(plot["mc"]["y"] - plot["chord_mid"]["y"], plot["mid_ordinate"], abs_tol=1e-3)
    assert len(plot["arc"]) == 49  # 48 segments


def test_self_checks_pass():
    out = _result()
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["mid_ordinate_identity"] is True
    assert checks["deflection_closes"] is True
    assert checks["chord_within_arc"] is True
    assert all(checks.values())


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 8
    for s in out["steps"]:
        assert "expression" in s and s["expression"]
    ids = {s["formula_id"] for s in out["steps"]}
    assert {
        "curve_tangent",
        "curve_arc_length",
        "curve_long_chord",
        "curve_external",
        "curve_mid_ordinate",
        "curve_chainages",
        "curve_deflection",
    } <= ids
    assert out["provenance"]["input_hash"].startswith("sha256:")


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_deflection_out_of_range():
    module = registry.get("svy.circular_curve")
    assert module.run({**INPUTS, "deflection_angle": 200.0})["status"] == "validation_error"
    assert module.run({**INPUTS, "deflection_angle": 0.0})["status"] == "validation_error"


def test_rejects_pi_before_tangent():
    """PI chainage below the tangent length would start the curve at a negative
    chainage — the model validator rejects it."""
    module = registry.get("svy.circular_curve")
    # T = 173.205 for this curve, so ch_PI = 100 is too small.
    assert module.run({**INPUTS, "pi_station": 100.0})["status"] == "validation_error"
