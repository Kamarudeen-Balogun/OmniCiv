"""Golden test for struct.rc_beam_shear (EC2 variable-strut + ACI 318 V_c+V_s).

Verifies the module: (a) is registered, (b) reproduces the hand calculation for
both codes and both solve targets, (c) returns a Worked Calculation trace with a
strut-and-tie plot, (d) is reproducible, (e) rejects invalid / ill-posed inputs,
(f) flags a web-crushing / too-small section instead of fabricating a number,
(g) design↔analysis round-trips are consistent.

Golden section (all by hand):
    b_w = 300 mm, d = 500 mm, f_ck/f'_c = 30 MPa, f_ywk/f_yt = 500 MPa

EC2 (α_cc = 1.0, γ_c = 1.5, γ_s = 1.15):
    z = 0.9d = 450 mm ;  f_cd = 30/1.5 = 20.0 ;  f_ywd = 500/1.15 = 434.783
    ν₁ = 0.6(1 − 30/250) = 0.528
    V_Rd,max(cot θ = 2.5) = 300·450·0.528·20.0 / 2.9 = 491.59 kN
    Design V_Ed = 400 kN ≤ 491.59 → θ = 21.8° (cot θ = 2.5)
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
    assert math.isclose(vals["V_Rd_max"], 491.59, abs_tol=0.5)
    # α_cc is stated in Given even when it is the engine default (1.0): the
    # value that moves f_cd must never be invisible on the result page.
    acc = [p for p in out["parameters"] if p["symbol"] == r"\alpha_{cc}"]
    assert len(acc) == 1 and acc[0]["role"] == "given" and acc[0]["value"] == "1"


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
    V_Ed = 400 kN. Engine default α_cc stays 1.0 (EC2 recommended value) —
    this run supplies 0.85 explicitly.
    V_Rd,max(θ=21.8°) = 300·405·0.528·17/2.9 = 376.06 kN < 400, so the strut
    steepens to θ = 23.59° and A_sw/s = 0.9921 mm²/mm (the audit's 0.9086 is
    the α_cc = 1.0 value, verified separately below)."""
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


def test_ec2_design_alpha_cc_1_gives_audit_wt07_value():
    """Cross-check: with the engine default α_cc = 1.0 (and d = 450),
    V_Rd,max = 442.43 kN ≥ 400, so θ stays 21.8° and A_sw/s = 0.9086 mm²/mm —
    the WT-07-only value (before the α_cc correction)."""
    out = _result({
        "code": "EC2", "solve_for": "links",
        "b": 300.0, "d": 450.0, "V_Ed": 400.0, "fck": 30.0, "fyk": 500.0,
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
