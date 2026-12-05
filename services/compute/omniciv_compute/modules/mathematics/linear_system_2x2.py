"""math.linear_system_2x2 — solving two simultaneous equations by
elimination and matrices (Kreyszig, *Advanced Engineering Mathematics*,
Part B, Ch. 7).

Method
------
    a₁x + b₁y = c₁
    a₂x + b₂y = c₂

    det A = a₁b₂ − b₁a₂                      (non-zero ⇔ exactly one solution)
    x     = det[[c₁, b₁], [c₂, b₂]] / det A  (Cramer's rule)
    y     = (c₂ − a₂x) / b₂                  (substitution from equation (2);
                                             from equation (1) when b₂ = 0)

Both answers are checked by putting them back into the original
equations — a solution that fails the check is not a solution. The same
x comes out by elimination (rearrange one equation for one unknown and
put it in the other); the module shows Cramer's rule for x because it
is the matrix route the lesson teaches, and substitution for y because
it is the elimination route.

Codes
-----
* **Kreyszig — Advanced Engineering Mathematics** — the governing
  textbook reference for determinants, Cramer's rule and Gauss
  elimination. No clause, edition or page number is cited: these are
  method-level first principles, not code-specific paths, so the module
  carries no ``code`` field.
* Left out and flagged: 3×3 (and larger) systems — the lesson's 3×3
  example is solved by elimination by hand; this module is 2×2 only.
  A zero determinant is refused, never solved around: with det A = 0
  there is no unique solution to find.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.mathematics.linear_system_2x2 import LinearSystem2x2Input

VERSION = "0.1.0"
_NONE = ""


def _step(label, expression, substituted, value, unit, formula_id, citation, note=None):
    s = {
        "label": label,
        "expression": expression,
        "substituted": substituted,
        "value": value,
        "unit": unit,
        "formula_id": formula_id,
        "citation": citation,
    }
    if note is not None:
        s["note"] = note
    return s


def _num(v: float) -> str:
    """Render a number for a substituted line: fixed form, never scientific
    notation (``:g`` prints 20,000,000 as 2e+07). Trailing zeroes stripped.
    Negatives use the Unicode minus (−), as the hand examples do."""
    text = f"{float(v):f}"
    if "." in text:
        text = text.rstrip("0").rstrip(".")
    if text in ("", "-"):
        return "0"
    return text.replace("-", "−", 1) if text.startswith("-") else text


def _lhs(a: float, b: float, x: float, y: float) -> str:
    """Render a left-hand side with its values, e.g. ``2(2) + 3(3)`` or
    ``5(2) − 1(3)`` — the sign is carried by the operator, never by a
    doubled ``+ −``."""
    first = f"{_num(a)}({_num(x)})"
    second = f" + {_num(b)}({_num(y)})" if b >= 0 else f" − {_num(-b)}({_num(y)})"
    return first + second


def run(model: LinearSystem2x2Input, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    a1, b1, c1 = model.a1, model.b1, model.c1
    a2, b2, c2 = model.a2, model.b2, model.c2

    det_raw = a1 * b2 - b1 * a2
    det_x_raw = c1 * b2 - b1 * c2
    x_raw = det_x_raw / det_raw
    # y by substitution: from equation (2) when it carries y, else (1).
    # det ≠ 0 guarantees at least one of b1, b2 is non-zero.
    if b2 != 0:
        y_raw = (c2 - a2 * x_raw) / b2
        y_eq = 2
    else:
        y_raw = (c1 - a1 * x_raw) / b1
        y_eq = 1

    det = round(det_raw, 4)
    x = round(x_raw, 4)
    y = round(y_raw, 4)

    # ── Step 1: determinant ──────────────────────────────────────────────────
    steps.append(_step(
        "Determinant of the coefficient matrix",
        r"\det A = a_1 b_2 - b_1 a_2",
        f"{_num(a1)} × {_num(b2)} − {_num(b1)} × {_num(a2)} = {_num(a1 * b2)} − {_num(b1 * a2)} = {_num(det)}",
        det, _NONE, "matrix-determinant", cite,
        note="Non-zero, so the system has exactly one solution.",
    ))

    # ── Step 2: x by Cramer's rule ───────────────────────────────────────────
    steps.append(_step(
        "Solve for x (Cramer's rule)",
        r"x = \frac{\det\begin{pmatrix}c_1 & b_1\\ c_2 & b_2\end{pmatrix}}{\det A}",
        f"({_num(c1)} × {_num(b2)} − {_num(b1)} × {_num(c2)}) ÷ {_num(det)} = ({_num(c1 * b2)} − {_num(b1 * c2)}) ÷ {_num(det)} = {_num(x)}",
        x, _NONE, "cramer-rule", cite,
        note="Or by substitution: rearrange one equation for one unknown, put it in the other, and the same x comes out.",
    ))

    # ── Step 3: y by substitution ────────────────────────────────────────────
    if y_eq == 2:
        y_expr = r"y = \frac{c_2 - a_2 x}{b_2}"
        y_sub = f"({_num(c2)} − {_num(a2)} × {_num(x)}) ÷ {_num(b2)} = {_num(y)}"
    else:
        y_expr = r"y = \frac{c_1 - a_1 x}{b_1}"
        y_sub = f"({_num(c1)} − {_num(a1)} × {_num(x)}) ÷ {_num(b1)} = {_num(y)}"
    steps.append(_step(
        "Solve for y",
        y_expr,
        y_sub,
        y, _NONE, "matrix-substitute", cite,
        note=(f"b₂ = {_num(b2)} ≠ 0, so equation (2) carries y — y comes from equation (2) by substitution"
              if y_eq == 2 else
              f"b₂ = 0, so equation (2) carries no y — y comes from equation (1) instead")
        + f" Check: {_lhs(a1, b1, x, y)} = {_num(c1)} and {_lhs(a2, b2, x, y)} = {_num(c2)} — both original equations hold.",
    ))

    # ── Checks ───────────────────────────────────────────────────────────────
    r1 = a1 * x_raw + b1 * y_raw - c1
    r2 = a2 * x_raw + b2 * y_raw - c2
    tol = 1e-9 * max(1.0, abs(c1), abs(c2))
    checks.assert_true(
        "substitution_check",
        abs(r1) <= tol and abs(r2) <= tol,
        f"x = {_num(x)}, y = {_num(y)} satisfies both equations: "
        f"{_lhs(a1, b1, x, y)} = {_num(c1)} and {_lhs(a2, b2, x, y)} = {_num(c2)}.",
    )

    # ── Limitations ──────────────────────────────────────────────────────────
    limitations.append(
        "2×2 systems only — three equations (e.g. the 3×3 in the lesson) are solved by elimination by hand; this module does not solve them"
    )
    limitations.append(
        "a zero determinant is refused: the equations are not independent (no solution, or infinitely many) — in a structure, usually a mechanism"
    )

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "det", "symbol": r"\det A", "value": det, "unit": _NONE, "classification": "intermediate"},
        {"key": "x_sol", "symbol": "x", "value": x, "unit": _NONE, "classification": "result"},
        {"key": "y_sol", "symbol": "y", "value": y, "unit": _NONE, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "a_1", "name": "Coefficient of x in equation (1)", "value": f"{a1:g}", "unit": _NONE, "role": "given"},
        {"symbol": "b_1", "name": "Coefficient of y in equation (1)", "value": f"{b1:g}", "unit": _NONE, "role": "given"},
        {"symbol": "c_1", "name": "Right-hand side of equation (1)", "value": f"{c1:g}", "unit": _NONE, "role": "given"},
        {"symbol": "a_2", "name": "Coefficient of x in equation (2)", "value": f"{a2:g}", "unit": _NONE, "role": "given"},
        {"symbol": "b_2", "name": "Coefficient of y in equation (2)", "value": f"{b2:g}", "unit": _NONE, "role": "given"},
        {"symbol": "c_2", "name": "Right-hand side of equation (2)", "value": f"{c2:g}", "unit": _NONE, "role": "given"},
        {"symbol": r"\det A", "name": "Determinant of the coefficient matrix", "value": f"{det:g}", "unit": _NONE, "role": "derived"},
        {"symbol": "x", "name": "First unknown", "value": f"{x:g}", "unit": _NONE, "role": "derived"},
        {"symbol": "y", "name": "Second unknown", "value": f"{y:g}", "unit": _NONE, "role": "derived"},
    ]

    assumptions = [
        "a unique solution exists exactly when the determinant is not zero",
        "x is found by Cramer's rule; y by substitution from one of the original equations; both are then checked by substitution into both equations",
    ]

    # The graph of the two lines meeting at the solution: each line is
    # drawn through its endpoints over a window centred on the solution,
    # wide enough to show both intercepts. A line with b = 0 is vertical
    # (x = c/a); with a = 0 it is horizontal — both are drawn from the
    # equation itself, never from a fitted guess.
    _span = max(2.0, abs(x), abs(y))
    _x_lo, _x_hi = x - _span, x + _span
    _y_lo, _y_hi = y - _span, y + _span
    _lines = []
    for _a, _b, _c, _n in ((a1, b1, c1, 1), (a2, b2, c2, 2)):
        if _b != 0:
            _y0, _y1 = (_c - _a * _x_lo) / _b, (_c - _a * _x_hi) / _b
            _lines.append({"eq": _n, "x0": round(_x_lo, 4), "y0": round(_y0, 4),
                           "x1": round(_x_hi, 4), "y1": round(_y1, 4)})
        else:
            _xv = _c / _a
            _lines.append({"eq": _n, "x0": round(_xv, 4), "y0": round(_y_lo, 4),
                           "x1": round(_xv, 4), "y1": round(_y_hi, 4)})
    linear_plot = {
        "kind": "linear_system",
        "lines": _lines,
        "x_sol": x,
        "y_sol": y,
        "det": det,
        "x_min": round(_x_lo, 4),
        "x_max": round(_x_hi, 4),
        # The y window covers the drawn endpoints, not just the solution —
        # a steep line leaves the solution window quickly.
        "y_min": round(min([ln["y0"] for ln in _lines] + [ln["y1"] for ln in _lines] + [y]), 4),
        "y_max": round(max([ln["y0"] for ln in _lines] + [ln["y1"] for ln in _lines] + [y]), 4),
    }
    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [linear_plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="math.linear_system_2x2",
            module_version=VERSION,
            formula_id="cramer-rule",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="math.linear_system_2x2",
        version=VERSION,
        domain="mathematics",
        schema=LinearSystem2x2Input,
        fn=run,
        output_keys=["det", "x_sol", "y_sol"],
        formula_ids=[
            "matrix-determinant",
            "cramer-rule",
            "matrix-substitute",
        ],
    )
)
