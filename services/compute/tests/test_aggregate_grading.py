"""Golden tests for mat.aggregate_grading (ASTM C136 / BS EN 933-1).

Fine-aggregate golden (by hand) — 1,000 g sample, retained masses:
    4.75 mm: 10 g, 2.36 mm: 60 g, 1.18 mm: 150 g, 0.600 mm: 280 g,
    0.300 mm: 280 g, 0.150 mm: 150 g, pan: 70 g

    total M = 10+60+150+280+280+150+70 = 1,000 g
    cumulative retained: 10, 70, 220, 500, 780, 930 g
    cumulative % retained: 1, 7, 22, 50, 78, 93 %
    percent passing: 99, 93, 78, 50, 22, 7 %
    FM = (1+7+22+50+78+93)/100 = 251/100 = 2.51
    (all six sieves are FM-series sieves; the pan never enters the sum)
    ASTM C33 fine-aggregate window 2.3–3.1 → 2.51 passes.

    Envelope (user-supplied): 4.75: 95–100, 2.36: 80–100, 1.18: 50–85,
    0.600: 25–60, 0.300: 10–30, 0.150: 2–10 → passing 99/93/78/50/22/7
    all inside; worst margin = min(99−95, 100−99, 93−80, 100−93, 78−50,
    85−78, 50−25, 60−50, 22−10, 30−22, 7−2, 10−7) = min(4, 1, 13, 7, 28,
    7, 25, 10, 12, 8, 5, 3) = 1.0 percentage point (at 4.75 mm, top side).

Refusal / anomaly cases: an empty sample (all masses zero) is an anomaly
with no results; an envelope breach at one sieve fails that sieve's check
and the overall envelope check while keeping the results; a stack with no
FM-series sieve reports no FM.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry
from omniciv_compute.modules.materials import aggregate_grading  # noqa: F401  self-registers

GOLDEN_SIEVES = [
    {"size_mm": 4.75, "mass_retained_g": 10.0},
    {"size_mm": 2.36, "mass_retained_g": 60.0},
    {"size_mm": 1.18, "mass_retained_g": 150.0},
    {"size_mm": 0.600, "mass_retained_g": 280.0},
    {"size_mm": 0.300, "mass_retained_g": 280.0},
    {"size_mm": 0.150, "mass_retained_g": 150.0},
]
GOLDEN_ENVELOPE = [
    {"size_mm": 4.75, "min_passing_pct": 95.0, "max_passing_pct": 100.0},
    {"size_mm": 2.36, "min_passing_pct": 80.0, "max_passing_pct": 100.0},
    {"size_mm": 1.18, "min_passing_pct": 50.0, "max_passing_pct": 85.0},
    {"size_mm": 0.600, "min_passing_pct": 25.0, "max_passing_pct": 60.0},
    {"size_mm": 0.300, "min_passing_pct": 10.0, "max_passing_pct": 30.0},
    {"size_mm": 0.150, "min_passing_pct": 2.0, "max_passing_pct": 10.0},
]


def _result(inputs, citation="ASTM C136"):
    module = registry.get("mat.aggregate_grading")
    assert module is not None, "mat.aggregate_grading should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _checks(out):
    return {c["name"]: c["passed"] for c in out["checks"]}


def test_fine_aggregate_golden_matches_hand_calc():
    out = _result(
        {
            "aggregate_type": "fine",
            "sieves": GOLDEN_SIEVES,
            "pan_mass_g": 70.0,
            "envelope": GOLDEN_ENVELOPE,
        }
    )
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["total_mass"], 1000.0, abs_tol=0.01)
    assert math.isclose(vals["FM"], 2.51, abs_tol=0.005)
    assert math.isclose(vals["envelope_margin"], 1.0, abs_tol=0.05)
    assert [r["key"] for r in out["results"]] == registry.get("mat.aggregate_grading").output_keys
    # Percent passing per sieve, in the parameters (coarse → fine).
    passing = next(p for p in out["parameters"] if p["symbol"] == "P")
    assert passing["value"] == "99.0, 93.0, 78.0, 50.0, 22.0, 7.0"
    # The FM step shows the sum that makes 2.51.
    fm_step = next(s for s in out["steps"] if s["label"] == "Fineness modulus")
    assert math.isclose(fm_step["value"], 2.51, abs_tol=0.005)
    assert "1.00 + 7.00 + 22.00 + 50.00 + 78.00 + 93.00" in fm_step["substituted"]
    # Every envelope sieve passes, and the FM sits in the ASTM C33 window.
    assert _checks(out)["envelope_within"] is True
    assert _checks(out)["fm_astm_c33"] is True
    # The grading curve carries the six points, ascending by size.
    plot = out["plots"][0]
    assert plot["kind"] == "grading_curve"
    assert [p["passing"] for p in plot["points"]] == [7.0, 22.0, 50.0, 78.0, 93.0, 99.0]


def test_envelope_breach_is_flagged_not_hidden():
    # Same sample, but the 0.300 mm band is tightened to 25–30%: passing
    # 22% is below the minimum, so that sieve and the overall check fail
    # while the results (FM 2.51 included) are still reported.
    envelope = [dict(b) for b in GOLDEN_ENVELOPE]
    envelope[4] = {"size_mm": 0.300, "min_passing_pct": 25.0, "max_passing_pct": 30.0}
    out = _result(
        {"aggregate_type": "fine", "sieves": GOLDEN_SIEVES, "pan_mass_g": 70.0, "envelope": envelope}
    )
    assert out["status"] == "anomaly"
    assert math.isclose(_vals(out)["FM"], 2.51, abs_tol=0.005)
    assert math.isclose(_vals(out)["envelope_margin"], -3.0, abs_tol=0.05)
    checks = _checks(out)
    assert checks["envelope_0.3mm"] is False
    assert checks["envelope_within"] is False
    assert checks["envelope_4.75mm"] is True


def test_empty_sample_is_anomaly_with_no_results():
    out = _result(
        {
            "aggregate_type": "fine",
            "sieves": [
                {"size_mm": 4.75, "mass_retained_g": 0.0},
                {"size_mm": 2.36, "mass_retained_g": 0.0},
            ],
            "pan_mass_g": 0.0,
        }
    )
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert _checks(out)["total_mass_positive"] is False


def test_no_fm_series_sieve_reports_no_fm():
    # A stack of non-series sieves (3.35, 1.00, 0.425 mm) still gives a
    # grading curve, but no FM — and says so in the limitations.
    out = _result(
        {
            "aggregate_type": "fine",
            "sieves": [
                {"size_mm": 3.35, "mass_retained_g": 100.0},
                {"size_mm": 1.00, "mass_retained_g": 400.0},
                {"size_mm": 0.425, "mass_retained_g": 500.0},
            ],
            "pan_mass_g": 0.0,
        }
    )
    assert out["status"] == "ok"
    assert _vals(out)["FM"] is None
    assert _vals(out)["total_mass"] == 1000.0
    assert any("fineness modulus not computed" in lim for lim in out["limitations"])


def test_coarse_aggregate_with_user_fm_range():
    # Coarse golden (by hand): retained 37.5: 0, 19.0: 150, 9.5: 350,
    # 4.75: 300, 2.36: 150, pan: 50 → total 1,000 g.
    # Cumulative % retained on the FM sieves present: 37.5: 0, 19.0: 15,
    # 9.5: 50, 4.75: 80, 2.36: 95 → FM = (0+15+50+80+95)/100 = 2.40.
    # (A coarse sample sieved only to 2.36 mm has a low FM — the FM is
    # only comparable across stacks that cover the same series.)
    # User-supplied FM range 2.0–3.0 passes; the ASTM C33 fine window
    # must NOT be applied to a coarse aggregate.
    out = _result(
        {
            "aggregate_type": "coarse",
            "sieves": [
                {"size_mm": 37.5, "mass_retained_g": 0.0},
                {"size_mm": 19.0, "mass_retained_g": 150.0},
                {"size_mm": 9.5, "mass_retained_g": 350.0},
                {"size_mm": 4.75, "mass_retained_g": 300.0},
                {"size_mm": 2.36, "mass_retained_g": 150.0},
            ],
            "pan_mass_g": 50.0,
            "fm_min": 2.0,
            "fm_max": 3.0,
        }
    )
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["FM"], 2.40, abs_tol=0.005)
    assert _checks(out)["fm_specified_range"] is True
    assert "fm_astm_c33" not in _checks(out)


def test_envelope_band_for_missing_sieve_is_ignored_and_stated():
    out = _result(
        {
            "aggregate_type": "fine",
            "sieves": GOLDEN_SIEVES,
            "pan_mass_g": 70.0,
            "envelope": [
                {"size_mm": 9.5, "min_passing_pct": 95.0, "max_passing_pct": 100.0},
                {"size_mm": 4.75, "min_passing_pct": 95.0, "max_passing_pct": 100.0},
            ],
        }
    )
    assert out["status"] == "ok"
    assert any("9.5 mm" in lim for lim in out["limitations"])
    assert math.isclose(_vals(out)["envelope_margin"], 1.0, abs_tol=0.05)
