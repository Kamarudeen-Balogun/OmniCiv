"""Golden test for struct.rc_beam_shear (EC2 variable-strut + ACI 318 V_c+V_s).

Verifies the module: (a) is registered, (b) reproduces the hand calculation for
both codes and both solve targets, (c) returns a Worked Calculation trace with a
strut-and-tie plot, (d) is reproducible, (e) rejects invalid / ill-posed inputs,
(f) flags a web-crushing / too-small section instead of fabricating a number,
(g) design↔analysis round-trips are consistent.

Golden section (all by hand):
    b_w = 300 mm, d = 500 mm, f_ck/f'_c = 30 MPa, f_ywk/f_yt = 500 MPa

EC2 (α_cc = 0.85, γ_c = 1.5, γ_s = 1.15 — S7: one EC2 basis for the whole
platform; the UK NA §3.1.6(1)P value for shear is 1.0, but 0.85 may be
taken conservatively for all phenomena, and the platform takes it):
    z = 0.9d = 450 mm ;  f_cd = 0.85·30/1.5 = 17.0 ;  f_ywd = 500/1.15 = 434.783
    ν₁ = 0.6(1 − 30/250) = 0.528
    V_Rd,max(cot θ = 2.5) = 300·450·0.528·17.0 / 2.9 = 417.85 kN
    Design V_Ed = 400 kN ≤ 417.85 → θ = 21.8° (cot θ = 2.5)
    A_sw/s = 400·10³ / (450·434.783·2.5) = 0.8178 mm²/mm

ACI 318 (φ = 0.75, λ = 1):
    V_c = 0.17·√30·300·500 = 139.67 kN
    Design V_u = 400 kN → V_n = 533.33, V_s = 393.66 kN
    A_v/s = 393.66·10³ / (500·500) = 1.5747 mm²/mm
    V_s,max = 0.66·√30·300·500 = 542.25 kN (not exceeded)
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry


def _result(inputs, cite="BS EN 1992-1-1:2004, §6.2"):
    module = registry.get("struct.rc_beam_shear")
    assert module is not None, "struct.rc_beam_shear should be registered"
    return module.run(inputs, standard_citation=cite)


# ── EC2 design (links) ────────────────────────────────────────────────────────

def test_ec2_design_matches_hand_calc():
    out = _result({
        "code": "EC2", "solve_for": "links",
        "b": 300.0, "d": 500.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    assert out["results"][0]["key"] == "asw_s"  # solved unknown first
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["asw_s"], 0.8178, abs_tol=0.001)
    assert math.isclose(vals["theta"], 21.8, abs_tol=0.05)
    assert math.isclose(vals["V_Rd_max"], 417.85, abs_tol=0.5)
    # α_cc is stated in Given even when it is the engine default (0.85): the
    # value that moves f_cd must never be invisible on the result page.
    acc = [p for p in out["parameters"] if p["symbol"] == r"\alpha_{cc}"]
    assert len(acc) == 1 and acc[0]["role"] == "given" and acc[0]["value"] == "0.85"


def test_ec2_worked_calculation_and_plot_present():
    out = _result({
        "code": "EC2", "solve_for": "links",
        "b": 300.0, "d": 500.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 500.0,
    })
    assert len(out["steps"]) >= 5
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    plot = out["plots"][0]
    assert plot["kind"] == "shear_truss"
    assert plot["code"] == "EC2"


def test_ec2_checks_pass():
    out = _result({
        "code": "EC2", "solve_for": "links",
        "b": 300.0, "d": 500.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 500.0,
    })
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["resists_design_shear"] is True
    assert checks["links_above_minimum"] is True
    assert checks["web_not_crushed"] is True


def test_ec2_reproducible():
    inp = {"code": "EC2", "solve_for": "links", "b": 300.0, "d": 500.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 500.0}
    assert _result(inp)["results"] == _result(inp)["results"]


# ── EC2 capacity (analysis) — round-trips the design ──────────────────────────

def test_ec2_capacity_round_trip():
    """Analyse the section with the designed links (A_sw/s = 0.8178, take s=200 →
    A_sw = 163.56) at θ = 21.8° → V_Rd should recover ≈ 400 kN."""
    s = 200.0
    asw = 0.8178 * s  # 163.56 mm²
    out = _result({
        "code": "EC2", "solve_for": "capacity",
        "b": 300.0, "d": 500.0, "Asw": asw, "s": s, "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["V_Rd"], 400.0, abs_tol=0.5)


def test_ec2_web_crushing_governs_capacity():
    """Very heavy links → V_Rd is capped at the web-crushing limit V_Rd,max, not
    the (larger) tie resistance."""
    out = _result({
        "code": "EC2", "solve_for": "capacity",
        "b": 300.0, "d": 500.0, "Asw": 1000.0, "s": 100.0, "fck": 30.0, "fyk": 500.0,
    })
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["V_Rd"], vals["V_Rd_max"], rel_tol=1e-6)


# ── EC2 honest failure (web crushes) ──────────────────────────────────────────

def test_ec2_web_crushing_is_flagged():
    """A demand above V_Rd,max even at θ = 45° → anomaly + limitation, no number."""
    out = _result({
        "code": "EC2", "solve_for": "links",
        "b": 200.0, "d": 300.0, "V_Ed": 900.0, "fck": 25.0, "fyk": 500.0,
    })
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("crush" in lim.lower() for lim in out.get("limitations", []))
    # Even the honest-failure assumptions name the code actually run.
    assert all("ACI" not in a for a in out["assumptions"])


# ── ACI design (stirrups) ─────────────────────────────────────────────────────

def test_ec2_design_with_uk_na_alpha_cc_and_real_effective_depth():
    """WT-04 + WT-07 combined correction: the shear worked example's section is
    the flexure section (300×500, d = 450 mm effective depth, NOT the total
    depth) with the UK National Annex α_cc = 0.85 (f_cd = 17 MPa), C30,
    V_Ed = 400 kN. The engine default is now 0.85 too (S7) — this run
    supplies it explicitly and pins the worked example.
    V_Rd,max(θ=21.8°) = 300·405·0.528·17/2.9 = 376.06 kN < 400, so the strut
    steepens to θ = 23.59° and A_sw/s = 0.9921 mm²/mm (the 0.9086 value is
    the explicit α_cc = 1.0 override, verified separately below)."""
    out = _result({
        "code": "EC2", "solve_for": "links",
        "b": 300.0, "d": 450.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 500.0,
        "alpha_cc": 0.85,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["asw_s"], 0.9921, abs_tol=0.001)
    assert math.isclose(vals["theta"], 23.59, abs_tol=0.05)
    bounds = next(s for s in out["steps"] if s["label"] == "Web-crushing limits at the strut-angle bounds")
    assert "376.06 kN" in bounds["substituted"]
    # The Given table states the α_cc actually used (UK NA 0.85, not the 1.0 default).
    acc = [p for p in out["parameters"] if p["symbol"] == r"\alpha_{cc}"]
    assert len(acc) == 1 and acc[0]["role"] == "given" and acc[0]["value"] == "0.85"


def test_ec2_capacity_with_uk_na_alpha_cc_and_real_effective_depth():
    """Capacity with the corrected section: 157 mm² links @ 200 mm, d = 450,
    α_cc = 0.85 → V_Rd,s = 345.6 kN, V_Rd,max = 376.04 kN (the 0.02 kN gap to
    the design step's 376.06 is the rounded 21.8° angle through trig vs the
    exact cot θ = 2.5 — a 0.005% rounding-level difference, not an error)."""
    out = _result({
        "code": "EC2", "solve_for": "capacity",
        "b": 300.0, "d": 450.0, "Asw": 157.0, "s": 200.0, "fck": 30.0, "fyk": 500.0,
        "alpha_cc": 0.85,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["V_Rd"], 345.6, abs_tol=0.5)
    assert math.isclose(vals["V_Rd_max"], 376.04, abs_tol=0.5)
    # Capacity mode states α_cc too: it moves f_cd and therefore V_Rd,max.
    acc = [p for p in out["parameters"] if p["symbol"] == r"\alpha_{cc}"]
    assert len(acc) == 1 and acc[0]["role"] == "given" and acc[0]["value"] == "0.85"


def test_aci_design_with_real_effective_depth():
    """ACI with d = 450 mm: V_c = 0.17·√30·300·450 = 125.70 kN;
    V_u = 400 → V_n = 533.33, V_s = 407.63 kN,
    A_v/s = 407.63·10³/(500·450) = 1.8117 mm²/mm."""
    out = _result({
        "code": "ACI", "solve_for": "links",
        "b": 300.0, "d": 450.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["asw_s"], 1.8117, abs_tol=0.001)
    assert math.isclose(vals["V_c"], 125.70, abs_tol=0.3)
    # ACI has no α_cc: the Given table must not invent one.
    assert all(p["symbol"] != r"\alpha_{cc}" for p in out["parameters"])


def test_ec2_design_explicit_alpha_cc_1_gives_audit_wt07_value():
    """Cross-check: with an explicit α_cc = 1.0 (the UK NA value for shear /
    EC2 recommended value — NOT the engine default since S7),
    V_Rd,max = 442.43 kN ≥ 400, so θ stays 21.8° and A_sw/s = 0.9086 mm²/mm —
    the WT-07-only value (before the α_cc correction)."""
    out = _result({
        "code": "EC2", "solve_for": "links",
        "b": 300.0, "d": 450.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 500.0,
        "alpha_cc": 1.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["asw_s"], 0.9086, abs_tol=0.001)
    assert math.isclose(vals["V_Rd_max"], 442.43, abs_tol=0.5)


def test_aci_design_matches_hand_calc():
    out = _result({
        "code": "ACI", "solve_for": "links",
        "b": 300.0, "d": 500.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["asw_s"], 1.5747, abs_tol=0.001)
    assert math.isclose(vals["V_c"], 139.67, abs_tol=0.3)


def test_aci_capacity_round_trip():
    """Analyse with the designed stirrups (A_v/s = 1.5747, s=150 → A_v=236.2) →
    φV_n should recover ≈ 400 kN."""
    s = 150.0
    av = 1.5747 * s
    out = _result({
        "code": "ACI", "solve_for": "capacity",
        "b": 300.0, "d": 500.0, "Asw": av, "s": s, "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["V_Rd"], 400.0, abs_tol=0.5)


def test_aci_too_small_section_is_flagged():
    """Required V_s beyond 0.66√f'_c·b_w·d → anomaly, never a fabricated stirrup."""
    out = _result({
        "code": "ACI", "solve_for": "links",
        "b": 200.0, "d": 300.0, "V_Ed": 700.0, "fck": 25.0, "fyk": 500.0,
    })
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("small" in lim.lower() or "exceed" in lim.lower() for lim in out.get("limitations", []))
    # Even the honest-failure assumptions name the code actually run — no EC2
    # copy on an ACI run.
    assert all("EC2" not in a and "BS EN" not in a for a in out["assumptions"])


def test_aci_capacity_with_real_effective_depth():
    """ACI capacity on the worked-example section: links 157 mm² @ 200 mm,
    d = 450 → V_c = 125.70 kN, V_s = 176.62 kN,
    φV_n = 0.75·(125.70 + 176.62) = 226.75 kN. Grounds the authored ACI
    capacity example (RC_BEAM_SHEAR_ACI_CAPACITY_EXAMPLE)."""
    out = _result(
        {
            "code": "ACI", "solve_for": "capacity",
            "b": 300.0, "d": 450.0, "Asw": 157.0, "s": 200.0, "fck": 30.0, "fyk": 500.0,
        },
        cite="ACI 318-19, §22.5",
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["V_Rd"], 226.75, abs_tol=0.05)
    assert math.isclose(vals["V_c"], 125.70, abs_tol=0.05)
    assert math.isclose(vals["V_s"], 176.62, abs_tol=0.05)
    assert math.isclose(vals["asw_s"], 0.785, abs_tol=0.001)
    # With the ACI citation passed, every step cites ACI — never EC2.
    assert all("ACI 318" in s["citation"] for s in out["steps"])
    assert all("EC2" not in a and "BS EN" not in a for a in out["assumptions"])


# ── T / L (flanged) sections — web governs shear ──────────────────────────────

def test_ec2_tbeam_uses_web_width():
    """A T-section's shear check uses b_w, so its result equals the rectangular
    section of that web width."""
    t = _result({
        "code": "EC2", "solve_for": "links", "shape": "T",
        "b": 800.0, "bw": 300.0, "d": 500.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 500.0,
    })
    rect = _result({
        "code": "EC2", "solve_for": "links",
        "b": 300.0, "d": 500.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 500.0,
    })
    assert t["status"] == "ok"
    tv = {r["key"]: r["value"] for r in t["results"]}
    rv = {r["key"]: r["value"] for r in rect["results"]}
    assert math.isclose(tv["asw_s"], rv["asw_s"], abs_tol=1e-6)


# ── Validation / ill-posed inputs ─────────────────────────────────────────────

def test_rejects_negative_geometry():
    module = registry.get("struct.rc_beam_shear")
    bad = module.run({"code": "EC2", "solve_for": "links", "b": -300.0, "d": 500.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 500.0})
    assert bad["status"] == "validation_error"


def test_capacity_requires_links():
    module = registry.get("struct.rc_beam_shear")
    bad = module.run({"code": "EC2", "solve_for": "capacity", "b": 300.0, "d": 500.0, "fck": 30.0, "fyk": 500.0})
    assert bad["status"] == "validation_error"


def test_design_forbids_supplying_links():
    module = registry.get("struct.rc_beam_shear")
    bad = module.run({"code": "EC2", "solve_for": "links", "b": 300.0, "d": 500.0, "V_Ed": 400.0, "Asw": 100.0, "s": 200.0, "fck": 30.0, "fyk": 500.0})
    assert bad["status"] == "validation_error"


def test_tbeam_missing_web_rejected():
    module = registry.get("struct.rc_beam_shear")
    bad = module.run({"code": "EC2", "solve_for": "links", "shape": "T", "b": 800.0, "d": 500.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 500.0})
    assert bad["status"] == "validation_error"


# ── BS 8110-1:1997 §3.4.5 (v_c + links, Table 3.7/3.8) ──────────────────────────

def _result_bs8110(inputs):
    module = registry.get("struct.rc_beam_shear")
    assert module is not None, "struct.rc_beam_shear should be registered"
    return module.run(inputs, standard_citation="BS 8110-1:1997, §3.4.5")


def test_bs8110_design_matches_hand_calc():
    """BS 8110 golden (all by hand): b_w = 300, d = 500, V_Ed = 400 kN,
    f_cu = 30, f_yv = 460, A_sl = 1470.
    100A_s/(b_v d) = 0.98; (400/d)^(1/4) = 0.9457 → floored at 1.0 (links give ≥ 0.4)
    v_c = 0.79·0.98^(1/3)·1.0/1.25·(30/25)^(1/3) = 0.6671 N/mm²
    v = 400·10³/(300·500) = 2.6667 > v_c + 0.4 → designed links
    A_sw/s = 300·(2.6667 − 0.6671)/(0.87·460) = 1.4989 mm²/mm
    V_Rd,max = min(0.8·30, 5)·300·500/10³ = 750.00 kN."""
    out = _result_bs8110({
        "code": "BS8110", "solve_for": "links",
        "b": 300.0, "d": 500.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 460.0,
        "Asl": 1470.0,
    })
    assert out["status"] == "ok"
    assert out["results"][0]["key"] == "asw_s"  # solved unknown first
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["asw_s"], 1.4989, abs_tol=0.001)
    assert math.isclose(vals["V_c"], 100.06, abs_tol=0.3)
    assert math.isclose(vals["V_Rd_max"], 750.00, abs_tol=0.5)
    # BS 8110 draws stirrups, not a truss: the plot is shear_stirrups,
    # with a DISPLAY spacing (2-leg H10, A_sw 157 mm² ÷ A_sw/s) — the
    # design solves only A_sw/s, so no spacing exists to draw.
    plot = out["plots"][0]
    assert plot["kind"] == "shear_stirrups"
    assert plot["code"] == "BS8110"
    assert "theta_deg" not in plot and "z" not in plot
    assert math.isclose(plot["s"], 157.0 / 1.4989, abs_tol=0.5)
    assert plot["s_source"] == "display"
    assert math.isclose(plot["asw"], 157.0, abs_tol=0.01)
    assert math.isclose(plot["vc"], 0.6671, abs_tol=0.001)
    assert math.isclose(plot["V_c"], 100.06, abs_tol=0.3)
    assert math.isclose(plot["V_s"], 299.94, abs_tol=0.5)
    assert math.isclose(plot["s_max"], 375.0, abs_tol=0.1)
    assert plot["s_exceeds_max"] is False
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["resists_design_shear"] is True
    assert checks["links_above_minimum"] is True
    assert checks["web_not_crushed"] is True
    # f_yv is the value actually used; BS 8110 has no α_cc and no θ.
    fyv = [p for p in out["parameters"] if p["symbol"] == "f_{yv}"]
    assert len(fyv) == 1 and fyv[0]["role"] == "derived" and fyv[0]["value"] == "460"
    assert all(p["symbol"] != r"\alpha_{cc}" for p in out["parameters"])
    assert "theta" not in vals
    assert all("BS 8110" in s["citation"] for s in out["steps"])
    assert all("EC2" not in a and "BS EN" not in a and "ACI" not in a for a in out["assumptions"])


def test_bs8110_design_min_links_band():
    """V_Ed = 100 kN → v = 0.6667, 0.5v_c = 0.3335 < v < v_c + 0.4 = 1.0671 →
    minimum links: A_sw/s = 0.4·300/(0.87·460) = 0.2999 mm²/mm."""
    out = _result_bs8110({
        "code": "BS8110", "solve_for": "links",
        "b": 300.0, "d": 500.0, "V_Ed": 100.0, "fck": 30.0, "fyk": 460.0,
        "Asl": 1470.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["asw_s"], 0.2999, abs_tol=0.001)
    band = next(s for s in out["steps"] if s["label"] == "Shear band (BS 8110-1 Table 3.7)")
    assert "minimum links" in band["substituted"]
    # Minimum links need so little steel that the display 2-leg H10 set
    # would sit wider than the §3.4.5.5 maximum — the plot flags it
    # instead of silently drawing an illegal spacing.
    plot = out["plots"][0]
    assert plot["kind"] == "shear_stirrups"
    assert plot["s_source"] == "display"
    assert math.isclose(plot["s"], 157.0 / 0.2999, abs_tol=0.5)
    assert plot["s_exceeds_max"] is True
    assert math.isclose(plot["s_max"], 375.0, abs_tol=0.1)


def test_bs8110_capacity_round_trip():
    """Analyse with the designed links (A_sw/s = 1.4989, s = 200 → A_sw = 299.78)
    at d = 500 → V_Rd should recover ≈ 400 kN."""
    s = 200.0
    asw = 1.4989 * s  # 299.78 mm²
    out = _result_bs8110({
        "code": "BS8110", "solve_for": "capacity",
        "b": 300.0, "d": 500.0, "Asw": asw, "s": s, "fck": 30.0, "fyk": 460.0,
        "Asl": 1470.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["V_Rd"], 400.0, abs_tol=0.5)


def test_bs8110_capacity_matches_hand_calc():
    """Links 157 mm² @ 200 mm, d = 450 → v_s = 1.0472 N/mm², v_c = 0.6909,
    V_c = 93.28 kN, V_s = 141.37 kN, V_Rd = 234.65 kN (hand calc)."""
    out = _result_bs8110({
        "code": "BS8110", "solve_for": "capacity",
        "b": 300.0, "d": 450.0, "Asw": 157.0, "s": 200.0, "fck": 30.0, "fyk": 460.0,
        "Asl": 1470.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["V_Rd"], 234.65, abs_tol=0.05)
    assert math.isclose(vals["V_c"], 93.28, abs_tol=0.05)
    assert math.isclose(vals["V_s"], 141.37, abs_tol=0.05)
    # Capacity mode draws the links actually supplied: the input
    # spacing s = 200 mm (source "input"), not a display spacing.
    plot = out["plots"][0]
    assert plot["kind"] == "shear_stirrups"
    assert plot["code"] == "BS8110"
    assert math.isclose(plot["s"], 200.0, abs_tol=0.01)
    assert plot["s_source"] == "input"
    assert math.isclose(plot["asw"], 157.0, abs_tol=0.01)
    assert math.isclose(plot["vc"], 0.6909, abs_tol=0.001)
    assert math.isclose(plot["V_c"], 93.28, abs_tol=0.05)
    assert math.isclose(plot["V_s"], 141.37, abs_tol=0.05)
    assert math.isclose(plot["s_max"], 337.5, abs_tol=0.1)
    assert plot["s_exceeds_max"] is False
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["links_spacing_ok"] is True  # s = 200 ≤ 0.75·450
    assert checks["links_above_minimum"] is True


def test_bs8110_fyv_capped_at_460():
    """f_y = 500 must not enter the link maths: §3.4.5.1 caps f_yv at 460, so
    the design is identical to the f_y = 460 run and the step says so."""
    out = _result_bs8110({
        "code": "BS8110", "solve_for": "links",
        "b": 300.0, "d": 500.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 500.0,
        "Asl": 1470.0,
    })
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["asw_s"], 1.4989, abs_tol=0.001)
    first = out["steps"][0]
    assert "capped" in first["substituted"]
    fyv = [p for p in out["parameters"] if p["symbol"] == "f_{yv}"]
    assert fyv[0]["value"] == "460"


def test_bs8110_web_crushing_is_flagged():
    """v = 900·10³/(200·300) = 15 N/mm² > min(0.8·25, 5) = 5 → anomaly, no number."""
    out = _result_bs8110({
        "code": "BS8110", "solve_for": "links",
        "b": 200.0, "d": 300.0, "V_Ed": 900.0, "fck": 25.0, "fyk": 460.0,
        "Asl": 1470.0,
    })
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("crush" in lim.lower() for lim in out.get("limitations", []))
    assert all("EC2" not in a and "BS EN" not in a and "ACI" not in a for a in out["assumptions"])


def test_bs8110_requires_longitudinal_steel():
    """v_c needs A_sl: a BS 8110 run without it is a validation error, not a
    silent v_c = 0."""
    module = registry.get("struct.rc_beam_shear")
    bad = module.run({
        "code": "BS8110", "solve_for": "links",
        "b": 300.0, "d": 500.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 460.0,
    })
    assert bad["status"] == "validation_error"


def test_bs8110_depth_factor_floor_067():
    """Deep beam (d = 2500) with links below the Table 3.7 minimum: the links
    provide 0.1457 N/mm² (< 0.4), so the (400/d)^(1/4) floor is 0.67, not 1.0 —
    v_c = 0.79·0.196^(1/3)·0.67/1.25·(30/25)^(1/3) = 0.2615 N/mm² (hand calc).
    The run itself fails (links below minimum) — the step still pins the floor."""
    out = _result_bs8110({
        "code": "BS8110", "solve_for": "capacity",
        "b": 300.0, "d": 2500.0, "Asw": 50.0, "s": 500.0, "fck": 30.0, "fyk": 460.0,
        "Asl": 1470.0,
    })
    assert out["status"] == "anomaly"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["links_above_minimum"] is False
    vc_step = next(s for s in out["steps"] if s["label"] == "Design concrete shear stress (BS 8110-1 Table 3.8)")
    assert math.isclose(vc_step["value"], 0.2615, abs_tol=0.001)
    assert "0.67" in vc_step["substituted"]


# ── Table links: Table 3.7 reference lives in the step note, never in KaTeX ──
# (owner live test 2026-12-05: the Table 3.7 minimum sat inside the
# A_sw/s KaTeX expression, where it could never be tapped.)

def _bs8110_owner_case():
    return _result_bs8110({
        "code": "BS8110", "solve_for": "links",
        "b": 250.0, "d": 450.0, "V_Ed": 200.0, "fck": 25.0, "fyk": 460.0,
        "Asl": 1248.0,
    })


def test_bs8110_link_intensity_reference_is_in_note_not_expression():
    """Owner shear case: the Table 3.7 minimum moved from the KaTeX
    expression into the note; A_sw/s stays 0.7019 mm²/mm."""
    out = _bs8110_owner_case()
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["asw_s"], 0.7019, abs_tol=0.0001)
    step = next(s for s in out["steps"] if s["formula_id"] == "bs8110_asw_req")
    assert "Table" not in step["expression"]
    assert step["note"] == "A_sw/s is the larger of this formula and the BS 8110-1 Table 3.7 minimum"


def test_bs8110_link_intensity_step_states_link_shear():
    """V_s = 126.4 kN was an intermediate that rendered nowhere; the link
    step now states it with the V_Rd = V_c + V_s breakdown (V_c 73.6 kN
    already surfaces in the v_c step; V_Rd,max 562.5 kN in step 0)."""
    out = _bs8110_owner_case()
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["V_Rd"], 200.0, abs_tol=0.05)
    step = next(s for s in out["steps"] if s["formula_id"] == "bs8110_asw_req")
    assert "V_s = 126.4 kN → V_Rd = V_c + V_s = 73.6 + 126.4 = 200.0 kN" in step["substituted"]
