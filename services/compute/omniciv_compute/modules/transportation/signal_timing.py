"""``trn.signal_timing`` — Webster's optimum cycle length, green splits,
pedestrian minimum green and Webster average delay for an isolated
fixed-time signalised intersection.

When the sum of the critical flow ratios Y reaches 1 the intersection
cannot clear its demand in any cycle length — that is refused (anomaly),
never returned as a meaningless number. Delay is defined only while a
phase's degree of saturation is below 1.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` reproduce every number by hand (docs/GUARDRAILS.md §4).
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.transportation.signal_timing import SignalTimingInput

VERSION = "0.1.0"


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


def _ceil_to_5(value: float) -> float:
    return math.ceil(value / 5.0 - 1e-9) * 5.0


def run(model: SignalTimingInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []
    cite = standard_citation

    # H13 — the pedestrian crossing distance in the unit the exam gave
    # it, converted explicitly to the module's canonical m.
    crossing_alt = model.pedestrian_crossing_distance is not None and model.crossing_unit == "mm"
    if crossing_alt:
        v = model.pedestrian_crossing_distance / 1000.0  # type: ignore[operator]
        model = model.model_copy(update={"pedestrian_crossing_distance": v})
        steps.append(_step(
            "Pedestrian crossing distance in metres",
            r"d = d_{mm} / 1000",
            f"d = {model.pedestrian_crossing_distance * 1000:g} mm ÷ 1000 = {v:g} m",
            round(v, 3), "m", "unit-length-mm-m", cite,
            note="The exam states the crossing distance in mm; the timing works in m — the conversion is shown, not assumed.",
        ))

    L = model.lost_time_total
    phases = model.phases

    # ── Flow ratios and their sum ────────────────────────────────────────────
    ratios = []
    for p in phases:
        y = p.demand_flow / p.saturation_flow
        ratios.append(y)
        steps.append(_step(
            f"Flow ratio — {p.name}",
            r"y = \dfrac{q}{s}",
            f"y = {p.demand_flow:g} / {p.saturation_flow:g} = {y:.4f}",
            round(y, 4), "", "sig_flow_ratio", cite,
        ))
    Y = sum(ratios)
    steps.append(_step(
        "Sum of the critical flow ratios",
        r"Y = \sum y_i",
        "Y = " + " + ".join(f"{y:.4f}" for y in ratios) + f" = {Y:.4f}",
        round(Y, 4), "", "sig_Y", cite,
    ))
    checks.assert_true("undersaturated", Y < 1.0,
                       f"Y = {Y:.4f} must be below 1.0 — at Y ≥ 1 no Webster cycle exists")

    if Y >= 1.0:
        limitations.append(
            f"the intersection is oversaturated (Y = {Y:.4f} ≥ 1.0): the demand "
            "cannot be cleared in any cycle length, so no optimum cycle, green "
            "split or delay is reported — add capacity (lanes, saturation flow) "
            "or reduce demand before timing the signal"
        )
        return {
            "status": "anomaly",
            "results": [],
            "parameters": [
                {"symbol": "y_i", "name": "Flow ratio per phase", "value": ", ".join(f"{y:.4f}" for y in ratios), "unit": "", "role": "derived"},
                {"symbol": "Y", "name": "Sum of the critical flow ratios", "value": f"{Y:.4f}", "unit": "", "role": "derived"},
                {"symbol": "L", "name": "Total lost time per cycle", "value": f"{L:g}", "unit": "s", "role": "given"},
            ],
            "assumptions": [
                "Webster's optimum cycle (1958) for an isolated fixed-time intersection",
                "one critical movement per phase; saturation flows are supplied, not derived from lane geometry",
            ],
            "limitations": limitations,
            "steps": steps,
            "plots": [],
            "checks": checks.items,
            "provenance": provenance.build(
                inputs=model.model_dump(), module_key="trn.signal_timing",
                module_version=VERSION, formula_id="sig_Y", standard_citation=cite,
            ),
        }

    # ── Webster optimum cycle and practical cycle ────────────────────────────
    co = (1.5 * L + 5.0) / (1.0 - Y)
    cycle = _ceil_to_5(co)
    steps.append(_step(
        "Webster optimum cycle length",
        r"C_o = \dfrac{1.5\,L + 5}{1 - Y}",
        f"C_o = (1.5·{L:g} + 5) / (1 − {Y:.4f}) = {1.5 * L + 5:.2f} / {1.0 - Y:.4f} = {co:.2f} s",
        round(co, 2), "s", "sig_webster_cycle", cite,
    ))
    steps.append(_step(
        "Practical cycle length",
        r"C = \lceil C_o \rceil_{5\,\mathrm{s}}",
        f"C = {cycle:.0f} s (optimum {co:.2f} s rounded up to the next 5 s — a controller works in whole seconds)",
        round(cycle, 2), "s", "sig_practical_cycle", cite,
        note=(f"optimum {co:.2f} s is already a multiple of 5 s, so no rounding up was needed"
              if abs(cycle - co) < 1e-9 else
              f"optimum {co:.2f} s is not a multiple of 5 s, so the cycle is rounded UP to {cycle:.0f} s — "
              f"the extra {cycle - co:.2f} s is slack the greens absorb"),
    ))

    # ── Effective green splits on the practical cycle ────────────────────────
    green_total = cycle - L
    greens = [(y / Y) * green_total for y in ratios]
    for p, y, g in zip(phases, ratios, greens):
        steps.append(_step(
            f"Effective green — {p.name}",
            r"g_i = \dfrac{y_i}{Y}\,(C - L)",
            f"g = ({y:.4f}/{Y:.4f})·({cycle:.0f} − {L:g}) = {g:.2f} s",
            round(g, 2), "s", "sig_green_split", cite,
        ))
    steps.append(_step(
        "Green-time check",
        r"\sum g_i = C - L",
        "Σg = " + " + ".join(f"{g:.2f}" for g in greens) + f" = {sum(greens):.2f} s = C − L = {green_total:.2f} s",
        round(sum(greens), 2), "s", "sig_green_split", cite,
    ))
    checks.assert_true("greens_sum", abs(sum(greens) - green_total) < 1e-6,
                       "the effective greens must sum to the practical cycle less the lost time")

    # ── Pedestrian minimum green (optional) ──────────────────────────────────
    ped_min = None
    ped_phase_idx = None
    if model.pedestrian_phase is not None:
        ped_phase_idx = next(i for i, p in enumerate(phases) if p.name == model.pedestrian_phase)
        ped_min = model.pedestrian_crossing_distance / model.pedestrian_walk_speed
        g_ped = greens[ped_phase_idx]
        steps.append(_step(
            f"Pedestrian minimum green — {model.pedestrian_phase}",
            r"t_{ped} = \dfrac{L_{cross}}{v_{walk}}",
            f"t_ped = {model.pedestrian_crossing_distance:g} / {model.pedestrian_walk_speed:g} = {ped_min:.2f} s; "
            f"allocated green {g_ped:.2f} s → {'ADEQUATE' if g_ped >= ped_min else 'INADEQUATE — short by ' + format(ped_min - g_ped, '.2f') + ' s'}",
            round(ped_min, 2), "s", "sig_ped_green", cite,
            note=f"walking speed {model.pedestrian_walk_speed:g} m/s (assumed 1.2 m/s unless changed)",
        ))
        checks.assert_true("ped_green_adequate", g_ped >= ped_min,
                           f"the {model.pedestrian_phase} green ({g_ped:.2f} s) must reach the pedestrian minimum ({ped_min:.2f} s)")

    # ── Webster average delay per approach ───────────────────────────────────
    delays: list[float | None] = []
    for p, y, g in zip(phases, ratios, greens):
        lam = g / cycle
        x = p.demand_flow / (lam * p.saturation_flow)
        q_s = p.demand_flow / 3600.0  # veh/s
        if x >= 1.0:
            delays.append(None)
            limitations.append(
                f"phase '{p.name}' has degree of saturation x = {x:.3f} ≥ 1 on the "
                "practical cycle — its Webster delay is not finite, so no delay is "
                "reported for that phase (the greens are still reported)"
            )
            checks.assert_true(f"delay_defined_{p.name}", False,
                               f"phase '{p.name}': x = {x:.3f} must stay below 1 for a finite Webster delay")
            continue
        term1 = cycle * (1 - lam) ** 2 / (2 * (1 - lam * x))
        term2 = x ** 2 / (2 * q_s * (1 - x))
        term3 = 0.65 * (cycle / q_s ** 2) ** (1.0 / 3.0) * x ** (2 + 5 * lam)
        d = term1 + term2 - term3
        delays.append(d)
        steps.append(_step(
            f"Webster average delay — {p.name}",
            r"d = \dfrac{C(1-\lambda)^2}{2(1-\lambda x)} + \dfrac{x^2}{2q(1-x)} - 0.65\left(\dfrac{C}{q^2}\right)^{1/3} x^{2+5\lambda}",
            f"λ = {lam:.4f}, x = {x:.4f}, q = {q_s:.4f} veh/s → d = {term1:.2f} + {term2:.2f} − {term3:.2f} = {d:.2f} s/veh",
            round(d, 2), "s/veh", "sig_webster_delay", cite,
        ))

    results: list[dict] = [
        {"key": "Y", "symbol": "Y", "value": round(Y, 4), "unit": "", "classification": "result"},
        {"key": "Co", "symbol": "C_o", "value": round(co, 2), "unit": "s", "classification": "result"},
        {"key": "cycle", "symbol": "C", "value": round(cycle, 2), "unit": "s", "classification": "result"},
    ]
    for i, g in enumerate(greens):
        results.append({"key": f"green_{i + 1}", "symbol": f"g_{i + 1}", "value": round(g, 2), "unit": "s", "classification": "result"})
    for i, d in enumerate(delays):
        if d is not None:
            results.append({"key": f"delay_{i + 1}", "symbol": f"d_{i + 1}", "value": round(d, 2), "unit": "s/veh", "classification": "result"})
    if ped_min is not None:
        results.append({"key": "ped_min_green", "symbol": "t_{ped}", "value": round(ped_min, 2), "unit": "s", "classification": "result"})

    parameters: list[dict] = [
        {"symbol": "L", "name": "Total lost time per cycle", "value": f"{L:g}", "unit": "s", "role": "given"},
        {"symbol": "Y", "name": "Sum of the critical flow ratios", "value": f"{Y:.4f}", "unit": "", "role": "derived"},
        {"symbol": "C_o", "name": "Webster optimum cycle length", "value": f"{co:.2f}", "unit": "s", "role": "derived"},
        {"symbol": "C", "name": "Practical cycle length", "value": f"{cycle:.0f}", "unit": "s", "role": "derived"},
    ]
    for p, y, g in zip(phases, ratios, greens):
        parameters.append({"symbol": "q", "name": f"Demand flow — {p.name}", "value": f"{p.demand_flow:g}", "unit": "veh/h", "role": "given"})
        parameters.append({"symbol": "s", "name": f"Saturation flow — {p.name}", "value": f"{p.saturation_flow:g}", "unit": "veh/h", "role": "given"})
        parameters.append({"symbol": "y", "name": f"Flow ratio — {p.name}", "value": f"{y:.4f}", "unit": "", "role": "derived"})
        parameters.append({"symbol": "g", "name": f"Effective green — {p.name}", "value": f"{g:.2f}", "unit": "s", "role": "derived"})
    if ped_min is not None:
        parameters.append({"symbol": "t_{ped}", "name": f"Pedestrian minimum green — {model.pedestrian_phase}", "value": f"{ped_min:.2f}", "unit": "s", "role": "derived"})

    assumptions = [
        "Webster's optimum cycle (1958) for an isolated fixed-time intersection",
        "one critical movement per phase; saturation flows are supplied, not derived from lane geometry",
        "practical cycle is the optimum rounded up to the next 5 s; greens are split on the practical cycle in proportion to the flow ratios",
    ]
    if ped_min is not None:
        assumptions.append(f"pedestrian walking speed {model.pedestrian_walk_speed:g} m/s (assumed 1.2 m/s unless changed)")
    limitations.extend([
        "coordination with neighbouring signals, actuated control, protected/permitted turns, platoon arrivals and pedestrian-only phases are outside this module",
        "delay is Webster's average delay per vehicle on the practical cycle; it is defined only while a phase's degree of saturation stays below 1",
    ])

    signal_plot = {
        "kind": "signal_timing",
        "cycle": round(cycle, 2),
        "optimum_cycle": round(co, 2),
        "lost_time": L,
        "phases": [
            {
                "name": p.name,
                "y": round(y, 4),
                "green": round(g, 2),
                "delay": round(d, 2) if d is not None else None,
            }
            for p, y, g, d in zip(phases, ratios, greens, delays)
        ],
        "ped": (
            {"phase": model.pedestrian_phase, "min_green": round(ped_min, 2)}
            if ped_min is not None
            else None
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
        "plots": [signal_plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="trn.signal_timing",
            module_version=VERSION,
            formula_id="sig_webster_cycle",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="trn.signal_timing",
        version=VERSION,
        domain="transportation",
        schema=SignalTimingInput,
        fn=run,
        output_keys=["Y", "Co", "cycle", "green_1", "green_2", "green_3", "green_4",
                     "delay_1", "delay_2", "delay_3", "delay_4", "ped_min_green"],
        formula_ids=["sig_flow_ratio", "sig_Y", "sig_webster_cycle", "sig_practical_cycle",
                     "sig_green_split", "sig_ped_green", "sig_webster_delay"],
    )
)
