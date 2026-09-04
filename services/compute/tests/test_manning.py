"""Golden tests for hyd.manning (Manning uniform flow — any prismatic section,
solve for any single unknown).

Covers: (a) registration; (b) the trapezoidal forward hand calculation; (c) the
Worked Calculation trace; (d) reproducibility; (e) the rectangular special case;
(f) Froude regime classification; (g) rejection of invalid / degenerate sections;
plus the v2 breadth — (h) circular part-full geometry via the fill angle θ;
(i) normal-depth-from-Q by bisection (round-trip + a visible iteration trace);
(j) bed-slope-from-Q and roughness-from-Q closed-form inversions (round-trips);
(k) honest failure when a target discharge exceeds the section's capacity or a
pipe is over-full.

Golden trapezoid (Chow, Open-Channel Hydraulics):
    b = 6 m, z = 2 (2 H : 1 V), y = 2 m, n = 0.025, S = 0.001
    A = (6 + 2·2)·2 = 20.000 m² ;  P = 6 + 2·2·√5 = 14.944 m ;  R = 1.338 m
    V = (1/0.025)·1.338^(2/3)·√0.001 = 1.536 m/s ;  Q = 30.723 m³/s
    T = 14 m ;  Fr = 0.410 (subcritical) ;  E = 2.120 m

Golden circular pipe (part-full):
    D = 1.0 m, y = 0.6 m, n = 0.013, S = 0.005
    θ = 2·arccos(1 − 2·0.6/1) = 3.5443 rad
    A = (1²/8)(θ − sinθ) = 0.492 m² ;  P = D·θ/2 = 1.772 m ;  R = 0.278 m
    V = (1/0.013)·0.278^(2/3)·√0.005 = 2.315 m/s ;  Q = 1.139 m³/s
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

CITATION = "Chow (1959), Open-Channel Hydraulics"


def _result(inputs=None):
    module = registry.get("hyd.manning")
    assert module is not None, "hyd.manning should be registered"
    return module.run(inputs or INPUTS, standard_citation=CITATION)


# ── (b)-(g) forward path — unchanged golden behaviour ─────────────────────────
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
    assert plot["shape"] == "trapezoidal"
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


# ── (h) circular part-full geometry ───────────────────────────────────────────
def test_circular_forward_golden():
    out = _result({
        "shape": "circular", "diameter": 1.0, "y": 0.6,
        "n": 0.013, "bed_slope": 0.005,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["Q"], 1.139, abs_tol=0.01)
    assert math.isclose(vals["R"], 0.278, abs_tol=0.01)
    plot = out["plots"][0]
    assert plot["shape"] == "circular"
    assert math.isclose(plot["diameter"], 1.0, abs_tol=1e-9)
    assert math.isclose(plot["area"], 0.492, abs_tol=0.01)
    assert math.isclose(plot["wetted_perimeter"], 1.772, abs_tol=0.01)
    assert math.isclose(plot["top_width"], 0.980, abs_tol=0.01)
    # the fill angle θ must be shown as its own worked step
    assert any(s["formula_id"] == "manning_circular_angle" for s in out["steps"])


# ── (i) normal-depth-from-Q by bisection ──────────────────────────────────────
def test_normal_depth_round_trip():
    # Forward gives Q(y=2) = 30.723; solving normal_depth for that Q recovers y.
    out = _result({
        "shape": "trapezoidal", "b": 6.0, "side_slope": 2.0,
        "n": 0.025, "bed_slope": 0.001,
        "solve_for": "normal_depth", "target_Q": EXPECTED_Q,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["y_n"], 2.0, abs_tol=0.01)
    # the solved unknown must lead the results, then the headline Q/V/R/Fr follow
    assert out["results"][0]["key"] == "y_n"
    assert math.isclose(vals["Q"], EXPECTED_Q, rel_tol=1e-3)


def test_normal_depth_shows_iteration_trace():
    out = _result({
        "shape": "trapezoidal", "b": 6.0, "side_slope": 2.0,
        "n": 0.025, "bed_slope": 0.001,
        "solve_for": "normal_depth", "target_Q": EXPECTED_Q,
    })
    labels = [s["label"] for s in out["steps"]]
    assert any(l.startswith("Bisection iteration") for l in labels), "iteration trace must be visible"
    assert any(l.startswith("Normal depth (converged)") for l in labels)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["recovers_target_Q"] is True


def test_circular_normal_depth_round_trip():
    out = _result({
        "shape": "circular", "diameter": 1.0,
        "n": 0.013, "bed_slope": 0.005,
        "solve_for": "normal_depth", "target_Q": 1.139,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["y_n"], 0.6, abs_tol=0.01)


# ── (j) slope / roughness closed-form inversions ──────────────────────────────
def test_slope_round_trip():
    out = _result({
        "shape": "trapezoidal", "b": 6.0, "side_slope": 2.0, "y": 2.0,
        "n": 0.025, "solve_for": "slope", "target_Q": EXPECTED_Q,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["S"], 0.001, abs_tol=2e-5)
    assert out["results"][0]["key"] == "S"


def test_roughness_round_trip():
    out = _result({
        "shape": "trapezoidal", "b": 6.0, "side_slope": 2.0, "y": 2.0,
        "bed_slope": 0.001, "solve_for": "roughness", "target_Q": EXPECTED_Q,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["n"], 0.025, abs_tol=1e-3)
    assert out["results"][0]["key"] == "n"


# ── (k) honest failure — no fabricated numbers ────────────────────────────────
def test_unreachable_target_is_anomaly():
    # A 1 m pipe at S = 0.005 carries at most ~1.8 m³/s; 5 m³/s is impossible.
    out = _result({
        "shape": "circular", "diameter": 1.0,
        "n": 0.013, "bed_slope": 0.005,
        "solve_for": "normal_depth", "target_Q": 5.0,
    })
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("exceeds" in lim for lim in out["limitations"])
    # the reason is shown, not hidden: the max-discharge step is in the trace
    assert any(s["label"] == "Maximum available discharge" for s in out["steps"])


def test_rejects_overfull_circular():
    module = registry.get("hyd.manning")
    bad = module.run({
        "shape": "circular", "diameter": 1.0, "y": 1.5,
        "n": 0.013, "bed_slope": 0.005,
    })
    assert bad["status"] == "validation_error"


def test_circular_requires_diameter():
    module = registry.get("hyd.manning")
    bad = module.run({"shape": "circular", "y": 0.6, "n": 0.013, "bed_slope": 0.005})
    assert bad["status"] == "validation_error"
