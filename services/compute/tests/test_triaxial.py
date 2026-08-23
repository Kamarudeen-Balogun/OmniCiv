"""Golden test for geotech.triaxial.

Verifies the module: (a) is registered, (b) computes φ′/c′ close to a hand
calculation, (c) returns a Worked Calculation trace, (d) is reproducible.
Every module must ship a test like this against a known worked example.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {
    "tests": [
        {"sigma3": {"value": 100, "unit": "kPa"}, "sigma1_failure": {"value": 320, "unit": "kPa"}},
        {"sigma3": {"value": 200, "unit": "kPa"}, "sigma1_failure": {"value": 560, "unit": "kPa"}},
    ],
    "drained": True,
}

# Hand calc: s/t points (210,110) & (380,180) → slope 0.4118, intercept 23.5294
#   φ′ = arcsin(0.4118) ≈ 24.32°,  c′ = 23.5294/cos(24.32°) ≈ 25.82 kPa
EXPECTED_PHI = 24.32
EXPECTED_C = 25.82


def _result():
    module = registry.get("geotech.triaxial")
    assert module is not None, "geotech.triaxial should be registered"
    return module.run(INPUTS, standard_citation="BS 1377-8, cl. 4.2")


def test_triaxial_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["phi_prime"], EXPECTED_PHI, abs_tol=0.1)
    assert math.isclose(vals["c_prime"], EXPECTED_C, abs_tol=0.2)
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 4, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    # Provenance makes it reproducible/traceable.
    assert out["provenance"]["input_hash"].startswith("sha256:")


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_invalid_inputs():
    module = registry.get("geotech.triaxial")
    bad = module.run({"tests": []})  # min_length=2 → validation error
    assert bad["status"] == "validation_error"
