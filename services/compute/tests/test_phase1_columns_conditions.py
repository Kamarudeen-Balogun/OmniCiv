"""Phase 1 stated-conditions — columns pass.

Every conditional step in the column calculations states the condition tested,
the numbers compared, the branch taken and the clause — phrased for the exact
condition happening, whether it bites or not. Step text only: the goldens are
pinned in test_rc_column.py / test_column_buckling.py / test_steel_column.py
and in the golden tests at the end of this file; the numbers below are the
engine's own outputs, asserted so a future edit that moves a value fails here.

Modules: rc_column (BS 8110 / EC2 / ACI), column_buckling (Euler, EC3, AISC),
steel_column (BS 5950-1 §4.7 Perry-Robertson).
"""

from omniciv_compute.core import registry

_RC = registry.get("struct.rc_column")
_BUCK = registry.get("struct.column_buckling")
_STEEL = registry.get("struct.steel_column")
_FLEX = registry.get("struct.rc_beam_flexure")


def _rc(code, N_Ed=200.0, **kw):
    base = {
        "shape": "rectangular", "code": code,
        "b": 300.0, "h": 500.0, "cover": 50.0,
        "As1": 1470.0, "As2": 1470.0,
        "fck": 30.0, "fyk": 500.0,
        "N_Ed": N_Ed, "M_Ed": 100.0,
    }
    base.update(kw)
    return _RC.run(base, standard_citation="test")


def _step(out, label):
    return next(s for s in out["steps"] if s["label"] == label)


def _text(out, label):
    return _step(out, label)["substituted"]


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── rc_column: EC2 stress block ─────────────────────────────────────────────

def test_ec2_block_constant_factors_below_c50():
    txt = _text(_rc("EC2"), "Design strengths and stress-block factors (EC2)")
    assert "f_ck = 30 MPa ≤ 50 MPa, so λ, η stay at their constant values" in txt
    assert "λ = 0.800, η = 1.000" in txt


def test_ec2_block_reduces_above_c50():
    txt = _text(_rc("EC2", fck=60.0), "Design strengths and stress-block factors (EC2)")
    assert "f_ck = 60 MPa > 50 MPa, so λ and η reduce with strength" in txt
    assert "λ = 0.775, η = 0.950" in txt


# ── rc_column: ACI β₁ ───────────────────────────────────────────────────────

def test_aci_beta1_stays_at_085_below_28mpa():
    txt = _text(_rc("ACI", fck=25.0), "Design strengths and Whitney block (ACI 318)")
    assert "f'_c = 25 MPa ≤ 28 MPa, so β₁ stays at 0.85" in txt


def test_aci_beta1_reduces_above_28mpa():
    txt = _text(_rc("ACI", fck=40.0), "Design strengths and Whitney block (ACI 318)")
    assert "f'_c = 40 MPa > 28 MPa, so β₁ reduces 0.05 per 7 MPa above 28 MPa" in txt
    assert "β₁ = 0.7643" in txt


def test_aci_beta1_hits_065_floor():
    txt = _text(_rc("ACI", fck=60.0), "Design strengths and Whitney block (ACI 318)")
    assert "and has hit its 0.65 floor (β₁ = 0.6500)" in txt


# ── rc_column: ACI φ and region ─────────────────────────────────────────────

def test_aci_phi_tension_controlled():
    txt = _text(_rc("ACI", N_Ed=500.0), "Moment capacity at the axial demand")
    assert "ε_t = 0.00780 ≥ 0.005, so tension-controlled — φ = 0.900" in txt
    assert "tension-controlled (N_Ed = 500 kN < N_bal = 974.4 kN" in txt


def test_aci_phi_transition():
    txt = _text(_rc("ACI", N_Ed=850.0), "Moment capacity at the axial demand")
    assert "ε_ty = 0.00250 < ε_t = 0.00473 < 0.005, so transition" in txt
    assert "φ interpolates between 0.65 and 0.90 (φ = 0.873)" in txt


def test_aci_phi_compression_controlled():
    txt = _text(_rc("ACI", N_Ed=2500.0), "Moment capacity at the axial demand")
    assert "ε_t = -0.00021 ≤ ε_ty = 0.00250, so compression-controlled — φ = 0.650" in txt
    assert "compression-controlled (N_Ed = 2500 kN > N_bal = 974.4 kN" in txt


def test_balanced_point_states_phi_boundary():
    # N_bal is the balanced axial load; running at it must land on the boundary.
    txt = _text(_rc("ACI", N_Ed=974.4), "Balanced point (extreme steel yields as concrete crushes)")
    assert "at the balanced point ε_t = ε_ty = 0.00250, so φ = 0.650" in txt
    assert "the compression-controlled boundary" in txt
    cap = _text(_rc("ACI", N_Ed=974.4), "Moment capacity at the axial demand")
    assert "at the balanced point (N_Ed = 974.4 kN ≈ N_bal = 974.4 kN)" in cap


# ── rc_column: BS 8110 minimum steel + bar count ───────────────────────────

def test_bs8110_min_steel_met_does_not_govern():
    txt = _text(_rc("BS8110", fck=30.0, fyk=460.0), "Minimum compression steel (BS 8110-1 Table 3.25)")
    assert "A_st = 2940 mm² ≥ A_st,min" in txt
    assert "the minimum is met — it does not govern" in txt


def test_bs8110_min_steel_governs_when_small():
    txt = _text(
        _rc("BS8110", fck=30.0, fyk=460.0, As1=200.0, As2=200.0),
        "Minimum compression steel (BS 8110-1 Table 3.25)",
    )
    assert "A_st = 400 mm² < A_st,min" in txt
    assert "the minimum governs — the steel must be increased to at least A_st,min = 600.0 mm²" in txt


def _circular_bs(n_bars):
    return _rc(
        "BS8110", fck=30.0, fyk=460.0,
        shape="circular", D=500.0, n_bars=n_bars, As_total=3216.0, N_Ed=1000.0,
    )


def test_bs8110_circular_bar_count_met():
    out = _circular_bs(8)
    txt = _text(out, "Minimum compression steel (BS 8110-1 Table 3.25)")
    assert "n = 8 ≥ 6 — met" in txt
    assert "Ø = 22.6 mm ≥ 12 mm — met" in txt
    assert out["status"] == "ok"


def test_bs8110_circular_bar_count_fails_and_is_stated():
    out = _circular_bs(4)
    txt = _text(out, "Minimum compression steel (BS 8110-1 Table 3.25)")
    assert "n = 4 < 6 — FAILS the §3.12.5.3 minimum of 6 bars" in txt
    assert "Ø = 32.0 mm ≥ 12 mm — met" in txt
    assert out["status"] == "anomaly"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["min_bars_bs8110"] is False


# ── rc_column: squash caps ──────────────────────────────────────────────────

def test_squash_cap_aci_is_the_tied_cap_not_the_squash():
    txt = _text(_rc("ACI"), "Squash load and pure-tension anchors")
    assert "φ·0.80·P₀ = 2714.4 kN < N₀ = 5220.0 kN, so the tied-column cap — not the squash — limits the axial load" in txt


def test_squash_cap_bs8110_eq38():
    txt = _text(_rc("BS8110", fck=30.0, fyk=460.0), "Squash load and pure-tension anchors")
    assert "eq 38 (no significant moment): N ≤ 0.4f_cu·A_c + 0.75A_sc·f_y = 2814.3 kN" in txt
    assert "below the squash load 3146.6 kN, so for a column without significant moments eq 38 would cap the axial load" in txt


def test_squash_cap_ec2_no_separate_cap():
    txt = _text(_rc("EC2"), "Squash load and pure-tension anchors")
    assert "no separate axial cap applies in this module — the squash load itself is the ceiling" in txt


def test_bs8110_max_steel_is_checked_not_a_gap():
    # Audit G2a: BS 8110-1 §3.12.6.2 maximum longitudinal steel is now a
    # check (6% vertically cast, 8% horizontally cast), not a stated gap.
    out = _rc("BS8110", fck=30.0, fyk=460.0)
    assert not any(
        "§3.12.6.2 maximum longitudinal steel" in lim and "is not checked" in lim
        for lim in out["limitations"]
    )
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["maximum_reinforcement"] is True
    assert "A_st,max = 6%·150000 = 9000.0 mm² → A_st = 2940 mm² ≤ A_st,max" in _text(
        out, "Maximum longitudinal steel (BS 8110-1 §3.12.6.2)")
    ec2 = _rc("EC2")
    assert not any("§3.12.6.2" in lim for lim in ec2["limitations"])
    assert {c["name"]: c["passed"] for c in ec2["checks"]}["maximum_reinforcement"] is True


# ── rc_column: biaxial ──────────────────────────────────────────────────────

def _biaxial(N_Ed=981.69, M_Edx=200.0, M_Edy=100.0, **kw):
    base = {
        "shape": "rectangular", "code": "BS8110",
        "b": 300.0, "h": 500.0, "cover": 50.0,
        "As1": 1470.0, "As2": 1470.0,
        "fck": 30.0, "fyk": 460.0,
        "N_Ed": N_Ed, "M_Ed": 100.0,
        "M_Edx": M_Edx, "M_Edy": M_Edy, "solve_for": "biaxial",
    }
    base.update(kw)
    return _RC.run(base, standard_citation="test")


def test_biaxial_beta_interpolated_below_06():
    txt = _text(_biaxial(), "Biaxial coefficient β (BS 8110-1 Table 3.22)")
    assert "N/(b·h·f_cu) = 981.69·10³/(300·500·30) = 0.218 → β = 0.748" in txt
    assert "ratio < 0.6, so β is interpolated between the tabulated Table 3.22 values" in txt


def test_biaxial_beta_floor_at_ratio_06():
    txt = _text(_biaxial(N_Ed=2700.0), "Biaxial coefficient β (BS 8110-1 Table 3.22)")
    assert "N/(b·h·f_cu) = 2700·10³/(300·500·30) = 0.600 → β = 0.300" in txt
    assert "ratio ≥ 0.6, so β has hit its 0.30 floor" in txt


def test_biaxial_x_axis_governs():
    txt = _text(_biaxial(), "Equivalent uniaxial moment (BS 8110-1 §3.8.4.5)")
    assert "M_x/h' = 0.4444 ≥ M_y/b' = 0.4000, so the x-axis governs (eq 40)" in txt
    assert "M_x' = M_x + β·(h'/b')·M_y = 200 + 0.748·(450.0/250.0)·100 = 334.68 kN·m (eq 40)" in txt


def test_biaxial_y_axis_governs():
    txt = _text(_biaxial(M_Edx=60.0, M_Edy=120.0), "Equivalent uniaxial moment (BS 8110-1 §3.8.4.5)")
    assert "M_y/b' = 0.4800 > M_x/h' = 0.1333, so the y-axis governs (eq 41)" in txt
    assert "M_y' = M_y + β·(b'/h')·M_x = 120 + 0.748·(250.0/450.0)·60 = 144.94 kN·m (eq 41)" in txt


# ── column_buckling ─────────────────────────────────────────────────────────

def _buck(L=3000.0, method="euler", **kw):
    base = {
        "method": method, "E": 200.0, "I": 8333333.333, "A": 10000.0,
        "L": L, "end_condition": "pinned_pinned", "yield_strength": 275.0,
        "buckling_curve": "c", "gamma_m1": 1.0,
    }
    base.update(kw)
    return _BUCK.run(base, standard_citation="test")


def test_buckling_k_pinned_ends_agree():
    txt = _text(_buck(), "Effective length")
    assert "L_e = 1·3000 = 3000.0 mm" in txt
    assert "theoretical and design K agree for pinned ends" in txt


def test_buckling_k_fixed_fixed_warns_design_value():
    txt = _text(_buck(end_condition="fixed_fixed"), "Effective length")
    assert "L_e = 0.5·3000 = 1500.0 mm" in txt
    assert "theoretical K — the design value is 0.65 (AISC Table C-A-7.1)" in txt
    assert "which would lengthen L_e and lower the capacity" in txt


def test_ec3_chi_one_below_lambda_bar_02():
    out = _buck(L=300.0, method="ec3")
    txt = _text(out, "Reduction factor (stocky — no buckling reduction)")
    assert "λ̄ = 0.123 ≤ 0.2 → χ = 1.0" in txt


def test_ec3_chi_reduces_above_02():
    out = _buck(method="ec3")
    txt = _text(out, "Reduction factor χ")
    assert "λ̄ = 1.227 > 0.2, so the curve applies" in txt
    assert "χ = 1/(1.5038 + √(1.5038²−1.227²)) = 0.4213" in txt


def test_aisc_elastic_branch_above_limit():
    out = _buck(L=8000.0, method="aisc")
    txt = _text(out, "Critical stress (AISC 360 §E3)")
    assert "λ = 277.13 > 4.71√(E/F_y) = 127.02 → elastic" in txt
    assert "F_cr = 0.877·25.70 = 22.54 MPa" in txt


def test_euler_slender_vs_stocky_branches():
    slender = _text(_buck(), "Limiting slenderness & buckling mode")
    assert "λ₁ = π·√(200000/275) = 84.72" in slender
    assert "λ = 103.92 ≥ λ₁ → slender: elastic (Euler) buckling governs" in slender
    stocky = _text(_buck(L=800.0), "Limiting slenderness & buckling mode")
    assert "λ = 27.71 < λ₁ → short/intermediate: yields before Euler — σ_cr over-predicts" in stocky


# ── steel_column ────────────────────────────────────────────────────────────

# UC 254×254×73 in S275, L_e 4000 mm both axes, curves b (x) / c (y),
# F_c = 1400 kN — the module's own worked golden (test_steel_column.py).
_STEEL_BASE = {
    "Ag": 9320.0, "r_x": 110.7, "r_y": 64.8,
    "L_ex": 4000.0, "L_ey": 4000.0, "py": 275.0,
    "curve_x": "b", "curve_y": "c", "axial_load": 1400.0,
    "b_outstand": 122.7, "T": 14.2, "web_d": 200.3, "web_t": 8.6,
}


def _steel(**kw):
    base = dict(_STEEL_BASE)
    base.update(kw)
    return _STEEL.run(base, standard_citation="test")


def test_steel_eta_zero_branch_is_stated_not_computed():
    # Short column: λ below λ₀ on both axes → η = 0, and the step must say
    # so instead of printing false arithmetic (η was once shown as 0.0000
    # from a negative product).
    out = _steel(L_ex=1000.0, L_ey=1000.0)
    assert "λ = 9.03 ≤ λ₀ = 17.15, so η = 0 (no Perry imperfection allowance)" in _text(
        out, "Compressive strength about the x–x axis (Annex C, curve b)")
    assert "λ = 15.43 ≤ λ₀ = 17.15, so η = 0 (no Perry imperfection allowance)" in _text(
        out, "Compressive strength about the y–y axis (Annex C, curve c)")


def test_steel_eta_positive_branch():
    out = _steel()
    assert "η = 3.5·(36.13−17.15)/1000 = 0.0664" in _text(out, "Compressive strength about the x–x axis (Annex C, curve b)")
    assert "η = 5.5·(61.73−17.15)/1000 = 0.2452" in _text(out, "Compressive strength about the y–y axis (Annex C, curve c)")


def test_steel_flange_class_bands_stated():
    out = _steel()
    txt = _text(out, "Flange classification (Table 11 — outstand of compression flange)")
    assert "b/T = 122.7/14.2 = 8.64;  limits (rolled) 9ε / 10ε / 15ε = 9.00 / 10.00 / 15.00" in txt
    assert "8.64 ≤ 9.00 (the class-1 limit), so plastic (class 1)" in txt
    txt2 = _text(_steel(b_outstand=135.0), "Flange classification (Table 11 — outstand of compression flange)")
    assert "9.00 < 9.51 ≤ 10.00 (the class-2 limit), so compact (class 2)" in txt2
    txt3 = _text(_steel(b_outstand=210.2), "Flange classification (Table 11 — outstand of compression flange)")
    assert "10.00 < 14.80 ≤ 15.00 (the class-3 limit), so semi-compact (class 3)" in txt3
    web = _text(out, "Web classification (Table 11 — neutral axis at mid-depth)")
    assert "23.29 ≤ 80.00 (the class-1 limit), so plastic (class 1)" in web


def test_steel_governing_axis_y():
    out = _steel()
    txt = _text(out, "Compression resistance (§4.7.4)")
    assert "p_c,y = 197.8 MPa < p_c,x = 254.7 MPa, so the y–y axis governs" in txt
    assert "P_c = 9320·197.8/1000 = 1843.0 kN" in txt


def test_steel_governing_axis_x():
    # Long about x, short about y: x becomes the weaker axis.
    out = _steel(L_ex=8000.0, L_ey=2000.0)
    txt = _text(out, "Compression resistance (§4.7.4)")
    assert "p_c,x = 197.4 MPa ≤ p_c,y = 253.3 MPa, so the x–x axis governs" in txt
    assert "P_c = 9320·197.4/1000 = 1839.6 kN" in txt


# ── Goldens did not move ────────────────────────────────────────────────────

def test_goldens_unchanged_columns():
    ec2 = _vals(_rc("EC2"))
    assert ec2["N_0"] == 3778.3
    assert ec2["N_bal"] == 1107.6
    assert ec2["M_bal"] == 408.0
    bs = _vals(_rc("BS8110", fck=30.0, fyk=460.0))
    assert bs["N_0"] == 3146.6
    assert bs["N_bal"] == 1016.4
    assert bs["M_bal"] == 356.8
    biax = _vals(_biaxial())
    assert biax["M_Rx"] == 356.88
    assert biax["M_Ry"] == 188.31
    assert biax["M_eq"] == 334.68
    assert biax["utilization"] == 0.938
    steel = _vals(_steel())
    assert steel["P_c"] == 1843.0
    assert steel["p_c"] == 197.8
    assert steel["lambda"] == 61.73
    assert steel["utilisation"] == 0.76
    buck = _vals(_buck(method="ec3"))
    assert buck["lambda_bar"] == 1.227
    assert buck["chi"] == 0.4213
    assert buck["N_b_Rd"] == 1158.46


def test_goldens_unchanged_flexure_exam_case():
    # The Phase 1 flexure golden — the columns pass touches nothing here.
    out = _FLEX.run(
        {
            "code": "BS8110", "solve_for": "steel",
            "b": 250.0, "d": 450.0, "fck": 25.0, "fyk": 460.0,
            "M_Ed": 180.0, "bar_dia": 20.0, "link_dia": 10.0,
        },
        standard_citation="test",
    )
    assert _vals(out)["A_s_req"] == 1247.9
    assert _vals(out)["z"] == 360.596
