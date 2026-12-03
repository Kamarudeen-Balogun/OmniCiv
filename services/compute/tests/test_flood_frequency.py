"""Golden tests for hyd.flood_frequency (Gumbel 100-year flood by the
method of moments, Chow, Maidment & Mays, *Applied Hydrology*).

The worked record — the same annual-maxima record as the hydrology
course's hand example — all by hand:

    β    = 12 × √6/π = 12 × 0.7797 = 9.36 m³/s
    u    = 45 − 0.5772 × 9.36 = 39.60 m³/s
    y100 = −ln(−ln(0.99)) = 4.60
    Q100 = 39.60 + 9.36 × 4.60 = 82.6 m³/s (unrounded chain:
           39.5995 + 9.3564 × 4.6001 = 82.64 → 82.6)

Against the hand example: identical numbers — the engine reproduces the
hand-verified calculation exactly.
"""
from __future__ import annotations

import math

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "mean": 45.0,
    "std_dev": 12.0,
    "return_period": 100.0,
    "n_years": 20,
}

CITATION = "Chow — Applied Hydrology"


def _result(inputs, citation=CITATION):
    module = registry.get("hyd.flood_frequency")
    assert module is not None, "hyd.flood_frequency should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_record_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["beta"] == 9.36
    assert vals["gumbel_location"] == 39.6
    assert vals["y_T"] == 4.6
    assert vals["Q_T"] == 82.6
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("hyd.flood_frequency").output_keys
    # Every step cites Chow — Applied Hydrology — never a clause number.
    assert all("Chow — Applied Hydrology" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["exceeds_mean"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 4, "scale, location, variate, quantile"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "hyd.flood_frequency"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert "9.36" in out["steps"][0]["substituted"]
    assert "39.6" in out["steps"][1]["substituted"]
    assert "4.6" in out["steps"][2]["substituted"]
    assert "82.6" in out["steps"][3]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_ten_year_flood():
    """T = 10 years: y = 2.25, Q10 = 39.5995 + 9.3564 × 2.2504 =
    60.7 m³/s — still above the mean, as a 10-year event must be."""
    out = _result({**BASE, "return_period": 10.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["y_T"] == 2.25
    assert math.isclose(vals["Q_T"], 60.7, abs_tol=0.05)


def test_fifty_year_flood():
    """T = 50 years: y = 3.90, Q50 = 39.5995 + 9.3564 × 3.9019 =
    76.1 m³/s."""
    out = _result({**BASE, "return_period": 50.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["y_T"] == 3.9
    assert math.isclose(vals["Q_T"], 76.1, abs_tol=0.05)


def test_short_record_is_a_limitation_not_a_failure():
    """20 years of record for a 100-year estimate: the result stands
    (82.6 m³/s) but carries the short-record limitation. A 50-year
    record for the same estimate carries no such limitation."""
    out = _result(BASE)
    assert out["status"] == "ok"
    assert any("only 20 years of record" in lim for lim in out["limitations"])
    out_long = _result({**BASE, "n_years": 50})
    assert out_long["status"] == "ok"
    assert not any("years of record" in lim for lim in out_long["limitations"])
    assert _vals(out_long)["Q_T"] == 82.6


def test_rejects_invalid_inputs():
    module = registry.get("hyd.flood_frequency")
    assert module is not None
    # T = 1 makes the variate −ln(−ln(0)) — undefined.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "return_period": 1.0})
    # Zero spread means no distribution to fit.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "std_dev": 0.0})
    # A one-year record has no standard deviation to speak of.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "n_years": 1})


# ── Plot: Gumbel frequency curve ─────────────────────────────────────────────

def test_plot_carries_frequency_curve():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "flood_frequency"
    assert p["return_period"] == 100.0 and p["Q_T"] == 82.6
    # Standard return periods, 2–500 years, each Q from the same
    # unrounded u + β·y(T) chain as the steps.
    Ts = [q["T"] for q in p["curve"]]
    assert Ts == [2.0, 5.0, 10.0, 25.0, 50.0, 100.0, 200.0, 500.0]
    assert p["curve"][0]["Q"] == 43.0
    assert p["curve"][5]["Q"] == 82.6
    assert p["curve"][-1]["Q"] == 97.7


def test_plot_includes_a_nonstandard_return_period():
    out = _result({**BASE, "return_period": 75.0})
    p = out["plots"][0]
    Ts = [q["T"] for q in p["curve"]]
    assert 75.0 in Ts and Ts == sorted(Ts)
