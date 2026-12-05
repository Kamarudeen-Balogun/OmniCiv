"""H13 unit-mixing tests for struct.steel_beam / steel_tension /
steel_bolted_connection / steel_column / column_buckling /
beam_simply_supported / axial_stress / bending_stress / shear_stress /
torsion / truss / frame_2d / wind_load / seismic_base_shear.

Every test runs the same calculation twice — once in the module's
canonical units and once in the units an exam question actually gives
(mm/m, kN/N, MPa/kPa, kN·m/N·m, kN/m/N/m) — and requires IDENTICAL
results, plus a conversion step that states the conversion explicitly
(never silent). Each test also states its hand calculation in a comment.

NOT covered here (flagged in the handover): struct.load_combinations —
its cases carry values in a free-label effect_unit with dimensionless
combination factors, so there is no fixed unit to convert; the nested
span_load (bending/shear stress) and load_buildup (steel_beam) keep
their own units; truss distributed loads keep kN/m and m (shared H10
schema); frame member A/I stay in m²/m⁴ and E in GPa; seismic storey
loads stay in kN (ASCE 7) / tonnes (EC8) and the EC8 mass in tonnes.
"""
from __future__ import annotations

import math
from copy import deepcopy

import pytest

from omniciv_compute.core import registry


def _run(key, inputs, citation=None):
    module = registry.get(key)
    assert module is not None, f"{key} should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _step_ids(out):
    return {s["formula_id"] for s in out["steps"]}


def _assert_same_results(direct, alt):
    assert alt["status"] == "ok", alt.get("limitations")
    assert direct["status"] == "ok", direct.get("limitations")
    assert alt["results"] == direct["results"]


# ═══════════════════════════════════════════════════════════════════════════
# struct.steel_beam — UB 457×191×67, BS 5950, span 6 m, w = 30 kN/m
# Hand: M_Ed = wL²/8 = 30·6²/8 = 135.0 kN·m; V_Ed = wL/2 = 90.0 kN;
# δ = 5/384·20·6000⁴/(205000·29380·10⁴) = 5.604 mm (see test_steel_beam.py).
# ═══════════════════════════════════════════════════════════════════════════

_STEEL_BEAM_SECTION = {
    "D": 453.4, "bf": 189.9, "tf": 12.7, "tw": 8.5, "r": 10.2,
    "A": 8550.0, "Ix": 29380e4, "Iy": 1452e4, "Zx": 1296e3,
    "Sx": 1471e3, "ry": 41.2, "J": 37.1e4, "Cw": 0.705e12,
}
_STEEL_BEAM_BASE = {
    "solve_for": "check", "support": "simply_supported",
    "L": 6000.0, "w_Ed": 30.0, "w_SLS": 20.0, **_STEEL_BEAM_SECTION,
}


def test_steel_beam_check_m_nm_kpa_matches_direct():
    direct = _run("struct.steel_beam", {**_STEEL_BEAM_BASE, "code": "BS5950", "fy": 275.0})
    assert math.isclose(_vals(direct)["M_Ed"], 135.0, abs_tol=0.01)
    assert math.isclose(_vals(direct)["V_Ed"], 90.0, abs_tol=0.01)
    assert math.isclose(_vals(direct)["delta"], 5.604, abs_tol=0.01)
    alt = _run("struct.steel_beam", {
        **_STEEL_BEAM_BASE, "code": "BS5950",
        "L": 6.0, "L_b": 6.0, "length_unit": "m",
        "w_Ed": 30000.0, "w_SLS": 20000.0, "udl_unit": "N/m",
        "fy": 275000.0, "stress_unit": "kPa",
    })
    _assert_same_results(direct, alt)
    ids = _step_ids(alt)
    assert "unit-span-m-mm" in ids
    assert "unit-udl-nm-knm" in ids
    assert "unit-strengths-kpa-mpa" in ids
    # Default units add no conversion step at all.
    assert not any(i.startswith("unit-") for i in _step_ids(direct))


def test_steel_beam_design_moment_nm_matches_direct():
    # Hand: S_req = M_Ed/f_y = 135×10⁶/275 = 490,909 mm³.
    direct = _run("struct.steel_beam", {
        "solve_for": "design", "support": "simply_supported",
        "L": 6000.0, "M_Ed": 135.0, "code": "BS5950", "fy": 275.0,
    })
    assert math.isclose(_vals(direct)["S_req"], 490909.0, abs_tol=500)
    alt = _run("struct.steel_beam", {
        "solve_for": "design", "support": "simply_supported",
        "L": 6.0, "length_unit": "m", "M_Ed": 135000.0, "moment_unit": "N·m",
        "code": "BS5950", "fy": 275.0,
    })
    _assert_same_results(direct, alt)
    assert "unit-moment-nm-knm" in _step_ids(alt)


def test_steel_beam_over_cap_fy_refused():
    out = _run("struct.steel_beam", {**_STEEL_BEAM_BASE, "code": "BS5950", "fy": 1_000_001.0, "stress_unit": "kPa"})
    assert out["status"] == "validation_error"
    # The field cap (1,000,000 kPa = 1,000 MPa canonical) refuses it.
    assert any(e["loc"] == ("fy",) for e in out["errors"])


# ═══════════════════════════════════════════════════════════════════════════
# struct.steel_tension — EC3, 200×12 bar, 2×⌀22 holes, S275
# Hand: A = 200×12 = 2,400 mm²; A_net = (200 − 2×22)×12 = 1,872 mm²;
# N_pl,Rd = 2,400×275/1.0 = 660.0 kN;
# N_u,Rd = 0.9×1,872×430/1.25 = 579.6 kN; N_t,Rd = min = 579.6 kN.
# ═══════════════════════════════════════════════════════════════════════════


def test_steel_tension_m_and_kpa_matches_direct():
    direct = _run("struct.steel_tension", {
        "code": "EC3", "b": 200.0, "t": 12.0, "n_holes": 2, "d0": 22.0,
        "fy": 275.0, "fu": 430.0,
    })
    assert _vals(direct)["N_t_Rd"] == 579.6
    alt = _run("struct.steel_tension", {
        "code": "EC3", "b": 0.2, "t": 0.012, "n_holes": 2, "d0": 0.022,
        "length_unit": "m", "fy": 275000.0, "fu": 430000.0, "stress_unit": "kPa",
    })
    _assert_same_results(direct, alt)
    ids = _step_ids(alt)
    assert "unit-dimensions-m-mm" in ids
    assert "unit-strengths-kpa-mpa" in ids


# ═══════════════════════════════════════════════════════════════════════════
# struct.steel_bolted_connection — EC3, 4×M20 8.8, 200×12 S275 plate
# Hand: k1 = min(2.8·40/22 − 1.7, 1.4·120/22 − 1.7, 2.5) = 2.5;
# α_b = min(70/66, 90/66 − 1/4, 800/430, 1.0) = 1.0;
# F_v,Rd = 0.6×800×245/1.25 = 94.1 kN;
# F_b,Rd = 2.5×1.0×430×20×12/1.25 = 206.4 kN;
# F_Rd = 4×94.1 = 376.3 kN.
# ═══════════════════════════════════════════════════════════════════════════

_BOLTED_BASE = {
    "n_bolts": 4, "n_shear_planes": 1, "d": 20.0, "d0": 22.0, "A_s": 245.0,
    "bolt_grade": "8.8", "f_ub": 800.0, "threads_in_plane": True,
    "fu": 430.0, "plate_fy": 275.0, "t": 12.0, "b": 200.0,
    "e1": 70.0, "e2": 40.0, "p1": 90.0, "member_resistance_kn": 579.6,
}


def test_steel_bolted_connection_m_kpa_n_matches_direct():
    direct = _run("struct.steel_bolted_connection", {**_BOLTED_BASE, "code": "EC3"})
    assert _vals(direct)["F_Rd"] == 376.3
    alt = _run("struct.steel_bolted_connection", {
        **_BOLTED_BASE, "code": "EC3",
        "d": 0.02, "d0": 0.022, "t": 0.012, "b": 0.2,
        "e1": 0.07, "e2": 0.04, "p1": 0.09, "length_unit": "m",
        "f_ub": 800000.0, "fu": 430000.0, "plate_fy": 275000.0, "stress_unit": "kPa",
        "member_resistance_kn": 579600.0, "force_unit": "N",
    })
    _assert_same_results(direct, alt)
    ids = _step_ids(alt)
    assert "unit-geometry-m-mm" in ids
    assert "unit-strengths-kpa-mpa" in ids
    assert "unit-member-n-kn" in ids


# ═══════════════════════════════════════════════════════════════════════════
# struct.steel_column — BS 5950, UC section, L_e = 4 m both axes, S275
# Hand (see test_steel_column.py): P_c = 1,843.0 kN, p_c = 197.8 MPa,
# λ = 61.73 (minor axis governs), utilisation 1,400/1,843 = 0.760.
# ═══════════════════════════════════════════════════════════════════════════

_STEEL_COLUMN_BASE = {
    "Ag": 9320.0, "r_x": 110.7, "r_y": 64.8, "L_ex": 4000.0, "L_ey": 4000.0,
    "py": 275.0, "curve_x": "b", "curve_y": "c", "axial_load": 1400.0,
    "b_outstand": 122.7, "T": 14.2, "web_d": 200.3, "web_t": 8.6,
}


def test_steel_column_m_kpa_n_matches_direct():
    direct = _run("struct.steel_column", _STEEL_COLUMN_BASE)
    assert math.isclose(_vals(direct)["P_c"], 1843.0, abs_tol=1.0)
    assert math.isclose(_vals(direct)["utilisation"], 0.760, abs_tol=0.002)
    alt = _run("struct.steel_column", {
        **_STEEL_COLUMN_BASE,
        "L_ex": 4.0, "L_ey": 4.0, "b_outstand": 0.1227, "T": 0.0142,
        "web_d": 0.2003, "web_t": 0.0086, "length_unit": "m",
        "py": 275000.0, "stress_unit": "kPa",
        "axial_load": 1_400_000.0, "force_unit": "N",
    })
    _assert_same_results(direct, alt)
    ids = _step_ids(alt)
    assert "unit-lengths-m-mm" in ids
    assert "unit-strengths-kpa-mpa" in ids
    assert "unit-load-n-kn" in ids


def test_steel_column_kpa_defaults_stay_mpa():
    # The schema defaults (p_y 275 MPa, E 205,000 MPa) are MPa even when
    # stress_unit is kPa — only values the user typed are converted.
    direct = _run("struct.steel_column", _STEEL_COLUMN_BASE)
    alt = _run("struct.steel_column", {
        **_STEEL_COLUMN_BASE, "py": 275000.0, "stress_unit": "kPa",
    })
    # py was typed in kPa (275,000 kPa = 275 MPa); E stays the 205,000 MPa
    # default. Results must match the direct run exactly.
    _assert_same_results(direct, alt)


# ═══════════════════════════════════════════════════════════════════════════
# struct.column_buckling — Euler, rectangular 100×60, L = 3 m, E = 200 GPa
# Hand: I = b·h³/12 = 100×60³/12 = 1,800,000 mm⁴; A = 6,000 mm²;
# r = √(I/A) = 17.32 mm; L_e = 3,000 mm; λ = 173.2;
# P_cr = π²·E·I/L_e² = π²×200×1,800,000/3,000² = 394.8 kN.
# Max length at P = 1,000 kN (custom I = 8,333,333 mm⁴):
# L_max = √(π²·E·I/P) = √(π²×200×8,333,333/1,000) = 4,055.8 mm.
# ═══════════════════════════════════════════════════════════════════════════


def test_column_buckling_rectangular_m_kpa_n_matches_direct():
    direct = _run("struct.column_buckling", {
        "E": 200.0, "shape": "rectangular", "width_b": 100.0, "height_h": 60.0,
        "L": 3000.0, "end_condition": "pinned_pinned",
        "yield_strength": 275.0, "axial_load": 100.0,
    })
    assert math.isclose(_vals(direct)["P_cr"], 394.8, abs_tol=0.5)
    alt = _run("struct.column_buckling", {
        "E": 200.0, "shape": "rectangular", "width_b": 0.1, "height_h": 0.06,
        "L": 3.0, "length_unit": "m", "end_condition": "pinned_pinned",
        "yield_strength": 275000.0, "stress_unit": "kPa",
        "axial_load": 100000.0, "force_unit": "N",
    })
    _assert_same_results(direct, alt)
    ids = _step_ids(alt)
    assert "unit-dimensions-m-mm" in ids
    assert "unit-yield-kpa-mpa" in ids
    assert "unit-load-n-kn" in ids


def test_column_buckling_max_length_target_n_matches_direct():
    direct = _run("struct.column_buckling", {
        "E": 200.0, "I": 8_333_333.333, "A": 10_000.0,
        "end_condition": "pinned_pinned",
        "solve_for": "max_length", "target_load": 1000.0,
    })
    assert math.isclose(_vals(direct)["L_max"], 4055.8, abs_tol=1.0)
    alt = _run("struct.column_buckling", {
        "E": 200.0, "I": 8_333_333.333, "A": 10_000.0,
        "end_condition": "pinned_pinned",
        "solve_for": "max_length", "target_load": 1_000_000.0, "force_unit": "N",
    })
    _assert_same_results(direct, alt)
    assert "unit-load-n-kn" in _step_ids(alt)


# ═══════════════════════════════════════════════════════════════════════════
# struct.beam_simply_supported — L = 8 m, w = 10 kN/m, P = 40 kN at midspan
# Hand: W = 40 + 80 = 120 kN; R_A = R_B = 60 kN;
# M_max = wL²/8 + PL/4 = 80 + 80 = 160 kN·m; V_max = 60 kN.
# (Pint Quantity inputs — already unit-flexible; this test pins it.)
# ═══════════════════════════════════════════════════════════════════════════


def test_beam_simply_supported_mm_n_matches_direct():
    direct = _run("struct.beam_simply_supported", {
        "span": {"value": 8, "unit": "m"},
        "udl": {"value": 10, "unit": "kN/m"},
        "point_loads": [
            {"magnitude": {"value": 40, "unit": "kN"}, "position": {"value": 4, "unit": "m"}},
        ],
    })
    vals = _vals(direct)
    assert math.isclose(vals["R_A"], 60.0, abs_tol=0.05)
    assert math.isclose(vals["M_max"], 160.0, abs_tol=0.05)
    assert math.isclose(vals["V_max"], 60.0, abs_tol=0.05)
    alt = _run("struct.beam_simply_supported", {
        "span": {"value": 8000, "unit": "mm"},
        "udl": {"value": 10000, "unit": "N/m"},
        "point_loads": [
            {"magnitude": {"value": 40000, "unit": "N"}, "position": {"value": 4000, "unit": "mm"}},
        ],
    })
    _assert_same_results(direct, alt)


# ═══════════════════════════════════════════════════════════════════════════
# struct.axial_stress — P = 120 kN, A = 600 mm², E = 200 GPa, L = 2 m
# Hand: σ = P/A = 120,000/600 = 200 MPa; ε = σ/E = 200/200,000 = 0.001;
# δ = εL = 0.001×2,000 = 2.0 mm.
# ═══════════════════════════════════════════════════════════════════════════


def test_axial_stress_n_mm_kpa_matches_direct():
    direct = _run("struct.axial_stress", {
        "load_kn": 120.0, "area_mm2": 600.0, "modulus_gpa": 200.0,
        "length_m": 2.0, "yield_mpa": 275.0,
    })
    vals = _vals(direct)
    assert vals["sigma"] == 200
    assert vals["epsilon"] == 0.001
    assert vals["extension"] == 2.0
    alt = _run("struct.axial_stress", {
        "load_kn": 120000.0, "force_unit": "N", "area_mm2": 600.0,
        "modulus_gpa": 200.0, "length_m": 2000.0, "length_unit": "mm",
        "yield_mpa": 275000.0, "stress_unit": "kPa",
    })
    _assert_same_results(direct, alt)
    ids = _step_ids(alt)
    assert "unit-load-n-kn" in ids
    assert "unit-length-mm-m" in ids
    assert "unit-yield-kpa-mpa" in ids


# ═══════════════════════════════════════════════════════════════════════════
# struct.bending_stress — M = 20 kN·m, b = 100 mm, d = 200 mm
# Hand: I = bd³/12 = 100×200³/12 = 66,666,666.67 mm⁴;
# Z = I/y_max = 66,666,666.67/100 = 666,667 mm³;
# σ_max = M/Z = 20×10⁶/666,667 = 30 MPa.
# ═══════════════════════════════════════════════════════════════════════════


def test_bending_stress_nm_m_matches_direct():
    direct = _run("struct.bending_stress", {
        "moment_knm": 20.0, "width_mm": 100.0, "depth_mm": 200.0,
    })
    vals = _vals(direct)
    assert vals["I"] == 66666666.67
    assert vals["Z"] == 666667
    assert vals["sigma_max_bend"] == 30.0
    alt = _run("struct.bending_stress", {
        "moment_knm": 20000.0, "moment_unit": "N·m",
        "width_mm": 0.1, "depth_mm": 0.2, "length_unit": "m",
    })
    _assert_same_results(direct, alt)
    ids = _step_ids(alt)
    assert "unit-moment-nm-knm" in ids
    assert "unit-section-m-mm" in ids


# ═══════════════════════════════════════════════════════════════════════════
# struct.shear_stress — V = 30 kN, b = 100 mm, d = 200 mm
# Hand: τ_avg = V/A = 30,000/(100×200) = 1.5 MPa;
# τ_max = 1.5×τ_avg = 2.25 MPa at the neutral axis.
# ═══════════════════════════════════════════════════════════════════════════


def test_shear_stress_n_m_matches_direct():
    direct = _run("struct.shear_stress", {
        "shear_kn": 30.0, "width_mm": 100.0, "depth_mm": 200.0,
    })
    vals = _vals(direct)
    assert vals["tau_avg"] == 1.5
    assert vals["tau_max"] == 2.25
    alt = _run("struct.shear_stress", {
        "shear_kn": 30000.0, "force_unit": "N",
        "width_mm": 0.1, "depth_mm": 0.2, "length_unit": "m",
    })
    _assert_same_results(direct, alt)
    ids = _step_ids(alt)
    assert "unit-shear-n-kn" in ids
    assert "unit-section-m-mm" in ids


# ═══════════════════════════════════════════════════════════════════════════
# struct.torsion — T = 1 kN·m, d = 50 mm, G = 79 GPa, L = 1.5 m
# Hand: J = πd⁴/32 = π×50⁴/32 = 613,592 mm⁴;
# τ_max = Tr/J = 1×10⁶×25/613,592 = 40.7 MPa;
# φ = TL/GJ = 1×10⁶×1,500/(79,000×613,592) = 0.0309 rad = 1.77°.
# ═══════════════════════════════════════════════════════════════════════════


def test_torsion_nm_m_mm_matches_direct():
    direct = _run("struct.torsion", {
        "torque_knm": 1.0, "diameter_mm": 50.0,
        "shear_modulus_gpa": 79.0, "length_m": 1.5,
    })
    vals = _vals(direct)
    assert vals["J"] == 613592
    assert vals["tau_max"] == 40.7
    assert vals["twist_angle"] == 1.77
    alt = _run("struct.torsion", {
        "torque_knm": 1000.0, "moment_unit": "N·m",
        "diameter_mm": 0.05, "diameter_unit": "m",
        "shear_modulus_gpa": 79.0, "length_m": 1500.0, "length_unit": "mm",
    })
    _assert_same_results(direct, alt)
    ids = _step_ids(alt)
    assert "unit-torque-nm-knm" in ids
    assert "unit-diameter-m-mm" in ids
    assert "unit-length-mm-m" in ids


# ═══════════════════════════════════════════════════════════════════════════
# struct.truss — 8 m × 3 m truss, 9 kN down at E (method "both")
# Hand (see test_truss.py): F_BC = 6.0 kN, F_EC = −7.5 kN, F_DB = 7.5 kN.
# The truss is a consistent-unit system (length_unit/force_unit already
# existed): mm/N inputs must give the same physics scaled ×1000.
# ═══════════════════════════════════════════════════════════════════════════

_TRUSS_BASE = {
    "method": "both",
    "section_member": ["D", "E"],
    "joints": [
        {"name": "A", "x": 0.0, "y": 0.0, "support": "pin"},
        {"name": "B", "x": 4.0, "y": 0.0},
        {"name": "C", "x": 8.0, "y": 0.0, "support": "roller"},
        {"name": "D", "x": 0.0, "y": 3.0},
        {"name": "E", "x": 4.0, "y": 3.0},
    ],
    "members": [
        {"start": "A", "end": "B"},
        {"start": "B", "end": "C"},
        {"start": "A", "end": "D"},
        {"start": "D", "end": "E"},
        {"start": "B", "end": "E"},
        {"start": "D", "end": "B"},
        {"start": "E", "end": "C"},
    ],
    "loads": [{"joint": "E", "fx": 0.0, "fy": -9.0}],
    "length_unit": "m",
    "force_unit": "kN",
}


def test_truss_mm_n_scales_by_1000():
    direct = _run("struct.truss", _TRUSS_BASE)
    assert _vals(direct)["F_BC"] == 6.0
    assert _vals(direct)["F_EC"] == -7.5
    alt_inputs = deepcopy(_TRUSS_BASE)
    for jt in alt_inputs["joints"]:
        jt["x"] *= 1000.0
        jt["y"] *= 1000.0
    for ld in alt_inputs["loads"]:
        ld["fx"] *= 1000.0
        ld["fy"] *= 1000.0
    alt_inputs["length_unit"] = "mm"
    alt_inputs["force_unit"] = "N"
    alt = _run("struct.truss", alt_inputs)
    assert alt["status"] == "ok"
    assert direct["status"] == "ok"
    # Every result is a force in the stated force unit: N values are
    # exactly 1000× the kN values.
    assert [r["key"] for r in alt["results"]] == [r["key"] for r in direct["results"]]
    for d_row, a_row in zip(direct["results"], alt["results"]):
        assert math.isclose(a_row["value"], d_row["value"] * 1000.0, rel_tol=0, abs_tol=0.001), a_row["key"]
    assert _vals(alt)["F_BC"] == 6000.0
    assert _vals(alt)["F_EC"] == -7500.0


# ═══════════════════════════════════════════════════════════════════════════
# struct.frame_2d — simply-supported beam, 6 m, UDL 10 kN/m
# Hand: R_Ay = R_By = wL/2 = 10×6/2 = 30.0 kN; R_Ax = 0.
# Portal (fixed feet, 6 m × 3 m, UDL 10 kN/m on the beam):
# R_Ay = 30.0 kN (symmetry); a 12 kN·m couple at B is 12,000 kN·mm.
# ═══════════════════════════════════════════════════════════════════════════

_FRAME_RECT = {"E": 200.0, "A": 0.08, "I": 0.0010667}


def _ssb():
    return {
        "joints": [
            {"name": "A", "x": 0, "y": 0, "support": "pin"},
            {"name": "B", "x": 6, "y": 0, "support": "roller"},
        ],
        "members": [{"start": "A", "end": "B", **_FRAME_RECT}],
        "member_udls": [{"member": ["A", "B"], "w_start": -10, "direction": "Fy"}],
    }


def _portal():
    return {
        "joints": [
            {"name": "A", "x": 0, "y": 0, "support": "fixed"},
            {"name": "B", "x": 0, "y": 3, "support": "free"},
            {"name": "C", "x": 6, "y": 3, "support": "free"},
            {"name": "D", "x": 6, "y": 0, "support": "fixed"},
        ],
        "members": [
            {"start": "A", "end": "B", **_FRAME_RECT},
            {"start": "B", "end": "C", **_FRAME_RECT},
            {"start": "C", "end": "D", **_FRAME_RECT},
        ],
        "member_udls": [{"member": ["B", "C"], "w_start": -10, "direction": "Fy"}],
    }


def test_frame_2d_mm_matches_direct():
    direct = _run("struct.frame_2d", _ssb())
    assert _vals(direct)["R_Ay"] == pytest.approx(30.0, rel=1e-3)
    alt_inputs = _ssb()
    alt_inputs["joints"][1]["x"] = 6000
    alt_inputs["member_udls"][0]["w_start"] = -0.01  # kN/mm = 10 kN/m
    alt_inputs["length_unit"] = "mm"
    alt = _run("struct.frame_2d", alt_inputs)
    _assert_same_results(direct, alt)
    assert "unit-coords-mm-m" in _step_ids(alt)


def test_frame_2d_force_n_scales_forces():
    direct = _run("struct.frame_2d", _ssb())
    alt_inputs = _ssb()
    alt_inputs["member_udls"][0]["w_start"] = -10000  # N/m
    alt_inputs["force_unit"] = "N"
    alt = _run("struct.frame_2d", alt_inputs)
    assert alt["status"] == "ok"
    # Forces and moments scale ×1000 (kN → N, kN·m → N·m); the
    # deflection in mm is unit-free and identical.
    for d_row, a_row in zip(direct["results"], alt["results"]):
        assert d_row["key"] == a_row["key"]
        if d_row["unit"] == "mm":
            assert a_row["value"] == pytest.approx(d_row["value"], rel=1e-3), d_row["key"]
        else:
            assert a_row["value"] == pytest.approx(d_row["value"] * 1000.0, rel=1e-3), d_row["key"]
    assert _vals(alt)["R_Ay"] == pytest.approx(30000.0, rel=1e-3)


def test_frame_2d_mm_joint_couple_matches_direct():
    # A 12 kN·m couple at B: 12,000 kN·mm when the frame is given in mm.
    direct_inputs = _portal()
    direct_inputs["joint_loads"] = [{"joint": "B", "fx": 0, "fy": 0, "mz": 12}]
    direct = _run("struct.frame_2d", direct_inputs)
    alt_inputs = _portal()
    for jt in alt_inputs["joints"]:
        jt["x"] *= 1000
        jt["y"] *= 1000
    alt_inputs["member_udls"][0]["w_start"] = -0.01  # kN/mm
    alt_inputs["joint_loads"] = [{"joint": "B", "fx": 0, "fy": 0, "mz": 12000}]
    alt_inputs["length_unit"] = "mm"
    alt = _run("struct.frame_2d", alt_inputs)
    _assert_same_results(direct, alt)
    assert "unit-coords-mm-m" in _step_ids(alt)


# ═══════════════════════════════════════════════════════════════════════════
# struct.wind_load — ASCE 7-16, V = 40 m/s, H = 10 m, B = 20 m, exposure C
# Hand (see test_wind_load.py): q_h = 0.835 kPa, p_windward = 0.718 kPa,
# p_leeward = −0.505 kPa, F_wind = 244.5 kN.
# ═══════════════════════════════════════════════════════════════════════════


def test_wind_load_mm_matches_direct():
    direct = _run("struct.wind_load", {
        "code": "ASCE7", "wind_speed": 40.0, "height": 10.0, "width": 20.0,
        "exposure": "C",
    })
    vals = _vals(direct)
    assert math.isclose(vals["q_ref"], 0.835, abs_tol=0.005)
    assert math.isclose(vals["p_windward"], 0.718, abs_tol=0.005)
    assert math.isclose(vals["F_wind"], 244.5, abs_tol=0.5)
    alt = _run("struct.wind_load", {
        "code": "ASCE7", "wind_speed": 40.0, "height": 10000.0, "width": 20000.0,
        "exposure": "C", "length_unit": "mm",
    })
    _assert_same_results(direct, alt)
    assert "unit-face-mm-m" in _step_ids(alt)


def test_wind_load_over_cap_height_refused():
    out = _run("struct.wind_load", {
        "code": "ASCE7", "wind_speed": 40.0, "height": 300001.0,
        "width": 20.0, "exposure": "C", "length_unit": "mm",
    })
    assert out["status"] == "validation_error"
    # The field cap (300,000 mm = 300 m canonical) refuses it.
    assert any(e["loc"] == ("height",) for e in out["errors"])


# ═══════════════════════════════════════════════════════════════════════════
# struct.seismic_base_shear — ASCE 7-10, W = 5,000 kN, h_n = 12 m
# Hand (see test_seismic_base_shear.py): T = 0.5285 s, C_s = 0.09167,
# V_base = 458.3 kN. EC8: T_1 = 0.4836 s, S_d = 0.14375 g, λ = 0.85,
# F_b = 599.3 kN.
# ═══════════════════════════════════════════════════════════════════════════

_SEISMIC_STOREYS = [
    {"height": 3.0, "load": 1250.0},
    {"height": 6.0, "load": 1250.0},
    {"height": 9.0, "load": 1250.0},
    {"height": 12.0, "load": 1250.0},
]
_SEISMIC_ASCE = {
    "code": "ASCE7", "Ss": 1.0, "S1": 0.4, "site_class": "D", "R": 8.0, "Ie": 1.0,
    "W": 5000.0, "hn": 12.0, "system": "steel_moment", "storeys": _SEISMIC_STOREYS,
}
_SEISMIC_EC8 = {
    "code": "EC8", "ag": 0.2, "ground_type": "C", "q": 4.0, "mass": 500.0,
    "height": 12.0, "system": "concrete_moment", "n_storeys": 4,
    "storeys": [{"height": 3.0, "load": 125.0}, {"height": 6.0, "load": 125.0},
                {"height": 9.0, "load": 125.0}, {"height": 12.0, "load": 125.0}],
}


def test_seismic_asce_n_mm_matches_direct():
    direct = _run("struct.seismic_base_shear", _SEISMIC_ASCE)
    assert math.isclose(_vals(direct)["V_base"], 458.3, abs_tol=0.5)
    alt_inputs = deepcopy(_SEISMIC_ASCE)
    alt_inputs["W"] = 5_000_000.0
    alt_inputs["force_unit"] = "N"
    alt_inputs["hn"] = 12000.0
    alt_inputs["length_unit"] = "mm"
    for s in alt_inputs["storeys"]:
        s["height"] *= 1000.0
    alt = _run("struct.seismic_base_shear", alt_inputs)
    _assert_same_results(direct, alt)
    ids = _step_ids(alt)
    assert "unit-weight-n-kn" in ids
    assert "unit-heights-mm-m" in ids


def test_seismic_ec8_mm_matches_direct():
    direct = _run("struct.seismic_base_shear", _SEISMIC_EC8)
    vals = _vals(direct)
    assert math.isclose(vals["T"], 0.4836, abs_tol=0.001)
    assert math.isclose(vals["F_b"], 599.3, abs_tol=0.5)
    alt_inputs = deepcopy(_SEISMIC_EC8)
    alt_inputs["height"] = 12000.0
    alt_inputs["length_unit"] = "mm"
    for s in alt_inputs["storeys"]:
        s["height"] *= 1000.0
    alt = _run("struct.seismic_base_shear", alt_inputs)
    _assert_same_results(direct, alt)
    assert "unit-heights-mm-m" in _step_ids(alt)
