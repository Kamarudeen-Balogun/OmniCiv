"""Golden tests for transport.pavement_flexible (AASHTO 1993).

The worked road (W18 = 2,353,845 ESALs from the traffic lesson, CBR 7.5%,
R = 90%, S0 = 0.45, p0 = 4.2, pt = 2.5), all by hand:

    M_r = 10 × 7.5 = 75 MPa = 75 × 145.038 = 10,878 psi
    Z_R = −1.282 (R = 90%), ΔPSI = 4.2 − 2.5 = 1.7, log₁₀(W18) = 6.372
    AASHTO 1993 equation, solved by bisection: SN_req = 3.47
      (check: RHS at SN = 3.47 is 6.372 = log₁₀(W18))
    SN_prov = 0.44×(100/25.4) + 0.14×(175/25.4)×1.0 + 0.11×(200/25.4)×1.0
            = 1.73 + 0.96 + 0.87 = 3.56
    margin = 3.56 − 3.47 = 0.09, U = 3.47/3.56 = 0.974

The hand example's SN_req = 3.40 was a nomograph reading — the equation
gives 3.47. Its section also used rounded inches (100 mm ≈ 4 in); the
engine converts exactly (100 mm = 3.94 in), so the hand example's 150 mm
base would provide only SN = 3.43 and FAIL against 3.47 — the engine
example thickens the base to 175 mm, which passes with 0.09 to spare.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

BASE = {
    "W18": 2353845.0,
    "CBR": 7.5,
    "a1": 0.44,
    "D1_mm": 100.0,
    "a2": 0.14,
    "D2_mm": 175.0,
    "m2": 1.0,
    "a3": 0.11,
    "D3_mm": 200.0,
    "m3": 1.0,
}

CITATION = "AASHTO 1993 Guide for Design of Pavement Structures"


def _result(inputs, citation=CITATION):
    module = registry.get("transport.pavement_flexible")
    assert module is not None, "transport.pavement_flexible should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_road_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["Mr"], 75.0, abs_tol=0.05)
    assert math.isclose(vals["Mr_psi"], 10878.0, abs_tol=1.0)
    assert math.isclose(vals["SN_req"], 3.47, abs_tol=0.01)
    assert math.isclose(vals["SN_prov"], 3.56, abs_tol=0.01)
    assert math.isclose(vals["margin"], 0.09, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 0.974, abs_tol=0.002)
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("transport.pavement_flexible").output_keys
    # Every step cites AASHTO 1993 — never DMRB or a Eurocode.
    assert all("AASHTO 1993" in s["citation"] for s in out["steps"])
    assert all("DMRB" not in a for a in out["assumptions"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["provided_adequate"] is True


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 5, "Mr, SN_req solve, SN1, SN2+SN3, provided + margin"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "transport.pavement_flexible"
    assert out["provenance"]["module_version"] == "0.1.0"
    # The solve step verifies itself by substitution.
    solve_step = out["steps"][1]
    assert math.isclose(solve_step["value"], 3.47, abs_tol=0.01)
    assert "6.372" in solve_step["substituted"]
    # The layer steps carry the inch conversions.
    assert "4.00" in out["steps"][2]["substituted"] or "3.94" in out["steps"][2]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_thinner_base_fails_honestly():
    """Base 100 mm instead of 175 mm: SN_prov = 1.73 + 0.55 + 0.87 = 3.15
    against SN_req 3.47 — anomaly WITH results, so the engineer can see
    the shortfall (margin −0.32, U 1.102)."""
    out = _result({**BASE, "D2_mm": 100.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["SN_prov"], 3.15, abs_tol=0.01)
    assert math.isclose(vals["margin"], -0.32, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 1.102, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["provided_adequate"] is False


def test_no_subbase_path():
    """No subbase (D3 omitted): SN_prov = 1.73 + 0.96 = 2.70 — the
    granular step covers the base alone and the section fails, honestly."""
    inputs = {k: v for k, v in BASE.items() if k not in ("a3", "D3_mm", "m3")}
    out = _result(inputs)
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["SN_prov"], 2.70, abs_tol=0.01)
    assert len(out["steps"]) == 5, "Mr, SN_req solve, SN1, base, provided + margin"
    assert out["steps"][3]["label"] == "Structural number of the base"


def test_hand_example_base_would_fail():
    """The hand example's 150 mm base, converted exactly (150 mm = 5.91 in,
    not 6 in): SN_prov = 1.73 + 0.83 + 0.87 = 3.43 against SN_req 3.47 —
    the rounded-inch arithmetic hid a real shortfall. The engine catches
    it; the golden's 175 mm base is the fix."""
    out = _result({**BASE, "D2_mm": 150.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["SN_prov"], 3.43, abs_tol=0.01)
    assert math.isclose(vals["margin"], -0.04, abs_tol=0.01)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["provided_adequate"] is False


def test_higher_reliability_raises_required_sn():
    """R = 95% (Z_R = −1.645) needs more structure than R = 90%:
    SN_req = 3.69 against the same section — it no longer passes."""
    out = _result({**BASE, "reliability": 95.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["SN_req"], 3.69, abs_tol=0.02)
    assert math.isclose(vals["SN_prov"], 3.56, abs_tol=0.01)


def test_rejects_invalid_inputs():
    module = registry.get("transport.pavement_flexible")
    # Terminal serviceability at or above the initial one (ΔPSI ≤ 0).
    bad = module.run({**BASE, "pt": 4.2})
    assert bad["status"] == "validation_error"
    # A DMRB code is not implemented — the schema refuses it.
    bad = module.run({**BASE, "code": "DMRB"})
    assert bad["status"] == "validation_error"
    # Negative traffic.
    bad = module.run({**BASE, "W18": -100.0})
    assert bad["status"] == "validation_error"


def test_plot_layer_stack():
    out = _result(BASE)
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["kind"] == "pavement_layers"
    assert [l["thickness_mm"] for l in plot["layers"]] == [100.0, 175.0, 200.0]
    assert [l["sn"] for l in plot["layers"]] == [1.73, 0.96, 0.87]
    assert math.isclose(sum(l["sn"] for l in plot["layers"]), plot["sn_prov"], abs_tol=0.01)
    assert math.isclose(plot["sn_req"], 3.47, abs_tol=0.01)
    assert math.isclose(plot["sn_prov"], 3.56, abs_tol=0.01)
    assert math.isclose(plot["margin"], 0.09, abs_tol=0.01)
