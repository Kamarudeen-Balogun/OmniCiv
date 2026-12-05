"""Golden tests for geotech.settlement (immediate + total settlement of a
shallow foundation).

Verifies the module: (a) is registered, (b) reproduces hand-calculated elastic
(Boussinesq/Steinbrenner) settlements at centre / corner / average / rigid,
(c) reproduces hand-calculated Schmertmann (1970) settlements for a square and
a strip footing on layered sand, (d) adds a supplied consolidation settlement
for the total and flags the allowable honestly, (e) reports an exceeded
allowable as an anomaly — never a silent pass, (f) is reproducible, (g) rejects
ill-posed inputs instead of fabricating a settlement.

Hand calculations (all by hand — the docstring arithmetic is the check):

ELASTIC, square 2×2 m, q = 100 kPa, E_s = 20 MPa, ν = 0.3 (centre):
    R = √(2²+2²) = 2.828 m
    corner bracket = 2·ln((2+2.828)/2) + 2·ln((2+2.828)/2) = 4·ln(2.4142) = 3.5255
    I_corner = 3.5255/(π·2) = 0.5611  (textbook corner value 0.56)
    I_centre = 2·I_corner(1×1) = 2·0.5611 = 1.1222  (textbook centre value 1.12)
    S_i = q·B·(1−ν²)/E_s·I = 100·2·(1−0.09)/20000·1.1222
        = 0.0091·1.1222 = 0.010212 m = 10.21 mm
    corner = 5.11 mm, average = 0.85·10.21 = 8.68 mm, rigid = 0.80·10.21 = 8.17 mm
    utilisation = 10.21/25 = 0.408 → ok

ELASTIC, strip B = 1.5 m, L = 20 m, q = 120 kPa, E_s = 25 MPa, ν = 0.35 (centre):
    R = √(20²+1.5²) = 20.056 m
    I_corner = [20·ln(21.556/20) + 1.5·ln(40.056/1.5)]/(π·1.5)
             = [20·0.07491 + 1.5·3.2846]/4.7124 = 6.4251/4.7124 = 1.3636
    I_centre = 2·I_corner(10×0.75) = 2·1.3636 = 2.7272
    S_i = 120·1.5·(1−0.1225)/25000·2.7272 = 0.006318·2.7272
        = 0.017231 m = 17.23 mm; utilisation = 17.23/25 = 0.689 → ok

SCHMERTMANN, square B = 2 m, q = 100 kPa, γ = 18 kN/m³, D_f = 1 m,
layers 0–2 m E = 10 MPa, 2–4 m E = 20 MPa (t = 0.1 yr → C2 = 1):
    z_p = B/2 = 1.0 m, z_inf = 2B = 4.0 m
    σ'_v0 = 18·1 = 18 kPa;  σ'_vp = 18·(1+1) = 36 kPa
    I_zp = 0.5 + 0.1·√(100/36) = 0.5 + 0.1667 = 0.6667
    C1 = 1 − 0.5·18/100 = 0.91 (above the 0.5 floor)
    I_z (1978 profile): 0.1 at z=0 → 0.6667 at z=1 → 0 at z=4.
    layer 1 (0–2 m): ∫I_z dz = ∫₀¹(0.1+0.5667z) dz + ∫₁²(0.6667−0.2222(z−1)) dz
                   = 0.3833 + 0.5556 = 0.9389 m → /10000 = 9.389e-5 m/kPa
    layer 2 (2–4 m): I_z falls 0.4444 → 0: ∫ = ½·0.4444·2 = 0.4444 m
                   → /20000 = 2.222e-5 m/kPa
    Σ = 1.1611e-4 m/kPa
    S_i = 0.91·1·100·1.1611e-4 = 0.010567 m = 10.57 mm
    utilisation = 10.57/25 = 0.423 → ok

SCHMERTMANN, strip B = 1.5 m, L = 20 m, q = 120 kPa, γ = 18, D_f = 1 m,
layers 0–3 m E = 12 MPa, 3–6 m E = 25 MPa (t = 0.1 yr):
    L/B = 13.3 → strip profile: z_p = B = 1.5 m, z_inf = 4B = 6.0 m
    σ'_v0 = 18 kPa;  σ'_vp = 18·(1+1.5) = 45 kPa
    I_zp = 0.5 + 0.1·√(120/45) = 0.5 + 0.1633 = 0.6633
    C1 = 1 − 0.5·18/120 = 0.925
    I_z (1978 profile): 0.2 at z=0 → 0.6633 at z=1.5 → 0 at z=6.
    layer 1 (0–3 m): ∫₀^1.5 = (0.2+0.6633)/2·1.5 = 0.6475; ∫_1.5³ = (0.6633+0.4422)/2·1.5
                   = 0.8291 → 1.4766 m → /12000 = 1.2305e-4 m/kPa
    layer 2 (3–6 m): I_z falls 0.4422 → 0: ∫ = ½·0.4422·3 = 0.6633 m
                   → /25000 = 2.6532e-5 m/kPa
    Σ = 1.4958e-4 m/kPa
    S_i = 0.925·1·120·1.4958e-4 = 0.016604 m = 16.60 mm

TOTAL, elastic square golden + supplied S_c = 45 mm (from geotech.consolidation):
    S = 10.21 + 45 = 55.21 mm; utilisation = 55.21/25 = 2.208 → ANOMALY

C1 FLOOR, Schmertmann square B = 2 m, q = 50 kPa, γ = 18, D_f = 5 m, E_s = 10 MPa:
    σ'_v0 = 90 kPa → C1_raw = 1 − 0.5·90/50 = 0.10 → clamped to 0.5
    σ'_vp = 18·6 = 108 kPa; I_zp = 0.5 + 0.1·√(50/108) = 0.5680
    ∫I_z over 0–4 m (1978 profile, 0.1 at the base): ∫₀¹(0.1+0.468z) dz = 0.3340;
    I_z falls 0.5680 → 0 over 1–4 m: ½·0.5680·3 = 0.8520 → total 1.1860 m
    → /10000 = 1.1860e-4 m/kPa
    S_i = 0.5·1·50·1.1860e-4 = 0.002965 m = 2.97 mm
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

# The module self-registers on import; the import line in
# modules/geotechnical/__init__.py is pending (see the G1 wiring spec), so the
# test imports the module directly instead of relying on registry lazy-load.
from omniciv_compute.modules.geotechnical import settlement as _settlement  # noqa: F401

CITE = "BS 8004:2015, Code of practice for foundations"

EL_SQUARE = {"method": "elastic", "shape": "square", "q": 100.0,
             "B": 2.0, "E_s": 20.0, "nu": 0.3}
EL_STRIP = {"method": "elastic", "shape": "strip", "q": 120.0,
            "B": 1.5, "L": 20.0, "E_s": 25.0, "nu": 0.35}
SCH_SQUARE = {"method": "schmertmann", "shape": "square", "q": 100.0,
              "B": 2.0, "Df": 1.0, "gamma": 18.0,
              "layers": [{"thickness_m": 2.0, "E_MPa": 10.0},
                         {"thickness_m": 2.0, "E_MPa": 20.0}]}
SCH_STRIP = {"method": "schmertmann", "shape": "strip", "q": 120.0,
             "B": 1.5, "L": 20.0, "Df": 1.0, "gamma": 18.0,
             "layers": [{"thickness_m": 3.0, "E_MPa": 12.0},
                        {"thickness_m": 3.0, "E_MPa": 25.0}]}


def _result(inputs, citation=CITE):
    module = registry.get("geotech.settlement")
    assert module is not None, "geotech.settlement should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _check(out, name):
    c = next(c for c in out["checks"] if c["name"] == name)
    return c["passed"]


# ── Elastic: square footing, all four positions ───────────────────────────────

def test_elastic_square_centre_matches_hand_calc():
    out = _result({**EL_SQUARE, "position": "centre"})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["I_factor"], 1.1222, abs_tol=0.001)
    assert math.isclose(vals["S_i_mm"], 10.21, abs_tol=0.05)
    assert math.isclose(vals["S_total_mm"], 10.21, abs_tol=0.05)
    assert math.isclose(vals["utilisation"], 0.408, abs_tol=0.005)
    assert _check(out, "settlement_within_allowable")
    # The influence-factor step carries the Boussinesq corner formula.
    factor_step = next(s for s in out["steps"] if s["label"].startswith("Influence factor"))
    assert math.isclose(factor_step["value"], 1.1222, abs_tol=0.001)
    assert "S_c" not in vals  # no consolidation supplied → no S_c result


def test_elastic_square_positions():
    assert math.isclose(_vals(_result({**EL_SQUARE, "position": "corner"}))["S_i_mm"], 5.11, abs_tol=0.05)
    assert math.isclose(_vals(_result({**EL_SQUARE, "position": "average"}))["S_i_mm"], 8.68, abs_tol=0.05)
    assert math.isclose(_vals(_result({**EL_SQUARE, "position": "rigid"}))["S_i_mm"], 8.17, abs_tol=0.05)


def test_elastic_strip_centre_matches_hand_calc():
    out = _result({**EL_STRIP, "position": "centre"})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["I_factor"], 2.7272, abs_tol=0.001)
    assert math.isclose(vals["S_i_mm"], 17.23, abs_tol=0.05)
    assert math.isclose(vals["utilisation"], 0.689, abs_tol=0.005)


def test_elastic_circular_uses_equal_area_square():
    # A 2 m diameter circle ≈ the 1.772 m equal-area square: S scales with B.
    out = _result({"method": "elastic", "shape": "circular", "q": 100.0,
                   "B": 2.0, "E_s": 20.0, "nu": 0.3, "position": "centre"})
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["S_i_mm"], 10.21 * math.sqrt(math.pi / 4.0), abs_tol=0.05)
    assert any("equal-area square" in a for a in out["assumptions"])


# ── Schmertmann: square and strip on layered sand ─────────────────────────────

def test_schmertmann_square_matches_hand_calc():
    out = _result(SCH_SQUARE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["I_zp"], 0.6667, abs_tol=0.001)
    assert math.isclose(vals["C1"], 0.91, abs_tol=0.002)
    assert math.isclose(vals["C2"], 1.0, abs_tol=0.001)
    assert math.isclose(vals["z_inf_m"], 4.0, abs_tol=0.01)
    assert math.isclose(vals["sum_Iz_E_dz"], 0.000116, abs_tol=1e-6)
    assert math.isclose(vals["S_i_mm"], 10.57, abs_tol=0.05)
    assert math.isclose(vals["utilisation"], 0.423, abs_tol=0.005)
    # Both layer integrals are shown as steps.
    layer_steps = [s for s in out["steps"] if s["label"].startswith("Strain-influence integral")]
    assert len(layer_steps) == 2
    assert math.isclose(layer_steps[0]["value"], 9.389e-5, abs_tol=1e-6)
    assert math.isclose(layer_steps[1]["value"], 2.222e-5, abs_tol=1e-6)


def test_schmertmann_1978_profile_starts_at_the_base():
    """Audit S10: the 1978 profile starts at I_z = 0.1 (square/circular) or
    0.2 (strip) at the base — the superseded 1970 triangle started at zero."""
    square = _result(SCH_SQUARE)["plots"][0]
    assert square["iz_points"][0] == {"z_m": 0.0, "iz": 0.1}
    strip = _result(SCH_STRIP)["plots"][0]
    assert strip["iz_points"][0] == {"z_m": 0.0, "iz": 0.2}
    izp_step = next(s for s in _result(SCH_SQUARE)["steps"]
                    if s["label"].startswith("Peak strain-influence factor"))
    assert "1978 profile" in izp_step["note"] and "0.10 at the base" in izp_step["note"]


def test_schmertmann_audit_cases():
    """Audit S10 hand calcs: B=2, Df=1, γ=18, Δp=100, Es=20 MPa homogeneous,
    t=1 yr → 7.55 mm (square) and 14.98 mm (strip); the 1970 triangle gave
    7.28 and 13.89 mm."""
    square = _result({"method": "schmertmann", "shape": "square", "q": 100.0,
                      "B": 2.0, "Df": 1.0, "gamma": 18.0, "E_s": 20.0, "t_years": 1.0})
    assert math.isclose(_vals(square)["S_i_mm"], 7.55, abs_tol=0.05)
    strip = _result({"method": "schmertmann", "shape": "strip", "q": 100.0,
                     "B": 2.0, "L": 20.0, "Df": 1.0, "gamma": 18.0, "E_s": 20.0,
                     "t_years": 1.0})
    assert math.isclose(_vals(strip)["S_i_mm"], 14.98, abs_tol=0.05)


def test_schmertmann_strip_matches_hand_calc():
    out = _result(SCH_STRIP)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["I_zp"], 0.6633, abs_tol=0.001)
    assert math.isclose(vals["C1"], 0.925, abs_tol=0.002)
    assert math.isclose(vals["z_inf_m"], 6.0, abs_tol=0.01)
    assert math.isclose(vals["sum_Iz_E_dz"], 0.000150, abs_tol=1e-6)
    assert math.isclose(vals["S_i_mm"], 16.60, abs_tol=0.05)


def test_schmertmann_homogeneous_and_layer_extension():
    # Homogeneous E_s = 10 MPa to the full 4 m influence depth.
    out = _result({"method": "schmertmann", "shape": "square", "q": 100.0,
                   "B": 2.0, "Df": 1.0, "gamma": 18.0, "E_s": 10.0})
    assert math.isclose(_vals(out)["S_i_mm"], 12.59, abs_tol=0.05)
    # A 2 m stack over a 4 m influence zone: the deepest E_s is extended,
    # and the assumption says so — the answer equals the homogeneous one.
    out2 = _result({"method": "schmertmann", "shape": "square", "q": 100.0,
                    "B": 2.0, "Df": 1.0, "gamma": 18.0,
                    "layers": [{"thickness_m": 2.0, "E_MPa": 10.0}]})
    assert math.isclose(_vals(out2)["S_i_mm"], 12.59, abs_tol=0.05)
    assert any("extended" in a for a in out2["assumptions"])


def test_schmertmann_c1_floor_and_creep():
    # Deep founding + small pressure: C1_raw = 0.10 → floored at 0.5, stated.
    out = _result({"method": "schmertmann", "shape": "square", "q": 50.0,
                   "B": 2.0, "Df": 5.0, "gamma": 18.0, "E_s": 10.0})
    vals = _vals(out)
    assert math.isclose(vals["C1"], 0.5, abs_tol=0.001)
    assert math.isclose(vals["S_i_mm"], 2.97, abs_tol=0.05)
    c1_step = next(s for s in out["steps"] if s["label"].startswith("Embedment correction"))
    assert "0.5" in c1_step["substituted"]
    # Ten years of creep: C2 = 1 + 0.2·log10(10/0.1) = 1.4 → 40% more settlement.
    out10 = _result({**SCH_SQUARE, "t_years": 10.0})
    assert math.isclose(_vals(out10)["C2"], 1.4, abs_tol=0.001)
    assert math.isclose(_vals(out10)["S_i_mm"], 10.57 * 1.4, abs_tol=0.05)


# ── Total settlement & the allowable: anomaly, never a silent pass ────────────

def test_total_settlement_exceeding_allowable_is_anomaly():
    out = _result({**EL_SQUARE, "position": "centre", "Sc_mm": 45.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["S_i_mm"], 10.21, abs_tol=0.05)
    assert math.isclose(vals["S_c_mm"], 45.0, abs_tol=0.01)
    assert math.isclose(vals["S_total_mm"], 55.21, abs_tol=0.05)
    assert math.isclose(vals["utilisation"], 2.208, abs_tol=0.005)
    assert not _check(out, "settlement_within_allowable")
    # The numbers are still all there — an anomaly reports, it does not hide.
    assert len(out["steps"]) >= 3


def test_soft_soil_immediate_settlement_alone_exceeds_allowable():
    out = _result({**EL_SQUARE, "E_s": 5.0, "position": "centre"})
    assert out["status"] == "anomaly"
    assert math.isclose(_vals(out)["S_i_mm"], 40.85, abs_tol=0.05)
    assert not _check(out, "settlement_within_allowable")


def test_custom_allowable_is_respected():
    # The same soft-soil footing passes a 50 mm project limit.
    out = _result({**EL_SQUARE, "E_s": 5.0, "S_allow_mm": 50.0})
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["utilisation"], 40.85 / 50.0, abs_tol=0.005)


# ── Reproducibility, registry contract, refusals ──────────────────────────────

def test_reproducible_and_registered():
    a = _result(EL_SQUARE)
    b = _result(EL_SQUARE)
    assert a == b
    module = registry.get("geotech.settlement")
    assert module.version == "0.1.0"
    assert module.domain == "geotechnical"
    assert module.output_keys == ["S_i_mm", "S_c_mm", "S_total_mm", "utilisation",
                                  "I_factor", "I_zp", "C1", "C2", "z_inf_m", "sum_Iz_E_dz"]
    assert all(r["key"] in module.output_keys for r in a["results"])
    assert a["provenance"]["module_key"] == "geotech.settlement"
    assert a["provenance"]["module_version"] == "0.1.0"
    assert len(a["plots"]) == 1 and a["plots"][0]["kind"] == "settlement_profile"


def test_ill_posed_inputs_are_refused():
    # The registry answers ill-posed inputs with status "validation_error"
    # (it does not raise) — the run returns no numbers at all.
    for bad in (
        {**EL_SQUARE, "q": 0.0},  # no pressure, no settlement
        {"method": "elastic", "shape": "square", "q": 100.0, "B": 2.0},  # no E_s
        {"method": "elastic", "shape": "rectangular", "q": 100.0,
         "B": 2.0, "E_s": 20.0},  # rectangular needs L
        {"method": "schmertmann", "shape": "square", "q": 100.0,
         "B": 2.0, "Df": 1.0, "E_s": 10.0},  # Schmertmann needs γ
        {**EL_SQUARE, "nu": 0.5},  # ν must be < 0.5
        {**EL_SQUARE, "S_allow_mm": 0.0},  # an allowable of zero is meaningless
    ):
        out = _result(bad)
        assert out["status"] == "validation_error", bad
        assert out["errors"]


# ── Plot ────────────────────────────────────────────────────────────────────

def test_plot_elastic_is_the_footing_over_one_layer():
    out = _result({**EL_SQUARE, "position": "centre"})
    p = out["plots"][0]
    assert p["kind"] == "settlement_profile" and p["method"] == "elastic"
    assert p["B"] == 2.0 and p["L"] == 2.0 and p["q"] == 100.0
    assert p["I_factor"] == 1.1222 and p["S_i_mm"] == 10.21
    assert p["S_total_mm"] == 10.21 and p["S_allow_mm"] == 25.0
    assert p["utilisation"] == 0.408
    assert p["layers"] == [{"top_m": 0.0, "bottom_m": 4.0, "E_MPa": 20.0}]
    assert p["iz_points"] is None and p["izp"] is None


def test_plot_schmertmann_carries_the_iz_triangle_and_layers():
    out = _result(SCH_SQUARE)
    p = out["plots"][0]
    assert p["kind"] == "settlement_profile" and p["method"] == "schmertmann"
    assert p["Df"] == 1.0 and p["S_i_mm"] == 10.57
    assert p["layers"] == [{"top_m": 0.0, "bottom_m": 2.0, "E_MPa": 10.0},
                           {"top_m": 2.0, "bottom_m": 4.0, "E_MPa": 20.0}]
    assert p["izp"] == 0.6667 and p["zp_m"] == 1.0 and p["zinf_m"] == 4.0
    assert len(p["iz_points"]) == 13
    assert p["iz_points"][0] == {"z_m": 0.0, "iz": 0.1}  # 1978 profile: 0.1 at the base
    assert p["iz_points"][3] == {"z_m": 1.0, "iz": 0.6667}  # the peak, at z_p
    assert p["iz_points"][-1] == {"z_m": 4.0, "iz": 0.0}


def test_plot_total_carries_the_consolidation_and_the_exceedance():
    out = _result({**EL_SQUARE, "position": "centre", "Sc_mm": 45.0})
    p = out["plots"][0]
    assert p["S_i_mm"] == 10.21 and p["S_c_mm"] == 45.0
    assert p["S_total_mm"] == 55.21 and p["utilisation"] == 2.208
