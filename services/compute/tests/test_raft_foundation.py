"""Golden tests for struct.raft_foundation (BS 8110 / EC2 / ACI 318).

One scenario runs under all three codes so the codes can be compared side
by side — a 6000 kN total load on a 20 000 × 15 000 mm raft, allowable
pressure 150 kPa, governing column 1200 kN on a 400 × 400 mm column,
edge distances 1500 mm each way, effective depth 600 mm, overall depth
700 mm, provided steel 1500 mm²/m:

    A = 20·15 = 300 m², q_avg = q_max = q_min = 6000/300 = 20.00 kPa
    M = q_max·e²/2 = 20·1.5²/2 = 22.500 kN·m/m each way
    one-way shear: l_v = 1500 − 600 = 900 mm → V = 20·0.9 = 18.0 kN/m
    face shear: v₀ = 1200·10³/(1600·600) = 1.250 MPa

Per code (all by hand):
* BS 8110 (f_cu = 30, f_y = 460): σ = 0.67·30/1.5 = 13.4 MPa,
  f_yd = 460/1.15 = 400.0 MPa; K = 0.0021 < K′ = 0.1558, z = 0.95d =
  570 mm (cap governs), A_s,flex = M/(f_yd·z) = 98.7 mm²/m; minimum
  Table 3.25: 0.13%·1000·700 = 910.0 mm²/m governs → A_s,req = 910.0.
  v_c (Table 3.8) at 1500 mm²/m: 100A_s/(b_v d) = 0.250,
  (400/d)^(1/4) = 0.904, (30/25)^(1/3) = 1.063 → v_c = 0.3823 MPa →
  V_Rd = 229.4 kN/m. Punching at 1.5d: u₁ = 2(400+400) + 12·600 =
  8800 mm, V_net = 1200 − 20·4.84 = 1103.2 kN → v = 0.2089 MPa vs
  0.3823. Face: v₀ = 1.250 ≤ min(0.8√30, 5) = 4.382 MPa.
  Steel governs the utilisation: 910/1500 = 0.607.
* EC2 (f_ck = 30, f_yk = 500): f_cd = 17.0 MPa, f_yd = 434.783 MPa;
  A_s,flex = 90.8 mm²/m; minimum §9.2.1.1: f_ctm = 2.897 MPa →
  max(0.26·2.897/500, 0.0013)·1000·600 = 903.7 mm²/m governs.
  One-way: k = 1.577, ρ_l = 0.00250 → v_Rd,c = 0.3798 MPa →
  V_Rd = 227.9 kN/m. Punching at 2d: u₁ = 9138 mm,
  V_Ed,net = 1200 − 20·7.84 = 1043.2 kN → v_Ed = 1.15·1043.2·10³/
  (9138·600) = 0.2188 MPa vs v_Rd,c = 0.3798 MPa. Face: v_Ed,0 =
  1.438 ≤ v_Rd,max = 4.488 MPa. Steel governs: 903.7/1500 = 0.602.
* ACI (f'_c = 30, f_y = 420): R_n = 22.5·10⁶/(0.9·1000·600²) =
  0.0694 MPa → ρ = 0.000165 → A_s,flex = 99.3 mm²/m; minimum
  §13.3.3.2: 0.0018·1000·700 = 1260.0 mm²/m governs.
  One-way (Table 22.5.5.1 row (c)): ρ_w = 1500/(1000·600) = 0.00250 →
  v_c = 0.66·1.0·1.0·0.00250^(1/3)·√30 = 0.4906 MPa → φV_c = 220.8 kN/m.
  Punching at d/2: b_o = 4000 mm, V_u,net = 1200 − 20·1.0 = 1180.0 kN
  → v_u = 0.4917 MPa vs φv_c = 0.75·1.8075 = 1.3556 MPa.
  Steel governs: 1260/1500 = 0.840.

Design mode on the same loads (r = 1.0): A_req = 6000/150 = 40.000 m² →
B_req = L_req = 6325 mm → B = L = 6350 mm; q_avg = 6000/40.3225 =
148.80 kPa (utilisation 0.992, bearing governs); M = 148.80·1.5²/2 =
167.400 kN·m/m; flexure steel 734.2 mm²/m, minimum 910.0 governs;
V = 148.80·0.9 = 133.9 kN/m vs V_Rd = 194.2 kN/m (v_c at 910 mm²/m);
punching v = 0.0909 MPa vs 0.3236 MPa.

Eccentric golden (check mode, M_x = 6000 kN·m, M_y = 9000 kN·m):
Δq_x = 6·6000/(20·15²) = 8.00 kPa, Δq_y = 6·9000/(15·20²) = 9.00 kPa →
q_max = 20 + 8 + 9 = 37.00 kPa, q_min = 20 − 8 − 9 = 3.00 kPa;
M = 37·1.5²/2 = 41.625 kN·m/m; V = 37·0.9 = 33.3 kN/m;
punching V_net = 1200 − 37·4.84 = 1020.9 kN → v = 0.1934 MPa (BS 8110).
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

CHECK = {
    "solve_for": "check", "N_total": 6000.0, "q_allow": 150.0,
    "B": 20000.0, "L": 15000.0, "N_col": 1200.0, "bc": 400.0,
    "edge_B": 1500.0, "edge_L": 1500.0, "d": 600.0, "h": 700.0,
    "As_prov": 1500.0, "fck": 30.0,
}
DESIGN = {
    "N_total": 6000.0, "q_allow": 150.0, "N_col": 1200.0, "bc": 400.0,
    "edge_B": 1500.0, "edge_L": 1500.0, "d": 600.0, "h": 700.0, "fck": 30.0,
}
ECCENTRIC = dict(CHECK, M_x=6000.0, M_y=9000.0)


def _result(inputs, citation="BS 8110-1:1997, §3.11"):
    module = registry.get("struct.raft_foundation")
    assert module is not None, "struct.raft_foundation should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _checks(out):
    return {c["name"]: c["passed"] for c in out["checks"]}


# ── BS 8110-1:1997 §3.11 (check mode — the default example) ──────────────────

def test_bs8110_check_matches_hand_calc():
    out = _result({**CHECK, "fyk": 460.0})
    assert out["status"] == "ok"
    # Raft-plan plot: the plan carries the run's own geometry — 20000 ×
    # 15000 raft, governing column at the corner its 1500 mm edges describe,
    # BS 8110 punching at 1.5d (900 mm, u1 = 8800 mm).
    assert len(out["plots"]) == 1 and out["plots"][0]["kind"] == "raft_plan"
    plot = out["plots"][0]
    assert plot["B"] == 20000.0 and plot["L"] == 15000.0
    assert plot["edge_B"] == 1500.0 and plot["edge_L"] == 1500.0
    assert plot["punch_offset"] == 900.0 and plot["punch_perimeter"] == 8800.0
    assert plot["q_max"] == 20.0 and plot["M_B"] == 22.5 and plot["M_L"] == 22.5
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 20000.0, abs_tol=0.5)
    assert math.isclose(vals["L_prov"], 15000.0, abs_tol=0.5)
    assert math.isclose(vals["q_avg"], 20.0, abs_tol=0.01)
    assert math.isclose(vals["q_max"], 20.0, abs_tol=0.01)
    assert math.isclose(vals["q_min"], 20.0, abs_tol=0.01)
    assert math.isclose(vals["M_face"], 22.5, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 910.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 18.0, abs_tol=0.05)
    assert math.isclose(vals["V_Rd"], 229.4, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.2089, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 0.3823, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.607, abs_tol=0.002)
    # Results come back in output_keys order; the EC2-only governing
    # punching-perimeter row is absent on non-EC2 runs.
    expected_keys = [k for k in registry.get("struct.raft_foundation").output_keys if k != "governing_punching_perimeter"]
    assert [r["key"] for r in out["results"]] == expected_keys
    # The flexure step shows the minimum governing over the bending steel.
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required bottom steel"))
    assert math.isclose(steel_step["value"], 98.7, abs_tol=0.5)
    min_step = next(s for s in out["steps"] if s["label"].startswith("Minimum bottom steel"))
    assert math.isclose(min_step["value"], 910.0, abs_tol=0.5)
    face_step = next(s for s in out["steps"] if s["label"].startswith("Shear at the column face"))
    assert math.isclose(face_step["value"], 1.25, abs_tol=0.01)
    # With the BS 8110 citation passed, every step cites BS 8110 — never EC2/ACI.
    assert all("BS 8110" in s["citation"] for s in out["steps"])
    assert all("EC2" not in a and "BS EN" not in a and "ACI" not in a for a in out["assumptions"])
    # Suitability signals for the orchestrator's re-judgement: q_allow is a
    # visible given parameter, and the bearing checks pass loudly.
    q_allow_param = next(p for p in out["parameters"] if p["symbol"] == "q_{allow}")
    assert q_allow_param["value"] == "150" and q_allow_param["role"] == "given"
    assert _checks(out)["bearing_adequate"] is True
    assert _checks(out)["no_uplift"] is True


def test_bs8110_checks_pass():
    out = _result({**CHECK, "fyk": 460.0})
    checks = _checks(out)
    assert checks["bearing_adequate"] is True
    assert checks["no_uplift"] is True
    assert checks["section_ductile"] is True
    assert checks["minimum_reinforcement"] is True
    assert checks["steel_adequate"] is True
    assert checks["oneway_shear_adequate"] is True
    assert checks["punching_adequate"] is True
    assert checks["face_shear_adequate"] is True
    # Total steel per direction: 910 mm²/m × 15 m = 13 650 mm² (B), × 20 m = 18 200 mm² (L).
    totals = [p for p in out["parameters"] if p["name"].startswith("Required total")]
    assert totals[0]["value"] == "13650"
    assert totals[1]["value"] == "18200"


def test_worked_calculation_present():
    out = _result({**CHECK, "fyk": 460.0})
    assert len(out["steps"]) >= 10, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.raft_foundation"
    assert out["provenance"]["module_version"] == "0.1.0"
    # The interior-span limitation is stated, not hidden.
    assert any("Interior spans" in lim or "interior spans" in lim for lim in out["limitations"])


def test_reproducible():
    assert _result({**CHECK, "fyk": 460.0})["results"] == _result(
        {**CHECK, "fyk": 460.0})["results"]


# ── EC2 (BS EN 1992-1-1 / BS EN 1997-1) ───────────────────────────────────────

def test_ec2_check_matches_hand_calc():
    out = _result({**CHECK, "code": "EC2", "fyk": 500.0},
                  citation="BS EN 1992-1-1:2004, §6.4")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 20000.0, abs_tol=0.5)
    assert math.isclose(vals["L_prov"], 15000.0, abs_tol=0.5)
    assert math.isclose(vals["q_avg"], 20.0, abs_tol=0.01)
    assert math.isclose(vals["q_max"], 20.0, abs_tol=0.01)
    assert math.isclose(vals["q_min"], 20.0, abs_tol=0.01)
    assert math.isclose(vals["M_face"], 22.5, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 903.7, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 18.0, abs_tol=0.05)
    assert math.isclose(vals["V_Rd"], 227.9, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.2188, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 0.3798, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.602, abs_tol=0.002)
    # Governing punching perimeter: the 2d check (0.576) beats the face
    # check (0.320), so the search names the control perimeter at 2d.
    assert math.isclose(vals["governing_punching_perimeter"], 1200.0, abs_tol=0.1)
    gov_row = next(r for r in out["results"] if r["key"] == "governing_punching_perimeter")
    assert "control perimeter at 2d (u₁)" in gov_row["label"]
    assert gov_row["symbol"] == r"u_{gov}"
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required bottom steel"))
    assert math.isclose(steel_step["value"], 90.8, abs_tol=0.5)
    assert all("BS EN 1992" in s["citation"] for s in out["steps"])
    assert all("BS 8110" not in a and "ACI" not in a for a in out["assumptions"])
    checks = _checks(out)
    assert checks["oneway_shear_adequate"] is True
    assert checks["punching_adequate"] is True
    assert checks["face_shear_adequate"] is True


# ── ACI 318 Chapter 13 ────────────────────────────────────────────────────────

def test_aci_check_matches_hand_calc():
    out = _result({**CHECK, "code": "ACI", "fyk": 420.0},
                  citation="ACI 318-19, Ch. 13")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 20000.0, abs_tol=0.5)
    assert math.isclose(vals["L_prov"], 15000.0, abs_tol=0.5)
    assert math.isclose(vals["q_avg"], 20.0, abs_tol=0.01)
    assert math.isclose(vals["q_max"], 20.0, abs_tol=0.01)
    assert math.isclose(vals["q_min"], 20.0, abs_tol=0.01)
    assert math.isclose(vals["M_face"], 22.5, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 1260.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 18.0, abs_tol=0.05)
    assert math.isclose(vals["V_Rd"], 220.8, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.4917, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 1.3556, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.84, abs_tol=0.002)
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required bottom steel"))
    assert math.isclose(steel_step["value"], 99.3, abs_tol=0.5)
    assert all("ACI 318" in s["citation"] for s in out["steps"])
    assert all("BS 8110" not in a and "BS EN" not in a and "EC2" not in a for a in out["assumptions"])
    checks = _checks(out)
    assert checks["tension_controlled"] is True
    assert checks["oneway_shear_adequate"] is True
    assert checks["punching_adequate"] is True


def test_aci_min_steel_fy_500_follows_table_24_4_3_2():
    """Audit W2: ACI 318-19 Table 24.4.3.2 gives ρ_min = max(0.0018·420/f_y,
    0.0014) for f_y ≥ 420 MPa. At f_y = 500 MPa, ρ_min = 0.001512, so
    A_s,min = 0.001512·1000·700 = 1058.4 mm²/m (the old flat 0.0018 gave
    1260.0, 19.0% high). The flexure steel (99.3 at f_y = 420, lower at
    500) is well below it, so the minimum still governs A_s,req."""
    out = _result({**CHECK, "code": "ACI", "fyk": 500.0},
                  citation="ACI 318-19, Ch. 13")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["A_s_req"], 1058.4, abs_tol=0.5)
    min_step = next(s for s in out["steps"] if s["label"].startswith("Minimum bottom steel"))
    assert math.isclose(min_step["value"], 1058.4, abs_tol=0.5)
    assert "max(0.0018·420/f_y, 0.0014)" in min_step["substituted"]


# ── Design mode ───────────────────────────────────────────────────────────────

def test_bs8110_design_matches_hand_calc():
    out = _result({**DESIGN, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 6350.0, abs_tol=0.5)
    assert math.isclose(vals["L_prov"], 6350.0, abs_tol=0.5)
    assert math.isclose(vals["q_avg"], 148.8, abs_tol=0.05)
    assert math.isclose(vals["q_max"], 148.8, abs_tol=0.05)
    assert math.isclose(vals["q_min"], 148.8, abs_tol=0.05)
    assert math.isclose(vals["M_face"], 167.4, abs_tol=0.05)
    assert math.isclose(vals["A_s_req"], 910.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 133.9, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 194.2, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.0909, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 0.3236, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.992, abs_tol=0.002)
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required bottom steel"))
    assert math.isclose(steel_step["value"], 734.2, abs_tol=0.5)
    assert _checks(out)["bearing_adequate"] is True
    assert "steel_adequate" not in _checks(out), "design mode sizes the steel — there is nothing provided to check it against"


def test_ec2_and_aci_design_match_hand_calc():
    out = _result({**DESIGN, "code": "EC2", "fyk": 500.0},
                  citation="BS EN 1992-1-1:2004, §6.4")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 6350.0, abs_tol=0.5)
    assert math.isclose(vals["L_prov"], 6350.0, abs_tol=0.5)
    assert math.isclose(vals["q_avg"], 148.8, abs_tol=0.05)
    assert math.isclose(vals["M_face"], 167.4, abs_tol=0.05)
    assert math.isclose(vals["A_s_req"], 903.7, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 133.9, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 227.9, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.007, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 0.3798, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.992, abs_tol=0.002)
    # Governing punching perimeter: the face check (0.320) beats the 2d
    # check (0.018) on this design golden, so the search names the face.
    assert math.isclose(vals["governing_punching_perimeter"], 0.0, abs_tol=0.1)
    gov_row = next(r for r in out["results"] if r["key"] == "governing_punching_perimeter")
    assert "column face (u₀)" in gov_row["label"]

    out = _result({**DESIGN, "code": "ACI", "fyk": 420.0},
                  citation="ACI 318-19, Ch. 13")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 6350.0, abs_tol=0.5)
    assert math.isclose(vals["A_s_req"], 1260.0, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 208.3, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.438, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 1.3556, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.992, abs_tol=0.002)


def test_design_aspect_ratio_two():
    """r = 2.0: A_req = 40 m² → B_req = √(40/2)·1000 = 4472 mm → 4500 mm,
    L_req = 2·4472 = 8944 mm → 8950 mm; q_avg = 6000/40.275 = 148.98 kPa."""
    out = _result({**DESIGN, "aspect_ratio": 2.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 4500.0, abs_tol=0.5)
    assert math.isclose(vals["L_prov"], 8950.0, abs_tol=0.5)
    assert math.isclose(vals["q_avg"], 148.98, abs_tol=0.05)
    assert math.isclose(vals["q_max"], 148.98, abs_tol=0.05)


# ── Design mode with moments — the plan grows (audit G2) ────────────────────
# N-only plan: B = L = 6350 mm, q_avg = 148.80 kPa.
# M_x = 1500, M_y = 2000 kN·m: N-only q_max = 148.80 + 35.15 + 46.87
#   = 230.82 kPa > 150; growing in 50 mm steps keeping r = 1, the first
#   passing size is 7650 mm: q_avg = 6000/58.5225 = 102.52,
#   Δq_x = 6·1500/447.70 = 20.10, Δq_y = 6·2000/447.70 = 26.80,
#   q_max = 149.43 ≤ 150, q_min = 102.52 − 20.10 − 26.80 = 55.62 ≥ 0
#   (7600 mm fails at q_max = 151.72). M_x = 6000, M_y = 9000: q_min ≥ 0
#   needs s ≥ 15 m, so the plan grows to 15000 mm
#   (q_max = 53.33, q_min = 0.00).

def test_design_with_moments_enlarges_plan():
    out = _result({**DESIGN, "fyk": 460.0, "M_x": 1500.0, "M_y": 2000.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 7650.0, abs_tol=0.5)
    assert math.isclose(vals["L_prov"], 7650.0, abs_tol=0.5)
    assert math.isclose(vals["q_max"], 149.43, abs_tol=0.05)
    assert math.isclose(vals["q_min"], 55.62, abs_tol=0.05)
    assert _checks(out)["bearing_adequate"] is True
    assert _checks(out)["no_uplift"] is True
    plan_step = next(s for s in out["steps"] if s["label"].startswith("Required plan"))
    assert "enlarged keeping r = 1" in plan_step["substituted"]
    assert "230.82" in plan_step["substituted"]


def test_design_with_large_moments_grows_to_no_uplift():
    out = _result({**DESIGN, "fyk": 460.0, "M_x": 6000.0, "M_y": 9000.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 15000.0, abs_tol=0.5)
    assert math.isclose(vals["L_prov"], 15000.0, abs_tol=0.5)
    assert math.isclose(vals["q_max"], 53.33, abs_tol=0.05)
    assert math.isclose(vals["q_min"], 0.0, abs_tol=0.05)
    assert _checks(out)["no_uplift"] is True


def test_design_with_unfittable_moments_is_anomaly():
    # Moments so large no plan within the 400-step cap fits: the N-only
    # plan is returned and the run is refused, not silently enlarged.
    out = _result({**DESIGN, "fyk": 460.0, "M_x": 60000.0, "M_y": 90000.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    plan_step = next(s for s in out["steps"] if s["label"].startswith("Required plan"))
    assert "could not be enlarged" in plan_step["substituted"]


def test_design_with_small_moments_grows_one_step():
    # M_x = M_y = 100: N-only q_max = 153.49 > 150, so one 50 mm step.
    out = _result({**DESIGN, "fyk": 460.0, "M_x": 100.0, "M_y": 100.0})
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["B_prov"], 6450.0, abs_tol=0.5)
    assert math.isclose(_vals(out)["q_max"], 148.69, abs_tol=0.05)


# ── Eccentric loading — the bearing split ─────────────────────────────────────

def test_eccentric_check_bearing_split():
    """M_x = 6000, M_y = 9000 kN·m: Δq_x = 8.00, Δq_y = 9.00 kPa →
    q_max = 37.00, q_min = 3.00 kPa. The moments move the pressure but the
    minimum steel still governs, so the utilisation stays 0.607."""
    out = _result({**ECCENTRIC, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["q_avg"], 20.0, abs_tol=0.01)
    assert math.isclose(vals["q_max"], 37.0, abs_tol=0.01)
    assert math.isclose(vals["q_min"], 3.0, abs_tol=0.01)
    assert math.isclose(vals["M_face"], 41.625, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 910.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 33.3, abs_tol=0.05)
    assert math.isclose(vals["V_Rd"], 229.4, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.1934, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 0.3823, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.607, abs_tol=0.002)
    assert _checks(out)["no_uplift"] is True


def test_eccentric_ec2_and_aci():
    out = _result({**ECCENTRIC, "code": "EC2", "fyk": 500.0},
                  citation="BS EN 1992-1-1:2004, §6.4")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["q_max"], 37.0, abs_tol=0.01)
    assert math.isclose(vals["q_min"], 3.0, abs_tol=0.01)
    assert math.isclose(vals["M_face"], 41.625, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 903.7, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 33.3, abs_tol=0.05)
    assert math.isclose(vals["v_Ed_punch"], 0.1908, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 0.3798, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.602, abs_tol=0.002)

    out = _result({**ECCENTRIC, "code": "ACI", "fyk": 420.0},
                  citation="ACI 318-19, Ch. 13")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["q_max"], 37.0, abs_tol=0.01)
    assert math.isclose(vals["q_min"], 3.0, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 1260.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 33.3, abs_tol=0.05)
    assert math.isclose(vals["v_Ed_punch"], 0.4846, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 1.3556, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.84, abs_tol=0.002)


# ── Bearing refusals — loud anomalies, never silent passes ────────────────────

def test_check_mode_bearing_failure_is_flagged():
    """An 8000 × 4000 mm raft under the same load: q = 187.5 kPa against
    150 kPa allowable — utilisation 1.25, anomaly, never a silent pass."""
    out = _result({**CHECK, "B": 8000.0, "L": 4000.0, "fyk": 460.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["q_avg"], 187.5, abs_tol=0.05)
    assert math.isclose(vals["q_max"], 187.5, abs_tol=0.05)
    assert math.isclose(vals["utilisation"], 1.25, abs_tol=0.01)
    assert _checks(out)["bearing_adequate"] is False
    assert _checks(out)["no_uplift"] is True


def test_uplift_is_flagged():
    """M_x = 20000, M_y = 15000 kN·m: Δq_x = 26.67, Δq_y = 15.00 kPa →
    q_max = 61.67 kPa (still under the allowable) but q_min = −21.67 kPa —
    the raft would lift off at one edge. Anomaly on the uplift check alone;
    the pressure is NOT redistributed over a reduced contact area."""
    out = _result({**CHECK, "M_x": 20000.0, "M_y": 15000.0, "fyk": 460.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["q_max"], 61.67, abs_tol=0.01)
    assert math.isclose(vals["q_min"], -21.67, abs_tol=0.01)
    assert _checks(out)["bearing_adequate"] is True
    assert _checks(out)["no_uplift"] is False
    assert any("lift off" in lim for lim in out["limitations"])


# ── Edge cases ────────────────────────────────────────────────────────────────

def test_edge_at_or_inside_d_gives_zero_oneway_shear():
    """edge = 500 mm < d = 600 mm: the section at d from the face falls
    outside the raft, so the one-way shear is zero — flagged, never drawn
    as if it were there. The run still passes on the other checks."""
    out = _result({**CHECK, "edge_B": 500.0, "edge_L": 500.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_face"], 2.5, abs_tol=0.01)
    assert math.isclose(vals["V_Ed"], 0.0, abs_tol=0.01)
    assert math.isclose(vals["V_Rd"], 0.0, abs_tol=0.01)
    assert "oneway_shear_adequate" not in _checks(out)


def test_design_over_balanced_is_flagged():
    """A 3000 mm edge strip on d = 250 mm: K = 0.357 > K′ = 0.1558 — the
    section cannot be sized (a raft is not doubly reinforced here). Anomaly
    with no results, not a fabricated design."""
    out = _result({"N_total": 6000.0, "q_allow": 150.0, "N_col": 1200.0,
                   "bc": 400.0, "edge_B": 3000.0, "edge_L": 3000.0,
                   "d": 250.0, "h": 300.0, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("K" in lim and "0.1558" in lim for lim in out.get("limitations", []))
    assert _checks(out)["section_adequate"] is False


def test_bs8110_min_steel_needs_overall_depth():
    """Without h the Table 3.25 check cannot run: the check still succeeds
    on the flexure steel (98.7 mm²/m), but a limitation says why the
    minimum was not evaluated — the engine must not invent A_s,min."""
    out = _result({k: v for k, v in CHECK.items() if k != "h"} | {"fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["A_s_req"], 98.7, abs_tol=0.5)
    assert any("overall depth h" in lim for lim in out.get("limitations", []))
    assert "minimum_reinforcement" not in _checks(out)


# ── Validation (never fabricate a number from an ill-posed input) ────────────

def test_rejects_invalid_inputs():
    module = registry.get("struct.raft_foundation")
    # Governing column load missing — punching cannot be checked.
    bad = module.run({k: v for k, v in CHECK.items() if k != "N_col"} | {"fyk": 460.0})
    assert bad["status"] == "validation_error"
    # Design mode must not also be given a plan size.
    bad = module.run({**DESIGN, "B": 6350.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # Check mode needs the provided steel.
    bad = module.run({k: v for k, v in CHECK.items() if k != "As_prov"} | {"fyk": 460.0})
    assert bad["status"] == "validation_error"
    # Check mode needs both plan dimensions.
    bad = module.run({k: v for k, v in CHECK.items() if k != "L"} | {"fyk": 460.0})
    assert bad["status"] == "validation_error"
    # The raft must project beyond the governing column.
    bad = module.run({**CHECK, "B": 400.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # The governing column load cannot exceed the total load.
    bad = module.run({**CHECK, "N_col": 6001.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # Negative total load.
    bad = module.run({**DESIGN, "N_total": -6000.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"


# ── Table links: Table 3.8 reference lives in the step note, never in KaTeX ──

def test_bs8110_punching_reference_is_in_note_not_expression():
    """The Table 3.8 reference moved from the punching KaTeX expression
    into the note; punching numbers unchanged (v_Ed 0.2089, v_Rd 0.3823 MPa)."""
    out = _result({**CHECK, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["v_Ed_punch"], 0.2089, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 0.3823, abs_tol=0.001)
    step = next(s for s in out["steps"] if s["formula_id"] == "raft_bs8110_punching")
    assert "Table" not in step["expression"]
    assert step["note"] == "v_c is BS 8110-1 Table 3.8"
