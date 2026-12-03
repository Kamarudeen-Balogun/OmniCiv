"""Golden tests for env.water_filtration (rapid sand filtration sizing,
Ten States Standards practice).

The worked plant — the same 10,000 m³/day plant as the water-treatment
course's hand example — all by hand:

    Q_h = 10,000 ÷ 24 = 416.67 m³/h
    A = 416.67 ÷ 5 = 83.33 m²
    A_f = 83.33 ÷ 4 = 20.83 m² → rounded UP to 21 m² each
    A_prov = 4 × 21 = 84 m²
    v_actual = 416.67 ÷ 84 = 4.96 m/h (under the 5 m/h design rate)
    v_one_out = 416.67 ÷ (3 × 21) = 6.61 m/h — ABOVE the design rate:
      with one bed out for backwash the remaining three carry the whole
      flow faster. A limitation, not a failure.
    V_bw = 30 × (10/60) × 21 × 4 × 1 = 420 m³/day = 4.2% of production

Against the hand example: identical numbers — the engine reproduces the
hand-verified sizing exactly, and adds the one-out rate the hand example's
"one bed out" assumption glossed over.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

BASE = {
    "solve_for": "design",
    "flow_m3_day": 10000.0,
    "filtration_rate": 5.0,
    "n_beds": 4,
    "backwash_rate": 30.0,
    "backwash_duration_min": 10.0,
    "backwashes_per_day": 1.0,
}

CITATION = "Ten States Standards — Recommended Standards for Water Works"


def _result(inputs, citation=CITATION):
    module = registry.get("env.water_filtration")
    assert module is not None, "env.water_filtration should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_plant_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["Q_m3_h"], 416.67, abs_tol=0.01)
    assert math.isclose(vals["filter_area"], 83.33, abs_tol=0.01)
    assert vals["bed_area"] == 21
    assert math.isclose(vals["area_provided"], 84.0, abs_tol=0.01)
    assert math.isclose(vals["v_actual"], 4.96, abs_tol=0.01)
    assert math.isclose(vals["v_one_out"], 6.61, abs_tol=0.01)
    assert math.isclose(vals["backwash_m3_day"], 420.0, abs_tol=0.01)
    assert math.isclose(vals["backwash_pct"], 4.2, abs_tol=0.01)
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("env.water_filtration").output_keys
    # Every step cites Ten States Standards — never a clause number.
    assert all("Ten States Standards" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["actual_rate_under_design"] is True
    assert checks["area_positive"] is True
    # One bed out runs ABOVE the design rate — a limitation, not a failure.
    assert any("one bed out of service" in lim for lim in out["limitations"])
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 5, "flow, area, per-bed, actual rate, backwash"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "env.water_filtration"
    assert out["provenance"]["module_version"] == "0.1.0"
    # The rounded-up bed area is in the trace, not hidden.
    assert "21" in out["steps"][2]["substituted"]
    assert "4.96" in out["steps"][3]["substituted"]
    assert "420" in out["steps"][4]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_check_mode_verifies_given_beds():
    """Same beds as given (A_f = 21 m²): the check reproduces the design
    numbers — area provided 84 m², actual rate 4.96 m/h, backwash 420."""
    out = _result({**BASE, "solve_for": "check", "bed_area": 21.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["filter_area"], 83.33, abs_tol=0.01)
    assert vals["bed_area"] == 21.0
    assert math.isclose(vals["area_provided"], 84.0, abs_tol=0.01)
    assert math.isclose(vals["v_actual"], 4.96, abs_tol=0.01)
    assert math.isclose(vals["backwash_m3_day"], 420.0, abs_tol=0.01)
    # Check mode has its own step for the provided area.
    assert out["steps"][2]["formula_id"] == "filter-provided-area"


def test_check_mode_fails_undersized_beds_honestly():
    """Beds of 20 m² give only 80 m²: the actual rate is 5.21 m/h, above
    the 5 m/h design rate — anomaly WITH results, so the engineer can see
    how short the beds are."""
    out = _result({**BASE, "solve_for": "check", "bed_area": 20.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["area_provided"], 80.0, abs_tol=0.01)
    assert math.isclose(vals["v_actual"], 5.21, abs_tol=0.01)
    assert math.isclose(vals["backwash_m3_day"], 400.0, abs_tol=0.01)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["actual_rate_under_design"] is False


def test_smaller_plant_rounds_up_too():
    """Q = 5,000 m³/day: A = 41.67 m², A_f = 10.42 → 11 m², A_prov 44 m²,
    v_actual 4.73 m/h, V_bw 220 m³/day (4.4%)."""
    out = _result({**BASE, "flow_m3_day": 5000.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["filter_area"], 41.67, abs_tol=0.01)
    assert vals["bed_area"] == 11
    assert math.isclose(vals["v_actual"], 4.73, abs_tol=0.01)
    assert math.isclose(vals["backwash_m3_day"], 220.0, abs_tol=0.01)
    assert math.isclose(vals["backwash_pct"], 4.4, abs_tol=0.01)


def test_single_bed_has_no_one_out_rate():
    """n = 1: there is no bed left when the only bed is out, so no
    v_one_out result is emitted — and no limitation claims otherwise."""
    out = _result({**BASE, "n_beds": 1})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert "v_one_out" not in vals
    assert vals["bed_area"] == 84  # 83.33 rounded up, one bed
    assert not any("one bed out of service" in lim for lim in out["limitations"])


def test_rejects_invalid_inputs():
    module = registry.get("env.water_filtration")
    # Negative flow.
    bad = module.run({**BASE, "flow_m3_day": -100.0})
    assert bad["status"] == "validation_error"
    # Zero filtration rate.
    bad = module.run({**BASE, "filtration_rate": 0.0})
    assert bad["status"] == "validation_error"
    # Check mode without a bed area.
    bad = module.run({k: v for k, v in BASE.items() if k != "solve_for"} | {"solve_for": "check"})
    assert bad["status"] == "validation_error"
    # Design mode with a bed area supplied — the answer cannot also be an input.
    bad = module.run({**BASE, "bed_area": 21.0})
    assert bad["status"] == "validation_error"
    # Unknown mode.
    bad = module.run({**BASE, "solve_for": "size"})
    assert bad["status"] == "validation_error"


# ── Plot: filter-bed plan ─────────────────────────────────────────────────────

def test_plot_carries_filter_beds():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "filter_beds"
    assert p["n_beds"] == 4 and p["bed_area"] == 21
    assert p["bed_side_m"] == 4.58  # √21, the square-bed drawing side
    assert p["total_area"] == 83.33 and p["area_provided"] == 84
    assert p["v_actual"] == 4.96 and p["v_one_out"] == 6.61
    assert p["backwash_pct"] == 4.2


def test_plot_in_check_mode_and_single_bed():
    p = _result({**BASE, "solve_for": "check", "bed_area": 21.0})["plots"][0]
    assert p["kind"] == "filter_beds" and p["bed_area"] == 21.0
    p = _result({**BASE, "n_beds": 1})["plots"][0]
    assert p["n_beds"] == 1 and p["v_one_out"] is None
