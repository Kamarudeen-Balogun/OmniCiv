"""Golden tests for env.water_disinfection (chlorination — dose, contact
time and the CT rule, USEPA Surface Water Treatment Rules CT tables as the
source of the GIVEN required CT).

The worked plant — the same 10,000 m³/day plant as the water-treatment
course's hand example — all by hand:

    D = 1.0 + 0.5 = 1.5 mg/L
    CT = 1.5 × 30 = 45 mg·min/L
    margin = 45 − 45 = 0 mg·min/L — met EXACTLY, zero margin
    utilisation = 45 ÷ 45 = 1.00
    M = 10,000 m³/day × 1.5 g/m³ = 15,000 g/day = 15 kg/day

Against the hand example: identical numbers — the engine reproduces the
hand-verified chlorination exactly, and reports the zero margin as a
limitation rather than letting "45 = 45" read as comfortable.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

BASE = {
    "flow_m3_day": 10000.0,
    "chlorine_demand": 1.0,
    "residual_required": 0.5,
    "contact_time_min": 30.0,
    "ct_required": 45.0,
}

CITATION = "USEPA Surface Water Treatment Rules (CT tables); WHO Guidelines for Drinking-water Quality"


def _result(inputs, citation=CITATION):
    module = registry.get("env.water_disinfection")
    assert module is not None, "env.water_disinfection should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_plant_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["dose"], 1.5, abs_tol=0.001)
    assert math.isclose(vals["CT"], 45.0, abs_tol=0.01)
    assert math.isclose(vals["ct_margin"], 0.0, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 1.0, abs_tol=0.001)
    assert math.isclose(vals["daily_kg"], 15.0, abs_tol=0.01)
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("env.water_disinfection").output_keys
    # Every step cites the USEPA CT tables + WHO guidelines — never a table number.
    assert all("USEPA Surface Water Treatment Rules" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["ct_meets_requirement"] is True
    assert checks["dose_positive"] is True
    # Met exactly, zero margin — a limitation, not a failure.
    assert any("zero margin" in lim for lim in out["limitations"])
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 4, "dose, CT, check, daily use"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "env.water_disinfection"
    assert out["provenance"]["module_version"] == "0.1.0"
    # The zero-margin verdict is in the trace.
    assert "no margin" in out["steps"][2]["substituted"]
    assert "15" in out["steps"][3]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_margin_case_passes_with_room():
    """Residual 0.8 mg/L: D = 1.8, CT = 54, margin +9, utilisation 1.2,
    daily use 18 kg/day — and no zero-margin limitation."""
    out = _result({**BASE, "residual_required": 0.8})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["dose"], 1.8, abs_tol=0.001)
    assert math.isclose(vals["CT"], 54.0, abs_tol=0.01)
    assert math.isclose(vals["ct_margin"], 9.0, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 1.2, abs_tol=0.001)
    assert math.isclose(vals["daily_kg"], 18.0, abs_tol=0.01)
    assert not any("zero margin" in lim for lim in out["limitations"])


def test_short_contact_fails_honestly():
    """Only 20 minutes of contact: CT = 30 against 45 required — margin
    −15, utilisation 0.667 — anomaly WITH results, so the engineer can
    see the shortfall and what would fix it (more time or more dose)."""
    out = _result({**BASE, "contact_time_min": 20.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["CT"], 30.0, abs_tol=0.01)
    assert math.isclose(vals["ct_margin"], -15.0, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 0.667, abs_tol=0.001)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["ct_meets_requirement"] is False


def test_no_residual_is_a_limitation_not_a_failure():
    """Residual 0: the dose is just the demand (1.0 mg/L), CT = 30 against
    45 — the anomaly is the CT shortfall, and the missing tap protection
    is reported as a limitation alongside it."""
    out = _result({**BASE, "residual_required": 0.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["dose"], 1.0, abs_tol=0.001)
    assert math.isclose(vals["daily_kg"], 10.0, abs_tol=0.01)
    assert any("no residual is carried to the tap" in lim for lim in out["limitations"])


def test_rejects_invalid_inputs():
    module = registry.get("env.water_disinfection")
    # Negative flow.
    bad = module.run({**BASE, "flow_m3_day": -100.0})
    assert bad["status"] == "validation_error"
    # Negative demand.
    bad = module.run({**BASE, "chlorine_demand": -1.0})
    assert bad["status"] == "validation_error"
    # Zero contact time.
    bad = module.run({**BASE, "contact_time_min": 0.0})
    assert bad["status"] == "validation_error"
    # Zero required CT.
    bad = module.run({**BASE, "ct_required": 0.0})
    assert bad["status"] == "validation_error"
    # Zero dose (no demand, no residual) — the schema allows the inputs,
    # the engine's dose check refuses the run.
    bad = module.run({**BASE, "chlorine_demand": 0.0, "residual_required": 0.0})
    assert bad["status"] == "anomaly"
    checks = {c["name"]: c["passed"] for c in bad["checks"]}
    assert checks["dose_positive"] is False


# ── Plot: CT accumulating with contact time ───────────────────────────────────

def test_plot_carries_ct_curve():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "disinfection_ct"
    assert p["dose"] == 1.5 and p["demand"] == 1.0 and p["residual"] == 0.5
    assert p["contact_time_min"] == 30.0
    assert p["ct"] == 45.0 and p["ct_required"] == 45.0
    assert p["ct_margin"] == 0.0 and p["utilisation"] == 1.0
    # CT = D·t, so the curve is the straight line from (0, 0) to (30, 45);
    # the requirement is met exactly at the end of the contact time.
    assert p["t_required_min"] == 30.0
    assert len(p["curve"]) == 5
    assert p["curve"][0] == {"t_min": 0.0, "ct": 0.0}
    assert p["curve"][-1] == {"t_min": 30.0, "ct": 45.0}
    assert p["curve"][2] == {"t_min": 15.0, "ct": 22.5}


def test_plot_with_margin_ends_above_the_requirement():
    p = _result({**BASE, "residual_required": 0.8})["plots"][0]
    assert p["dose"] == 1.8 and p["ct"] == 54.0 and p["ct_margin"] == 9.0
    assert p["t_required_min"] == 25.0
    assert p["curve"][-1] == {"t_min": 30.0, "ct": 54.0}
