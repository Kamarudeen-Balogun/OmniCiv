"""Golden test for geotech.direct_shear (direct shear box).

Verifies the module: (a) is registered, (b) reduces raw bench readings to
stresses, (c) recovers φ and c from a straight Coulomb envelope fit, (d) returns
a Worked Calculation trace, (e) is reproducible, (f) rejects invalid inputs.

Entered as raw readings on the standard 60 mm box (A = 3600 mm²) with a 1.8 N/div
proving ring. The normal loads and ring readings are chosen so the reduced
specimens land exactly on  τ = 15 + 0.5·σₙ  (kPa):

    N = 360 / 720 / 1080 / 1440 N        → σₙ = N/A = 100 / 200 / 300 / 400 kPa
    R = 130 / 230 / 330 / 430 div        → F = R·C = 234 / 414 / 594 / 774 N
                                         → τ = F/A =  65 / 115 / 165 / 215 kPa

so the least-squares fit is exact (R² = 1) and both parameters are verifiable by
hand:
    slope m = 0.5   → φ′ = arctan(0.5) = 26.565°
    intercept b     → c′ = 15.0 kPa
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

# Raw bench readings on the 60 mm box, 1.8 N/div ring → τ = 15 + 0.5·σₙ.
INPUTS = {
    "box_side": 60.0,
    "proving_ring": 1.8,
    "specimens": [
        {"normal_load": 360.0, "shear_ring_reading": 130.0},
        {"normal_load": 720.0, "shear_ring_reading": 230.0},
        {"normal_load": 1080.0, "shear_ring_reading": 330.0},
        {"normal_load": 1440.0, "shear_ring_reading": 430.0},
    ],
}

EXPECTED_PHI = 26.57  # arctan(0.5)
EXPECTED_C = 15.0
EXPECTED_R2 = 1.0


def _result():
    module = registry.get("geotech.direct_shear")
    assert module is not None, "geotech.direct_shear should be registered"
    return module.run(INPUTS, standard_citation="BS 1377-7:1990, cl. 5")


def test_direct_shear_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["phi"], EXPECTED_PHI, abs_tol=0.05)
    assert math.isclose(vals["c"], EXPECTED_C, abs_tol=0.01)
    assert math.isclose(vals["R2"], EXPECTED_R2, abs_tol=1e-6)
    assert out["status"] == "ok"


def test_raw_readings_reduced_to_stresses():
    """The engine — not the operator — turns loads/readings into σₙ and τ."""
    out = _result()
    # Area A = L² = 3600 mm².
    area = next(s for s in out["steps"] if s["formula_id"] == "shear_box_area")
    assert math.isclose(area["value"], 3600.0, abs_tol=1e-6)
    # First specimen: σₙ = 360/3600 → 100 kPa; F = 130·1.8 = 234 N; τ = 234/3600 → 65 kPa.
    sig_steps = [s for s in out["steps"] if s["formula_id"] == "normal_stress_from_load"]
    force_steps = [s for s in out["steps"] if s["formula_id"] == "shear_force_proving_ring"]
    tau_steps = [s for s in out["steps"] if s["formula_id"] == "shear_stress_from_force"]
    assert len(sig_steps) == len(force_steps) == len(tau_steps) == 4
    assert math.isclose(sig_steps[0]["value"], 100.0, abs_tol=1e-6)
    assert math.isclose(force_steps[0]["value"], 234.0, abs_tol=1e-6)
    assert math.isclose(tau_steps[0]["value"], 65.0, abs_tol=1e-6)


def test_worked_calculation_present():
    out = _result()
    # area + (σₙ, F, τ)×4 + envelope + φ + c + R² = 16 steps.
    assert len(out["steps"]) >= 4, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    plot = out["plots"][0]
    assert plot["kind"] == "shear_envelope"
    assert len(plot["points"]) == 4
    assert math.isclose(plot["fit"]["slope"], 0.5, abs_tol=1e-6)
    assert math.isclose(plot["fit"]["intercept"], 15.0, abs_tol=1e-6)


def test_checks_pass():
    out = _result()
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["area_positive"] is True
    assert checks["slope_positive"] is True
    assert checks["phi_physical"] is True
    assert checks["fit_quality"] is True


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_invalid_inputs():
    module = registry.get("geotech.direct_shear")
    bad = module.run({
        "box_side": 60.0,
        "proving_ring": 1.8,
        "specimens": [
            {"normal_load": 360.0, "shear_ring_reading": 130.0},
        ],
    })  # min_length=2 → validation error
    assert bad["status"] == "validation_error"
