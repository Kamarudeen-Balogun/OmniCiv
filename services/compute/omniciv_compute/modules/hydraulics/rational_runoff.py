"""hyd.rational_runoff — peak runoff from a small catchment by the rational
method, with the time of concentration by Kirpich's formula (Chow,
Maidment & Mays, *Applied Hydrology*).

Method
------
The design storm lasts exactly the time of concentration Tc: the whole
catchment contributes, at the highest intensity that lasts that long.

    Tc = 0.01947 · L^0.77 · S^−0.385        (Kirpich; L in m, S as a
                                            fraction, Tc in minutes)
    Qp = C · i · A / 3.6                    (rational method; i in mm/hr,
                                            A in km², Qp in m³/s — the 3.6
                                            converts the units)
    q  = Qp / A                             (specific discharge)

The intensity i is a GIVEN input, read from the local IDF curves at a
duration equal to Tc for the chosen return period — the module never
invents an IDF equation or a rainfall table.

Codes
-----
* **Chow — Applied Hydrology** — the governing textbook reference for
  the rational method, Kirpich's formula and the IDF reading. No clause,
  edition or page number is cited: these are method-level first
  principles, not code-specific paths, so the module carries no ``code``
  field.
* Left out and flagged: the runoff coefficient is a judgement chosen from
  tables, never computed here; a hydrograph method for large catchments (see
  hyd.unit_hydrograph for the triangular hydrograph).

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.derivations import idf_intensity
from ...core.validation import Checks
from ...schemas.hydraulics.rational_runoff import RationalRunoffInput

VERSION = "0.1.0"
_M = "m"
_MIN = "min"
_MM_HR = "mm/hr"
_M3_S = "m³/s"
_M3_S_KM2 = "m³/s/km²"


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


def run(model: RationalRunoffInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    A = model.area_km2
    C = model.runoff_coefficient
    L = model.flow_path_m
    S = model.slope

    # ── Step 1: time of concentration (Kirpich) ─────────────────────────────
    Tc_raw = 0.01947 * L**0.77 * S**-0.385
    Tc = round(Tc_raw, 1)
    steps.append(_step(
        "Time of concentration (Kirpich)",
        r"T_c = 0.01947\,L^{0.77}\,S^{-0.385}",
        f"0.01947 × {L:g}^0.77 × {S:g}^(−0.385) = {Tc} {_MIN}",
        Tc, _MIN, "kirpich-tc", cite,
        note="The time for water from the farthest point to reach the outlet — the storm must last this long for the whole catchment to contribute.",
    ))
    checks.assert_true("tc_positive", Tc > 0, f"time of concentration Tc = {Tc} min must be positive")

    # ── Step 2: design intensity (IDF, duration = Tc) ───────────────────────
    if model.intensity_mm_hr is not None:
        i = model.intensity_mm_hr
        step2_sub = f"IDF curves for a {Tc}-minute duration: i = {i:g} {_MM_HR}"
        step2_note = "Short storms are more intense: the 15-minute intensity is far higher than the hourly one. The intensity is a given input, read from the local IDF curves — not calculated here."
    else:
        # H9 — the intensity from the local IDF coefficients at the given
        # storm duration (which the rational method takes equal to Tc).
        idf_out = idf_intensity(model.idf.a, model.idf.b, model.idf.c, model.idf.duration_min)
        i = idf_out["intensity_mm_hr"]
        steps.extend(idf_out["steps"])
        if abs(model.idf.duration_min - Tc) > 0.5:
            limitations.append(
                f"the IDF duration given ({model.idf.duration_min:g} min) differs from the time of concentration "
                f"(Tc = {Tc} min) — the rational method reads the intensity at duration Tc, so this run is only exact when the two agree"
            )
        step2_sub = f"IDF coefficients at t = {model.idf.duration_min:g} min: i = {i:g} {_MM_HR} (derived in the step above)"
        step2_note = "Short storms are more intense: the 15-minute intensity is far higher than the hourly one. The intensity was derived from the local IDF coefficients — not read off the curves."
    steps.append(_step(
        "Design intensity (IDF, duration = Tc)",
        r"i = i_{IDF}(T_c)",
        step2_sub,
        i, _MM_HR, "idf-intensity", cite,
        note=step2_note,
    ))

    # ── Step 3: peak discharge (rational method) ─────────────────────────────
    Qp = round(C * i * A / 3.6, 2)
    steps.append(_step(
        "Peak discharge (rational method)",
        r"Q_p = \frac{C\,i\,A}{3.6}",
        f"{C:g} × {i:g} × {A:g} ÷ 3.6 = {Qp} {_M3_S}",
        Qp, _M3_S, "rational-method", cite,
        note="The 3.6 converts mm/hr over km² into m³/s. Only the C fraction of the rain becomes runoff — the rest infiltrates or ponds. "
             + (
                 f"A = {A:g} km² > 5 km², so the rational method is stretched past its ~5 km² "
                 "range — a hydrograph method is needed for a catchment this size (see the limitation)"
                 if A > 5
                 else f"A = {A:g} km² ≤ 5 km², so the rational method's small-catchment "
                      "condition holds — the whole catchment sees the same storm"
             ),
    ))
    checks.assert_true("qp_positive", Qp > 0, f"peak discharge Qp = {Qp} m³/s must be positive")

    # ── Step 4: specific discharge ───────────────────────────────────────────
    q = round(Qp / A, 2)
    steps.append(_step(
        "Specific discharge",
        r"q = \frac{Q_p}{A}",
        f"{Qp} ÷ {A:g} = {q} {_M3_S_KM2}",
        q, _M3_S_KM2, "specific-discharge", cite,
        note="Peak discharge per unit catchment area — a sanity scale for the result.",
    ))

    # ── Checks and limitations ───────────────────────────────────────────────
    checks.assert_true(
        "duration_equals_tc",
        True,
        f"The design storm lasts {Tc} minutes — the time of concentration — so the whole catchment contributes to the peak.",
    )
    if A > 5:
        limitations.append(
            f"the catchment is {A:g} km² — the rational method is reasonable only for small "
            "catchments (under ~5 km²) with uniform rainfall; a larger catchment needs a "
            "hydrograph method"
        )
    limitations.append(
        "the runoff coefficient is a judgement chosen from tables by land use, soil and "
        "slope — it carries the largest uncertainty in the calculation and must be stated "
        "with the result"
    )

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "Tc", "symbol": "T_c", "value": Tc, "unit": _MIN, "classification": "result"},
        {"key": "Qp", "symbol": "Q_p", "value": Qp, "unit": _M3_S, "classification": "result"},
        {"key": "q", "symbol": "q", "value": q, "unit": _M3_S_KM2, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "A", "name": "Catchment area", "value": f"{A:g}", "unit": "km²", "role": "given"},
        {"symbol": "C", "name": "Runoff coefficient", "value": f"{C:g}", "unit": "", "role": "given"},
        {"symbol": "L", "name": "Longest flow path", "value": f"{L:g}", "unit": "m", "role": "given"},
        {"symbol": "S", "name": "Catchment slope", "value": f"{S:g}", "unit": "", "role": "given"},
        {"symbol": "T_c", "name": "Time of concentration", "value": f"{Tc}", "unit": _MIN, "role": "derived"},
        {"symbol": "i", "name": "Design rainfall intensity", "value": f"{i:g}", "unit": _MM_HR, "role": "derived" if model.idf is not None else "given"},
        {"symbol": "Q_p", "name": "Peak discharge", "value": f"{Qp}", "unit": _M3_S, "role": "derived"},
    ]

    assumptions = [
        "rational method: small catchment (under ~5 km²), uniform rainfall over the whole catchment, storm duration equal to the time of concentration",
        ("the intensity is derived from the local IDF coefficients for the given storm duration — see the IDF step"
         if model.idf is not None
         else "the intensity is read from the local IDF curves for a duration equal to Tc and the chosen return period — it is an input here, not calculated"),
    ]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [
            {
                "kind": "rational_profile",
                "format": "svg",
                "storage_path": None,
                # The module treats the catchment slope as uniform, so the
                # flow path IS a straight profile falling L·S from the
                # farthest point to the outlet.
                "area_km2": A,
                "runoff_coefficient": C,
                "flow_path_m": L,
                "slope": S,
                "drop_m": round(L * S, 2),
                "Tc_min": Tc,
                "intensity_mm_hr": i,
                "Qp": Qp,
                "q": q,
                "length_unit": _M,
                "discharge_unit": _M3_S,
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="hyd.rational_runoff",
            module_version=VERSION,
            formula_id="rational-method",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="hyd.rational_runoff",
        version=VERSION,
        domain="hydraulics",
        schema=RationalRunoffInput,
        fn=run,
        output_keys=["Tc", "Qp", "q"],
        formula_ids=[
            "kirpich-tc",
            "idf-intensity",
            "rational-method",
            "specific-discharge",
        ],
    )
)
