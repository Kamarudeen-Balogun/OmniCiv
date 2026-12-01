"""Illustrative site-control loops checked against an independent plain-math
reduction (no import of the traverse module's internals).

The fixtures are authored observations, not measurements from an actual site.
Tests exercise closure acceptance, withholding on failure, translation
invariance at a large coordinate origin, and the per-leg table.
"""
import json
import math
from pathlib import Path

import pytest

from omniciv_compute.core import registry

CASES = json.loads((Path(__file__).resolve().parents[3] / "apps/web/src/lib/compute/traverse-case-inputs.json").read_text(encoding="utf-8"))


def compute(inputs):
    return registry.get("svy.traverse_bowditch").run(inputs, standard_citation="Ghilani — Elementary Surveying")


def independent_reduction(inputs):
    """Plain-math Bowditch reduction of the same inputs: raw components,
    misclosure, precision, adjusted stations and origin-relative shoelace area."""
    legs = inputs["legs"]
    lats = [leg["length"] * math.cos(math.radians(leg["bearing"])) for leg in legs]
    deps = [leg["length"] * math.sin(math.radians(leg["bearing"])) for leg in legs]
    perimeter = sum(leg["length"] for leg in legs)
    e_n, e_e = sum(lats), sum(deps)
    misclosure = math.hypot(e_n, e_e)
    precision = perimeter / misclosure if misclosure > 1e-9 else float("inf")
    adj_lats = [lats[i] - e_n * legs[i]["length"] / perimeter for i in range(len(legs))]
    adj_deps = [deps[i] - e_e * legs[i]["length"] / perimeter for i in range(len(legs))]
    coords = [(inputs["start_e"], inputs["start_n"])]
    for i in range(len(legs)):
        pe, pn = coords[-1]
        coords.append((pe + adj_deps[i], pn + adj_lats[i]))
    poly = coords[: len(legs)]
    e0, n0 = poly[0]
    cross = 0.0
    for i in range(len(legs)):
        ei, ni = poly[i][0] - e0, poly[i][1] - n0
        ej, nj = poly[(i + 1) % len(legs)][0] - e0, poly[(i + 1) % len(legs)][1] - n0
        cross += ei * nj - ej * ni
    return {
        "misclosure": misclosure,
        "precision": precision,
        "area": abs(cross) / 2.0,
        "perimeter": perimeter,
        "stations": poly,
        "raw_end": (inputs["start_e"] + e_e, inputs["start_n"] + e_n),
    }


@pytest.mark.parametrize("scenario", CASES, ids=lambda case: case["id"])
def test_site_loops_match_independent_reduction(scenario):
    inputs = scenario["inputs"]
    out = compute(inputs)
    expected = independent_reduction(inputs)
    values = {r["key"]: r["value"] for r in out["results"]}
    failed = [c["name"] for c in out["checks"] if not c["passed"]]
    assert failed == scenario["expectedFailures"]
    assert out["status"] == ("anomaly" if failed else "ok")
    assert math.isclose(values["misclosure"], expected["misclosure"], abs_tol=1e-3)
    if expected["precision"] != float("inf"):
        assert math.isclose(values["precision"], expected["precision"], abs_tol=1.0)
    assert math.isclose(values["perimeter"], expected["perimeter"], abs_tol=1e-3)  # engine rounds to 3 dp
    if not failed:
        assert math.isclose(values["area"], expected["area"], abs_tol=0.1)
        adj = out["plots"][0]["adjusted"]
        assert len(adj) == len(expected["stations"])
        for got, (e, n) in zip(adj, expected["stations"]):
            assert math.isclose(got["e"], e, abs_tol=1e-3)
            assert math.isclose(got["n"], n, abs_tol=1e-3)
        raw = out["plots"][0]["raw"]
        assert math.isclose(raw[-1]["e"], expected["raw_end"][0], abs_tol=1e-3)
        assert math.isclose(raw[-1]["n"], expected["raw_end"][1], abs_tol=1e-3)


def test_site_control_golden_values():
    """Non-cardinal loop, hand values from the case design (independent script):
    P 575.814 m, e 0.048 m, 1:11993, area 21076.07 m²."""
    out = compute(CASES[0]["inputs"])
    values = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(values["misclosure"], 0.048, abs_tol=1e-3)
    assert math.isclose(values["precision"], 11993.0, abs_tol=1.0)
    assert math.isclose(values["area"], 21076.07, abs_tol=0.1)
    assert math.isclose(values["perimeter"], 575.814, abs_tol=1e-3)
    assert math.isclose(values["sum_lat"], -0.0337, abs_tol=1e-3)
    assert math.isclose(values["sum_dep"], 0.0342, abs_tol=1e-3)
    assert out["status"] == "ok"


def test_rotated_origin_golden_values_and_translation_invariance():
    """Large-origin loop: P 422.030 m, e 0.060 m, 1:7034, area 10801.64 m².
    The same legs from (0, 0) give the identical closure and area — only the
    station coordinates move."""
    rotated = CASES[1]["inputs"]
    out = compute(rotated)
    values = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(values["misclosure"], 0.060, abs_tol=1e-3)
    assert math.isclose(values["precision"], 7034.0, abs_tol=1.0)
    assert math.isclose(values["area"], 10801.64, abs_tol=0.1)
    assert out["status"] == "ok"

    shifted = dict(rotated, start_e=0.0, start_n=0.0)
    moved = compute(shifted)
    moved_values = {r["key"]: r["value"] for r in moved["results"]}
    assert moved_values == values
    for got, want in zip(moved["plots"][0]["adjusted"], out["plots"][0]["adjusted"]):
        assert math.isclose(got["e"] - want["e"], -rotated["start_e"], abs_tol=1e-6)
        assert math.isclose(got["n"] - want["n"], -rotated["start_n"], abs_tol=1e-6)


def test_poor_closure_is_anomaly_and_cannot_be_hidden_by_adjustment():
    out = compute(CASES[2]["inputs"])
    assert out["status"] == "anomaly"
    assert [c["name"] for c in out["checks"] if not c["passed"]] == ["closure_acceptance"]
    assert out["plots"][0]["adjusted"] is None
    assert out["plots"][0]["withheld"] is True
    assert "area" not in {r["key"] for r in out["results"]}
    assert any("Adjustment withheld" in text for text in out["limitations"])
    values = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(values["misclosure"], 2.5, abs_tol=1e-3)
    assert math.isclose(values["precision"], 229.0, abs_tol=1.0)
    assert all(c["passed"] for c in out["checks"] if c["name"] != "closure_acceptance")
