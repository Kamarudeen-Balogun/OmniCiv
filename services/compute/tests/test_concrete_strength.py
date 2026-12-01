"""Golden test for mat.concrete_strength (concrete compressive strength).

Verifies the module: (a) is registered, (b) reduces raw failure loads to
strengths, (c) forms the mean, standard deviation and characteristic strength,
(d) applies the BS EN 206 conformity criteria, (e) returns a Worked Calculation
trace, (f) is reproducible, (g) rejects invalid inputs.

Three 150 mm cubes (A = d² = 22 500 mm²). Loads are chosen so the reduced
strengths are exactly 30 / 33 / 36 MPa, verifiable by hand:

    P = 675.0 / 742.5 / 810.0 kN   →   f_c = P·10³/A = 30 / 33 / 36 MPa
    mean  f_cm = (30+33+36)/3 = 33.0 MPa
    s     = √[((−3)²+0²+3²)/2] = √9 = 3.0 MPa
    f_ck  = f_cm − 1.64·s = 33 − 4.92 = 28.08 MPa

Specified f_ck = 25 MPa (n<15 ⇒ Δ = 4):
    crit 1  f_cm 33 ≥ 25+4 = 29  ✓
    crit 2  f_ci,min 30 ≥ 25−4 = 21  ✓   ⇒ conforms.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {
    "specimen": "cube_150",
    "specimens": [
        {"failure_load": 675.0},
        {"failure_load": 742.5},
        {"failure_load": 810.0},
    ],
    "specified_strength": 25.0,
    "fractile_k": 1.64,
}

EXPECTED_FCM = 33.0
EXPECTED_S = 3.0
EXPECTED_FCK = 28.08


def _result():
    module = registry.get("mat.concrete_strength")
    assert module is not None, "mat.concrete_strength should be registered"
    return module.run(INPUTS, standard_citation="BS EN 12390-3:2019")


def test_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["f_cm"], EXPECTED_FCM, abs_tol=0.01)
    assert math.isclose(vals["s"], EXPECTED_S, abs_tol=0.001)
    assert math.isclose(vals["f_ck_est"], EXPECTED_FCK, abs_tol=0.01)
    assert math.isclose(vals["f_ci_min"], 30.0, abs_tol=0.01)
    assert out["status"] == "ok"


def test_raw_loads_reduced_to_strengths():
    """The engine — not the operator — turns loads into strengths."""
    out = _result()
    area = next(s for s in out["steps"] if s["formula_id"] == "specimen_area")
    assert math.isclose(area["value"], 22500.0, abs_tol=1e-6)
    fc_steps = [s for s in out["steps"] if s["formula_id"] == "compressive_strength"]
    assert len(fc_steps) == 3
    assert math.isclose(fc_steps[0]["value"], 30.0, abs_tol=1e-6)
    assert math.isclose(fc_steps[1]["value"], 33.0, abs_tol=1e-6)
    assert math.isclose(fc_steps[2]["value"], 36.0, abs_tol=1e-6)


def test_en206_conformity_passes():
    out = _result()
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["en206_conformity"] is True
    # Both conformity steps present.
    ids = {s["formula_id"] for s in out["steps"]}
    assert "en206_criterion_mean" in ids
    assert "en206_criterion_individual" in ids


def test_en206_criterion1_judged_per_group_of_three():
    """EN 206 criterion 1 is judged on each consecutive group of 3 (initial
    production), worst group governs — not the whole-sample mean.
    f_ck=30, strengths [31,31,31,40,40,40]: whole-sample mean 35.5 ≥ 34 would
    pass, but the first group of 3 has mean 31 < 34, so it does NOT conform."""
    module = registry.get("mat.concrete_strength")
    loads = [697.5, 697.5, 697.5, 900.0, 900.0, 900.0]  # 31/31/31/40/40/40 MPa on 150 mm cubes
    out = module.run({"specimen": "cube_150",
                      "specimens": [{"failure_load": p} for p in loads],
                      "specified_strength": 30.0})
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["en206_conformity"] is False
    assert out["status"] == "anomaly"
    crit1 = next(s for s in out["steps"] if s["formula_id"] == "en206_criterion_mean")
    assert "group of 3 consecutive" in crit1["label"]
    assert "worst group (results 1–3): mean 31.00" in crit1["substituted"]


def test_conformity_fails_when_underspecified():
    """A class the concrete can't meet must be flagged, not massaged."""
    module = registry.get("mat.concrete_strength")
    out = module.run({**INPUTS, "specified_strength": 32.0})
    # crit 1: f_cm 33 ≥ 32+4 = 36 → FAIL.
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["en206_conformity"] is False
    assert out["status"] == "anomaly"


def test_cylinder_area():
    module = registry.get("mat.concrete_strength")
    out = module.run({"specimen": "cylinder_150x300", "specimens": [{"failure_load": 500.0}, {"failure_load": 520.0}]})
    area = next(s for s in out["steps"] if s["formula_id"] == "specimen_area")
    assert math.isclose(area["value"], math.pi * 150.0 * 150.0 / 4.0, rel_tol=1e-4)


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 6, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    plot = out["plots"][0]
    assert plot["kind"] == "concrete_strength"
    assert len(plot["bars"]) == 3
    assert math.isclose(plot["mean"], 33.0, abs_tol=0.01)
    assert math.isclose(plot["characteristic"], 28.08, abs_tol=0.01)


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_invalid_inputs():
    module = registry.get("mat.concrete_strength")
    bad = module.run({"specimen": "cube_150", "specimens": []})  # min_length=1 → validation error
    assert bad["status"] == "validation_error"
