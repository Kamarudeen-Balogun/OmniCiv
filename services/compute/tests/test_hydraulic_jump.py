"""Golden test for ``hyd.hydraulic_jump`` (sequent depths & energy loss).

A supercritical stream y₁ = 0.5 m carrying q = 3 m²/s (g = 9.81) — chosen so the
whole jump is checkable by hand:

    V1  = q/y1 = 3/0.5 = 6.000 m/s
    Fr1 = 6/√(9.81·0.5) = 6/√4.905 = 2.709        (supercritical ⇒ a jump forms)
    y2  = (0.5/2)·(√(1 + 8·2.709²) − 1)
        = 0.25·(√59.716 − 1) = 0.25·6.7276 = 1.682 m   (Bélanger sequent depth)
    V2  = 3/1.682 = 1.784 m/s   Fr2 = 1.784/√(9.81·1.682) = 0.439  (subcritical)
    E1  = 0.5 + 6²/(2·9.81)   = 2.335 m
    E2  = 1.682 + 1.784²/19.62 = 1.844 m
    ΔE  = (1.682−0.5)³/(4·0.5·1.682) = 0.491 m   ( = E1 − E2 ✓ )
    yc  = (3²/9.81)^(1/3) = 0.972 m   (y1 < yc < y2 — the jump straddles critical)
    Fr1 = 2.709 → oscillating jump (2.5 ≤ Fr1 < 4.5)
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {"y1": 0.5, "q": 3.0, "g": 9.81}


def _result():
    module = registry.get("hyd.hydraulic_jump")
    assert module is not None, "hyd.hydraulic_jump should be registered"
    return module.run(INPUTS, standard_citation="Chow — Open-Channel Hydraulics")


def test_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["V1"], 6.0, abs_tol=1e-3)
    assert math.isclose(vals["Fr1"], 2.709, abs_tol=1e-3)
    assert math.isclose(vals["y2"], 1.682, abs_tol=1e-3)
    assert math.isclose(vals["energy_loss"], 0.491, abs_tol=1e-3)
    assert math.isclose(vals["Fr2"], 0.439, abs_tol=1e-3)
    assert math.isclose(vals["critical_depth"], 0.972, abs_tol=1e-3)
    assert out["status"] == "ok"


def test_energy_balance_and_regimes():
    out = _result()
    params = {p["symbol"]: float(p["value"]) for p in out["parameters"]}
    E1, E2, dE = params["E_1"], params["E_2"], params["ΔE"]
    # Closed-form loss equals the specific-energy drop (independent formula).
    assert math.isclose(dE, E1 - E2, abs_tol=1e-3)
    # A jump: supercritical in (Fr1>1), subcritical out (Fr2<1).
    assert params["Fr_1"] > 1.0
    assert params["Fr_2"] < 1.0
    # It straddles critical depth.
    assert params["y_1"] < params["y_c"] < params["y_2"]


def test_plot_is_specific_energy_curve():
    out = _result()
    plot = out["plots"][0]
    assert plot["kind"] == "hydraulic_jump"
    assert plot["jump_type"] == "oscillating jump"
    assert math.isclose(plot["upstream"]["depth"], 0.5, abs_tol=1e-6)
    assert math.isclose(plot["downstream"]["depth"], 1.682, abs_tol=1e-3)
    assert math.isclose(plot["critical"]["energy"], 1.5 * plot["critical"]["depth"], abs_tol=1e-3)
    # The E–y curve is sampled and every point satisfies E = y + q²/(2g y²).
    curve = plot["curve"]
    assert len(curve) == 45
    g, q = 9.81, 3.0
    for pt in curve:
        y = pt["depth"]
        assert math.isclose(pt["energy"], y + q * q / (2 * g * y * y), abs_tol=1e-3)


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 7
    for s in out["steps"]:
        assert "expression" in s and s["expression"]
    ids = {s["formula_id"] for s in out["steps"]}
    assert {"jump_velocity", "jump_froude", "sequent_depth", "specific_energy", "energy_loss", "critical_depth"} <= ids
    assert out["provenance"]["input_hash"].startswith("sha256:")


def test_weak_jump_classification():
    # Fr1 in [1.7, 2.5) → weak jump. y1=0.3, q=1.0: V1=3.333, Fr1=1.944.
    module = registry.get("hyd.hydraulic_jump")
    out = module.run({"y1": 0.3, "q": 1.0})
    assert out["status"] == "ok"
    assert out["plots"][0]["jump_type"] == "weak jump"


def test_subcritical_approach_is_anomaly():
    # Fr1 < 1 is not a jump; valid inputs, but the physics check fails → anomaly.
    module = registry.get("hyd.hydraulic_jump")
    out = module.run({"y1": 2.0, "q": 1.0})  # V1=0.5, Fr1=0.113
    assert out["status"] == "anomaly"
    fired = {c["name"]: c["passed"] for c in out["checks"]}
    assert fired["approach_supercritical"] is False


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_bad_input():
    module = registry.get("hyd.hydraulic_jump")
    assert module.run({"y1": 0.0, "q": 3.0})["status"] == "validation_error"
    assert module.run({"y1": 0.5, "q": -3.0})["status"] == "validation_error"
