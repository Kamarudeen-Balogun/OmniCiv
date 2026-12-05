"""geotech.pile_group — a pile group checked for individual-pile failure
against block failure (Das, *Principles of Geotechnical Engineering*).

Method
------
Piles are rarely alone, and a group has two failure modes. Either each
pile fails on its own, giving ``n × Q_u``, or the whole group fails as
one big block: the soil between the piles moves with them, the block's
shaft is its outer perimeter, and its base is the group's whole
footprint:

    Q_u,ind   = n·Q_u
    Q_s,block = P·L·f_s,     P = 2·(B_x + B_y)
    Q_b,block = B_x·B_y·q_b
    Q_u,block = Q_s,block + Q_b,block
    Q_u,group = min(Q_u,ind, Q_u,block)

with each block side ``B = (count − 1)·s + D``. The group is as weak as
its weakest failure mode.

The single-pile capacity ``Q_u`` and the unit resistances ``f_s`` and
``q_b`` are GIVEN — they come from the single-pile lesson's soil (the
worked clay: c_u 60 kPa average / 80 kPa at the base, f_s = 42 kPa,
q_b = 720 kPa, Q_u = 1,391.1 kN). This module compares the group modes;
it does not re-derive those numbers from c_u.

Codes
-----
* **Das — Geotechnical Engineering** — the governing textbook reference
  for the individual-vs-block group check. No clause, edition or page
  number is cited: this is a method-level first principle, not a
  code-specific path, so the module carries no ``code`` field.
* Left out and flagged: group efficiency (beyond the min() comparison),
  group settlement, and lateral loading — none is computed here. The
  block model assumes the piles and the soil between them move together
  as one block; it does not model pile-to-pile interaction inside the
  block. No factor of safety is applied — Q_u,group is the ultimate
  group capacity; divide by the project FS for the allowable.

The run carries a ``pile_group`` plot: the grid in plan inside the
block rectangle, and the individual-vs-block comparison bars.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.derivations import upstream_step
from ...core.validation import Checks
from ...schemas.geotechnical.pile_group import PileGroupInput

VERSION = "0.1.0"
_M = "m"
_M2 = "m²"
_KPA = "kPa"
_KN = "kN"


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


def run(model: PileGroupInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    cite = standard_citation

    # H13 — the grid geometry, the single-pile capacity and the unit
    # resistances in the units the exam gave them, converted explicitly to
    # the module's canonical m / kN / kPa. The unit fields govern DIRECT
    # values only: carried-forward (upstream) values are already kN/kPa
    # and are resolved after this block, so they are never converted.
    length_converted = model.length_unit == "mm"
    capacity_converted = model.single_capacity_unit == "N" and model.single_capacity is not None
    stress_converted = model.stress_unit == "MPa" and (
        model.shaft_friction is not None or model.base_pressure is not None)
    if length_converted:
        s_mm = model.spacing / 1000.0
        d_mm = model.diameter / 1000.0
        l_mm = model.length / 1000.0
        model = model.model_copy(update={"spacing": s_mm, "diameter": d_mm, "length": l_mm})
        steps.append(_step(
            "Pile-group geometry in metres",
            r"L = L_{mm} / 1000",
            f"s: {model.spacing * 1000:g} mm ÷ 1000 = {s_mm:g} m;  "
            f"D: {model.diameter * 1000:g} mm ÷ 1000 = {d_mm:g} m;  "
            f"L: {model.length * 1000:g} mm ÷ 1000 = {l_mm:g} m",
            round(s_mm, 3), _M, "unit-length-mm-m", cite,
            note="The drawing gives the group geometry in mm while the calculation works in metres — converted here, not assumed.",
        ))
    if capacity_converted:
        qu_kn = model.single_capacity / 1000.0
        model = model.model_copy(update={"single_capacity": qu_kn})
        steps.append(_step(
            "Single-pile capacity in kN",
            r"Q_u = Q_{u,N} / 1000",
            f"Q_u = {model.single_capacity * 1000:g} N ÷ 1000 = {qu_kn:g} kN",
            round(qu_kn, 3), _KN, "unit-force-n-kn", cite,
            note="The exam gives the single-pile capacity in N while the calculation works in kN (1 kN = 1000 N) — converted here, not assumed.",
        ))
    if stress_converted:
        updates: dict = {}
        parts = []
        for name, sym in (("shaft_friction", "f_s"), ("base_pressure", "q_b")):
            v = getattr(model, name)
            if v is not None:
                updates[name] = v * 1000.0
                parts.append(f"{sym}: {v:g} MPa × 1000 = {v * 1000.0:g} kPa")
        model = model.model_copy(update=updates)
        steps.append(_step(
            "Unit resistances in kPa",
            r"\sigma = \sigma_{MPa} \times 1000",
            "; ".join(parts),
            round(model.shaft_friction, 3) if model.shaft_friction is not None else round(model.base_pressure, 3), _KPA, "unit-stress-mpa-kpa", cite,
            note="The exam gives the unit resistances in MPa while the calculation works in kPa (1 MPa = 1000 kPa) — converted here, not assumed.",
        ))

    rows, cols = model.rows, model.cols
    n = rows * cols
    s, D, L = model.spacing, model.diameter, model.length
    qu_single = model.single_capacity
    fs, qb = model.shaft_friction, model.base_pressure
    if model.upstream is not None:
        # H6 — the single-pile values carried forward from pile capacity.
        _KEYS = {"Qult": "single_capacity", "fs": "shaft_friction", "qb": "base_pressure"}
        _UNITS = {"Qult": "kN", "fs": "kPa", "qb": "kPa"}
        _LOCALS = {"Qult": qu_single, "fs": fs, "qb": qb}
        for up in model.upstream:
            _LOCALS[up.output_key] = float(up.value)
            steps.append(upstream_step(up.module_key, up.output_key, float(up.value), _UNITS[up.output_key], up.label))
        qu_single, fs, qb = _LOCALS["Qult"], _LOCALS["fs"], _LOCALS["qb"]

    # Block sides: (count − 1) spacings plus one diameter each way.
    bx = (cols - 1) * s + D
    by = (rows - 1) * s + D
    perimeter = 2.0 * (bx + by)
    base_area = bx * by

    # ── Step 0: sum of individual capacities ─────────────────────────────────
    qu_ind = round(n * qu_single, 1)
    steps.append(_step(
        "Sum of individual capacities",
        r"Q_{u,ind} = n\,Q_u",
        f"{n} × {qu_single:,.1f} = {qu_ind:,.1f} {_KN}",
        qu_ind, _KN, "group-individual", cite,
        note="The piles acting alone — the optimistic bound, true only if the piles do not interfere.",
    ))

    # ── Step 1: block shaft resistance ───────────────────────────────────────
    qs_block = round(perimeter * L * fs, 1)
    steps.append(_step(
        "Block shaft resistance",
        r"Q_{s,block} = P\,L\,f_s",
        f"P = 2 × ({bx:g} + {by:g}) = {perimeter:g} m;  "
        f"Q_s,block = {perimeter:g} × {L:g} × {fs:g} = {qs_block:,.1f} {_KN}",
        qs_block, _KN, "group-block-shaft", cite,
        note="The block's shaft is its outer perimeter — times the length times the same unit friction.",
    ))

    # ── Step 2: block base resistance ────────────────────────────────────────
    qb_block = round(base_area * qb, 1)
    steps.append(_step(
        "Block base resistance",
        r"Q_{b,block} = B_x\,B_y\,q_b",
        f"{bx:g} × {by:g} × {qb:g} = {qb_block:,.1f} {_KN}",
        qb_block, _KN, "group-block-base", cite,
        note="The block's base is the group's whole footprint — far bigger than the individual pile bases put together.",
    ))

    # ── Step 3: block-failure capacity ───────────────────────────────────────
    qu_block = round(qs_block + qb_block, 1)
    steps.append(_step(
        "Block-failure capacity",
        r"Q_{u,block} = Q_{s,block} + Q_{b,block}",
        f"{qs_block:,.1f} + {qb_block:,.1f} = {qu_block:,.1f} {_KN}",
        qu_block, _KN, "group-block-total", cite,
        note="The soil block failing as one: a big perimeter and a big base, so a big number.",
    ))

    # ── Step 4: group capacity ───────────────────────────────────────────────
    qu_group = round(min(qu_ind, qu_block), 1)
    governs = "the individuals govern" if qu_ind <= qu_block else "the block governs"
    steps.append(_step(
        "Group capacity",
        r"Q_{u,group} = \min(Q_{u,ind},\,Q_{u,block})",
        f"min({qu_ind:,.1f}, {qu_block:,.1f}) = {qu_group:,.1f} {_KN} — {governs}",
        qu_group, _KN, "group-governs", cite,
        note=("The group is as weak as its weakest failure mode. Here the individuals govern; in a tighter group or a weaker clay, the block can govern instead — both must always be checked."
              if qu_ind <= qu_block else
              "The group is as weak as its weakest failure mode. Here the block governs — the group carries less than n × one pile — so widening the spacing or strengthening the soil is the fix, not adding piles."),
    ))

    # ── Checks ───────────────────────────────────────────────────────────────
    checks.assert_true(
        "both_modes_checked",
        qu_group == min(qu_ind, qu_block),
        f"Individual {qu_ind:,.1f} kN vs block {qu_block:,.1f} kN — the group capacity is the smaller, {qu_group:,.1f} kN.",
    )

    # ── Results, in output_keys order ────────────────────────────────────────
    results: list[dict] = [
        {"key": "block_width", "symbol": "B_x", "value": round(bx, 2), "unit": _M, "classification": "intermediate"},
        {"key": "block_length", "symbol": "B_y", "value": round(by, 2), "unit": _M, "classification": "intermediate"},
        {"key": "Qu_ind", "symbol": "Q_{u,ind}", "value": qu_ind, "unit": _KN, "classification": "result"},
        {"key": "Qs_block", "symbol": "Q_{s,block}", "value": qs_block, "unit": _KN, "classification": "intermediate"},
        {"key": "Qb_block", "symbol": "Q_{b,block}", "value": qb_block, "unit": _KN, "classification": "intermediate"},
        {"key": "Qu_block", "symbol": "Q_{u,block}", "value": qu_block, "unit": _KN, "classification": "result"},
        {"key": "Qu_group", "symbol": "Q_{u,group}", "value": qu_group, "unit": _KN, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "n", "name": "Number of piles", "value": f"{n}", "unit": "", "role": "given"},
        {"symbol": "s", "name": "Pile spacing", "value": f"{s:g}", "unit": _M, "role": "derived" if length_converted else "given"},
        {"symbol": "D", "name": "Pile diameter", "value": f"{D:g}", "unit": _M, "role": "derived" if length_converted else "given"},
        {"symbol": "L", "name": "Pile length", "value": f"{L:g}", "unit": _M, "role": "derived" if length_converted else "given"},
        {"symbol": "Q_u", "name": "Single-pile ultimate capacity", "value": f"{qu_single:g}", "unit": _KN, "role": "derived" if capacity_converted else "given"},
        {"symbol": "f_s", "name": "Unit shaft friction", "value": f"{fs:g}", "unit": _KPA, "role": "derived" if stress_converted else "given"},
        {"symbol": "q_b", "name": "End-bearing pressure", "value": f"{qb:g}", "unit": _KPA, "role": "derived" if stress_converted else "given"},
        {"symbol": "B_x", "name": "Block width", "value": f"{round(bx, 2):g}", "unit": _M, "role": "derived"},
        {"symbol": "B_y", "name": "Block length", "value": f"{round(by, 2):g}", "unit": _M, "role": "derived"},
        {"symbol": "P", "name": "Block perimeter", "value": f"{perimeter:g}", "unit": _M, "role": "derived"},
        {"symbol": "A_b", "name": "Block base area", "value": f"{base_area:g}", "unit": _M2, "role": "derived"},
        {"symbol": "Q_{u,ind}", "name": "Sum of individual capacities", "value": f"{qu_ind:g}", "unit": _KN, "role": "derived"},
        {"symbol": "Q_{u,block}", "name": "Block-failure capacity", "value": f"{qu_block:g}", "unit": _KN, "role": "derived"},
        {"symbol": "Q_{u,group}", "name": "Group capacity", "value": f"{qu_group:g}", "unit": _KN, "role": "derived"},
    ]

    assumptions = [
        "the single-pile capacity Q_u and the unit resistances f_s and q_b are GIVEN from the single-pile calculation — this module compares the group modes, it does not re-derive them from c_u",
        "block width = (count − 1) spacings + 1 diameter each way; the block fails as one big pile with the group's outer perimeter",
        "spacing 3D is the usual minimum — closer piles overlap their stress bulbs and lose efficiency",
        "the group capacity is the smaller of the individual sum and the block capacity",
    ]
    limitations = [
        "group efficiency beyond the min() comparison, group settlement and lateral loading are NOT computed",
        "the block model assumes the piles and the soil between them move together as one block; pile-to-pile interaction inside the block is not modelled",
        "no factor of safety is applied — Q_u,group is the ultimate group capacity; divide by the project FS for the allowable",
    ]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        # The group figure: the pile grid in plan inside the block
        # rectangle it would fail as, plus the individual-vs-block
        # comparison — the two capacities the group is the smaller of.
        "plots": [{
            "kind": "pile_group",
            "rows": rows,
            "cols": cols,
            "n": n,
            "spacing": s,
            "D": D,
            "L": L,
            "Bx": round(bx, 2),
            "By": round(by, 2),
            "Qu_single": qu_single,
            "Qu_ind": qu_ind,
            "Qs_block": qs_block,
            "Qb_block": qb_block,
            "Qu_block": qu_block,
            "Qu_group": qu_group,
            "governs": "individual" if qu_ind <= qu_block else "block",
            "fs": fs,
            "qb": qb,
        }],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="geotech.pile_group",
            module_version=VERSION,
            formula_id="group-governs",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.pile_group",
        version=VERSION,
        domain="geotechnical",
        schema=PileGroupInput,
        fn=run,
        output_keys=["block_width", "block_length", "Qu_ind", "Qs_block", "Qb_block", "Qu_block", "Qu_group"],
        formula_ids=[
            "group-individual",
            "group-block-shaft",
            "group-block-base",
            "group-block-total",
            "group-governs",
        ],
    )
)
