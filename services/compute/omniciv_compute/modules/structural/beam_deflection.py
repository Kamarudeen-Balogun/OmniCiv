"""struct.beam_deflection — closed-form elastic deflection of a prismatic
beam for one standard load case (Euler–Bernoulli, small deflections,
constant EI).

Method (textbook closed forms, E and I in consistent N–mm units:
w in kN/m = N/mm, P in kN = 1000 N, L in m = 1000 mm, EI in N·mm²):

    SS UDL:            δ_max = 5wL⁴/384EI            at x = L/2
    SS central point:  δ_max = PL³/48EI             at x = L/2
    SS point at a:     δ_at_load = Pa²b²/3EIL (b = L−a);
                       δ_max = Ps(L²−s²)^{3/2}/9√3EIL (s = min(a,b)),
                       at x = √((L²−s²)/3) from the nearer end's side
    Cantilever UDL:    δ_free = wL⁴/8EI             at the free end
    Cantilever point at free end: δ_free = PL³/3EI
    Cantilever point at a: δ_at_load = Pa³/3EI;
                       δ_free = Pa²(3L−a)/6EI
    Fixed–fixed UDL:   δ_max = wL⁴/384EI            at x = L/2
    Fixed–fixed central point: δ_max = PL³/192EI    at x = L/2

The headline result is the maximum downward deflection, the
span/deflection ratio L/δ and a check against a user-supplied limit
ratio (default 250 — a commonly used serviceability value, NOT a code
clause; supply the project's own limit).

Codes
-----
* **Euler–Bernoulli beam theory** — first principles, no code clause.
  The deflection limit is a user-supplied serviceability choice, not a
  code value, and is labelled as such.
* Relation to the existing modules: ``struct.beam_simply_supported``
  already computes δ_max by double integration of M/EI for arbitrary
  supports and load lists, and ``math.beam_ode`` integrates the SS-UDL
  case. This module is the chat-simple closed-form companion — one case,
  one load, E and I as plain numbers, the textbook formula as the worked
  step — so the answer can be checked by hand in one line. The SS-UDL
  golden below reproduces the beam_ode golden (8.44 mm) exactly.
* Left out and flagged: partial or triangular distributed loads,
  multiple loads in one run, continuous/propped beams, non-prismatic
  sections, shear deflection, creep/long-term deflection and dynamic
  effects.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import circle_section_props, rect_section_props
from ...core.validation import Checks
from ...schemas.structural.beam_deflection import BeamDeflectionInput
from ._beam_plot import build_beam_plot

VERSION = "0.1.0"
_MM = "mm"
_M = "m"
_KN = "kN"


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
    text = f"{float(v):f}"
    if "." in text:
        text = text.rstrip("0").rstrip(".")
    if text in ("", "-"):
        return "0"
    return text.replace("-", "−", 1) if text.startswith("-") else text


_CASE_NAMES = {
    "ss_udl": "Simply supported — full-span UDL",
    "ss_point_mid": "Simply supported — central point load",
    "ss_point": "Simply supported — point load at a from the left support",
    "cant_udl": "Cantilever — full-span UDL",
    "cant_point_end": "Cantilever — point load at the free end",
    "cant_point": "Cantilever — point load at a from the fixed end",
    "fixed_udl": "Fixed–fixed — full-span UDL",
    "fixed_point_mid": "Fixed–fixed — central point load",
}


def _beam_plot(model, EI, delta_mm, x_max_m):
    """Closed-form V(x)/M(x)/delta(x) diagram for this run's load case.
    The deflection curve is the same textbook closed form the headline
    delta_max comes from (its value at x_max_m is delta_mm, by
    construction); the shear/moment diagrams are the statics of the same
    case, cross-checked against struct.beam_simply_supported in
    test_beam_deflection.py. Fixing-moment signs follow the probe-verified
    convention (left wall +|M|, right wall −|M|); a tie between sagging
    and hogging extremes (fixed–fixed central point, |PL/8| both ends
    and midspan) reports the sagging moment as governing, as the beam
    module does."""
    L = model.span_m
    Lm = L * 1000.0
    case = model.case
    max_defl = {"x": round(x_max_m, 4), "y": round(delta_mm, 3)}

    if case == "ss_udl":
        w = model.w_kn_m

        def v_at(x, side):
            return w * L / 2.0 - w * x

        def m_at(x, side):
            return w * L * x / 2.0 - w * x * x / 2.0

        def d_at(x, side):
            xm = x * 1000.0
            return w * xm * (Lm ** 3 - 2.0 * Lm * xm ** 2 + xm ** 3) / (24.0 * EI)

        return build_beam_plot(
            length=L,
            supports=[{"position": 0.0, "kind": "pin"}, {"position": L, "kind": "roller"}],
            point_loads=[],
            distributed_loads=[{"start": 0.0, "end": L, "w_start": w, "w_end": w}],
            reactions=[
                {"position": 0.0, "value": w * L / 2.0, "label": "R_A"},
                {"position": L, "value": w * L / 2.0, "label": "R_B"},
            ],
            v_at=v_at, m_at=m_at, d_at=d_at,
            max_moment={"x": round(L / 2.0, 4), "m": round(w * L ** 2 / 8.0, 3)},
            max_hogging=None, max_deflection=max_defl,
        )
    if case == "ss_point_mid":
        P = model.P_kN
        PN = P * 1000.0

        def v_at(x, side):
            return P / 2.0 if x < L / 2.0 or (x == L / 2.0 and side == "left") else -P / 2.0

        def m_at(x, side):
            return P * x / 2.0 if x <= L / 2.0 else P * (L - x) / 2.0

        def d_at(x, side):
            xm = x * 1000.0
            if xm <= Lm / 2.0:
                return PN * xm * (3.0 * Lm ** 2 - 4.0 * xm ** 2) / (48.0 * EI)
            xr = Lm - xm
            return PN * xr * (3.0 * Lm ** 2 - 4.0 * xr ** 2) / (48.0 * EI)

        return build_beam_plot(
            length=L,
            supports=[{"position": 0.0, "kind": "pin"}, {"position": L, "kind": "roller"}],
            point_loads=[{"position": L / 2.0, "magnitude": P}],
            distributed_loads=[],
            reactions=[
                {"position": 0.0, "value": P / 2.0, "label": "R_A"},
                {"position": L, "value": P / 2.0, "label": "R_B"},
            ],
            v_at=v_at, m_at=m_at, d_at=d_at,
            max_moment={"x": round(L / 2.0, 4), "m": round(P * L / 4.0, 3)},
            max_hogging=None, max_deflection=max_defl,
        )
    if case == "ss_point":
        P = model.P_kN
        PN = P * 1000.0
        a = model.a_m
        a_mm = a * 1000.0
        b = L - a
        b_mm = Lm - a_mm
        r_a = P * b / L
        r_b = P * a / L

        def v_at(x, side):
            return r_a if x < a or (x == a and side == "left") else -r_b

        def m_at(x, side):
            return r_a * x if x <= a else r_b * (L - x)

        def d_at(x, side):
            xm = x * 1000.0
            if xm <= a_mm:
                return PN * b_mm * xm * (Lm ** 2 - xm ** 2 - b_mm ** 2) / (6.0 * EI * Lm)
            xr = Lm - xm
            return PN * a_mm * xr * (Lm ** 2 - xr ** 2 - a_mm ** 2) / (6.0 * EI * Lm)

        return build_beam_plot(
            length=L,
            supports=[{"position": 0.0, "kind": "pin"}, {"position": L, "kind": "roller"}],
            point_loads=[{"position": a, "magnitude": P}],
            distributed_loads=[],
            reactions=[
                {"position": 0.0, "value": r_a, "label": "R_A"},
                {"position": L, "value": r_b, "label": "R_B"},
            ],
            v_at=v_at, m_at=m_at, d_at=d_at,
            max_moment={"x": round(a, 4), "m": round(r_a * a, 3)},
            max_hogging=None, max_deflection=max_defl,
        )
    if case == "cant_udl":
        w = model.w_kn_m

        def v_at(x, side):
            return w * L - w * x

        def m_at(x, side):
            return -w * L ** 2 / 2.0 + w * L * x - w * x * x / 2.0

        def d_at(x, side):
            xm = x * 1000.0
            return w * xm ** 2 * (xm ** 2 - 4.0 * Lm * xm + 6.0 * Lm ** 2) / (24.0 * EI)

        return build_beam_plot(
            length=L,
            supports=[{"position": 0.0, "kind": "fixed"}],
            point_loads=[],
            distributed_loads=[{"start": 0.0, "end": L, "w_start": w, "w_end": w}],
            reactions=[{"position": 0.0, "value": w * L, "label": "R_A",
                        "moment": w * L ** 2 / 2.0}],
            v_at=v_at, m_at=m_at, d_at=d_at,
            max_moment={"x": 0.0, "m": round(-w * L ** 2 / 2.0, 3)},
            max_hogging={"x": 0.0, "m": round(-w * L ** 2 / 2.0, 3)},
            max_deflection=max_defl,
        )
    if case == "cant_point_end":
        P = model.P_kN
        PN = P * 1000.0

        def v_at(x, side):
            return P

        def m_at(x, side):
            return -P * (L - x)

        def d_at(x, side):
            xm = x * 1000.0
            return PN * xm ** 2 * (3.0 * Lm - xm) / (6.0 * EI)

        return build_beam_plot(
            length=L,
            supports=[{"position": 0.0, "kind": "fixed"}],
            point_loads=[{"position": L, "magnitude": P}],
            distributed_loads=[],
            reactions=[{"position": 0.0, "value": P, "label": "R_A", "moment": P * L}],
            v_at=v_at, m_at=m_at, d_at=d_at,
            max_moment={"x": 0.0, "m": round(-P * L, 3)},
            max_hogging={"x": 0.0, "m": round(-P * L, 3)},
            max_deflection=max_defl,
        )
    if case == "cant_point":
        P = model.P_kN
        PN = P * 1000.0
        a = model.a_m
        a_mm = a * 1000.0

        def v_at(x, side):
            return P if x < a or (x == a and side == "left") else 0.0

        def m_at(x, side):
            return -P * (a - x) if x < a else 0.0

        def d_at(x, side):
            xm = x * 1000.0
            if xm <= a_mm:
                return PN * xm ** 2 * (3.0 * a_mm - xm) / (6.0 * EI)
            return PN * a_mm ** 2 * (3.0 * xm - a_mm) / (6.0 * EI)

        return build_beam_plot(
            length=L,
            supports=[{"position": 0.0, "kind": "fixed"}],
            point_loads=[{"position": a, "magnitude": P}],
            distributed_loads=[],
            reactions=[{"position": 0.0, "value": P, "label": "R_A", "moment": P * a}],
            v_at=v_at, m_at=m_at, d_at=d_at,
            max_moment={"x": 0.0, "m": round(-P * a, 3)},
            max_hogging={"x": 0.0, "m": round(-P * a, 3)},
            max_deflection=max_defl,
        )
    if case == "fixed_udl":
        w = model.w_kn_m

        def v_at(x, side):
            return w * L / 2.0 - w * x

        def m_at(x, side):
            return -w * L ** 2 / 12.0 + w * L * x / 2.0 - w * x * x / 2.0

        def d_at(x, side):
            xm = x * 1000.0
            return w * xm ** 2 * (Lm - xm) ** 2 / (24.0 * EI)

        return build_beam_plot(
            length=L,
            supports=[{"position": 0.0, "kind": "fixed"}, {"position": L, "kind": "fixed"}],
            point_loads=[],
            distributed_loads=[{"start": 0.0, "end": L, "w_start": w, "w_end": w}],
            reactions=[
                {"position": 0.0, "value": w * L / 2.0, "label": "R_A",
                 "moment": w * L ** 2 / 12.0},
                {"position": L, "value": w * L / 2.0, "label": "R_B",
                 "moment": -w * L ** 2 / 12.0},
            ],
            v_at=v_at, m_at=m_at, d_at=d_at,
            max_moment={"x": 0.0, "m": round(-w * L ** 2 / 12.0, 3)},
            max_hogging={"x": 0.0, "m": round(-w * L ** 2 / 12.0, 3)},
            max_deflection=max_defl,
        )
    # fixed_point_mid
    P = model.P_kN
    PN = P * 1000.0

    def v_at(x, side):
        return P / 2.0 if x < L / 2.0 or (x == L / 2.0 and side == "left") else -P / 2.0

    def m_at(x, side):
        return -P * L / 8.0 + P * x / 2.0 if x <= L / 2.0 else -P * L / 8.0 + P * (L - x) / 2.0

    def d_at(x, side):
        xm = x * 1000.0
        if xm <= Lm / 2.0:
            return PN * xm ** 2 * (3.0 * Lm - 4.0 * xm) / (48.0 * EI)
        xr = Lm - xm
        return PN * xr ** 2 * (3.0 * Lm - 4.0 * xr) / (48.0 * EI)

    return build_beam_plot(
        length=L,
        supports=[{"position": 0.0, "kind": "fixed"}, {"position": L, "kind": "fixed"}],
        point_loads=[{"position": L / 2.0, "magnitude": P}],
        distributed_loads=[],
        reactions=[
            {"position": 0.0, "value": P / 2.0, "label": "R_A", "moment": P * L / 8.0},
            {"position": L, "value": P / 2.0, "label": "R_B", "moment": -P * L / 8.0},
        ],
        v_at=v_at, m_at=m_at, d_at=d_at,
        max_moment={"x": round(L / 2.0, 4), "m": round(P * L / 8.0, 3)},
        max_hogging={"x": 0.0, "m": round(-P * L / 8.0, 3)},
        max_deflection=max_defl,
    )


def run(model: BeamDeflectionInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []
    cite = standard_citation

    # H13 — lengths and the second moment of area in the units the exam
    # gave them, converted explicitly to the module's canonical m / mm⁴.
    if model.span_unit == "mm":
        span_m = model.span_m / 1000.0
        a_m = model.a_m / 1000.0 if model.a_m is not None else None
        model = model.model_copy(update={"span_m": span_m, "a_m": a_m})
        steps.append(_step(
            "Span in metres",
            r"L = L_{mm} / 1000",
            f"L = {model.span_m * 1000:g} mm ÷ 1000 = {span_m:g} m"
            + (f"; a = {model.a_m * 1000:g} mm ÷ 1000 = {a_m:g} m" if a_m is not None else ""),
            round(span_m, 3), _M, "unit-length-mm-m", cite,
            note="The exam drawing gives the span in mm; the calculation works in metres — the conversion is shown, not assumed.",
        ))
    if model.I_unit == "cm4" and model.I_mm4 is not None:
        I_mm4_given = model.I_mm4
        model = model.model_copy(update={"I_mm4": I_mm4_given * 10_000.0})
        steps.append(_step(
            "Second moment of area in mm⁴",
            r"I = I_{cm^4} \times 10^4",
            f"I = {I_mm4_given:g} cm⁴ × 10⁴ = {I_mm4_given * 10_000.0:g} mm⁴",
            I_mm4_given * 10_000.0, "mm⁴", "unit-inertia-cm4-mm4", cite,
            note="Steel tables state I in cm⁴; 1 cm = 10 mm, so 1 cm⁴ = 10⁴ mm⁴.",
        ))

    L_mm = model.span_m * 1000.0
    # ── H12: I from the section dimensions when given ───────────────────────
    if model.section is not None:
        props = (
            rect_section_props(model.section.b_mm, model.section.h_mm)
            if model.section.shape == "rectangle"
            else circle_section_props(model.section.d_mm)
        )
        I_mm4 = props["I_mm4"]
        steps.extend(s for s in props["steps"] if s["formula_id"].endswith("-inertia"))
    else:
        I_mm4 = model.I_mm4
    EI = model.E_MPa * I_mm4  # N·mm² (MPa = N/mm²)
    case = model.case

    steps.append(_step(
        "Flexural rigidity EI",
        r"EI = E \cdot I",
        f"EI = {_num(model.E_MPa)} × {_num(I_mm4)} = {_num(EI)} N·mm²",
        round(EI, 3), "N·mm²", "beam_defl_ei", cite,
        note="E in MPa (N/mm²) times I in mm⁴ gives EI in N·mm² — consistent with loads in N and lengths in mm.",
    ))

    delta_mm = None
    delta_at_load_mm = None
    x_max_m = None
    formula = ""
    substituted = ""

    if case == "ss_udl":
        w = model.w_kn_m  # kN/m = N/mm
        delta_mm = 5.0 * w * L_mm**4 / (384.0 * EI)
        x_max_m = model.span_m / 2.0
        formula = r"\delta_{max} = \frac{5wL^4}{384EI}"
        substituted = f"δ_max = 5 × {_num(w)} × {_num(model.span_m * 1000)}⁴ ÷ (384 × {_num(EI)}) = {_num(round(delta_mm, 3))} mm"
    elif case == "ss_point_mid":
        P = model.P_kN * 1000.0
        delta_mm = P * L_mm**3 / (48.0 * EI)
        x_max_m = model.span_m / 2.0
        formula = r"\delta_{max} = \frac{PL^3}{48EI}"
        substituted = f"δ_max = {_num(P)} × {_num(L_mm)}³ ÷ (48 × {_num(EI)}) = {_num(round(delta_mm, 3))} mm"
    elif case == "ss_point":
        P = model.P_kN * 1000.0
        a_mm = model.a_m * 1000.0
        b_mm = L_mm - a_mm
        s_mm = min(a_mm, b_mm)
        delta_at_load_mm = P * a_mm**2 * b_mm**2 / (3.0 * EI * L_mm)
        delta_mm = P * s_mm * (L_mm**2 - s_mm**2) ** 1.5 / (9.0 * math.sqrt(3.0) * EI * L_mm)
        x_max_m = math.sqrt((L_mm**2 - s_mm**2) / 3.0) / 1000.0
        if model.a_m < model.span_m / 2.0:
            x_max_m = model.span_m - x_max_m
        formula = r"\delta_{max} = \frac{Ps(L^2-s^2)^{3/2}}{9\sqrt{3}\,EIL},\quad s = \min(a, b)"
        substituted = (f"a = {_num(model.a_m * 1000)} mm, b = {_num(b_mm)} mm, s = {_num(s_mm)} mm; "
                       f"δ at the load = {_num(round(delta_at_load_mm, 3))} mm; "
                       f"δ_max = {_num(round(delta_mm, 3))} mm at x = {_num(round(x_max_m, 3))} m")
    elif case == "cant_udl":
        w = model.w_kn_m
        delta_mm = w * L_mm**4 / (8.0 * EI)
        x_max_m = model.span_m
        formula = r"\delta_{free} = \frac{wL^4}{8EI}"
        substituted = f"δ_free = {_num(w)} × {_num(L_mm)}⁴ ÷ (8 × {_num(EI)}) = {_num(round(delta_mm, 3))} mm"
    elif case == "cant_point_end":
        P = model.P_kN * 1000.0
        delta_mm = P * L_mm**3 / (3.0 * EI)
        x_max_m = model.span_m
        formula = r"\delta_{free} = \frac{PL^3}{3EI}"
        substituted = f"δ_free = {_num(P)} × {_num(L_mm)}³ ÷ (3 × {_num(EI)}) = {_num(round(delta_mm, 3))} mm"
    elif case == "cant_point":
        P = model.P_kN * 1000.0
        a_mm = model.a_m * 1000.0
        delta_at_load_mm = P * a_mm**3 / (3.0 * EI)
        delta_mm = P * a_mm**2 * (3.0 * L_mm - a_mm) / (6.0 * EI)
        x_max_m = model.span_m
        formula = r"\delta_{free} = \frac{Pa^2(3L-a)}{6EI}"
        substituted = (f"δ at the load = {_num(P)} × {_num(a_mm)}³ ÷ (3 × {_num(EI)}) = {_num(round(delta_at_load_mm, 3))} mm; "
                       f"δ_free = {_num(round(delta_mm, 3))} mm at the free end")
    elif case == "fixed_udl":
        w = model.w_kn_m
        delta_mm = w * L_mm**4 / (384.0 * EI)
        x_max_m = model.span_m / 2.0
        formula = r"\delta_{max} = \frac{wL^4}{384EI}"
        substituted = f"δ_max = {_num(w)} × {_num(L_mm)}⁴ ÷ (384 × {_num(EI)}) = {_num(round(delta_mm, 3))} mm"
    else:  # fixed_point_mid
        P = model.P_kN * 1000.0
        delta_mm = P * L_mm**3 / (192.0 * EI)
        x_max_m = model.span_m / 2.0
        formula = r"\delta_{max} = \frac{PL^3}{192EI}"
        substituted = f"δ_max = {_num(P)} × {_num(L_mm)}³ ÷ (192 × {_num(EI)}) = {_num(round(delta_mm, 3))} mm"

    steps.append(_step(
        f"Maximum deflection — {_CASE_NAMES[case]}",
        formula,
        substituted,
        round(delta_mm, 3), _MM, "beam_defl_value", cite,
        note=f"Maximum downward deflection {_num(round(delta_mm, 3))} mm at x = {_num(round(x_max_m, 3))} m from the left support (fixed end for a cantilever)."
        + (f" Deflection at the load itself is {_num(round(delta_at_load_mm, 3))} mm." if delta_at_load_mm is not None else ""),
    ))

    # ── Span/deflection ratio and the user-supplied limit ────────────────────
    ratio = L_mm / delta_mm if delta_mm > 0 else float("inf")
    allow_mm = L_mm / model.limit_ratio
    utilisation = delta_mm / allow_mm
    steps.append(_step(
        "Span/deflection ratio and limit check",
        r"\frac{L}{\delta},\quad \delta_{allow} = \frac{L}{\mathrm{limit}}",
        f"L/δ = {_num(L_mm)} ÷ {_num(round(delta_mm, 3))} = {_num(round(ratio, 1))} (span/{_num(round(ratio, 1))}); "
        f"δ_allow = {_num(L_mm)} ÷ {_num(model.limit_ratio)} = {_num(round(allow_mm, 2))} mm → utilisation {_num(round(utilisation, 3))}",
        round(ratio, 1), "", "beam_defl_limit", cite,
        note="The limit ratio is a user-supplied serviceability choice (default 250), NOT a code clause — supply the project's own limit.",
    ))

    checks.assert_true(
        "deflection_positive",
        delta_mm > 0,
        f"deflection {_num(round(delta_mm, 3))} mm is positive and downward",
    )
    checks.assert_true(
        "deflection_within_limit",
        utilisation <= 1.0,
        f"δ = {_num(round(delta_mm, 3))} mm against δ_allow = {_num(round(allow_mm, 2))} mm (span/{model.limit_ratio:g}) — utilisation {_num(round(utilisation, 3))}",
    )

    limitations.append(
        "one load case per run — partial or triangular distributed loads, multiple loads and continuous/propped beams stay with the general beam module (struct.beam_simply_supported)"
    )
    limitations.append(
        "Euler–Bernoulli only: shear deflection, creep/long-term deflection and dynamic effects are not included; EI is constant along the span"
    )
    limitations.append(
        "the deflection limit is a user-supplied serviceability choice (default span/250), not a code clause"
    )

    results: list[dict] = [
        {"key": "delta_max_mm", "symbol": r"\delta_{max}", "value": round(delta_mm, 3), "unit": _MM, "classification": "result"},
        {"key": "delta_at_load_mm", "symbol": r"\delta_{load}", "value": round(delta_at_load_mm, 3) if delta_at_load_mm is not None else round(delta_mm, 3), "unit": _MM, "classification": "result"},
        {"key": "x_max_m", "symbol": "x_{max}", "value": round(x_max_m, 3), "unit": _M, "classification": "result"},
        {"key": "span_deflection_ratio", "symbol": "L/\\delta", "value": round(ratio, 1), "unit": "", "classification": "result"},
        {"key": "delta_allow_mm", "symbol": r"\delta_{allow}", "value": round(allow_mm, 2), "unit": _MM, "classification": "result"},
        {"key": "utilisation", "symbol": "U", "value": round(utilisation, 3), "unit": "", "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "case", "name": "Load case", "value": _CASE_NAMES[case], "unit": "", "role": "given"},
        {"symbol": "L", "name": "Span", "value": f"{model.span_m:g}", "unit": _M, "role": "given"},
        {"symbol": "E", "name": "Young's modulus", "value": f"{model.E_MPa:g}", "unit": "MPa", "role": "given"},
        {"symbol": "I", "name": "Second moment of area", "value": f"{I_mm4:g}", "unit": "mm⁴", "role": "derived" if (model.section is not None or model.I_unit != "mm4") else "given"},
        {"symbol": "EI", "name": "Flexural rigidity", "value": f"{EI:g}", "unit": "N·mm²", "role": "derived"},
    ]
    if model.w_kn_m is not None:
        parameters.append({"symbol": "w", "name": "Uniformly distributed load", "value": f"{model.w_kn_m:g}", "unit": "kN/m", "role": "given"})
    if model.P_kN is not None:
        parameters.append({"symbol": "P", "name": "Point load", "value": f"{model.P_kN:g}", "unit": _KN, "role": "given"})
    if model.a_m is not None:
        parameters.append({"symbol": "a", "name": "Load position from the left support / fixed end", "value": f"{model.a_m:g}", "unit": _M, "role": "given"})
    parameters.append({"symbol": r"\delta_{max}", "name": "Maximum downward deflection", "value": f"{round(delta_mm, 3):g}", "unit": _MM, "role": "derived"})
    parameters.append({"symbol": "L/\\delta", "name": "Span/deflection ratio", "value": f"{round(ratio, 1):g}", "unit": "", "role": "derived"})
    parameters.append({"symbol": "U", "name": "Deflection utilisation against the supplied limit", "value": f"{round(utilisation, 3):g}", "unit": "", "role": "derived"})

    assumptions = [
        "small deflections; prismatic, linear-elastic beam; EI constant along the span",
        "Euler–Bernoulli beam theory — shear deflection is not included",
        "downward loads positive; the deflection is reported as a downward magnitude",
        "the deflection limit is a user-supplied serviceability choice (default span/250), not a code clause",
    ]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [_beam_plot(model, EI, delta_mm, x_max_m)],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.beam_deflection",
            module_version=VERSION,
            formula_id="beam_defl_value",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.beam_deflection",
        version=VERSION,
        domain="structural",
        schema=BeamDeflectionInput,
        fn=run,
        output_keys=["delta_max_mm", "delta_at_load_mm", "x_max_m", "span_deflection_ratio", "delta_allow_mm", "utilisation"],
        formula_ids=["beam_defl_ei", "beam_defl_value", "beam_defl_limit"],
    )
)
