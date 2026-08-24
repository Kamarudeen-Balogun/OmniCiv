"""struct.beam_simply_supported — reactions, shear & bending-moment diagrams.

Simply-supported prismatic beam (pin at A, roller at B) under downward point
loads Pᵢ at aᵢ and/or a full-span uniformly distributed load w. Solved from
static equilibrium alone (ΣFy = 0, ΣM = 0):

    R_B = ( Σ Pᵢ·aᵢ + ½ w L² ) / L        (ΣM_A = 0)
    R_A = ( Σ Pᵢ + w L ) − R_B            (ΣF_y = 0)
    V(x) = R_A − w·x − Σ_{aᵢ<x} Pᵢ
    M(x) = R_A·x − ½ w x² − Σ_{aᵢ≤x} Pᵢ·(x − aᵢ)

Deterministic, unit-safe, self-checking. Returns a full Worked Calculation
(`steps[]`) plus the sampled shear/moment diagrams for plotting. The maximum
moment is found exactly — at each point-load station and at the zero-shear
point of every UDL segment — never by eyeballing the sampled curve. The LLM
must never reproduce this math itself (docs/GUARDRAILS.md §4).
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.units import magnitude, quantity
from ...core.validation import Checks
from ...schemas.structural.beam import BeamInput

VERSION = "0.1.0"
_LEN = "m"
_FORCE = "kN"
_MOMENT = "kN·m"
_UDL = "kN/m"
_EPS = 1e-9


def _stations(length: float, load_positions: list[float], n: int = 60) -> list[float]:
    """Evenly spaced sample points, unioned with the exact load positions and
    the two ends, so the diagrams are faithful at every discontinuity."""
    grid = [length * i / n for i in range(n + 1)]
    xs = sorted({0.0, length, *load_positions, *grid})
    return [x for x in xs if -_EPS <= x <= length + _EPS]


def run(model: BeamInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    # 0. Read inputs into a common unit system (unit-safe via pint).
    length = magnitude(quantity(model.span.model_dump()), _LEN)
    checks.assert_true("span_positive", length > 0, "span L must be > 0")
    w = magnitude(quantity(model.udl.model_dump()), _UDL) if model.udl is not None else 0.0
    checks.non_negative("udl_non_negative", w, "w")

    loads: list[tuple[float, float]] = []  # (P, a)
    for i, pl in enumerate(model.point_loads):
        p = magnitude(quantity(pl.magnitude.model_dump()), _FORCE)
        a = magnitude(quantity(pl.position.model_dump()), _LEN)
        checks.in_range(f"load_pos_on_span[{i}]", a, 0.0, length, f"load {i + 1} position a")
        loads.append((p, a))

    sum_p = sum(p for p, _ in loads)
    w_total = sum_p + w * length

    # 1. Total applied load.
    steps.append(
        {
            "label": "Total applied load",
            "expression": r"W = \sum P_i + w\,L",
            "substituted": f"W = {sum_p:g} + {w:g}·{length:g} = {w_total:g} kN",
            "value": round(w_total, 3),
            "unit": _FORCE,
        }
    )

    # 2. Right reaction from moments about A.
    m_about_a = sum(p * a for p, a in loads) + w * length * length / 2.0
    r_b = m_about_a / length
    steps.append(
        {
            "label": "Right reaction (ΣM_A = 0)",
            "expression": r"R_B = \dfrac{\sum P_i\,a_i + \tfrac{1}{2}\,w\,L^2}{L}",
            "substituted": f"R_B = ({sum(p * a for p, a in loads):g} + {w * length * length / 2:g}) / {length:g}",
            "value": round(r_b, 3),
            "unit": _FORCE,
            "formula_id": "beam_statics",
            "citation": standard_citation,
        }
    )

    # 3. Left reaction from vertical equilibrium.
    r_a = w_total - r_b
    steps.append(
        {
            "label": "Left reaction (ΣF_y = 0)",
            "expression": r"R_A = W - R_B",
            "substituted": f"R_A = {w_total:g} − {r_b:g}",
            "value": round(r_a, 3),
            "unit": _FORCE,
            "formula_id": "beam_statics",
            "citation": standard_citation,
        }
    )

    # 4. Independent equilibrium check: moments about B must close to zero.
    m_about_b = r_a * length - sum(p * (length - a) for p, a in loads) - w * length * (length / 2.0)
    tol = 1e-6 * max(1.0, abs(r_a) * length)
    checks.assert_true("moment_equilibrium", abs(m_about_b) < tol, "ΣM_B = 0 (equilibrium closes)")
    steps.append(
        {
            "label": "Equilibrium check (ΣM_B = 0)",
            "expression": r"\sum M_B = R_A L - \sum P_i (L - a_i) - \tfrac{1}{2}\,w\,L^2",
            "substituted": f"ΣM_B = {m_about_b:.3g} kN·m  (→ 0, closes)",
            "value": round(m_about_b, 6),
            "unit": _MOMENT,
        }
    )

    # Shear (with jumps) and bending moment as functions of x.
    def v_left(x: float) -> float:  # just left of x → loads strictly to the left
        return r_a - w * x - sum(p for p, a in loads if a < x - _EPS)

    def v_right(x: float) -> float:  # just right of x → loads at or to the left
        return r_a - w * x - sum(p for p, a in loads if a <= x + _EPS)

    def moment(x: float) -> float:
        return r_a * x - w * x * x / 2.0 - sum(p * (x - a) for p, a in loads if a <= x + _EPS)

    xs = _stations(length, [a for _, a in loads])
    load_pos = {round(a, 9) for _, a in loads}

    shear: list[dict] = []
    for x in xs:
        if round(x, 9) in load_pos and _EPS < x < length - _EPS:
            shear.append({"x": round(x, 4), "v": round(v_left(x), 4)})   # top of the step
            shear.append({"x": round(x, 4), "v": round(v_right(x), 4)})  # bottom of the step
        else:
            shear.append({"x": round(x, 4), "v": round(v_right(x), 4)})
    moment_pts = [{"x": round(x, 4), "m": round(moment(x), 4)} for x in xs]

    # 5. Maximum bending moment — exact candidate set (never eyeballed):
    #    load stations, the two ends, and the zero-shear point of each UDL segment.
    candidates = {0.0, length, *(a for _, a in loads)}
    if w > _EPS:
        bounds = sorted({0.0, length, *(a for _, a in loads)})
        for lo, hi in zip(bounds, bounds[1:]):
            c = r_a - sum(p for p, a in loads if a <= lo + _EPS)  # V = c − w·x on this segment
            x_star = c / w
            if lo - _EPS <= x_star <= hi + _EPS:
                candidates.add(x_star)
    m_max_x = max(candidates, key=moment)
    m_max = moment(m_max_x)
    steps.append(
        {
            "label": "Maximum bending moment",
            "expression": r"M_{max} = \max_x\;\Big[R_A x - \tfrac{1}{2} w x^2 - \sum P_i \langle x - a_i\rangle\Big]",
            "substituted": f"M_max = {m_max:g} kN·m  at  x = {m_max_x:g} m",
            "value": round(m_max, 3),
            "unit": _MOMENT,
            "formula_id": "beam_statics",
            "citation": standard_citation,
        }
    )
    checks.non_negative("max_moment_non_negative", m_max, "M_max")

    v_max = max((abs(pt["v"]) for pt in shear), default=abs(r_a))

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": [
            {"key": "R_A", "symbol": "R_A", "value": round(r_a, 3), "unit": _FORCE, "classification": "result"},
            {"key": "R_B", "symbol": "R_B", "value": round(r_b, 3), "unit": _FORCE, "classification": "result"},
            {"key": "M_max", "symbol": "M_max", "value": round(m_max, 3), "unit": _MOMENT, "classification": "result"},
            {"key": "V_max", "symbol": "V_max", "value": round(v_max, 3), "unit": _FORCE, "classification": "result"},
        ],
        # Nomenclature: declare every symbol before the derivation runs.
        "parameters": [
            {"symbol": "L", "name": "Span between supports", "value": f"{length:g}", "unit": _LEN, "role": "given"},
            *(
                [{"symbol": "w", "name": "Uniformly distributed load", "value": f"{w:g}", "unit": _UDL, "role": "given"}]
                if w > _EPS
                else []
            ),
            *[
                {
                    "symbol": f"P_{i + 1}",
                    "name": f"Point load {i + 1} at a = {a:g} m",
                    "value": f"{p:g}",
                    "unit": _FORCE,
                    "role": "given",
                }
                for i, (p, a) in enumerate(loads)
            ],
            {"symbol": "R_A", "name": "Left support reaction", "value": f"{r_a:.3g}", "unit": _FORCE, "role": "derived"},
            {"symbol": "R_B", "name": "Right support reaction", "value": f"{r_b:.3g}", "unit": _FORCE, "role": "derived"},
            {"symbol": "M_{max}", "name": "Maximum sagging moment", "value": f"{m_max:.3g}", "unit": _MOMENT, "role": "derived"},
        ],
        "assumptions": [
            "simply supported (pin + roller), statically determinate",
            "small deflections; prismatic, linear-elastic beam",
            "downward loads; self-weight excluded unless given",
        ],
        "steps": steps,
        "plots": [
            {
                "kind": "beam_diagram",
                "format": "svg",
                "storage_path": None,  # TODO: render with matplotlib in implementation
                "length": length,
                "length_unit": _LEN,
                "force_unit": _FORCE,
                "moment_unit": _MOMENT,
                "supports": [
                    {"position": 0.0, "kind": "pin"},
                    {"position": length, "kind": "roller"},
                ],
                "point_loads": [{"position": a, "magnitude": p} for p, a in loads],
                "udl": ({"w": w, "from": 0.0, "to": length} if w > _EPS else None),
                "reactions": [
                    {"position": 0.0, "value": round(r_a, 3), "label": "R_A"},
                    {"position": length, "value": round(r_b, 3), "label": "R_B"},
                ],
                "shear": shear,
                "moment": moment_pts,
                "max_moment": {"x": round(m_max_x, 4), "m": round(m_max, 3)},
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.beam_simply_supported",
            module_version=VERSION,
            formula_id="beam_statics",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.beam_simply_supported",
        version=VERSION,
        domain="structural",
        schema=BeamInput,
        fn=run,
        output_keys=["R_A", "R_B", "M_max", "V_max"],
        formula_ids=["beam_statics"],
    )
)
