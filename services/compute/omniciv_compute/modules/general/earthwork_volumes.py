"""general.earthwork_volumes — cut and fill volumes between cross-sections
by the average-end-area and prismoidal rules.

Method
------
For one segment of length L between sections with cut areas A1, A2
(and mid-section cut area Am) and fill areas F1, F2 (mid Fm):

    end-area:    V = L·(A1 + A2)/2
    prismoidal:  V = L/6·(A1 + 4·Am + A2)

Cut and fill are kept separate throughout; the net for each rule is
cut − fill (positive = net cut, negative = net fill). Totals are the
sums over segments. A segment without mid-section areas contributes
to the end-area totals only, and the prismoidal totals are flagged as
partial.

Codes
-----
* **End-area / prismoidal rules** — first-principles surveying
  volume rules (no code clause: the geometry is the method). The
  prismoidal rule is exact for a prismoid; the end-area rule assumes
  the area varies linearly between sections and overstates the volume
  when the mid-section is smaller than the mean of the ends.
* Left out and flagged: mass-haul distance, shrinkage/bulking
  factors and borrow/waste costing — those need haul distances and
  material factors the sections alone do not carry; volumes from
  contour areas or a grid of spot heights (a separate method, planned
  as ``contour-volume``).

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.general.earthwork_volumes import EarthworkSegment, EarthworkVolumesInput

VERSION = "0.1.0"
_M = "m"
_M2 = "m²"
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


def run(model: EarthworkVolumesInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []
    cite = standard_citation

    # H13 — segment lengths in the units the exam gave them, converted
    # explicitly to the module's canonical m. (Areas stay in m² and volumes
    # in m³ — no exam-plausible alternate unit for them.)
    length_alt = model.length_unit == "mm"
    if length_alt:
        converted = []
        notes = []
        for seg in model.segments:
            converted.append(EarthworkSegment(
                length_m=seg.length_m / 1000.0,
                area1_cut_m2=seg.area1_cut_m2, area2_cut_m2=seg.area2_cut_m2,
                area_mid_cut_m2=seg.area_mid_cut_m2,
                area1_fill_m2=seg.area1_fill_m2, area2_fill_m2=seg.area2_fill_m2,
                area_mid_fill_m2=seg.area_mid_fill_m2,
            ))
            notes.append(f"segment {len(notes) + 1}: {seg.length_m:g} mm ÷ 1000 = {seg.length_m / 1000.0:g} m")
        model = model.model_copy(update={"segments": converted})
        steps.append(_step(
            "Segment lengths in metres",
            r"L = L_{mm} / 1000",
            "; ".join(notes),
            round(sum(s.length_m for s in converted), 3), "m", "unit-length-mm-m", cite,
            note="The exam states the chainage distances in mm; the volumes work in m — the conversion is shown, not assumed.",
        ))

    cut_ea = fill_ea = 0.0
    cut_pr = fill_pr = 0.0
    prismoidal_partial = False
    segment_plot_rows: list[dict] = []

    for i, seg in enumerate(model.segments, start=1):
        L = seg.length_m
        c_ea = L * (seg.area1_cut_m2 + seg.area2_cut_m2) / 2.0
        f_ea = L * (seg.area1_fill_m2 + seg.area2_fill_m2) / 2.0
        cut_ea += c_ea
        fill_ea += f_ea
        steps.append(_step(
            f"Segment {i} — average end area (L = {_num(L)} m)",
            r"V = L\,\frac{A_1 + A_2}{2}",
            f"cut: {_num(L)} × ({_num(seg.area1_cut_m2)} + {_num(seg.area2_cut_m2)})/2 = {_num(round(c_ea, 2))} m³; "
            f"fill: {_num(L)} × ({_num(seg.area1_fill_m2)} + {_num(seg.area2_fill_m2)})/2 = {_num(round(f_ea, 2))} m³",
            round(c_ea, 2), _M3, "earthwork_end_area", cite,
        ))
        _row = {"index": i, "length_m": L, "cut_ea": round(c_ea, 2), "fill_ea": round(f_ea, 2),
                "cut_pr": None, "fill_pr": None}
        if seg.area_mid_cut_m2 is not None and seg.area_mid_fill_m2 is not None:
            c_pr = L / 6.0 * (seg.area1_cut_m2 + 4.0 * seg.area_mid_cut_m2 + seg.area2_cut_m2)
            f_pr = L / 6.0 * (seg.area1_fill_m2 + 4.0 * seg.area_mid_fill_m2 + seg.area2_fill_m2)
            cut_pr += c_pr
            fill_pr += f_pr
            _row["cut_pr"] = round(c_pr, 2)
            _row["fill_pr"] = round(f_pr, 2)
            steps.append(_step(
                f"Segment {i} — prismoidal (L = {_num(L)} m)",
                r"V = \frac{L}{6}\left(A_1 + 4A_m + A_2\right)",
                f"cut: {_num(L)}/6 × ({_num(seg.area1_cut_m2)} + 4 × {_num(seg.area_mid_cut_m2)} + {_num(seg.area2_cut_m2)}) = {_num(round(c_pr, 2))} m³; "
                f"fill: {_num(L)}/6 × ({_num(seg.area1_fill_m2)} + 4 × {_num(seg.area_mid_fill_m2)} + {_num(seg.area2_fill_m2)}) = {_num(round(f_pr, 2))} m³",
                round(c_pr, 2), _M3, "earthwork_prismoidal", cite,
                note="The prismoidal rule is exact for a prismoid; the end-area rule assumes the area varies linearly.",
            ))
        else:
            prismoidal_partial = True
            steps.append(_step(
                f"Segment {i} — prismoidal not computed",
                r"V = \frac{L}{6}\left(A_1 + 4A_m + A_2\right)",
                "no mid-section areas supplied for this segment — the prismoidal volume is not computed for it",
                None, None, "earthwork_prismoidal", cite,
                note="The end-area volume above still stands; the prismoidal totals below cover only the segments with mid-section areas.",
            ))
        segment_plot_rows.append(_row)

    net_ea = cut_ea - fill_ea
    net_pr = cut_pr - fill_pr
    _net_word = lambda v: "net cut" if v >= 0 else "net fill"
    steps.append(_step(
        "Totals and net (cut − fill)",
        r"V_{net} = V_{cut} - V_{fill}",
        f"end-area: cut {_num(round(cut_ea, 2))} − fill {_num(round(fill_ea, 2))} = {_num(round(net_ea, 2))} m³ ({_net_word(net_ea)}); "
        f"prismoidal: cut {_num(round(cut_pr, 2))} − fill {_num(round(fill_pr, 2))} = {_num(round(net_pr, 2))} m³ ({_net_word(net_pr)})",
        round(net_ea, 2), _M3, "earthwork_net", cite,
        note="A positive net is cut (more dug than placed); a negative net is fill (more placed than dug).",
    ))

    checks.assert_true(
        "volumes_non_negative",
        cut_ea >= 0 and fill_ea >= 0 and cut_pr >= 0 and fill_pr >= 0,
        "every volume is non-negative — cut and fill are kept separate, never netted inside a segment",
    )
    checks.assert_true(
        "net_matches_totals",
        abs(net_ea - (cut_ea - fill_ea)) <= 1e-9 and abs(net_pr - (cut_pr - fill_pr)) <= 1e-9,
        "each net is exactly its cut minus its fill",
    )
    if prismoidal_partial:
        checks.assert_true(
            "prismoidal_partial",
            False,
            "prismoidal totals cover only the segments with mid-section areas — they are partial, not the whole job",
        )

    if prismoidal_partial:
        limitations.append(
            "prismoidal totals are PARTIAL — one or more segments have no mid-section areas, so their prismoidal volume is missing from the totals; the end-area totals are complete"
        )
    limitations.append(
        "no mass-haul distance, shrinkage/bulking factor or borrow/waste costing — those need haul distances and material factors the sections alone do not carry"
    )
    limitations.append(
        "volumes from contour areas or a grid of spot heights are a separate method (planned contour-volume), not this one"
    )

    results: list[dict] = [
        {"key": "cut_end_area_m3", "symbol": "V_{cut,EA}", "value": round(cut_ea, 2), "unit": _M3, "classification": "result"},
        {"key": "fill_end_area_m3", "symbol": "V_{fill,EA}", "value": round(fill_ea, 2), "unit": _M3, "classification": "result"},
        {"key": "net_end_area_m3", "symbol": "V_{net,EA}", "value": round(net_ea, 2), "unit": _M3, "classification": "result"},
        {"key": "cut_prismoidal_m3", "symbol": "V_{cut,P}", "value": round(cut_pr, 2), "unit": _M3, "classification": "result"},
        {"key": "fill_prismoidal_m3", "symbol": "V_{fill,P}", "value": round(fill_pr, 2), "unit": _M3, "classification": "result"},
        {"key": "net_prismoidal_m3", "symbol": "V_{net,P}", "value": round(net_pr, 2), "unit": _M3, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "n", "name": "Number of segments", "value": f"{len(model.segments)}", "unit": "", "role": "given"},
        {"symbol": "V_{cut,EA}", "name": "Cut volume, average end area", "value": f"{round(cut_ea, 2):g}", "unit": _M3, "role": "derived"},
        {"symbol": "V_{fill,EA}", "name": "Fill volume, average end area", "value": f"{round(fill_ea, 2):g}", "unit": _M3, "role": "derived"},
        {"symbol": "V_{net,EA}", "name": "Net volume, average end area (positive = net cut)", "value": f"{round(net_ea, 2):g}", "unit": _M3, "role": "derived"},
        {"symbol": "V_{cut,P}", "name": "Cut volume, prismoidal", "value": f"{round(cut_pr, 2):g}", "unit": _M3, "role": "derived"},
        {"symbol": "V_{fill,P}", "name": "Fill volume, prismoidal", "value": f"{round(fill_pr, 2):g}", "unit": _M3, "role": "derived"},
        {"symbol": "V_{net,P}", "name": "Net volume, prismoidal (positive = net cut)", "value": f"{round(net_pr, 2):g}", "unit": _M3, "role": "derived"},
    ]

    assumptions = [
        "cross-section areas are given (measured or computed from the sections); this module does not compute areas from offsets",
        "the end-area rule assumes the area varies linearly between sections; the prismoidal rule is exact for a prismoid",
        "cut and fill are kept separate throughout — a section can carry both, and they are never netted inside a segment",
    ]

    earthwork_plot = {
        "kind": "earthwork_volumes",
        "segments": segment_plot_rows,
        "cut_ea": round(cut_ea, 2),
        "fill_ea": round(fill_ea, 2),
        "net_ea": round(net_ea, 2),
        "cut_pr": round(cut_pr, 2),
        "fill_pr": round(fill_pr, 2),
        "net_pr": round(net_pr, 2),
        "prismoidal_partial": prismoidal_partial,
    }
    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [earthwork_plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="general.earthwork_volumes",
            module_version=VERSION,
            formula_id="earthwork_end_area",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="general.earthwork_volumes",
        version=VERSION,
        domain="general",
        schema=EarthworkVolumesInput,
        fn=run,
        output_keys=["cut_end_area_m3", "fill_end_area_m3", "net_end_area_m3", "cut_prismoidal_m3", "fill_prismoidal_m3", "net_prismoidal_m3"],
        formula_ids=["earthwork_end_area", "earthwork_prismoidal", "earthwork_net"],
    )
)
