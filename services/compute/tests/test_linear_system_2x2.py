"""Golden tests for math.linear_system_2x2 (solving two simultaneous
equations by elimination and matrices, Kreyszig, *Advanced Engineering
Mathematics*, Part B, Ch. 7).

The worked system — the engineering-mathematics course's hand example —
all by hand:

    2x + 3y = 13
    5x − y = 7

    det A = 2×(−1) − 3×5 = −2 − 15 = −17 (non-zero: one solution)
    x = det[[13, 3], [7, −1]] / det A = (−13 − 21) / −17 = 2 (Cramer)
    y = 5x − 7 = 3 (substitution from equation (2))
    check: 2(2) + 3(3) = 13 and 5(2) − 3 = 7 — both hold.

Against the hand example: identical numbers — the engine reproduces the
hand-verified calculation exactly.
"""
from __future__ import annotations

import math

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "a1": 2.0,
    "b1": 3.0,
    "c1": 13.0,
    "a2": 5.0,
    "b2": -1.0,
    "c2": 7.0,
}

CITATION = "Kreyszig — Advanced Engineering Mathematics"


def _result(inputs, citation=CITATION):
    module = registry.get("math.linear_system_2x2")
    assert module is not None, "math.linear_system_2x2 should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_system_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["det"] == -17
    assert vals["x_sol"] == 2
    assert vals["y_sol"] == 3
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("math.linear_system_2x2").output_keys
    # Every step cites Kreyszig — Advanced Engineering Mathematics — never a clause number.
    assert all("Kreyszig — Advanced Engineering Mathematics" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["substitution_check"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 3, "determinant, Cramer x, substitution y"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "math.linear_system_2x2"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert "−17" in out["steps"][0]["substituted"]
    assert "2" in out["steps"][1]["substituted"]
    assert "3" in out["steps"][2]["substituted"]
    # The three step expressions differ, so any pick-formula question built
    # on them has two distinct distractors.
    exprs = [s["expression"] for s in out["steps"]]
    assert len(set(exprs)) == 3
    assert out["steps"][1]["formula_id"] == "cramer-rule"
    assert out["steps"][2]["formula_id"] == "matrix-substitute"


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_second_system():
    """x + y = 5, x − y = 1: det = −2, x = 3, y = 2."""
    out = _result({"a1": 1.0, "b1": 1.0, "c1": 5.0, "a2": 1.0, "b2": -1.0, "c2": 1.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["det"] == -2
    assert vals["x_sol"] == 3
    assert vals["y_sol"] == 2


def test_fractional_solution():
    """3x + 2y = 7, x − y = 1: det = −5, x = 1.8, y = 0.8."""
    out = _result({"a1": 3.0, "b1": 2.0, "c1": 7.0, "a2": 1.0, "b2": -1.0, "c2": 1.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["det"] == -5
    assert vals["x_sol"] == 1.8
    assert vals["y_sol"] == 0.8


def test_y_from_first_equation_when_b2_is_zero():
    """2x + 3y = 12, x + 0y = 2: det = −3, x = 2, and y comes from
    equation (1) — equation (2) carries no y to substitute from."""
    out = _result({"a1": 2.0, "b1": 3.0, "c1": 12.0, "a2": 1.0, "b2": 0.0, "c2": 2.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["det"] == -3
    assert vals["x_sol"] == 2
    assert vals["y_sol"] == 2.6667
    assert out["steps"][2]["formula_id"] == "matrix-substitute"
    assert "c_1" in out["steps"][2]["expression"]


def test_singular_system_refused():
    """2x + 3y = 13, 4x + 6y = 26: det = 0 — the equations are not
    independent, so there is no unique solution to find."""
    module = registry.get("math.linear_system_2x2")
    assert module is not None
    singular = {"a1": 2.0, "b1": 3.0, "c1": 13.0, "a2": 4.0, "b2": 6.0, "c2": 26.0}
    with pytest.raises(ValidationError):
        module.schema.model_validate(singular)
    # Through the registry the refusal is a validation_error, not a crash.
    out = module.run(singular, standard_citation=CITATION)
    assert out["status"] == "validation_error"


def test_plot_lines_meet_at_solution():
    out = _result(BASE)
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["kind"] == "linear_system"
    assert (plot["x_sol"], plot["y_sol"]) == (2, 3)
    assert plot["det"] == -17
    for line, (a, b, c) in zip(plot["lines"], [(2.0, 3.0, 13.0), (5.0, -1.0, 7.0)]):
        for (x, y) in ((line["x0"], line["y0"]), (line["x1"], line["y1"])):
            assert math.isclose(a * x + b * y, c, abs_tol=0.01)
    # The solution lies on both drawn segments.
    for line in plot["lines"]:
        assert min(line["x0"], line["x1"]) <= 2 <= max(line["x0"], line["x1"])
        assert min(line["y0"], line["y1"]) <= 3 <= max(line["y0"], line["y1"])


def test_plot_vertical_line():
    out = _result({"a1": 2.0, "b1": 3.0, "c1": 12.0, "a2": 1.0, "b2": 0.0, "c2": 2.0})
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert (plot["x_sol"], plot["y_sol"]) == (2.0, 2.6667)
    vertical = plot["lines"][1]
    assert vertical["x0"] == vertical["x1"] == 2.0
