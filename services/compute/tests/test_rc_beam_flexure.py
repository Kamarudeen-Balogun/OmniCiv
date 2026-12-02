"""Golden test for struct.rc_beam_flexure (EC2 singly-reinforced flexure).

Verifies the module: (a) is registered, (b) reproduces the hand calculation of a
singly-reinforced rectangular section, (c) returns a Worked Calculation trace,
(d) is reproducible, (e) rejects invalid inputs, (f) flags an over-reinforced
section instead of silently reporting its capacity.

Golden section (all by hand, EC2 defaults α_cc=0.85, γ_c=1.5, γ_s=1.15):
    b = 300 mm, d = 450 mm, A_s = 1470 mm², f_ck = 30 MPa, f_yk = 500 MPa
    f_cd = 0.85·30/1.5 = 17.0 MPa ;  f_yd = 500/1.15 = 434.783 MPa
    x = A_s·f_yd/(η·f_cd·b·λ) = (1470·434.783)/(1·17·300·0.8) = 156.65 mm
    x/d = 0.348  (≤ 0.45 → ductile) ;  z = d − 0.4x = 387.34 mm
    M_Rd = A_s·f_yd·z = 247.56 kN·m
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {"b": 300.0, "d": 450.0, "As": 1470.0, "fck": 30.0, "fyk": 500.0}

EXPECTED_M_RD = 247.561  # kN·m
EXPECTED_X = 156.65      # mm
EXPECTED_Z = 387.34      # mm
EXPECTED_XD = 0.3481


def _result(inputs=None):
    module = registry.get("struct.rc_beam_flexure")
    assert module is not None, "struct.rc_beam_flexure should be registered"
    return module.run(inputs or INPUTS, standard_citation="BS EN 1992-1-1:2004, §6.1")


def test_flexure_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["M_Rd"], EXPECTED_M_RD, abs_tol=0.05)
    assert math.isclose(vals["x"], EXPECTED_X, abs_tol=0.05)
    assert math.isclose(vals["z"], EXPECTED_Z, abs_tol=0.05)
    assert math.isclose(vals["x_over_d"], EXPECTED_XD, abs_tol=0.001)
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 6, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    plot = out["plots"][0]
    assert plot["kind"] == "rc_section"
    # Compression and tension forces must balance (equilibrium the module solved).
    assert math.isclose(plot["Fc"], plot["Fs"], rel_tol=1e-6)


def test_checks_pass():
    out = _result()
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["neutral_axis_in_section"] is True
    assert checks["section_ductile"] is True
    assert checks["tension_steel_yields"] is True
    assert checks["minimum_reinforcement"] is True


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_over_reinforced_is_flagged():
    # Heavy steel forces x/d past the ductility limit → anomaly + limitation,
    # never a silent over-reinforced capacity.
    out = _result({"b": 250.0, "d": 400.0, "As": 6000.0, "fck": 25.0, "fyk": 500.0})
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["section_ductile"] is False
    assert out["status"] == "anomaly"
    assert any("compression" in lim.lower() for lim in out.get("limitations", []))


def test_rejects_invalid_inputs():
    module = registry.get("struct.rc_beam_flexure")
    bad = module.run({"b": 300.0, "d": 450.0, "As": -10.0, "fck": 30.0, "fyk": 500.0})
    assert bad["status"] == "validation_error"


# ── Design mode (solve_for="steel"): moment → required steel ──────────────────

def test_ec2_design_round_trip_recovers_golden_steel():
    """Designing the golden section for its own capacity M_Ed = 247.561 kN·m must
    recover A_s ≈ 1470 mm² — the analysis and design paths are consistent."""
    out = _result({
        "solve_for": "steel", "b": 300.0, "d": 450.0,
        "M_Ed": EXPECTED_M_RD, "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    # solved unknown is the FIRST result row
    assert out["results"][0]["key"] == "A_s_req"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["A_s_req"], 1470.0, abs_tol=1.0)
    assert "A_s_prime" not in vals  # singly-reinforced — no compression steel
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["resists_design_moment"] is True
    assert checks["neutral_axis_in_section"] is True


def test_ec2_doubly_design_adds_compression_steel():
    """A demand above the balanced limit (K > K') must be met with compression
    steel, computed — not flagged as an anomaly (that gap is now closed)."""
    out = _result({
        "solve_for": "steel", "b": 300.0, "d": 500.0,
        "M_Ed": 600.0, "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert vals["A_s_prime"] > 0.0
    assert math.isclose(vals["A_s_prime"], 1142.9, abs_tol=6.0)
    assert math.isclose(vals["A_s_req"], 3254.0, abs_tol=12.0)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["resists_design_moment"] is True


def test_ec2_doubly_analysis_is_ductile():
    """A section that would be over-reinforced singly is analysable once
    compression steel is supplied."""
    out = _result({
        "b": 300.0, "d": 500.0, "As": 3000.0,
        "As_prime": 1200.0, "d_prime": 50.0, "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["section_ductile"] is True
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert vals["x_over_d"] < 0.45
    # the doubly-reinforced equilibrium step is present
    assert any("f_sc" in (s.get("substituted") or "") or "compression steel" in s["label"].lower() for s in out["steps"])


# ── Flanged (T/L) sections ────────────────────────────────────────────────────

def test_ec2_tbeam_neutral_axis_in_flange():
    out = _result({
        "shape": "T", "bf": 1000.0, "hf": 150.0, "bw": 250.0,
        "d": 450.0, "b": 250.0, "As": 1470.0, "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    plot = out["plots"][0]
    assert plot["shape"] == "T"
    assert plot["lambda_x"] <= plot["hf"]  # stress block stays within the flange


def test_ec2_tbeam_neutral_axis_in_web():
    out = _result({
        "shape": "T", "bf": 600.0, "hf": 100.0, "bw": 300.0,
        "d": 500.0, "b": 300.0, "As": 2500.0, "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    plot = out["plots"][0]
    assert plot["lambda_x"] > plot["hf"]  # block reaches into the web
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["section_ductile"] is True


# ── ACI 318 (Whitney block, φ) ────────────────────────────────────────────────

def test_aci_rectangular_analysis():
    out = _result({
        "code": "ACI", "b": 300.0, "d": 450.0, "As": 1470.0,
        "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    # φM_n with φ = 0.90 (tension-controlled): hand calc ≈ 265.9 kN·m
    assert math.isclose(vals["M_Rd"], 265.9, abs_tol=0.6)
    plot = out["plots"][0]
    assert plot["code"] == "ACI"
    assert math.isclose(plot["phi"], 0.90, abs_tol=1e-6)


def test_aci_design_round_trip():
    """ACI analysis → φM_n, then design for that M_u recovers the steel."""
    fwd = _result({"code": "ACI", "b": 300.0, "d": 450.0, "As": 1470.0, "fck": 30.0, "fyk": 500.0})
    m_u = {r["key"]: r["value"] for r in fwd["results"]}["M_Rd"]
    out = _result({"code": "ACI", "solve_for": "steel", "b": 300.0, "d": 450.0, "M_Ed": m_u, "fck": 30.0, "fyk": 500.0})
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["A_s_req"], 1470.0, abs_tol=15.0)


def test_aci_design_with_worked_example_demand():
    """ACI design for the worked-example demand M_u = 265.897 kN·m (the ACI
    moment example's φM_n) recovers A_s = 1470 mm², c = 114.966 mm,
    z = 401.961 mm. Grounds the authored ACI design example
    (RC_BEAM_FLEXURE_ACI_DESIGN_EXAMPLE)."""
    module = registry.get("struct.rc_beam_flexure")
    out = module.run(
        {"code": "ACI", "solve_for": "steel", "b": 300.0, "d": 450.0,
         "M_Ed": 265.897, "fck": 30.0, "fyk": 500.0},
        standard_citation="ACI 318",
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["A_s_req"], 1470.0, abs_tol=1.0)
    assert math.isclose(vals["M_Rd"], 265.897, abs_tol=0.05)
    assert math.isclose(vals["x"], 114.966, abs_tol=0.05)
    assert math.isclose(vals["z"], 401.961, abs_tol=0.05)
    # With the ACI citation passed, every step cites ACI — never EC2.
    assert all("ACI 318" in s["citation"] for s in out["steps"])
    assert all("EC2" not in a and "BS EN" not in a for a in out["assumptions"])


def test_aci_tbeam_analysis():
    out = _result({
        "code": "ACI", "shape": "T", "bf": 800.0, "hf": 120.0, "bw": 300.0,
        "d": 450.0, "b": 300.0, "As": 2000.0, "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    plot = out["plots"][0]
    assert plot["code"] == "ACI" and plot["shape"] == "T"


def test_aci_doubly_design():
    out = _result({
        "code": "ACI", "solve_for": "steel", "b": 300.0, "d": 500.0,
        "M_Ed": 600.0, "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert vals["A_s_prime"] > 0.0
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["resists_design_moment"] is True


# ── Honest failure (never fabricate a number) ─────────────────────────────────

def test_design_infeasible_compression_steel_below_na_is_flagged():
    """Compression steel placed below the balanced neutral axis cannot act — the
    module reports an anomaly with a clear reason, not a fabricated design."""
    out = _result({
        "solve_for": "steel", "b": 250.0, "d": 400.0,
        "M_Ed": 400.0, "d_prime": 190.0, "fck": 25.0, "fyk": 500.0,
    })
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("neutral axis" in lim.lower() or "d'" in lim for lim in out.get("limitations", []))


def test_tbeam_missing_flange_geometry_rejected():
    module = registry.get("struct.rc_beam_flexure")
    bad = module.run({"shape": "T", "b": 300.0, "d": 450.0, "As": 1470.0, "fck": 30.0, "fyk": 500.0})
    assert bad["status"] == "validation_error"


def test_design_forbids_supplying_steel():
    module = registry.get("struct.rc_beam_flexure")
    bad = module.run({"solve_for": "steel", "b": 300.0, "d": 450.0, "As": 1470.0, "M_Ed": 200.0, "fck": 30.0, "fyk": 500.0})
    assert bad["status"] == "validation_error"
