"""custom.formula — an author-defined calculation.

The author supplies named inputs (value + unit), a sequence of steps (each a
single arithmetic expression over the inputs and earlier steps, with a
declared result unit), and optional boolean checks. The module evaluates the
steps in order with pint quantities, so a dimensionally wrong formula fails
loudly instead of producing a wrong number — the same unit-safety contract
as every other module.

Expressions are evaluated by a whitelisted AST walker, never by eval():
only numbers, defined names, + - * / % **, parentheses, comparisons and a
small allowlist of math functions (sqrt, log, log10, exp, sin, cos, tan,
asin, acos, atan, abs, min, max, ceil, floor). ``log`` is the natural
logarithm (base e) — rendered as ``ln(…)`` in the worked steps; use ``log10``
for base 10. No attribute access, no subscripts, no lambdas, no imports — a
definition cannot reach anything outside its own quantities. A step may only
reference inputs and EARLIER steps, so a circular definition is impossible by
construction.

Units: every input value becomes a pint Quantity; each step's computed
quantity must convert to its declared unit (or be dimensionless when the
declared unit is empty) — otherwise the run is refused with a dimensional
error naming both units. The worked steps show the substituted expression,
so the derivation is checkable by hand like any other module.

The formula itself is the author's: the engine checks arithmetic and
dimensions only. It does not judge whether the formula is the right
engineering — that stays with the author, and the result says so.
"""
from __future__ import annotations

import ast
import math
import re

import pint

from ...core import provenance, registry
from ...core.units import Q_
from ...schemas.general.custom_formula import CustomFormulaInput

VERSION = "0.1.0"

_ALLOWED_FUNCS = {
    "sqrt": lambda q: q**0.5,
    "log": math.log,
    "log10": math.log10,
    "exp": math.exp,
    "sin": math.sin,
    "cos": math.cos,
    "tan": math.tan,
    "asin": math.asin,
    "acos": math.acos,
    "atan": math.atan,
    "abs": abs,
    "min": min,
    "max": max,
    "ceil": math.ceil,
    "floor": math.floor,
}

# Functions that need a dimensionless argument (log/exp/trig): pint raises
# DimensionalityError for dimensional inputs, which we report as a
# validation error. sqrt/min/max/abs/ceil/floor work on quantities directly.
_DIMENSIONLESS_FUNCS = {
    "log", "log10", "exp", "sin", "cos", "tan", "asin", "acos", "atan",
}

_BINOPS = {
    ast.Add: lambda a, b: a + b,
    ast.Sub: lambda a, b: a - b,
    ast.Mult: lambda a, b: a * b,
    ast.Div: lambda a, b: a / b,
    ast.Mod: lambda a, b: a % b,
    ast.Pow: lambda a, b: a**b,
}
_BINOP_SYMBOLS = {
    ast.Add: "+", ast.Sub: "−", ast.Mult: "×", ast.Div: "÷",
    ast.Mod: "mod", ast.Pow: "^",
}
_COMPARE_OPS = {
    ast.Eq: lambda a, b: a == b,
    ast.NotEq: lambda a, b: a != b,
    ast.Lt: lambda a, b: a < b,
    ast.LtE: lambda a, b: a <= b,
    ast.Gt: lambda a, b: a > b,
    ast.GtE: lambda a, b: a >= b,
}
_COMPARE_SYMBOLS = {
    ast.Eq: "=", ast.NotEq: "≠", ast.Lt: "<", ast.LtE: "≤",
    ast.Gt: ">", ast.GtE: "≥",
}


class FormulaError(ValueError):
    """A definition problem, reported as a validation error with a location."""


def _fmt_qty(q: pint.Quantity) -> str:
    """Compact rendering of a quantity for substituted strings."""
    if q.dimensionless:
        return f"{float(q.magnitude):g}"
    return f"{float(q.magnitude):g} {q.units:~P}"


def _eval(node: ast.AST, env: dict[str, pint.Quantity], where: str) -> object:
    """Evaluate one AST node against the environment of pint Quantities."""
    if isinstance(node, ast.Expression):
        return _eval(node.body, env, where)
    if isinstance(node, ast.Constant):
        if isinstance(node.value, bool) or not isinstance(node.value, (int, float)):
            raise FormulaError(f"{where}: only plain numbers are allowed, not {node.value!r}")
        return Q_(float(node.value), "")
    if isinstance(node, ast.Name):
        if node.id not in env:
            raise FormulaError(f"{where}: unknown name '{node.id}' — only inputs and earlier steps can be used")
        return env[node.id]
    if isinstance(node, ast.BinOp):
        op = _BINOPS.get(type(node.op))
        if op is None:
            raise FormulaError(f"{where}: operator {type(node.op).__name__} is not allowed")
        left = _eval(node.left, env, where)
        right = _eval(node.right, env, where)
        try:
            return op(left, right)
        except (pint.DimensionalityError, ZeroDivisionError, ValueError) as exc:
            raise FormulaError(f"{where}: {exc}") from exc
    if isinstance(node, ast.UnaryOp):
        if isinstance(node.op, ast.USub):
            return -_eval(node.operand, env, where)
        if isinstance(node.op, ast.UAdd):
            return +_eval(node.operand, env, where)
        raise FormulaError(f"{where}: unary operator {type(node.op).__name__} is not allowed")
    if isinstance(node, ast.Call):
        if not isinstance(node.func, ast.Name) or node.func.id not in _ALLOWED_FUNCS:
            name = node.func.id if isinstance(node.func, ast.Name) else "?"
            raise FormulaError(f"{where}: function '{name}' is not allowed")
        if node.keywords:
            raise FormulaError(f"{where}: keyword arguments are not allowed")
        args = [_eval(a, env, where) for a in node.args]
        fn_name = node.func.id
        try:
            if fn_name in _DIMENSIONLESS_FUNCS:
                for a in args:
                    if isinstance(a, pint.Quantity) and not a.dimensionless:
                        raise FormulaError(
                            f"{where}: {fn_name} needs a dimensionless argument, got {_fmt_qty(a)}"
                        )
                plain = [float(a.magnitude) if isinstance(a, pint.Quantity) else a for a in args]
                return Q_(float(_ALLOWED_FUNCS[fn_name](*plain)), "")
            return _ALLOWED_FUNCS[fn_name](*args)
        except FormulaError:
            raise
        except (pint.DimensionalityError, ZeroDivisionError, ValueError) as exc:
            raise FormulaError(f"{where}: {exc}") from exc
    if isinstance(node, ast.Compare):
        # A bare number compared against a quantity is read in that
        # quantity's units ("M <= 100" means 100 kN·m when M is in kN·m) —
        # the only reading a check can have, and the substituted string
        # renders it explicitly (see _substitute). Arithmetic never coerces:
        # "M + 100" is a dimensional error, not a guess.
        current: object = _eval(node.left, env, where)
        for op_node, comparator in zip(node.ops, node.comparators):
            op = _COMPARE_OPS.get(type(op_node))
            if op is None:
                raise FormulaError(f"{where}: comparison {type(op_node).__name__} is not allowed")
            right = _eval(comparator, env, where)
            current, right = _coerce_compare(current, right)
            try:
                ok = bool(op(current, right))
            except (pint.DimensionalityError, ValueError) as exc:
                raise FormulaError(f"{where}: {exc}") from exc
            if not ok:
                return False
            current = right
        return True
    if isinstance(node, ast.BoolOp):
        if isinstance(node.op, ast.And):
            return all(bool(_eval(v, env, where)) for v in node.values)
        if isinstance(node.op, ast.Or):
            return any(bool(_eval(v, env, where)) for v in node.values)
        raise FormulaError(f"{where}: boolean operator {type(node.op).__name__} is not allowed")
    raise FormulaError(f"{where}: {type(node).__name__} is not allowed in a formula")


def _coerce_compare(a: object, b: object) -> tuple[object, object]:
    """Read a bare number in the other side's units for a comparison."""
    if isinstance(a, pint.Quantity) and isinstance(b, pint.Quantity):
        if not a.dimensionless and b.dimensionless:
            return a, Q_(float(b.magnitude), a.units)
        if a.dimensionless and not b.dimensionless:
            return Q_(float(a.magnitude), b.units), b
    return a, b


def _substitute(node: ast.AST, env: dict[str, pint.Quantity]) -> str:
    """Render the expression with each name replaced by its value + unit."""
    if isinstance(node, ast.Expression):
        return _substitute(node.body, env)
    if isinstance(node, ast.Name):
        return _fmt_qty(env[node.id]) if node.id in env else node.id
    if isinstance(node, ast.Constant):
        return f"{node.value:g}"
    if isinstance(node, ast.BinOp):
        return (
            f"{_substitute(node.left, env)} "
            f"{_BINOP_SYMBOLS[type(node.op)]} {_substitute(node.right, env)}"
        )
    if isinstance(node, ast.UnaryOp):
        sign = "−" if isinstance(node.op, ast.USub) else "+"
        return f"{sign}{_substitute(node.operand, env)}"
    if isinstance(node, ast.Call):
        name = node.func.id if isinstance(node.func, ast.Name) else "?"
        # Render the natural log as ln(…) so the base is unambiguous in the
        # worked steps; the formula itself still spells it `log`.
        display = "ln" if name == "log" else name
        args = ", ".join(_substitute(a, env) for a in node.args)
        return f"{display}({args})"
    if isinstance(node, ast.Compare):
        # Render the coerced unit explicitly, so "M <= 100" reads as
        # "80 kN·m ≤ 100 kN·m" — the number's unit is never left implicit.
        out = _substitute(node.left, env)
        current: object = _eval(node.left, env, "substitute")
        for op_node, comparator in zip(node.ops, node.comparators):
            right = _eval(comparator, env, "substitute")
            current, right = _coerce_compare(current, right)
            if isinstance(comparator, ast.Constant) and isinstance(right, pint.Quantity) and not right.dimensionless:
                rendered = _fmt_qty(right)
            else:
                rendered = _substitute(comparator, env)
            out += f" {_COMPARE_SYMBOLS[type(op_node)]} {rendered}"
            current = right
        return out
    if isinstance(node, ast.BoolOp):
        joiner = " and " if isinstance(node.op, ast.And) else " or "
        return joiner.join(_substitute(v, env) for v in node.values)
    return ast.unparse(node)


def _parse(expression: str, where: str) -> ast.Expression:
    try:
        tree = ast.parse(expression, mode="eval")
    except SyntaxError as exc:
        raise FormulaError(f"{where}: not a valid expression ({exc.msg})") from exc
    return tree


def _to_quantity(value: float, unit: str, where: str) -> pint.Quantity:
    try:
        return Q_(float(value), unit) if unit else Q_(float(value), "")
    except (pint.UndefinedUnitError, pint.DimensionalityError, ValueError) as exc:
        raise FormulaError(f"{where}: unknown unit '{unit}' ({exc})") from exc


def _check_finite(q: pint.Quantity, where: str) -> None:
    if not math.isfinite(float(q.magnitude)):
        raise FormulaError(f"{where}: produced a non-finite value — check for division by zero or an overflowing power")


def compute(model: CustomFormulaInput, standard_citation: str | None) -> dict:
    errors: list[dict] = []

    def fail(loc: tuple, msg: str) -> None:
        errors.append({"loc": loc, "msg": msg, "type": "value_error"})

    # Duplicate keys across inputs + steps would make a name ambiguous.
    seen: dict[str, str] = {}
    for i, inp in enumerate(model.inputs):
        if inp.key in seen:
            fail(("inputs", i, "key"), f"key '{inp.key}' is already used by {seen[inp.key]}")
        seen[inp.key] = f"input {i + 1}"
    for i, step in enumerate(model.steps):
        if step.key in seen:
            fail(("steps", i, "key"), f"key '{step.key}' is already used by {seen[step.key]}")
        seen[step.key] = f"step {i + 1}"
    if errors:
        return {"status": "validation_error", "errors": errors}

    env: dict[str, pint.Quantity] = {}
    for i, inp in enumerate(model.inputs):
        try:
            env[inp.key] = _to_quantity(inp.value, inp.unit, f"input '{inp.key}'")
        except FormulaError as exc:
            fail(("inputs", i, "unit"), str(exc))
    if errors:
        return {"status": "validation_error", "errors": errors}

    results: list[dict] = []
    steps_out: list[dict] = []
    parameters: list[dict] = [
        {
            "symbol": inp.key,
            "name": inp.label,
            "value": str(inp.value),
            "unit": inp.unit or "—",
            "role": "given",
            "note": None,
        }
        for inp in model.inputs
    ]

    for i, step in enumerate(model.steps):
        where = f"step '{step.key}'"
        try:
            tree = _parse(step.expression, where)
            value = _eval(tree, env, where)
            if not isinstance(value, pint.Quantity):
                # A bare boolean/comparison as a step is a definition error.
                raise FormulaError(f"{where}: a step must compute a quantity, not {value!r}")
            _check_finite(value, where)
            if step.unit:
                try:
                    converted = value.to(step.unit)
                except pint.DimensionalityError:
                    raise FormulaError(
                        f"{where}: computed {_fmt_qty(value)} but the declared unit is "
                        f"'{step.unit}' — check the formula or the unit"
                    ) from None
                except (pint.UndefinedUnitError, ValueError) as exc:
                    raise FormulaError(f"{where}: unknown unit '{step.unit}' ({exc})") from exc
                result_value = float(converted.magnitude)
                result_unit = step.unit
                result_qty = converted
            else:
                if not value.dimensionless:
                    raise FormulaError(
                        f"{where}: computed {_fmt_qty(value)} but no unit was declared — "
                        "declare the result unit"
                    )
                result_value = float(value.magnitude)
                result_unit = ""
                result_qty = value
        except FormulaError as exc:
            fail(("steps", i, "expression"), str(exc))
            return {"status": "validation_error", "errors": errors}
        env[step.key] = result_qty
        expr_text = ast.unparse(tree)
        substituted = f"{_substitute(tree, env)} = {_fmt_qty(result_qty)}" if step.unit else (
            f"{_substitute(tree, env)} = {result_value:g}"
        )
        results.append(
            {
                "key": step.key,
                "symbol": step.key,
                "label": step.label,
                "value": result_value,
                "unit": result_unit,
                "classification": "result",
            }
        )
        steps_out.append(
            {
                "label": step.label,
                "expression": expr_text,
                "substituted": substituted,
                "value": result_value,
                "unit": result_unit,
                "formula_id": "custom_formula",
                "citation": None,
            }
        )
        parameters.append(
            {
                "symbol": step.key,
                "name": step.label,
                "value": str(result_value),
                "unit": result_unit or "—",
                "role": "computed",
                "note": None,
            }
        )

    checks: list[dict] = []
    for i, check in enumerate(model.checks):
        where = f"check '{check.name}'"
        try:
            tree = _parse(check.expression, where)
            outcome = _eval(tree, env, where)
            if not isinstance(outcome, bool):
                raise FormulaError(f"{where}: a check must be a comparison (true/false), not {outcome!r}")
        except FormulaError as exc:
            fail(("checks", i, "expression"), str(exc))
            return {"status": "validation_error", "errors": errors}
        checks.append(
            {
                "name": check.name,
                "passed": outcome,
                "detail": f"{'PASSED' if outcome else 'FAILED'}: {_substitute(tree, env)} — {check.message}",
            }
        )

    return {
        "status": "ok",
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "Custom formula — the expressions and units are the author's. "
            "The engine checks arithmetic and dimensions only; it does not "
            "judge whether the formula is the right engineering.",
            "log is the natural logarithm (base e), rendered as ln(…) in the worked steps; "
            "use log10 for base 10.",
        ],
        "steps": steps_out,
        "plots": [],
        "checks": checks,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="custom.formula",
            module_version=VERSION,
            formula_id="custom_formula",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="custom.formula",
        version=VERSION,
        domain="general",
        schema=CustomFormulaInput,
        fn=compute,
        # Output keys depend on the definition (one per step) — there is no
        # fixed list to advertise; the run itself names its results.
        output_keys=[],
        formula_ids=["custom_formula"],
    )
)
