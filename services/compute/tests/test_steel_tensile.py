"""Golden tests for mat.steel_tensile (BS EN ISO 6892-1 / ASTM E8).

Round-bar golden (by hand) — 12 mm diameter bar, gauge length 60 mm:
    A = π·12²/4 = 113.097 mm²
    yield load P_y = 55 kN → f_y = 55,000/113.097 = 486.31 MPa
    max load P_max = 68 kN → f_u = 68,000/113.097 = 601.25 MPa
    f_u/f_y = 601.25/486.31 = 1.236
    final length L_u = 69 mm → A = (69−60)/60·100 = 15.00%
    elastic readings (load kN, extension mm): (10, 0.0265), (20, 0.0531),
    (30, 0.0796) — stresses 88.42, 176.84, 265.26 MPa; strains 0.000442,
    0.000885, 0.001327. Per-reading σ/ε: 200,195 / 199,818 / 199,943 MPa.
    Least squares through the origin, E = Σσε/Σε² = 199,925 MPa.

Refusal / anomaly cases: a maximum load below the yield load, and a final
length shorter than the gauge length, are anomalies with no results.
A flat coupon is reduced the same way (A = b·t). A coupon with no elastic
readings reports no modulus. Specification minima are checked only when
the user supplies them.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry
from omniciv_compute.modules.materials import steel_tensile  # noqa: F401  self-registers


def _result(inputs, citation="BS EN ISO 6892-1"):
    module = registry.get("mat.steel_tensile")
    assert module is not None, "mat.steel_tensile should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _checks(out):
    return {c["name"]: c["passed"] for c in out["checks"]}


GOLDEN = {
    "shape": "round",
    "diameter_mm": 12.0,
    "gauge_length_mm": 60.0,
    "yield_load_kN": 55.0,
    "max_load_kN": 68.0,
    "final_length_mm": 69.0,
    "elastic_readings": [
        {"load_kN": 10.0, "extension_mm": 0.0265},
        {"load_kN": 20.0, "extension_mm": 0.0531},
        {"load_kN": 30.0, "extension_mm": 0.0796},
    ],
}


def test_round_bar_golden_matches_hand_calc():
    out = _result(GOLDEN)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["area"], 113.10, abs_tol=0.01)
    assert math.isclose(vals["f_y"], 486.31, abs_tol=0.01)
    assert math.isclose(vals["f_u"], 601.25, abs_tol=0.01)
    assert math.isclose(vals["elongation"], 15.00, abs_tol=0.01)
    assert math.isclose(vals["E"], 199925.0, abs_tol=500.0)
    assert math.isclose(vals["fu_fy_ratio"], 1.236, abs_tol=0.001)
    assert [r["key"] for r in out["results"]] == registry.get("mat.steel_tensile").output_keys
    # The yield step shows the load-over-area reduction.
    y_step = next(s for s in out["steps"] if s["label"] == "Yield strength")
    assert math.isclose(y_step["value"], 486.31, abs_tol=0.01)
    # The modulus step shows each reading's own σ/ε beside the fit.
    e_step = next(s for s in out["steps"] if s["label"].startswith("Modulus of elasticity"))
    assert math.isclose(e_step["value"], 199925.0, abs_tol=500.0)


def test_flat_coupon_golden_matches_hand_calc():
    # Flat 20 × 5 mm, gauge length 80 mm (by hand):
    # A = 20·5 = 100.00 mm²; P_y = 40 kN → f_y = 400.00 MPa;
    # P_max = 52 kN → f_u = 520.00 MPa; L_u = 91 mm → A = 11/80·100 = 13.75%.
    out = _result(
        {
            "shape": "rectangular",
            "width_mm": 20.0,
            "thickness_mm": 5.0,
            "gauge_length_mm": 80.0,
            "yield_load_kN": 40.0,
            "max_load_kN": 52.0,
            "final_length_mm": 91.0,
        }
    )
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["area"], 100.0, abs_tol=0.01)
    assert math.isclose(vals["f_y"], 400.0, abs_tol=0.01)
    assert math.isclose(vals["f_u"], 520.0, abs_tol=0.01)
    assert math.isclose(vals["elongation"], 13.75, abs_tol=0.01)
    assert vals["E"] is None  # no elastic readings → no modulus
    assert math.isclose(vals["fu_fy_ratio"], 1.300, abs_tol=0.001)


def test_ultimate_below_yield_is_anomaly_with_no_results():
    out = _result({**GOLDEN, "max_load_kN": 50.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert _checks(out)["ultimate_above_yield"] is False
    assert any("below the yield load" in lim for lim in out["limitations"])


def test_final_length_shorter_than_gauge_is_anomaly():
    out = _result({**GOLDEN, "final_length_mm": 58.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert _checks(out)["elongation_nonnegative"] is False


def test_specification_minima_pass_and_fail():
    # The golden bar (486.31 / 601.25 MPa, 15.00%) passes minima of
    # 460 / 550 MPa and 12% — and fails a 500 MPa yield minimum.
    passing = _result({**GOLDEN, "min_yield_mpa": 460.0, "min_ultimate_mpa": 550.0, "min_elongation_pct": 12.0})
    assert passing["status"] == "ok"
    assert _checks(passing)["yield_spec"] is True
    assert _checks(passing)["ultimate_spec"] is True
    assert _checks(passing)["elongation_spec"] is True

    failing = _result({**GOLDEN, "min_yield_mpa": 500.0})
    assert failing["status"] == "anomaly"
    assert math.isclose(_vals(failing)["f_y"], 486.31, abs_tol=0.01)  # results kept
    assert _checks(failing)["yield_spec"] is False


def test_non_monotonic_elastic_readings_skip_modulus():
    # Extension falls while the load rises — not an elastic line, so the
    # modulus is withheld (with a limitation) while the strengths stand.
    out = _result(
        {
            **GOLDEN,
            "elastic_readings": [
                {"load_kN": 10.0, "extension_mm": 0.0265},
                {"load_kN": 20.0, "extension_mm": 0.0200},
            ],
        }
    )
    assert out["status"] == "ok"
    assert _vals(out)["E"] is None
    assert any("modulus not computed" in lim for lim in out["limitations"])
    assert math.isclose(_vals(out)["f_y"], 486.31, abs_tol=0.01)


def test_plot_coupon_and_elastic_points():
    out = _result(GOLDEN)
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["kind"] == "tensile_test"
    assert plot["shape"] == "round" and plot["diameter_mm"] == 12.0
    assert plot["gauge_length_mm"] == 60.0 and plot["final_length_mm"] == 69.0
    assert math.isclose(plot["f_y"], 486.31, abs_tol=0.05)
    assert math.isclose(plot["f_u"], 601.25, abs_tol=0.05)
    assert len(plot["elastic_points"]) == 3
    assert plot["elastic_points"][0] == {"sigma": 88.4, "eps": 0.000442}
    assert plot["E"] == 199925.0


def test_plot_without_readings_has_no_curve():
    out = _result({k: v for k, v in GOLDEN.items() if k != "elastic_readings"})
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["E"] is None and plot["elastic_points"] == []
