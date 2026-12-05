"""general.bar_bending_schedule — a bar bending schedule (BBS): cutting
length, unit weight, weight per bar and total weight per mark, plus the
schedule totals.

Method
------
For each bar mark, with diameter d (mm), segment lengths s_i (mm) and a
user-supplied hook/bend allowance h (mm):

    cutting length  L_c = Σ s_i + h
    unit weight     w = d²/162  kg/m   (mass of a 1 m bar, π/4·d²·7850 kg/m³)
    weight per bar  W_bar = w · L_c
    weight per mark W = W_bar · n      (n = number of bars of the mark)

Schedule totals are the sums over marks; the wastage allowance (%, user
supplied, default 0) is applied to the total weight only.

Codes
-----
* **BS 8666** — shape codes are accepted as labels only (e.g. "00"
  straight). No shape-code table is reproduced here and no geometry is
  derived from a code: the segment lengths ARE the geometry. Bend
  deductions / hook lengths from a shape-code table are not computed —
  supply the allowance per bar if the detail requires it.
* Left out and flagged: lap lengths and lap positions (a detailing
  decision, not a weight); bending to a shape code without segment
  lengths; moisture/weight corrections (bars are weighed dry as drawn).

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.derivations import length_to_mm
from ...core.validation import Checks
from ...schemas.general.bar_bending_schedule import BarBendingScheduleInput, BarRow

VERSION = "0.1.0"
_MM = "mm"
_M = "m"
_KG = "kg"
_KG_M = "kg/m"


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


def run(model: BarBendingScheduleInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []
    cite = standard_citation

    # H13 — bar segment lengths and hook allowances in the units the exam
    # gave them, converted explicitly to the module's canonical mm. (Bar
    # diameters stay in mm — exams state them that way.)
    segment_alt = model.segment_unit == "m"
    if segment_alt:
        converted = []
        notes = []
        for bar in model.bars:
            segs = [length_to_mm(s, "m")[0] for s in bar.segments_mm]
            hook, hook_note = length_to_mm(bar.hook_allowance_mm, "m")
            converted.append(BarRow(
                mark=bar.mark, diameter_mm=bar.diameter_mm, shape_code=bar.shape_code,
                segments_mm=segs, hook_allowance_mm=hook, count=bar.count,
            ))
            notes.append(
                f"{bar.mark}: segments " + ", ".join(length_to_mm(s, "m")[1] for s in bar.segments_mm)
                + (f"; hook {hook_note}" if bar.hook_allowance_mm else "")
            )
        model = model.model_copy(update={"bars": converted})
        steps.append(_step(
            "Bar lengths in millimetres",
            r"L = L_{m} \times 1000",
            "; ".join(notes),
            round(sum(sum(b.segments_mm) for b in converted), 1), "mm", "unit-length-m-mm", cite,
            note="The exam states the bar lengths in m; the schedule works in mm — the conversion is shown, not assumed.",
        ))

    total_weight = 0.0
    total_length_m = 0.0
    total_bars = 0
    rows = []

    for bar in model.bars:
        d = bar.diameter_mm
        seg_sum = sum(bar.segments_mm)
        cutting_mm = seg_sum + bar.hook_allowance_mm
        cutting_m = cutting_mm / 1000.0
        unit_w = d * d / 162.0
        w_bar = unit_w * cutting_m
        w_mark = w_bar * bar.count
        total_weight += w_mark
        total_length_m += cutting_m * bar.count
        total_bars += bar.count
        rows.append({
            "mark": bar.mark,
            "diameter_mm": d,
            "shape_code": bar.shape_code,
            "segments_mm": [round(s, 1) for s in bar.segments_mm],
            "hook_allowance_mm": round(bar.hook_allowance_mm, 1),
            "cutting_length_mm": round(cutting_mm, 1),
            "unit_weight_kg_m": round(unit_w, 4),
            "weight_per_bar_kg": round(w_bar, 3),
            "count": bar.count,
            "weight_kg": round(w_mark, 3),
        })
        seg_text = " + ".join(_num(s) for s in bar.segments_mm)
        steps.append(_step(
            f"Mark {bar.mark} — cutting length and weight",
            r"L_c = \sum s_i + h,\quad w = \frac{d^2}{162},\quad W = w\,L_c\,n",
            f"L_c = {seg_text}" + (f" + {_num(bar.hook_allowance_mm)} (hook allowance)" if bar.hook_allowance_mm else "")
            + f" = {_num(round(cutting_mm, 1))} mm = {_num(round(cutting_m, 3))} m; "
            f"w = {_num(d)}²/162 = {_num(round(unit_w, 4))} kg/m; "
            f"W = {_num(round(unit_w, 4))} × {_num(round(cutting_m, 3))} × {bar.count} = {_num(round(w_mark, 3))} kg",
            round(w_mark, 3), _KG, "bbs_mark_weight", cite,
            note=f"{bar.count} No. Y{_num(d)}" + (f", shape code {bar.shape_code} (label only — geometry is the segment lengths)" if bar.shape_code else ", shape from the segment lengths as given") + f"; weight per bar {_num(round(w_bar, 3))} kg.",
        ))

    waste = model.waste_pct
    total_with_waste = total_weight * (1.0 + waste / 100.0)
    steps.append(_step(
        "Schedule total weight",
        r"W_{tot} = \sum W,\quad W_{waste} = W_{tot}\left(1 + \frac{p}{100}\right)",
        f"W_tot = {' + '.join(_num(r['weight_kg']) for r in rows)} = {_num(round(total_weight, 3))} kg"
        + (f"; with {waste:g}% wastage: {_num(round(total_weight, 3))} × {1 + waste / 100:.4g} = {_num(round(total_with_waste, 3))} kg" if waste else "; no wastage allowance supplied (0%)"),
        round(total_with_waste, 3) if waste else round(total_weight, 3), _KG, "bbs_total_weight", cite,
    ))

    checks.assert_true(
        "total_weight_positive",
        total_weight > 0,
        f"total weight {_num(round(total_weight, 3))} kg is positive",
    )
    checks.assert_true(
        "cutting_lengths_positive",
        all(r["cutting_length_mm"] > 0 for r in rows),
        "every mark has a positive cutting length",
    )

    limitations.append(
        "shape codes (e.g. BS 8666) are labels only — no geometry is derived from a code and no bend-deduction table is reproduced; the segment lengths are the geometry, drawn end to end in the schedule diagram"
    )
    limitations.append(
        "lap lengths and lap positions are not computed — a lap is a detailing decision, not a weight; add laps as extra bars or length if the detail requires them"
    )
    if waste == 0:
        limitations.append(
            "no wastage / laps allowance is included in the total (0% supplied) — add one if the site allows for cutting waste"
        )

    # ── Schedule plot ────────────────────────────────────────────────────────
    # Developed-length diagram of the schedule: one row per mark, the bar
    # drawn as its segment lengths laid end to end (the segments ARE the
    # geometry — shape codes are labels only), with the hook allowance,
    # cutting length, diameter, count and mark weight. Every value is one
    # this run already computed. 2D only: a developed length is a 1-D
    # quantity with no 3D geometry to show, so no 3D view is faked.
    plot = {
        "kind": "bbs_schedule",
        "rows": rows,
        "total_weight_kg": round(total_weight, 3),
        "total_weight_with_waste_kg": round(total_with_waste, 3),
        "total_length_m": round(total_length_m, 3),
        "total_bars": total_bars,
        "waste_pct": waste,
    }

    results: list[dict] = [
        {"key": "total_weight_kg", "symbol": "W_{tot}", "value": round(total_weight, 3), "unit": _KG, "classification": "result"},
        {"key": "total_weight_with_waste_kg", "symbol": "W_{waste}", "value": round(total_with_waste, 3), "unit": _KG, "classification": "result"},
        {"key": "total_length_m", "symbol": "L_{tot}", "value": round(total_length_m, 3), "unit": _M, "classification": "result"},
        {"key": "total_bars", "symbol": "n_{tot}", "value": total_bars, "unit": "", "classification": "result"},
        {"key": "marks_count", "symbol": "n_{marks}", "value": len(rows), "unit": "", "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "p", "name": "Wastage / laps allowance", "value": f"{waste:g}", "unit": "%", "role": "given"},
    ]
    for r in rows:
        shape = f", shape {r['shape_code']}" if r["shape_code"] else ""
        parameters.append({
            "symbol": r["mark"],
            "name": f"Mark {r['mark']} — {r['count']} No. Y{r['diameter_mm']:g}{shape}, cutting length {r['cutting_length_mm']:g} mm",
            "value": f"{r['weight_kg']:g}",
            "unit": _KG,
            "role": "derived",
        })
    parameters.append({"symbol": "W_{tot}", "name": "Total weight (net)", "value": f"{round(total_weight, 3):g}", "unit": _KG, "role": "derived"})
    parameters.append({"symbol": "L_{tot}", "name": "Total bar length", "value": f"{round(total_length_m, 3):g}", "unit": _M, "role": "derived"})

    assumptions = [
        "unit weight w = d²/162 kg/m (steel density 7850 kg/m³) — the conventional bar-weight relation",
        "cutting length is the sum of the stated segment lengths plus the user-supplied hook/bend allowance; no bend deduction is applied",
        "weights are for dry bars as drawn; no allowance for laps unless included in the wastage percentage",
    ]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="general.bar_bending_schedule",
            module_version=VERSION,
            formula_id="bbs_mark_weight",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="general.bar_bending_schedule",
        version=VERSION,
        domain="general",
        schema=BarBendingScheduleInput,
        fn=run,
        output_keys=["total_weight_kg", "total_weight_with_waste_kg", "total_length_m", "total_bars", "marks_count"],
        formula_ids=["bbs_mark_weight", "bbs_total_weight"],
    )
)
