"""Golden tests for transport.pavement_rigid (Westergaard load stresses,
AASHTO 1993 rigid design background).

The worked road — the same 200 mm slab as the hand example, but now l and
b are COMPUTED, not given (E = 30,000 MPa, h = 200 mm, k = 0.05 MPa/mm,
μ = 0.15, P = 50 kN, a = 150 mm, f_r = 4.5 MPa), all by hand:

    l = [E·h³ / (12·(1−μ²)·k)]^¼
      = [30,000 × 200³ ÷ (12 × 0.9775 × 0.05)]^¼
      = [2.4×10¹¹ ÷ 0.5865]^¼ = 799.81 mm
    b = √(1.6a² + h²) − 0.675h        (a = 150 < 1.724h = 344.8)
      = √(36,000 + 40,000) − 135 = 275.68 − 135 = 140.68 mm
    4·log₁₀(l/b) = 4·log₁₀(799.81 ÷ 140.68) = 4 × 0.7547 = 3.019
    σ_i = 0.316 × 50,000 ÷ 200² × (3.019 + 1.069) = 0.395 × 4.088 = 1.615 MPa
    σ_e = 0.572 × 50,000 ÷ 200² × (3.019 + 0.359) = 0.715 × 3.378 = 2.415 MPa
    σ_c = 3 × 50,000 ÷ 200² × [1 − (150√2 ÷ 799.81)^0.6]
        = 3.75 × (1 − 0.4509) = 2.059 MPa
    SR_i = 0.359, SR_e = 0.537, SR_c = 0.458 — edge governs, U = 0.537

Against the hand example (l = 900, b = 150 given, σ_i = 1.65 MPa): the
engine's computed l = 799.81 mm and b = 140.68 mm land within 3% of the
hand σ_i (1.615 vs 1.65) — the hand values were rounded givens, the
engine derives them. The edge stress (2.415 MPa) is the governing one,
and its ratio 0.537 is above the 0.45 fatigue threshold — a finite
fatigue life at the edge, reported as a limitation, not a failure.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

BASE = {
    "E": 30000.0,
    "h": 200.0,
    "k": 0.05,
    "mu": 0.15,
    "P": 50.0,
    "a": 150.0,
    "f_r": 4.5,
}

CITATION = "AASHTO 1993 Guide for Design of Pavement Structures"


def _result(inputs, citation=CITATION):
    module = registry.get("transport.pavement_rigid")
    assert module is not None, "transport.pavement_rigid should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_road_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["l"], 799.81, abs_tol=0.05)
    assert math.isclose(vals["b"], 140.68, abs_tol=0.05)
    assert math.isclose(vals["sigma_i"], 1.615, abs_tol=0.005)
    assert math.isclose(vals["sigma_e"], 2.415, abs_tol=0.005)
    assert math.isclose(vals["sigma_c"], 2.059, abs_tol=0.005)
    assert math.isclose(vals["sigma_max"], 2.415, abs_tol=0.005)
    assert math.isclose(vals["SR_i"], 0.359, abs_tol=0.002)
    assert math.isclose(vals["SR_e"], 0.537, abs_tol=0.002)
    assert math.isclose(vals["SR_c"], 0.458, abs_tol=0.002)
    assert math.isclose(vals["utilisation"], 0.537, abs_tol=0.002)
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("transport.pavement_rigid").output_keys
    # Every step cites AASHTO 1993 — never DMRB or PCA.
    assert all("AASHTO 1993" in s["citation"] for s in out["steps"])
    assert all("DMRB" not in a for a in out["assumptions"])
    assert all("PCA" not in a for a in out["assumptions"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["stress_below_strength"] is True
    assert checks["geometry_valid"] is True
    # Edge + corner ratios above 0.45 → finite-fatigue-life limitation, not a failure.
    assert any("finite fatigue life" in lim for lim in out["limitations"])
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 6, "l, b, interior, edge, corner, ratios"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "transport.pavement_rigid"
    assert out["provenance"]["module_version"] == "0.1.0"
    # l is computed in the trace, never taken as a given.
    assert "799.81" in out["steps"][0]["substituted"]
    assert "140.68" in out["steps"][1]["substituted"]
    # The interior step shows the log term.
    assert "3.019" in out["steps"][2]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_wide_contact_uses_b_equals_a():
    """a = 400 mm ≥ 1.724h = 344.8 mm: b = a = 400 mm; l/b = 2.00, so the
    log term shrinks and every stress drops (σ_i 0.898, σ_e 1.117,
    σ_c 0.704 MPa)."""
    out = _result({**BASE, "a": 400.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["b"], 400.0, abs_tol=0.01)
    assert math.isclose(vals["sigma_i"], 0.898, abs_tol=0.005)
    assert math.isclose(vals["sigma_e"], 1.117, abs_tol=0.005)
    assert math.isclose(vals["sigma_c"], 0.704, abs_tol=0.005)
    # All ratios below 0.45 — no finite-fatigue-life limitation at all.
    assert not any("finite fatigue life" in lim for lim in out["limitations"])


def test_thicker_slab_cuts_stress():
    """h = 250 mm: l = 945.51 mm, σ_i 1.093, σ_e 1.654, σ_c 1.421 MPa —
    stress falls roughly with the square of the thickness."""
    out = _result({**BASE, "h": 250.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["l"], 945.51, abs_tol=0.05)
    assert math.isclose(vals["sigma_i"], 1.093, abs_tol=0.005)
    assert math.isclose(vals["sigma_e"], 1.654, abs_tol=0.005)
    assert math.isclose(vals["sigma_c"], 1.421, abs_tol=0.005)
    assert math.isclose(vals["utilisation"], 0.368, abs_tol=0.002)


def test_thin_slab_heavy_load_fails_honestly():
    """h = 150 mm under P = 80 kN: σ_e = 6.109 MPa exceeds f_r = 4.5 MPa —
    anomaly WITH results, so the engineer can see which position broke it."""
    out = _result({**BASE, "h": 150.0, "P": 80.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["l"], 644.59, abs_tol=0.05)
    assert math.isclose(vals["sigma_i"], 4.173, abs_tol=0.005)
    assert math.isclose(vals["sigma_e"], 6.109, abs_tol=0.005)
    assert math.isclose(vals["sigma_c"], 5.191, abs_tol=0.005)
    assert math.isclose(vals["utilisation"], 1.358, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["stress_below_strength"] is False


def test_rejects_invalid_inputs():
    module = registry.get("transport.pavement_rigid")
    # Negative slab thickness.
    bad = module.run({**BASE, "h": -200.0})
    assert bad["status"] == "validation_error"
    # Poisson's ratio at the 0.5 limit.
    bad = module.run({**BASE, "mu": 0.5})
    assert bad["status"] == "validation_error"
    # A DMRB code is not implemented — the schema refuses it.
    bad = module.run({**BASE, "code": "DMRB"})
    assert bad["status"] == "validation_error"
    # A PCA code is not implemented either.
    bad = module.run({**BASE, "code": "PCA"})
    assert bad["status"] == "validation_error"


def test_plot_slab_positions():
    out = _result(BASE)
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["kind"] == "rigid_slab"
    assert math.isclose(plot["l_mm"], 799.81, abs_tol=0.05)
    assert math.isclose(plot["b_mm"], 140.68, abs_tol=0.05)
    assert math.isclose(plot["sigma_e"], 2.415, abs_tol=0.005)
    assert plot["governing"] == "edge"
    assert math.isclose(plot["sigma_max"], plot["sigma_e"], abs_tol=0.005)
    assert math.isclose(plot["sr_e"], 0.537, abs_tol=0.005)
    assert plot["f_r"] == 4.5
