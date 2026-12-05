"""Hidden-homework H1–H5: shared classroom derivations.

Every number below is hand-computed from the cited source (BS 4449 Table 7
for bar areas; BS 8110-1 Table 2.1 / EN 1990 Eq. 6.10 / ASCE 7-16 §2.3–2.4
for the combinations; BS 4-1:1993 for the UB/UC table) and, for the
combinations, cross-checked against the struct.load_combinations module's
own governing values.
"""
import math

import pytest

from omniciv_compute.core.derivations import (
    BAR_AREAS_MM2,
    area_from_spacing,
    bar_area,
    bars_area,
    compute_load_buildup,
    concrete_self_weight_kn_m2,
    effective_depth,
    lookup_blueprint_i_section,
    lookup_steel_section,
    lookup_ub_uc,
    normalize_designation,
    parse_bar_spec,
    propose_bar_spacing,
    propose_bars,
    steel_self_weight_kn_m,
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
