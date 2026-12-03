"""Golden tests for struct.steel_column (BS 5950-1:2000 §4.7 / Annex C).

One scenario, worked by hand — a UC 254×254×73 in S275, effective
length 4,000 mm about both axes, strut curves b (x–x) / c (y–y)
(Table 23, rolled H, flange ≤ 40 mm), carrying F_c = 1,400 kN:

    A_g = 9,320 mm²;  r_x = 110.7 mm;  r_y = 64.8 mm;  p_y = 275 MPa
    λ_x = 4,000/110.7 = 36.13;  λ_y = 4,000/64.8 = 61.73
    λ_0 = 0.2·√(π²·205,000/275) = 0.2·√7357.34 = 17.15
    x–x (curve b, a = 3.5):
      η = 3.5·(36.13 − 17.15)/1000 = 0.0664
      p_E = π²·205,000/36.13² = 1,549.6 MPa
      Φ = (275 + 1.0664·1,549.6)/2 = 963.8 MPa
      p_c = 1,549.6·275/(963.8 + √(963.8² − 1,549.6·275)) = 254.7 MPa
    y–y (curve c, a = 5.5):
      η = 5.5·(61.73 − 17.15)/1000 = 0.2452
      p_E = π²·205,000/61.73² = 531.0 MPa
      Φ = (275 + 1.2452·531.0)/2 = 468.1 MPa
      p_c = 531.0·275/(468.1 + √(468.1² − 531.0·275)) = 197.8 MPa
    governing: y–y at p_c = 197.8 MPa
    P_c = 9,320·197.8/1000 = 1,843.0 kN
    utilisation = 1,400/1,843.0 = 0.760 — OK
    flange: b = (254 − 8.6)/2 = 122.7 mm, T = 14.2 mm → b/T = 8.64;
      ε = √(275/275) = 1.0; rolled limits 9/10/15 → plastic (class 1)
    web (mid-depth row): d = 254.1 − 2·(14.2 + 12.7) = 200.3 mm,
      t = 8.6 mm → d/t = 23.29 ≤ 80ε → plastic (class 1)

The Perry–Robertson formula itself is cross-checked against the
published BS 5950 worked example (λ = 50.633, p_y = 265, curve c):
λ_0 = 17.69, η = 0.1812, p_E = 808.4 MPa, Φ = 610.0 MPa,
p_c = 212.7 MPa — reproduced by the same code path.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry
from omniciv_compute.modules.structural import steel_column  # noqa: F401  self-registers struct.steel_column


def _result(inputs, citation="BS 5950-1:2000, §4.7"):
    module = registry.get("struct.steel_column")
    assert module is not None, "struct.steel_column should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


BASE = {
    "Ag": 9320.0, "r_x": 110.7, "r_y": 64.8, "L_ex": 4000.0, "L_ey": 4000.0,
    "py": 275.0, "curve_x": "b", "curve_y": "c", "axial_load": 1400.0,
    "b_outstand": 122.7, "T": 14.2, "web_d": 200.3, "web_t": 8.6,
}


def test_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["P_c"], 1843.0, abs_tol=1.0)
    assert math.isclose(vals["p_c"], 197.8, abs_tol=0.5)
    assert math.isclose(vals["lambda"], 61.73, abs_tol=0.05)
    assert math.isclose(vals["lambda_x"], 36.13, abs_tol=0.05)
    assert math.isclose(vals["lambda_y"], 61.73, abs_tol=0.05)
    assert math.isclose(vals["utilisation"], 0.760, abs_tol=0.002)
    assert [r["key"] for r in out["results"]] == registry.get("struct.steel_column").output_keys
    x_step = next(s for s in out["steps"] if "x–x axis" in s["label"])
    assert math.isclose(x_step["value"], 254.7, abs_tol=0.5)
    y_step = next(s for s in out["steps"] if "y–y axis" in s["label"])
    assert math.isclose(y_step["value"], 197.8, abs_tol=0.5)
    assert all("BS 5950-1" in s["citation"] for s in out["steps"])
    assert len(out["plots"]) == 1 and out["plots"][0]["kind"] == "steel_column"
    # Suitability signals: P_c and the utilisation are results; the
    # governing axis is named in the p_c parameter.
    pc_param = next(p for p in out["parameters"] if p["symbol"] == "p_c")
    assert "y–y" in pc_param["name"]
    flange_param = next(p for p in out["parameters"] if p["symbol"] == "flange")
    assert flange_param["value"] == "plastic (class 1)"


def test_checks_pass():
    out = _result(BASE)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["flange_not_slender"] is True
    assert checks["member_adequate"] is True


def test_failing_load_is_anomaly():
    # F_c = 2,000 kN exceeds P_c = 1,843.0 kN — utilisation 1.085 > 1.
    out = _result({**BASE, "axial_load": 2000.0})
    assert out["status"] == "anomaly"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["member_adequate"] is False


def test_perry_formula_matches_published_example():
    # The published BS 5950 worked example: λ = 50.633, p_y = 265 MPa,
    # curve c, E = 210,000 MPa → p_c = 212.7 MPa. (The example uses
    # E = 210,000; this module defaults to the BS 5950 value 205,000,
    # so E is supplied here to reproduce the example exactly.)
    out = _result({
        "Ag": 10000.0, "r_x": 79.0, "r_y": 79.0, "L_ex": 4000.0, "L_ey": 4000.0,
        "py": 265.0, "E": 210000.0, "curve_x": "c", "curve_y": "c",
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["lambda"], 50.63, abs_tol=0.05)
    assert math.isclose(vals["p_c"], 212.7, abs_tol=0.5)
    assert math.isclose(vals["P_c"], 2127.0, abs_tol=5.0)


def test_slender_flange_is_anomaly():
    # A thin-flanged section: b/T = 122.7/7.0 = 17.53 > 15ε — slender.
    out = _result({**BASE, "T": 7.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("slender" in lim for lim in out["limitations"])


def test_no_classification_without_dimensions():
    # Without flange/web dimensions the resistance still computes; the
    # classification steps are simply absent and the limitation says the
    # Table 23 curve must be confirmed.
    bare = {k: v for k, v in BASE.items() if k not in ("b_outstand", "T", "web_d", "web_t")}
    out = _result(bare)
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["P_c"], 1843.0, abs_tol=1.0)
    assert not any("classification" in s["label"].lower() for s in out["steps"])


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) >= 5, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.steel_column"
    assert out["provenance"]["module_version"] == "0.1.0"


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


# ── Plots ───────────────────────────────────────────────────────────────────

def test_plot_column_elevation():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    plot = out["plots"][0]
    assert plot["kind"] == "steel_column"
    assert plot["height_mm"] == 4000.0
    assert plot["L_ex"] == 4000.0 and plot["L_ey"] == 4000.0
    assert plot["lambda_x"] == 36.13 and plot["lambda_y"] == 61.73
    assert plot["governing_axis"] == "y"
    assert plot["P_c"] == 1843.0
    assert plot["axial_load"] == 1400.0 and plot["utilisation"] == 0.76
    # I-section outline from the classification dims: bf = 2*122.7 + 8.6,
    # D = 200.3 + 2*14.2.
    assert plot["bf"] == 254.0 and plot["D"] == 228.7
    assert plot["tf"] == 14.2 and plot["tw"] == 8.6


def test_plot_column_without_section_dims():
    out = _result({k: v for k, v in BASE.items()
                   if k not in ("b_outstand", "T", "web_d", "web_t")})
    plot = out["plots"][0]
    assert plot["kind"] == "steel_column"
    assert plot["bf"] is None and plot["D"] is None
    assert plot["height_mm"] == 4000.0 and plot["governing_axis"] == "y"
