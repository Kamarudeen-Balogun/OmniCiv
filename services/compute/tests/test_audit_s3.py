"""Audit S3 tests — ACI 318-19 Table 22.5.5.1 row (c) one-way shear.

The engine used row (a), v_c = 0.17λ√f'_c, for footings and pile caps.
Footings and pile caps carry no shear reinforcement (A_v = 0 < A_v,min),
so row (c) applies:

    v_c = min(0.66·λ_s·λ·ρ_w^(1/3), 0.42)·√f'_c,
    λ_s = 1.0 for footings (ACI §13.2.6.2), λ = 1.0 (normalweight),
    ρ_w = A_s/(b·d) capped at 0.02, φ = 0.75.

Every expected value below is a hand calculation (independent arithmetic,
not engine output), stated in the test docstring. Row (a) values are shown
for the contrast where the audit quantified them.

Hand-calc reference (f'_c = 30 MPa, √30 = 5.4772):
* ρ_w = 0.005, b = 1000 mm, d = 400 mm (audit check case):
  v_c = 0.66·0.005^(1/3)·√30 = 0.66·0.17100·5.4772 = 0.6182 MPa
  → V_c = 0.6182·1000·400/10³ = 247.3 kN; φV_c = 185.4 kN.
  Row (a) gave V_c = 0.9311·1000·400/10³ = 372.5 kN.
* ρ_w = 0.002, same section: v_c = 0.66·0.12599·5.4772 = 0.4555 MPa
  → V_c = 182.2 kN, φV_c = 136.6 kN — row (a) 372.5 kN is 2.04× that.
* ρ_w = 0.02 (the cap): v_c = 0.66·0.27144·5.4772 = 0.9813 MPa, still
  below the 0.42√f'_c cap of 2.3004 MPa. The 0.42 cap can never govern
  for footings: the largest row-(c) coefficient at ρ_w = 0.02 is
  0.66·0.02^(1/3) = 0.179 < 0.42, so the cap branch is exercised and
  stated but never bites — see test_aci_row_c_042_cap_cannot_govern.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry


def _run(module_key, inputs, citation="ACI 318-19, Ch. 13"):
    module = registry.get(module_key)
    assert module is not None, f"{module_key} should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _oneway_step(out):
    return next(s for s in out["steps"] if s["label"].startswith("One-way (beam) shear"))


def _assert_row_c_wording(step):
    """Phase 1 stated-conditions wording for the ACI one-way step: the row
    is named, the ρ_w cap branch is stated, and the 0.42 cap branch is
    stated with which term governs."""
    assert "Table 22.5.5.1 row (c)" in step["substituted"]
    assert "no shear reinforcement (A_v = 0 < A_v,min), so row (c) applies" in step["substituted"]
    assert "0.66" in step["expression"] and "0.17" not in step["expression"]
    assert "λ_s = 1.0 for footings, ACI §13.2.6.2, so the size effect does not reduce v_c" in step["substituted"]


# ── The audit check case ──────────────────────────────────────────────────────

def test_audit_check_case_row_c_gives_247kN():
    """f'_c = 30, ρ_w = 0.005, b = 1000, d = 400: row (c) V_c = 247.3 kN
    (audit: 247 kN), φV_c = 185.4 kN — not row (a)'s 372.5 kN.
    Strip check mode, As_prov = 0.005·1000·400 = 2000 mm²/m."""
    out = _run("struct.strip_footing", {
        "solve_for": "check", "code": "ACI", "N_Ed": 180.0, "q_allow": 150.0,
        "B": 1200.0, "t": 300.0, "d": 400.0, "h": 500.0,
        "As_prov": 2000.0, "fck": 30.0, "fyk": 420.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    # φV_c = 0.75 · 0.6182 · 1000 · 400 / 10³ = 185.4 kN; nominal
    # V_c = 185.4 / 0.75 = 247.3 kN.
    assert math.isclose(vals["V_Rd"], 185.4, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"] / 0.75, 247.3, abs_tol=0.5)
    s = _oneway_step(out)
    _assert_row_c_wording(s)
    assert "ρ_w = 0.0050 — below the cap of 0.02, so the cap does not bite" in s["substituted"]
    assert "v_c = 0.66λ_sλρ_w^(1/3)√f'_c = 0.66·1.0·1.0·0.0050^(1/3)·√30 = 0.6182 MPa" in s["substituted"]
    assert "below the 0.42√f'_c cap of 2.3004 MPa, so the cap does not bite" in s["substituted"]


def test_rho_0002_shows_twofold_correction():
    """ρ_w = 0.002, same section: row (c) φV_c = 136.6 kN while row (a)
    would give φV_c = 0.75·0.9311·400 = 279.3 kN — a 2.04× overstatement.
    As_prov = 0.002·1000·400 = 800 mm²/m (h = 440 mm keeps the ACI
    minimum, 0.0018·1000·440 = 792 mm²/m, below the provided steel)."""
    out = _run("struct.strip_footing", {
        "solve_for": "check", "code": "ACI", "N_Ed": 180.0, "q_allow": 150.0,
        "B": 1200.0, "t": 300.0, "d": 400.0, "h": 440.0,
        "As_prov": 800.0, "fck": 30.0, "fyk": 420.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    # v_c = 0.66·0.002^(1/3)·√30 = 0.4555 MPa → φV_c = 0.75·0.4555·400 = 136.6 kN.
    assert math.isclose(vals["V_Rd"], 136.6, abs_tol=0.5)
    assert 279.3 / vals["V_Rd"] > 2.0  # row (a) overstated by more than 2× here
    s = _oneway_step(out)
    _assert_row_c_wording(s)
    assert "ρ_w = 0.0020 — below the cap of 0.02, so the cap does not bite" in s["substituted"]


# ── The 0.42 cap and the ρ_w cap ──────────────────────────────────────────────

def test_rho_above_002_is_capped():
    """ρ_w,raw = 0.0300 > 0.02: the 0.02 cap is used, so v_c = 0.9813 MPa
    and φV_c = 0.75·0.9813·400 = 294.4 kN — the same as at ρ_w = 0.02.
    As_prov = 0.0300·1000·400 = 12000 mm²/m."""
    out = _run("struct.strip_footing", {
        "solve_for": "check", "code": "ACI", "N_Ed": 180.0, "q_allow": 150.0,
        "B": 1200.0, "t": 300.0, "d": 400.0, "h": 500.0,
        "As_prov": 12000.0, "fck": 30.0, "fyk": 420.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["V_Rd"], 294.4, abs_tol=0.5)
    s = _oneway_step(out)
    _assert_row_c_wording(s)
    assert "ρ_w = 0.0300 — above the cap of 0.02, so 0.0200 is used" in s["substituted"]
    assert "v_c = 0.66λ_sλρ_w^(1/3)√f'_c = 0.66·1.0·1.0·0.0200^(1/3)·√30 = 0.9813 MPa" in s["substituted"]


def test_aci_row_c_042_cap_cannot_govern_for_footings():
    """At the largest admissible ρ_w (0.02) the calculated term is
    0.9813 MPa against the 0.42√f'_c cap of 2.3004 MPa — the cap does not
    bite, and it cannot bite for any footing: max 0.66·0.02^(1/3) = 0.179
    < 0.42. The step must still state the comparison (Phase 1 rule), so
    this test pins the evaluated-but-not-governing branch rather than a
    governing case that cannot exist."""
    out = _run("struct.strip_footing", {
        "solve_for": "check", "code": "ACI", "N_Ed": 180.0, "q_allow": 150.0,
        "B": 1200.0, "t": 300.0, "d": 400.0, "h": 500.0,
        "As_prov": 8000.0, "fck": 30.0, "fyk": 420.0,  # ρ_w = 0.0200 exactly
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["V_Rd"], 294.4, abs_tol=0.5)
    s = _oneway_step(out)
    assert "ρ_w = 0.0200 — below the cap of 0.02, so the cap does not bite" in s["substituted"]
    assert "v_c = 0.66λ_sλρ_w^(1/3)√f'_c = 0.66·1.0·1.0·0.0200^(1/3)·√30 = 0.9813 MPa — below the 0.42√f'_c cap of 2.3004 MPa, so the cap does not bite" in s["substituted"]
    # The bound itself, by hand: 0.66·0.02^(1/3) = 0.1792 < 0.42.
    assert 0.66 * 0.02 ** (1.0 / 3.0) < 0.42


# ── One corrected golden per module ───────────────────────────────────────────

def test_pad_footing_aci_oneway_is_row_c():
    """Pad golden (design, f'_c = 30): A_s,req = 1170.0 mm²/m governs,
    ρ_w = 1170/(1000·550) = 0.00213 → v_c = 0.4649 MPa →
    φV_c = 0.75·0.4649·2850·550/10³ = 546.6 kN (was 1094.7 kN)."""
    out = _run("struct.pad_footing", {
        "code": "ACI", "N_Ed": 1200.0, "q_allow": 150.0, "bc": 400.0,
        "d": 550.0, "h": 650.0, "fck": 30.0, "fyk": 420.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["V_Rd"], 546.6, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 284.2, abs_tol=0.5)
    _assert_row_c_wording(_oneway_step(out))
    assert "ρ_w = 0.0021 — below the cap of 0.02, so the cap does not bite" in _oneway_step(out)["substituted"]


def test_strip_footing_aci_oneway_is_row_c():
    """Strip golden (design, f'_c = 30): A_s,req = 810.0 mm²/m governs,
    ρ_w = 810/(1000·350) = 0.00231 → v_c = 0.4782 MPa →
    φV_c = 0.75·0.4782·1000·350/10³ = 125.5 kN (was 244.4 kN)."""
    out = _run("struct.strip_footing", {
        "code": "ACI", "N_Ed": 180.0, "q_allow": 150.0, "t": 300.0,
        "d": 350.0, "h": 450.0, "fck": 30.0, "fyk": 420.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["V_Rd"], 125.5, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 15.0, abs_tol=0.5)
    _assert_row_c_wording(_oneway_step(out))
    assert "ρ_w = 0.0023 — below the cap of 0.02, so the cap does not bite" in _oneway_step(out)["substituted"]


def test_combined_footing_aci_oneway_is_row_c():
    """Combined golden (design, f'_c = 30): governing section x = 2611 mm
    (d from column 2's inner face — audit W1 moved the sections from the
    column centres, x = 2811 mm, to the faces; V_Ed 522.3 → 421.1 kN),
    width 3400 mm, A_s,long = 3978 mm² → 1170.0 mm²/m, ρ_w = 0.00213 →
    v_c = 0.4649 MPa → φV_c = 0.75·0.4649·3400·550/10³ = 652.1 kN
    (was 1305.9 kN)."""
    out = _run("struct.combined_footing", {
        "code": "ACI", "N1": 900.0, "N2": 1200.0, "s": 3000.0, "bc1": 400.0,
        "q_allow": 150.0, "d": 550.0, "h": 650.0, "fck": 30.0, "fyk": 420.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["V_Rd"], 652.1, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 421.1, abs_tol=0.5)
    s = _oneway_step(out)
    _assert_row_c_wording(s)
    assert "governing: x = 2611 mm (highest utilisation)" in s["substituted"]
    assert "ρ_w = 0.0021 — below the cap of 0.02, so the cap does not bite" in s["substituted"]


def test_raft_foundation_aci_oneway_is_row_c():
    """Raft golden (check, f'_c = 30, As_prov = 1500 mm²/m):
    ρ_w = 1500/(1000·600) = 0.00250 → v_c = 0.4906 MPa →
    φV_c = 0.75·0.4906·600 = 220.8 kN/m (was 419.0 kN/m).
    Design mode on the same loads: A_s,req = 1260.0 mm²/m governs,
    ρ_w = 0.00210 → v_c = 0.4629 MPa → φV_c = 208.3 kN/m."""
    check = _run("struct.raft_foundation", {
        "solve_for": "check", "code": "ACI", "N_total": 6000.0, "q_allow": 150.0,
        "B": 20000.0, "L": 15000.0, "N_col": 1200.0, "bc": 400.0,
        "edge_B": 1500.0, "edge_L": 1500.0, "d": 600.0, "h": 700.0,
        "As_prov": 1500.0, "fck": 30.0, "fyk": 420.0,
    })
    assert check["status"] == "ok"
    assert math.isclose(_vals(check)["V_Rd"], 220.8, abs_tol=0.5)
    assert math.isclose(_vals(check)["V_Ed"], 18.0, abs_tol=0.05)
    _assert_row_c_wording(_oneway_step(check))
    assert "ρ_w = 0.0025 — below the cap of 0.02, so the cap does not bite" in _oneway_step(check)["substituted"]

    design = _run("struct.raft_foundation", {
        "code": "ACI", "N_total": 6000.0, "q_allow": 150.0, "N_col": 1200.0,
        "bc": 400.0, "edge_B": 1500.0, "edge_L": 1500.0, "d": 600.0,
        "h": 700.0, "fck": 30.0, "fyk": 420.0,
    })
    assert design["status"] == "ok"
    assert math.isclose(_vals(design)["V_Rd"], 208.3, abs_tol=0.5)
    _assert_row_c_wording(_oneway_step(design))
    assert "ρ_w = 0.0021 — below the cap of 0.02, so the cap does not bite" in _oneway_step(design)["substituted"]


def test_pile_cap_aci_oneway_is_row_c():
    """Pile-cap golden (ACI, cap 3000×3000 mm, d = 600 mm,
    cap_As_prov = 4000 mm² → 1333.3 mm²/m): ρ_w = 1333.3/(1000·600)
    = 0.00222; λ_s = √(2/(1+600/254)) = 0.7713 (§22.5.5.1.3 — the
    §13.2.6.2 λ_s = 1.0 exemption is for footings on soil, not pile
    caps) → v_c = 0.66·0.7713·ρ_w^(1/3)·√30 = 0.3638 MPa →
    φV_c = 0.75·0.3638·3000·600/10³ = 491.2 kN (was 636.8 kN with
    λ_s = 1.0). One-way shear now governs the cap utilisation
    (600/491.2 = 1.222 vs steel 1260/1333.3 = 0.945), so the cap
    FAILS one-way shear and cap_utilization is 1.222."""
    out = _run("geotech.pile_capacity", {
        "code": "ACI", "solve_for": "capacity", "soil": "clay",
        "D": 0.6, "L": 40.0, "cu": 60.0, "cu_base": 80.0,
        "alpha": 0.7, "Nc": 9.0, "FS": 2.5, "Q": 1200.0,
        "cap_B": 3000.0, "cap_L": 3000.0, "cap_bc": 400.0, "cap_hc": 400.0,
        "cap_d": 600.0, "cap_h": 700.0, "cap_fck": 30.0, "cap_fyk": 420.0,
        "cap_As_prov": 4000.0, "cap_n_piles": 4, "cap_spacing": 2400.0,
    })
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["cap_V_Rd"], 491.2, abs_tol=0.5)
    assert math.isclose(vals["cap_V_Ed"], 600.0, abs_tol=0.05)
    assert math.isclose(vals["cap_utilization"], 1.222, abs_tol=0.002)
    step = _oneway_step(out)
    assert "Table 22.5.5.1 row (c)" in step["substituted"]
    assert "no shear reinforcement (A_v = 0 < A_v,min), so row (c) applies" in step["substituted"]
    assert "0.66" in step["expression"] and "0.17" not in step["expression"]
    assert "λ_s = √(2/(1+d/254)) = 0.7713" in step["substituted"]
    assert "not pile caps" in step["substituted"]
    assert "ρ_w = 0.0022 — below the cap of 0.02, so the cap does not bite" in step["substituted"]
