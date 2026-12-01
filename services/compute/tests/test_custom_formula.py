"""Golden tests for custom.formula — an author-defined calculation.

Verifies the module: (a) is registered, (b) evaluates steps in order with
pint quantities, (c) refuses dimensionally wrong formulas instead of
producing a wrong number, (d) refuses unknown names, disallowed syntax and
division by zero, (e) evaluates boolean checks, (f) returns a worked
calculation trace, (g) is reproducible.

Hand-checkable sample — a simply-supported beam moment from UDL only:
    w = 10 kN/m, L = 8 m
    M = w·L²/8 = 10·64/8 = 80 kN·m
    V = w·L/2 = 40 kN
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

SAMPLE = {
    "title": "Beam moment — wL²/8",
    "inputs": [
        {"key": "w", "label": "Uniform load", "value": 10, "unit": "kN/m"},
        {"key": "L", "label": "Span", "value": 8, "unit": "m"},
    ],
    "steps": [
        {"key": "M", "label": "Maximum moment", "expression": "w * L ** 2 / 8", "unit": "kN*m"},
        {"key": "V", "label": "Maximum shear", "expression": "w * L / 2", "unit": "kN"},
    ],
    "checks": [
        {"name": "Moment within capacity", "expression": "M <= 100", "message": "M must not exceed 100 kN·m"},
    ],
}


def _run(payload, citation=None):
    module = registry.get("custom.formula")
    assert module is not None, "custom.formula should be registered"
    return module.run(payload, standard_citation=citation)


def _errors(out):
    assert out["status"] == "validation_error", out
    return " | ".join(e["msg"] for e in out["errors"])


def test_registered_and_listed():
    assert registry.get("custom.formula") is not None
    keys = [m["key"] for m in registry.describe_all()]
    assert "custom.formula" in keys


def test_values_match_hand_calc():
    out = _run(SAMPLE)
    assert out["status"] == "ok", out
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["M"], 80.0, abs_tol=1e-9)
    assert math.isclose(vals["V"], 40.0, abs_tol=1e-9)
    units = {r["key"]: r["unit"] for r in out["results"]}
    assert units["M"] == "kN*m"
    assert units["V"] == "kN"


def test_worked_calculation_present():
    out = _run(SAMPLE)
    step = next(s for s in out["steps"] if s["label"] == "Maximum moment")
    assert "w" in step["expression"] and "8 m" in step["substituted"]
    assert "80" in step["substituted"]
    assert step["value"] == 80.0
    assert out["provenance"]["module_key"] == "custom.formula"
    assert out["provenance"]["formula_id"] == "custom_formula"


def test_check_passes():
    out = _run(SAMPLE)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["Moment within capacity"] is True


def test_check_fails_when_exceeded():
    payload = {**SAMPLE, "checks": [
        {"name": "Moment within capacity", "expression": "M <= 50", "message": "M must not exceed 50 kN·m"},
    ]}
    out = _run(payload)
    assert out["status"] == "ok"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["Moment within capacity"] is False


def test_steps_can_reference_earlier_steps():
    payload = {
        "title": "Chained",
        "inputs": [{"key": "w", "label": "Load", "value": 10, "unit": "kN/m"},
                   {"key": "L", "label": "Span", "value": 8, "unit": "m"}],
        "steps": [
            {"key": "W", "label": "Total load", "expression": "w * L", "unit": "kN"},
            {"key": "M", "label": "Moment", "expression": "W * L / 8", "unit": "kN*m"},
        ],
        "checks": [],
    }
    out = _run(payload)
    assert out["status"] == "ok", out
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["W"], 80.0, abs_tol=1e-9)
    assert math.isclose(vals["M"], 80.0, abs_tol=1e-9)


def test_dimensionless_result():
    payload = {
        "title": "Efficiency",
        "inputs": [{"key": "P_out", "label": "Output", "value": 80, "unit": "kW"},
                   {"key": "P_in", "label": "Input", "value": 100, "unit": "kW"}],
        "steps": [{"key": "eta", "label": "Efficiency", "expression": "P_out / P_in", "unit": ""}],
        "checks": [],
    }
    out = _run(payload)
    assert out["status"] == "ok", out
    assert math.isclose(out["results"][0]["value"], 0.8, abs_tol=1e-9)


def test_unit_conversion_inside_formula():
    # 8000 mm span declared in m: the engine converts, the author doesn't.
    payload = {
        "title": "Mixed units",
        "inputs": [{"key": "w", "label": "Load", "value": 10, "unit": "kN/m"},
                   {"key": "L", "label": "Span", "value": 8000, "unit": "mm"}],
        "steps": [{"key": "M", "label": "Moment", "expression": "w * L ** 2 / 8", "unit": "kN*m"}],
        "checks": [],
    }
    out = _run(payload)
    assert out["status"] == "ok", out
    assert math.isclose(out["results"][0]["value"], 80.0, abs_tol=1e-9)


def test_wrong_declared_unit_is_refused():
    payload = {**SAMPLE, "steps": [
        {"key": "M", "label": "Maximum moment", "expression": "w * L ** 2 / 8", "unit": "kN"},
        {"key": "V", "label": "Maximum shear", "expression": "w * L / 2", "unit": "kN"},
    ]}
    msg = _errors(_run(payload))
    assert "kN⋅m" in msg or "kN*m" in msg
    assert "declared unit is 'kN'" in msg


def test_dimensionally_wrong_addition_is_refused():
    payload = {
        "title": "Bad add",
        "inputs": [{"key": "w", "label": "Load", "value": 10, "unit": "kN/m"},
                   {"key": "L", "label": "Span", "value": 8, "unit": "m"}],
        "steps": [{"key": "X", "label": "Bad", "expression": "w + L", "unit": "kN/m"}],
        "checks": [],
    }
    assert "cannot convert" in _errors(_run(payload)).lower() or "dimension" in _errors(_run(payload)).lower()


def test_unknown_name_is_refused():
    payload = {**SAMPLE, "steps": [
        {"key": "M", "label": "Maximum moment", "expression": "P * L / 4", "unit": "kN*m"},
        {"key": "V", "label": "Maximum shear", "expression": "w * L / 2", "unit": "kN"},
    ]}
    assert "unknown name 'P'" in _errors(_run(payload))


def test_later_step_is_not_visible():
    payload = {
        "title": "Forward reference",
        "inputs": [{"key": "w", "label": "Load", "value": 10, "unit": "kN/m"}],
        "steps": [
            {"key": "A", "label": "First", "expression": "B + 1", "unit": "kN/m"},
            {"key": "B", "label": "Second", "expression": "w * 2", "unit": "kN/m"},
        ],
        "checks": [],
    }
    assert "unknown name 'B'" in _errors(_run(payload))


def test_disallowed_syntax_is_refused():
    for bad in ("__import__('os')", "w.real", "eval('1')", "[w, L][0]", "lambda x: x"):
        payload = {**SAMPLE, "steps": [
            {"key": "M", "label": "Maximum moment", "expression": bad, "unit": "kN*m"},
            {"key": "V", "label": "Maximum shear", "expression": "w * L / 2", "unit": "kN"},
        ]}
        msg = _errors(_run(payload))
        assert "not allowed" in msg or "not a valid expression" in msg, bad


def test_division_by_zero_is_refused():
    payload = {**SAMPLE, "steps": [
        {"key": "M", "label": "Maximum moment", "expression": "w / 0", "unit": "kN/m"},
        {"key": "V", "label": "Maximum shear", "expression": "w * L / 2", "unit": "kN"},
    ]}
    assert "division by zero" in _errors(_run(payload)).lower()


def test_duplicate_keys_are_refused():
    payload = {
        "title": "Dup",
        "inputs": [{"key": "w", "label": "Load", "value": 10, "unit": "kN/m"},
                   {"key": "w", "label": "Load again", "value": 5, "unit": "kN/m"}],
        "steps": [{"key": "M", "label": "Moment", "expression": "w * 2", "unit": "kN/m"}],
        "checks": [],
    }
    assert "already used" in _errors(_run(payload))


def test_math_functions():
    payload = {
        "title": "Functions",
        "inputs": [{"key": "a", "label": "Side", "value": 3, "unit": "m"},
                   {"key": "b", "label": "Side", "value": 4, "unit": "m"}],
        "steps": [{"key": "c", "label": "Hypotenuse", "expression": "sqrt(a ** 2 + b ** 2)", "unit": "m"}],
        "checks": [],
    }
    out = _run(payload)
    assert out["status"] == "ok", out
    assert math.isclose(out["results"][0]["value"], 5.0, abs_tol=1e-9)


def test_log_of_dimensional_is_refused():
    payload = {
        "title": "Bad log",
        "inputs": [{"key": "L", "label": "Span", "value": 8, "unit": "m"}],
        "steps": [{"key": "X", "label": "Bad", "expression": "log(L)", "unit": ""}],
        "checks": [],
    }
    assert "dimensionless" in _errors(_run(payload))


def test_reproducible():
    a = _run(SAMPLE)
    b = _run(SAMPLE)
    assert a["provenance"]["input_hash"] == b["provenance"]["input_hash"]
    assert a["results"] == b["results"]


def test_validate_endpoint_shape():
    module = registry.get("custom.formula")
    assert module.validate(SAMPLE)["valid"] is True
    bad = module.validate({**SAMPLE, "inputs": []})
    assert bad["valid"] is False
