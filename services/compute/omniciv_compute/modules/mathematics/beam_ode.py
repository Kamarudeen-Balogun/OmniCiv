"""math.beam_ode — the beam equation: integrating to the deflection
(Kreyszig, *Advanced Engineering Mathematics*, Part A).

Method
------
The same 6 m beam as the calculus lesson, now as a differential
equation. With y measured upward and sagging moment positive:

    EI·y″ = M(x) = R_A·x − w·x²/2          (second-order: two integrations)
    EI·y′ = (R_A/2)x² − (w/6)x³ + C₁       (the slope — one constant)
    EI·y  = (R_A/6)x³ − (w/24)x⁴ + C₁x + C₂ (the deflection — two constants)

The supports do not settle, so y(0) = 0 gives C₂ = 0 and y(L) = 0 fixes
C₁ = wL³/24 − R_A·L²/6. At midspan EI·y = −168.75 kN·m³ for the golden
beam, so with the assumed EI the deflection is 8.44 mm downward — the
negative sign is the convention (y upward), not the physics. The slope
at the left support is y′(0) = C₁/EI. Cross-checked against the
standard closed form δ = 5wL⁴/384EI, and against the general beam
module (``struct.beam_simply_supported``), which double-integrates M/EI
numerically and returns δ_max = 8.437 mm for the same inputs.

Codes
-----
* **Kreyszig — Advanced Engineering Mathematics** — the governing
  textbook reference for second-order linear ODEs and their boundary
  conditions. No clause, edition or page number is cited: these are
  method-level first principles, not code-specific paths, so the module
  carries no ``code`` field.
* Left out and flagged: any beam other than simply-supported under a
  full-span UDL (the closed form is for this load case only — other
  beams stay with ``struct.beam_simply_supported``); EI is an ASSUMED
  input for the worked example, not a measured value.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

from fractions import Fraction

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.mathematics.beam_ode import BeamOdeInput
from ..structural._beam_plot import build_beam_plot

VERSION = "0.1.0"
_KNM2 = "kN·m²"
_MM = "mm"
_RAD = "rad"
_M = "m"


def _step(label, expression, substituted, value, unit, formula_id, citation, note=None):
    s = {
        "label": label,
        "expression": expression,
        "substituted": substituted,
    }
    if value is not None:
        s["value"] = value
    if unit is not None:
        s["unit"] = unit
    s["formula_id"] = formula_id
    s["citation"] = citation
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


def _frac(num: float, den: float) -> str:
    """A coefficient as a reduced fraction (``5/3`` for 10/6), parenthesised
    when it is a fraction — so the substituted lines read as the hand
    example writes them (``(5/3)x³``, ``(5/12)x⁴``)."""
    f = (Fraction(num).limit_denominator(1000) / Fraction(den)).limit_denominator(1000)
    text = f"{f.numerator}" if f.denominator == 1 else f"{f.numerator}/{f.denominator}"
    if text.startswith("-"):
        text = text.replace("-", "−", 1)
    return f"({text})" if "/" in text else text


def _minus(a: float, b: float) -> str:
    """Render ``a − b`` with the sign carried by the operator, never by a
    doubled ``− −`` (``1080 − 540``, not ``1080 − −540``)."""
    return f"{_num(a)} − {_num(b)}" if b >= 0 else f"{_num(a)} + {_num(-b)}"


def run(model: BeamOdeInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    L = model.span_m
    w = model.udl_kn_m
    EI = model.ei_knm2

    R_A = w * L / 2.0
    x_mid = L / 2.0
    # EI·y(L) = (R_A/6)L³ − (w/24)L⁴ + C₁L + C₂; y(0) = 0 gives C₂ = 0,
    # y(L) = 0 then fixes C₁.
    t1 = R_A * L**3 / 6.0
    t2 = w * L**4 / 24.0
    C1_raw = -(t1 - t2) / L
    C2_raw = 0.0
    # EI·y at midspan (negative: y is measured upward, the beam sags down).
    EI_y_mid_raw = (R_A / 6.0) * x_mid**3 - (w / 24.0) * x_mid**4 + C1_raw * x_mid + C2_raw
    delta_m_raw = abs(EI_y_mid_raw) / EI
    delta_mm_raw = delta_m_raw * 1000.0
    slope_A_raw = C1_raw / EI
    closed_mm_raw = 5.0 * w * L**4 / (384.0 * EI) * 1000.0

    C1 = round(C1_raw, 3)
    delta_mm = round(delta_mm_raw, 2)
    slope_A = round(slope_A_raw, 6)

    # ── Step 1: the beam equation ────────────────────────────────────────────
    steps.append(_step(
        "The beam equation",
        r"EI\,y'' = M(x) = R_A x - \frac{w}{2}x^2",
        f"M(x) = {_num(R_A)}x − {_num(w / 2)}x² kN·m from the calculus lesson",
        None, None, "beam-ode-setup", cite,
        note="Second-order: two integrations, two constants, two boundary conditions.",
    ))

    # ── Step 2: first integration — the slope ────────────────────────────────
    steps.append(_step(
        "First integration — the slope",
        r"EI\,y' = \frac{R_A}{2}x^2 - \frac{w}{6}x^3 + C_1",
        f"∫({_num(R_A)}x − {_num(w / 2)}x²)dx = {_num(R_A / 2)}x² − {_frac(w, 6)}x³ + C₁",
        None, None, "beam-ode-slope", cite,
        note="One constant of integration appears; the supports will fix it.",
    ))

    # ── Step 3: second integration — the deflection ──────────────────────────
    steps.append(_step(
        "Second integration — the deflection",
        r"EI\,y = \frac{R_A}{6}x^3 - \frac{w}{24}x^4 + C_1 x + C_2",
        f"∫({_num(R_A / 2)}x² − {_frac(w, 6)}x³ + C₁)dx = {_num(R_A / 6)}x³ − {_frac(w, 24)}x⁴ + C₁x + C₂",
        None, None, "beam-ode-deflection", cite,
        note="Two constants now — one per integration.",
    ))

    # ── Step 4: constants from the boundary conditions ───────────────────────
    steps.append(_step(
        "Constants from the boundary conditions",
        f"y(0) = 0,\\quad y({_num(L)}) = 0",
        f"y(0) = 0 gives C₂ = 0; y({_num(L)}) = 0 gives {_minus(t1, t2)} + {_num(L)}C₁ = 0, so C₁ = {_num(C1)} kN·m²",
        C1, _KNM2, "beam-ode-constants", cite,
        note="The supports do not settle — that is what fixes both constants.",
    ))

    # ── Step 5: midspan deflection ───────────────────────────────────────────
    steps.append(_step(
        "Midspan deflection",
        r"\delta_{mid} = \frac{|EI\,y|_{mid}}{EI}",
        f"{_num(abs(EI_y_mid_raw))} ÷ {_num(EI)} = {_num(round(delta_m_raw, 5))} m = {_num(delta_mm)} mm downward",
        delta_mm, _MM, "beam-ode-value", cite,
        note=f"Check: 5wL⁴/384EI = 5 × {_num(w)} × {_num(L)}⁴ ÷ (384 × {_num(EI)}) = {_num(round(closed_mm_raw, 2))} mm — the same answer by the standard formula.",
    ))

    # ── Checks ───────────────────────────────────────────────────────────────
    checks.assert_true(
        "matches_standard_formula",
        abs(closed_mm_raw - delta_mm_raw) <= 1e-6 * max(1.0, abs(delta_mm_raw)),
        f"5wL⁴/384EI gives {_num(round(closed_mm_raw, 2))} mm — the integration and the closed form agree.",
    )
    EI_y_L_raw = t1 - t2 + C1_raw * L + C2_raw
    checks.assert_true(
        "deflection_zero_at_supports",
        abs(C2_raw) <= 1e-9 and abs(EI_y_L_raw) <= 1e-6 * max(1.0, abs(t1)),
        f"y(0) = y({_num(L)}) = 0 by construction — the boundary conditions hold.",
    )

    # ── Limitations ──────────────────────────────────────────────────────────
    limitations.append(
        "simply-supported beam under a full-span uniform load only — any other beam stays with the general beam module (struct.beam_simply_supported)"
    )
    limitations.append(
        "the closed-form check 5wL⁴/384EI applies to this load case only; EI is assumed for the worked example, not measured"
    )

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "C1", "symbol": "C_1", "value": C1, "unit": _KNM2, "classification": "intermediate"},
        {"key": "delta_mid", "symbol": r"\delta_{mid}", "value": delta_mm, "unit": _MM, "classification": "result"},
        {"key": "slope_A", "symbol": "y'(0)", "value": slope_A, "unit": _RAD, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "L", "name": "Span between supports", "value": f"{L:g}", "unit": _M, "role": "given"},
        {"symbol": "w", "name": "Uniformly distributed load", "value": f"{w:g}", "unit": "kN/m", "role": "given"},
        {"symbol": "EI", "name": "Flexural rigidity (assumed)", "value": f"{EI:g}", "unit": _KNM2, "role": "given"},
        {"symbol": "C_1", "name": "First integration constant", "value": f"{C1:g}", "unit": _KNM2, "role": "derived"},
        {"symbol": r"\delta_{mid}", "name": "Midspan deflection (downward)", "value": f"{delta_mm:g}", "unit": _MM, "role": "derived"},
        {"symbol": "y'(0)", "name": "Slope at the left support", "value": f"{slope_A:g}", "unit": _RAD, "role": "derived"},
    ]

    assumptions = [
        "small deflections; prismatic, linear-elastic beam; EI constant along the span",
        f"sign convention: y measured upward, sagging moment positive — so the sagging deflection comes out negative (downward {_num(delta_mm)} mm); results report the downward magnitude",
        f"EI = {_num(EI)} kN·m² is assumed for this worked example, not measured",
        "the deflection agrees with the general beam module (struct.beam_simply_supported), which double-integrates M/EI numerically and returns the same δ_max to rounding",
    ]

    # The same beam through the shared beam_diagram sampler: V/M from the
    # calculus lesson, and the deflection from this module's own integration
    # — EI·y(x) = (R_A/6)x³ − (w/24)x⁴ + C₁x, downward-positive in mm.
    # Its midspan peak is the headline δ_mid, cross-checked against
    # struct.beam_simply_supported in the tests.
    def _d_at(x, side):
        _eiy = (R_A / 6.0) * x**3 - (w / 24.0) * x**4 + C1_raw * x + C2_raw
        return abs(_eiy) / EI * 1000.0

    ode_plot = build_beam_plot(
        length=L,
        supports=[{"position": 0.0, "kind": "pin"}, {"position": L, "kind": "roller"}],
        point_loads=[],
        distributed_loads=[{"start": 0.0, "end": L, "w_start": w, "w_end": w}],
        reactions=[
            {"position": 0.0, "value": round(R_A, 3), "label": "R_A"},
            {"position": L, "value": round(R_A, 3), "label": "R_B"},
        ],
        v_at=lambda x, side: R_A - w * x,
        m_at=lambda x, side: R_A * x - w * x * x / 2.0,
        d_at=_d_at,
        max_moment={"x": round(x_mid, 4), "m": round(w * L * L / 8.0, 3)},
        max_hogging=None,
        max_deflection={"x": round(x_mid, 4), "y": delta_mm},
    )
    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [ode_plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="math.beam_ode",
            module_version=VERSION,
            formula_id="beam-ode-setup",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="math.beam_ode",
        version=VERSION,
        domain="mathematics",
        schema=BeamOdeInput,
        fn=run,
        output_keys=["C1", "delta_mid", "slope_A"],
        formula_ids=[
            "beam-ode-setup",
            "beam-ode-slope",
            "beam-ode-deflection",
            "beam-ode-constants",
            "beam-ode-value",
        ],
    )
)
