"""Golden test for mat.flexural_strength (concrete modulus of rupture).

Verifies the module: (a) is registered, (b) reduces raw failure loads to a
modulus of rupture, (c) forms the mean, standard deviation and characteristic
value, (d) handles both loading configurations, (e) returns a Worked Calculation
trace, (f) is reproducible, (g) rejects invalid inputs.

Three 100×100 mm prisms, third-point loading, span L = 300 mm:
    Z   = b·d²/6 = 100·100²/6 = 166 666.67 mm³
    f_r = F·L/(b·d²) = F·10³·300 / (100·100²) = 0.30·F(kN)   (MPa)
    P   = 15.0 / 16.5 / 18.0 kN   →   f_r = 4.50 / 4.95 / 5.40 MPa
    mean f_rm = (4.5+4.95+5.4)/3 = 4.95 MPa
    s    = √[((−0.45)²+0²+0.45²)/2] = √0.2025 = 0.45 MPa
    f_rk = f_rm − 1.64·s = 4.95 − 0.738 = 4.212 MPa

Specified minimum f_r = 4.0 MPa → characteristic 4.212 ≥ 4.0 ⇒ meets.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {
    "loading": "third_point",
    "span": 300.0,
    "width": 100.0,
    "depth": 100.0,
    "specimens": [
        {"failure_load": 15.0},
        {"failure_load": 16.5},
        {"failure_load": 18.0},
    ],
    "specified_strength": 4.0,
    "fractile_k": 1.64,
}

EXPECTED_FRM = 4.95
EXPECTED_S = 0.45
EXPECTED_FRK = 4.212


def _result(inputs=None):
    module = registry.get("mat.flexural_strength")
    assert module is not None, "mat.flexural_strength should be registered"
    return module.run(inputs or INPUTS, standard_citation="BS EN 12390-5:2019")


def test_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["f_rm"], EXPECTED_FRM, abs_tol=0.01)
    assert math.isclose(vals["s"], EXPECTED_S, abs_tol=0.001)
    assert math.isclose(vals["f_rk_est"], EXPECTED_FRK, abs_tol=0.01)
    assert math.isclose(vals["f_r_min"], 4.50, abs_tol=0.01)
    assert out["status"] == "ok"


def test_raw_loads_reduced_to_mor():
    """The engine — not the operator — turns loads into a modulus of rupture."""
    out = _result()
    Z = next(s for s in out["steps"] if s["formula_id"] == "section_modulus")
    assert math.isclose(Z["value"], 100.0 * 100.0 * 100.0 / 6.0, rel_tol=1e-6)
    fr_steps = [s for s in out["steps"] if s["formula_id"] == "modulus_of_rupture"]
    assert len(fr_steps) == 3
    assert math.isclose(fr_steps[0]["value"], 4.50, abs_tol=1e-6)
    assert math.isclose(fr_steps[1]["value"], 4.95, abs_tol=1e-6)
    assert math.isclose(fr_steps[2]["value"], 5.40, abs_tol=1e-6)


def test_centre_point_loading():
    """Centre-point loading uses M = F·L/4 ⇒ f_r = 3·F·L/(2·b·d²)."""
    out = _result(
        {
            "loading": "centre_point",
            "span": 300.0,
            "width": 100.0,
            "depth": 100.0,
            # 3·F·L/(2·b·d²) = 3·10·10³·300/(2·100·100²) = 4.5 MPa
            "specimens": [{"failure_load": 10.0}, {"failure_load": 10.0}],
        }
    )
    fr_steps = [s for s in out["steps"] if s["formula_id"] == "modulus_of_rupture"]
    assert math.isclose(fr_steps[0]["value"], 4.50, abs_tol=1e-6)


def test_meets_specified():
    out = _result()
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["meets_specified"] is True
    ids = {s["formula_id"] for s in out["steps"]}
    assert "specified_check" in ids


def test_fails_specified_when_too_weak():
    """A minimum the concrete can't meet must be flagged, not massaged."""
    out = _result({**INPUTS, "specified_strength": 4.5})  # f_rk 4.212 < 4.5 → FAIL
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["meets_specified"] is False
    assert out["status"] == "anomaly"


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 6, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_invalid_inputs():
    module = registry.get("mat.flexural_strength")
    bad = module.run({"loading": "third_point", "span": 300.0, "width": 100.0, "depth": 100.0, "specimens": []})
    assert bad["status"] == "validation_error"


def test_plot_prism_and_specimens():
    out = _result()
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["kind"] == "flexural_prism"
    assert plot["loading"] == "third_point"
    assert plot["span_mm"] == 300.0 and plot["width_mm"] == 100.0 and plot["depth_mm"] == 100.0
    assert [s["f_r"] for s in plot["specimens"]] == [4.50, 4.95, 5.40]
    assert [s["load_kn"] for s in plot["specimens"]] == [15.0, 16.5, 18.0]
    assert math.isclose(plot["f_rm"], 4.95, abs_tol=0.01)
    assert math.isclose(plot["f_rk"], 4.212, abs_tol=0.01)
    assert plot["specified"] == 4.0


def test_plot_centre_point_loading():
    out = _result({
        "loading": "centre_point",
        "span": 300.0,
        "width": 100.0,
        "depth": 100.0,
        "specimens": [{"failure_load": 10.0}, {"failure_load": 10.0}],
    })
    (plot,) = out["plots"]
    assert plot["loading"] == "centre_point"
    assert [s["f_r"] for s in plot["specimens"]] == [4.50, 4.50]
