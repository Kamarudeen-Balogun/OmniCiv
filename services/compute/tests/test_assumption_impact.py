"""Assumption-impact checking (POST /assumption-impact/{module_key}).

The engine states assumptions and verifies some with boolean checks; this
feature re-runs a module with one assumption relaxed (a single governing
input, bisected until the verifying check flips) and reports the boundary,
the percentage headroom, and the headline result at the last passing run.

Pattern case — struct.rc_beam_flexure, BS 8110 (all by hand):
    b = 300 mm, d = 450 mm, A_s = 1470 mm², f_cu = 30 MPa, f_y = 460 MPa
    f_yd = 460/1.05 = 438.095 MPa; σ = 0.67·30/1.5 = 13.4 MPa over 0.9x
    M_Rd = 238.216 kN·m, x = 177.999 mm, x/d = 0.3956
    ε_s = 0.0035·(450 − 178)/178 = 0.00535 vs ε_yd = 438.095/200000 = 0.00219
    Ductility boundary (x/d = 0.5): x = 225 mm, a = 202.5 mm,
        A_s = 13.4·300·202.5/438.095 = 1858.2 mm² (+26.4%)
    Yield-break boundary (ε_s = ε_yd): (d − x)/x = 0.00219/0.0035 → x = 276.8 mm,
        a = 249.1 mm, A_s = 13.4·300·249.1/438.095 = 2285.8 mm² (+55.5%)
    Past the ductility boundary the engine returns an anomaly with no
    results, so the yield-break headline is null — honestly, not invented.
"""
from __future__ import annotations

import math

from fastapi.testclient import TestClient

from omniciv_compute.core.assumption_impact import compute_impacts
from omniciv_compute.main import app

RC_BASE = {"code": "BS8110", "b": 300.0, "d": 450.0, "h": 500.0,
           "As": 1470.0, "fck": 30.0, "fyk": 460.0}
RC_CITATION = "BS 8110-1:1997, §3.4.4"
YIELD_ASSUMPTION = "tension steel has yielded at the ultimate limit state (verified)"

SECTION = {"D": 453.4, "bf": 189.9, "tf": 12.7, "tw": 8.5, "r": 10.2,
           "A": 8550.0, "Ix": 29380e4, "Iy": 1452e4, "Zx": 1296e3,
           "Sx": 1471e3, "ry": 41.2, "J": 37.1e4, "Cw": 0.705e12}


def _by_assumption(out, assumption):
    return next(i for i in out["impacts"] if i["assumption"] == assumption)


# ── (a) The RC beam flexure pattern, numbers exact ───────────────────────────

def test_rc_beam_baseline_numbers_unchanged():
    """The comparison runs must not change any golden result value."""
    from omniciv_compute.core import registry
    out = registry.get("struct.rc_beam_flexure").run(RC_BASE, standard_citation=RC_CITATION)
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["M_Rd"], 238.216, abs_tol=0.05)
    assert math.isclose(vals["x"], 177.999, abs_tol=0.05)
    assert math.isclose(vals["x_over_d"], 0.3956, abs_tol=0.001)


def test_rc_beam_yield_assumption_holds_with_both_boundaries():
    out = compute_impacts("struct.rc_beam_flexure", RC_BASE, RC_CITATION)
    assert out["module_key"] == "struct.rc_beam_flexure"
    assert out["module_version"] == "0.3.0"
    assert out["engine_version"] == "0.1.0"
    assert out["status"] == "ok"

    imp = _by_assumption(out, YIELD_ASSUMPTION)
    assert imp["check"] == "tension_steel_yields"
    assert imp["verdict"] == "holds"
    # ε_s 0.00535 vs ε_yd 0.00219, straight from the engine's check detail.
    assert "0.00535" in imp["detail"] and "0.00219" in imp["detail"]

    ductility, yield_break = imp["headroom"]
    assert ductility["label"] == "ductility boundary"
    assert ductility["param"] == "As" and ductility["unit"] == "mm²"
    assert math.isclose(ductility["boundary"], 1858.2, rel_tol=0.01)
    assert math.isclose(ductility["pct_change"], 26.4, rel_tol=0.01)
    # Headline at the last passing run: the capacity just inside ductility.
    assert ductility["headline"]["label"] == "M_{Rd}"
    assert math.isclose(ductility["headline"]["value"], 283.9, rel_tol=0.01)
    assert ductility["headline"]["unit"] == "kN·m"

    assert yield_break["label"] == "yield-break boundary"
    assert yield_break["param"] == "As" and yield_break["unit"] == "mm²"
    assert math.isclose(yield_break["boundary"], 2285.8, rel_tol=0.01)
    assert math.isclose(yield_break["pct_change"], 55.5, rel_tol=0.01)
    # The last run where the steel still yields is already over-reinforced,
    # so the engine returns an anomaly with no results: headline null,
    # never an invented capacity.
    assert yield_break["headline"] is None

    assert imp["impact_line"] == (
        "Tension steel has yielded — HOLDS (ε_s 0.00535 vs 0.00219 required). "
        "Headroom: steel could grow 26.4% before the section turns "
        "over-reinforced, steel could grow 55.5% before the steel stops "
        "yielding; past that point this calculation has no answer."
    )


# ── (b) Breaking baseline: the check already fails ───────────────────────────

def test_rc_beam_breaking_baseline_reports_breaks_without_results():
    from omniciv_compute.core import registry
    # A_s = 2500 mm²: ε_s = 0.00170 < ε_yd = 0.00219 — the steel never yields.
    baseline = registry.get("struct.rc_beam_flexure").run(
        {**RC_BASE, "As": 2500.0}, standard_citation=RC_CITATION)
    assert baseline["status"] == "anomaly"
    assert baseline["results"] == []

    out = compute_impacts("struct.rc_beam_flexure", {**RC_BASE, "As": 2500.0}, RC_CITATION)
    imp = _by_assumption(out, YIELD_ASSUMPTION)
    assert imp["verdict"] == "breaks"
    assert imp["check"] == "tension_steel_yields"
    assert imp["headroom"] == []
    assert "0.00170" in imp["detail"] and "0.00219" in imp["detail"]
    assert imp["impact_line"].startswith("Tension steel has yielded — BREAKS at the stated inputs")
    assert "no answer" in imp["impact_line"]


# ── (c) Not quantifiable ─────────────────────────────────────────────────────

def test_rc_beam_other_assumptions_are_not_quantifiable():
    out = compute_impacts("struct.rc_beam_flexure", RC_BASE, RC_CITATION)
    stress_block = _by_assumption(
        out, "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane")
    assert stress_block["verdict"] == "not_quantifiable"
    assert stress_block["check"] == ""
    assert stress_block["headroom"] == []
    assert stress_block["impact_line"] == (
        "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); "
        "plane sections remain plane — stated, not checked: no computable relaxation."
    )


def test_rc_beam_design_mode_yield_assumption_is_not_quantifiable():
    """In design mode A_s is solved for, so there is no governing input to
    vary — the yield assumption is stated, not checked."""
    out = compute_impacts("struct.rc_beam_flexure",
                          {"code": "BS8110", "solve_for": "steel", "b": 300.0, "d": 450.0,
                           "h": 500.0, "M_Ed": 238.216, "fck": 30.0, "fyk": 460.0}, RC_CITATION)
    imp = _by_assumption(out, YIELD_ASSUMPTION)
    assert imp["verdict"] == "not_quantifiable"


def test_module_with_no_declarations_returns_empty_impacts():
    out = compute_impacts("struct.beam_simply_supported",
                          {"span": {"value": 8, "unit": "m"}, "udl": {"value": 10, "unit": "kN/m"},
                           "point_loads": [], "distributed_loads": [], "applied_moments": []})
    assert out["status"] == "ok"
    assert out["impacts"] == []


# ── Rollout modules: footing bearing + steel LTB ─────────────────────────────

def test_pad_footing_bearing_boundary():
    # Check mode, B = L = 2850 mm: A = 8.1225 m², boundary N = 150·8.1225 = 1218.4 kN.
    out = compute_impacts("struct.pad_footing",
                          {"solve_for": "check", "N_Ed": 1200.0, "q_allow": 150.0,
                           "bc": 400.0, "d": 550.0, "h": 650.0, "B": 2850.0, "L": 2850.0,
                           "As_prov": 3000.0, "fck": 30.0, "fyk": 460.0})
    imp = _by_assumption(out, "uniform bearing pressure over the whole base (rigid footing)")
    assert imp["verdict"] == "holds"
    (headroom,) = imp["headroom"]
    assert headroom["param"] == "N_Ed" and headroom["unit"] == "kN"
    assert math.isclose(headroom["boundary"], 1218.4, rel_tol=0.01)
    assert math.isclose(headroom["pct_change"], 1.5, rel_tol=0.05)
    assert math.isclose(headroom["headline"]["value"], 150.0, rel_tol=0.01)
    assert "q 147.74 kPa vs 150 kPa allowed" in imp["impact_line"]


def test_strip_footing_bearing_boundary():
    # Check mode, B = 1500 mm: boundary N = 150·1.5 = 225 kN/m (+25%).
    out = compute_impacts("struct.strip_footing",
                          {"solve_for": "check", "N_Ed": 180.0, "q_allow": 150.0,
                           "t": 300.0, "d": 350.0, "h": 450.0, "B": 1500.0,
                           "As_prov": 1000.0, "fck": 30.0, "fyk": 460.0})
    imp = _by_assumption(out, "uniform bearing pressure over the whole base (rigid footing)")
    assert imp["verdict"] == "holds"
    (headroom,) = imp["headroom"]
    assert math.isclose(headroom["boundary"], 225.0, rel_tol=0.01)
    assert math.isclose(headroom["pct_change"], 25.0, rel_tol=0.01)
    assert math.isclose(headroom["headline"]["value"], 150.0, rel_tol=0.01)


def test_raft_foundation_bearing_boundary():
    # Check mode, B = 12000, L = 6000 mm: A = 72 m², boundary N = 150·72 = 10800 kN (+80%).
    out = compute_impacts("struct.raft_foundation",
                          {"solve_for": "check", "N_total": 6000.0, "q_allow": 150.0,
                           "B": 12000.0, "L": 6000.0, "N_col": 1200.0, "bc": 400.0,
                           "edge_B": 1000.0, "edge_L": 1000.0, "d": 550.0, "h": 650.0,
                           "As_prov": 3000.0, "fck": 30.0, "fyk": 460.0})
    imp = _by_assumption(
        out, "rigid raft; linear bearing-pressure distribution over the whole base — "
             "the pressure is never redistributed over a reduced contact area")
    assert imp["verdict"] == "holds"
    (headroom,) = imp["headroom"]
    assert headroom["param"] == "N_total" and headroom["unit"] == "kN"
    assert math.isclose(headroom["boundary"], 10800.0, rel_tol=0.01)
    assert math.isclose(headroom["pct_change"], 80.0, rel_tol=0.01)
    assert math.isclose(headroom["headline"]["value"], 150.0, rel_tol=0.01)


def test_steel_beam_ltb_boundary():
    # BS 5950, UB 457×191×67, L = 6000 mm, w_Ed = 30 kN/m: LTB governs at
    # M_b,Rd = 167.3 kN·m, so the boundary is w = 167.3·8/6² = 37.2 kN/m.
    out = compute_impacts("struct.steel_beam",
                          {"solve_for": "check", "support": "simply_supported",
                           "L": 6000.0, "w_Ed": 30.0, "w_SLS": 20.0, **SECTION, "fy": 275.0})
    imp = _by_assumption(
        out, "the design load w_Ed is the total design load including the beam "
             "self-weight — the module does not add it")
    assert imp["verdict"] == "holds"
    assert imp["check"] == "ltb_adequate"
    (headroom,) = imp["headroom"]
    assert headroom["param"] == "w_Ed" and headroom["unit"] == "kN/m"
    assert math.isclose(headroom["boundary"], 37.2, rel_tol=0.01)
    assert math.isclose(headroom["pct_change"], 24.0, rel_tol=0.01)
    assert math.isclose(headroom["headline"]["value"], 167.3, rel_tol=0.01)


# ── (d) Endpoint via FastAPI TestClient ──────────────────────────────────────

def test_endpoint_response_shape_and_schema():
    client = TestClient(app)
    resp = client.post("/assumption-impact/struct.rc_beam_flexure",
                       json={"inputs": RC_BASE, "standard_citation": RC_CITATION})
    assert resp.status_code == 200
    body = resp.json()
    assert set(body) == {"module_key", "module_version", "engine_version", "status", "impacts"}
    assert body["module_key"] == "struct.rc_beam_flexure"
    assert body["status"] == "ok"
    imp = _by_assumption(body, YIELD_ASSUMPTION)
    assert set(imp) == {"assumption", "check", "verdict", "detail", "headroom", "impact_line"}
    assert imp["verdict"] == "holds"
    assert len(imp["headroom"]) == 2
    for row in imp["headroom"]:
        assert set(row) == {"label", "param", "boundary", "unit", "pct_change", "headline"}
        assert set(row["headline"]) == {"label", "value", "unit"} if row["headline"] else row["headline"] is None


def test_endpoint_unknown_module_is_404_and_bad_inputs_are_422():
    client = TestClient(app)
    assert client.post("/assumption-impact/struct.nope",
                       json={"inputs": {}}).status_code == 404
    assert client.post("/assumption-impact/struct.rc_beam_flexure",
                       json={"inputs": {"b": -1}}).status_code == 422
