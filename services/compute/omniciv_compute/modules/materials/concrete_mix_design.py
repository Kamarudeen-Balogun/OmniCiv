"""mat.concrete_mix_design — concrete mix proportions per cubic metre by
the absolute-volume method (ACI 211.1 procedure).

Method
------
* Target mean strength (ACI 318 target-mean equations):
  f_cr = max(f'_c + 1.34·s, f'_c + 2.33·s − 3.45)  (MPa).
* Cement content from the supplied water content and w/c ratio:
  C = W / (w/c).
* Absolute volumes (per 1 m³): V_cement = C/(SG_c·1000),
  V_water = W/1000, V_air = air%/100. The remaining volume is aggregate:
  V_agg = 1 − V_cement − V_water − V_air, split by the supplied fine
  fraction f: V_fine = f·V_agg, V_coarse = (1−f)·V_agg; masses follow
  from the specific gravities (M = V·SG·1000). The mix ratio by mass is
  stated per kg of cement.

Codes
-----
* **ACI 211.1** — the absolute-volume proportioning procedure; the
  target-mean-strength equations are those of ACI 318. No edition
  number is cited (the procedure is the method, not a clause).
* Left out and flagged: the ACI 211.1 w/c–strength and water-content
  tables (Tables 6.3.3 / 6.3.4) — w/c, water content, air content and
  the fine-aggregate fraction are supplied by the user, so no table
  value is reproduced from memory; the DOE / BS 8500 method is a
  different proportioning basis and is not implemented; admixtures,
  moisture corrections for wet aggregates and trial-mix adjustments
  are outside this module.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.derivations import stress_to_mpa
from ...core.validation import Checks
from ...schemas.materials.concrete_mix_design import ConcreteMixDesignInput

VERSION = "0.1.0"
_MPA = "MPa"
_KG_M3 = "kg/m³"
_M3 = "m³"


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


def run(model: ConcreteMixDesignInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []
    cite = standard_citation

    # H13 — strengths in the units the exam gave them, converted explicitly
    # to the module's canonical MPa.
    fck_alt = model.fck_unit == "kPa"
    s_alt = model.std_dev_unit == "kPa"
    if fck_alt:
        v, note = stress_to_mpa(model.fck, "kPa")
        model = model.model_copy(update={"fck": v})
        steps.append(_step(
            "Characteristic strength in MPa",
            r"f'_c = f'_{c,kPa} / 1000",
            note + " MPa",
            round(v, 3), _MPA, "unit-stress-kpa-mpa", cite,
            note="The specification states the strength in kPa; the calculation works in MPa — the conversion is shown, not assumed.",
        ))
    if s_alt:
        v, note = stress_to_mpa(model.std_dev, "kPa")
        model = model.model_copy(update={"std_dev": v})
        steps.append(_step(
            "Standard deviation in MPa",
            r"s = s_{kPa} / 1000",
            note + " MPa",
            round(v, 3), _MPA, "unit-stress-kpa-mpa", cite,
            note="The past results state the deviation in kPa; the calculation works in MPa — the conversion is shown, not assumed.",
        ))

    fck = model.fck
    s = model.std_dev
    wc = model.wc_ratio
    water = model.water_kg_m3

    # ── Target mean strength ─────────────────────────────────────────────────
    fcr1 = fck + 1.34 * s
    fcr2 = fck + 2.33 * s - 3.45
    fcr = max(fcr1, fcr2)
    steps.append(_step(
        "Target mean strength",
        r"f_{cr} = \max\left(f'_c + 1.34s,\ f'_c + 2.33s - 3.45\right)",
        f"f'_c + 1.34s = {_num(fck)} + 1.34 × {_num(s)} = {_num(round(fcr1, 2))} MPa; "
        f"f'_c + 2.33s − 3.45 = {_num(fck)} + 2.33 × {_num(s)} − 3.45 = {_num(round(fcr2, 2))} MPa → f_cr = {_num(round(fcr, 2))} MPa",
        round(fcr, 2), _MPA, "mix_target_strength", cite,
        note=(
            f"the first term governs: f'_c + 1.34s = {_num(round(fcr1, 2))} MPa ≥ "
            f"f'_c + 2.33s − 3.45 = {_num(round(fcr2, 2))} MPa — the mix is designed for "
            "the mean, not the characteristic strength."
            if fcr1 >= fcr2
            else f"the second term governs: f'_c + 2.33s − 3.45 = {_num(round(fcr2, 2))} MPa > "
            f"f'_c + 1.34s = {_num(round(fcr1, 2))} MPa — the mix is designed for "
            "the mean, not the characteristic strength."
        ),
    ))

    # ── Cement content ───────────────────────────────────────────────────────
    cement = water / wc
    steps.append(_step(
        "Cement content",
        r"C = \dfrac{W}{w/c}",
        f"C = {_num(water)} ÷ {_num(wc)} = {_num(round(cement, 1))} kg/m³",
        round(cement, 1), _KG_M3, "mix_cement_content", cite,
        note="The w/c ratio is supplied by the engineer (chosen for the target strength and exposure), not looked up from a table.",
    ))

    # ── Absolute volumes ─────────────────────────────────────────────────────
    v_cement = cement / (model.sg_cement * 1000.0)
    v_water = water / 1000.0
    v_air = model.air_pct / 100.0
    v_agg = 1.0 - v_cement - v_water - v_air
    steps.append(_step(
        "Absolute volumes — cement, water, air",
        r"V = \dfrac{M}{SG \cdot 1000}",
        f"V_cement = {_num(round(cement, 1))} ÷ ({_num(model.sg_cement)} × 1000) = {_num(round(v_cement, 5))} m³; "
        f"V_water = {_num(water)} ÷ 1000 = {_num(round(v_water, 3))} m³; "
        f"V_air = {_num(model.air_pct)}% = {_num(round(v_air, 3))} m³",
        round(v_cement, 5), _M3, "mix_absolute_volumes", cite,
    ))

    if v_agg <= 0:
        checks.assert_true(
            "aggregate_volume_positive",
            False,
            f"cement + water + air already fill {_num(round(1 - v_agg, 3))} m³ of the cubic metre — no volume is left for aggregate; lower the water content or the w/c ratio",
        )
        steps.append(_step(
            "Aggregate volume — no volume left",
            r"V_{agg} = 1 - V_{cement} - V_{water} - V_{air}",
            f"V_cement + V_water + V_air = {_num(round(1 - v_agg, 3))} m³ ≥ 1 m³, so "
            f"V_agg = {_num(round(v_agg, 5))} m³ ≤ 0 — no volume is left for aggregate; "
            "lower the water content or the w/c ratio",
            round(v_agg, 5), _M3, "mix_aggregates", cite,
        ))
        limitations.append(
            "no volume is left for aggregate — the supplied water content and w/c ratio cannot make 1 m³ of concrete; the run reports an anomaly and no proportions"
        )
        return {
            "status": "anomaly",
            "results": [],
            "parameters": [],
            "assumptions": [
                "absolute-volume method (ACI 211.1): component volumes sum to 1.000 m³",
                "weights are for dry aggregates at the supplied specific gravities; no moisture correction",
            ],
            "limitations": limitations,
            "steps": steps,
            "plots": [],
            "checks": checks.items,
            "provenance": provenance.build(
                inputs=model.model_dump(),
                module_key="mat.concrete_mix_design",
                module_version=VERSION,
                formula_id="mix_target_strength",
                standard_citation=standard_citation,
            ),
        }

    v_fine = model.fine_fraction * v_agg
    v_coarse = (1.0 - model.fine_fraction) * v_agg
    fine = v_fine * model.sg_fine * 1000.0
    coarse = v_coarse * model.sg_coarse * 1000.0
    steps.append(_step(
        "Aggregate volume and masses",
        r"V_{agg} = 1 - V_{cement} - V_{water} - V_{air},\quad M = V \cdot SG \cdot 1000",
        f"V_agg = 1 − {_num(round(v_cement, 5))} − {_num(round(v_water, 3))} − {_num(round(v_air, 3))} = {_num(round(v_agg, 5))} m³; "
        f"fine ({_num(model.fine_fraction * 100)}% of aggregate volume): V = {_num(round(v_fine, 5))} m³ → M = {_num(round(fine, 1))} kg/m³; "
        f"coarse: V = {_num(round(v_coarse, 5))} m³ → M = {_num(round(coarse, 1))} kg/m³",
        round(fine, 1), _KG_M3, "mix_aggregates", cite,
    ))

    total_mass = water + cement + fine + coarse
    vol_sum = v_cement + v_water + v_air + v_fine + v_coarse
    ratio_fine = fine / cement
    ratio_coarse = coarse / cement
    steps.append(_step(
        "Yield check and mix ratio",
        r"\sum V = 1.000\ \mathrm{m^3},\quad \text{ratio} = 1 : \frac{M_{fine}}{C} : \frac{M_{coarse}}{C}",
        f"ΣV = {_num(round(v_cement, 5))} + {_num(round(v_water, 3))} + {_num(round(v_air, 3))} + {_num(round(v_fine, 5))} + {_num(round(v_coarse, 5))} = {_num(round(vol_sum, 3))} m³; "
        f"total mass = {_num(round(total_mass, 1))} kg/m³; ratio 1 : {_num(round(ratio_fine, 2))} : {_num(round(ratio_coarse, 2))} (cement : fine : coarse, by mass)",
        round(total_mass, 1), _KG_M3, "mix_yield", cite,
    ))

    checks.assert_true(
        "target_above_characteristic",
        fcr > fck,
        f"target mean strength {_num(round(fcr, 2))} MPa exceeds the characteristic strength {_num(fck)} MPa",
    )
    checks.assert_true(
        "yield_is_one_cubic_metre",
        abs(vol_sum - 1.0) <= 1e-9,
        f"component volumes sum to {_num(round(vol_sum, 5))} m³ — the mix yields exactly 1 m³",
    )
    checks.assert_true(
        "cement_from_wc",
        abs(cement * wc - water) <= 1e-6 * max(1.0, water),
        f"cement × w/c = {_num(round(cement, 1))} × {_num(wc)} = {_num(round(cement * wc, 1))} kg/m³, the supplied water content",
    )

    limitations.append(
        "the w/c–strength and water-content tables (ACI 211.1 Tables 6.3.3 / 6.3.4) are NOT reproduced — w/c, water content, air content and the fine-aggregate fraction are supplied by the user"
    )
    limitations.append(
        "the DOE / BS 8500 method is a different proportioning basis and is not implemented — only the ACI 211.1 absolute-volume procedure"
    )
    limitations.append(
        "admixtures, moisture corrections for wet aggregates and trial-mix adjustments are outside this module — weights are for dry aggregates at the supplied specific gravities"
    )

    results: list[dict] = [
        {"key": "f_cr", "symbol": "f_{cr}", "value": round(fcr, 2), "unit": _MPA, "classification": "result"},
        {"key": "cement_kg_m3", "symbol": "C", "value": round(cement, 1), "unit": _KG_M3, "classification": "result"},
        {"key": "water_kg_m3", "symbol": "W", "value": round(water, 1), "unit": _KG_M3, "classification": "result"},
        {"key": "fine_kg_m3", "symbol": "M_{fine}", "value": round(fine, 1), "unit": _KG_M3, "classification": "result"},
        {"key": "coarse_kg_m3", "symbol": "M_{coarse}", "value": round(coarse, 1), "unit": _KG_M3, "classification": "result"},
        {"key": "total_mass_kg_m3", "symbol": "M_{tot}", "value": round(total_mass, 1), "unit": _KG_M3, "classification": "result"},
        {"key": "wc_ratio", "symbol": "w/c", "value": round(wc, 3), "unit": "", "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "f'_c", "name": "Specified characteristic strength", "value": f"{fck:g}", "unit": _MPA, "role": "derived" if fck_alt else "given"},
        {"symbol": "s", "name": "Standard deviation of past results", "value": f"{s:g}", "unit": _MPA, "role": "derived" if s_alt else "given"},
        {"symbol": "f_{cr}", "name": "Target mean strength", "value": f"{round(fcr, 2):g}", "unit": _MPA, "role": "derived"},
        {"symbol": "w/c", "name": "Water–cement ratio (supplied)", "value": f"{wc:g}", "unit": "", "role": "given"},
        {"symbol": "W", "name": "Mixing water (supplied)", "value": f"{water:g}", "unit": _KG_M3, "role": "given"},
        {"symbol": "C", "name": "Cement content", "value": f"{round(cement, 1):g}", "unit": _KG_M3, "role": "derived"},
        {"symbol": "M_{fine}", "name": "Fine aggregate", "value": f"{round(fine, 1):g}", "unit": _KG_M3, "role": "derived"},
        {"symbol": "M_{coarse}", "name": "Coarse aggregate", "value": f"{round(coarse, 1):g}", "unit": _KG_M3, "role": "derived"},
        {"symbol": "M_{tot}", "name": "Total mass per m³", "value": f"{round(total_mass, 1):g}", "unit": _KG_M3, "role": "derived"},
        {"symbol": "1 : fine : coarse", "name": "Mix ratio by mass (cement : fine : coarse)", "value": f"1 : {round(ratio_fine, 2):g} : {round(ratio_coarse, 2):g}", "unit": "", "role": "derived"},
    ]

    assumptions = [
        "absolute-volume method (ACI 211.1): the component volumes sum to exactly 1.000 m³",
        "target mean strength by the ACI 318 equations f_cr = max(f'_c + 1.34s, f'_c + 2.33s − 3.45)",
        "the w/c ratio, water content, air content and fine-aggregate fraction are engineer-supplied choices, not table look-ups",
        "weights are for dry aggregates at the supplied specific gravities; no moisture correction and no admixture",
    ]

    mix_plot = {
        "kind": "mix_proportions",
        "masses": {
            "cement": round(cement, 1),
            "water": round(water, 1),
            "fine": round(fine, 1),
            "coarse": round(coarse, 1),
        },
        "volumes": {
            "cement": round(v_cement, 5),
            "water": round(v_water, 3),
            "air": round(v_air, 3),
            "fine": round(v_fine, 5),
            "coarse": round(v_coarse, 5),
        },
        "total_mass": round(total_mass, 1),
        "f_cr": round(fcr, 2),
        "wc_ratio": round(wc, 3),
        "ratio_fine": round(ratio_fine, 2),
        "ratio_coarse": round(ratio_coarse, 2),
    }
    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [mix_plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="mat.concrete_mix_design",
            module_version=VERSION,
            formula_id="mix_target_strength",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="mat.concrete_mix_design",
        version=VERSION,
        domain="materials",
        schema=ConcreteMixDesignInput,
        fn=run,
        output_keys=["f_cr", "cement_kg_m3", "water_kg_m3", "fine_kg_m3", "coarse_kg_m3", "total_mass_kg_m3", "wc_ratio"],
        formula_ids=["mix_target_strength", "mix_cement_content", "mix_absolute_volumes", "mix_aggregates", "mix_yield"],
    )
)
