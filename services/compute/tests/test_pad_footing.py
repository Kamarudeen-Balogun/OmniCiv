"""Golden tests for struct.pad_footing (BS 8110 / EC2 / ACI 318).

One scenario runs under all three codes so the codes can be compared side by
side — a 1200 kN column on a 400 × 400 mm column, allowable pressure
150 kPa, effective depth 550 mm, overall depth 650 mm:

    A_req = 1200/150 = 8.000 m² → B_req = 2828 mm → B = L = 2850 mm
    A = 8.1225 m², q = 1200/8.1225 = 147.74 kPa (utilisation 0.985)
    l_c = (2850 − 400)/2 = 1225 mm
    M = q·l_c²/2 = 147.74·1.225²/2 = 110.849 kN·m/m each way
    one-way shear: l_v = 1225 − 550 = 675 mm → V = 147.74·2.85·0.675 = 284.2 kN

Per code (all by hand):
* BS 8110 (f_cu = 30, f_y = 460): σ = 0.67·30/1.5 = 13.4 MPa,
  f_yd = 460/1.15 = 400.0 MPa; K = 0.0122 < K′ = 0.1558, z = 0.95d =
  522.5 mm (cap governs), A_s,flex = M/(f_yd·z) = 530.4 mm²/m; minimum
  Table 3.25: 0.13%·1000·650 = 845.0 mm²/m governs → A_s,req = 845.0.
  v_c (Table 3.8): 100A_s/(b_v d) = 0.154, (400/d)^(1/4) = 0.924,
  (30/25)^(1/3) = 1.063 → v_c = 0.3322 MPa → V_Rd = 520.7 kN.
  Punching at 1.5d: u₁ = 2(400+400) + 12·550 = 8200 mm,
  V_net = 1200 − 147.74·4.2025 = 579.1 kN → v = 0.1284 MPa vs 0.3322.
  Face: v₀ = 1200·10³/(1600·550) = 1.364 ≤ min(0.8√30, 5) = 4.382 MPa.
  Bar concentration: l_c = 1225 ≤ 3·400/4 + 9·550/4 = 1537.5 mm → uniform.
* EC2 (f_ck = 30, f_yk = 500): f_cd = 17.0 MPa, f_yd = 434.783 MPa;
  K = 0.0122 < K′ = 0.1673, z = 522.5 mm (cap governs),
  A_s,flex = 487.9 mm²/m; minimum §9.2.1.1: f_ctm = 2.896 MPa →
  max(0.26·2.896/500, 0.0013)·1000·550 = 828.4 mm²/m governs.
  One-way: k = 1.603, ρ_l = 0.00151 → v_Rd,c = 0.3180, v_min = 0.3891
  governs → V_Rd = 609.9 kN. Punching at 2d: u₁ = 8512 mm,
  V_Ed,net = 201.3 kN → v_Ed = 1.15·201.3·10³/(8512·550) = 0.0494 MPa
  vs v_Rd,c = 0.3891 MPa. Face: v_Ed,0 = 1.568 ≤ v_Rd,max = 4.488 MPa.
* ACI (f'_c = 30, f_y = 420): R_n = 110.849·10⁶/(0.9·1000·550²) =
  0.4072 MPa → ρ = 0.000977 → A_s,flex = 537.5 mm²/m; minimum
  §13.3.3.2: 0.0018·1000·650 = 1170.0 mm²/m governs.
  One-way (Table 22.5.5.1 row (c)): ρ_w = 1170/(1000·550) = 0.00213 →
  v_c = 0.66·1.0·1.0·0.00213^(1/3)·√30 = 0.4649 MPa → φV_c = 546.6 kN.
  Punching at d/2: b_o = 3800 mm, V_u,net = 1066.7 kN → v_u = 0.5104 MPa
  vs φv_c = 0.75·1.8075 = 1.3556 MPa.

In every code the minimum steel governs the flexure steel, and bearing
(0.985) governs the utilisation.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

BASE = {"N_Ed": 1200.0, "q_allow": 150.0, "bc": 400.0, "d": 550.0, "h": 650.0}


def _result(inputs, citation="BS 8110-1:1997, §3.11"):
    module = registry.get("struct.pad_footing")
    assert module is not None, "struct.pad_footing should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── BS 8110-1:1997 §3.11 (design mode — the default example) ──────────────────

def test_bs8110_design_matches_hand_calc():
    out = _result({**BASE, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 2850.0, abs_tol=0.5)
    assert math.isclose(vals["L_prov"], 2850.0, abs_tol=0.5)
    assert math.isclose(vals["q_applied"], 147.74, abs_tol=0.05)
    assert math.isclose(vals["M_face"], 110.849, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 845.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 284.2, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 520.7, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.1284, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 0.3322, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.985, abs_tol=0.002)
    # Results come back in output_keys order; the EC2-only governing
    # punching-perimeter row is absent on non-EC2 runs.
    expected_keys = [k for k in registry.get("struct.pad_footing").output_keys if k != "governing_punching_perimeter"]
    assert [r["key"] for r in out["results"]] == expected_keys
    # The flexure step shows the minimum governing over the bending steel.
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required bottom steel"))
    assert math.isclose(steel_step["value"], 530.4, abs_tol=0.5)
    min_step = next(s for s in out["steps"] if s["label"].startswith("Minimum bottom steel"))
    assert math.isclose(min_step["value"], 845.0, abs_tol=0.5)
    # With the BS 8110 citation passed, every step cites BS 8110 — never EC2/ACI.
    assert all("BS 8110" in s["citation"] for s in out["steps"])
    assert all("EC2" not in a and "BS EN" not in a and "ACI" not in a for a in out["assumptions"])


def test_bs8110_checks_pass():
    out = _result({**BASE, "fck": 30.0, "fyk": 460.0})
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["bearing_adequate"] is True
    assert checks["section_ductile"] is True
    assert checks["minimum_reinforcement"] is True
    assert checks["oneway_shear_adequate"] is True
    assert checks["punching_adequate"] is True
    assert checks["face_shear_adequate"] is True
    assert checks["bar_concentration"] is True
    # Total steel per direction: 845 mm²/m × 2.85 m = 2408 mm².
    totals = [p for p in out["parameters"] if p["name"].startswith("Required total")]
    assert totals[0]["value"] == "2408"


def test_worked_calculation_present():
    out = _result({**BASE, "fck": 30.0, "fyk": 460.0})
    assert len(out["steps"]) >= 10, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.pad_footing"
    assert out["provenance"]["module_version"] == "0.1.0"


def test_reproducible():
    assert _result({**BASE, "fck": 30.0, "fyk": 460.0})["results"] == _result(
        {**BASE, "fck": 30.0, "fyk": 460.0})["results"]


# ── EC2 (BS EN 1992-1-1 / BS EN 1997-1) ───────────────────────────────────────

def test_ec2_design_matches_hand_calc():
    out = _result({**BASE, "code": "EC2", "fck": 30.0, "fyk": 500.0},
                  citation="BS EN 1992-1-1:2004, §6.4")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 2850.0, abs_tol=0.5)
    assert math.isclose(vals["q_applied"], 147.74, abs_tol=0.05)
    assert math.isclose(vals["M_face"], 110.849, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 828.4, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 284.2, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 609.9, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.0494, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 0.3891, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.985, abs_tol=0.002)
    # Governing punching perimeter: the face check (0.349) beats the 2d
    # check (0.127) on this golden, so the search names the column face.
    assert math.isclose(vals["governing_punching_perimeter"], 0.0, abs_tol=0.1)
    gov_row = next(r for r in out["results"] if r["key"] == "governing_punching_perimeter")
    assert "column face (u₀)" in gov_row["label"]
    assert gov_row["symbol"] == r"u_{gov}"
    gov_step = next(s for s in out["steps"] if s["label"] == "Governing utilisation")
    assert "governing punching perimeter" in gov_step["substituted"]
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required bottom steel"))
    assert math.isclose(steel_step["value"], 487.9, abs_tol=0.5)
    assert all("BS EN 1992" in s["citation"] for s in out["steps"])
    assert all("BS 8110" not in a and "ACI" not in a for a in out["assumptions"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["oneway_shear_adequate"] is True
    assert checks["punching_adequate"] is True
    assert checks["face_shear_adequate"] is True


# ── ACI 318 Chapter 13 ────────────────────────────────────────────────────────

def test_aci_design_matches_hand_calc():
    out = _result({**BASE, "code": "ACI", "fck": 30.0, "fyk": 420.0},
                  citation="ACI 318-19, Ch. 13")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 2850.0, abs_tol=0.5)
    assert math.isclose(vals["q_applied"], 147.74, abs_tol=0.05)
    assert math.isclose(vals["M_face"], 110.849, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 1170.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 284.2, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 546.6, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.5104, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 1.3556, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.985, abs_tol=0.002)
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required bottom steel"))
    assert math.isclose(steel_step["value"], 537.5, abs_tol=0.5)
    assert all("ACI 318" in s["citation"] for s in out["steps"])
    assert all("BS 8110" not in a and "BS EN" not in a and "EC2" not in a for a in out["assumptions"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["tension_controlled"] is True
    assert checks["oneway_shear_adequate"] is True
    assert checks["punching_adequate"] is True


def test_aci_min_steel_fy_500_follows_table_24_4_3_2():
    """Audit W2: ACI 318-19 Table 24.4.3.2 gives ρ_min = max(0.0018·420/f_y,
    0.0014) for f_y ≥ 420 MPa — NOT a flat 0.0018. At f_y = 500 MPa,
    ρ_min = max(0.0018·420/500, 0.0014) = 0.001512, so A_s,min =
    0.001512·1000·650 = 982.8 mm²/m (the old flat 0.0018 gave 1170.0,
    19.0% high). The flexure steel (451.5 at f_y = 500) is lower, so
    the minimum still governs A_s,req. At Grade 60 (f_y = 420) the rule
    is still 0.0018 — the existing golden (A_s,req = 1170.0) is the
    regression check."""
    out = _result({**BASE, "code": "ACI", "fck": 30.0, "fyk": 500.0},
                  citation="ACI 318-19, Ch. 13")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["A_s_req"], 982.8, abs_tol=0.5)
    min_step = next(s for s in out["steps"] if s["label"].startswith("Minimum bottom steel"))
    assert math.isclose(min_step["value"], 982.8, abs_tol=0.5)
    assert "max(0.0018·420/f_y, 0.0014)" in min_step["substituted"]
    assert "at f_y = 500 MPa this is 0.0015" in min_step["substituted"]


# ── Check mode (given footing + provided steel) ───────────────────────────────

def test_check_mode_adequate_footing_passes():
    """The designed BS 8110 footing, checked with 3000 mm² total steel each
    way (1052.6 mm²/m): steel utilisation 845/1052.6 = 0.803, one-way
    V_Rd = 560.2 kN, punching v_Rd = 0.3574 MPa — bearing still governs."""
    out = _result({
        "solve_for": "check", **BASE, "B": 2850.0, "L": 2850.0,
        "As_prov": 3000.0, "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["A_s_req"], 845.0, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 560.2, abs_tol=0.5)
    assert math.isclose(vals["v_Rd_punch"], 0.3574, abs_tol=0.001)
    assert math.isclose(vals["utilisation"], 0.985, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["steel_adequate"] is True


def test_check_mode_bearing_failure_is_flagged():
    """A 2000 × 2000 mm footing under the same load: q = 300 kPa against
    150 kPa allowable — utilisation 2.0, anomaly, never a silent pass."""
    out = _result({
        "solve_for": "check", **BASE, "B": 2000.0, "L": 2000.0,
        "As_prov": 3000.0, "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["q_applied"], 300.0, abs_tol=0.05)
    assert math.isclose(vals["utilisation"], 2.0, abs_tol=0.01)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["bearing_adequate"] is False


def test_check_mode_rectangular_short_direction_steel_short():
    """Rectangular 3200 × 2600 mm footing: the L-direction steel
    (2600 mm² total = 812.5 mm²/m) falls short of the 845 mm²/m required —
    steel utilisation 845/812.5 = 1.04, anomaly on the steel check alone."""
    out = _result({
        "solve_for": "check", **BASE, "B": 3200.0, "L": 2600.0,
        "As_prov": 3000.0, "As_prov_L": 2600.0, "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["M_face"], 141.346, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 1.04, abs_tol=0.01)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["steel_adequate"] is False
    assert checks["bearing_adequate"] is True


# ── Honest failures (never fabricate a number) ────────────────────────────────

def test_design_over_balanced_is_flagged():
    """N = 3000 kN on d = 250 mm: K = 0.1660 > K′ = 0.1558 — the section
    cannot be sized (a pad footing is not doubly reinforced). Anomaly with
    no results, not a fabricated design."""
    out = _result({"N_Ed": 3000.0, "q_allow": 150.0, "bc": 400.0, "d": 250.0,
                   "h": 300.0, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("K" in lim and "0.1558" in lim for lim in out.get("limitations", []))
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["section_adequate"] is False


def test_design_shallow_depth_fails_punching_honestly():
    """The same load on d = 250 mm sizes the plan fine but the punching
    stress (0.874 MPa) exceeds v_c (0.590 MPa) — anomaly WITH results, so
    the engineer can see which check fails and by how much."""
    out = _result({"N_Ed": 1200.0, "q_allow": 150.0, "bc": 400.0, "d": 250.0,
                   "h": 300.0, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["v_Ed_punch"], 0.8736, abs_tol=0.002)
    assert math.isclose(vals["v_Rd_punch"], 0.5903, abs_tol=0.002)
    assert math.isclose(vals["utilisation"], 1.48, abs_tol=0.005)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["punching_adequate"] is False


def test_rejects_invalid_inputs():
    module = registry.get("struct.pad_footing")
    # Design mode must not also be given a plan size.
    bad = module.run({"N_Ed": 1200.0, "q_allow": 150.0, "B": 2850.0,
                      "bc": 400.0, "d": 550.0, "fck": 30.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # Check mode needs the provided steel.
    bad = module.run({"solve_for": "check", "N_Ed": 1200.0, "q_allow": 150.0,
                      "B": 2850.0, "bc": 400.0, "d": 550.0, "fck": 30.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # The footing must project beyond the column.
    bad = module.run({"solve_for": "check", "N_Ed": 1200.0, "q_allow": 150.0,
                      "B": 400.0, "bc": 400.0, "d": 550.0, "As_prov": 3000.0,
                      "fck": 30.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # Negative load.
    bad = module.run({"N_Ed": -1200.0, "q_allow": 150.0, "bc": 400.0,
                      "d": 550.0, "fck": 30.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"


def test_bs8110_min_steel_needs_overall_depth():
    """Without h the Table 3.25 check cannot run: the design still succeeds
    on the flexure steel (530.4 mm²/m), but a limitation says why the
    minimum was not evaluated — the engine must not invent A_s,min."""
    out = _result({"N_Ed": 1200.0, "q_allow": 150.0, "bc": 400.0, "d": 550.0,
                   "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["A_s_req"], 530.4, abs_tol=0.5)
    assert any("overall depth h" in lim for lim in out.get("limitations", []))
    assert "minimum_reinforcement" not in {c["name"] for c in out["checks"]}


def test_bs8110_min_steel_untabulated_grade():
    """f_y = 500 is not a Table 3.25 grade (250/460 only): the minimum check
    is skipped with a limitation, while the design still succeeds."""
    out = _result({**BASE, "fck": 30.0, "fyk": 500.0})
    assert out["status"] == "ok"
    assert any("Table 3.25" in lim and "250 and 460" in lim for lim in out.get("limitations", []))
    assert "minimum_reinforcement" not in {c["name"] for c in out["checks"]}


# ── Footing-plan plot (kind "footing_plan") ───────────────────────────────────
# One plan view, drawn only from values this run already computed: footing
# outline B×L, column, bending section at the column face, one-way shear
# section at d from the face, punching perimeter at the code's offset
# (BS 8110 1.5d, EC2 2d, ACI d/2). The drawn punching rectangle must have
# the same perimeter the checks used.

def _plot(out):
    assert len(out["plots"]) == 1, "exactly one plot — the footing plan"
    p = out["plots"][0]
    assert p["kind"] == "footing_plan"
    return p


def test_bs8110_plot_spec_matches_golden():
    out = _result({**BASE, "fck": 30.0, "fyk": 460.0})
    p = _plot(out)
    assert p["code"] == "BS8110"
    assert p["mode"] == "design"
    assert p["unit"] == "mm"
    assert p["B"] == 2850.0 and p["L"] == 2850.0
    assert p["bc"] == 400.0 and p["hc"] == 400.0
    assert p["d"] == 550.0
    # Overall depth h is carried on the plot: the golden run supplied
    # h = 650 mm, so the 3D view can draw the block to its true thickness.
    assert p["h"] == 650.0
    # Cantilever past the column face each way: (2850 − 400)/2 = 1225 mm.
    assert p["cantilever_B"] == 1225.0 and p["cantilever_L"] == 1225.0
    # One-way shear section at d from the face, inside the footing both ways
    # (l_v = 1225 − 550 = 675 mm > 0).
    assert p["oneway_offset"] == 550.0
    assert p["oneway_inside_B"] is True and p["oneway_inside_L"] is True
    # Punching at 1.5d (§3.7.7): offset 825 mm, square corners, rectangle
    # (400 + 2·825) × (400 + 2·825) = 2050 × 2050, perimeter 8200 mm.
    assert p["punch_offset"] == 825.0
    assert p["punch_corner_radius"] == 0.0
    assert p["punch_width"] == 2050.0 and p["punch_length"] == 2050.0
    assert p["punch_perimeter"] == 8200.0
    assert math.isclose(2.0 * (p["punch_width"] + p["punch_length"]),
                        p["punch_perimeter"], abs_tol=0.5)
    # Caption values are the run's own results, not re-typed numbers.
    assert math.isclose(p["q_applied"], 147.74, abs_tol=0.05)
    assert math.isclose(p["M_face"], 110.849, abs_tol=0.01)
    assert math.isclose(p["A_s_req"], 845.0, abs_tol=0.5)
    assert math.isclose(p["utilisation"], 0.985, abs_tol=0.002)


def test_ec2_plot_punching_perimeter_at_2d():
    out = _result({**BASE, "code": "EC2", "fck": 30.0, "fyk": 500.0},
                  citation="BS EN 1992-1-1:2004, §6.4")
    p = _plot(out)
    assert p["code"] == "EC2"
    assert p["B"] == 2850.0 and p["L"] == 2850.0
    assert p["h"] == 650.0
    assert p["oneway_offset"] == 550.0
    # Control perimeter at 2d (§6.4): offset 1100 mm, corners rounded to
    # radius 2d, rectangle (400 + 2·1100) × (400 + 2·1100) = 2600 × 2600.
    assert p["punch_offset"] == 1100.0
    assert p["punch_corner_radius"] == 1100.0
    assert p["punch_width"] == 2600.0 and p["punch_length"] == 2600.0
    assert math.isclose(p["punch_perimeter"], 8511.5, abs_tol=0.5)
    # Rounded-rectangle perimeter matches the engine's u₁:
    # 2·(2600 + 2600) − 8·1100 + 2π·1100.
    rounded = (2.0 * (p["punch_width"] + p["punch_length"])
               - 8.0 * p["punch_corner_radius"]
               + 2.0 * math.pi * p["punch_corner_radius"])
    assert math.isclose(rounded, p["punch_perimeter"], abs_tol=0.5)
    assert math.isclose(p["A_s_req"], 828.4, abs_tol=0.5)


def test_aci_plot_punching_perimeter_at_d_over_2():
    out = _result({**BASE, "code": "ACI", "fck": 30.0, "fyk": 420.0},
                  citation="ACI 318-19, Ch. 13")
    p = _plot(out)
    assert p["code"] == "ACI"
    assert p["B"] == 2850.0 and p["L"] == 2850.0
    assert p["h"] == 650.0
    # Critical perimeter at d/2 (§22.6.4.1): offset 275 mm, square corners,
    # rectangle (400 + 2·275) × (400 + 2·275) = 950 × 950, perimeter 3800.
    assert p["punch_offset"] == 275.0
    assert p["punch_corner_radius"] == 0.0
    assert p["punch_width"] == 950.0 and p["punch_length"] == 950.0
    assert p["punch_perimeter"] == 3800.0
    assert math.isclose(2.0 * (p["punch_width"] + p["punch_length"]),
                        p["punch_perimeter"], abs_tol=0.5)
    assert math.isclose(p["A_s_req"], 1170.0, abs_tol=0.5)


def test_check_mode_plot_uses_given_plan():
    """Rectangular 3200 × 2600 mm footing in check mode: the plan draws the
    given B×L (not a re-sized square) and the mode says check."""
    out = _result({
        "solve_for": "check", **BASE, "B": 3200.0, "L": 2600.0,
        "As_prov": 3000.0, "As_prov_L": 2600.0, "fck": 30.0, "fyk": 460.0,
    })
    p = _plot(out)
    assert p["mode"] == "check"
    assert p["B"] == 3200.0 and p["L"] == 2600.0
    assert p["cantilever_B"] == 1400.0 and p["cantilever_L"] == 1100.0
    assert p["punch_width"] == 2050.0 and p["punch_length"] == 2050.0


def test_plot_h_echoes_supplied_h():
    """The plot carries the run's own h, not a hardcoded 650: a run
    supplied h = 700 mm carries h = 700 mm (minimum steel 0.13%·1000·700
    = 910.0 mm²/m governs, so the run still succeeds)."""
    out = _result({**BASE, "h": 700.0, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    p = _plot(out)
    assert p["h"] == 700.0
    assert math.isclose(p["A_s_req"], 910.0, abs_tol=0.5)


def test_plot_h_null_when_not_supplied():
    """Design mode without h: the plot carries h = None (null) — the 3D
    view falls back to drawing the block to d, with the disclosure.
    The run itself still succeeds (on the flexure steel, 530.4 mm²/m)."""
    out = _result({"N_Ed": 1200.0, "q_allow": 150.0, "bc": 400.0, "d": 550.0,
                   "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    p = _plot(out)
    assert p["h"] is None
    assert p["d"] == 550.0


def test_failed_run_carries_no_plot():
    """Over-balanced design (no results): no diagram — a plot of a footing
    that was never sized would be a fabrication."""
    out = _result({"N_Ed": 3000.0, "q_allow": 150.0, "bc": 400.0, "d": 250.0,
                   "h": 300.0, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert out["plots"] == []


def test_oneway_section_outside_footing_is_flagged():
    """A 1200 × 1200 mm footing with d = 550 mm: the cantilever past the
    face is only (1200 − 400)/2 = 400 mm, so the section at d from the face
    falls outside the footing (l_v = −150 mm) — flagged per direction,
    never drawn as if it were there."""
    out = _result({
        "solve_for": "check", **BASE, "B": 1200.0, "L": 1200.0,
        "As_prov": 3000.0, "fck": 30.0, "fyk": 460.0,
    })
    p = _plot(out)
    assert p["B"] == 1200.0 and p["L"] == 1200.0
    assert p["cantilever_B"] == 400.0 and p["cantilever_L"] == 400.0
    assert p["oneway_inside_B"] is False and p["oneway_inside_L"] is False
    # The punching perimeter is still the computed one (2050 × 2050) —
    # the renderer draws it honestly even where it leaves the footing.
    assert p["punch_width"] == 2050.0 and p["punch_length"] == 2050.0


# ── Table links: Table 3.8 reference lives in the step note, never in KaTeX ──

def test_bs8110_punching_reference_is_in_note_not_expression():
    """The Table 3.8 reference moved from the punching KaTeX expression
    into the note; punching numbers unchanged (v_Ed 0.1284, v_Rd 0.3322 MPa)."""
    out = _result({**BASE, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["v_Ed_punch"], 0.1284, abs_tol=0.001)
    assert math.isclose(vals["v_Rd_punch"], 0.3322, abs_tol=0.001)
    step = next(s for s in out["steps"] if s["formula_id"] == "pad_bs8110_punching")
    assert "Table" not in step["expression"]
    assert step["note"] == "v_c is BS 8110-1 Table 3.8"
