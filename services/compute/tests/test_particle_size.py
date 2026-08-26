"""Golden test for geotech.particle_size (sieve analysis / PSD).

Verifies the module: (a) is registered, (b) recovers D10/D30/D60 and the grading
coefficients Cu/Cc from a hand-checkable sieve stack, (c) returns a Worked
Calculation trace and a grading curve, (d) classifies the soil correctly,
(e) is reproducible, (f) rejects invalid inputs.

The retained masses (total 500 g) are chosen so the percent-passing curve hits
exactly 60 % at 2.0 mm, 30 % at 0.6 mm and 10 % at 0.15 mm:

    sieve  ret  cum   passing = 100(500−cum)/500
    10.0    40   40    92
     6.3    35   75    85
     3.35   75  150    70
     2.0    50  200    60   ← D60 = 2.0 mm
     1.18   60  260    48
     0.6    90  350    30   ← D30 = 0.6 mm
     0.3    60  410    18
     0.15   40  450    10   ← D10 = 0.15 mm
     0.063  30  480     4   (fines)
     pan    20  500     0

so Cu = D60/D10 = 2.0/0.15 = 13.33, Cc = D30²/(D10·D60) = 0.36/0.30 = 1.20 —
clean (<5 % fines), sand-dominant (56 %), well-graded → SW. All by hand.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {
    "sieves": [
        {"size_mm": 10.0, "mass_retained_g": 40.0},
        {"size_mm": 6.3, "mass_retained_g": 35.0},
        {"size_mm": 3.35, "mass_retained_g": 75.0},
        {"size_mm": 2.0, "mass_retained_g": 50.0},
        {"size_mm": 1.18, "mass_retained_g": 60.0},
        {"size_mm": 0.6, "mass_retained_g": 90.0},
        {"size_mm": 0.3, "mass_retained_g": 60.0},
        {"size_mm": 0.15, "mass_retained_g": 40.0},
        {"size_mm": 0.063, "mass_retained_g": 30.0},
    ],
    "pan_mass_g": 20.0,
}

EXPECTED_D10 = 0.15
EXPECTED_D30 = 0.60
EXPECTED_D60 = 2.00
EXPECTED_CU = 13.33
EXPECTED_CC = 1.20


def _result():
    module = registry.get("geotech.particle_size")
    assert module is not None, "geotech.particle_size should be registered"
    return module.run(INPUTS, standard_citation="BS 1377-2:1990, cl. 9")


def test_psd_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["D10"], EXPECTED_D10, abs_tol=1e-4)
    assert math.isclose(vals["D30"], EXPECTED_D30, abs_tol=1e-4)
    assert math.isclose(vals["D60"], EXPECTED_D60, abs_tol=1e-4)
    assert math.isclose(vals["Cu"], EXPECTED_CU, abs_tol=0.02)
    assert math.isclose(vals["Cc"], EXPECTED_CC, abs_tol=0.02)
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 6, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    plot = out["plots"][0]
    assert plot["kind"] == "grading_curve"
    assert len(plot["points"]) == 9  # nine sieves (pan is not a plotted point)
    # Points ascend by size for a left→right semi-log plot.
    sizes = [pt["size"] for pt in plot["points"]]
    assert sizes == sorted(sizes)
    assert math.isclose(plot["d_values"]["d60"], EXPECTED_D60, abs_tol=1e-4)


def test_fractions_and_classification():
    out = _result()
    params = {p["symbol"]: p["value"] for p in out["parameters"]}
    # gravel 40, sand 56, fines 4 → clean, sand-dominant, well-graded.
    assert params["F_{gravel}"] == "40.0"
    assert params["F_{sand}"] == "56.0"
    assert params["F_{fines}"] == "4.0"
    assert params["USCS"].startswith("SW")
    plot = out["plots"][0]
    assert plot["fractions"] == {"gravel": 40.0, "sand": 56.0, "fines": 4.0}


def test_checks_pass():
    out = _result()
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["total_mass_positive"] is True
    assert checks["passing_monotonic"] is True
    assert checks["d_values_within_range"] is True
    assert checks["cu_ge_one"] is True
    assert checks["cc_positive"] is True
    assert checks["fractions_sum"] is True


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_invalid_inputs():
    module = registry.get("geotech.particle_size")
    bad = module.run({"sieves": [
        {"size_mm": 2.0, "mass_retained_g": 50.0},
        {"size_mm": 0.6, "mass_retained_g": 90.0},
    ]})  # min_length=3 → validation error
    assert bad["status"] == "validation_error"
