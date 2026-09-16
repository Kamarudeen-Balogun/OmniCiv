"""Golden test for ``svy.levelling`` (differential levelling reduction).

A two-set-up level run, hand-reduced below. Datum RL(BM) = 100.000 m.

    station  BS      IS      FS      | rise/fall  |  RL
    BM       2.000                   |            | 100.000  (datum)
    A                1.500           | rise 0.500 | 100.500
    B                1.000           | rise 0.500 | 101.000
    CP1      1.800           0.800   | rise 0.200 | 101.200  (change point)
    C                1.200           | rise 0.600 | 101.800
    D                        2.500   | fall 1.300 | 100.500
    -----------------------------------------------------------------
    ΣBS = 3.800  ΣFS = 3.300  →  ΣBS−ΣFS = +0.500
    ΣRise = 1.800  ΣFall = 1.300  →  +0.500
    last − first = 100.500 − 100.000 = +0.500                    (all agree)

Height of collimation: HPC₁ = 100.000+2.000 = 102.000, HPC₂ = 101.200+1.800 = 103.000.
Collimation check: Σ RL(reduced) = 505.000 = Σ HPC·nᵢ − Σ(IS+FS)
                                  = (3·102.000 + 2·103.000) − 7.000 = 512.000 − 7.000. ✓

Closing benchmark RL(D) = 100.480 → misclosure = 100.500 − 100.480 = +0.020 m (+20 mm).
Chainages 0/30/60/100/140/180 m; distance-weighted adjustment closes the last RL
onto 100.480 exactly (correction at D = −0.020·180/180 = −0.020).
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {
    "method": "both",
    "datum_rl": 100.0,
    "stations": [
        {"station": "BM", "bs": 2.000, "distance": 0.0},
        {"station": "A", "intermediate": 1.500, "distance": 30.0},
        {"station": "B", "intermediate": 1.000, "distance": 60.0},
        {"station": "CP1", "bs": 1.800, "fs": 0.800, "distance": 100.0},
        {"station": "C", "intermediate": 1.200, "distance": 140.0},
        {"station": "D", "fs": 2.500, "distance": 180.0},
    ],
    "closing_rl": 100.480,
    "adjust": True,
    "permissible_mm": 25.0,
    "length_unit": "m",
}


def _result(inputs=None):
    module = registry.get("svy.levelling")
    assert module is not None, "svy.levelling should be registered"
    return module.run(inputs or INPUTS, standard_citation="Schofield & Breach — Engineering Surveying")


def test_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["last_rl"], 100.500, abs_tol=1e-3)
    assert math.isclose(vals["misclosure"], 0.020, abs_tol=1e-4)
    assert math.isclose(vals["misclosure_mm"], 20.0, abs_tol=1e-2)
    assert math.isclose(vals["adjusted_last_rl"], 100.480, abs_tol=1e-4)
    assert math.isclose(vals["total_rise"], 1.800, abs_tol=1e-3)
    assert math.isclose(vals["total_fall"], 1.300, abs_tol=1e-3)
    assert math.isclose(vals["sum_bs"], 3.800, abs_tol=1e-3)
    assert math.isclose(vals["sum_fs"], 3.300, abs_tol=1e-3)
    assert vals["n_setups"] == 2
    assert vals["within_permissible"] == 1
    assert out["status"] == "ok"


def test_all_checks_pass():
    out = _result()
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["arithmetic_check"] is True
    assert checks["rise_fall_check"] is True
    assert checks["collimation_check"] is True
    assert checks["methods_agree"] is True
    assert checks["adjustment_closes"] is True


def test_both_methods_give_same_reduced_levels():
    """Rise-and-fall and collimation must produce identical RLs at every station."""
    out = _result()
    pts = {p["label"]: p["rl"] for p in out["plots"][0]["points"]}
    assert math.isclose(pts["A"], 100.500, abs_tol=1e-3)
    assert math.isclose(pts["B"], 101.000, abs_tol=1e-3)
    assert math.isclose(pts["CP1"], 101.200, abs_tol=1e-3)
    assert math.isclose(pts["C"], 101.800, abs_tol=1e-3)
    assert math.isclose(pts["D"], 100.500, abs_tol=1e-3)


def test_profile_plot():
    out = _result()
    plot = out["plots"][0]
    assert plot["kind"] == "level_profile"
    assert plot["x_label"] == "Chainage"
    pts = plot["points"]
    assert len(pts) == 6
    assert math.isclose(pts[0]["rl"], 100.000, abs_tol=1e-3)
    assert math.isclose(pts[0]["x"], 0.0, abs_tol=1e-9)
    assert math.isclose(pts[-1]["x"], 180.0, abs_tol=1e-9)
    assert math.isclose(pts[-1]["adjusted_rl"], 100.480, abs_tol=1e-4)
    assert plot["adjusted"] is True
    # distance-weighted correction is monotone from datum to the close
    assert math.isclose(pts[1]["adjusted_rl"], 100.500 - 0.020 * 30 / 180, abs_tol=1e-4)


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 10
    for s in out["steps"]:
        assert "expression" in s and s["expression"]
    ids = {s["formula_id"] for s in out["steps"]}
    assert {
        "lvl_rf",
        "lvl_hpc",
        "lvl_col",
        "lvl_arith_check",
        "lvl_rf_check",
        "lvl_col_check",
        "lvl_misclosure",
        "lvl_permissible",
        "lvl_adjustment",
    } <= ids
    assert out["provenance"]["input_hash"].startswith("sha256:")


def test_rise_fall_only_matches_and_omits_hpc_steps():
    inp = {**INPUTS, "method": "rise_fall", "adjust": False, "closing_rl": None, "permissible_mm": None}
    out = _result(inp)
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["last_rl"], 100.500, abs_tol=1e-3)
    ids = {s["formula_id"] for s in out["steps"]}
    assert "lvl_rf" in ids
    assert "lvl_col" not in ids  # HPC steps only when collimation requested
    assert "lvl_misclosure" not in ids  # no closing RL supplied


def test_setup_weighted_adjustment_without_distances():
    """With no chainages the closing error is spread equally per set-up and still
    closes onto the benchmark."""
    stations = [{k: v for k, v in s.items() if k != "distance"} for s in INPUTS["stations"]]
    inp = {**INPUTS, "stations": stations}
    out = _result(inp)
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["adjusted_last_rl"], 100.480, abs_tol=1e-4)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["adjustment_closes"] is True
    assert out["plots"][0]["x_label"] == "Station"


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_first_station_without_backsight():
    module = registry.get("svy.levelling")
    bad = module.run(
        {
            "datum_rl": 100.0,
            "stations": [
                {"station": "BM", "intermediate": 2.0},  # first must be BS-only
                {"station": "A", "fs": 1.5},
            ],
        }
    )
    assert bad["status"] == "validation_error"


def test_rejects_interior_with_is_and_fs():
    module = registry.get("svy.levelling")
    bad = module.run(
        {
            "datum_rl": 100.0,
            "stations": [
                {"station": "BM", "bs": 2.0},
                {"station": "X", "intermediate": 1.0, "fs": 1.5},  # ambiguous interior
                {"station": "A", "fs": 1.5},
            ],
        }
    )
    assert bad["status"] == "validation_error"


def test_rejects_adjust_without_closing_rl():
    module = registry.get("svy.levelling")
    bad = module.run(
        {
            "datum_rl": 100.0,
            "adjust": True,  # needs closing_rl
            "stations": [
                {"station": "BM", "bs": 2.0},
                {"station": "A", "fs": 1.5},
            ],
        }
    )
    assert bad["status"] == "validation_error"
