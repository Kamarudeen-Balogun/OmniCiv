"""hyd.water_demand — average and peak water demand from population and
per-capita use, plus service-reservoir (storage) sizing.

    average daily demand:  ADD = P · q                 (L/day → m³/day)
    grossed-up demand:     ADD_gross = ADD · (1 + losses/100)
    peak-day demand:       Q_peak_day = ADD_gross · f_day
    peak-hour demand:      Q_peak_hour = ADD_gross · f_hour
    service storage:       V = Q_peak_day · storage_days + V_fire

The per-capita figure is an ASSUMPTION the user states, never a universal
constant: the default 150 L/person/day is a design assumption for a piped
urban supply, changeable to whatever the scheme's guideline says (WHO
domestic water quantity guidance: about 20 L/person/day basic access,
about 50 intermediate, 100 and above optimal). The peak factors are
likewise stated design assumptions. Every assumption is reported with the
result, so the demand can be re-judged against any other figure.

The run carries the demand ladder (average → grossed-up → peak-day →
peak-hour, all in m³/day) and the storage stack (days of peak-day demand
plus the fire reserve) as plots.

Deterministic, self-checking and fully transparent — the returned ``steps[]``
are a Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.hydraulics.water_demand import WaterDemandInput

VERSION = "0.1.0"
_M3D = "m³/day"
_LS = "L/s"
_M3 = "m³"
_LPD = "L/person/day"
_L_PER_M3 = 1000.0
_S_PER_DAY = 86400.0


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


def _m3d_to_Ls(m3d: float) -> float:
    """Convert a demand in m³/day to a flow rate in L/s."""
    return m3d * _L_PER_M3 / _S_PER_DAY


def run(model: WaterDemandInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    P = model.population
    q = model.per_capita
    f_day = model.peak_day_factor
    f_hour = model.peak_hour_factor
    losses = model.losses_pct
    storage_days = model.storage_days
    fire = model.fire_storage

    # ── 1. Average daily demand ───────────────────────────────────────────────
    add_Ld = P * q  # L/day
    add = add_Ld / _L_PER_M3  # m³/day
    steps.append(_step(
        "Average daily demand",
        r"ADD = P \cdot q",
        f"ADD = {P:,} × {q:g} = {add_Ld:,.0f} L/day = {add:.1f} {_M3D}",
        round(add, 1), _M3D, "demand_average", standard_citation,
        note=(
            f"q = {q:g} L/person/day sits outside the usual 20–500 design range — "
            "check it is the scheme's intended figure and not a units slip (see the limitation)"
            if q < 20.0 or q > 500.0
            else f"q = {q:g} L/person/day sits inside the usual 20–500 design range"
        ),
    ))
    checks.assert_true("demand_positive", add > 0, f"average demand ADD = {add:.1f} m³/day must be positive")

    # ── 2. Losses / unaccounted-for water ─────────────────────────────────────
    add_gross = add * (1.0 + losses / 100.0)
    if losses > 0.0:
        steps.append(_step(
            "Grossed-up average demand (losses)",
            r"ADD_{gross} = ADD \cdot \left(1 + \dfrac{losses}{100}\right)",
            f"ADD_gross = {add:.1f}·(1 + {losses:g}/100) = {add_gross:.1f} {_M3D}",
            round(add_gross, 1), _M3D, "demand_average", standard_citation,
        ))
    else:
        steps.append(_step(
            "Grossed-up average demand (losses)",
            r"ADD_{gross} = ADD",
            f"no losses allowed for (losses = 0%) → ADD_gross = ADD = {add:.1f} {_M3D}",
            round(add_gross, 1), _M3D, "demand_average", standard_citation,
        ))

    # ── 3. Peak-day demand ────────────────────────────────────────────────────
    peak_day = add_gross * f_day
    steps.append(_step(
        "Peak-day demand",
        r"Q_{peak,day} = ADD_{gross} \cdot f_{day}",
        f"Q_peak,day = {add_gross:.1f}·{f_day:g} = {peak_day:.1f} {_M3D}  ({_m3d_to_Ls(peak_day):.3f} {_LS})",
        round(peak_day, 1), _M3D, "demand_peak_day", standard_citation,
    ))

    # ── 4. Peak-hour demand ───────────────────────────────────────────────────
    peak_hour = add_gross * f_hour
    peak_hour_Ls = _m3d_to_Ls(peak_hour)
    steps.append(_step(
        "Peak-hour demand",
        r"Q_{peak,hour} = ADD_{gross} \cdot f_{hour}",
        f"Q_peak,hour = {add_gross:.1f}·{f_hour:g} = {peak_hour:.1f} {_M3D} = {peak_hour_Ls:.3f} {_LS}",
        round(peak_hour, 1), _M3D, "demand_peak_hour", standard_citation,
    ))
    checks.assert_true(
        "peak_hour_above_average", peak_hour >= add_gross,
        f"peak-hour demand {peak_hour:.1f} m³/day must be at least the average {add_gross:.1f} m³/day",
    )

    # ── 5. Service storage ────────────────────────────────────────────────────
    storage_balance = peak_day * storage_days
    storage = storage_balance + fire
    steps.append(_step(
        "Service-reservoir storage",
        r"V = Q_{peak,day} \cdot t_{storage} + V_{fire}",
        f"V = {peak_day:.1f}·{storage_days:g} + {fire:g} = {storage_balance:.1f} + {fire:g} = {storage:.1f} {_M3}",
        round(storage, 1), _M3, "demand_storage", standard_citation,
    ))
    checks.assert_true("storage_non_negative", storage >= 0, f"storage V = {storage:.1f} m³ must be ≥ 0")

    # ── Results ───────────────────────────────────────────────────────────────
    results: list[dict] = [
        {"key": "ADD_m3d", "symbol": "ADD", "value": round(add, 1), "unit": _M3D, "classification": "result"},
        {"key": "ADD_Ls", "symbol": "ADD", "value": round(_m3d_to_Ls(add), 3), "unit": _LS, "classification": "result"},
        {"key": "ADD_gross_m3d", "symbol": "ADD_{gross}", "value": round(add_gross, 1), "unit": _M3D, "classification": "result"},
        {"key": "peak_day_m3d", "symbol": "Q_{peak,day}", "value": round(peak_day, 1), "unit": _M3D, "classification": "result"},
        {"key": "peak_day_Ls", "symbol": "Q_{peak,day}", "value": round(_m3d_to_Ls(peak_day), 3), "unit": _LS, "classification": "result"},
        {"key": "peak_hour_m3d", "symbol": "Q_{peak,hour}", "value": round(peak_hour, 1), "unit": _M3D, "classification": "result"},
        {"key": "peak_hour_Ls", "symbol": "Q_{peak,hour}", "value": round(peak_hour_Ls, 3), "unit": _LS, "classification": "result"},
        {"key": "storage_m3", "symbol": "V", "value": round(storage, 1), "unit": _M3, "classification": "result"},
    ]

    # ── Parameters (nomenclature) ─────────────────────────────────────────────
    parameters: list[dict] = [
        {"symbol": "P", "name": "Design population", "value": f"{P:,}", "unit": "persons", "role": "given"},
        {"symbol": "q", "name": "Per-capita water use", "value": f"{q:g}", "unit": _LPD, "role": "given"},
        {"symbol": "f_{day}", "name": "Peak-day factor", "value": f"{f_day:g}", "unit": "", "role": "given"},
        {"symbol": "f_{hour}", "name": "Peak-hour factor", "value": f"{f_hour:g}", "unit": "", "role": "given"},
        {"symbol": "losses", "name": "Losses / unaccounted-for water", "value": f"{losses:g}", "unit": "%", "role": "given"},
        {"symbol": "ADD", "name": "Average daily demand", "value": f"{add:.1f}", "unit": _M3D, "role": "derived"},
        {"symbol": "ADD_{gross}", "name": "Grossed-up average daily demand", "value": f"{add_gross:.1f}", "unit": _M3D, "role": "derived"},
        {"symbol": "Q_{peak,day}", "name": "Peak-day demand", "value": f"{peak_day:.1f}", "unit": _M3D, "role": "derived"},
        {"symbol": "Q_{peak,hour}", "name": "Peak-hour demand", "value": f"{peak_hour:.1f}", "unit": _M3D, "role": "derived"},
        {"symbol": "t_{storage}", "name": "Storage held (days of peak-day demand)", "value": f"{storage_days:g}", "unit": "days", "role": "given"},
        {"symbol": "V_{fire}", "name": "Fire reserve", "value": f"{fire:g}", "unit": _M3, "role": "given"},
        {"symbol": "V", "name": "Service-reservoir storage", "value": f"{storage:.1f}", "unit": _M3, "role": "derived"},
    ]

    assumptions = [
        f"per-capita use q = {q:g} L/person/day is a DESIGN ASSUMPTION for this scheme — it is not a universal constant. "
        "WHO domestic water quantity guidance puts basic access at about 20 L/person/day, intermediate at about 50, "
        "and optimal at 100 and above; the scheme's design figure sits above those minima and must come from its own guideline",
        f"peak-day factor {f_day:g} and peak-hour factor {f_hour:g} are stated design assumptions, not measured values for this scheme — "
        "small communities peak harder than large ones, so the factors should come from the scheme's own guideline where one exists",
        f"losses / unaccounted-for water {losses:g}% is taken as given (0 = no losses assumed)",
        f"service storage {storage_days:g} days of peak-day demand plus {fire:g} m³ fire reserve is a stated design assumption — "
        "it is balancing + emergency storage for a service reservoir, not a source-yield or treatment-plant sizing",
    ]
    if q < 20.0 or q > 500.0:
        limitations.append(
            f"per-capita use q = {q:g} L/person/day sits outside the usual design range of 20–500 — "
            "check it is the scheme's intended figure and not a units slip (L/person/day, not m³/person/day)"
        )
    limitations.extend([
        "the storage figure does not check whether the source can refill the reservoir — that needs the source yield, which this module does not take",
        "demand is for the stated population only — non-domestic demand (schools, clinics, industry, livestock) is not included unless it is folded into the per-capita figure",
    ])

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
                "kind": "water_demand",
                "format": "svg",
                "storage_path": None,
                "ADD_m3d": round(add, 1),
                "ADD_gross_m3d": round(add_gross, 1),
                "peak_day_m3d": round(peak_day, 1),
                "peak_hour_m3d": round(peak_hour, 1),
                "storage_balance_m3": round(storage_balance, 1),
                "fire_m3": fire,
                "storage_m3": round(storage, 1),
                "storage_days": storage_days,
                "demand_unit": _M3D,
                "volume_unit": _M3,
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="hyd.water_demand",
            module_version=VERSION,
            formula_id="demand_peak_hour",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="hyd.water_demand",
        version=VERSION,
        domain="hydraulics",
        schema=WaterDemandInput,
        fn=run,
        output_keys=["ADD_m3d", "ADD_Ls", "ADD_gross_m3d", "peak_day_m3d", "peak_day_Ls", "peak_hour_m3d", "peak_hour_Ls", "storage_m3"],
        formula_ids=[
            "demand_average",
            "demand_peak_day",
            "demand_peak_hour",
            "demand_storage",
        ],
    )
)
