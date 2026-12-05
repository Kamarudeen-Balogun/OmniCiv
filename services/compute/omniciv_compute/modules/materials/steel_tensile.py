"""mat.steel_tensile — reduction of a steel tensile test
(BS EN ISO 6892-1 / ASTM E8).

A coupon — round bar or flat — is pulled until it breaks. The operator
reads the yield load, the maximum load and the final gauge length off the
test, and (for the modulus) two or more load–extension pairs from the
straight, elastic part of the curve. The engine reduces those readings:

    cross-section:   A = πd²/4            (round bar)
                     A = b·t              (flat / rectangular)
    yield strength:  f_y = P_y / A
    ultimate:        f_u = P_max / A
    elongation:      A%  = (L_u − L_0) / L_0 · 100
    modulus:         E = slope of σ against ε over the elastic readings
                     (least squares through the origin)

This is genuinely different from struct.steel_tension, which is a DESIGN
calculation — the tension resistance of a flat bar with bolt holes to
EC3 / BS 5950 / AISC. That module sizes a member; this one reduces a lab
test. Nothing in it designs anything.

The yield load is supplied by the operator (upper yield R_eH, or the
0.2% proof load R_p0.2 where the material shows no distinct yield point),
as identified under BS EN ISO 6892-1 — the module does not pick a yield
point off a curve it has not seen. Specification minima are user-supplied
(see the schema): the product standard for the grade under test is not
carried here as a table.

Deterministic, self-checking and fully transparent — the returned `steps[]`
are a Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). A test whose numbers contradict themselves
(maximum load below the yield load, a final length shorter than the gauge
length) is reported as an anomaly with no results, never papered over.
The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import force_to_kn, length_to_mm, stress_to_mpa
from ...core.validation import Checks
from ...schemas.materials.steel_tensile import SteelTensileInput

VERSION = "0.1.0"
_MPA = "MPa"
_MM2 = "mm²"
_MM = "mm"
_PCT = "%"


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


def _fail(model, steps, checks, limitations, standard_citation):
    """Honest failure: no fabricated number. The reason is shown in the steps
    and stated as a limitation, with the checks accumulated so far preserved."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "the yield load is the operator's reading from the test (upper yield R_eH, or 0.2% proof load R_p0.2) — this module does not pick a yield point off a curve",
            "elongation is measured on the broken pieces fitted back together, over the original gauge length",
            "the modulus, where computed, is the slope of stress against strain over the elastic readings supplied",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="mat.steel_tensile",
            module_version=VERSION,
            formula_id="tensile_yield",
            standard_citation=standard_citation,
        ),
    }


def run(model: SteelTensileInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    # H13 — coupon dimensions, loads and specified minima in the units the
    # exam gave them, converted explicitly to mm / kN / MPa. (The elastic
    # readings stay in kN/mm — see the module limitations.)
    diameter_alt = model.diameter_mm is not None and model.diameter_unit == "m"
    width_alt = model.width_mm is not None and model.width_unit == "m"
    thickness_alt = model.thickness_mm is not None and model.thickness_unit == "m"
    gauge_alt = model.gauge_length_unit == "m"
    yield_alt = model.yield_load_unit == "N"
    max_alt = model.max_load_unit == "N"
    final_alt = model.final_length_unit == "m"
    min_yield_alt = model.min_yield_mpa is not None and model.min_yield_unit == "kPa"
    min_ultimate_alt = model.min_ultimate_mpa is not None and model.min_ultimate_unit == "kPa"
    _conv: dict = {}
    for _field, _unit_field, _label, _expr, _fid, _unit in (
        ("diameter_mm", "diameter_unit", "Bar diameter in millimetres", r"d = d_{m} \times 1000", "unit-length-m-mm", _MM),
        ("width_mm", "width_unit", "Flat width in millimetres", r"b = b_{m} \times 1000", "unit-length-m-mm", _MM),
        ("thickness_mm", "thickness_unit", "Flat thickness in millimetres", r"t = t_{m} \times 1000", "unit-length-m-mm", _MM),
        ("gauge_length_mm", "gauge_length_unit", "Gauge length in millimetres", r"L_0 = L_{0,m} \times 1000", "unit-length-m-mm", _MM),
        ("final_length_mm", "final_length_unit", "Final gauge length in millimetres", r"L_u = L_{u,m} \times 1000", "unit-length-m-mm", _MM),
    ):
        _val = getattr(model, _field)
        if _val is not None and getattr(model, _unit_field) == "m":
            v, note = length_to_mm(_val, "m")
            _conv[_field] = v
            steps.append(_step(
                _label, _expr, note, round(v, 3), _unit, _fid, standard_citation,
                note="The exam states this length in m; the calculation works in mm — the conversion is shown, not assumed.",
            ))
    for _field, _unit_field, _label, _expr, _fid, _unit in (
        ("yield_load_kN", "yield_load_unit", "Yield load in kN", r"P_y = P_{y,N} / 1000", "unit-load-n-kn", "kN"),
        ("max_load_kN", "max_load_unit", "Maximum load in kN", r"P_{max} = P_{max,N} / 1000", "unit-load-n-kn", "kN"),
    ):
        if getattr(model, _unit_field) == "N":
            v, note = force_to_kn(getattr(model, _field), "N")
            _conv[_field] = v
            steps.append(_step(
                _label, _expr, note + " kN", round(v, 3), _unit, _fid, standard_citation,
                note="The exam states this load in N; the calculation works in kN — the conversion is shown, not assumed.",
            ))
    for _field, _unit_field, _label, _expr, _fid in (
        ("min_yield_mpa", "min_yield_unit", "Specified minimum yield strength in MPa", r"f_{y,min} = f_{y,min,kPa} / 1000", "unit-stress-kpa-mpa"),
        ("min_ultimate_mpa", "min_ultimate_unit", "Specified minimum ultimate strength in MPa", r"f_{u,min} = f_{u,min,kPa} / 1000", "unit-stress-kpa-mpa"),
    ):
        _val = getattr(model, _field)
        if _val is not None and getattr(model, _unit_field) == "kPa":
            v, note = stress_to_mpa(_val, "kPa")
            _conv[_field] = v
            steps.append(_step(
                _label, _expr, note + " MPa", round(v, 3), _MPA, _fid, standard_citation,
                note="The specification states this strength in kPa; the calculation works in MPa — the conversion is shown, not assumed.",
            ))
    if _conv:
        model = model.model_copy(update=_conv)

    L0 = model.gauge_length_mm
    Py = model.yield_load_kN
    Pmax = model.max_load_kN
    Lu = model.final_length_mm

    # ── Cross-sectional area ─────────────────────────────────────────────────
    if model.shape == "round":
        d = model.diameter_mm
        A = math.pi * d * d / 4.0
        steps.append(_step(
            "Cross-sectional area",
            r"A = \dfrac{\pi d^2}{4}",
            f"A = π·({d:g})²/4 = {A:.2f} {_MM2}",
            round(A, 2), _MM2, "tensile_area", standard_citation,
        ))
    else:
        b, t = model.width_mm, model.thickness_mm
        A = b * t
        steps.append(_step(
            "Cross-sectional area",
            r"A = b\,t",
            f"A = {b:g}·{t:g} = {A:.2f} {_MM2}",
            round(A, 2), _MM2, "tensile_area", standard_citation,
        ))
    checks.assert_true("area_positive", A > 0.0, "cross-sectional area must be positive")

    # ── Inconsistent data is refused, not papered over ─────────────────────
    checks.assert_true(
        "ultimate_above_yield",
        Pmax >= Py,
        f"maximum load P_max = {Pmax:g} kN must not be below the yield load P_y = {Py:g} kN",
    )
    if Pmax < Py:
        limitations.append(
            f"the maximum load ({Pmax:g} kN) is below the yield load ({Py:g} kN) — "
            "the test data contradicts itself, so no strengths are reported"
        )
        steps.append(_step(
            "Strengths — not reported",
            r"f_u \ge f_y",
            f"P_max = {Pmax:g} kN < P_y = {Py:g} kN, so the maximum load is below the yield "
            "load — the data contradicts itself and no strengths are reported",
            None, None, "tensile_ultimate", standard_citation,
        ))
        return _fail(model, steps, checks, limitations, standard_citation)
    checks.assert_true(
        "elongation_nonnegative",
        Lu >= L0,
        f"final gauge length L_u = {Lu:g} mm must not be shorter than the original gauge length L_0 = {L0:g} mm",
    )
    if Lu < L0:
        limitations.append(
            f"the final gauge length ({Lu:g} mm) is shorter than the original ({L0:g} mm) — "
            "a broken coupon cannot shrink, so no elongation is reported"
        )
        steps.append(_step(
            "Elongation — not reported",
            r"L_u \ge L_0",
            f"L_u = {Lu:g} mm < L_0 = {L0:g} mm — a broken coupon cannot shrink, so no "
            "elongation is reported",
            None, None, "tensile_elongation", standard_citation,
        ))
        return _fail(model, steps, checks, limitations, standard_citation)

    # ── Yield and ultimate strength ──────────────────────────────────────────
    fy = Py * 1000.0 / A  # MPa (N/mm²)
    steps.append(_step(
        "Yield strength",
        r"f_y = \dfrac{P_y}{A}",
        f"f_y = {Py:g}×10³ / {A:.2f} = {fy:.2f} {_MPA}",
        round(fy, 2), _MPA, "tensile_yield", standard_citation,
        note="P_y is the operator's yield reading (upper yield R_eH, or 0.2% proof load R_p0.2).",
    ))
    fu = Pmax * 1000.0 / A
    steps.append(_step(
        "Ultimate tensile strength",
        r"f_u = \dfrac{P_{max}}{A}",
        f"f_u = {Pmax:g}×10³ / {A:.2f} = {fu:.2f} {_MPA}",
        round(fu, 2), _MPA, "tensile_ultimate", standard_citation,
    ))
    ratio = fu / fy
    steps.append(_step(
        "Ultimate-to-yield ratio",
        r"\dfrac{f_u}{f_y}",
        f"f_u/f_y = {fu:.2f}/{fy:.2f} = {ratio:.3f}",
        round(ratio, 3), "", "tensile_ratio", standard_citation,
        note=(
            "The margin between yielding and fracture — the strain-hardening reserve. "
            f"f_u/f_y = {ratio:.3f} > 1, as it must be: the maximum load is at least the yield "
            "load, so the bar hardens before it breaks."
            if ratio > 1.0
            else "The margin between yielding and fracture — the strain-hardening reserve. "
            "f_u/f_y = 1.000: the bar breaks as soon as it yields, with no strain-hardening reserve."
        ),
    ))

    # ── Percentage elongation after fracture ─────────────────────────────────
    elong = (Lu - L0) / L0 * 100.0
    steps.append(_step(
        "Percentage elongation after fracture",
        r"A = \dfrac{L_u - L_0}{L_0}\cdot 100",
        f"A = ({Lu:g} − {L0:g})/{L0:g}·100 = {elong:.2f}{_PCT}",
        round(elong, 2), _PCT, "tensile_elongation", standard_citation,
        note="Elongation depends on the gauge length it is measured over — quote L_0 with the value.",
    ))

    # ── Modulus from the elastic readings (least squares through origin) ─────
    E: float | None = None
    if model.elastic_readings:
        pts = []
        for r in model.elastic_readings:
            sigma = r.load_kN * 1000.0 / A  # MPa
            eps = r.extension_mm / L0
            pts.append((sigma, eps))
        monotonic = all(
            pts[i + 1][0] > pts[i][0] and pts[i + 1][1] > pts[i][1]
            for i in range(len(pts) - 1)
        )
        if not monotonic:
            limitations.append(
                "modulus not computed — the elastic readings do not rise together "
                "(load and extension must both increase along the elastic line)"
            )
            steps.append(_step(
                "Modulus of elasticity — not computed",
                r"E = \dfrac{\sum \sigma\,\varepsilon}{\sum \varepsilon^{2}}",
                "the elastic readings do not rise together (load and extension must both "
                "increase along the elastic line), so no modulus is fitted",
                None, None, "tensile_modulus", standard_citation,
            ))
        else:
            num = sum(s * e for s, e in pts)
            den = sum(e * e for _, e in pts)
            E = num / den
            per_point = "; ".join(f"{s:.1f}/{e:.6f} = {s / e:,.0f} MPa" for s, e in pts)
            steps.append(_step(
                "Modulus of elasticity (least squares through the origin)",
                r"E = \dfrac{\sum \sigma\,\varepsilon}{\sum \varepsilon^{2}}",
                f"per reading: {per_point} → E = {E:,.0f} {_MPA}",
                round(E, 0), _MPA, "tensile_modulus", standard_citation,
                note=(
                    "Fit through the origin over the elastic readings supplied; each reading's "
                    f"own σ/ε is shown so the fit can be checked. E = {E:,.0f} MPa lies in the "
                    "100–300 GPa range expected for steel."
                    if 100000.0 <= E <= 300000.0
                    else "Fit through the origin over the elastic readings supplied; each reading's "
                    f"own σ/ε is shown so the fit can be checked. E = {E:,.0f} MPa lies OUTSIDE "
                    "the 100–300 GPa range expected for steel — check the readings."
                ),
            ))
            checks.assert_true(
                "modulus_physical",
                100000.0 <= E <= 300000.0,
                f"modulus E = {E:,.0f} MPa should lie in the 100–300 GPa range for steel — outside it, check the readings",
            )

    # ── Specification minima (user-supplied) ─────────────────────────────────
    if model.min_yield_mpa is not None:
        checks.assert_true(
            "yield_spec",
            fy >= model.min_yield_mpa,
            f"yield strength f_y = {fy:.2f} MPa must reach the specified minimum {model.min_yield_mpa:g} MPa",
        )
    if model.min_ultimate_mpa is not None:
        checks.assert_true(
            "ultimate_spec",
            fu >= model.min_ultimate_mpa,
            f"ultimate strength f_u = {fu:.2f} MPa must reach the specified minimum {model.min_ultimate_mpa:g} MPa",
        )
    if model.min_elongation_pct is not None:
        checks.assert_true(
            "elongation_spec",
            elong >= model.min_elongation_pct,
            f"elongation A = {elong:.2f}% must reach the specified minimum {model.min_elongation_pct:g}%",
        )

    # ── Specification minima, stated as one step ─────────────────────────────
    _spec_parts: list[str] = []
    if model.min_yield_mpa is not None:
        _spec_parts.append(
            f"f_y = {fy:.2f} MPa vs minimum {model.min_yield_mpa:g} MPa → "
            f"{'OK' if fy >= model.min_yield_mpa else 'FAIL'}"
        )
    if model.min_ultimate_mpa is not None:
        _spec_parts.append(
            f"f_u = {fu:.2f} MPa vs minimum {model.min_ultimate_mpa:g} MPa → "
            f"{'OK' if fu >= model.min_ultimate_mpa else 'FAIL'}"
        )
    if model.min_elongation_pct is not None:
        _spec_parts.append(
            f"A = {elong:.2f}% vs minimum {model.min_elongation_pct:g}% → "
            f"{'OK' if elong >= model.min_elongation_pct else 'FAIL'}"
        )
    if _spec_parts:
        _all_pass = (
            (fy >= model.min_yield_mpa if model.min_yield_mpa is not None else True)
            and (fu >= model.min_ultimate_mpa if model.min_ultimate_mpa is not None else True)
            and (elong >= model.min_elongation_pct if model.min_elongation_pct is not None else True)
        )
        steps.append(_step(
            "Specification minima (user-supplied)",
            r"f_y \ge f_{y,min},\quad f_u \ge f_{u,min},\quad A \ge A_{min}",
            "; ".join(_spec_parts),
            None, None, "tensile_yield", standard_citation,
            note=(
                "every supplied minimum is met, so the coupon passes the specification"
                if _all_pass
                else "at least one supplied minimum is NOT met, so the coupon fails the specification"
            ),
        ))

    results: list[dict] = [
        {"key": "area", "symbol": "A", "value": round(A, 2), "unit": _MM2, "classification": "result"},
        {"key": "f_y", "symbol": "f_y", "value": round(fy, 2), "unit": _MPA, "classification": "result"},
        {"key": "f_u", "symbol": "f_u", "value": round(fu, 2), "unit": _MPA, "classification": "result"},
        {"key": "elongation", "symbol": "A", "value": round(elong, 2), "unit": _PCT, "classification": "result"},
        {"key": "E", "symbol": "E", "value": round(E, 0) if E is not None else None, "unit": _MPA, "classification": "result"},
        {"key": "fu_fy_ratio", "symbol": "f_u/f_y", "value": round(ratio, 3), "unit": "", "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "shape", "name": "Coupon shape", "value": model.shape, "unit": "", "role": "given"},
    ]
    if model.shape == "round":
        parameters.append({"symbol": "d", "name": "Bar diameter", "value": f"{model.diameter_mm:g}", "unit": _MM, "role": "derived" if diameter_alt else "given"})
    else:
        parameters.append({"symbol": "b", "name": "Flat width", "value": f"{model.width_mm:g}", "unit": _MM, "role": "derived" if width_alt else "given"})
        parameters.append({"symbol": "t", "name": "Flat thickness", "value": f"{model.thickness_mm:g}", "unit": _MM, "role": "derived" if thickness_alt else "given"})
    parameters.extend([
        {"symbol": "L_0", "name": "Original gauge length", "value": f"{L0:g}", "unit": _MM, "role": "derived" if gauge_alt else "given"},
        {"symbol": "P_y", "name": "Yield load", "value": f"{Py:g}", "unit": "kN", "role": "derived" if yield_alt else "given"},
        {"symbol": "P_{max}", "name": "Maximum load", "value": f"{Pmax:g}", "unit": "kN", "role": "derived" if max_alt else "given"},
        {"symbol": "L_u", "name": "Gauge length after fracture", "value": f"{Lu:g}", "unit": _MM, "role": "derived" if final_alt else "given"},
        {"symbol": "A", "name": "Cross-sectional area", "value": f"{A:.2f}", "unit": _MM2, "role": "derived"},
        {"symbol": "f_y", "name": "Yield strength", "value": f"{fy:.2f}", "unit": _MPA, "role": "derived"},
        {"symbol": "f_u", "name": "Ultimate tensile strength", "value": f"{fu:.2f}", "unit": _MPA, "role": "derived"},
        {"symbol": "A", "name": "Percentage elongation after fracture", "value": f"{elong:.2f}", "unit": _PCT, "role": "derived"},
    ])
    if E is not None:
        parameters.append({"symbol": "E", "name": "Modulus of elasticity", "value": f"{E:,.0f}", "unit": _MPA, "role": "derived"})
    if model.min_yield_mpa is not None:
        parameters.append({"symbol": "f_{y,min}", "name": "Specified minimum yield strength", "value": f"{model.min_yield_mpa:g}", "unit": _MPA, "role": "derived" if min_yield_alt else "given"})
    if model.min_ultimate_mpa is not None:
        parameters.append({"symbol": "f_{u,min}", "name": "Specified minimum ultimate strength", "value": f"{model.min_ultimate_mpa:g}", "unit": _MPA, "role": "derived" if min_ultimate_alt else "given"})
    if model.min_elongation_pct is not None:
        parameters.append({"symbol": "A_{min}", "name": "Specified minimum elongation", "value": f"{model.min_elongation_pct:g}", "unit": _PCT, "role": "given"})

    assumptions = [
        "the yield load is the operator's reading from the test (upper yield R_eH, or 0.2% proof load R_p0.2) — this module does not pick a yield point off a curve",
        "the cross-section is the nominal section (πd²/4 round, b·t flat) — no measured diameter is applied",
        "elongation is measured on the broken pieces fitted back together, over the original gauge length L_0",
        "the modulus, where computed, is the least-squares slope of stress against strain through the origin, over the elastic readings supplied",
        "specification minima, where supplied, come from the product standard / job specification for the grade under test — this module carries no grade table",
    ]
    limitations.extend(
        [
            "no yield-point picking from a load–extension curve — the yield load is an input, not a derivation",
            "necking, reduction of area and the fracture location are not assessed — they need the broken coupon, not these numbers",
            "a single coupon proves nothing about the batch — acceptance needs the sampling the product standard requires",
        ]
    )

    # The elastic readings are the engine's own (σ, ε) pairs — the
    # stress–strain chart plots exactly these points and the fitted line
    # through the origin; nothing beyond the elastic range is drawn, because
    # the test never measured it.
    tensile_plot = {
        "kind": "tensile_test",
        "shape": model.shape,
        "diameter_mm": model.diameter_mm,
        "width_mm": model.width_mm,
        "thickness_mm": model.thickness_mm,
        "gauge_length_mm": L0,
        "final_length_mm": Lu,
        "area_mm2": round(A, 2),
        "f_y": round(fy, 2),
        "f_u": round(fu, 2),
        "E": round(E, 0) if E is not None else None,
        "elongation_pct": round(elong, 2),
        "fu_fy_ratio": round(ratio, 3),
        "elastic_points": (
            [{"sigma": round(s, 1), "eps": round(e, 6)} for (s, e) in pts]
            if E is not None
            else []
        ),
    }
    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [tensile_plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="mat.steel_tensile",
            module_version=VERSION,
            formula_id="tensile_yield",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="mat.steel_tensile",
        version=VERSION,
        domain="materials",
        schema=SteelTensileInput,
        fn=run,
        output_keys=["area", "f_y", "f_u", "elongation", "E", "fu_fy_ratio"],
        formula_ids=[
            "tensile_area",
            "tensile_yield",
            "tensile_ultimate",
            "tensile_elongation",
            "tensile_modulus",
            "tensile_ratio",
        ],
    )
)
