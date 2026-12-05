"""Golden test for struct.rc_column (RC column N–M interaction).

Verifies the module: (a) is registered, (b) reproduces a hand-calculated
interaction diagram, (c) returns a Worked Calculation trace + interaction plot,
(d) is reproducible, (e) rejects invalid inputs, (f) reports an axial demand
beyond the section capacity honestly instead of fabricating a moment.

Golden rectangular section (EC2 defaults α_cc=0.85, γ_c=1.5, γ_s=1.15):
    b = 300, h = 500, cover = 50, As1 = As2 = 1470 mm² (symmetric),
    f_ck = 30 MPa, f_yk = 500 MPa
    f_cd = 17.0 MPa (σ) ;  f_yd = 434.783 MPa ;  ε_cu = 0.0035, ε_yd = 0.0021739
    d = 450 mm (extreme tension steel), d' = 50 mm (compression steel)

  Squash:   N_0 = σ(A_g − A_st) + f_yd·A_st
                = 17·(150000 − 2940) + 434.783·2940 = 3778.28 kN
  Pure tension: N_t = −434.783·2940 = −1278.26 kN
  Balanced: c_bal = ε_cu/(ε_cu+ε_yd)·d = 0.0035/0.0056739·450 = 277.59 mm
            a = 0.8·277.59 = 222.07 mm
            F_c  = 17·300·222.07 = 1132.56 kN  (arm 250 − 111.04 = 138.96 mm)
            F_sc = 1470·(434.783 − 17) = +614.14 kN  (comp steel, yielded, in block)
            F_st = 1470·(−434.783)   = −639.13 kN  (tension steel, at yield)
            N_bal = 1132.56 + 614.14 − 639.13 = 1107.57 kN
            M_bal = 157.38 + 122.83 + 127.83 = 408.04 kN·m
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

RECT = {
    "shape": "rectangular", "code": "EC2",
    "b": 300.0, "h": 500.0, "cover": 50.0,
    "As1": 1470.0, "As2": 1470.0,
    "N_Ed": 1107.57, "fck": 30.0, "fyk": 500.0,
}

EXPECTED_N0 = 3778.28   # kN squash
EXPECTED_NT = -1278.26  # kN pure tension
EXPECTED_N_BAL = 1107.57
EXPECTED_M_BAL = 408.04
EXPECTED_C_BAL = 277.59


def _result(inputs=None):
    module = registry.get("struct.rc_column")
    assert module is not None, "struct.rc_column should be registered"
    return module.run(inputs or RECT, standard_citation="BS EN 1992-1-1:2004, §6.1")


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_registered_and_ok():
    out = _result()
    assert out["status"] == "ok"


def test_anchors_match_hand_calc():
    out = _result()
    anc = out["plots"][0]["anchors"]
    assert math.isclose(anc["squash_nominal"]["N"], EXPECTED_N0, abs_tol=0.5)
    assert math.isclose(anc["pure_tension"]["N"], EXPECTED_NT, abs_tol=0.5)
    assert math.isclose(anc["balanced"]["N"], EXPECTED_N_BAL, abs_tol=0.5)
    assert math.isclose(anc["balanced"]["M"], EXPECTED_M_BAL, abs_tol=0.5)


def test_capacity_at_balanced_axial():
    # N_Ed sits exactly on the balanced point, so M_Rd = M_bal and c = c_bal.
    out = _result()
    v = _vals(out)
    assert math.isclose(v["M_Rd"], EXPECTED_M_BAL, abs_tol=0.5)
    assert math.isclose(v["c"], EXPECTED_C_BAL, abs_tol=0.5)
    assert math.isclose(v["N_0"], EXPECTED_N0, abs_tol=0.5)
    assert math.isclose(v["N_t"], EXPECTED_NT, abs_tol=0.5)


def test_result_labels_override_shared_result_meta():
    # "c" and "phi" collide across modules in the web RESULT_META table:
    # "c" there means direct shear's cohesion intercept and "phi" means the
    # angle of shearing resistance. The column engine must ship its own
    # labels so mapEngine prefers them (run.ts: label wins over RESULT_META).
    # Direct shear ships no label for either key, so its fallback is untouched.
    def _labels(out):
        return {r["key"]: r.get("label") for r in out["results"]}

    assert _labels(_result())["c"] == "Neutral-axis depth"
    assert _labels(_result_bs8110())["c"] == "Neutral-axis depth"
    aci = _result({**RECT, "code": "ACI", "N_Ed": 500.0})
    assert _labels(aci)["phi"] == "Strength-reduction factor"
    assert _labels(aci)["c"] == "Neutral-axis depth"
    # values unchanged by the label-only change
    assert math.isclose(_vals(_result())["c"], EXPECTED_C_BAL, abs_tol=0.5)
    # c at N_Ed = 981.69 stays 276.78: both steels yielded there, so the
    # neutral-axis depth at that demand does not move with γ_m — only the
    # balanced point (EXPECTED_BS_C_BAL = 286.36) does.
    assert math.isclose(_vals(_result_bs8110())["c"], 276.78, abs_tol=0.5)


def test_worked_calculation_and_plot_present():
    out = _result()
    assert len(out["steps"]) >= 6, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    plot = out["plots"][0]
    assert plot["kind"] == "rc_interaction"
    assert len(plot["curve"]) >= 10
    # the marker sits at the demand axial with the computed capacity moment
    assert math.isclose(plot["marker"]["N"], RECT["N_Ed"], abs_tol=0.5)


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_checks_pass():
    out = _result()
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["axial_within_capacity"] is True
    assert checks["moment_capacity_nonneg"] is True


# ── Regions of the interaction diagram ────────────────────────────────────────

def test_low_axial_is_tension_controlled():
    out = _result({**RECT, "N_Ed": 200.0})
    assert out["status"] == "ok"
    # capacity below the balanced axial → tension-controlled region reported
    assert any("tension-controlled" in s.get("substituted", "") for s in out["steps"])


def test_high_axial_is_compression_controlled():
    out = _result({**RECT, "N_Ed": 2500.0})
    assert out["status"] == "ok"
    assert any("compression-controlled" in s.get("substituted", "") for s in out["steps"])


# ── ACI 318 (Whitney block, φ) ────────────────────────────────────────────────

def test_aci_low_axial_tension_controlled_phi_090():
    out = _result({**RECT, "code": "ACI", "N_Ed": 500.0})
    assert out["status"] == "ok"
    v = _vals(out)
    assert math.isclose(v["phi"], 0.90, abs_tol=1e-6)  # tension-controlled
    assert v["M_Rd"] > 0.0
    plot = out["plots"][0]
    assert plot["code"] == "ACI"
    # the tied-column axial cap sits below the nominal squash
    assert plot["anchors"]["squash"]["N"] < plot["anchors"]["squash_nominal"]["N"]


def test_aci_axial_cap_enforced():
    # A demand above φ·0.80·P₀ must be flagged, not fabricated.
    out = _result({**RECT, "code": "ACI", "N_Ed": 3000.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("maximum design axial" in lim.lower() for lim in out["limitations"])


# ── Circular section ──────────────────────────────────────────────────────────

def test_circular_section_runs():
    out = _result({
        "shape": "circular", "code": "EC2", "D": 500.0, "cover": 50.0,
        "n_bars": 8, "As_total": 3216.0, "N_Ed": 1000.0, "fck": 30.0, "fyk": 500.0,
    })
    assert out["status"] == "ok"
    v = _vals(out)
    # squash N_0 = 17·(π·250²−3216) + 434.783·3216 = 4681.5 kN (hand)
    assert math.isclose(v["N_0"], 4681.5, abs_tol=3.0)
    assert v["M_Rd"] > 0.0
    plot = out["plots"][0]
    assert plot["shape"] == "circular" and plot["D"] == 500.0


# ── Utilisation (check mode) ──────────────────────────────────────────────────

def test_check_inside_envelope():
    out = _result({**RECT, "solve_for": "check", "N_Ed": 1000.0, "M_Ed": 300.0})
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["utilization"] <= 1.0
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["demand_inside_envelope"] is True


def test_check_outside_envelope_is_flagged():
    out = _result({**RECT, "solve_for": "check", "N_Ed": 1000.0, "M_Ed": 900.0})
    assert out["status"] == "anomaly"
    v = _vals(out)
    assert v["utilization"] > 1.0


# ── Honest failure & input validation ─────────────────────────────────────────

def test_axial_beyond_squash_is_flagged():
    out = _result({**RECT, "N_Ed": 5000.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("exceeds" in lim.lower() for lim in out["limitations"])


def test_rejects_missing_geometry():
    module = registry.get("struct.rc_column")
    bad = module.run({"shape": "rectangular", "As1": 1470.0, "N_Ed": 500.0, "fck": 30.0, "fyk": 500.0})
    assert bad["status"] == "validation_error"


def test_check_requires_moment_demand():
    module = registry.get("struct.rc_column")
    bad = module.run({**RECT, "solve_for": "check", "M_Ed": None})
    assert bad["status"] == "validation_error"


def test_circular_requires_bar_count():
    module = registry.get("struct.rc_column")
    bad = module.run({"shape": "circular", "D": 500.0, "As_total": 3216.0, "N_Ed": 500.0, "fck": 30.0, "fyk": 500.0})
    assert bad["status"] == "validation_error"


# ── BS 8110-1:1997 (simplified block, §3.8.4.1) ─────────────────────────────────

RECT_BS = {
    "shape": "rectangular", "code": "BS8110",
    "b": 300.0, "h": 500.0, "cover": 50.0,
    "As1": 1470.0, "As2": 1470.0,
    "N_Ed": 981.69, "fck": 30.0, "fyk": 460.0,
}

# Hand calc (independent kernel, same section as the EC2 golden):
#   σ = 0.67·30/1.5 = 13.4 MPa; f_yd = 460/1.15 = 400.0 MPa
#   N_0 = 13.4·(150000 − 2940) + 400.0·2940 = 3146.60 kN
#   N_t = −400.0·2940 = −1176.00 kN
#   c_bal = 0.0035/(0.0035+0.002)·450 = 286.36 mm
#   (N_bal, M_bal) = (1016.37 kN, 356.77 kN·m)
#   eq 38 (no significant moment): N ≤ 0.4·30·150000 + 0.75·2940·460 = 2814.30 kN
EXPECTED_BS_N0 = 3146.60
EXPECTED_BS_NT = -1176.00
EXPECTED_BS_N_BAL = 1016.37
EXPECTED_BS_M_BAL = 356.77
EXPECTED_BS_C_BAL = 286.36
EXPECTED_BS_N38 = 2814.30


def _result_bs8110(inputs=None):
    module = registry.get("struct.rc_column")
    assert module is not None, "struct.rc_column should be registered"
    return module.run(inputs or RECT_BS, standard_citation="BS 8110-1:1997, §3.8.4")


def test_bs8110_anchors_match_hand_calc():
    out = _result_bs8110()
    assert out["status"] == "ok"
    anc = out["plots"][0]["anchors"]
    assert math.isclose(anc["squash_nominal"]["N"], EXPECTED_BS_N0, abs_tol=0.5)
    assert math.isclose(anc["pure_tension"]["N"], EXPECTED_BS_NT, abs_tol=0.5)
    assert math.isclose(anc["balanced"]["N"], EXPECTED_BS_N_BAL, abs_tol=0.5)
    assert math.isclose(anc["balanced"]["M"], EXPECTED_BS_M_BAL, abs_tol=0.5)
    assert out["plots"][0]["code"] == "BS8110"


def test_bs8110_capacity_at_balanced_axial():
    # N_Ed sits exactly on the balanced point, so M_Rd = M_bal and c = c_bal.
    out = _result_bs8110({**RECT_BS, "N_Ed": EXPECTED_BS_N_BAL})
    v = _vals(out)
    assert math.isclose(v["M_Rd"], EXPECTED_BS_M_BAL, abs_tol=0.5)
    assert math.isclose(v["c"], EXPECTED_BS_C_BAL, abs_tol=0.5)
    assert math.isclose(v["N_0"], EXPECTED_BS_N0, abs_tol=0.5)
    assert math.isclose(v["N_t"], EXPECTED_BS_NT, abs_tol=0.5)
    assert "phi" not in v  # no φ in BS 8110


def test_capacity_substituted_line_matches_step_value_2dp():
    # The moment-capacity substituted line must print M_Rd at the same
    # 2-decimal precision as the step value and the headline result
    # (was 1dp: "379.3"/"408.0" vs 379.28/408.04; the BS golden is now
    # 356.88 after the γ_m = 1.15 correction).
    for run, expected in ((_result, "408.04"), (_result_bs8110, "356.88")):
        out = run()
        cap = next(s for s in out["steps"] if s["label"] == "Moment capacity at the axial demand")
        assert cap["value"] == float(expected)
        assert f"M_Rd = {expected} kN·m" in cap["substituted"]
        assert _vals(out)["M_Rd"] == float(expected)


def test_bs8110_min_steel_and_eq38_reported():
    out = _result_bs8110()
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["minimum_reinforcement"] is True  # A_st = 2940 ≥ 0.4%·150000 = 600
    squash = next(s for s in out["steps"] if s["label"] == "Squash load and pure-tension anchors")
    assert "eq 38" in squash["substituted"]
    assert "2814.30" in squash["substituted"] or "2814.3" in squash["substituted"]
    assert any(p["symbol"] == "f_{cu}" for p in out["parameters"])
    assert all("BS 8110" in s["citation"] for s in out["steps"])
    assert all("EC2" not in a and "BS EN" not in a and "ACI" not in a for a in out["assumptions"])


def test_bs8110_check_mode_uses_adapted_section():
    """Adapted section (As2 = 1000, N_Ed = 500): M_Rd = 309.08 kN·m, so a
    150 kN·m demand sits at util 0.485 (hand calc via the independent kernel)."""
    out = _result_bs8110({**RECT_BS, "As2": 1000.0, "N_Ed": 500.0,
                          "solve_for": "check", "M_Ed": 150.0})
    assert out["status"] == "ok"
    v = _vals(out)
    assert math.isclose(v["M_Rd"], 309.08, abs_tol=0.5)
    assert math.isclose(v["utilization"], 150.0 / 309.08, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["demand_inside_envelope"] is True
    assert checks["minimum_reinforcement"] is True


def test_bs8110_circular_min_bars():
    """Circular section, 8 bars: n ≥ 6 and Ø ≈ 22.6 mm ≥ 12 mm (§3.12.5.3)."""
    out = _result_bs8110({
        "shape": "circular", "code": "BS8110", "D": 500.0, "cover": 50.0,
        "n_bars": 8, "As_total": 3216.0, "N_Ed": 1000.0, "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "ok"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["min_bars_bs8110"] is True
    assert checks["minimum_reinforcement"] is True


def test_bs8110_circular_too_few_bars_is_flagged():
    """4 bars in a circular column fails the §3.12.5.3 minimum of 6 bars."""
    out = _result_bs8110({
        "shape": "circular", "code": "BS8110", "D": 500.0, "cover": 50.0,
        "n_bars": 4, "As_total": 3216.0, "N_Ed": 1000.0, "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "anomaly"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["min_bars_bs8110"] is False

# ── BS 8110-1:1997 §3.8.4.5 biaxial bending (equivalent uniaxial moment) ─────
# Golden section = the BS 8110 golden above (300 × 500, cover 50,
# As1 = As2 = 1470, f_cu = 30, f_y = 460, N_Ed = 981.69 — below the balanced
# point N_bal = 1016.37 after the γ_m = 1.15 correction).
# Hand calc for the biaxial rule (independent of the engine):
#   N/(b·h·f_cu) = 981.69·10³/(300·500·30) = 0.21815
#   β (Table 3.22, linear interpolation 0.2 → 0.3) = 0.77 − 0.1815·0.12 = 0.748
#   h' = 500 − 50 = 450 mm;  b' = 300 − 50 = 250 mm
#   M_Rx = 356.88 kN·m (the BS 8110 golden at N_Ed = 981.69)
#   M_Ry = 188.31 kN·m (rotated 500 × 300 section — verified by the
#   independent equilibrium check in test_biaxial_mry_matches_hand_equilibrium)
# Pass golden (x governs): M_x = 200, M_y = 100 → M_x/h' = 0.444 ≥ M_y/b' = 0.400
#   M_x' = 200 + 0.748·(450/250)·100 = 334.68 kN·m (eq 40); util = 334.68/356.88 = 0.938
# Fail golden (x governs): M_x = 280, M_y = 150 → M_x' = 482.02; util = 1.351
# Pass golden (y governs): M_x = 60, M_y = 120 → M_y/b' = 0.480 > M_x/h' = 0.133
#   M_y' = 120 + 0.748·(250/450)·60 = 144.94 kN·m (eq 41); util = 144.94/188.31 = 0.770
# Fail golden (y governs): M_x = 100, M_y = 200 → M_y' = 241.57; util = 1.283

BIAX = {**RECT_BS, "solve_for": "biaxial", "M_Edx": 200.0, "M_Edy": 100.0}


def _result_biaxial(inputs=None):
    module = registry.get("struct.rc_column")
    assert module is not None, "struct.rc_column should be registered"
    return module.run(inputs or BIAX, standard_citation="BS 8110-1:1997, §3.8.4")


def test_biaxial_pass_x_governs():
    out = _result_biaxial()
    assert out["status"] == "ok"
    assert out["provenance"]["module_version"] == "0.3.0"
    assert out["provenance"]["formula_id"] == "rc_col_biaxial"
    v = _vals(out)
    assert math.isclose(v["beta_biaxial"], 0.748, abs_tol=0.002)
    assert math.isclose(v["M_Rx"], 356.88, abs_tol=0.5)
    assert math.isclose(v["M_Ry"], 188.31, abs_tol=0.5)
    assert math.isclose(v["c_y"], 161.72, abs_tol=0.5)
    assert math.isclose(v["M_eq"], 334.68, abs_tol=0.5)
    assert math.isclose(v["utilization"], 0.938, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["biaxial_within_envelope"] is True
    assert out["plots"][0]["marker"] == {"M": 334.68, "N": 981.69, "label": "equivalent moment"}
    assert "§3.8.4.5" in " ".join(out["assumptions"])
    assert any("eq 40" in s["substituted"] for s in out["steps"])


def test_biaxial_fail_x_governs_wizard_defaults():
    """Same section/loads as the fck-30 golden, at the wizard's own
    BS 8110 default f_cu = 25 (Nigeria, standardStrengths) — the numbers
    a live check with wizard defaults actually sees. With the superseded
    γ_m = 1.05 steel factor this case passed (live re-check 2026-12-04:
    U 0.965, M_eq 325.25, M_Rd 337.22, beta 0.696); with the corrected
    γ_m = 1.15 it honestly FAILS (U 1.021, M_Rd 318.55) — the same loads
    that pass at f_cu 30 exceed the section at f_cu 25 once the steel
    is sized at 0.87·f_y. The test asserts the failure, not a pass.
    The fck-30 golden above (U 0.938, M_eq 334.68) is only reachable in
    the wizard by setting f_cu to 30 by hand; neither golden is wrong,
    they are different inputs. Hand check of the difference: with
    f_cu 25, N/(b·h·f_cu) = 981.69·10³/(300·500·25) = 0.2618, so
    beta interpolates lower (0.696) and both axis capacities drop
    (M_Rx 318.55, M_Ry 165.76), giving M_x' = 200 + 0.696·(450/250)·100
    = 325.25 and util = 325.25/318.55 = 1.021."""
    out = _result_biaxial({**BIAX, "fck": 25.0})
    assert out["status"] == "anomaly"
    assert out["provenance"]["module_version"] == "0.3.0"
    assert out["provenance"]["formula_id"] == "rc_col_biaxial"
    v = _vals(out)
    assert math.isclose(v["beta_biaxial"], 0.696, abs_tol=0.002)
    assert math.isclose(v["M_Rx"], 318.55, abs_tol=0.5)
    assert math.isclose(v["M_Ry"], 165.76, abs_tol=0.5)
    assert math.isclose(v["M_Rd"], 318.55, abs_tol=0.5)
    assert math.isclose(v["M_eq"], 325.25, abs_tol=0.5)
    assert math.isclose(v["utilization"], 1.021, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["biaxial_within_envelope"] is False
    assert out["plots"][0]["marker"] == {"M": 325.25, "N": 981.69, "label": "equivalent moment"}


def test_biaxial_mry_matches_hand_equilibrium():
    # Independent strain-compatibility equilibrium at the engine's c_y:
    # rotated section 500 × 300, d = 250, σ = 13.4 MPa, f_yd = 400.0 MPa.
    out = _result_biaxial()
    v = _vals(out)
    c_y = v["c_y"]
    a = 0.9 * c_y
    f_c = 13.4 * 500.0 * a
    eps_sc = 0.0035 * (c_y - 50.0) / c_y
    f_sc = min(400.0, 200000.0 * eps_sc)  # yielded in compression
    f_st_force = 1470.0 * (f_sc - 13.4)     # inside the block: displaced concrete
    eps_st = 0.0035 * (c_y - 250.0) / c_y
    f_st = max(-400.0, 200000.0 * eps_st)  # not quite yielded
    f_st_force = 1470.0 * f_st
    n_check = (f_c + 1470.0 * (f_sc - 13.4) + f_st_force) / 1e3
    m_check = (f_c * (150.0 - a / 2.0) + 1470.0 * (f_sc - 13.4) * 100.0
               + f_st_force * (150.0 - 250.0)) / 1e6
    assert math.isclose(n_check, 981.69, abs_tol=1.0)
    assert math.isclose(m_check, v["M_Ry"], abs_tol=0.5)
    # And the y-axis balanced point from the plot anchors, hand-checked:
    # c_bal,y = 0.0035/(0.0035+0.002)·250 = 159.09 mm → (N_bal, M_bal) ≈ (939.6, 190.9).
    out_y = _result_biaxial({**BIAX, "M_Edx": 60.0, "M_Edy": 120.0})
    anc_y = out_y["plots"][0]["anchors"]["balanced"]
    assert math.isclose(anc_y["N"], 939.6, abs_tol=1.0)
    assert math.isclose(anc_y["M"], 190.9, abs_tol=1.0)


def test_biaxial_fail_x_governs():
    out = _result_biaxial({**BIAX, "M_Edx": 280.0, "M_Edy": 150.0})
    assert out["status"] == "anomaly"
    v = _vals(out)
    assert math.isclose(v["M_eq"], 482.02, abs_tol=0.5)
    assert math.isclose(v["utilization"], 1.351, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["biaxial_within_envelope"] is False


def test_biaxial_pass_y_governs():
    out = _result_biaxial({**BIAX, "M_Edx": 60.0, "M_Edy": 120.0})
    assert out["status"] == "ok"
    v = _vals(out)
    assert math.isclose(v["M_eq"], 144.94, abs_tol=0.5)
    assert math.isclose(v["utilization"], 0.770, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["biaxial_within_envelope"] is True
    # The plot is the GOVERNING (y-axis) envelope: its balanced anchor is the
    # y-axis one, and the marker is the equivalent moment.
    assert math.isclose(out["plots"][0]["anchors"]["balanced"]["M"], 190.85, abs_tol=0.5)
    assert out["plots"][0]["marker"] == {"M": 144.94, "N": 981.69, "label": "equivalent moment"}
    assert any("eq 41" in s["substituted"] for s in out["steps"])


def test_biaxial_fail_y_governs():
    out = _result_biaxial({**BIAX, "M_Edx": 100.0, "M_Edy": 200.0})
    assert out["status"] == "anomaly"
    v = _vals(out)
    assert math.isclose(v["M_eq"], 241.57, abs_tol=0.5)
    assert math.isclose(v["utilization"], 1.283, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["biaxial_within_envelope"] is False


def test_biaxial_beta_table_points():
    # Ratio 0.4 reads β = 0.53 straight off Table 3.22 (the BCA worked-example
    # value); ratio 0 gives 1.00; ratio ≥ 0.6 floors at 0.30.
    out_04 = _result_biaxial({**BIAX, "N_Ed": 1800.0})
    assert math.isclose(_vals(out_04)["beta_biaxial"], 0.53, abs_tol=0.002)
    assert math.isclose(_vals(out_04)["M_eq"], 295.40, abs_tol=0.5)
    out_0 = _result_biaxial({**BIAX, "N_Ed": 0.0, "M_Edx": 100.0, "M_Edy": 50.0})
    assert math.isclose(_vals(out_0)["beta_biaxial"], 1.00, abs_tol=0.002)
    assert math.isclose(_vals(out_0)["M_eq"], 190.00, abs_tol=0.5)
    assert math.isclose(_vals(out_0)["utilization"], 0.793, abs_tol=0.002)
    out_06 = _result_biaxial({**BIAX, "N_Ed": 2700.0, "M_Edx": 100.0, "M_Edy": 50.0})
    assert math.isclose(_vals(out_06)["beta_biaxial"], 0.30, abs_tol=0.002)
    assert math.isclose(_vals(out_06)["M_eq"], 127.00, abs_tol=0.5)


def test_biaxial_rejects_wrong_code_shape_and_inputs():
    module = registry.get("struct.rc_column")
    # EC2 uses a different biaxial rule (§5.8.9 power law) — not implemented.
    assert module.run({**BIAX, "code": "EC2", "fyk": 500.0})["status"] == "validation_error"
    # ACI 318 has no simplified biaxial equation — not implemented.
    assert module.run({**BIAX, "code": "ACI", "fyk": 500.0})["status"] == "validation_error"
    # §3.8.4.5 covers rectangular sections only.
    assert module.run({**BIAX, "shape": "circular", "D": 500.0, "n_bars": 8,
                       "As_total": 2940.0})["status"] == "validation_error"
    # Both moments are required.
    assert module.run({**BIAX, "M_Edy": None})["status"] == "validation_error"
    assert module.run({**BIAX, "M_Edx": None})["status"] == "validation_error"
    # Table 3.22 is tabulated for compressive axial load only.
    assert module.run({**BIAX, "N_Ed": -100.0})["status"] == "validation_error"


# ── Maximum longitudinal steel (audit G2) ─────────────────────────────────────
# Golden section: A_g = 300·500 = 150 000 mm², A_st = 2940 mm² (1.96%).
#   BS 8110-1 §3.12.6.2: 6% vertical = 9000, 8% horizontal = 12 000
#   EC2 §9.5.2(2): 4% = 6000 ;  ACI 318-19 §10.6.1.1: 8% = 12 000
# Heavy section: As1 = As2 = 5000 → A_st = 10 000 mm² (6.67%):
#   BS vertical FAILS (9000), BS horizontal passes (12 000),
#   EC2 FAILS (6000), ACI passes (12 000).
# Over section: As1 = As2 = 6500 → A_st = 13 000 mm² (8.67%): ACI FAILS.

HEAVY = {**RECT, "As1": 5000.0, "As2": 5000.0}
OVER = {**RECT, "As1": 6500.0, "As2": 6500.0}


def _max_steel(out):
    return {c["name"]: c["passed"] for c in out["checks"]}["maximum_reinforcement"]


def test_max_steel_golden_passes_all_codes():
    assert _max_steel(_result()) is True
    assert _max_steel(_result({**RECT, "code": "BS8110", "fyk": 460.0})) is True
    assert _max_steel(_result({**RECT, "code": "ACI", "fyk": 420.0})) is True
    # The old "not checked" limitation is gone — the check now exists.
    assert not any("3.12.6.2" in lim and "not checked" in lim
                   for lim in _result({**RECT, "code": "BS8110", "fyk": 460.0})["limitations"])


def test_max_steel_bs8110_cast_direction():
    assert _result({**HEAVY, "code": "BS8110", "fyk": 460.0})["status"] == "anomaly"
    assert _max_steel(_result({**HEAVY, "code": "BS8110", "fyk": 460.0})) is False
    assert _max_steel(_result({**HEAVY, "code": "BS8110", "fyk": 460.0,
                               "cast_direction": "horizontal"})) is True
    assert any(s["label"].startswith("Maximum longitudinal steel")
               for s in _result({**HEAVY, "code": "BS8110", "fyk": 460.0})["steps"])


def test_max_steel_ec2_and_aci():
    assert _max_steel(_result(HEAVY)) is False
    assert _result(HEAVY)["status"] == "anomaly"
    assert _max_steel(_result({**HEAVY, "code": "ACI", "fyk": 420.0})) is True
    assert _max_steel(_result({**OVER, "code": "ACI", "fyk": 420.0})) is False
    assert _result({**OVER, "code": "ACI", "fyk": 420.0})["status"] == "anomaly"
