"""Golden tests for mat.slump (BS EN 12350-2 test, BS EN 206 classes).

BS EN 206 slump classes (verified against the standard's table):
    S1 10–40 mm, S2 50–90 mm, S3 100–150 mm, S4 160–210 mm, S5 ≥ 220 mm.

Golden (by hand): measured slump 75 mm, true slump →
    reported = round(75/10)·10 = 80 mm → S2 (50–90 mm), class_no 2.
    Specified class S2 → met.

Rounding edge: measured 45 mm → reported 50 mm → S2; measured 5 mm →
reported 10 mm → S1 (the bottom of the table). A measured 3 mm slump
reports 0 mm and falls below S1 — BS EN 206 assigns no class, and the
run is an anomaly with the results kept. A shear or collapse slump is
refused outright (anomaly, no results): the test is repeated on a fresh
sample.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry
from omniciv_compute.modules.materials import slump  # noqa: F401  self-registers


def _result(inputs, citation="BS EN 206"):
    module = registry.get("mat.slump")
    assert module is not None, "mat.slump should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _checks(out):
    return {c["name"]: c["passed"] for c in out["checks"]}


def _class_param(out):
    return next(p for p in out["parameters"] if p["symbol"] == "S")["value"]


def test_golden_s2_matches_hand_calc():
    out = _result({"slump_mm": 75.0, "slump_type": "true", "specified_class": "S2"})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["slump_measured"], 75.0, abs_tol=0.01)
    assert math.isclose(vals["slump_reported"], 80.0, abs_tol=0.01)
    assert vals["class_no"] == 2
    assert [r["key"] for r in out["results"]] == registry.get("mat.slump").output_keys
    assert _class_param(out).startswith("S2")
    assert _checks(out)["class_assigned"] is True
    assert _checks(out)["specified_class_met"] is True
    # The class step carries the whole BS EN 206 table in its expression.
    c_step = next(s for s in out["steps"] if s["label"].startswith("Consistence class"))
    assert "S1" in c_step["expression"] and "S5" in c_step["expression"]


def test_each_class_boundary():
    cases = [
        (10.0, 1, "S1"),
        (40.0, 1, "S1"),
        (50.0, 2, "S2"),
        (90.0, 2, "S2"),
        (100.0, 3, "S3"),
        (150.0, 3, "S3"),
        (160.0, 4, "S4"),
        (210.0, 4, "S4"),
        (220.0, 5, "S5"),
        (260.0, 5, "S5"),
    ]
    for measured, class_no, label in cases:
        out = _result({"slump_mm": measured, "slump_type": "true"})
        assert out["status"] == "ok", f"{measured} mm should classify cleanly"
        assert _vals(out)["class_no"] == class_no, f"{measured} mm should be {label}"
        assert _class_param(out).startswith(label)


def test_rounding_to_nearest_10mm():
    # 45 mm reports as 50 mm → S2; 5 mm reports as 10 mm → S1.
    out = _result({"slump_mm": 45.0, "slump_type": "true"})
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["slump_reported"], 50.0, abs_tol=0.01)
    assert _vals(out)["class_no"] == 2
    out = _result({"slump_mm": 5.0, "slump_type": "true"})
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["slump_reported"], 10.0, abs_tol=0.01)
    assert _vals(out)["class_no"] == 1


def test_below_s1_has_no_class():
    # 3 mm reports as 0 mm — below the S1 range, so BS EN 206 assigns no
    # class. The run is an anomaly, but the slump itself is still reported.
    out = _result({"slump_mm": 3.0, "slump_type": "true"})
    assert out["status"] == "anomaly"
    assert math.isclose(_vals(out)["slump_reported"], 0.0, abs_tol=0.01)
    assert _vals(out)["class_no"] == 0
    assert _checks(out)["class_assigned"] is False
    assert _class_param(out).startswith("below S1")


def test_specified_class_not_met():
    # A 75 mm slump (S2) against a specified S3: the check fails, results kept.
    out = _result({"slump_mm": 75.0, "slump_type": "true", "specified_class": "S3"})
    assert out["status"] == "anomaly"
    assert _vals(out)["class_no"] == 2
    assert _checks(out)["specified_class_met"] is False


def test_shear_and_collapse_slump_refused():
    for slump_type in ("shear", "collapse"):
        out = _result({"slump_mm": 120.0, "slump_type": slump_type})
        assert out["status"] == "anomaly", f"{slump_type} slump should be refused"
        assert out["results"] == []
        assert _checks(out)["true_slump"] is False
        assert any("repeat the test" in lim for lim in out["limitations"])


def test_plot_class_scale():
    out = _result({"slump_mm": 75.0, "slump_type": "true", "specified_class": "S2"})
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["kind"] == "slump_test"
    assert plot["measured"] == 75.0 and plot["reported"] == 80.0
    assert plot["class_label"] == "S2" and plot["class_no"] == 2
    assert [c["label"] for c in plot["classes"]] == ["S1", "S2", "S3", "S4", "S5"]
    assert plot["classes"][1] == {"label": "S2", "lo": 50.0, "hi": 90.0,
                                  "desc": "medium workability — holds its shape in a trench, needs poker vibration"}
    assert plot["specified"] == "S2"


def test_plot_kept_below_s1_but_not_for_shear():
    below = _result({"slump_mm": 3.0, "slump_type": "true"})
    assert below["status"] == "anomaly"
    assert below["results"]
    (plot,) = below["plots"]
    assert plot["class_label"] == "below S1" and plot["class_no"] == 0
    shear = _result({"slump_mm": 75.0, "slump_type": "shear"})
    assert shear["status"] == "anomaly"
    assert shear["results"] == []
    assert shear["plots"] == []
