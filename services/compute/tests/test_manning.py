"""Golden test for hyd.manning (Manning uniform flow, trapezoidal open channel).

Verifies the module: (a) is registered, (b) reproduces the hand calculation of a
trapezoidal channel, (c) returns a Worked Calculation trace, (d) is reproducible,
(e) handles the rectangular special case, (f) classifies the flow regime from the
Froude number, (g) rejects invalid and degenerate sections.

Golden channel (Chow, Open-Channel Hydraulics — trapezoid):
    b = 6 m, z = 2 (2 H : 1 V), y = 2 m, n = 0.025, S = 0.001
    A = (6 + 2·2)·2 = 20.000 m²
    P = 6 + 2·2·√5 = 14.944 m ;  R = A/P = 1.338 m
    V = (1/0.025)·1.338^(2/3)·√0.001 = 1.536 m/s
    Q = V·A = 30.723 m³/s
    T = 6 + 2·2·2 = 14 m ;  Fr = V/√(g·A/T) = 0.410 (subcritical)
    E = y + V²/2g = 2.120 m
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {"b": 6.0, "y": 2.0, "side_slope": 2.0, "n": 0.025, "bed_slope": 0.001}

EXPECTED_A = 20.0
EXPECTED_P = 14.944
EXPECTED_R = 1.338
EXPECTED_V = 1.536
EXPECTED_Q = 30.723
EXPECTED_FR = 0.410


def _result(inputs=None):
    module = registry.get("hyd.manning")
    assert module is not None, "hyd.manning should be registered"
    return module.run(inputs or INPUTS, standard_citation="Chow (1959), Open-Channel Hydraulics")


def test_manning_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["Q"], EXPECTED_Q, abs_tol=0.01)
    assert math.isclose(vals["V"], EXPECTED_V, abs_tol=0.01)
    assert math.isclose(vals["R"], EXPECTED_R, abs_tol=0.01)
    assert math.isclose(vals["Fr"], EXPECTED_FR, abs_tol=0.01)
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 6, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    plot = out["plots"][0]
    assert plot["kind"] == "channel_section"
    assert math.isclose(plot["area"], EXPECTED_A, abs_tol=0.01)
    assert math.isclose(plot["wetted_perimeter"], EXPECTED_P, abs_tol=0.01)
    assert plot["regime"] == "subcritical"


def test_checks_pass():
    out = _result()
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["section_has_area"] is True
    assert checks["positive_wetted_perimeter"] is True
    assert checks["velocity_positive"] is True
    assert checks["positive_discharge"] is True


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rectangular_channel():
    # z = 0 → rectangular section: A = b·y, P = b + 2y (no sloping sides).
    out = _result({"b": 5.0, "y": 1.0, "side_slope": 0.0, "n": 0.013, "bed_slope": 0.002})
    plot = out["plots"][0]
    assert math.isclose(plot["area"], 5.0, abs_tol=0.01)
    assert math.isclose(plot["wetted_perimeter"], 7.0, abs_tol=0.01)
    assert out["status"] == "ok"


def test_supercritical_is_classified():
    # Steep, smooth, shallow channel → Fr > 1 (rapid flow).
    out = _result({"b": 3.0, "y": 0.3, "side_slope": 0.0, "n": 0.012, "bed_slope": 0.05})
    plot = out["plots"][0]
    assert plot["regime"] == "supercritical"
    assert plot["froude"] > 1.0


def test_rejects_invalid_inputs():
    module = registry.get("hyd.manning")
    bad = module.run({"b": 6.0, "y": -2.0, "side_slope": 2.0, "n": 0.025, "bed_slope": 0.001})
    assert bad["status"] == "validation_error"


def test_rejects_degenerate_section():
    # No bottom width and vertical walls → zero area; must be rejected, not /0.
    module = registry.get("hyd.manning")
    bad = module.run({"b": 0.0, "y": 2.0, "side_slope": 0.0, "n": 0.025, "bed_slope": 0.001})
    assert bad["status"] == "validation_error"
