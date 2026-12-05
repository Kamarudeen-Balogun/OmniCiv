"""env.water_disinfection — chlorination: chlorine demand plus the required
residual → the dose D; contact time t → the CT achieved against a GIVEN
required CT; daily chlorine use M = Q × D. The margin is reported
honestly — the worked plant meets its requirement exactly, with zero
margin.

Method
------
    D = demand + residual
    CT = C × t            with C = D (the applied dose — see assumptions)
    margin = CT − CT_req
    utilisation = CT / CT_req
    M = Q × D             (mg/L is g/m³, so m³/day × g/m³ = g/day → kg/day)

Dosing to the demand alone leaves zero residual at the tap, and the
residual is what keeps the water safe on the way there — so the dose is
always demand PLUS residual. Disinfection is concentration times time:
the same kill comes from more chlorine for less time, or less chlorine
for longer — which is why the contact tank, not just the dose, is part of
the design.

Codes
-----
* **USEPA Surface Water Treatment Rules (CT tables)** — the source of the
  required CT: the tables give CT for Giardia and virus inactivation by
  temperature and pH. The tables are NOT reproduced here — CT_req is a
  GIVEN input, and the worked value (45 mg·min/L, 3-log Giardia at 10 °C)
  is the example's given value, not a table lookup. No clause, edition or
  table number is cited.
* **WHO Guidelines for Drinking-water Quality** — the treated-water
  targets the residual serves (zero E. coli in 100 mL, free chlorine
  residual 0.2–0.5 mg/L at the tap).

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.units import magnitude, quantity
from ...core.validation import Checks
from ...schemas.environmental.water_disinfection import WaterDisinfectionInput

VERSION = "0.1.0"
_MG_L = "mg/L"
_CT = "mg·min/L"
_KG_DAY = "kg/day"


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


def run(model: WaterDisinfectionInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    Q = model.flow_m3_day
    demand = model.chlorine_demand
    residual = model.residual_required
    t = model.contact_time_min
    ct_req = model.ct_required

    # ── Step 1: chlorine dose ───────────────────────────────────────────────
    dose = demand + residual
    steps.append(_step(
        "Chlorine dose",
        r"D = \text{demand} + \text{residual}",
        f"{demand:g} + {residual:g} = {dose:g} {_MG_L}",
        round(dose, 3), _MG_L, "chlorine-dose", cite,
        note=(
            f"the residual carried is {residual:g} mg/L — the dose is what the water consumes "
            "plus what must be left at the tap. Dose to the demand alone and the residual is zero."
            if residual > 0
            else "no residual is carried (residual = 0), so the dose covers the demand only — "
            "nothing is left to protect the water on the way to the tap."
        ),
    ))
    checks.assert_true("dose_positive", dose > 0, f"chlorine dose D = {dose:g} mg/L must be positive")

    # ── Step 2: CT achieved ─────────────────────────────────────────────────
    ct = dose * t
    steps.append(_step(
        "CT achieved",
        r"CT = C \times t",
        f"C = D = {dose:g} {_MG_L};  CT = {dose:g} × {t:g} = {ct:g} {_CT}",
        round(ct, 2), _CT, "chlorine-ct", cite,
        note="Disinfection is concentration times time — the same kill from more chlorine for less time, or less chlorine for longer. C here is the applied dose D (demand + residual), as this module computes it — see the assumptions for how the regulated C (the residual at the contact-tank outlet) differs.",
    ))

    # ── Step 3: CT against the requirement ──────────────────────────────────
    margin = ct - ct_req
    utilisation = ct / ct_req
    verdict = "met exactly, with no margin" if abs(margin) < 1e-9 else (
        f"met, with {margin:g} {_CT} of margin" if margin > 0 else f"NOT met — short by {abs(margin):g} {_CT}"
    )
    steps.append(_step(
        "CT against the requirement",
        r"CT = C \times t\ \text{ vs }\ CT_{req}",
        f"CT = {ct:g} vs CT_req = {ct_req:g} — {verdict}",
        round(ct, 2), _CT, "chlorine-ct-check", cite,
        note=(
            "CT equals the given requirement exactly — met, but with zero margin: colder water "
            "or a higher demand would break it. A prudent design carries margin — a bigger "
            "contact tank or a higher residual."
            if abs(margin) < 1e-9
            else (
                f"CT exceeds the given requirement by {margin:g} {_CT} — the plant carries margin."
                if margin > 0
                else f"CT falls short of the given requirement by {abs(margin):g} {_CT} — the "
                "requirement is NOT met; the contact time or the dose must increase."
            )
        ),
    ))
    checks.assert_true(
        "ct_meets_requirement",
        ct >= ct_req,
        f"CT achieved {ct:g} mg·min/L must meet the required CT {ct_req:g} mg·min/L",
    )
    if abs(margin) < 1e-9:
        limitations.append(
            "CT is met exactly, with zero margin — colder water raises the required CT and "
            "a higher demand would break it; a prudent design carries margin"
        )
    if residual == 0:
        limitations.append(
            "no residual is carried to the tap — the water has no protection on the way "
            "there; the dose only covers the demand"
        )

    # ── Step 4: daily chlorine use ──────────────────────────────────────────
    # Pint owns the only unit conversion in the module: mg/L is g/m³, so
    # m³/day × g/m³ gives g/day, which becomes kg/day.
    dose_g_per_m3 = magnitude(quantity({"value": dose, "unit": "mg/L"}), "g/m**3")
    daily_kg = Q * dose_g_per_m3 / 1000.0
    steps.append(_step(
        "Daily chlorine use",
        r"M_{Cl} = Q \times D",
        f"{Q:,.0f} m³/day × {dose:g} g/m³ = {Q * dose_g_per_m3:,.0f} g/day = {daily_kg:g} {_KG_DAY}",
        round(daily_kg, 2), _KG_DAY, "chlorine-daily", cite,
        note=f"{dose:g} mg/L is {dose:g} g per cubic metre. The daily kilos are the plant's chemical bill — and its storage and safety case.",
    ))
    checks.assert_true("daily_use_non_negative", daily_kg >= 0, f"daily chlorine use {daily_kg:g} kg/day must be ≥ 0")

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "dose", "symbol": "D", "value": round(dose, 3), "unit": _MG_L, "classification": "result"},
        {"key": "CT", "symbol": "CT", "value": round(ct, 2), "unit": _CT, "classification": "result"},
        {"key": "ct_margin", "symbol": "CT - CT_{req}", "value": round(margin, 2), "unit": _CT, "classification": "result"},
        {"key": "utilisation", "symbol": "U", "value": round(utilisation, 3), "unit": "", "classification": "result"},
        {"key": "daily_kg", "symbol": "M_{Cl}", "value": round(daily_kg, 2), "unit": _KG_DAY, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "Q", "name": "Design flow", "value": f"{Q:,.0f}", "unit": "m³/day", "role": "given"},
        {"symbol": "demand", "name": "Chlorine demand", "value": f"{demand:g}", "unit": _MG_L, "role": "given"},
        {"symbol": "residual", "name": "Required residual", "value": f"{residual:g}", "unit": _MG_L, "role": "given"},
        {"symbol": "t", "name": "Contact time", "value": f"{t:g}", "unit": "min", "role": "given"},
        {"symbol": "CT_{req}", "name": "Required CT", "value": f"{ct_req:g}", "unit": _CT, "role": "given"},
        {"symbol": "D", "name": "Chlorine dose", "value": f"{dose:g}", "unit": _MG_L, "role": "derived"},
        {"symbol": "CT", "name": "Concentration × time", "value": f"{ct:g}", "unit": _CT, "role": "derived"},
        {"symbol": "CT - CT_{req}", "name": "CT margin over the requirement", "value": f"{margin:g}", "unit": _CT, "role": "derived"},
        {"symbol": "U", "name": "Utilisation (CT / CT_req)", "value": f"{utilisation:.3f}", "unit": "", "role": "derived"},
        {"symbol": "M_{Cl}", "name": "Daily chlorine use", "value": f"{daily_kg:g}", "unit": _KG_DAY, "role": "derived"},
    ]

    assumptions = [
        "CT is computed with the applied dose D as the concentration C, as in the worked example — the regulated C is the residual at the contact-tank outlet, which would give a lower CT",
        "the required CT is a given regulatory value — this module does not reproduce the CT tables; the worked value 45 mg·min/L is the 3-log Giardia requirement at 10 °C, supplied as the example's given CT_req",
        "contact time is the time in the clear-water tank at peak flow; the tank must be baffled so the water actually spends that long in it (t₁₀, not the mean)",
    ]
    limitations.extend([
        "the CT tables themselves (USEPA Surface Water Treatment Rules) are not reproduced — CT_req must be supplied from the applicable table for the target organism, temperature and pH",
        "temperature and pH change the required CT — colder water raises it; this module takes CT_req as given and does not adjust it",
        "chlorine decay along the distribution system is outside this module — the residual at the tap is what the dose must protect, and it falls with distance and time",
    ])

    # ── Plot: CT accumulating with contact time ──────────────────────────────
    # CT = D·t at a constant applied dose, so the achieved CT grows linearly
    # with time at slope D and meets the requirement at t_req = CT_req/D.
    # The curve is sampled from the module's own formula, not measured.
    _ct_points = [
        {"t_min": round(t * f, 2), "ct": round(dose * t * f, 2)}
        for f in (0.0, 0.25, 0.5, 0.75, 1.0)
    ]
    _t_req = round(ct_req / dose, 2) if dose > 0 else None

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
                "kind": "disinfection_ct",
                "format": "svg",
                "storage_path": None,
                "dose": round(dose, 3),
                "demand": demand,
                "residual": residual,
                "contact_time_min": t,
                "ct": round(ct, 2),
                "ct_required": ct_req,
                "ct_margin": round(margin, 2),
                "utilisation": round(utilisation, 3),
                "daily_kg": round(daily_kg, 2),
                "flow_m3_day": Q,
                "t_required_min": _t_req,
                "curve": _ct_points,
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="env.water_disinfection",
            module_version=VERSION,
            formula_id="chlorine-ct",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="env.water_disinfection",
        version=VERSION,
        domain="environmental",
        schema=WaterDisinfectionInput,
        fn=run,
        output_keys=["dose", "CT", "ct_margin", "utilisation", "daily_kg"],
        formula_ids=[
            "chlorine-dose",
            "chlorine-ct",
            "chlorine-ct-check",
            "chlorine-daily",
        ],
    )
)
