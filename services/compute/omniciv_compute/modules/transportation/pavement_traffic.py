"""transport.pavement_traffic — design traffic for a pavement: AADT, % heavy
vehicles, directional distribution, lane distribution, truck factor, growth
rate and design life → daily ESALs in the design lane, growth factor G and
design ESALs W18 (AASHTO 1993 traffic method).

Method
------
A pavement is designed for axles, not vehicles. The AASHTO 1993 Guide for
Design of Pavement Structures counts **equivalent single-axle loads
(ESALs)** — 80 kN standard-axle passes. Only the heavy vehicles damage the
pavement, only the design direction counts, and only the design lane counts:

    ESAL_day = AADT × %HV × DD × LDF × TF

Traffic grows, so the design load is not today's daily ESALs times the
design life — it is today's times the **growth factor**, which compounds
the growth rate over the life:

    G = ((1 + r)^n − 1) / r        (G = n when r = 0)
    W18 = ESAL_day × 365 × G

Codes
-----
* **AASHTO 1993** — the only path implemented (v0.1.0). The UK DMRB route
  (HD 24/06) converts traffic to cumulative standard axles with class
  wear-factor tables and a different growth treatment; no closed-form path
  could be verified from the standard itself, so it is left out rather than
  invented — the schema accepts ``code="AASHTO"`` only. There is no
  Eurocode pavement-traffic method. The gap is recorded in
  docs/HANDOVER.md.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.derivations import force_to_kn, truck_factor_from_axles
from ...core.validation import Checks
from ...schemas.shared_derivations import AxleLoad
from ...schemas.transportation.pavement_traffic import PavementTrafficInput

VERSION = "0.1.0"
_ESAL_DAY = "ESALs/day"
_ESAL = "ESALs"
_MILLION_ESAL = "×10⁶ ESALs"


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


def run(model: PavementTrafficInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    # H13 — axle loads in the units the exam gave them, converted
    # explicitly to the module's canonical kN.
    axle_alt = model.axles is not None and model.axle_load_unit == "N"
    if axle_alt:
        converted = []
        notes = []
        for a in model.axles:  # type: ignore[union-attr]
            v, note = force_to_kn(a.load_kn, "N")
            converted.append(AxleLoad(kind=a.kind, load_kn=v))
            notes.append(f"{a.kind} {note}")
        model = model.model_copy(update={"axles": converted})
        steps.append(_step(
            "Axle loads in kN",
            r"P = P_{N} / 1000",
            "; ".join(notes) + " kN",
            round(converted[0].load_kn, 3), "kN", "unit-load-n-kn", cite,
            note="The exam states the axle loads in N; the truck factor works in kN — the conversion is shown, not assumed.",
        ))

    aadt = model.AADT
    pct_hv = model.pct_heavy / 100.0
    dd = model.directional_distribution
    ldf = model.lane_distribution
    if model.truck_factor is not None:
        tf = model.truck_factor
    else:
        # H9 — the truck factor from the axle loads (4th-power rule).
        tf_out = truck_factor_from_axles([a.model_dump() for a in model.axles])
        tf = tf_out["truck_factor"]
        steps.extend(tf_out["steps"])
    r = model.growth_rate / 100.0
    n = model.design_life

    # ── Daily ESALs in the design lane ───────────────────────────────────────
    esal_day = aadt * pct_hv * dd * ldf * tf
    steps.append(_step(
        "Daily ESALs in the design lane",
        r"ESAL_{day} = AADT \times \%HV \times DD \times LDF \times TF",
        f"{aadt:g} × {pct_hv:g} × {dd:g} × {ldf:g} × {tf:g} = {esal_day:.2f} {_ESAL_DAY}",
        round(esal_day, 2), _ESAL_DAY, "traffic-daily-esal", cite,
        note=(f"Only the heavy vehicles damage the pavement — {model.pct_heavy:g}% of AADT — "
              f"only {dd * 100:g}% of them go each way (DD = {dd:g}), and only {ldf * 100:g}% "
              f"use the design lane (LDF = {ldf:g}); the cars barely count."),
    ))

    # ── Growth factor over the design life ───────────────────────────────────
    if r == 0.0:
        g = n
        steps.append(_step(
            "Growth factor over the design life",
            r"G = \frac{(1 + r)^n - 1}{r} = n\ \text{when } r = 0",
            f"no growth (r = 0) → G = n = {g:g}",
            round(g, 2), "", "traffic-growth", cite,
            note="With no growth the road carries exactly n years of today's traffic.",
        ))
    else:
        g = ((1.0 + r) ** n - 1.0) / r
        steps.append(_step(
            "Growth factor over the design life",
            r"G = \frac{(1 + r)^n - 1}{r}",
            f"((1 + {r:g})^{n:g} − 1) ÷ {r:g} = ({(1.0 + r) ** n:.4f} − 1) ÷ {r:g} = {g:.2f}",
            round(g, 2), "", "traffic-growth", cite,
            note=f"{n:g} years at {model.growth_rate:g}% growth is not {n:g} years of today's traffic — it is {g:.2f} years' worth.",
        ))
    checks.assert_true("growth_exceeds_life", g >= n,
                       f"growth factor G = {g:.2f} must be at least the design life n = {n:g} (compound growth never shrinks the load)")

    # ── Design ESALs ─────────────────────────────────────────────────────────
    w18 = esal_day * 365.0 * g
    steps.append(_step(
        "Design ESALs",
        r"W_{18} = ESAL_{day} \times 365 \times G",
        f"{esal_day:.2f} × 365 × {g:.2f} = {w18:,.0f} {_ESAL} ≈ {w18 / 1e6:.2f} × 10⁶",
        round(w18, 0), _ESAL, "traffic-design-esals", cite,
        note="The number the pavement is designed for: the standard-axle passes over the whole design life.",
    ))
    checks.assert_true("design_traffic_positive", w18 > 0,
                       f"design ESALs W18 = {w18:,.0f} must be positive — with no heavy vehicles there is no design traffic")

    # Waterfall steps (each factor applied in turn) and the cumulative
    # design traffic by year — both the engine's own numbers, for the diagram.
    funnel = [
        {"label": "AADT", "value": round(aadt, 2)},
        {"label": "after %HV", "value": round(aadt * pct_hv, 2)},
        {"label": "after DD", "value": round(aadt * pct_hv * dd, 2)},
        {"label": "after LDF", "value": round(aadt * pct_hv * dd * ldf, 2)},
        {"label": "ESAL/day", "value": round(esal_day, 2)},
    ]
    growth_curve = []
    for _yr in range(int(n) + 1):
        if r == 0.0:
            _cum = esal_day * 365.0 * _yr
        else:
            _cum = esal_day * 365.0 * ((1.0 + r) ** _yr - 1.0) / r
        growth_curve.append({"year": _yr, "cum_millions": round(_cum / 1e6, 4)})
    traffic_plot = {
        "kind": "traffic_waterfall",
        "funnel": funnel,
        "growth_curve": growth_curve,
        "esal_day": round(esal_day, 2),
        "growth_factor": round(g, 2),
        "w18": round(w18, 0),
        "w18_millions": round(w18 / 1e6, 2),
        "design_life": n,
        "growth_rate_pct": model.growth_rate,
    }
    steps.append(_step(
        "Design traffic in millions of ESALs",
        r"W_{18} = \dfrac{W_{18}}{10^6}",
        f"{w18:,.0f} ÷ 10⁶ = {w18 / 1e6:.2f} × 10⁶ ESALs — the design traffic the pavement is sized for",
        round(w18 / 1e6, 2), _MILLION_ESAL, "traffic-class", cite,
        note="No traffic class (light / medium / heavy) is assigned here — this module reports the design ESALs and leaves the class to the project's design method.",
    ))

    # ── Results, in output_keys order ────────────────────────────────────────
    results: list[dict] = [
        {"key": "ESAL_day", "symbol": "ESAL_{day}", "value": round(esal_day, 2), "unit": _ESAL_DAY, "classification": "result"},
        {"key": "G", "symbol": "G", "value": round(g, 2), "unit": "", "classification": "result"},
        {"key": "W18", "symbol": "W_{18}", "value": round(w18, 0), "unit": _ESAL, "classification": "result"},
        {"key": "W18_millions", "symbol": "W_{18}", "value": round(w18 / 1e6, 2), "unit": _MILLION_ESAL, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "code", "name": "Design standard", "value": "AASHTO 1993", "unit": "", "role": "given"},
        {"symbol": "AADT", "name": "Annual average daily traffic", "value": f"{aadt:g}", "unit": "veh/day", "role": "given"},
        {"symbol": "\\%HV", "name": "Heavy vehicles", "value": f"{model.pct_heavy:g}", "unit": "% of AADT", "role": "given"},
        {"symbol": "DD", "name": "Directional distribution", "value": f"{dd:g}", "unit": "", "role": "given"},
        {"symbol": "LDF", "name": "Lane distribution factor", "value": f"{ldf:g}", "unit": "", "role": "given"},
        {"symbol": "TF", "name": "Truck factor", "value": f"{tf:g}", "unit": "ESALs/HV", "role": "derived" if model.axles is not None else "given"},
        {"symbol": "P_{axle}", "name": "Axle loads", "value": ", ".join(f"{a.load_kn:g}" for a in model.axles) if model.axles is not None else "— (truck factor supplied)", "unit": "kN", "role": "derived" if axle_alt else "given"},
        {"symbol": "r", "name": "Traffic growth rate", "value": f"{model.growth_rate:g}", "unit": "%/year", "role": "given"},
        {"symbol": "n", "name": "Design life", "value": f"{n:g}", "unit": "years", "role": "given"},
        {"symbol": "ESAL_{day}", "name": "Daily ESALs in the design lane", "value": f"{esal_day:.2f}", "unit": _ESAL_DAY, "role": "derived"},
        {"symbol": "G", "name": "Growth factor over the design life", "value": f"{g:.2f}", "unit": "", "role": "derived"},
        {"symbol": "W_{18}", "name": "Design ESALs", "value": f"{w18:,.0f}", "unit": _ESAL, "role": "derived"},
    ]

    assumptions = [
        "AASHTO 1993 traffic method — ESALs are 80 kN standard-axle passes",
        "growth is compound at a constant rate — a planning assumption, not a measurement",
        ("the truck factor converts mixed heavy traffic into standard axles; it was derived from the axle loads by the 4th-power rule (see the axle steps)"
         if model.axles is not None
         else "the truck factor converts mixed heavy traffic into standard axles; it is supplied by the user, not derived from a vehicle count here"),
        "damage grows with the fourth power of axle load — the truck factor already hides this, so the design ESALs are only as honest as the enforcement behind them",
    ]
    limitations.extend([
        "the DMRB (UK) traffic method (HD 24/06, class wear factors) is not implemented — no closed-form path could be verified from the standard itself",
        "axle-load spectra, overloads and seasonal variation are outside this module — they enter through the truck factor",
    ])

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [traffic_plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="transport.pavement_traffic",
            module_version=VERSION,
            formula_id="traffic-design-esals",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="transport.pavement_traffic",
        version=VERSION,
        domain="transportation",
        schema=PavementTrafficInput,
        fn=run,
        output_keys=["ESAL_day", "G", "W18", "W18_millions"],
        formula_ids=[
            "traffic-daily-esal",
            "traffic-growth",
            "traffic-design-esals",
            "traffic-class",
        ],
    )
)
