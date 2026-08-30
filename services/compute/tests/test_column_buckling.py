"""Golden test for struct.column_buckling (elastic critical / Euler load).

Verifies the module: (a) is registered, (b) reproduces the hand calculation of
the effective length, radius of gyration, slenderness, Euler load and critical
stress, (c) returns a Worked Calculation trace, (d) the two routes to σ_cr agree,
(e) end restraint changes the effective length, (f) a short column that yields
before it buckles is flagged (never a silent over-prediction), (g) is
reproducible, (h) rejects invalid inputs.

Golden column — 100×100 mm solid steel, pinned–pinned, L = 3000 mm:
    A   = 100·100            = 10 000 mm²
    I   = 100·100³/12        = 8 333 333.33 mm⁴
    L_e = K·L = 1.0·3000     = 3000 mm
    r   = √(I/A) = √833.333   = 28.8675 mm
    λ   = L_e/r = 3000/28.8675 = 103.923      (λ² = 10 800 exactly)
    P_cr = π²·E·I/L_e² = π²·200·8 333 333.33 / 3000²  = 1827.70 kN
    σ_cr = P_cr/A = 1827.70×10³/10 000                = 182.77 MPa
    cross-check σ_cr = π²·E/λ² = π²·200 000/10 800     = 182.77 MPa ✓
With f_y = 275 MPa: σ_cr 182.77 ≤ 275 ⇒ slender, elastic (Euler) buckling governs.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {
    "E": 200.0,
    "I": 8_333_333.333,
    "A": 10_000.0,
    "L": 3000.0,
    "end_condition": "pinned_pinned",
    "yield_strength": 275.0,
}

EXPECTED_P_CR = 1827.70   # kN
EXPECTED_SIGMA = 182.77   # MPa
EXPECTED_LAMBDA = 103.923
EXPECTED_R = 28.8675      # mm


def _result(inputs=None):
    module = registry.get("struct.column_buckling")
    assert module is not None, "struct.column_buckling should be registered"
    return module.run(inputs or INPUTS, standard_citation="BS EN 1993-1-1:2005, §6.3")


def test_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["P_cr"], EXPECTED_P_CR, abs_tol=0.1)
    assert math.isclose(vals["sigma_cr"], EXPECTED_SIGMA, abs_tol=0.05)
    assert math.isclose(vals["lambda"], EXPECTED_LAMBDA, abs_tol=0.01)
    assert math.isclose(vals["L_e"], 3000.0, abs_tol=0.01)
    assert math.isclose(vals["r"], EXPECTED_R, abs_tol=0.001)
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 6, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")


def test_two_routes_to_stress_agree():
    """P_cr/A and π²E/λ² must reconcile — the engine cross-checks itself."""
    out = _result()
    sigma_steps = [s for s in out["steps"] if s["formula_id"] == "critical_stress"]
    assert len(sigma_steps) == 2
    assert math.isclose(sigma_steps[0]["value"], sigma_steps[1]["value"], abs_tol=0.05)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["critical_stress_consistent"] is True
    assert checks["euler_elastic_valid"] is True


def test_end_condition_changes_effective_length():
    """A fixed–free (cantilever) column has K = 2.0 → quarter the Euler load."""
    out = _result({**INPUTS, "end_condition": "fixed_free"})
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["L_e"], 6000.0, abs_tol=0.01)
    # L_e doubles ⇒ P_cr falls to a quarter: 1827.70 / 4 = 456.93 kN
    assert math.isclose(vals["P_cr"], 456.93, abs_tol=0.1)


def test_short_column_is_flagged():
    """A stocky column whose σ_cr exceeds f_y yields before it buckles — this must
    be flagged as an anomaly, never reported as an attainable Euler capacity."""
    out = _result({**INPUTS, "L": 800.0})  # λ ≈ 27.7 → σ_cr ≈ 2570 MPa ≫ 275
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["euler_elastic_valid"] is False
    assert out["status"] == "anomaly"
    assert any("yield" in lim.lower() or "squash" in lim.lower() for lim in out["limitations"])


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_invalid_inputs():
    module = registry.get("struct.column_buckling")
    bad = module.run({"E": -1.0, "I": 8_333_333.333, "A": 10_000.0, "L": 3000.0})
    assert bad["status"] == "validation_error"
