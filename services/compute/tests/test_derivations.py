"""Hidden-homework H1–H5: shared classroom derivations.

Every number below is hand-computed from the cited source (BS 4449 Table 7
for bar areas; BS 8110-1 Table 2.1 / EN 1990 Eq. 6.10 / ASCE 7-16 §2.3–2.4
for the combinations; BS 4-1:1993 for the UB/UC table) and, for the
combinations, cross-checked against the struct.load_combinations module's
own governing values.

H6–H13 helpers are tested at the end of this file: unit conversions
(Benson–Krause DO saturation, HCM 6th FFS adjustments, AASHTO 4th-power
truck factor, ASCE 7 Table 12.2-1 R, overburden, section properties,
single-span effects, lumping, raft resultants, upstream steps).
"""
import math

import pytest

from omniciv_compute.core.derivations import (
    BAR_AREAS_MM2,
    area_from_spacing,
    area_to_m2,
    bar_area,
    bars_area,
    circle_section_props,
    compute_load_buildup,
    concrete_self_weight_kn_m2,
    do_sat_from_temperature,
    effective_depth,
    flow_to_m3_s,
    force_to_kn,
    hcm_ffs_adjustments,
    idf_intensity,
    length_to_mm,
    lookup_blueprint_i_section,
    lookup_steel_section,
    lookup_ub_uc,
    lump_udl_to_joints,
    moment_to_knm,
    normalize_designation,
    overburden_stress,
    parse_bar_spec,
    propose_bar_spacing,
    propose_bars,
    raft_resultants_from_columns,
    rect_section_props,
    seismic_r_lookup,
    single_span_effect,
    steel_self_weight_kn_m,
    stress_to_mpa,
    truck_factor_from_axles,
    udl_to_kn_m,
    upstream_step,
)

# ── H3: bars ─────────────────────────────────────────────────────────────────
def test_bar_areas_are_bs4449_table_7():
    # πØ²/4 rounded to 1 decimal, as published in BS 4449 Table 7.
    assert BAR_AREAS_MM2[12] == pytest.approx(113.0)
    assert BAR_AREAS_MM2[20] == pytest.approx(314.0)
    assert BAR_AREAS_MM2[25] == pytest.approx(491.0)
    assert bar_area(16) == pytest.approx(201.0)
    assert bars_area(4, 20) == pytest.approx(1256.0)
    assert area_from_spacing(12, 150) == pytest.approx(753.3, abs=0.1)


def test_parse_bar_spec_count_forms():
    for text in ("4T20", "4 T 20", "4 No. 20", "4-20mm", "4 bars 20"):
        got = parse_bar_spec(text)
        assert got["kind"] == "count"
        assert (got["n"], got["dia"]) == (4, 20)
        assert got["area"] == pytest.approx(1256.0)


def test_parse_bar_spec_spacing_forms():
    for text in ("T12 @ 150", "12 @ 150 c/c", "12mm @ 150", "T10@225"):
        got = parse_bar_spec(text)
        assert got["kind"] == "spacing"
        assert got["area_per_m"] == pytest.approx(
            1000.0 * BAR_AREAS_MM2[got["dia"]] / got["spacing"], abs=0.1
        )
    assert parse_bar_spec("T12 @ 150")["area_per_m"] == pytest.approx(753.3, abs=0.1)


def test_parse_bar_spec_rejects_garbage():
    for bad in ("", "T99", "4T7", "hello", "4T20 @ 150", "T12 @ 20"):
        with pytest.raises(ValueError):
            parse_bar_spec(bad)


def test_propose_bars_exam_case():
    # The exam case: A_s,req 1,247.9 mm² (BS 8110 flexure, M_Ed 180 kN·m).
    got = propose_bars(1247.9)
    assert got["label"] == "4T20"
    assert got["as_prov"] == pytest.approx(1256.0)
    assert got["as_prov"] >= 1247.9


def test_propose_bars_small_and_medium():
    # Slab case 341.4 mm² → 2T16 = 402 mm² (smallest excess among 2–10 bars).
    assert propose_bars(341.4)["label"] == "2T16"
    # Pad-footing case 530.4 mm² → 5T12 = 565 mm².
    assert propose_bars(530.4)["label"] == "5T12"
    assert propose_bars(845.0)["label"] == "8T12"


def test_propose_bar_spacing():
    # Slab 341.4 mm²/m → T10 @ 225 = 348.9 mm²/m (smallest excess).
    got = propose_bar_spacing(341.4)
    assert got["label"] == "T10 @ 225"
    assert got["as_prov"] == pytest.approx(348.9, abs=0.1)
    assert got["as_prov"] >= 341.4
    # Heavier steel 530.4 mm²/m → T12 @ 200 = 565 mm²/m.
    assert propose_bar_spacing(530.4)["label"] == "T12 @ 200"


# ── H2: effective depth ──────────────────────────────────────────────────────
def test_effective_depth_one_layer():
    # h 500, cover 40, T20 → d = 500 − 40 − 10 = 450 mm.
    got = effective_depth(500, 40, 20)
    assert got["d"] == pytest.approx(450.0)
    # Slab: h 150, cover 25, T12 → d = 150 − 25 − 6 = 119 mm.
    assert effective_depth(150, 25, 12)["d"] == pytest.approx(119.0)


def test_effective_depth_two_layers():
    # Inner layer governs: d = 500 − 40 − 30 = 430 mm.
    assert effective_depth(500, 40, 20, 2)["d"] == pytest.approx(430.0)


def test_effective_depth_rejects_impossible():
    with pytest.raises(ValueError):
        effective_depth(100, 90, 20)  # cover + bar allowance exceeds h (d = 0)
    with pytest.raises(ValueError):
        effective_depth(500, 40, 7)  # non-standard bar diameter


# ── H1: load build-up ────────────────────────────────────────────────────────
SLAB_COMPONENTS = [
    {"label": "finishes", "kind": "dead", "value": 1.0},
    {"label": "partitions", "kind": "dead", "value": 1.0},
    {"label": "imposed", "kind": "imposed", "value": 3.0},
]
# Self-weight of a 150 mm slab: 25 × 0.150 = 3.75 kN/m².
SLAB_SW = 3.75


def test_load_buildup_bs8110_slab():
    # G_k = 3.75 + 1.0 + 1.0 = 5.75; ULS 1: 1.4×5.75 + 1.6×3.0 = 12.85;
    # SLS = 5.75 + 3.0 = 8.75; M_Ed = 12.85 × 4.5² / 8 = 32.527 kN·m/m.
    out = compute_load_buildup(
        SLAB_COMPONENTS, "BS8110", "kN/m²",
        self_weight=SLAB_SW, span_mm=4500, effect="moment",
    )
    assert out["G_k"] == pytest.approx(5.75)
    assert out["Q_k"] == pytest.approx(3.0)
    assert out["w_ed"] == pytest.approx(12.85)
    assert out["w_sls"] == pytest.approx(8.75)
    assert out["m_ed"] == pytest.approx(32.527, abs=0.01)
    assert "1.4G + 1.6Q" in out["governing_uls"]
    assert out["steps"][0]["label"].startswith("Characteristic permanent load")


def test_load_buildup_ec2_slab():
    # EC0 6.10, imposed leading, γ_G = 1.35: 1.35×5.75 + 1.5×3.0 = 12.2625.
    out = compute_load_buildup(
        SLAB_COMPONENTS, "EC2", "kN/m²",
        self_weight=SLAB_SW, span_mm=4500, effect="moment",
    )
    assert out["w_ed"] == pytest.approx(12.262, abs=0.001)
    assert out["m_ed"] == pytest.approx(12.2625 * 4.5 ** 2 / 8, abs=0.01)


def test_load_buildup_aci_slab():
    # LRFD 2: 1.2×5.75 + 1.6×3.0 + 0.5×0 = 11.70.
    out = compute_load_buildup(
        SLAB_COMPONENTS, "ACI", "kN/m²",
        self_weight=SLAB_SW, span_mm=4500, effect="moment",
    )
    assert out["w_ed"] == pytest.approx(11.7)
    assert "LRFD 2" in out["governing_uls"]


def test_load_buildup_matches_load_combinations_module():
    # The build-up must agree with struct.load_combinations' governing
    # values for the same characteristic loads (the cross-check that proves
    # the two paths cannot drift apart).
    from omniciv_compute.modules.structural.load_combinations import run as lc_run
    from omniciv_compute.schemas.structural.load_combinations import LoadCombinationInput

    cases = [
        {"name": "G", "type": "dead", "value": 5.75, "unit": "kN/m2"},
        {"name": "Q", "type": "imposed", "value": 3.0, "unit": "kN/m2"},
    ]
    for code_lc, code_bu in (("BS8110", "BS8110"), ("EC0", "EC2"), ("ASCE7", "ACI")):
        lc = lc_run(LoadCombinationInput(code=code_lc, cases=cases))
        gov_uls = next(r["value"] for r in lc["results"] if "Governing" in r["label"] and ("ULS" in r["label"] or "LRFD" in r["label"]))
        gov_sls = next(r["value"] for r in lc["results"] if "Governing" in r["label"] and ("SLS" in r["label"] or "ASD" in r["label"]))
        bu = compute_load_buildup(SLAB_COMPONENTS, code_bu, "kN/m²", self_weight=SLAB_SW)
        assert bu["w_ed"] == pytest.approx(gov_uls, abs=0.01), code_lc
        assert bu["w_sls"] == pytest.approx(gov_sls, abs=0.01), code_lc


def test_load_buildup_wind_case_ec0():
    # G 5.75, Q 3.0, W 1.0 — imposed leading governs:
    # 1.35×5.75 + 1.5×3.0 + 1.5×0.6×1.0 = 13.1625 (wind leading is 12.4125).
    out = compute_load_buildup(
        SLAB_COMPONENTS + [{"label": "wind", "kind": "wind", "value": 1.0}],
        "EC2", "kN/m²", self_weight=SLAB_SW,
    )
    assert out["w_ed"] == pytest.approx(13.163, abs=0.001)
    assert "imposed leading" in out["governing_uls"]


def test_load_buildup_shear_effect():
    out = compute_load_buildup(
        SLAB_COMPONENTS, "BS8110", "kN/m²",
        self_weight=SLAB_SW, span_mm=4500, effect="shear",
    )
    # V_Ed = 0.5 × 12.85 × 4.5 = 28.9125 kN.
    assert out["v_ed"] == pytest.approx(28.913, abs=0.01)


def test_load_buildup_rejects_missing_span_for_effect():
    with pytest.raises(ValueError):
        compute_load_buildup(SLAB_COMPONENTS, "BS8110", "kN/m²", effect="moment")
    with pytest.raises(ValueError):
        compute_load_buildup([], "BS8110", "kN/m²")


# ── H5: self-weight helpers ──────────────────────────────────────────────────
def test_self_weight_helpers():
    assert concrete_self_weight_kn_m2(150) == pytest.approx(3.75)
    assert concrete_self_weight_kn_m2(200) == pytest.approx(5.0)
    # UB 457×191×67: 67.1 kg/m × 9.81 / 1000 = 0.658 kN/m.
    assert steel_self_weight_kn_m(67.1) == pytest.approx(0.658, abs=0.001)


# ── H4: steel sections ───────────────────────────────────────────────────────
def test_ub_lookup_matches_published_properties():
    # UB 457×191×67 — the module's published-properties golden (BS 4-1).
    got = lookup_ub_uc("UB 457×191×67")
    assert got["A"] == pytest.approx(8551.0, abs=1.0)
    assert got["Ix"] == pytest.approx(29380e4)
    assert got["Iy"] == pytest.approx(1452e4)
    assert got["Zx"] == pytest.approx(1296e3)
    assert got["Sx"] == pytest.approx(1471e3)
    assert got["ry"] == pytest.approx(41.2, abs=0.1)
    assert got["d"] == pytest.approx(407.6)
    assert got["mass_kg_m"] == pytest.approx(67.1)


def test_designation_normalisation():
    for text in ("UB 457×191×67", "ub457x191x67", "UB457 X 191 X 67", "UB 457 x 191 x 67"):
        assert normalize_designation(text) == "UB457X191X67"
    assert lookup_ub_uc("ub 457x191x67")["D"] == pytest.approx(453.4)


def test_ub_lookup_rejects_unknown():
    with pytest.raises(ValueError):
        lookup_ub_uc("UB 999×999×999")
    with pytest.raises(ValueError):
        lookup_steel_section("W 12x26")


def test_blueprint_ipe300_matches_published_values():
    # IPE 300 published values (EN 1993): A 5381 mm², I_x 8356 cm⁴,
    # I_y 603.8 cm⁴, W_el 557 cm³, W_pl 628 cm³, r_x 12.46 cm, r_y 3.35 cm.
    got = lookup_blueprint_i_section("IPE", "IPE300")
    assert got["A"] == pytest.approx(5381, rel=0.01)
    assert got["Ix"] == pytest.approx(8356e4, rel=0.01)
    assert got["Iy"] == pytest.approx(603.8e4, rel=0.01)
    assert got["Zx"] == pytest.approx(557e3, rel=0.01)
    assert got["Sx"] == pytest.approx(628e3, rel=0.01)
    assert got["rx"] == pytest.approx(124.6, rel=0.01)
    assert got["ry"] == pytest.approx(33.5, rel=0.01)


def test_lookup_steel_section_routes_families():
    assert lookup_steel_section("UB 457×191×67")["designation"] == "UB457X191X67"
    assert lookup_steel_section("UC 254×254×73")["A"] == pytest.approx(9310, abs=10)
    assert lookup_steel_section("IPE 300")["D"] == pytest.approx(300.0)
    assert lookup_steel_section("HEA 200")["D"] == pytest.approx(190.0)
    with pytest.raises(ValueError):
        lookup_blueprint_i_section("IPE", "IPE999")

# ── H13: unit conversions ────────────────────────────────────────────────────
def test_length_to_mm():
    assert length_to_mm(8000, "mm") == (8000, "8000 mm")
    assert length_to_mm(8, "m") == (8000, "8 m × 1000 = 8000 mm")
    assert length_to_mm(80, "cm") == (800, "80 cm × 10 = 800 mm")
    with pytest.raises(ValueError):
        length_to_mm(1, "ft")


def test_force_to_kn():
    assert force_to_kn(100, "kN") == (100, "100 kN")
    assert force_to_kn(100_000, "N") == (100, "100000 N ÷ 1000 = 100 kN")
    with pytest.raises(ValueError):
        force_to_kn(1, "lbf")


def test_stress_to_mpa():
    assert stress_to_mpa(30, "MPa") == (30, "30 MPa")
    assert stress_to_mpa(30_000, "kPa") == (30, "30000 kPa ÷ 1000 = 30 MPa")
    assert stress_to_mpa(30, "N/mm²") == (30, "30 MPa")
    assert stress_to_mpa(30, "kN/m²") == (0.03, "30 kN/m² ÷ 1000 = 0.03 MPa")
    with pytest.raises(ValueError):
        stress_to_mpa(30, "psi")


def test_moment_to_knm():
    assert moment_to_knm(180, "kN·m") == (180, "180 kN·m")
    assert moment_to_knm(180_000, "N·m") == (180, "180000 N·m ÷ 1000 = 180 kN·m")
    with pytest.raises(ValueError):
        moment_to_knm(180, "kN·ft")


def test_udl_to_kn_m():
    assert udl_to_kn_m(12, "kN/m") == (12, "12 kN/m")
    assert udl_to_kn_m(12_000, "N/m") == (12, "12000 N/m ÷ 1000 = 12 kN/m")
    with pytest.raises(ValueError):
        udl_to_kn_m(12, "kN/m²")


def test_flow_to_m3_s():
    assert flow_to_m3_s(0.5, "m³/s") == (0.5, "0.5 m³/s")
    assert flow_to_m3_s(500, "L/s") == (0.5, "500 L/s ÷ 1000 = 0.5 m³/s")
    assert flow_to_m3_s(43200, "m³/day") == (0.5, "43200 m³/day ÷ 86400 = 0.5 m³/s")
    assert flow_to_m3_s(30, "L/min") == (0.0005, "30 L/min ÷ 60000 = 0.0005 m³/s")
    with pytest.raises(ValueError):
        flow_to_m3_s(1, "cfs")


def test_area_to_m2():
    assert area_to_m2(20, "m²") == (20, "20 m²")
    assert area_to_m2(200_000, "cm²") == (20, "200000 cm² ÷ 10⁴ = 20 m²")
    assert area_to_m2(20_000_000, "mm²") == (20, "2e+07 mm² ÷ 10⁶ = 20 m²")


# ── H12: section properties ──────────────────────────────────────────────────
def test_rect_section_props():
    # 250 × 450: A = 112,500; I = 250·450³/12 = 1,898,437,500; Z = 250·450²/6 = 8,437,500.
    props = rect_section_props(250, 450)
    assert props["A_mm2"] == 112_500
    assert props["I_mm4"] == 1_898_437_500
    assert props["Z_mm3"] == 8_437_500
    assert any(s["formula_id"] == "rect-section-inertia" for s in props["steps"])


def test_circle_section_props():
    # d = 20: A = π·400/4 = 314.159; I = π·160,000/64 = 7,853.98; Z = π·8000/32 = 785.398.
    props = circle_section_props(20)
    assert props["A_mm2"] == pytest.approx(314.159, abs=0.001)
    assert props["I_mm4"] == pytest.approx(7853.98, abs=0.01)
    assert props["Z_mm3"] == pytest.approx(785.398, abs=0.001)


# ── H8: single-span effects ──────────────────────────────────────────────────
def test_single_span_effect():
    # ss UDL 10 kN/m, 8 m: M = 10·64/8 = 80; V = 10·8/2 = 40.
    assert single_span_effect(10, 8, "simply_supported", "moment")["value"] == 80
    assert single_span_effect(10, 8, "simply_supported", "shear")["value"] == 40
    # Cantilever: M = wL²/2 = 320, V = wL = 80.
    assert single_span_effect(10, 8, "cantilever", "moment")["value"] == 320
    assert single_span_effect(10, 8, "cantilever", "shear")["value"] == 80
    with pytest.raises(ValueError):
        single_span_effect(10, 8, "simply_supported", "axial")


# ── H7: overburden ───────────────────────────────────────────────────────────
def test_overburden_stress():
    # Layer 1 (2 m, γ=18, γ_sat=19) crossed by the WT at 1.5 m; layer 2
    # (2 m, γ_sat=21) fully below it. σ_v = 1.5·18 + 0.5·19 + 2·21 = 78.5;
    # u = 9.81·2.5 = 24.525; σ′ = 53.975.
    got = overburden_stress(
        [
            {"thickness_m": 2, "gamma_kn_m3": 18, "gamma_sat_kn_m3": 19},
            {"thickness_m": 2, "gamma_kn_m3": 19, "gamma_sat_kn_m3": 21},
        ],
        4.0,
        water_table_m=1.5,
    )
    assert got["sigma_v_kpa"] == pytest.approx(78.5)
    assert got["u_kpa"] == pytest.approx(24.525)
    assert got["sigma_v_eff_kpa"] == pytest.approx(53.975)


# ── H9: table lookups ────────────────────────────────────────────────────────
def test_do_sat_from_temperature():
    # Benson–Krause (APHA 4500-O): 9.092 mg/L at 20 °C, 14.62 at 0 °C.
    assert do_sat_from_temperature(20)["do_sat_mg_l"] == pytest.approx(9.092, abs=0.01)
    assert do_sat_from_temperature(0)["do_sat_mg_l"] == pytest.approx(14.62, abs=0.02)
    with pytest.raises(ValueError):
        do_sat_from_temperature(50)


def test_idf_intensity():
    # a=1000, b=10, c=0.7, t=32: 1000/(42)^0.7 = 73.068.
    assert idf_intensity(1000, 10, 0.7, 32)["intensity_mm_hr"] == pytest.approx(73.068, abs=0.01)


def test_hcm_ffs_adjustments():
    # 11 ft lane, 4 ft clearance, 3 lanes, 2 ramps/mi → 1.9 / 0.8 / 3.0 / 7.5.
    got = hcm_ffs_adjustments(11, 4, 3, 2.0)
    assert got["f_lw_mph"] == pytest.approx(1.9)
    assert got["f_lc_mph"] == pytest.approx(0.8)
    assert got["f_n_mph"] == pytest.approx(3.0)
    assert got["f_id_mph"] == pytest.approx(7.5)


def test_truck_factor_from_axles():
    # 53.4 kN single + 151.2 kN tandem + 213.5 kN tridem → TF 2.3085 (4th-power rule).
    got = truck_factor_from_axles([
        {"kind": "single", "load_kn": 53.4},
        {"kind": "tandem", "load_kn": 151.2},
        {"kind": "tridem", "load_kn": 213.5},
    ])
    assert got["truck_factor"] == pytest.approx(2.3085, abs=0.001)


def test_seismic_r_lookup():
    assert seismic_r_lookup("steel_moment", "special")["R"] == 8.0
    assert seismic_r_lookup("concrete_moment", "intermediate")["R"] == 5.0
    assert seismic_r_lookup("steel_braced", "special")["R"] == 6.0
    with pytest.raises(ValueError):
        seismic_r_lookup("steel_braced", "intermediate")  # no such row


# ── H10: lumping / resultants ────────────────────────────────────────────────
def test_lump_udl_to_joints():
    # w=10 kN/m over joints at 0/4/8 m: 20 / 40 / 20, total 80.
    got = lump_udl_to_joints([("A", 0), ("B", 4), ("C", 8)], 10, 0, 8)
    assert [ld["load_kn"] for ld in got["joint_loads"]] == [20.0, 40.0, 20.0]
    assert got["total_kn"] == 80.0


def test_raft_resultants_from_columns():
    # 500@(0,0) + 600@(4000,0) + 700@(0,3000) → N 1800, Mx 2100, My 2400.
    got = raft_resultants_from_columns([
        {"N_kN": 500, "x_mm": 0, "y_mm": 0},
        {"N_kN": 600, "x_mm": 4000, "y_mm": 0},
        {"N_kN": 700, "x_mm": 0, "y_mm": 3000},
    ])
    assert got["N_total_kn"] == 1800
    assert got["Mx_knm"] == 2100
    assert got["My_knm"] == 2400


# ── H6: upstream step ────────────────────────────────────────────────────────
def test_upstream_step():
    s = upstream_step("geotech.consolidation", "Sc", 0.1741, "m", "Consolidation settlement")
    assert "Carried forward" in s["label"]
    assert s["value"] == 0.174  # the step value is rounded to 3 decimals
    assert s["unit"] == "m"
    assert "snapshot, not a live link" in s["note"]
