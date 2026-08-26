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
