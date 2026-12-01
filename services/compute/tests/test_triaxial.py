"""Golden test for geotech.triaxial (CU with pore pressure, v0.2.0).

Verifies the module: (a) is registered, (b) reduces RAW bench readings to BOTH
effective (φ′/c′) and total (φ_cu/c_cu) Mohr-Coulomb parameters matching a hand
calculation, (c) returns a full Worked Calculation trace with given→derived
nomenclature, (d) is reproducible, (e) rejects invalid input. Every module must
ship a test like this against a known worked example.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

# Raw readings: 50 mm × 100 mm specimens, proving-ring 2.5 N/div.
#   Test 1: σ₃=160 kPa, R=180 div, ΔL=5 mm, u=60 kPa
#   Test 2: σ₃=300 kPa, R=305 div, ΔL=8 mm, u=100 kPa
INPUTS = {
    "initial_diameter": 50.0,
    "initial_length": 100.0,
    "proving_ring": 2.5,
    "specimens": [
        {"cell_pressure": 160, "ring_reading": 180, "axial_deformation": 5, "pore_pressure": 60},
        {"cell_pressure": 300, "ring_reading": 305, "axial_deformation": 8, "pore_pressure": 100},
    ],
}

# Hand calc (A₀ = π·50²/4 = 1963.50 mm²):
#   T1: εₐ=0.0500, A_c=2066.84, P=450.0 N, q=217.72, σ₁=377.72;
#       total (s,t)=(268.86,108.86); effective σ₃′=100, σ₁′=317.72 → (s′,t)=(208.86,108.86)
#   T2: εₐ=0.0800, A_c=2134.23, P=762.5 N, q=357.27, σ₁=657.27;
#       total (s,t)=(478.64,178.64); effective σ₃′=200, σ₁′=557.27 → (s′,t)=(378.64,178.64)
#   Effective fit: slope 0.41098, a 23.024 → φ′=24.27°, c′=25.26 kPa
#   Total     fit: slope 0.33261, a 19.435 → φ_cu=19.43°, c_cu=20.61 kPa
EXPECTED = {"phi_prime": 24.27, "c_prime": 25.26, "phi_cu": 19.43, "c_cu": 20.61}


def _result():
    module = registry.get("geotech.triaxial")
    assert module is not None, "geotech.triaxial should be registered"
    return module.run(INPUTS, standard_citation="BS 1377-8, cl. 4.2")


def test_triaxial_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["phi_prime"], EXPECTED["phi_prime"], abs_tol=0.1)
    assert math.isclose(vals["c_prime"], EXPECTED["c_prime"], abs_tol=0.2)
    assert math.isclose(vals["phi_cu"], EXPECTED["phi_cu"], abs_tol=0.1)
    assert math.isclose(vals["c_cu"], EXPECTED["c_cu"], abs_tol=0.2)
    assert out["status"] == "ok"
    # Effective friction must exceed total (positive failure pore pressure).
    assert vals["phi_prime"] > vals["phi_cu"]


def test_worked_calculation_present():
    out = _result()
    # A₀ + 6 derivation steps per specimen + 2×(fit + φ + c) = 19 steps.
    assert len(out["steps"]) >= 12, "must expose a full step-by-step Worked Calculation"
    assert all("expression" in s and "formula_id" in s for s in out["steps"])
    # Raw readings are `given`, every intermediate is `derived`.
    roles = {p["role"] for p in out["parameters"]}
    assert {"given", "derived"} <= roles
    givens = {p["symbol"] for p in out["parameters"] if p["role"] == "given"}
    assert {"R", "u", r"\Delta L"} <= givens, "raw bench readings must be declared as given"
    # Provenance makes it reproducible/traceable.
    assert out["provenance"]["input_hash"].startswith("sha256:")


def test_reduction_intermediates_exposed():
    """The area correction, deviator force and effective stresses must each
    surface as their own worked step — the reduction is the point of the module."""
    out = _result()
    formula_ids = {s["formula_id"] for s in out["steps"]}
    assert {
        "specimen_initial_area",
        "axial_strain",
        "corrected_area",
        "deviator_force_proving_ring",
        "deviator_stress",
        "major_principal_stress",
        "effective_stress",
        "mohr_coulomb_shear",
    } <= formula_ids


def test_dual_envelope_plot():
    out = _result()
    plot = out["plots"][0]
    assert plot["kind"] == "mohr_circles"
    assert len(plot["circles"]) == 2 and len(plot["total_circles"]) == 2
    # Primary layer is effective; the two envelopes carry distinct φ.
    assert plot["phi"] != plot["phi_total"]


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_dilatant_clay_negative_pore_pressure_is_not_an_anomaly():
    """WT-09: φ′=25°, c′=0, specimens (σ₃, u_f) = (100,−10), (200,−40), (300,−90) kPa
    built from the effective envelope (σ′₁ = Nφ·σ′₃, Nφ = tan²(57.5°) = 2.464).
    Fitted φ_cu = 30.42° exceeds φ′ — the correct, expected result for a dilatant
    clay with negative failure pore pressure — and the fitted c_cu = −14.07 kPa
    is likewise legitimate. The module must NOT return anomaly."""
    module = registry.get("geotech.triaxial")
    out = module.run(
        {
            "initial_diameter": 38.0,
            "initial_length": 76.0,
            "proving_ring": 1.0,
            "specimens": [
                {"cell_pressure": 100, "ring_reading": 182.63, "axial_deformation": 0, "pore_pressure": -10},
                {"cell_pressure": 200, "ring_reading": 398.46, "axial_deformation": 0, "pore_pressure": -40},
                {"cell_pressure": 300, "ring_reading": 647.50, "axial_deformation": 0, "pore_pressure": -90},
            ],
        },
        standard_citation="BS 1377-8, cl. 4.2",
    )
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["phi_prime"], 25.00, abs_tol=0.1)
    assert math.isclose(vals["phi_cu"], 30.42, abs_tol=0.1)
    assert math.isclose(vals["c_cu"], -14.07, abs_tol=0.2)
    assert out["status"] == "ok"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["effective_ge_total_phi"] is True
    assert checks["c_cu_non_negative"] is True
    note = next(s for s in out["steps"] if s["label"] == "Total (CU) friction angle").get("note") or ""
    assert "consistent with negative failure pore pressure (dilatant behaviour)" in note


def test_positive_pore_pressure_phi_cu_above_phi_prime_still_flags():
    """The same envelope shape with non-negative failure pore pressures that
    fall with confining pressure (u = 90, 40, 10 kPa) still gives φ_cu > φ′ —
    and there it IS a data error, so the module must still flag anomaly."""
    module = registry.get("geotech.triaxial")
    out = module.run(
        {
            "initial_diameter": 38.0,
            "initial_length": 76.0,
            "proving_ring": 1.0,
            "specimens": [
                {"cell_pressure": 100, "ring_reading": 16.60, "axial_deformation": 0, "pore_pressure": 90},
                {"cell_pressure": 200, "ring_reading": 265.64, "axial_deformation": 0, "pore_pressure": 40},
                {"cell_pressure": 300, "ring_reading": 481.47, "axial_deformation": 0, "pore_pressure": 10},
            ],
        },
        standard_citation="BS 1377-8, cl. 4.2",
    )
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert vals["phi_cu"] > vals["phi_prime"]
    assert out["status"] == "anomaly"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["effective_ge_total_phi"] is False


def test_rejects_invalid_inputs():
    module = registry.get("geotech.triaxial")
    bad = module.run({"initial_diameter": 50, "initial_length": 100, "proving_ring": 2.5, "specimens": []})
    assert bad["status"] == "validation_error"
    # Axial deformation must stay below the specimen length.
    bad2 = module.run(
        {
            "initial_diameter": 50,
            "initial_length": 100,
            "proving_ring": 2.5,
            "specimens": [
                {"cell_pressure": 160, "ring_reading": 180, "axial_deformation": 120, "pore_pressure": 60},
                {"cell_pressure": 300, "ring_reading": 305, "axial_deformation": 8, "pore_pressure": 100},
            ],
        }
    )
    assert bad2["status"] == "validation_error"
