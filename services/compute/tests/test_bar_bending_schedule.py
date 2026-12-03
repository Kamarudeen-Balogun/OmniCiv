"""Golden tests for general.bar_bending_schedule.

Hand calculation — a small beam/stirrup set (w = d²/162 kg/m):
* B1: 4 No. Y16 straight, segments [6000] mm → L_c = 6000 mm = 6.000 m;
  w = 16²/162 = 1.5802 kg/m; per bar 1.5802 × 6 = 9.481 kg; mark 37.926 kg.
* B2: 2 No. Y12 straight, segments [6000] mm → L_c = 6.000 m;
  w = 12²/162 = 0.8889 kg/m; per bar 5.333 kg; mark 10.667 kg.
* S1: 20 No. Y8 stirrups, segments [300, 500, 300, 500] mm + 160 mm hook
  allowance → L_c = 1760 mm = 1.760 m; w = 8²/162 = 0.3951 kg/m;
  per bar 0.695 kg; mark 13.906 kg.
* Totals: 26 bars, 71.200 m of bar, net weight 62.499 kg
  (37.926 + 10.667 + 13.906); with 5% wastage 65.624 kg.
"""
from __future__ import annotations

import math

from omniciv_compute.modules.general import bar_bending_schedule  # noqa: F401  self-registers
from omniciv_compute.core import registry

GOLDEN = {
    "bars": [
        {"mark": "B1", "diameter_mm": 16.0, "shape_code": "00", "segments_mm": [6000.0], "count": 4},
        {"mark": "B2", "diameter_mm": 12.0, "shape_code": "00", "segments_mm": [6000.0], "count": 2},
        {"mark": "S1", "diameter_mm": 8.0, "shape_code": "51", "segments_mm": [300.0, 500.0, 300.0, 500.0], "hook_allowance_mm": 160.0, "count": 20},
    ],
    "waste_pct": 5.0,
}


def _result(inputs, citation="BS 8666"):
    module = registry.get("general.bar_bending_schedule")
    assert module is not None, "general.bar_bending_schedule should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_golden_matches_hand_calc():
    out = _result(GOLDEN)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["total_weight_kg"], 62.499, abs_tol=0.01)
    assert math.isclose(vals["total_weight_with_waste_kg"], 65.624, abs_tol=0.01)
    assert math.isclose(vals["total_length_m"], 71.2, abs_tol=0.01)
    assert vals["total_bars"] == 26
    assert vals["marks_count"] == 3
    assert [r["key"] for r in out["results"]] == registry.get("general.bar_bending_schedule").output_keys
    # Per-mark steps carry the hand values.
    b1 = next(s for s in out["steps"] if s["label"].startswith("Mark B1"))
    assert math.isclose(b1["value"], 37.926, abs_tol=0.01)
    s1 = next(s for s in out["steps"] if s["label"].startswith("Mark S1"))
    assert math.isclose(s1["value"], 13.906, abs_tol=0.01)
    # The schedule table is in the parameters, one row per mark.
    marks = [p for p in out["parameters"] if p["symbol"] in ("B1", "B2", "S1")]
    assert len(marks) == 3
    assert math.isclose(float(marks[0]["value"]), 37.926, abs_tol=0.01)
    # Schedule plot: the diagram carries the run's own rows — segments are
    # the geometry, drawn end to end; 2D only (a developed length has no
    # 3D geometry).
    assert len(out["plots"]) == 1 and out["plots"][0]["kind"] == "bbs_schedule"
    plot = out["plots"][0]
    assert len(plot["rows"]) == 3
    assert plot["rows"][0]["segments_mm"] == [6000.0]
    assert plot["rows"][2]["segments_mm"] == [300.0, 500.0, 300.0, 500.0]
    assert plot["rows"][2]["hook_allowance_mm"] == 160.0
    assert plot["rows"][2]["cutting_length_mm"] == 1760.0
    assert plot["total_weight_kg"] == 62.499


def test_no_waste_total_is_net():
    out = _result({**GOLDEN, "waste_pct": 0.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["total_weight_with_waste_kg"], vals["total_weight_kg"], abs_tol=1e-9)
    assert any("no wastage" in lim for lim in out["limitations"])


def test_shape_code_is_label_only():
    # The same bars without shape codes give identical weights — the code
    # never drives the geometry.
    bare = {"bars": [{**b, "shape_code": None} for b in GOLDEN["bars"]], "waste_pct": 5.0}
    out = _result(bare)
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["total_weight_kg"], 62.499, abs_tol=0.01)


def test_invalid_inputs_are_refused():
    module = registry.get("general.bar_bending_schedule")
    # Zero bars in a mark: schema validation, never a fabricated schedule.
    bad = module.run({"bars": [{"mark": "B1", "diameter_mm": 16.0, "segments_mm": [6000.0], "count": 0}]})
    assert bad["status"] == "validation_error"
    # A negative segment length is refused the same way.
    bad2 = module.run({"bars": [{"mark": "B1", "diameter_mm": 16.0, "segments_mm": [-100.0], "count": 1}]})
    assert bad2["status"] == "validation_error"
