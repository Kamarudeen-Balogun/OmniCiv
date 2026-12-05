"""``env.do_sag`` — Streeter–Phelps dissolved-oxygen sag (Davis, *Environmental Engineering*).

Below a waste outfall the river's dissolved-oxygen deficit ``D = DO_sat − DO``
follows the Streeter–Phelps equation, written from the mixed conditions at the
outfall (``t`` measured as travel time downstream):

    D(t) = kd·L0/(kr − kd)·(e^(−kd·t) − e^(−kr·t)) + D0·e^(−kr·t)

The deficit peaks at the critical time

    t_c = 1/(kr − kd) · ln[ (kr/kd)·(1 − D0·(kr − kd)/(kd·L0)) ]

where the critical (maximum) deficit is

    D_c = (kd/kr)·L0·e^(−kd·t_c)      ( = D(t_c) )

and the minimum dissolved oxygen is ``DO_min = DO_sat − D_c``. When a stream
velocity ``u`` is given, the sag sits a distance ``x_c = u·t_c`` downstream.

Deterministic and fully transparent — the returned ``steps[]`` reproduce every
number by hand (docs/GUARDRAILS.md §4).
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import do_sat_from_temperature
from ...core.validation import Checks
from ...schemas.environmental.do_sag import DoSagInput

VERSION = "0.1.0"

# A velocity in m/s becomes km/day for the distance axis: 86 400 s/day ÷ 1000 m/km.
_M_PER_S_TO_KM_PER_DAY = 86_400.0 / 1000.0  # = 86.4


def run(model: DoSagInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    l0, d0, kd, kr = model.l0, model.d0, model.kd, model.kr
    if model.do_sat is not None:
        do_sat = model.do_sat
    else:
        # H9 — the saturation DO from the stream temperature.
        sat = do_sat_from_temperature(model.temperature_c)
        do_sat = sat["do_sat_mg_l"]
        steps.extend(sat["steps"])
    dk = kr - kd          # rate difference (kr − kd); > 0 by validation
    ratio = kr / kd       # self-purification ratio f = kr/kd

    def deficit(t: float) -> float:
        """Streeter–Phelps oxygen deficit D(t)."""
        return (kd * l0 / dk) * (math.exp(-kd * t) - math.exp(-kr * t)) + d0 * math.exp(-kr * t)

    # 1. Initial dissolved oxygen and the self-purification ratio.
    do0 = do_sat - d0
    checks.assert_true("rates_differ", dk > 0.0, "reaeration must exceed deoxygenation (kr > kd)")
    steps.append(
        {
            "label": "Initial dissolved oxygen and self-purification ratio",
            "expression": r"DO_0 = DO_{sat} - D_0,\quad f = \dfrac{k_r}{k_d}",
            "substituted": f"DO_0 = {do_sat:g} − {d0:g} = {do0:.3f} mg/L;  f = {kr:g}/{kd:g} = {ratio:.3f}",
            "value": round(do0, 3),
            "unit": "mg/L",
            "formula_id": "do_deficit",
            "citation": standard_citation,
        }
    )

    # 2. Critical time — where the deficit peaks (dD/dt = 0).
    # Logarithm bracket: 1 − D0·(kr−kd)/(kd·L0). When it is ≤ 0 the initial
    # deficit already exceeds the sag maximum, so DO only rises (t_c at the mix).
    bracket = 1.0 - d0 * dk / (kd * l0)
    ln_arg = ratio * bracket
    has_interior = bracket > 0.0 and ln_arg > 0.0
    tc = max((1.0 / dk) * math.log(ln_arg), 0.0) if has_interior else 0.0
    steps.append(
        {
            "label": "Critical time (bottom of the sag)",
            "expression": r"t_c = \dfrac{1}{k_r - k_d}\,\ln\!\left[\dfrac{k_r}{k_d}\left(1 - \dfrac{D_0\,(k_r - k_d)}{k_d\,L_0}\right)\right]",
            "substituted": (
                f"t_c = 1/{dk:g}·ln[{ratio:.3f}·(1 − {d0:g}·{dk:g}/({kd:g}·{l0:g}))] "
                f"= 1/{dk:g}·ln({ln_arg:.4f}) = {tc:.4f} day"
                if has_interior
                else "D0 already exceeds the sag maximum → the deficit only decreases; t_c = 0"
            ),
            "value": round(tc, 4),
            "unit": "day",
            "formula_id": "critical_time",
            "citation": standard_citation,
            "note": (
                f"the bracket 1 − D0·(kr−kd)/(kd·L0) = {bracket:.4f} > 0, so the deficit first "
                "rises to a peak downstream — an interior sag exists, and t_c is where the "
                "deoxygenation and reaeration rates balance (dD/dt = 0)"
                if has_interior
                else f"the bracket 1 − D0·(kr−kd)/(kd·L0) = {bracket:.4f} ≤ 0, so the initial "
                "deficit already exceeds any sag maximum — the deficit only falls from the "
                "outfall, there is no interior peak, and t_c = 0"
            ),
        }
    )

    # 3. Critical (maximum) deficit.
    dc = (kd / kr) * l0 * math.exp(-kd * tc) if has_interior else d0
    steps.append(
        {
            "label": "Critical (maximum) deficit",
            "expression": r"D_c = \dfrac{k_d}{k_r}\,L_0\,e^{-k_d t_c}",
            "substituted": (
                f"D_c = ({kd:g}/{kr:g})·{l0:g}·e^(−{kd:g}·{tc:.4f}) = {dc:.4f} mg/L"
                if has_interior
                else f"D_c = D_0 = {dc:.4f} mg/L (deficit maximal at the outfall)"
            ),
            "value": round(dc, 4),
            "unit": "mg/L",
            "formula_id": "critical_deficit",
            "citation": standard_citation,
            "note": (
                "the peak deficit is reached at t_c downstream, not at the outfall — "
                "the river first gets worse before it recovers"
                if has_interior
                else "no interior peak, so the largest deficit is the initial one at the "
                "outfall — the river only improves downstream"
            ),
        }
    )

    # 4. Cross-check: evaluate the full sag equation at t_c — it must equal D_c.
    d_at_tc = deficit(tc)
    checks.assert_true(
        "deficit_self_consistent",
        math.isclose(d_at_tc, dc, rel_tol=1e-6, abs_tol=1e-6),
        "the critical deficit D_c = (kd/kr)·L0·e^(−kd·t_c) must match D(t_c) from the sag equation",
    )
    steps.append(
        {
            "label": "Cross-check against the oxygen-sag equation",
            "expression": r"D(t) = \dfrac{k_d L_0}{k_r - k_d}\left(e^{-k_d t} - e^{-k_r t}\right) + D_0\,e^{-k_r t}",
            "substituted": f"D({tc:.4f}) = {d_at_tc:.4f} mg/L  ≈  D_c = {dc:.4f} mg/L ✓",
            "value": round(d_at_tc, 4),
            "unit": "mg/L",
            "formula_id": "do_deficit",
            "citation": standard_citation,
        }
    )

    # 5. Minimum dissolved oxygen (bottom of the sag).
    do_min_raw = do_sat - dc
    anoxic = do_min_raw <= 0.0
    do_min = max(do_min_raw, 0.0)
    checks.assert_true(
        "do_min_in_range",
        0.0 <= do_min <= do_sat + 1e-9,
        "the minimum DO must lie between 0 and saturation",
    )
    steps.append(
        {
            "label": "Minimum dissolved oxygen",
            "expression": r"DO_{min} = DO_{sat} - D_c",
            "substituted": (
                f"DO_min = {do_sat:g} − {dc:.4f} = {do_min:.4f} mg/L"
                + ("  (deficit exceeds saturation → the reach goes anoxic)" if anoxic else "")
            ),
            "value": round(do_min, 4),
            "unit": "mg/L",
            "formula_id": "do_minimum",
            "citation": standard_citation,
            "note": (
                f"D_c = {dc:.4f} mg/L ≥ DO_sat = {do_sat:g} mg/L, so the deficit swallows "
                "all the oxygen — the reach goes anoxic at the bottom of the sag, and "
                "DO_min is reported as 0 rather than a negative oxygen level"
                if anoxic
                else f"D_c = {dc:.4f} mg/L < DO_sat = {do_sat:g} mg/L, so the water stays "
                "oxygenated through the sag — DO_min stays above zero"
            ),
        }
    )

    # 6. Optional: map the critical time to a distance downstream.
    u_km_day: float | None = None
    xc: float | None = None
    if model.velocity is not None:
        u_km_day = model.velocity * _M_PER_S_TO_KM_PER_DAY
        xc = u_km_day * tc
        steps.append(
            {
                "label": "Location of the sag (critical distance downstream)",
                "expression": r"x_c = u\,t_c",
                "substituted": (
                    f"u = {model.velocity:g} m/s = {u_km_day:.3f} km/day;  "
                    f"x_c = {u_km_day:.3f}·{tc:.4f} = {xc:.3f} km"
                ),
                "value": round(xc, 3),
                "unit": "km",
                "formula_id": "critical_distance",
                "citation": standard_citation,
            }
        )

    # DO-vs-time profile for the plot (mix point → well into the recovery). Sample
    # to 2.5·t_c (or 4 days, whichever is longer) so the rebound is visible.
    t_max = max(tc * 2.5, 4.0)
    N = 40
    profile = [
        {"t": round(t_max * i / N, 4), "do": round(max(do_sat - deficit(t_max * i / N), 0.0), 4)}
        for i in range(N + 1)
    ]

    results = [
        {"key": "do_min", "symbol": "DO_min", "value": round(do_min, 3), "unit": "mg/L", "classification": "result"},
        {"key": "critical_deficit", "symbol": "D_c", "value": round(dc, 3), "unit": "mg/L", "classification": "result"},
        {"key": "critical_time", "symbol": "t_c", "value": round(tc, 3), "unit": "day", "classification": "result"},
    ]
    if xc is not None:
        results.append(
            {"key": "critical_distance", "symbol": "x_c", "value": round(xc, 3), "unit": "km", "classification": "result"}
        )
    results.append(
        {"key": "initial_do", "symbol": "DO_0", "value": round(do0, 3), "unit": "mg/L", "classification": "intermediate"}
    )

    parameters = [
        {"symbol": "L_0", "name": "Ultimate BOD at mix", "value": f"{l0:g}", "unit": "mg/L", "role": "given"},
        {"symbol": "D_0", "name": "Initial DO deficit", "value": f"{d0:g}", "unit": "mg/L", "role": "given"},
        {"symbol": "k_d", "name": "Deoxygenation rate", "value": f"{kd:g}", "unit": "1/day", "role": "given"},
        {"symbol": "k_r", "name": "Reaeration rate", "value": f"{kr:g}", "unit": "1/day", "role": "given"},
        {"symbol": "DO_{sat}", "name": "Saturation DO", "value": f"{do_sat:g}", "unit": "mg/L", "role": "given"},
        {"symbol": "f", "name": "Self-purification ratio", "value": f"{ratio:.3f}", "unit": "—", "role": "derived"},
        {"symbol": "DO_0", "name": "Initial dissolved oxygen", "value": f"{do0:.3f}", "unit": "mg/L", "role": "derived"},
    ]
    if model.velocity is not None:
        parameters.append(
            {"symbol": "u", "name": "Stream velocity", "value": f"{model.velocity:g}", "unit": "m/s", "role": "given"}
        )

    plot = {
        "kind": "do_sag",
        "format": "svg",
        "storage_path": None,
        "time_unit": "day",
        "do_unit": "mg/L",
        "do_sat": round(do_sat, 4),
        "initial": {"t": 0.0, "do": round(do0, 4)},
        "critical": {"t": round(tc, 4), "do": round(do_min, 4), "deficit": round(dc, 4)},
        "velocity": round(u_km_day, 4) if u_km_day is not None else None,
        "distance_unit": "km",
        "critical_distance": round(xc, 4) if xc is not None else None,
        "profile": profile,
    }

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "Steady-state, one-dimensional plug flow: the discharge and stream are fully mixed at the outfall and move downstream without dispersion.",
            "First-order deoxygenation and reaeration with constant rate constants kd, kr along the reach.",
            "Only carbonaceous BOD is exerted; nitrification and benthic/algal oxygen demand are neglected.",
            "Rate constants are base-e (natural-log) per day; concentrations in mg/L.",
        ],
        "limitations": [
            "Reaeration must exceed deoxygenation (kr > kd) for a recovering sag; kr ≤ kd is a different regime not covered here.",
            "Constant coefficients — temperature, velocity and channel geometry are uniform along the reach, with no tributaries or additional loads.",
            "Aquatic-life guidance (a warm-water minimum of about 4–5 mg/L) is context, not a computed pass/fail — compare DO_min against the applicable standard.",
        ],
        "steps": steps,
        "plots": [plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="env.do_sag",
            module_version=VERSION,
            formula_id="do_deficit",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="env.do_sag",
        version=VERSION,
        domain="environmental",
        schema=DoSagInput,
        fn=run,
        output_keys=["do_min", "critical_deficit", "critical_time", "critical_distance", "initial_do"],
        formula_ids=[
            "do_deficit",
            "critical_time",
            "critical_deficit",
            "do_minimum",
            "critical_distance",
        ],
    )
)
