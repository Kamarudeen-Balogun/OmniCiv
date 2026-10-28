"""Illustrative site books checked against an independent Decimal collimation reduction.

The fixtures are authored observations, not measurements from an actual site.
Tests exercise closure acceptance, adjustment invariance and explicit unit conversion.
"""
from copy import deepcopy
from decimal import Decimal
import json
from pathlib import Path

import pytest

from omniciv_compute.core import registry

CASES = json.loads((Path(__file__).resolve().parents[3] / "apps/web/src/lib/compute/levelling-case-inputs.json").read_text(encoding="utf-8"))


def compute(inputs):
    return registry.get("svy.levelling").run(inputs, standard_citation="Schofield & Breach — Engineering Surveying")


@pytest.mark.parametrize("scenario", CASES, ids=lambda case: case["id"])
def test_site_books_match_independent_decimal_reduction(scenario):
    inputs = scenario["inputs"]
    out = compute(inputs)
    decimal = lambda value: Decimal(str(value))
    rl = decimal(inputs["datum_rl"])
    hpc = rl + decimal(inputs["stations"][0]["bs"])
    expected = [rl]
    for station in inputs["stations"][1:]:
        rl = hpc - decimal(station.get("intermediate", station.get("fs")))
        expected.append(rl)
        if "bs" in station:
            hpc = rl + decimal(station["bs"])
    assert [p["rl"] for p in out["plots"][0]["points"]] == pytest.approx([float(v) for v in expected], abs=1e-8)
    failed = [c["name"] for c in out["checks"] if not c["passed"]]
    assert failed == scenario["expectedFailures"]
    assert out["status"] == ("anomaly" if failed else "ok")
    if "closing_rl" in inputs:
        expected_error_mm = (expected[-1] - decimal(inputs["closing_rl"])) * 1000
        values = {r["key"]: r["value"] for r in out["results"]}
        assert values["misclosure_mm"] == float(expected_error_mm)


def test_nonzero_chainage_preserves_datum_and_is_translation_invariant():
    inputs = deepcopy(CASES[0]["inputs"])
    shifted = deepcopy(inputs)
    for station in shifted["stations"]:
        station["distance"] -= inputs["stations"][0]["distance"]
    original = compute(inputs)
    translated = compute(shifted)
    points = original["plots"][0]["points"]
    assert points[0]["adjusted_rl"] == inputs["datum_rl"]
    assert points[-1]["adjusted_rl"] == inputs["closing_rl"]
    assert [p["adjusted_rl"] for p in points] == [p["adjusted_rl"] for p in translated["plots"][0]["points"]]
    adjustments = [s for s in original["steps"] if s["label"].endswith("— adjusted reduced level")]
    assert [s["value"] for s in adjustments] == [p["adjusted_rl"] for p in points]
    assert all(s["citation"] and s["formula_id"] for s in adjustments)


def test_excessive_closure_is_anomaly_and_cannot_be_hidden_by_adjustment():
    out = compute(CASES[2]["inputs"])
    assert out["status"] == "anomaly"
    assert not out["plots"][0]["adjusted"]
    assert all(p["adjusted_rl"] is None for p in out["plots"][0]["points"])
    assert "adjusted_last_rl" not in {r["key"] for r in out["results"]}
    assert any("Adjustment withheld" in text for text in out["limitations"])
    assert all(c["passed"] for c in out["checks"] if c["name"] != "permissible_misclosure")


def test_open_transfer_has_no_closure_or_adjusted_result():
    out = compute(CASES[1]["inputs"])
    assert not {"misclosure", "within_permissible", "adjusted_last_rl"}.intersection(r["key"] for r in out["results"])
    assert any("Open run" in text for text in out["limitations"])


@pytest.mark.parametrize("error_mm, status", [(12, "ok"), (12.001, "anomaly"), (-12, "ok"), (-12.001, "anomaly")])
def test_tolerance_boundary_including_negative_error(error_mm, status):
    inputs = {"datum_rl": 50, "stations": [{"station": "BM", "bs": 1}, {"station": "Close", "fs": 1}], "closing_rl": 50 - error_mm / 1000, "permissible_mm": 12, "adjust": True}
    assert compute(inputs)["status"] == status


def test_feet_are_converted_to_mm_for_closure_decision():
    out = compute({"datum_rl": 100, "stations": [{"station": "BM", "bs": 2}, {"station": "Close", "fs": 1}], "closing_rl": 100.99, "permissible_mm": 4, "length_unit": "ft"})
    assert out["status"] == "ok"
    values = {r["key"]: r["value"] for r in out["results"]}
    assert values["misclosure_mm"] == pytest.approx(3.05, abs=0.001)


@pytest.mark.parametrize("unit", ["kg", "nonsense", ""])
def test_rejects_non_length_units(unit):
    assert compute({**CASES[0]["inputs"], "length_unit": unit})["status"] == "validation_error"


def test_rejects_zero_length_distance_adjustment():
    inputs = deepcopy(CASES[0]["inputs"])
    for station in inputs["stations"]:
        station["distance"] = 1000
    assert compute(inputs)["status"] == "validation_error"


def test_tolerance_requires_a_closing_benchmark():
    assert compute({**CASES[1]["inputs"], "permissible_mm": 12})["status"] == "validation_error"
