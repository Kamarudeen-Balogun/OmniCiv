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


# ── BS 8110-1:1997 (simplified block, K′ = 0.156) ──────────────────────────────

def _result_bs8110(inputs):
    module = registry.get("struct.rc_beam_flexure")
    assert module is not None, "struct.rc_beam_flexure should be registered"
    return module.run(inputs, standard_citation="BS 8110-1:1997, §3.4.4")


def test_bs8110_analysis_matches_hand_calc():
    """BS 8110 golden (all by hand): b=300, d=450, h=500, As=1470, f_cu=30, f_y=460.
    f_yd = 460/1.15 = 400.0 MPa; σ = 0.67·30/1.5 = 13.4 MPa over 0.9x
    a = 1470·400/(13.4·300) = 146.269 mm; x = a/0.9 = 162.521 mm
    x/d = 0.3612 (≤ 0.5 → ductile); z = 450 − 73.1 = 376.9 mm
    M_Rd = 1470·400·376.9/10⁶ = 221.597 kN·m
    A_s,min = 0.13%·300·500 = 195 mm² (Table 3.25, h supplied)."""
    out = _result_bs8110({
        "code": "BS8110", "b": 300.0, "d": 450.0, "h": 500.0, "As": 1470.0,
        "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["M_Rd"], 221.597, abs_tol=0.05)
    assert math.isclose(vals["x"], 162.521, abs_tol=0.05)
    assert math.isclose(vals["z"], 376.866, abs_tol=0.05)
    assert math.isclose(vals["x_over_d"], 0.3612, abs_tol=0.001)
    plot = out["plots"][0]
    assert plot["code"] == "BS8110"
    assert plot["phi"] is None  # no φ in BS 8110
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["section_ductile"] is True
    assert checks["tension_steel_yields"] is True
    assert checks["minimum_reinforcement"] is True
    assert checks["maximum_reinforcement"] is True
    # The concrete strength is the CUBE strength, labelled f_cu.
    assert any(p["symbol"] == "f_{cu}" for p in out["parameters"])
    assert any(p["value"] == "BS 8110-1" for p in out["parameters"])
    # With the BS 8110 citation passed, every step cites BS 8110 — never EC2/ACI.
    assert all("BS 8110" in s["citation"] for s in out["steps"])
    assert all("EC2" not in a and "BS EN" not in a and "ACI" not in a for a in out["assumptions"])


def test_bs8110_design_round_trip_recovers_golden_steel():
    """Designing the golden section for its own capacity M_Ed = 221.597 kN·m
    must recover A_s = 1470 mm² exactly — the exact-equilibrium design and
    analysis share the same lever arm, so there is no K-formula gap here."""
    out = _result_bs8110({
        "code": "BS8110", "solve_for": "steel", "b": 300.0, "d": 450.0, "h": 500.0,
        "M_Ed": 221.597, "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "ok"
    assert out["results"][0]["key"] == "A_s_req"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["A_s_req"], 1470.0, abs_tol=2.0)
    assert "A_s_prime" not in vals  # singly-reinforced — no compression steel
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["resists_design_moment"] is True


def test_bs8110_doubly_design_adds_compression_steel():
    """A demand above the balanced limit (K = 0.1778 > K′ = 0.1558) must be met
    with compression steel: M_bal = 350.494 kN·m, ΔM = 49.506 kN·m,
    A_s' = 275.0 mm², A_s = 2536.3 mm² (hand calc, d' = 50 mm)."""
    out = _result_bs8110({
        "code": "BS8110", "solve_for": "steel", "b": 300.0, "d": 500.0, "h": 550.0,
        "M_Ed": 400.0, "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert vals["A_s_prime"] > 0.0
    assert math.isclose(vals["A_s_prime"], 275.0, abs_tol=2.0)
    assert math.isclose(vals["A_s_req"], 2536.3, abs_tol=5.0)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["resists_design_moment"] is True
    # The K step reports the code's K′ = 0.156 alongside the computed 0.1558.
    k_step = next(s for s in out["steps"] if s["label"] == "Demand ratio K and balanced limit K'")
    assert "0.156" in k_step["substituted"]
    assert math.isclose(k_step["value"], 0.1778, abs_tol=0.001)


def test_bs8110_doubly_analysis_is_ductile():
    """As = 3000, As' = 1200, d' = 50, d = 500 → x/d = 0.3980, M_Rd = 511.522
    kN·m (hand calc; compression steel yielded)."""
    out = _result_bs8110({
        "code": "BS8110", "b": 300.0, "d": 500.0, "h": 550.0, "As": 3000.0,
        "As_prime": 1200.0, "d_prime": 50.0, "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "ok"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["section_ductile"] is True
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert vals["x_over_d"] < 0.5
    assert math.isclose(vals["M_Rd"], 511.522, abs_tol=0.5)


def test_bs8110_doubly_t_section_block_into_web():
    """Audit G4 (yielded): a doubly-reinforced T-section whose block
    reaches the web must solve x with the flange/web split, not over the
    flange width alone. BS 8110, f_cu 30, f_y 460, b_f 1000, h_f 100,
    b_w 300, d 500, d' 50, A_s 6000, A_s' 1500 (hand calc):
    sigma = 0.67·30/1.5 = 13.4 MPa, f_yd = 460/1.15 = 400 MPa,
    F_conc = 4500·400 = 1,800,000 N > flange 13.4·1000·100 = 1,340,000 N,
    so a = 100 + 460,000/(13.4·300) = 214.428 mm, x = 214.428/0.9 = 238.253 mm,
    x/d = 0.4765 (ductile), M_Rd = 1030.682 kN·m. The old code solved
    x = 149.254 mm over b_f alone, so F_c came out 322,000 N short of
    equilibrium and M_Rd was 925.8 kN·m — 104.9 kN·m understated."""
    out = _result_bs8110({
        "code": "BS8110", "shape": "T", "b": 300.0, "bf": 1000.0, "hf": 100.0,
        "bw": 300.0, "d": 500.0, "As": 6000.0, "As_prime": 1500.0,
        "d_prime": 50.0, "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["x"], 238.253, abs_tol=0.05)
    assert math.isclose(vals["x_over_d"], 0.4765, abs_tol=0.001)
    assert math.isclose(vals["M_Rd"], 1030.682, abs_tol=0.5)
    step = next(s for s in out["steps"] if s["label"].startswith("Neutral-axis"))
    assert "into the web" in step["substituted"]


def test_bs8110_doubly_t_section_unyielded_block_into_web():
    """Audit G4 (unyielded): same T-section with d' = 150 mm — the
    compression steel has not yielded (epsilon_sc = 0.00158 < 0.002), so
    x comes from the web-branch quadratic:
    A2 = 13.4·300·0.9 = 3618, B2 = 13.4·700·100 + 1,050,000 − 2,400,000
    = −412,000, C2 = −1,050,000·150 = −157,500,000 → x = 273.211 mm,
    a = 245.890 mm, f_sc = 315.7 MPa, M_Rd = 960.543 kN·m (equilibrium:
    F_c + F_sc = 1,926,478 + 473,523 = 2,400,000 N = A_s·f_yd). The old
    code used the flange-branch quadratic (x = 183.219 mm, f_sc = 126.9 MPa)
    and was 608,738 N short of equilibrium, M_Rd 765.5 kN·m. The section
    is over-reinforced (x/d = 0.5464 > 0.5), so the status is anomaly —
    but the numbers themselves are now the equilibrium ones."""
    out = _result_bs8110({
        "code": "BS8110", "shape": "T", "b": 300.0, "bf": 1000.0, "hf": 100.0,
        "bw": 300.0, "d": 500.0, "As": 6000.0, "As_prime": 1500.0,
        "d_prime": 150.0, "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "anomaly"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["x"], 273.211, abs_tol=0.05)
    assert math.isclose(vals["x_over_d"], 0.5464, abs_tol=0.001)
    assert math.isclose(vals["M_Rd"], 960.543, abs_tol=0.5)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["section_ductile"] is False
    step = next(s for s in out["steps"] if s["label"].startswith("Neutral-axis"))
    assert "into the web" in step["substituted"]


def test_bs8110_doubly_t_section_block_in_flange_unchanged():
    """Audit G4 regression anchor: a doubly-reinforced T-section whose
    block stays in the flange is untouched by the fix. A_s 3000,
    A_s' 1000, d' 50: yielded assumption gives x = 66.34 mm, but
    epsilon_sc = 0.00086 < 0.002, so the flange quadratic governs:
    x = 78.452 mm, f_sc = 253.9 MPa, M_Rd = 553.905 kN·m (hand calc)."""
    out = _result_bs8110({
        "code": "BS8110", "shape": "T", "b": 300.0, "bf": 1000.0, "hf": 100.0,
        "bw": 300.0, "d": 500.0, "As": 3000.0, "As_prime": 1000.0,
        "d_prime": 50.0, "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["x"], 78.452, abs_tol=0.05)
    assert math.isclose(vals["M_Rd"], 553.905, abs_tol=0.5)
    step = next(s for s in out["steps"] if s["label"].startswith("Neutral-axis"))
    assert "stays in the flange" in step["substituted"]


def test_bs8110_over_reinforced_is_flagged():
    """Heavy steel forces x/d past 0.5 → anomaly + limitation, never a silent
    over-reinforced capacity."""
    out = _result_bs8110({
        "code": "BS8110", "b": 250.0, "d": 400.0, "As": 6000.0,
        "fck": 25.0, "fyk": 460.0,
    })
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["section_ductile"] is False
    assert out["status"] == "anomaly"
    assert any("compression" in lim.lower() for lim in out.get("limitations", []))


def test_bs8110_min_steel_needs_overall_depth():
    """Without h the Table 3.25 check cannot run: the analysis still succeeds,
    but the minimum-reinforcement check is absent and a limitation says why —
    the engine must not invent A_s,min = 0.0013·b·d and call it BS 8110."""
    out = _result_bs8110({
        "code": "BS8110", "b": 300.0, "d": 450.0, "As": 1470.0,
        "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "ok"
    assert math.isclose({r["key"]: r["value"] for r in out["results"]}["M_Rd"], 221.597, abs_tol=0.05)
    assert any("overall depth h" in lim for lim in out.get("limitations", []))
    assert "minimum_reinforcement" not in {c["name"] for c in out["checks"]}


def test_bs8110_min_steel_untabulated_grade():
    """f_y = 500 is not a Table 3.25 grade (250/460 only): the minimum check is
    skipped with a limitation, while the 4% maximum check still runs."""
    out = _result_bs8110({
        "code": "BS8110", "b": 300.0, "d": 450.0, "h": 500.0, "As": 1470.0,
        "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    assert any("Table 3.25" in lim and "250 and 460" in lim for lim in out.get("limitations", []))
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert "minimum_reinforcement" not in checks
    assert checks["maximum_reinforcement"] is True


# ── Table links: table references live in the step note, never in KaTeX ───────
# (owner live test 2026-12-05: Table 3.25 inside the min-steel expression
# could not be tapped — a mention inside \text{...} can never carry a link.)

def _min_steel_step(out):
    return next(s for s in out["steps"] if s["formula_id"] == "bs8110_min_steel")


def test_bs8110_min_steel_reference_is_in_note_not_expression():
    """Owner case (b 250, d 450, f_cu 25, f_y 460, M_Ed 180, h not supplied):
    the Table 3.25 reference moved from the KaTeX expression into the note,
    and the steel is unchanged (A_s_req 1247.9 mm²)."""
    out = _result_bs8110({
        "code": "BS8110", "solve_for": "steel", "b": 250.0, "d": 450.0,
        "fck": 25.0, "fyk": 460.0, "M_Ed": 180.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["A_s_req"], 1247.9, abs_tol=0.05)
    step = _min_steel_step(out)
    assert "Table" not in step["expression"]
    assert step["note"] == "Minimum steel — BS 8110-1 Table 3.25"


def test_bs8110_min_steel_h_given_reference_is_in_note_not_expression():
    """Same case with h supplied: Table 3.25 (minimum) and §3.12.6.1
    (maximum) both moved from the expression into the note."""
    out = _result_bs8110({
        "code": "BS8110", "solve_for": "steel", "b": 250.0, "d": 450.0,
        "h": 500.0, "fck": 25.0, "fyk": 460.0, "M_Ed": 180.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["A_s_req"], 1247.9, abs_tol=0.05)
    step = _min_steel_step(out)
    assert "Table" not in step["expression"]
    assert "Table 3.25" in step["note"] and "§3.12.6.1" in step["note"]


def test_bs8110_design_k_step_states_neutral_axis_ratio():
    """x/d = 0.4415 was an intermediate result that rendered nowhere; the
    K/K′ step now states it next to the singly-reinforced verdict, and it
    matches the x_over_d result exactly."""
    out = _result_bs8110({
        "code": "BS8110", "solve_for": "steel", "b": 250.0, "d": 450.0,
        "fck": 25.0, "fyk": 460.0, "M_Ed": 180.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["x_over_d"], 0.4415, abs_tol=0.0001)
    k_step = next(s for s in out["steps"] if s["formula_id"] == "bs8110_design_K")
    assert "x/d = 0.4415 ≤ 0.5 → ductile (BS 8110-1 §3.4.4.4: x ≤ d/2)" in k_step["substituted"]


def test_ec2_design_k_step_states_neutral_axis_ratio():
    """Same ductility surfacing under EC2: the stated x/d matches the
    x_over_d result."""
    out = _result({
        "code": "EC2", "solve_for": "steel", "b": 300.0, "d": 450.0,
        "fck": 30.0, "fyk": 500.0, "M_Ed": 200.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    k_step = next(s for s in out["steps"] if s["formula_id"] == "rc_design_K")
    assert f"x/d = {vals['x_over_d']:.4f} ≤ (x/d)_lim = 0.45 → ductile" in k_step["substituted"]
