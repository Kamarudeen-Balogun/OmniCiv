"""Golden tests for general.earthwork_volumes.

Hand calculation — one 50 m segment, cut areas 12 / 16 (mid) / 18 m²,
fill areas 3 / 2.5 (mid) / 1 m²:
* End-area: cut 50 × (12 + 18)/2 = 750.00 m³; fill 50 × (3 + 1)/2 = 100.00 m³;
  net 650.00 m³ (net cut).
* Prismoidal: cut 50/6 × (12 + 4×16 + 18) = 50/6 × 94 = 783.33 m³;
  fill 50/6 × (3 + 4×2.5 + 1) = 50/6 × 14 = 116.67 m³; net 666.67 m³.
The prismoidal cut is larger here because the mid-section (16 m²) is
bigger than the mean of the ends (15 m²) — the end-area rule, which
assumes a linear variation, understates it.
"""
from __future__ import annotations

import math

from omniciv_compute.modules.general import earthwork_volumes  # noqa: F401  self-registers
from omniciv_compute.core import registry

GOLDEN = {
    "segments": [
        {
            "length_m": 50.0,
            "area1_cut_m2": 12.0,
            "area2_cut_m2": 18.0,
            "area_mid_cut_m2": 16.0,
            "area1_fill_m2": 3.0,
            "area2_fill_m2": 1.0,
            "area_mid_fill_m2": 2.5,
        }
    ]
}


def _result(inputs, citation="End-area / prismoidal rules"):
    module = registry.get("general.earthwork_volumes")
    assert module is not None, "general.earthwork_volumes should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_golden_matches_hand_calc():
    out = _result(GOLDEN)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["cut_end_area_m3"], 750.0, abs_tol=0.01)
    assert math.isclose(vals["fill_end_area_m3"], 100.0, abs_tol=0.01)
    assert math.isclose(vals["net_end_area_m3"], 650.0, abs_tol=0.01)
    assert math.isclose(vals["cut_prismoidal_m3"], 783.33, abs_tol=0.01)
    assert math.isclose(vals["fill_prismoidal_m3"], 116.67, abs_tol=0.01)
    assert math.isclose(vals["net_prismoidal_m3"], 666.67, abs_tol=0.01)
    assert [r["key"] for r in out["results"]] == registry.get("general.earthwork_volumes").output_keys


def test_two_segments_sum():
    # A second, identical segment doubles every total.
    out = _result({"segments": GOLDEN["segments"] * 2})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["cut_end_area_m3"], 1500.0, abs_tol=0.01)
    assert math.isclose(vals["cut_prismoidal_m3"], 1566.67, abs_tol=0.01)
    assert math.isclose(vals["net_end_area_m3"], 1300.0, abs_tol=0.01)


def test_no_mid_sections_is_anomaly_with_end_area_intact():
    # Without mid-section areas the prismoidal totals are partial (0) and
    # the run is flagged anomaly — but the end-area volumes still stand.
    seg = {k: v for k, v in GOLDEN["segments"][0].items() if "mid" not in k}
    out = _result({"segments": [seg]})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["cut_end_area_m3"], 750.0, abs_tol=0.01)
    assert math.isclose(vals["cut_prismoidal_m3"], 0.0, abs_tol=0.01)
    assert any("PARTIAL" in lim for lim in out["limitations"])


def test_invalid_inputs_are_refused():
    module = registry.get("general.earthwork_volumes")
    bad = module.run({"segments": [{**GOLDEN["segments"][0], "length_m": 0.0}]})
    assert bad["status"] == "validation_error"
    bad2 = module.run({"segments": [{**GOLDEN["segments"][0], "area1_cut_m2": -1.0}]})
    assert bad2["status"] == "validation_error"


def test_plot_segment_rows():
    out = _result(GOLDEN)
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["kind"] == "earthwork_volumes"
    assert plot["segments"] == [{"index": 1, "length_m": 50.0, "cut_ea": 750.0, "fill_ea": 100.0,
                                 "cut_pr": 783.33, "fill_pr": 116.67}]
    assert plot["cut_ea"] == 750.0 and plot["cut_pr"] == 783.33
    assert plot["prismoidal_partial"] is False


def test_plot_partial_without_mid_sections():
    seg = {k: v for k, v in GOLDEN["segments"][0].items() if "mid" not in k}
    out = _result({"segments": [seg]})
    assert out["status"] == "anomaly"
    (plot,) = out["plots"]
    assert plot["segments"][0]["cut_pr"] is None and plot["segments"][0]["fill_pr"] is None
    assert plot["cut_pr"] == 0.0 and plot["prismoidal_partial"] is True
