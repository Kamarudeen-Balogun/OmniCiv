"""Golden tests for geotech.pile_capacity (BS 8004 / EC7 / ACI 318).

One clay pile runs under all three codes so they can be compared side by
side — a bored pile, D = 0.6 m, L = 15 m, c_u = 60 kPa along the shaft,
80 kPa at the base, α = 0.7, N_c = 9 (the deep-foundations course's worked
pile, so the engine reproduces the lesson numbers exactly):

    A_s = π·0.6·15 = 28.274 m²,  A_b = π·0.6²/4 = 0.2827 m²
    f_s = 0.7·60 = 42 kPa → Q_s = 42·28.274 = 1,187.5 kN
    q_b = 9·80 = 720 kPa → Q_b = 720·0.2827 = 203.6 kN
    Q_ult = 1,187.5 + 203.6 = 1,391.1 kN

Per code (all by hand):
* BS 8004 (FS = 2.5, Q = 500 kN): Q_all = 1,391.1/2.5 = 556.4 kN,
  utilisation 500/556.4 = 0.899, FS_mob = 1,391.1/500 = 2.78.
* EC7 (γ_cu = 1.4, DA1-C2, UK National Annex: ξ = 1.55 for one
  ground-test profile, γ_t = 2.0 for a bored pile, γ_Rd = 1.4
  (UK NA A.3.3.2), Q = 500 kN):
  c_u,d = 60/1.4 = 42.86 kPa (shaft), 80/1.4 = 57.14 kPa (base);
  f_s,d = 0.7·42.86 = 30.0 kPa → Q_s,cal = 848.2 kN; q_b,d = 9·57.14
  = 514.29 kPa → Q_b,cal = 145.4 kN; R_c;cal = 993.6 kN;
  R_c;k = 993.6/1.55 = 641.0 kN; R_c;d = 641.0/(2.0·1.4) = 228.9 kN;
  utilisation 500/228.9 = 2.184 — the lesson pile FAILS to EC7 (the
  S6 divisor 3.10 called it 320.5 kN / 1.560; the original 1.96
  divisor called it 507.0 kN / 0.986, unconservative by 37%).
  Driven: γ_t = 1.7 → R_c;d = 269.4 kN, utilisation 1.856. CFA takes
  the bored γ_t = 2.0 → 228.9 kN.
* ACI sand (a different pile — D = 0.5 m, L = 12 m, φ′ = 32°,
  γ′ = 10 kN/m³, β = 0.3, FS = 3, Q = 250 kN): N_q = 23.18;
  f_s,avg = 0.3·10·12/2 = 18 kPa → Q_s = 18·18.850 = 339.3 kN;
  q_b = 23.18·10·12 = 2,781.2 kPa → Q_b = 2,781.2·0.19635 = 546.1 kN;
  Q_ult = 885.4 kN, Q_all = 295.1 kN, utilisation 250/295.1 = 0.847,
  FS_mob = 885.4/250 = 3.54.

Design mode (BS 8004 clay, D = 0.6 m, Q = 800 kN, FS = 2.5):
Q_ult(L) = 0.7·60·π·0.6·L + 203.6 = 79.17·L + 203.6; the required
Q_ult is 2,000 kN → L = 22.69 m → 23.0 m (next 0.5 m); at 23.0 m
Q_ult = 2,024.4 kN, Q_all = 809.8 kN ≥ 800 kN.

Pile-cap goldens (secondary result set, square grid centred on the
column, concentric load shared equally — all by hand):
* BS 8110 cap on a 0.6 m × 40 m pile, N = 1,200 kN, cap 3000×3000 mm,
  column 400×400, d = 600, h = 700, f_cu = 30, f_y = 460, 2×2 piles at
  s = 2400 mm, A_s,prov = 4000 mm² each way: pile Q_ult = 3,370.3 kN,
  Q_all = 1,348.1 kN (utilisation 0.890). Cap: R = 300 kN/pile;
  M = 2·300·1.0 = 600 kN·m → m = 200 kN·m/m; K = 0.0185, z = 570 mm
  (0.95d cap) → A_s,flex = 800.9 mm²/m, Table 3.25 minimum
  0.13%·1000·700 = 910.0 mm²/m governs; one-way V = 600 kN vs
  V_Rd = 661.6 kN (v_c = 0.3676 MPa); punching v = 0.2273 MPa vs
  v_c = 0.3676 MPa (u₁ = 8800 mm, no pile inside the 1.5d perimeter);
  face v₀ = 1.250 MPa vs 4.382 MPa; governing one-way shear (0.907).
* EC2 cap, same pile and load, cap 4000×4000 mm, 2×2 piles at
  s = 3200 mm, f_ck = 30, f_yk = 500: M = 840 kN·m → m = 210 kN·m/m;
  K = 0.0194, z = 570 mm → A_s,flex = 847.4 mm²/m, §9.2.1.1 minimum
  903.7 mm²/m governs (steel utilisation 0.904, governing); one-way
  V = 600 kN vs V_Rd = 911.4 kN (v_min governs); punching
  v_Ed = 0.2516 MPa vs v_Rd,c = 0.3798 MPa (u₁ = 9139.8 mm); face
  v_Ed,0 = 1.4375 MPa vs v_Rd,max = 4.488 MPa.
* ACI cap, same pile and load, cap 3000×3000 mm, 2×2 piles at
  s = 2400 mm, f′_c = 30, f_y = 420: m = 200 kN·m/m; R_n = 0.6173 MPa
  → A_s,flex = 892.8 mm²/m, §13.3.3.2 minimum 1,260.0 mm²/m governs
  (steel utilisation 0.945); one-way φV_c = 491.2 kN vs V = 600 kN —
  λ_s = √(2/(1+600/254)) = 0.7713 (§22.5.5.1.3; the §13.2.6.2
  λ_s = 1.0 exemption is for footings on soil, not pile caps), so the
  cap FAILS one-way shear (utilisation 1.222 governs, status anomaly);
  punching v_u = 0.5000 MPa vs φv_c = 1.0455 MPa (b_o = 4000 mm,
  λ_s applied to all three Table 22.6.5.2 expressions — the old code
  omitted it while the formula printed it).

Honest failures: a 2,000 kN load on the 556.4 kN-allowable lesson pile
reports utilisation 3.594 with FS_mob = 0.70 and status "anomaly"
(no fabricated capacity); a 50,000 kN design load reports status
"anomaly" with no results at all.
"""
from __future__ import annotations

import pytest

from omniciv_compute.core import registry

CLAY = {"D": 0.6, "L": 15.0, "cu": 60.0, "cu_base": 80.0, "alpha": 0.7, "Nc": 9.0}


def _result(inputs, citation="BS 8004"):
    module = registry.get("geotech.pile_capacity")
    assert module is not None, "geotech.pile_capacity should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _steps(out):
    return out["steps"]


# --------------------------------------------------------------------------- #
# BS 8004 clay capacity — the deep-foundations course's worked pile.
# --------------------------------------------------------------------------- #
def test_bs8004_clay_capacity_golden():
    out = _result({"code": "BS8004", "solve_for": "capacity", "soil": "clay",
                   "FS": 2.5, "Q": 500.0, **CLAY})
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["Qs"] == pytest.approx(1187.5, abs=0.05)
    assert v["Qb"] == pytest.approx(203.6, abs=0.05)
    assert v["Qult"] == pytest.approx(1391.1, abs=0.05)
    assert v["Qall"] == pytest.approx(556.4, abs=0.05)
    assert v["utilization"] == pytest.approx(0.899, abs=0.001)
    assert v["FS_mob"] == pytest.approx(2.78, abs=0.01)
    assert v["fs"] == pytest.approx(42.0, abs=0.01)
    assert v["qb"] == pytest.approx(720.0, abs=0.01)
    # The worked trace keeps the lesson's step order: step 5 is the
    # ultimate capacity, step 6 the allowable — the course checkpoints
    # resolve by step index.
    steps = _steps(out)
    assert steps[0]["value"] == pytest.approx(28.27, abs=0.01)
    assert steps[1]["value"] == pytest.approx(42.0, abs=0.01)
    assert steps[2]["value"] == pytest.approx(1187.5, abs=0.05)
    assert steps[3]["value"] == pytest.approx(720.0, abs=0.01)
    assert steps[4]["value"] == pytest.approx(203.6, abs=0.05)
    assert steps[5]["value"] == pytest.approx(1391.1, abs=0.05)
    assert steps[6]["value"] == pytest.approx(556.4, abs=0.05)
    assert steps[5]["formula_id"] == "pile_ultimate"
    assert steps[6]["formula_id"] == "pile_allowable"
    assert out["provenance"]["module_key"] == "geotech.pile_capacity"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert all(c["passed"] for c in out["checks"])


def test_bs8004_clay_capacity_no_load():
    # Without an applied load there is no utilisation — the capacity stands.
    out = _result({"code": "BS8004", "solve_for": "capacity", "soil": "clay",
                   "FS": 2.5, **CLAY})
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["Qult"] == pytest.approx(1391.1, abs=0.05)
    assert "utilization" not in v
    assert "FS_mob" not in v


# --------------------------------------------------------------------------- #
# EC7 clay capacity — same pile, partial factors + ξ + γ_t.
# --------------------------------------------------------------------------- #
def test_ec7_clay_capacity_golden():
    out = _result({"code": "EC7", "solve_for": "capacity", "soil": "clay",
                   "Q": 500.0, **CLAY}, citation="BS EN 1997-1:2004, §7")
    # The lesson pile FAILS to EC7: the DA1-C2 divisor with the UK NA
    # model factor (ξ·γ_t·γ_Rd = 4.34) gives R_c;d = 228.9 kN against
    # a 500 kN action — the S6 divisor 3.10 called it 320.5 kN / 1.560,
    # and the original 1.96 divisor called it 507.0 kN / 0.986 and
    # passed it.
    assert out["status"] == "anomaly"
    v = _vals(out)
    assert v["Qs"] == pytest.approx(848.2, abs=0.1)
    assert v["Qb"] == pytest.approx(145.4, abs=0.1)
    assert v["Qult"] == pytest.approx(993.6, abs=0.1)
    assert v["R_d"] == pytest.approx(228.9, abs=0.1)
    assert v["utilization"] == pytest.approx(2.184, abs=0.001)
    assert "Qall" not in v  # EC7 has no working-stress allowable
    assert "FS_mob" not in v
    # Design strengths on the design c_u: f_s,d = 30.0 kPa, q_b,d = 514.29 kPa.
    assert v["fs"] == pytest.approx(30.0, abs=0.01)
    assert v["qb"] == pytest.approx(514.29, abs=0.01)
    assert any(not c["passed"] and c["name"] == "design_resistance_ok" for c in out["checks"])
    # The approach is stated in the steps, not just the docstring:
    # DA1-C2, UK NA Table A.NA.10 (ξ = 1.55, n = 1), Table A.NA.7
    # (γ_t = 2.0, bored, R4 without explicit SLS verification) and
    # A.3.3.2 (γ_Rd = 1.4 for design by calculation).
    xi_step = next(s for s in out["steps"] if s["formula_id"] == "pile_ec7_resistance" and "R_c;k" in s["substituted"])
    gt_step = next(s for s in out["steps"] if s["formula_id"] == "pile_ec7_resistance" and "R_c;d" in s["substituted"])
    assert "1.55" in xi_step["substituted"] and "Table A.NA.10" in xi_step["substituted"]
    assert "DA1-C2" in xi_step["substituted"]
    assert "Table A.NA.7" in gt_step["substituted"]
    assert "A.3.3.2" in gt_step["substituted"]
    assert "γ_Rd = 1.4" in gt_step["substituted"]
    assert "4.34" in gt_step["substituted"]  # the lumped divisor ξ·γ_t·γ_Rd


def test_ec7_gamma_t_by_pile_type():
    # γ_t follows the pile type (UK NA Tables A.NA.6–8, R4, no SLS),
    # and γ_Rd = 1.4 multiplies in for every type (UK NA A.3.3.2):
    # driven 1.7 → R_c;d = 269.4 kN; CFA takes the bored 2.0 → 228.9 kN.
    driven = _result({"code": "EC7", "solve_for": "capacity", "soil": "clay",
                      "Q": 500.0, "pile_type": "driven", **CLAY},
                     citation="BS EN 1997-1:2004, §7")
    assert _vals(driven)["R_d"] == pytest.approx(269.4, abs=0.1)
    assert _vals(driven)["utilization"] == pytest.approx(1.856, abs=0.001)
    cfa = _result({"code": "EC7", "solve_for": "capacity", "soil": "clay",
                   "Q": 500.0, "pile_type": "cfa", **CLAY},
                  citation="BS EN 1997-1:2004, §7")
    assert _vals(cfa)["R_d"] == pytest.approx(228.9, abs=0.1)


def test_ec7_explicit_factors_win():
    # An explicitly supplied ξ or γ_t overrides the type default — and
    # the γ_Rd default (1.4) still multiplies in unless overridden too.
    out = _result({"code": "EC7", "solve_for": "capacity", "soil": "clay",
                   "Q": 500.0, "xi": 1.4, "gamma_t": 1.5, **CLAY},
                  citation="BS EN 1997-1:2004, §7")
    assert _vals(out)["R_d"] == pytest.approx(993.6 / 1.4 / 1.5 / 1.4, abs=0.1)


def test_ec7_gamma_rd_default_and_override():
    # γ_Rd defaults to 1.4 (UK NA A.3.3.2, design by calculation). The
    # 1.2 reduction applies only with a maintained load test taken to
    # the calculated, unfactored ultimate load — supplied explicitly,
    # never assumed: R_c;d = 641.0/(2.0·1.2) = 267.1 kN, util 1.872.
    base = _result({"code": "EC7", "solve_for": "capacity", "soil": "clay",
                    "Q": 500.0, **CLAY}, citation="BS EN 1997-1:2004, §7")
    assert _vals(base)["R_d"] == pytest.approx(228.9, abs=0.1)
    step = next(s for s in base["steps"] if "R_c;d" in s["substituted"])
    assert "γ_Rd = 1.4" in step["substituted"]
    assert "A.3.3.2" in step["substituted"]
    assert "1.2 only" in step["substituted"]
    reduced = _result({"code": "EC7", "solve_for": "capacity", "soil": "clay",
                       "Q": 500.0, "gamma_rd": 1.2, **CLAY},
                      citation="BS EN 1997-1:2004, §7")
    assert _vals(reduced)["R_d"] == pytest.approx(267.1, abs=0.1)
    assert _vals(reduced)["utilization"] == pytest.approx(1.872, abs=0.001)
    step12 = next(s for s in reduced["steps"] if "R_c;d" in s["substituted"])
    assert "the project γ_Rd was supplied" in step12["substituted"]


def test_ec7_pile_length_design_golden():
    # Same lesson pile, EC7, Q = 500 kN: R_c;cal(L) = 56.55·L + 145.4
    # must reach 500 × 4.34 = 2,170 kN → L = 35.80 m → 36.0 m
    # (the S6 3.10 divisor gave 25.0 m; the original 1.96 gave 15.0 m).
    out = _result({"code": "EC7", "solve_for": "pile_length", "soil": "clay",
                   "D": 0.6, "cu": 60.0, "cu_base": 80.0, "alpha": 0.7, "Nc": 9.0,
                   "Q": 500.0}, citation="BS EN 1997-1:2004, §7")
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["L_req"] == pytest.approx(36.0, abs=0.01)
    assert v["Qult"] == pytest.approx(2181.2, abs=0.5)
    assert v["R_d"] == pytest.approx(502.6, abs=0.5)
    assert v["R_d"] >= 500.0


# --------------------------------------------------------------------------- #
# ACI sand capacity — β-method shaft + N_q end bearing.
# --------------------------------------------------------------------------- #
def test_aci_sand_capacity_golden():
    out = _result({"code": "ACI", "solve_for": "capacity", "soil": "sand",
                   "D": 0.5, "L": 12.0, "phi": 32.0, "gamma_eff": 10.0,
                   "beta": 0.3, "FS": 3.0, "Q": 250.0},
                  citation="ACI 318-19, Ch. 13")
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["Qs"] == pytest.approx(339.3, abs=0.1)
    assert v["Qb"] == pytest.approx(546.1, abs=0.1)
    assert v["Qult"] == pytest.approx(885.4, abs=0.1)
    assert v["Qall"] == pytest.approx(295.1, abs=0.1)
    assert v["utilization"] == pytest.approx(0.847, abs=0.001)
    assert v["FS_mob"] == pytest.approx(3.54, abs=0.01)
    assert v["fs"] == pytest.approx(18.0, abs=0.01)
    assert v["qb"] == pytest.approx(2781.2, abs=0.2)
    assert all(c["passed"] for c in out["checks"])


def test_sand_beta_defaults_to_burland():
    # β omitted → Burland's (1 − sinφ′)·tanφ′ = 0.2937 at φ′ = 32°.
    out = _result({"code": "BS8004", "solve_for": "capacity", "soil": "sand",
                   "D": 0.5, "L": 12.0, "phi": 32.0, "gamma_eff": 10.0, "FS": 3.0})
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["fs"] == pytest.approx(0.2937 * 10.0 * 12.0 / 2.0, abs=0.01)
    assert v["Qs"] == pytest.approx(0.2937 * 10.0 * 6.0 * 18.8496, abs=0.5)
    assert any("(Burland" in p["value"] for p in out["parameters"] if p["symbol"] == r"\beta")


# --------------------------------------------------------------------------- #
# Design mode — least pile length for a load.
# --------------------------------------------------------------------------- #
def test_pile_length_design_golden():
    out = _result({"code": "BS8004", "solve_for": "pile_length", "soil": "clay",
                   "D": 0.6, "cu": 60.0, "cu_base": 80.0, "alpha": 0.7, "Nc": 9.0,
                   "FS": 2.5, "Q": 800.0})
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["L_req"] == pytest.approx(23.0, abs=0.01)
    assert v["Qult"] == pytest.approx(2024.4, abs=0.5)
    assert v["Qall"] == pytest.approx(809.8, abs=0.5)
    assert v["Qall"] >= 800.0
    assert _steps(out)[0]["formula_id"] == "pile_length_req"


# --------------------------------------------------------------------------- #
# Honest failures.
# --------------------------------------------------------------------------- #
def test_capacity_overload_is_anomaly_not_fabrication():
    out = _result({"code": "BS8004", "solve_for": "capacity", "soil": "clay",
                   "FS": 2.5, "Q": 2000.0, **CLAY})
    assert out["status"] == "anomaly"
    v = _vals(out)
    assert v["Qult"] == pytest.approx(1391.1, abs=0.05)
    assert v["utilization"] == pytest.approx(3.594, abs=0.001)
    assert v["FS_mob"] == pytest.approx(0.70, abs=0.01)
    assert any(not c["passed"] and c["name"] == "fs_mobilised_ok" for c in out["checks"])


def test_pile_length_impossible_is_anomaly_with_no_results():
    out = _result({"code": "BS8004", "solve_for": "pile_length", "soil": "clay",
                   "D": 0.6, "cu": 60.0, "cu_base": 80.0, "alpha": 0.7, "Nc": 9.0,
                   "FS": 2.5, "Q": 50000.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("cannot be carried" in lim for lim in out["limitations"])


# --------------------------------------------------------------------------- #
# Pile-cap check — BS 8110, EC2, ACI (secondary result set).
# --------------------------------------------------------------------------- #
CAP_BS = {"cap_B": 3000.0, "cap_L": 3000.0, "cap_bc": 400.0, "cap_hc": 400.0,
          "cap_d": 600.0, "cap_h": 700.0, "cap_fck": 30.0, "cap_fyk": 460.0,
          "cap_As_prov": 4000.0, "cap_n_piles": 4, "cap_spacing": 2400.0}


def test_cap_bs8110_golden():
    out = _result({"code": "BS8004", "solve_for": "capacity", "soil": "clay",
                   "D": 0.6, "L": 40.0, "cu": 60.0, "cu_base": 80.0,
                   "alpha": 0.7, "Nc": 9.0, "FS": 2.5, "Q": 1200.0, **CAP_BS})
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["Qult"] == pytest.approx(3370.3, abs=0.5)
    assert v["Qall"] == pytest.approx(1348.1, abs=0.5)
    assert v["utilization"] == pytest.approx(0.890, abs=0.001)
    assert v["cap_M_face"] == pytest.approx(200.0, abs=0.05)
    assert v["cap_As_req"] == pytest.approx(910.0, abs=0.5)  # Table 3.25 minimum governs
    assert v["cap_V_Ed"] == pytest.approx(600.0, abs=0.05)
    assert v["cap_V_Rd"] == pytest.approx(661.6, abs=0.5)
    assert v["cap_v_Ed"] == pytest.approx(0.2273, abs=0.0005)
    assert v["cap_v_Rd"] == pytest.approx(0.3676, abs=0.0005)
    assert v["cap_utilization"] == pytest.approx(0.907, abs=0.002)  # one-way shear governs
    assert all(c["passed"] for c in out["checks"])


def test_cap_ec2_golden():
    out = _result({"code": "EC7", "solve_for": "capacity", "soil": "clay",
                   "D": 0.6, "L": 40.0, "cu": 60.0, "cu_base": 80.0,
                   "alpha": 0.7, "Nc": 9.0, "Q": 1200.0,
                   "cap_B": 4000.0, "cap_L": 4000.0, "cap_bc": 400.0, "cap_hc": 400.0,
                   "cap_d": 600.0, "cap_h": 700.0, "cap_fck": 30.0, "cap_fyk": 500.0,
                   "cap_As_prov": 4000.0, "cap_n_piles": 4, "cap_spacing": 3200.0},
                  citation="BS EN 1997-1:2004, §7")
    # EC7 cap: the DA1-C2 divisor with γ_Rd (4.34) gives
    # R_c;d = 554.7 kN against the 1,200 kN action — utilisation 2.163,
    # so the cap FAILS the design-resistance check (the S6 divisor
    # 3.10 called it 776.6 kN / 1.545; the original 1.96 divisor called
    # it 1,228.2 kN / 0.977 and passed it). The cap
    # checks themselves are unchanged (steel governs at 0.904); only
    # the pile utilisation fails.
    assert out["status"] == "anomaly"
    v = _vals(out)
    assert v["R_d"] == pytest.approx(554.7, abs=0.5)
    assert v["utilization"] == pytest.approx(2.163, abs=0.002)
    assert v["cap_M_face"] == pytest.approx(210.0, abs=0.05)
    assert v["cap_As_req"] == pytest.approx(903.7, abs=0.5)  # §9.2.1.1 minimum governs
    assert v["cap_V_Ed"] == pytest.approx(600.0, abs=0.05)
    assert v["cap_V_Rd"] == pytest.approx(911.4, abs=0.5)
    assert v["cap_v_Ed"] == pytest.approx(0.2516, abs=0.0005)
    assert v["cap_v_Rd"] == pytest.approx(0.3798, abs=0.0005)
    assert v["cap_utilization"] == pytest.approx(0.904, abs=0.002)  # steel governs
    assert any(not c["passed"] and c["name"] == "design_resistance_ok" for c in out["checks"])
    assert all(c["passed"] for c in out["checks"] if c["name"] != "design_resistance_ok")


def test_cap_aci_golden():
    out = _result({"code": "ACI", "solve_for": "capacity", "soil": "clay",
                   "D": 0.6, "L": 40.0, "cu": 60.0, "cu_base": 80.0,
                   "alpha": 0.7, "Nc": 9.0, "FS": 2.5, "Q": 1200.0,
                   "cap_B": 3000.0, "cap_L": 3000.0, "cap_bc": 400.0, "cap_hc": 400.0,
                   "cap_d": 600.0, "cap_h": 700.0, "cap_fck": 30.0, "cap_fyk": 420.0,
                   "cap_As_prov": 4000.0, "cap_n_piles": 4, "cap_spacing": 2400.0},
                  citation="ACI 318-19, Ch. 13")
    # λ_s = √(2/(1+600/254)) = 0.7713 (§22.5.5.1.3) applies to a pile
    # cap — the §13.2.6.2 exemption is for footings on soil, not pile
    # caps — so one-way φV_c = 491.2 kN against V = 600 kN: the cap
    # FAILS one-way shear and one-way governs (utilisation 1.222).
    # Punching: φv_c = 1.0455 MPa (λ_s on all three Table 22.6.5.2
    # expressions), still passing at v_u = 0.5000 MPa.
    assert out["status"] == "anomaly"
    v = _vals(out)
    assert v["cap_M_face"] == pytest.approx(200.0, abs=0.05)
    assert v["cap_As_req"] == pytest.approx(1260.0, abs=0.5)  # §13.3.3.2 minimum governs
    assert v["cap_V_Ed"] == pytest.approx(600.0, abs=0.05)
    assert v["cap_V_Rd"] == pytest.approx(491.2, abs=0.5)
    assert v["cap_v_Ed"] == pytest.approx(0.5000, abs=0.0005)
    assert v["cap_v_Rd"] == pytest.approx(1.0455, abs=0.0005)
    assert v["cap_utilization"] == pytest.approx(1.222, abs=0.002)  # one-way shear governs
    assert any(not c["passed"] and c["name"] == "cap_oneway_shear_adequate" for c in out["checks"])
    assert all(c["passed"] for c in out["checks"] if c["name"] != "cap_oneway_shear_adequate")
    # The steps state λ_s and why it applies.
    one_way = next(s for s in out["steps"] if s["formula_id"] == "pile_cap_oneway_shear")
    assert "0.7713" in one_way["substituted"] and "§13.2.6.2" in one_way["substituted"]
    punch = next(s for s in out["steps"] if s["formula_id"] == "pile_aci_punching")
    assert "0.7713" in punch["substituted"] and "§13.2.6.2" in punch["substituted"]


def test_cap_aci_min_steel_fy_500_follows_table_24_4_3_2():
    """Audit W2, pile-cap side: the same Table 24.4.3.2 rule. At
    f_y = 500 MPa, ρ_min = 0.001512, so the cap minimum is
    0.001512·1000·700 = 1058.4 mm²/m (the old flat 0.0018 gave 1260.0).
    The one-way shear failure is unchanged — it depends on the provided
    steel and the section, not the minimum."""
    out = _result({"code": "ACI", "solve_for": "capacity", "soil": "clay",
                   "D": 0.6, "L": 40.0, "cu": 60.0, "cu_base": 80.0,
                   "alpha": 0.7, "Nc": 9.0, "FS": 2.5, "Q": 1200.0,
                   "cap_B": 3000.0, "cap_L": 3000.0, "cap_bc": 400.0, "cap_hc": 400.0,
                   "cap_d": 600.0, "cap_h": 700.0, "cap_fck": 30.0, "cap_fyk": 500.0,
                   "cap_As_prov": 4000.0, "cap_n_piles": 4, "cap_spacing": 2400.0},
                  citation="ACI 318-19, Ch. 13")
    assert out["status"] == "anomaly"
    v = _vals(out)
    assert v["cap_As_req"] == pytest.approx(1058.4, abs=0.5)
    assert v["cap_V_Rd"] == pytest.approx(491.2, abs=0.5)
    assert v["cap_utilization"] == pytest.approx(1.222, abs=0.002)
    assert any(not c["passed"] and c["name"] == "cap_oneway_shear_adequate" for c in out["checks"])


# --------------------------------------------------------------------------- #
# S8 — pile-cap punching on a RECTANGULAR column. The inside-count test is
# rectangular: a pile is inside only when it falls inside BOTH half-widths.
# The old code used one half-width from b_c alone (a square test). All three
# goldens below are hand-computed in /tmp/s8-handcalc.py from the standards
# (BS 8110-1 §3.7.7, EC2 §6.4, ACI 318 §22.6); the square-column goldens
# above are the regression check — b_c = h_c there, so both half-widths
# coincide and their values must not move.
# --------------------------------------------------------------------------- #
def test_cap_bs8110_rectangular_column():
    # Column 1000 x 400 mm, 2x2 piles at 2400 mm (centres +/-1200 mm).
    # BS half-widths: (1000+3*600)/2 = 1400 mm along B, (400+3*600)/2 =
    # 1100 mm along L. The piles fail the 1100 mm side, so NONE is inside
    # and nothing is deducted: V_net = 1200 kN, v = 0.2000 MPa. The old
    # square test used 1400 mm for both axes, counted all 4 piles inside
    # and reported v = 0.0000 MPa — the cap looked unstressed in punching.
    out = _result({"code": "BS8004", "solve_for": "capacity", "soil": "clay",
                   "D": 0.6, "L": 40.0, "cu": 60.0, "cu_base": 80.0,
                   "alpha": 0.7, "Nc": 9.0, "FS": 2.5, "Q": 1200.0,
                   "cap_B": 3000.0, "cap_L": 3000.0, "cap_bc": 1000.0, "cap_hc": 400.0,
                   "cap_d": 600.0, "cap_h": 700.0, "cap_fck": 30.0, "cap_fyk": 460.0,
                   "cap_As_prov": 4000.0, "cap_n_piles": 4, "cap_spacing": 2400.0})
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["cap_M_face"] == pytest.approx(200.0, abs=0.05)
    assert v["cap_As_req"] == pytest.approx(910.0, abs=0.5)
    assert v["cap_V_Ed"] == pytest.approx(600.0, abs=0.05)
    assert v["cap_V_Rd"] == pytest.approx(661.6, abs=0.5)
    assert v["cap_v_Ed"] == pytest.approx(0.2000, abs=0.0005)
    assert v["cap_v_Rd"] == pytest.approx(0.3676, abs=0.0005)
    assert v["cap_utilization"] == pytest.approx(0.907, abs=0.002)  # one-way shear governs
    assert all(c["passed"] for c in out["checks"])
    punch = next(s for s in out["steps"] if s["formula_id"] == "pile_bs8110_punching")
    assert "|x| ≤ (1000+3·600)/2 = 1400 mm and |y| ≤ (400+3·600)/2 = 1100 mm → 0 pile(s) inside" in punch["substituted"]


def test_cap_ec2_rectangular_column():
    # Column 400 x 2000 mm, 3x3 piles at 1600 mm (centres -1600/0/+1600).
    # EC2 half-widths: (400+4*600)/2 = 1400 mm along B, (2000+4*600)/2 =
    # 2200 mm along L. Only the centre column (x = 0) passes the 1400 mm
    # side, so 3 piles are inside: V_net = 1200 - 3*133.3 = 800 kN,
    # v_Ed = 0.1243 MPa. The old square test counted only the (0, 0) pile
    # (V_net = 1066.7 kN, v_Ed = 0.1657 MPa) — conservative here, because
    # h_c > b_c keeps piles in that the true perimeter has passed.
    out = _result({"code": "EC7", "solve_for": "capacity", "soil": "clay",
                   "D": 0.6, "L": 40.0, "cu": 60.0, "cu_base": 80.0,
                   "alpha": 0.7, "Nc": 9.0, "Q": 1200.0,
                   "cap_B": 4000.0, "cap_L": 4000.0, "cap_bc": 400.0, "cap_hc": 2000.0,
                   "cap_d": 600.0, "cap_h": 700.0, "cap_fck": 30.0, "cap_fyk": 500.0,
                   "cap_As_prov": 4000.0, "cap_n_piles": 9, "cap_spacing": 1600.0},
                  citation="BS EN 1997-1:2004, §7")
    # Same pile as the EC2 golden, so the pile itself still fails the
    # DA1-C2 design resistance (R_c;d = 554.7 kN, utilisation 2.163);
    # every cap check passes.
    assert out["status"] == "anomaly"
    v = _vals(out)
    assert v["R_d"] == pytest.approx(554.7, abs=0.5)
    assert v["utilization"] == pytest.approx(2.163, abs=0.002)
    assert v["cap_M_face"] == pytest.approx(93.33, abs=0.05)
    assert v["cap_As_req"] == pytest.approx(903.7, abs=0.5)  # §9.2.1.1 minimum governs
    assert v["cap_V_Ed"] == pytest.approx(266.7, abs=0.05)
    assert v["cap_V_Rd"] == pytest.approx(911.4, abs=0.5)
    assert v["cap_v_Ed"] == pytest.approx(0.1243, abs=0.0005)
    assert v["cap_v_Rd"] == pytest.approx(0.3798, abs=0.0005)
    assert v["cap_utilization"] == pytest.approx(0.904, abs=0.002)  # steel governs
    assert any(not c["passed"] and c["name"] == "design_resistance_ok" for c in out["checks"])
    assert all(c["passed"] for c in out["checks"] if c["name"] != "design_resistance_ok")
    punch = next(s for s in out["steps"] if s["formula_id"] == "pile_ec2_punching")
    assert "|x| ≤ (400+4·600)/2 = 1400 mm and |y| ≤ (2000+4·600)/2 = 2200 mm → 3 pile(s) inside" in punch["substituted"]


def test_cap_aci_rectangular_column():
    # Column 2600 x 400 mm, 3x3 piles at 1600 mm. ACI half-widths:
    # (2600+600)/2 = 1600 mm along B, (400+600)/2 = 500 mm along L. Only
    # the centre row (y = 0) passes the 500 mm side, so 3 piles are
    # inside: V_net = 1200 - 3*133.3 = 800 kN, v_u = 0.1587 MPa against
    # φv_c = 0.7043 MPa (β_c = 6.5, the 0.17(1+2/β) expression governs).
    # The old square test used 1600 mm for both axes, counted all 9 piles
    # inside and reported v_u = 0.0000 MPa.
    out = _result({"code": "ACI", "solve_for": "capacity", "soil": "clay",
                   "D": 0.6, "L": 40.0, "cu": 60.0, "cu_base": 80.0,
                   "alpha": 0.7, "Nc": 9.0, "FS": 2.5, "Q": 1200.0,
                   "cap_B": 4200.0, "cap_L": 4000.0, "cap_bc": 2600.0, "cap_hc": 400.0,
                   "cap_d": 600.0, "cap_h": 700.0, "cap_fck": 30.0, "cap_fyk": 420.0,
                   "cap_As_prov": 6000.0, "cap_n_piles": 9, "cap_spacing": 1600.0},
                  citation="ACI 318-19, Ch. 13")
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["cap_M_face"] == pytest.approx(88.89, abs=0.05)
    assert v["cap_As_req"] == pytest.approx(1260.0, abs=0.5)  # §13.3.3.2 minimum governs
    assert v["cap_V_Ed"] == pytest.approx(266.7, abs=0.05)
    assert v["cap_V_Rd"] == pytest.approx(703.6, abs=0.5)
    assert v["cap_v_Ed"] == pytest.approx(0.1587, abs=0.0005)
    assert v["cap_v_Rd"] == pytest.approx(0.7043, abs=0.0005)
    assert v["cap_utilization"] == pytest.approx(0.882, abs=0.002)  # steel governs
    assert all(c["passed"] for c in out["checks"])
    punch = next(s for s in out["steps"] if s["formula_id"] == "pile_aci_punching")
    assert "|x| ≤ (2600+600)/2 = 1600 mm and |y| ≤ (400+600)/2 = 500 mm → 3 pile(s) inside" in punch["substituted"]


def test_cap_oneway_section_outside_cap_reports_instead_of_crashing():
    """W-batch crash regression (found by the S8 probe): a rectangular
    column whose one-way critical section falls outside the cap on one
    side — cap 3000×3000, column 2000×400, d = 600, ACI. B-direction:
    l_c = (3000−2000)/2 = 500 mm ≤ d = 600 mm, so there IS no B-direction
    critical section (V = 0 there); L-direction: l_c = 1300 mm > 600 mm,
    section at 800 mm from the face, 2 piles beyond it, V = 600 kN.
    λ_s = 0.7713, ρ_w = 0.002222, v_c = 0.3638 MPa, φV_c = 491.2 kN —
    one-way FAILS (utilisation 1.222 governs). The old code compared the
    None V_Rd of the missing direction and raised
    TypeError: '<=' not supported between instances of 'float' and
    'NoneType' at pile_capacity.py:862. The engine must REPORT: status
    anomaly, the failing check named, and a limitation stating which
    direction has no section and why."""
    out = _result({"code": "ACI", "solve_for": "capacity", "soil": "clay",
                   "D": 0.6, "L": 40.0, "cu": 60.0, "cu_base": 80.0,
                   "alpha": 0.7, "Nc": 9.0, "FS": 2.5, "Q": 1200.0,
                   "cap_B": 3000.0, "cap_L": 3000.0, "cap_bc": 2000.0, "cap_hc": 400.0,
                   "cap_d": 600.0, "cap_h": 700.0, "cap_fck": 30.0, "cap_fyk": 420.0,
                   "cap_As_prov": 4000.0, "cap_n_piles": 4, "cap_spacing": 2400.0},
                  citation="ACI 318-19, Ch. 13")
    assert out["status"] == "anomaly"
    v = _vals(out)
    assert v["cap_V_Ed"] == pytest.approx(600.0, abs=0.05)
    assert v["cap_V_Rd"] == pytest.approx(491.2, abs=0.5)
    assert v["cap_utilization"] == pytest.approx(1.222, abs=0.002)  # one-way shear governs
    assert any(not c["passed"] and c["name"] == "cap_oneway_shear_adequate" for c in out["checks"])
    assert all(c["passed"] for c in out["checks"] if c["name"] != "cap_oneway_shear_adequate")
    one_way = next(s for s in out["steps"] if s["formula_id"] == "pile_cap_oneway_shear")
    assert "no critical section" in one_way["substituted"]
    assert "L: V = 600.0 kN" in one_way["substituted"]
    assert any("B-direction" in lim and "l_c = 500 mm ≤ d = 600 mm" in lim for lim in out["limitations"])


def test_cap_bs8110_rectangular_column_punching_fails():
    # Same rectangular column as the BS golden above, but N = 2400 kN.
    # The rectangular test deducts nothing, so v = 0.4000 MPa against
    # v_c = 0.3676 MPa — punching FAILS. The old square test deducted
    # all 4 piles (V_net = 0, v = 0) and passed punching outright: this
    # is the unconservative direction the audit flagged (h_c < b_c).
    out = _result({"code": "BS8004", "solve_for": "capacity", "soil": "clay",
                   "D": 0.6, "L": 40.0, "cu": 60.0, "cu_base": 80.0,
                   "alpha": 0.7, "Nc": 9.0, "FS": 2.5, "Q": 2400.0,
                   "cap_B": 3000.0, "cap_L": 3000.0, "cap_bc": 1000.0, "cap_hc": 400.0,
                   "cap_d": 600.0, "cap_h": 700.0, "cap_fck": 30.0, "cap_fyk": 460.0,
                   "cap_As_prov": 4000.0, "cap_n_piles": 4, "cap_spacing": 2400.0})
    assert out["status"] == "anomaly"
    v = _vals(out)
    assert v["cap_M_face"] == pytest.approx(400.0, abs=0.05)
    assert v["cap_As_req"] == pytest.approx(1754.4, abs=0.5)  # flexure governs, not the minimum
    assert v["cap_V_Ed"] == pytest.approx(1200.0, abs=0.05)
    assert v["cap_V_Rd"] == pytest.approx(661.6, abs=0.5)
    assert v["cap_v_Ed"] == pytest.approx(0.4000, abs=0.0005)
    assert v["cap_v_Rd"] == pytest.approx(0.3676, abs=0.0005)
    assert v["cap_utilization"] == pytest.approx(1.814, abs=0.002)  # one-way shear governs
    assert any(not c["passed"] and c["name"] == "cap_punching_adequate" for c in out["checks"])


def test_cap_not_run_without_cap_inputs():
    out = _result({"code": "BS8004", "solve_for": "capacity", "soil": "clay",
                   "FS": 2.5, "Q": 500.0, **CLAY})
    assert out["status"] == "ok"
    assert "cap_utilization" not in _vals(out)
    assert any("pile-cap check not run" in lim for lim in out["limitations"])


# --------------------------------------------------------------------------- #
# Schema validation — impossible inputs are rejected, not silently solved.
# --------------------------------------------------------------------------- #
def test_validation_rejects_missing_strength():
    out = _result({"code": "BS8004", "solve_for": "capacity", "soil": "clay",
                   "D": 0.6, "L": 15.0, "cu": 0.0, "FS": 2.5})
    assert out["status"] == "validation_error"


def test_validation_rejects_partial_cap():
    out = _result({"code": "BS8004", "solve_for": "capacity", "soil": "clay",
                   "FS": 2.5, "Q": 500.0, "cap_B": 3000.0, **CLAY})
    assert out["status"] == "validation_error"


def test_validation_rejects_non_square_grid():
    out = _result({**CLAY, **CAP_BS, "code": "BS8004", "solve_for": "capacity",
                   "soil": "clay", "FS": 2.5, "Q": 500.0, "cap_n_piles": 6,
                   "cap_spacing": 2400.0})
    assert out["status"] == "validation_error"


def test_validation_rejects_length_with_pile_length():
    out = _result({"code": "BS8004", "solve_for": "pile_length", "soil": "clay",
                   "D": 0.6, "L": 15.0, "cu": 60.0, "FS": 2.5, "Q": 800.0})
    assert out["status"] == "validation_error"


def test_registry_entry():
    module = registry.get("geotech.pile_capacity")
    assert module is not None
    assert module.version == "0.1.0"
    assert module.domain == "geotechnical"
    assert module.output_keys == ["L_req", "Qs", "Qb", "Qult", "Qall", "R_d", "utilization",
                                  "FS_mob", "fs", "qb", "cap_M_face", "cap_As_req", "cap_V_Ed",
                                  "cap_V_Rd", "cap_v_Ed", "cap_v_Rd", "cap_utilization"]


# ── Plot ────────────────────────────────────────────────────────────────────

def test_plot_carries_the_resistance_curve():
    out = _result({"code": "BS8004", "solve_for": "capacity", "soil": "clay",
                   "FS": 2.5, "Q": 500.0, **CLAY})
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "pile_capacity"
    assert p["D"] == 0.6 and p["L"] == 15.0 and p["soil"] == "clay"
    assert p["Qs"] == 1187.5 and p["Qb"] == 203.6 and p["Qult"] == 1391.1
    assert p["allowable"] == 556.4 and p["allowable_label"] == "Q_a"
    assert p["fs"] == 42.0 and p["qb"] == 720.0 and p["utilisation"] == 0.899
    assert p["cap"] is None
    assert len(p["curve"]) == 13
    assert p["curve"][0] == {"z_m": 0.0, "Qs_kN": 0.0, "Qb_kN": 203.6, "Qult_kN": 203.6}
    assert p["curve"][-1]["Qult_kN"] == 1391.1  # the curve ends at the headline


def test_plot_cap_carries_the_cap_block():
    out = _result({"code": "BS8004", "solve_for": "capacity", "soil": "clay",
                   "D": 0.6, "L": 40.0, "cu": 60.0, "cu_base": 80.0,
                   "alpha": 0.7, "Nc": 9.0, "FS": 2.5, "Q": 1200.0, **CAP_BS})
    cap = out["plots"][0]["cap"]
    assert cap is not None
    assert cap["B_m"] == 3.0 and cap["L_m"] == 3.0 and cap["bc_m"] == 0.4
    assert cap["d_m"] == 0.6 and cap["h_m"] == 0.7
    assert cap["n_piles"] == 4 and cap["spacing_m"] == 2.4
    assert cap["M_face"] == 200.0 and cap["V_Ed"] == 600.0 and cap["V_Rd"] == 661.6
    assert cap["U_cap"] == 0.907


# ── Table links: Table 3.8 reference lives in the step note, never in KaTeX ──

def test_cap_bs8110_punching_reference_is_in_note_not_expression():
    """The Table 3.8 reference moved from the pile-cap punching KaTeX
    expression into the note. The cap is a BS 8004 run but the punching
    check itself is BS 8110 Table 3.8, so the note names BS 8110-1.
    Punching numbers unchanged (v_Ed 0.2273 MPa, cap V_Rd 661.6 kN)."""
    out = _result({"code": "BS8004", "solve_for": "capacity", "soil": "clay",
                   "D": 0.6, "L": 40.0, "cu": 60.0, "cu_base": 80.0,
                   "alpha": 0.7, "Nc": 9.0, "FS": 2.5, "Q": 1200.0, **CAP_BS})
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["cap_V_Rd"] == pytest.approx(661.6, abs=0.5)
    step = next(s for s in out["steps"] if s["formula_id"] == "pile_bs8110_punching")
    assert step["value"] == pytest.approx(0.2273, abs=0.001)
    assert "Table" not in step["expression"]
    assert step["note"] == "v_c is BS 8110-1 Table 3.8"
