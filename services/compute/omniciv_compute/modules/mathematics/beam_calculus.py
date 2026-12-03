"""math.beam_calculus — beam calculus: from load to moment to area
(Stewart, *Calculus*).

Method
------
A simply-supported beam (pin A + roller B) under a full-span uniform
load w. Differentiation and integration, both directions:

    V(x) = R_A - w·x              (differentiate the moment once)
    M(x) = R_A·x - w·x²/2         (integrate the shear once)
    R_A = R_B = wL/2              (symmetry — the reactions split wL evenly)
    M_max = wL²/8                 (at x = L/2, where V = 0)
    ∫₀ᴸ V dx = R_A·L - wL²/2 = 0  (the moment returns to zero — the beam closes)
    ∫₀ᴸ M dx = wL³/12            (the exact area under the moment diagram)

plus the two numerical estimates of that last area, on n equal intervals
of width h = L/n over the ordinates M_i = M(i·h):

    trapezoidal:  A ≈ h·(½M₀ + M₁ + … + M_{n-1} + ½M_n)
    Simpson:      A ≈ h/3·(M₀ + 4M₁ + 2M₂ + 4M₃ + … + M_n)

The end ordinates M₀ = M_n = 0 (simply-supported ends carry no moment),
so the trapezoidal ½-factors never change the sum. Simpson's rule is
exact here — it integrates any quadratic exactly, and M(x) under a UDL
IS a parabola — while the trapezoidal rule sits below the exact area by
(L·h²/12)·w for a sagging (concave-down) curve, because straight chords
cut across the bulge.

Codes
-----
* **Stewart — Calculus** — the governing textbook reference for
  differentiation, integration and the trapezoidal / Simpson rules. No
  clause, edition or page number is cited: these are method-level first
  principles, not code-specific paths, so the module carries no ``code``
  field.
* Left out and flagged: partial or triangular loads (the general beam
  module ``struct.beam_simply_supported`` already solves those — this
  module is the calculus lesson's own beam, full-span UDL only); no
  deflection (the beam equation is ``math.beam_ode``).

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.mathematics.beam_calculus import BeamCalculusInput
from ..structural._beam_plot import build_beam_plot

VERSION = "0.1.0"
_KN = "kN"
_KNM = "kN·m"
_KNM2 = "kN·m²"
_M = "m"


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


def run(model: BeamCalculusInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    L = model.span_m
    w = model.udl_kn_m
    n = model.intervals
    h = L / n

    R_A = w * L / 2.0
    R_B = R_A
    x_max = L / 2.0
    M_max_raw = w * L * L / 8.0
    area_V_raw = R_A * L - w * L * L / 2.0
    area_M_raw = w * L**3 / 12.0

    def moment(x: float) -> float:
        return R_A * x - w * x * x / 2.0

    ordinates = [moment(i * h) for i in range(n + 1)]
    trap_raw = h * (0.5 * ordinates[0] + sum(ordinates[1:-1]) + 0.5 * ordinates[-1])
    coeffs = [1 if i in (0, n) else (4 if i % 2 == 1 else 2) for i in range(n + 1)]
    simp_raw = h / 3.0 * sum(c * m for c, m in zip(coeffs, ordinates))

    M_max = round(M_max_raw, 3)
    area_V = round(area_V_raw, 3)
    area_M = round(area_M_raw, 3)
    area_trap = round(trap_raw, 3)
    area_simp = round(simp_raw, 3)

    # ── Step 1: support reaction ─────────────────────────────────────────────
    steps.append(_step(
        "Support reaction",
        r"R_A = \frac{wL}{2}",
        f"{_num(w)} kN/m × {_num(L)} m ÷ 2 = {_num(R_A)} kN",
        round(R_A, 3), _KN, "beam-reactions", cite,
        note="Symmetry: the two reactions split the total load evenly.",
    ))

    # ── Step 2: shear at midspan (the derivative test) ───────────────────────
    v_mid = R_A - w * x_max
    steps.append(_step(
        "Shear at midspan",
        r"V(x) = R_A - wx",
        f"V({_num(x_max)}) = {_num(R_A)} − {_num(w)} × {_num(x_max)} = {_num(round(v_mid, 3))} kN",
        round(v_mid, 3), _KN, "shear-function", cite,
        note="Shear is zero where the moment is largest — the derivative test in action.",
    ))

    # ── Step 3: where the moment is largest ──────────────────────────────────
    steps.append(_step(
        "Where the moment is largest",
        r"x = \frac{L}{2}",
        f"{_num(L)} ÷ 2 = {_num(x_max)} m",
        round(x_max, 3), _M, "max-moment-location", cite,
        note=f"dM/dx = V = 0 at x = {_num(x_max)} m, so the maximum sits at midspan.",
    ))

    # ── Step 4: maximum moment ───────────────────────────────────────────────
    steps.append(_step(
        "Maximum moment",
        r"M_{max} = \frac{wL^2}{8}",
        f"{_num(w)} × {_num(L)}² ÷ 8 = {_num(M_max)} kN·m",
        M_max, _KNM, "max-moment", cite,
        note=f"Check by substitution: M({_num(x_max)}) = {_num(R_A)} × {_num(x_max)} − {_num(w / 2)} × {_num(x_max)}² = {_num(round(R_A * x_max - w * x_max * x_max / 2.0, 3))} kN·m.",
    ))

    # ── Step 5: net area under the shear diagram ─────────────────────────────
    steps.append(_step(
        "Net area under the shear diagram",
        r"\int_0^L V\,dx = \left[R_A x - \frac{w}{2}x^2\right]_0^L",
        f"[{_num(R_A)}x − {_num(w / 2)}x²]₀^{_num(L)} = ({_num(R_A * L)} − {_num(w * L * L / 2.0)}) − 0 = {_num(area_V)} kN·m",
        area_V, _KNM, "shear-area", cite,
        note="The positive and negative shear areas cancel exactly — the beam closes.",
    ))

    # ── Step 6: trapezoidal estimate of the moment area ──────────────────────
    trap_err_pct = (area_M_raw - trap_raw) / area_M_raw * 100.0 if area_M_raw != 0 else 0.0
    trap_side = (
        f"{abs(trap_err_pct):.1f}% below the exact {_num(area_M)} — straight chords sit under a sagging (concave-down) parabola."
        if trap_raw < area_M_raw
        else f"{abs(trap_err_pct):.1f}% above the exact {_num(area_M)} — straight chords sit above a hogging (concave-up) parabola."
    )
    steps.append(_step(
        f"Area under the moment diagram (trapezoidal, h = {_num(h)} m)",
        r"A \approx h\left(\tfrac12 M_0 + M_1 + \cdots + M_{n-1} + \tfrac12 M_n\right)",
        f"{_num(h)} × ({' + '.join(_num(m) for m in ordinates)}) = {_num(area_trap)} kN·m²",
        area_trap, _KNM2, "trapezoidal", cite,
        note=trap_side,
    ))

    # ── Step 7: Simpson estimate of the moment area ──────────────────────────
    weighted = " + ".join(_num(c * m) for c, m in zip(coeffs, ordinates))
    steps.append(_step(
        "Area under the moment diagram (Simpson)",
        r"A \approx \frac{h}{3}\left(M_0 + 4M_1 + 2M_2 + 4M_3 + \cdots + M_n\right)",
        f"{_num(h)}/3 × ({weighted}) = {_num(area_simp)} kN·m²",
        area_simp, _KNM2, "simpson", cite,
        note="Exact here — Simpson's rule integrates a quadratic exactly.",
    ))

    # ── Checks ───────────────────────────────────────────────────────────────
    checks.assert_true(
        "shear_area_closes",
        abs(area_V_raw) <= 1e-6 * max(1.0, abs(R_A * L)),
        f"∫V dx = {_num(area_V)} kN·m over the full span — the positive and negative areas cancel.",
    )
    checks.assert_true(
        "simpson_matches_exact",
        abs(simp_raw - area_M_raw) <= 1e-6 * max(1.0, abs(area_M_raw)),
        f"{_num(area_simp)} kN·m² by Simpson's rule and by direct integration — a quadratic is integrated exactly.",
    )

    # ── Limitations ──────────────────────────────────────────────────────────
    limitations.append(
        "full-span uniform load only — partial or triangular loads need the general beam module (struct.beam_simply_supported)"
    )
    limitations.append(
        "Simpson's rule needs an even number of intervals; the trapezoidal rule works for any n"
    )

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "R_A", "symbol": "R_A", "value": round(R_A, 3), "unit": _KN, "classification": "result"},
        {"key": "R_B", "symbol": "R_B", "value": round(R_B, 3), "unit": _KN, "classification": "result"},
        {"key": "M_max", "symbol": "M_{max}", "value": M_max, "unit": _KNM, "classification": "result"},
        {"key": "area_V", "symbol": r"\int V\,dx", "value": area_V, "unit": _KNM, "classification": "result"},
        {"key": "area_M", "symbol": r"\int M\,dx", "value": area_M, "unit": _KNM2, "classification": "result"},
        {"key": "area_trap", "symbol": "A_{trap}", "value": area_trap, "unit": _KNM2, "classification": "intermediate"},
        {"key": "area_simpson", "symbol": "A_{Simp}", "value": area_simp, "unit": _KNM2, "classification": "intermediate"},
    ]

    parameters: list[dict] = [
        {"symbol": "L", "name": "Span between supports", "value": f"{L:g}", "unit": _M, "role": "given"},
        {"symbol": "w", "name": "Uniformly distributed load", "value": f"{w:g}", "unit": "kN/m", "role": "given"},
        {"symbol": "n", "name": "Equal intervals for the numerical rules", "value": f"{n}", "unit": "", "role": "given"},
        {"symbol": "R_A", "name": "Left support reaction", "value": f"{round(R_A, 3):g}", "unit": _KN, "role": "derived"},
        {"symbol": "R_B", "name": "Right support reaction", "value": f"{round(R_B, 3):g}", "unit": _KN, "role": "derived"},
        {"symbol": "M_{max}", "name": "Maximum sagging moment", "value": f"{M_max:g}", "unit": _KNM, "role": "derived"},
    ]

    assumptions = [
        "simply supported (pin + roller), statically determinate; full-span uniform load; self-weight excluded",
        "sign convention: sagging moment positive, shear positive upward on the left",
        f"numerical estimates use n = {n} intervals of width h = {_num(h)} m; Simpson's rule is exact for the quadratic moment diagram, so it matches the exact integral",
    ]

    # The same beam through the shared beam_diagram sampler (Group B's
    # _beam_plot): V(x) = R_A − wx, M(x) = R_A·x − w·x²/2, sampled at 25
    # points. No deflection curve — this module carries no EI (that is
    # math.beam_ode). Cross-checked against struct.beam_simply_supported
    # in the tests, as Group B's closed-form modules are.
    calc_plot = build_beam_plot(
        length=L,
        supports=[{"position": 0.0, "kind": "pin"}, {"position": L, "kind": "roller"}],
        point_loads=[],
        distributed_loads=[{"start": 0.0, "end": L, "w_start": w, "w_end": w}],
        reactions=[
            {"position": 0.0, "value": round(R_A, 3), "label": "R_A"},
            {"position": L, "value": round(R_B, 3), "label": "R_B"},
        ],
        v_at=lambda x, side: R_A - w * x,
        m_at=lambda x, side: R_A * x - w * x * x / 2.0,
        d_at=None,
        max_moment={"x": round(x_max, 4), "m": M_max},
        max_hogging=None,
        max_deflection=None,
    )
    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [calc_plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="math.beam_calculus",
            module_version=VERSION,
            formula_id="max-moment",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="math.beam_calculus",
        version=VERSION,
        domain="mathematics",
        schema=BeamCalculusInput,
        fn=run,
        output_keys=["R_A", "R_B", "M_max", "area_V", "area_M", "area_trap", "area_simpson"],
        formula_ids=[
            "beam-reactions",
            "shear-function",
            "max-moment-location",
            "max-moment",
            "shear-area",
            "trapezoidal",
            "simpson",
        ],
    )
)
