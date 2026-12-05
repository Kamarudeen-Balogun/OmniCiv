"""Golden tests for env.water_disinfection (chlorination — dose, contact
time and the CT rule, USEPA Table B-1 / Table D-3 as the source of the
required CT).

The worked plant — the same 10,000 m³/day plant as the water-treatment
course's hand example — all by hand, from the standard (audit S12/S13):

    D = 1.0 + 0.5 = 1.5 mg/L
    CT_req = Table B-1 at 10 °C, pH 7.0, C = 0.5 mg/L, 3-log Giardia —
             between the 0.4 mg/L row (104) and the 0.6 mg/L row (107):
             104 + 0.50 × (107 − 104) = 105.5 ≈ 106 mg·min/L
    CT = C × t = 0.5 × 30 = 15 mg·min/L  (C is the RESIDUAL, not the dose)
    margin = 15 − 106 = −91 mg·min/L — the plant FAILS, short by 91
    utilisation = 15 ÷ 106 = 0.142
    M = 10,000 m³/day × 1.5 g/m³ = 15,000 g/day = 15 kg/day
    t needed at this residual = 106 ÷ 0.5 = 212 min

The old hand calc (CT = 1.5 × 30 = 45, "met exactly") was wrong twice
over: it used the applied dose for C (45 instead of 15) and it took 45 as
the 3-log Giardia requirement at 10 °C, when Table B-1 says 112 at 1.0
mg/L residual — 45 is roughly the 25 °C value (37 at pH 7.0). The
combined error called a plant "met exactly" that actually fails by
~7×. Every golden below is recomputed from the table, never from the
engine.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry
from omniciv_compute.modules.environmental.water_disinfection import (
    _CT_B1,
    _PH_COLS,
    _RES_ROWS,
    _TEMP_TABLES,
    lookup_ct_required,
)

BASE = {
    "flow_m3_day": 10000.0,
    "chlorine_demand": 1.0,
    "residual_required": 0.5,
    "contact_time_min": 30.0,
    "temperature_c": 10.0,
    "ph": 7.0,
}

# A directly supplied requirement — the old API path, kept for any
# organism or disinfectant the table does not cover.
GIVEN = {**BASE, "ct_required": 45.0}

CITATION = "USEPA Surface Water Treatment Rules (CT tables); WHO Guidelines for Drinking-water Quality"


def _result(inputs, citation=CITATION):
    module = registry.get("env.water_disinfection")
    assert module is not None, "env.water_disinfection should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_plant_matches_hand_calc():
    out = _result(BASE)
    # The plant FAILS: CT 15 against a requirement of 106.
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["dose"], 1.5, abs_tol=0.001)
    assert math.isclose(vals["CT"], 15.0, abs_tol=0.01)
    assert math.isclose(vals["ct_margin"], -91.0, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 0.142, abs_tol=0.001)
    assert math.isclose(vals["daily_kg"], 15.0, abs_tol=0.01)
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("env.water_disinfection").output_keys
    # Every step cites the USEPA CT tables + WHO guidelines — never a table number.
    assert all("USEPA Surface Water Treatment Rules" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["ct_meets_requirement"] is False
    assert checks["dose_positive"] is True
    # The CT step states the residual basis, and the check step states the fix.
    assert "NOT the applied dose" in out["steps"][2]["note"]
    assert "212 min" in out["steps"][3]["note"]
    # No zero-margin limitation any more; the lookup coverage is stated.
    assert not any("zero margin" in lim for lim in out["limitations"])
    assert any("Table B-1" in lim for lim in out["limitations"])
    assert out["status"] == "anomaly"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 5, "dose, required CT, CT, check, daily use"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "env.water_disinfection"
    assert out["provenance"]["module_version"] == "0.1.0"
    # The lookup step shows the interpolation; the check step names the shortfall.
    assert "106" in out["steps"][1]["substituted"]
    assert "15" in out["steps"][2]["substituted"]
    assert "short by 91" in out["steps"][3]["substituted"]
    assert "15" in out["steps"][4]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_margin_case_passes_with_room():
    """Residual 0.8 mg/L, 150 minutes of contact: D = 1.8, CT_req = 110
    (the exact Table B-1 row at 10 °C, pH 7.0), CT = 0.8 × 150 = 120,
    margin +10, utilisation 1.091, daily use 18 kg/day — and no
    zero-margin limitation."""
    out = _result({**BASE, "residual_required": 0.8, "contact_time_min": 150.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["dose"], 1.8, abs_tol=0.001)
    assert math.isclose(vals["CT"], 120.0, abs_tol=0.01)
    assert math.isclose(vals["ct_margin"], 10.0, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 1.091, abs_tol=0.001)
    assert math.isclose(vals["daily_kg"], 18.0, abs_tol=0.01)
    assert not any("zero margin" in lim for lim in out["limitations"])


def test_short_contact_fails_honestly():
    """Only 20 minutes of contact: CT = 10 against 106 required — margin
    −96, utilisation 0.094 — anomaly WITH results, so the engineer can
    see the shortfall and what would fix it (more time or more dose)."""
    out = _result({**BASE, "contact_time_min": 20.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["CT"], 10.0, abs_tol=0.01)
    assert math.isclose(vals["ct_margin"], -96.0, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 0.094, abs_tol=0.001)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["ct_meets_requirement"] is False


def test_no_residual_is_a_limitation_not_a_failure():
    """Residual 0: the dose is just the demand (1.0 mg/L), CT = 0 against
    104 (the <=0.4 mg/L Table B-1 row at 10 °C, pH 7.0) — the anomaly is
    the CT shortfall, and the missing tap protection is reported as a
    limitation alongside it."""
    out = _result({**BASE, "residual_required": 0.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["dose"], 1.0, abs_tol=0.001)
    assert math.isclose(vals["CT"], 0.0, abs_tol=0.01)
    assert math.isclose(vals["ct_margin"], -104.0, abs_tol=0.01)
    assert math.isclose(vals["daily_kg"], 10.0, abs_tol=0.01)
    assert any("no residual is carried to the tap" in lim for lim in out["limitations"])


def test_given_ct_required_wins_and_skips_the_lookup():
    """A directly supplied CT_req is used as-is — even with a pH the table
    does not cover (9.5), because no lookup is attempted. CT = 15 against
    the given 45: margin −30, utilisation 0.333."""
    out = _result({**GIVEN, "ph": 9.5})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["CT"], 15.0, abs_tol=0.01)
    assert math.isclose(vals["ct_margin"], -30.0, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 0.333, abs_tol=0.001)
    assert "given regulatory value" in out["steps"][1]["substituted"]
    assert "table was not consulted" in out["steps"][1]["substituted"]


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
    # Zero required CT (given path).
    bad = module.run({**GIVEN, "ct_required": 0.0})
    assert bad["status"] == "validation_error"
    # Neither a given CT_req nor lookup conditions — nothing to check against.
    bad = module.run({k: v for k, v in BASE.items() if k not in ("temperature_c", "ph")})
    assert bad["status"] == "validation_error"
    # Temperature above the table (25 °C is the warmest table).
    bad = module.run({**BASE, "temperature_c": 30.0})
    assert bad["status"] == "validation_error"
    # pH above the table (9.0 is the highest column).
    bad = module.run({**BASE, "ph": 9.5})
    assert bad["status"] == "validation_error"
    # Residual above the table (3.0 mg/L is the highest row).
    bad = module.run({**BASE, "residual_required": 3.5})
    assert bad["status"] == "validation_error"
    # Log removal above the table (3-log is the table's own basis).
    bad = module.run({**BASE, "log_removal": 4.0})
    assert bad["status"] == "validation_error"
    # Zero dose (no demand, no residual) — the schema allows the inputs,
    # the engine's dose check refuses the run.
    bad = module.run({**BASE, "chlorine_demand": 0.0, "residual_required": 0.0})
    assert bad["status"] == "anomaly"
    checks = {c["name"]: c["passed"] for c in bad["checks"]}
    assert checks["dose_positive"] is False


# ── Table B-1 lookup: every cell below is read from the published table,
# never from the engine ────────────────────────────────────────────────────

def test_ct_table_grid_is_complete():
    assert sorted(_CT_B1) == list(_TEMP_TABLES)
    assert len(_PH_COLS) == 7 and len(_RES_ROWS) == 14
    for temp, rows in _CT_B1.items():
        assert len(rows) == 14, f"{temp} °C table must have 14 residual rows"
        assert [r[0] for r in rows] == list(_RES_ROWS)
        for residual, values in rows:
            assert len(values) == 7, f"{temp} °C, {residual} mg/L must have 7 pH values"
            assert all(isinstance(v, int) and v > 0 for v in values)


def test_ct_table_10c_ph7_column_matches_table_d3():
    # The full pH 7.0 column at 10 °C, 3-log — the 1991 Table D-3 column.
    got = [lookup_ct_required(10.0, 7.0, r, 3.0)[0] for r in _RES_ROWS]
    assert got == [104, 107, 110, 112, 114, 116, 119, 122, 124, 127, 129, 131, 134, 137]


def test_ct_table_lookup_known_cells():
    # (temperature, pH, residual, log) → CT_req, each from the published table.
    cases = [
        ((10.0, 7.0, 1.0, 3.0), 112),   # the S13 headline cell
        ((10.0, 7.0, 0.4, 3.0), 104),
        ((10.0, 9.0, 1.0, 3.0), 234),
        ((10.0, 6.0, 1.0, 3.0), 79),
        ((10.0, 8.0, 1.0, 3.0), 162),
        ((25.0, 7.0, 1.0, 3.0), 37),    # the old "45" was roughly this row
        ((25.0, 8.0, 2.0, 3.0), 61),
        ((0.5, 7.0, 1.0, 3.0), 210),
        ((0.5, 8.0, 1.0, 3.0), 304),
        ((5.0, 7.0, 1.0, 3.0), 149),
        ((15.0, 7.0, 1.0, 3.0), 75),
        ((20.0, 7.0, 1.0, 3.0), 56),
        ((10.0, 7.0, 3.0, 3.0), 137),
    ]
    for (temp, ph, residual, log), expected in cases:
        value, _detail = lookup_ct_required(temp, ph, residual, log)
        assert value == expected, f"Table B-1 at {temp} °C, pH {ph}, {residual} mg/L: {value} != {expected}"


def test_ct_table_lookup_interpolation_and_log_scaling():
    # Worked plant: between the 0.4 row (104) and the 0.6 row (107).
    value, detail = lookup_ct_required(10.0, 7.0, 0.5, 3.0)
    assert value == 106
    assert "104" in detail and "107" in detail and "106" in detail
    # pH interpolation: 10 °C, 1.0 mg/L, pH 7.3 — between 112 (pH 7.0) and
    # 134 (pH 7.5): 112 + 0.6 × 22 = 125.2 → 125.
    value, _detail = lookup_ct_required(10.0, 7.3, 1.0, 3.0)
    assert value == 125
    # Temperature interpolation: 12.5 °C, pH 7.0, 1.0 mg/L — between the
    # 10 °C table (112) and the 15 °C table (75): 112 + 0.5 × (75 − 112)
    # = 93.5 → 94 (round-half-up).
    value, _detail = lookup_ct_required(12.5, 7.0, 1.0, 3.0)
    assert value == 94
    # Log scaling is the table's own construction: the 3-log value × n/3,
    # rounded — 112 → 1-log 37, 2-log 75, 0.5-log 19.
    assert lookup_ct_required(10.0, 7.0, 1.0, 1.0)[0] == 37
    assert lookup_ct_required(10.0, 7.0, 1.0, 2.0)[0] == 75
    assert lookup_ct_required(10.0, 7.0, 1.0, 0.5)[0] == 19
    # An exact table point is read directly, not interpolated.
    _value, detail = lookup_ct_required(10.0, 7.0, 1.0, 3.0)
    assert "read directly" in detail


# ── Plot: CT accumulating with contact time ───────────────────────────────────

def test_plot_carries_ct_curve():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "disinfection_ct"
    assert p["dose"] == 1.5 and p["demand"] == 1.0 and p["residual"] == 0.5
    assert p["contact_time_min"] == 30.0
    assert p["ct"] == 15.0 and p["ct_required"] == 106.0
    assert p["ct_margin"] == -91.0 and p["utilisation"] == 0.142
    # CT = C·t with C the residual (0.5), so the curve is the straight line
    # from (0, 0) to (30, 15); the requirement is met only at 212 min.
    assert p["t_required_min"] == 212.0
    assert len(p["curve"]) == 5
    assert p["curve"][0] == {"t_min": 0.0, "ct": 0.0}
    assert p["curve"][-1] == {"t_min": 30.0, "ct": 15.0}
    assert p["curve"][2] == {"t_min": 15.0, "ct": 7.5}


def test_plot_with_margin_ends_above_the_requirement():
    p = _result({**BASE, "residual_required": 0.8, "contact_time_min": 150.0})["plots"][0]
    assert p["dose"] == 1.8 and p["ct"] == 120.0 and p["ct_margin"] == 10.0
    assert p["t_required_min"] == 137.5
    assert p["curve"][-1] == {"t_min": 150.0, "ct": 120.0}
