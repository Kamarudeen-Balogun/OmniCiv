"""Golden test for struct.rc_column (RC column N–M interaction).

Verifies the module: (a) is registered, (b) reproduces a hand-calculated
interaction diagram, (c) returns a Worked Calculation trace + interaction plot,
(d) is reproducible, (e) rejects invalid inputs, (f) reports an axial demand
beyond the section capacity honestly instead of fabricating a moment.

Golden rectangular section (EC2 defaults α_cc=0.85, γ_c=1.5, γ_s=1.15):
    b = 300, h = 500, cover = 50, As1 = As2 = 1470 mm² (symmetric),
    f_ck = 30 MPa, f_yk = 500 MPa
    f_cd = 17.0 MPa (σ) ;  f_yd = 434.783 MPa ;  ε_cu = 0.0035, ε_yd = 0.0021739
    d = 450 mm (extreme tension steel), d' = 50 mm (compression steel)

  Squash:   N_0 = σ(A_g − A_st) + f_yd·A_st
                = 17·(150000 − 2940) + 434.783·2940 = 3778.28 kN
  Pure tension: N_t = −434.783·2940 = −1278.26 kN
  Balanced: c_bal = ε_cu/(ε_cu+ε_yd)·d = 0.0035/0.0056739·450 = 277.59 mm
            a = 0.8·277.59 = 222.07 mm
            F_c  = 17·300·222.07 = 1132.56 kN  (arm 250 − 111.04 = 138.96 mm)
            F_sc = 1470·(434.783 − 17) = +614.14 kN  (comp steel, yielded, in block)
            F_st = 1470·(−434.783)   = −639.13 kN  (tension steel, at yield)
            N_bal = 1132.56 + 614.14 − 639.13 = 1107.57 kN
            M_bal = 157.38 + 122.83 + 127.83 = 408.04 kN·m
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

RECT = {
    "shape": "rectangular", "code": "EC2",
    "b": 300.0, "h": 500.0, "cover": 50.0,
    "As1": 1470.0, "As2": 1470.0,
    "N_Ed": 1107.57, "fck": 30.0, "fyk": 500.0,
}

EXPECTED_N0 = 3778.28   # kN squash
EXPECTED_NT = -1278.26  # kN pure tension
EXPECTED_N_BAL = 1107.57
EXPECTED_M_BAL = 408.04
EXPECTED_C_BAL = 277.59


def _result(inputs=None):
    module = registry.get("struct.rc_column")
    assert module is not None, "struct.rc_column should be registered"
    return module.run(inputs or RECT, standard_citation="BS EN 1992-1-1:2004, §6.1")


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_registered_and_ok():
    out = _result()
    assert out["status"] == "ok"


def test_anchors_match_hand_calc():
    out = _result()
    anc = out["plots"][0]["anchors"]
    assert math.isclose(anc["squash_nominal"]["N"], EXPECTED_N0, abs_tol=0.5)
    assert math.isclose(anc["pure_tension"]["N"], EXPECTED_NT, abs_tol=0.5)
    assert math.isclose(anc["balanced"]["N"], EXPECTED_N_BAL, abs_tol=0.5)
    assert math.isclose(anc["balanced"]["M"], EXPECTED_M_BAL, abs_tol=0.5)


def test_capacity_at_balanced_axial():
    # N_Ed sits exactly on the balanced point, so M_Rd = M_bal and c = c_bal.
    out = _result()
    v = _vals(out)
    assert math.isclose(v["M_Rd"], EXPECTED_M_BAL, abs_tol=0.5)
    assert math.isclose(v["c"], EXPECTED_C_BAL, abs_tol=0.5)
    assert math.isclose(v["N_0"], EXPECTED_N0, abs_tol=0.5)
    assert math.isclose(v["N_t"], EXPECTED_NT, abs_tol=0.5)


def test_worked_calculation_and_plot_present():
    out = _result()
    assert len(out["steps"]) >= 6, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    plot = out["plots"][0]
    assert plot["kind"] == "rc_interaction"
    assert len(plot["curve"]) >= 10
    # the marker sits at the demand axial with the computed capacity moment
    assert math.isclose(plot["marker"]["N"], RECT["N_Ed"], abs_tol=0.5)


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_checks_pass():
    out = _result()
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["axial_within_capacity"] is True
    assert checks["moment_capacity_nonneg"] is True


# ── Regions of the interaction diagram ────────────────────────────────────────

def test_low_axial_is_tension_controlled():
    out = _result({**RECT, "N_Ed": 200.0})
    assert out["status"] == "ok"
    # capacity below the balanced axial → tension-controlled region reported
    assert any("tension-controlled" in s.get("substituted", "") for s in out["steps"])


def test_high_axial_is_compression_controlled():
    out = _result({**RECT, "N_Ed": 2500.0})
    assert out["status"] == "ok"
    assert any("compression-controlled" in s.get("substituted", "") for s in out["steps"])


# ── ACI 318 (Whitney block, φ) ────────────────────────────────────────────────

def test_aci_low_axial_tension_controlled_phi_090():
    out = _result({**RECT, "code": "ACI", "N_Ed": 500.0})
    assert out["status"] == "ok"
    v = _vals(out)
    assert math.isclose(v["phi"], 0.90, abs_tol=1e-6)  # tension-controlled
    assert v["M_Rd"] > 0.0
    plot = out["plots"][0]
    assert plot["code"] == "ACI"
    # the tied-column axial cap sits below the nominal squash
    assert plot["anchors"]["squash"]["N"] < plot["anchors"]["squash_nominal"]["N"]


def test_aci_axial_cap_enforced():
    # A demand above φ·0.80·P₀ must be flagged, not fabricated.
    out = _result({**RECT, "code": "ACI", "N_Ed": 3000.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("maximum design axial" in lim.lower() for lim in out["limitations"])


# ── Circular section ──────────────────────────────────────────────────────────

def test_circular_section_runs():
    out = _result({
        "shape": "circular", "code": "EC2", "D": 500.0, "cover": 50.0,
        "n_bars": 8, "As_total": 3216.0, "N_Ed": 1000.0, "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    v = _vals(out)
    # squash N_0 = 17·(π·250²−3216) + 434.783·3216 = 4681.5 kN (hand)
    assert math.isclose(v["N_0"], 4681.5, abs_tol=3.0)
    assert v["M_Rd"] > 0.0
    plot = out["plots"][0]
    assert plot["shape"] == "circular" and plot["D"] == 500.0


# ── Utilisation (check mode) ──────────────────────────────────────────────────

def test_check_inside_envelope():
    out = _result({**RECT, "solve_for": "check", "N_Ed": 1000.0, "M_Ed": 300.0})
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["utilization"] <= 1.0
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["demand_inside_envelope"] is True


def test_check_outside_envelope_is_flagged():
    out = _result({**RECT, "solve_for": "check", "N_Ed": 1000.0, "M_Ed": 900.0})
    assert out["status"] == "anomaly"
    v = _vals(out)
    assert v["utilization"] > 1.0


# ── Honest failure & input validation ─────────────────────────────────────────

def test_axial_beyond_squash_is_flagged():
    out = _result({**RECT, "N_Ed": 5000.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("exceeds" in lim.lower() for lim in out["limitations"])


def test_rejects_missing_geometry():
    module = registry.get("struct.rc_column")
    bad = module.run({"shape": "rectangular", "As1": 1470.0, "N_Ed": 500.0, "fck": 30.0, "fyk": 500.0})
    assert bad["status"] == "validation_error"


def test_check_requires_moment_demand():
    module = registry.get("struct.rc_column")
    bad = module.run({**RECT, "solve_for": "check", "M_Ed": None})
    assert bad["status"] == "validation_error"


def test_circular_requires_bar_count():
    module = registry.get("struct.rc_column")
    bad = module.run({"shape": "circular", "D": 500.0, "As_total": 3216.0, "N_Ed": 500.0, "fck": 30.0, "fyk": 500.0})
    assert bad["status"] == "validation_error"
