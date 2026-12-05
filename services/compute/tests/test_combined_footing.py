"""Golden tests for struct.combined_footing (BS 8110 / EC2 / ACI 318).

One scenario runs under all three codes so the codes can be compared side
by side — two columns, N1 = 900 kN and N2 = 1200 kN, 400 × 400 mm each,
centre-to-centre spacing s = 3000 mm, allowable pressure 150 kPa,
effective depth 550 mm, overall depth 650 mm:

    R = 2100 kN;  x̄ = 1200·3000/2100 = 1714.3 mm from column 1
    L ≥ 2·max(1714.3 + 200 + 150, 1285.7 + 200 + 150) = 4128.6 mm → L = 4150 mm
    a₁ = 4150/2 − 1714.3 = 360.7 mm, a₂ = 3360.7 mm
    B ≥ 2100/(150·4.150) = 3373 mm → B = 3400 mm;  A = 14.11 m²
    q = 2100/14.11 = 148.83 kPa (utilisation 0.992)
    w = q·B = 506.0 kN/m
    M at column 1 = w·a₁²/2 = 32.9 kN·m;  M at column 2 = w·(L−a₂)²/2 = 157.6 kN·m
    V = 0 between the columns at x* = N1/w = 1779 mm → M_min = −475.7 kN·m
    (sagging at the column faces, hogging between the columns — the top
    steel goes between the columns)
    transverse: l_c = (3400 − 400)/2 = 1500 mm → M_t = 148.83·1.5²/2 = 167.4 kN·m/m
    one-way shear: V = 421.1 kN at d from column 2's inner face (x = 2611 mm)

Per code (all by hand):
* BS 8110 (f_cu = 30, f_y = 460): σ = 13.4 MPa, f_yd = 400.0 MPa;
  hogging steel K = 0.0154 < K′ = 0.1558, z = 522.5 mm → A_s,flex = 2276 mm²;
  minimum Table 3.25: 0.13%·3400·650 = 2873 mm² governs → A_s,long = 2873.
  Transverse flexure 801.1 mm²/m; minimum 0.13%·1000·650 = 845.0 governs.
  One-way: 100A_s/(b_v d) = 0.154, v_c = 0.3322 MPa → V_Rd = 621.2 kN.
  Punching at 1.5d (clipped at the footing end): column 2 v = 0.1521 MPa
  vs v_c = 0.3322 MPa. Face: v₀ = 1.364 ≤ min(0.8√30, 5) = 4.382 MPa.
* EC2 (f_ck = 30, f_yk = 500): f_cd = 17.0 MPa, f_yd = 434.783 MPa;
  hogging steel A_s,flex = 2094 mm²; minimum §9.2.1.1:
  max(0.26·2.896/500, 0.0013)·3400·550 = 2816.5 mm² governs.
  Transverse flexure 737.0 mm²/m; minimum 828.4 mm²/m governs.
  One-way: v_Rd,c = 0.3891 MPa (v_min governs) → V_Rd = 727.6 kN.
  Punching at 2d (clipped): column 2 v_Ed = 0.0971 MPa vs 0.3891 MPa.
  Face: v_Ed,0 = 1.568 ≤ v_Rd,max = 4.488 MPa.
* ACI (f'_c = 30, f_y = 420): hogging steel R_n = 0.5139 MPa →
  A_s,flex = 2312 mm²; minimum §13.3.3.2: 0.0018·3400·650 = 3978 mm²
  governs. Transverse flexure 815.3 mm²/m; minimum 1170.0 mm²/m governs.
  One-way (Table 22.5.5.1 row (c)): ρ_w = 1170/(1000·550) = 0.00213 →
  v_c = 0.66·1.0·1.0·0.00213^(1/3)·√30 = 0.4649 MPa → φV_c = 652.1 kN.
  Punching at d/2: column 2 v_u = 0.5099 MPa vs φv_c = 1.3556 MPa.

In every code the minimum steel governs the longitudinal steel, and
bearing (0.992) governs the utilisation.

The golden uses s = 3000 mm, not the 4000 mm first suggested: at
s = 4000 mm the same footing now PASSES one-way shear under BS 8110 —
the critical sections sit at d from the column FACES, not the centres
(audit finding W1), so V_Ed = 532.1 kN against V_Rd = 552.2 kN
(U = 0.964) and bearing governs at 0.997. The honestly failing case
is s = 4500 mm (V_Ed = 573.1 kN vs V_Rd = 544.1 kN, U = 1.053) — both
cases are kept as their own tests below, so the failure is asserted
rather than hidden.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

BASE = {"N1": 900.0, "N2": 1200.0, "s": 3000.0, "bc1": 400.0,
        "q_allow": 150.0, "d": 550.0, "h": 650.0, "fck": 30.0}


def _result(inputs, citation="BS 8110-1:1997, §3.11"):
    module = registry.get("struct.combined_footing")
    assert module is not None, "struct.combined_footing should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── BS 8110-1:1997 §3.11 (design mode — the default example) ──────────────────

def test_bs8110_design_matches_hand_calc():
    out = _result({**BASE, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 3400.0, abs_tol=0.5)
    assert math.isclose(vals["L_prov"], 4150.0, abs_tol=0.5)
    assert math.isclose(vals["B1_prov"], 3400.0, abs_tol=0.5)
    assert math.isclose(vals["B2_prov"], 3400.0, abs_tol=0.5)
    assert math.isclose(vals["q_applied"], 148.83, abs_tol=0.05)
    assert math.isclose(vals["M_max_pos"], 157.6, abs_tol=0.5)
    assert math.isclose(vals["M_max_neg"], -475.7, abs_tol=0.5)
    assert math.isclose(vals["A_s_long_req"], 2873.0, abs_tol=0.5)
    assert math.isclose(vals["A_s_trans_req"], 845.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 421.1, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 621.2, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.1521, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 0.3322, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.992, abs_tol=0.002)
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("struct.combined_footing").output_keys
    # The hogging steel is the governing flexure steel; the minimum governs.
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required longitudinal steel"))
    assert math.isclose(steel_step["value"], 2276.1, abs_tol=0.5)
    min_step = next(s for s in out["steps"] if s["label"].startswith("Minimum longitudinal steel"))
    assert math.isclose(min_step["value"], 2873.0, abs_tol=0.5)
    # The sagging moment sits at a column face; the hogging moment between them.
    moment_step = next(s for s in out["steps"] if s["label"].startswith("Longitudinal bending moment"))
    assert "column 2 face" in moment_step["substituted"]
    assert "between the columns" in moment_step["substituted"]
    # With the BS 8110 citation passed, every step cites BS 8110 — never EC2/ACI.
    assert all("BS 8110" in s["citation"] for s in out["steps"])
    assert all("BS EN" not in a and "ACI" not in a for a in out["assumptions"])
    # Suitability signals for the orchestrator: allowable pressure is a
    # visible given, and the bearing check is the governing utilisation.
    assert any(p["symbol"] == "q_{allow}" and p["value"] == "150" for p in out["parameters"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["bearing_adequate"] is True
    assert checks["resultant_within_footing"] is True
    assert checks["section_ductile"] is True
    assert checks["minimum_reinforcement"] is True
    assert checks["oneway_shear_adequate"] is True
    assert checks["punching_adequate"] is True
    assert checks["face_shear_adequate"] is True


def test_worked_calculation_present():
    out = _result({**BASE, "fyk": 460.0})
    assert len(out["steps"]) >= 12, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.combined_footing"
    assert out["provenance"]["module_version"] == "0.1.0"
    # Combined-footing plot: plan + moment diagram carry the run's own
    # geometry — columns at a1/a2, resultant at mid-length, maxima at
    # x_pos/x_neg, 25 sampled moments from the run's moment(x).
    assert len(out["plots"]) == 1 and out["plots"][0]["kind"] == "combined_footing"
    plot = out["plots"][0]
    assert plot["B"] == 3400.0 and plot["L"] == 4150.0
    assert plot["x_resultant"] == 2075.0
    assert plot["x_pos"] == 3360.7 and plot["M_pos"] == 157.6
    assert plot["x_neg"] == 1778.6 and plot["M_neg"] == -475.7
    assert len(plot["moment"]) == 25 and plot["moment"][0] == {"x": 0.0, "m": 0.0}
    assert plot["moment"][-1]["x"] == 4150.0
    assert len(plot["columns"]) == 2 and plot["columns"][0]["cx"] == 360.7
    # Punching perimeters are clipped to the footing ends: column 1 runs
    # from the left edge (x0 = 0), column 2 to the right edge (x1 = L).
    assert plot["columns"][0]["punch_x0"] == 0.0
    assert math.isclose(plot["columns"][0]["punch_x1"], 1385.7, abs_tol=0.5)
    assert plot["columns"][1]["punch_x1"] == 4150.0
    assert plot["columns"][0]["punch_clipped"] is True


def test_reproducible():
    assert _result({**BASE, "fyk": 460.0})["results"] == _result(
        {**BASE, "fyk": 460.0})["results"]


# ── EC2 (BS EN 1992-1-1 / BS EN 1997-1) ───────────────────────────────────────

def test_ec2_design_matches_hand_calc():
    out = _result({**BASE, "code": "EC2", "fyk": 500.0},
                  citation="BS EN 1992-1-1:2004, §6.4")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 3400.0, abs_tol=0.5)
    assert math.isclose(vals["L_prov"], 4150.0, abs_tol=0.5)
    assert math.isclose(vals["q_applied"], 148.83, abs_tol=0.05)
    assert math.isclose(vals["M_max_pos"], 157.6, abs_tol=0.5)
    assert math.isclose(vals["M_max_neg"], -475.7, abs_tol=0.5)
    assert math.isclose(vals["A_s_long_req"], 2816.5, abs_tol=0.5)
    assert math.isclose(vals["A_s_trans_req"], 828.4, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 421.1, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 727.6, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.0971, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 0.3891, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.992, abs_tol=0.002)
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required longitudinal steel"))
    assert math.isclose(steel_step["value"], 2094.1, abs_tol=0.5)
    assert all("BS EN 1992" in s["citation"] for s in out["steps"])
    assert all("BS 8110" not in a and "ACI" not in a for a in out["assumptions"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["oneway_shear_adequate"] is True
    assert checks["punching_adequate"] is True
    assert checks["face_shear_adequate"] is True


# ── ACI 318 Chapter 13 ────────────────────────────────────────────────────────

def test_aci_design_matches_hand_calc():
    out = _result({**BASE, "code": "ACI", "fyk": 420.0},
                  citation="ACI 318-19, Ch. 13")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 3400.0, abs_tol=0.5)
    assert math.isclose(vals["L_prov"], 4150.0, abs_tol=0.5)
    assert math.isclose(vals["q_applied"], 148.83, abs_tol=0.05)
    assert math.isclose(vals["M_max_pos"], 157.6, abs_tol=0.5)
    assert math.isclose(vals["M_max_neg"], -475.7, abs_tol=0.5)
    assert math.isclose(vals["A_s_long_req"], 3978.0, abs_tol=0.5)
    assert math.isclose(vals["A_s_trans_req"], 1170.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 421.1, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 652.1, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.5099, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 1.3556, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.992, abs_tol=0.002)
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required longitudinal steel"))
    assert math.isclose(steel_step["value"], 2311.7, abs_tol=0.5)
    assert all("ACI 318" in s["citation"] for s in out["steps"])
    assert all("BS 8110" not in a and "BS EN" not in a and "EC2" not in a for a in out["assumptions"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["tension_controlled"] is True
    assert checks["oneway_shear_adequate"] is True
    assert checks["punching_adequate"] is True


def test_aci_min_steel_fy_500_follows_table_24_4_3_2():
    """Audit W2: ACI 318-19 Table 24.4.3.2 gives ρ_min = max(0.0018·420/f_y,
    0.0014) for f_y ≥ 420 MPa. At f_y = 500 MPa, ρ_min = 0.001512, so the
    longitudinal minimum is 0.001512·3400·650 = 3341.5 mm² and the
    transverse minimum is 0.001512·1000·650 = 982.8 mm²/m (the old flat
    0.0018 gave 3978.0 and 1170.0, 19.0% high). Both minima still govern
    their A_s,req."""
    out = _result({**BASE, "code": "ACI", "fyk": 500.0},
                  citation="ACI 318-19, Ch. 13")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["A_s_long_req"], 3341.5, abs_tol=0.5)
    assert math.isclose(vals["A_s_trans_req"], 982.8, abs_tol=0.5)
    long_min = next(s for s in out["steps"] if s["label"].startswith("Minimum longitudinal steel"))
    assert math.isclose(long_min["value"], 3341.5, abs_tol=0.5)
    assert "max(0.0018·420/f_y, 0.0014)" in long_min["substituted"]
    trans_min = next(s for s in out["steps"] if s["label"].startswith("Minimum transverse steel"))
    assert math.isclose(trans_min["value"], 982.8, abs_tol=0.5)
    assert "max(0.0018·420/f_y, 0.0014)" in trans_min["substituted"]


# ── Trapezoidal shape (BS 8110) ───────────────────────────────────────────────
# Hand derivation: L = 3000 + (400 + 400)/2 + 300 = 3700 mm; a₁ = 350 mm;
# x_R = 350 + 1714.3 = 2064.3 mm. A_req = 2100/150 = 14.000 m² →
# B₁ + B₂ = 2·14.000/3.700 = 7568 mm; centroid coincidence
# 2B₂ + B₁ = 3·7568·2064.3/3700 = 12666 mm → B₁ = 2469 mm, B₂ = 5099 mm
# → B₁ = 2500 mm, B₂ = 5100 mm (rounded up); A = 14.06 m², q = 149.36 kPa.
# The wide end sits under the heavier column, so the transverse moment
# under column 2 (l_c = (4854 − 400)/2 = 2227 mm) needs 1772.2 mm²/m.

def test_trapezoidal_design_matches_hand_calc():
    out = _result({**BASE, "shape": "trapezoidal", "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 3800.0, abs_tol=0.5)
    assert math.isclose(vals["L_prov"], 3700.0, abs_tol=0.5)
    assert math.isclose(vals["B1_prov"], 2500.0, abs_tol=0.5)
    assert math.isclose(vals["B2_prov"], 5100.0, abs_tol=0.5)
    assert math.isclose(vals["q_applied"], 149.36, abs_tol=0.05)
    assert math.isclose(vals["M_max_pos"], 52.9, abs_tol=0.5)
    assert math.isclose(vals["M_max_neg"], -601.0, abs_tol=0.5)
    assert math.isclose(vals["A_s_long_req"], 3241.8, abs_tol=0.5)
    assert math.isclose(vals["A_s_trans_req"], 1772.2, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 425.8, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 630.5, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.2068, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 0.3614, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.996, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["resultant_at_centroid"] is True
    assert checks["bearing_adequate"] is True
    assert checks["oneway_shear_adequate"] is True
    assert checks["punching_adequate"] is True


def test_trapezoidal_moment_by_independent_numerical_integration():
    """Re-derive the trapezoidal V/M from first principles inside the test:
    integrate the linearly varying line load w(x) = q·B(x) numerically
    (trapezoid rule, 1 mm steps) with the two point loads subtracted, and
    scan the resulting M(x) for its extrema. The engine's closed-form
    polynomial must agree — this is the independent check of the
    derivation, not a re-run of the engine's own formulas."""
    out = _result({**BASE, "shape": "trapezoidal", "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    q = vals["q_applied"]          # kN/m²
    B1, B2, L = vals["B1_prov"] / 1000.0, vals["B2_prov"] / 1000.0, vals["L_prov"] / 1000.0
    a1 = (400.0 / 2.0 + 150.0) / 1000.0   # column 1 centre, design rule
    a2 = a1 + BASE["s"] / 1000.0
    n = int(round(L * 1000.0))            # 1 mm steps
    dx = L / n
    # Cumulative trapezoid integration of w(x), then of V(x).
    v = 0.0
    m = 0.0
    m_max, m_min = 0.0, 0.0
    v_end, m_end = 0.0, 0.0
    w_prev = q * B1
    v_prev = 0.0
    for i in range(1, n + 1):
        x = i * dx
        w = q * (B1 + (B2 - B1) * x / L)
        v += 0.5 * (w_prev + w) * dx
        if x - dx < a1 <= x:
            v -= BASE["N1"]
        if x - dx < a2 <= x:
            v -= BASE["N2"]
        m += 0.5 * (v_prev + v) * dx
        v_prev, w_prev = v, w
        m_max = max(m_max, m)
        m_min = min(m_min, m)
        v_end, m_end = v, m
    # Equilibrium must close: the pressure balances the loads (V(L) = 0),
    # and M(L) equals the small residual R·(x_R − x_c) left by rounding the
    # end widths up to the next 50 mm (3.3 mm of centroid offset here) —
    # it is not exactly zero, and the size of the residual is itself a
    # check on the centroid coincidence.
    assert abs(v_end) < 1.0, f"V(L) should vanish, got {v_end:.2f} kN"
    x_c = L * (2.0 * B2 + B1) / (3.0 * (B1 + B2))
    x_r = a1 + BASE["N2"] * BASE["s"] / 1000.0 / (BASE["N1"] + BASE["N2"])
    assert math.isclose(m_end, (BASE["N1"] + BASE["N2"]) * (x_r - x_c), abs_tol=2.0), \
        f"M(L) should be R·(x_R − x_c) = {(BASE['N1'] + BASE['N2']) * (x_r - x_c):.2f} kN·m, got {m_end:.2f}"
    assert math.isclose(m_max, vals["M_max_pos"], abs_tol=2.0)
    assert math.isclose(m_min, vals["M_max_neg"], abs_tol=2.0)
    # One-way shear at d from each column FACE, same numerical V(x):
    # the governing section is x = a1 + hc/2 + d (V = 425.8 kN on the
    # narrower section, V_Rd = 630.5 kN), not x = a2 − hc/2 − d, where
    # |V| is 425.6 kN but the section is wider (V_Rd = 759.4 kN) — the
    # engine reports the V of the highest-utilisation section, so check
    # both section values, not just the maximum |V|. (Before audit W1
    # the sections sat at d from the column centres — x = a1 + d with
    # V = 521.4 kN, V_Rd = 612.3 kN — overstating the shear.)
    d_m = BASE["d"] / 1000.0
    hc_half_m = 400.0 / 2.0 / 1000.0  # column depth along L, half
    v_at = {}
    v = 0.0
    w_prev = q * B1
    for i in range(1, n + 1):
        x = i * dx
        w = q * (B1 + (B2 - B1) * x / L)
        v += 0.5 * (w_prev + w) * dx
        if x - dx < a1 <= x:
            v -= BASE["N1"]
        if x - dx < a2 <= x:
            v -= BASE["N2"]
        w_prev = w
        for xs in (a1 - hc_half_m - d_m, a1 + hc_half_m + d_m,
                   a2 - hc_half_m - d_m, a2 + hc_half_m + d_m):
            if 0.0 < xs < L and abs(x - xs) < dx / 2.0:
                v_at[round(xs, 3)] = v
    assert math.isclose(abs(v_at[round(a1 + hc_half_m + d_m, 3)]), 425.8, abs_tol=1.0)
    assert math.isclose(abs(v_at[round(a2 - hc_half_m - d_m, 3)]), 425.6, abs_tol=1.0)
    assert math.isclose(abs(v_at[round(a1 + hc_half_m + d_m, 3)]), vals["V_Ed"], abs_tol=1.0)


# ── Check mode (given footing + provided steel) ───────────────────────────────

def test_check_mode_adequate_footing_passes():
    """The designed BS 8110 footing, checked with 3500 mm² longitudinal
    steel (req 2873) and 1000 mm²/m transverse (req 845): steel
    utilisations 0.821 / 0.845, bearing still governs at 0.992."""
    out = _result({
        "solve_for": "check", **BASE, "B": 3400.0, "L": 4150.0,
        "As_prov_long": 3500.0, "As_prov_trans": 1000.0, "fyk": 460.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["A_s_long_req"], 2873.0, abs_tol=0.5)
    assert math.isclose(vals["A_s_trans_req"], 845.0, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 663.4, abs_tol=0.5)
    assert math.isclose(vals["v_Rd_punch"], 0.3531, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.992, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["steel_adequate"] is True
    assert checks["transverse_steel_adequate"] is True
    assert checks["bearing_adequate"] is True


def test_check_mode_longitudinal_steel_short():
    """Same footing with only 2000 mm² longitudinal steel: required 2873,
    utilisation 2873/2000 = 1.437 — anomaly on the steel check alone."""
    out = _result({
        "solve_for": "check", **BASE, "B": 3400.0, "L": 4150.0,
        "As_prov_long": 2000.0, "As_prov_trans": 1000.0, "fyk": 460.0,
    })
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["utilisation"], 1.437, abs_tol=0.005)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["steel_adequate"] is False
    assert checks["bearing_adequate"] is True


def test_check_mode_bearing_failure_is_flagged():
    """The designed footing checked against q_allow = 100 kPa instead of
    150: q = 148.83 kPa, utilisation 1.488 — anomaly WITH results, so the
    engineer can see the footing is unfit and by how much. The bearing
    check fails loudly; the footing is never silently passed."""
    out = _result({
        "solve_for": "check", **BASE, "q_allow": 100.0, "B": 3400.0, "L": 4150.0,
        "As_prov_long": 3500.0, "As_prov_trans": 1000.0, "fyk": 460.0,
    })
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["q_applied"], 148.83, abs_tol=0.05)
    assert math.isclose(vals["utilisation"], 1.488, abs_tol=0.005)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["bearing_adequate"] is False


def test_check_mode_trapezoidal_adequate():
    out = _result({
        "solve_for": "check", **BASE, "shape": "trapezoidal",
        "B1": 2500.0, "B2": 5100.0, "L": 3700.0,
        "As_prov_long": 4000.0, "As_prov_trans": 2000.0, "fyk": 460.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["q_applied"], 149.36, abs_tol=0.05)
    assert math.isclose(vals["utilisation"], 0.996, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["resultant_at_centroid"] is True
    assert checks["steel_adequate"] is True


# ── Honest failures (never fabricate a number) ────────────────────────────────

def test_resultant_outside_footing_is_anomaly():
    """L = 2500 mm cannot hold columns 3000 mm apart: column 1's centre
    would sit at a₁ = 1250 − 1714.3 = −464 mm, outside the footing — the
    resultant falls outside the base, so there is no uniform-pressure
    solution. Anomaly with no results, not a fabricated design."""
    out = _result({
        "solve_for": "check", **BASE, "B": 3400.0, "L": 2500.0,
        "As_prov_long": 3500.0, "As_prov_trans": 1000.0, "fyk": 460.0,
    })
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("resultant" in lim and "outside" in lim for lim in out.get("limitations", []))
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["resultant_within_footing"] is False


def test_trapezoidal_centroid_mismatch_is_anomaly():
    """Equal end widths (3000/3000) put the centroid at mid-length
    (1850 mm) while the resultant sits at 2064 mm — 214 mm off, so the
    pressure would not be uniform. Anomaly with no results."""
    out = _result({
        "solve_for": "check", **BASE, "shape": "trapezoidal",
        "B1": 3000.0, "B2": 3000.0, "L": 3700.0,
        "As_prov_long": 3500.0, "As_prov_trans": 1000.0, "fyk": 460.0,
    })
    assert out["status"] == "anomaly"
    assert out["results"] == []
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["resultant_at_centroid"] is False


def test_wide_spacing_passes_oneway_shear_with_face_sections():
    """s = 4000 mm (the spacing first suggested for the golden): the plan
    sizes fine (B = 2650, L = 5300, q = 149.52 kPa) and — since audit W1
    moved the critical sections to d from the column FACES — the one-way
    shear at d from column 2's inner face is 532.1 kN against
    V_Rd = 552.2 kN (U = 0.964), so the footing PASSES and bearing
    governs at 0.997. Before W1 the centre-based sections gave
    V_Ed = 611.3 kN (U = 1.107) and this case failed."""
    out = _result({**BASE, "s": 4000.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 2650.0, abs_tol=0.5)
    assert math.isclose(vals["L_prov"], 5300.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 532.1, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 552.2, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 0.997, abs_tol=0.005)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["oneway_shear_adequate"] is True
    assert checks["bearing_adequate"] is True


def test_wider_spacing_fails_oneway_shear_honestly():
    """s = 4500 mm: the honestly failing geometry that replaces s = 4000
    after audit W1. Hand-derived sizing: x̄ = 1200·4500/2100 = 2571.4 mm
    from column 1, L = 5850 mm, B = 2400 mm, q = 149.57 kPa,
    a1 = 353.6 mm, a2 = 4853.6 mm. Face sections at x = 1104 mm
    (V = −503.8 kN), x = 4104 mm (V = 573.1 kN) and x = 5604 mm
    (V = −88.5 kN); the hogging moment between the columns is
    M_neg = −810.0 kN·m, giving A_s,long = 3875.6 mm² (exact stress
    block, z capped at 0.95d = 522.5 mm) and V_Rd = 544.1 kN
    (v_c = 0.4122 MPa) at the governing section — U = 1.053, anomaly
    WITH results."""
    out = _result({**BASE, "s": 4500.0, "fyk": 460.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 2400.0, abs_tol=0.5)
    assert math.isclose(vals["L_prov"], 5850.0, abs_tol=0.5)
    assert math.isclose(vals["A_s_long_req"], 3875.6, abs_tol=1.0)
    assert math.isclose(vals["V_Ed"], 573.1, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 544.1, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 1.053, abs_tol=0.005)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["oneway_shear_adequate"] is False
    assert checks["bearing_adequate"] is True


def test_rejects_invalid_inputs():
    module = registry.get("struct.combined_footing")
    # Design mode must not also be given a plan size.
    bad = module.run({**BASE, "B": 3400.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # Check mode needs the provided steel.
    bad = module.run({"solve_for": "check", **BASE, "B": 3400.0, "L": 4150.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # Trapezoidal check needs both end widths.
    bad = module.run({"solve_for": "check", **BASE, "shape": "trapezoidal",
                      "B1": 2500.0, "L": 3700.0,
                      "As_prov_long": 3500.0, "As_prov_trans": 1000.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # Negative load.
    bad = module.run({**BASE, "N1": -900.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"


def test_bs8110_min_steel_needs_overall_depth():
    """Without h the Table 3.25 check cannot run: the design still succeeds
    on the flexure steel (2276.1 mm² longitudinal, 801.1 mm²/m transverse),
    but a limitation says why the minimum was not evaluated — the engine
    must not invent A_s,min."""
    out = _result({"N1": 900.0, "N2": 1200.0, "s": 3000.0, "bc1": 400.0,
                   "q_allow": 150.0, "d": 550.0, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["A_s_long_req"], 2276.1, abs_tol=0.5)
    assert math.isclose(vals["A_s_trans_req"], 801.1, abs_tol=0.5)
    assert any("overall depth h" in lim for lim in out.get("limitations", []))
    assert "minimum_reinforcement" not in {c["name"] for c in out["checks"]}


# ── Table links: Table 3.8 reference lives in the step note, never in KaTeX ──

def test_bs8110_punching_reference_is_in_note_not_expression():
    """The Table 3.8 reference moved from the punching KaTeX expression
    into the note; punching numbers unchanged (governing v_Ed 0.1521 MPa
    vs v_c 0.3322 MPa)."""
    out = _result({**BASE, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["v_Ed_punch"], 0.1521, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 0.3322, abs_tol=0.001)
    step = next(s for s in out["steps"] if s["formula_id"] == "comb_bs8110_punching")
    assert "Table" not in step["expression"]
    assert step["note"] == "v_c is BS 8110-1 Table 3.8"
