"""geotech.phase_relationships — porosity, degree of saturation and unit
weights from the mass–volume phase diagram (Das, *Principles of
Geotechnical Engineering*).

Method
------
A soil is solids, water and air, and four ratios describe the whole
mixture. From the void ratio ``e``, the water content ``w`` (as a
fraction) and the specific gravity of the solids ``G_s``:

    n   = e / (1 + e)            (porosity — voids over total volume)
    S_r = w·G_s / e              (degree of saturation — water over voids)
    γ_d = G_s·γ_w / (1 + e)      (dry unit weight — solids alone)
    γ   = γ_d·(1 + w)            (bulk unit weight — solids plus water)

The dry unit weight is what compaction maximises; the bulk unit weight
is what overburden stress uses — a soil's weight in the ground includes
its water.

Codes
-----
* **Das — Geotechnical Engineering** — the governing textbook reference
  for the phase relationships. No clause, edition or page number is
  cited: these are method-level first principles, not a code-specific
  path, so the module carries no ``code`` field.
* Left out and flagged: the saturated unit weight γ_sat is not a
  separate output (at full saturation γ = γ_sat); S_r above 100% is
  physically impossible — the voids cannot hold more water than their
  own volume — so it is reported as an anomaly with the inputs flagged
  as inconsistent, never silently corrected. Settlement, lateral
  pressures and pile-group behaviour are separate calculations with
  their own inputs — they are not phase relationships and are not
  computed here.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.geotechnical.phase_relationships import PhaseRelationshipsInput

VERSION = "0.1.0"
_PCT = "%"
_KNM3 = "kN/m³"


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


def _sr_note(sr: float) -> str | None:
    """Teacher-voice note stating which saturation branch the soil sits in."""
    if sr > 100.0:
        return (f"S_r = {sr}% exceeds 100% — impossible: the voids cannot hold more water than their own volume, "
                "so the inputs are inconsistent")
    if sr >= 100.0:
        return "fully saturated — every void is filled with water, none holds air"
    if sr >= 90.0:
        return (f"{sr}% of the voids hold water — nearly saturated, but not quite: "
                f"{round(100.0 - sr, 1)}% of the voids still hold air.")
    return (f"{sr}% of the voids hold water — {round(100.0 - sr, 1)}% of the voids still hold air, "
            "so the soil is only partly saturated")


def run(model: PhaseRelationshipsInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    cite = standard_citation

    e = model.void_ratio
    w_pct = model.water_content_pct
    w = w_pct / 100.0
    gs = model.specific_gravity
    gamma_w = model.gamma_w

    # ── Step 0: porosity ─────────────────────────────────────────────────────
    n = round(e / (1.0 + e) * 100.0, 1)
    steps.append(_step(
        "Porosity",
        r"n = \frac{e}{1 + e}",
        f"{e:g} ÷ {1.0 + e:g} = {e / (1.0 + e):.3f} = {n}%",
        n, _PCT, "porosity", cite,
        note=("Nearly half the soil's volume is voids — a loose, open structure." if n > 40.0 else
              f"{n}% of the soil's volume is voids — less than half, a denser packing."),
    ))

    # ── Step 1: degree of saturation ─────────────────────────────────────────
    sr = round(w * gs / e * 100.0, 1)
    steps.append(_step(
        "Degree of saturation",
        r"S_r = \frac{w\,G_s}{e}",
        f"{w:.2f} × {gs:g} ÷ {e:g} = {w * gs / e:.3f} = {sr}%",
        sr, _PCT, "degree-of-saturation", cite,
        note=_sr_note(sr),
    ))

    # ── Step 2: dry unit weight ──────────────────────────────────────────────
    gamma_d_exact = gs * gamma_w / (1.0 + e)
    gamma_d = round(gamma_d_exact, 2)
    steps.append(_step(
        "Dry unit weight",
        r"\gamma_d = \frac{G_s\,\gamma_w}{1 + e}",
        f"{gs:g} × {gamma_w:g} ÷ {1.0 + e:g} = {gamma_d} {_KNM3}",
        gamma_d, _KNM3, "dry-unit-weight", cite,
        note="The weight of the solids alone, spread over the total volume — the number compaction aims to maximise.",
    ))

    # ── Step 3: bulk unit weight ─────────────────────────────────────────────
    # The exact (unrounded) dry unit weight carries the chain — the hand
    # example's "14.32 × 1.30 = 18.61" is that value rounded for display
    # (14.32 × 1.30 would give 18.62); the substituted line shows the exact
    # intermediate so the arithmetic reproduces by hand.
    gamma_exact = gamma_d_exact * (1.0 + w)
    gamma = round(gamma_exact, 2)
    steps.append(_step(
        "Bulk unit weight",
        r"\gamma = \gamma_d\,(1 + w)",
        f"{gamma_d_exact:.4f} × {1.0 + w:.2f} = {gamma} {_KNM3}",
        gamma, _KNM3, "bulk-unit-weight", cite,
        note="Solids plus water: the weight the ground actually carries, and the one overburden stress uses.",
    ))

    # ── Checks ───────────────────────────────────────────────────────────────
    checks.assert_true(
        "saturation_below_100",
        sr <= 100.0,
        f"S_r = {sr}% < 100% — the soil is nearly saturated, with a little air left in the voids."
        if sr <= 100.0 else
        f"S_r = {sr}% exceeds 100% — the voids cannot hold more water than their own volume, so the void ratio or the specific gravity is wrong.",
    )
    checks.assert_true(
        "bulk_exceeds_dry",
        gamma >= gamma_d,
        f"γ = {gamma} ≥ γ_d = {gamma_d} {_KNM3}, as it must — the water adds weight."
        if gamma >= gamma_d else
        f"γ = {gamma} is below γ_d = {gamma_d} {_KNM3} — impossible with a non-negative water content.",
    )

    limitations: list[str] = []
    if sr > 100.0:
        limitations.append(
            f"degree of saturation S_r = {sr}% exceeds 100% — the inputs are inconsistent "
            "(usually the void ratio or the specific gravity); no result here is usable until they are corrected"
        )
    limitations.append(
        "the saturated unit weight γ_sat is not a separate output — the bulk unit weight γ at the given "
        "water content is reported (at full saturation γ = γ_sat)"
    )

    # ── Results, in output_keys order ────────────────────────────────────────
    results: list[dict] = [
        {"key": "porosity", "symbol": "n", "value": n, "unit": _PCT, "classification": "result"},
        {"key": "Sr", "symbol": "S_r", "value": sr, "unit": _PCT, "classification": "result"},
        {"key": "gamma_d", "symbol": "\\gamma_d", "value": gamma_d, "unit": _KNM3, "classification": "result"},
        {"key": "gamma", "symbol": "\\gamma", "value": gamma, "unit": _KNM3, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "e", "name": "Void ratio", "value": f"{e:g}", "unit": "", "role": "given"},
        {"symbol": "w", "name": "Water content", "value": f"{w_pct:g}", "unit": _PCT, "role": "given"},
        {"symbol": "G_s", "name": "Specific gravity of solids", "value": f"{gs:g}", "unit": "", "role": "given"},
        {"symbol": "\\gamma_w", "name": "Unit weight of water", "value": f"{gamma_w:g}", "unit": _KNM3, "role": "given"},
        {"symbol": "n", "name": "Porosity", "value": f"{n}", "unit": _PCT, "role": "derived"},
        {"symbol": "S_r", "name": "Degree of saturation", "value": f"{sr}", "unit": _PCT, "role": "derived"},
        {"symbol": "\\gamma_d", "name": "Dry unit weight", "value": f"{gamma_d}", "unit": _KNM3, "role": "derived"},
        {"symbol": "\\gamma", "name": "Bulk unit weight", "value": f"{gamma}", "unit": _KNM3, "role": "derived"},
    ]

    assumptions = [
        "the soil is a three-phase mixture (solids, water, air); the solids' specific gravity is uniform",
        "water content is the mass of water over the mass of solids; void ratio is the volume of voids over the volume of solids",
    ]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        # The classic three-phase diagram, drawn from this run's own
        # numbers: volumes per unit volume of solids (V_s = 1, V_w = w·G_s,
        # V_a = V_v − V_w, V_v = e) and masses per unit mass of solids
        # (M_s = 1, M_w = w). When the inputs are inconsistent (S_r > 100%)
        # V_a goes negative — the figure draws no air block and says so.
        "plots": [{
            "kind": "phase_diagram",
            "e": e,
            "w_pct": w_pct,
            "Gs": gs,
            "gamma_w": gamma_w,
            "n_pct": n,
            "Sr_pct": sr,
            "gamma_d": gamma_d,
            "gamma": gamma,
            "Vs": 1.0,
            "Vw": round(w * gs, 4),
            "Va": round(e - w * gs, 4),
            "Vv": e,
            "Vt": round(1.0 + e, 4),
            "Ms": 1.0,
            "Mw": round(w, 4),
        }],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="geotech.phase_relationships",
            module_version=VERSION,
            formula_id="degree-of-saturation",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.phase_relationships",
        version=VERSION,
        domain="geotechnical",
        schema=PhaseRelationshipsInput,
        fn=run,
        output_keys=["porosity", "Sr", "gamma_d", "gamma"],
        formula_ids=[
            "porosity",
            "degree-of-saturation",
            "dry-unit-weight",
            "bulk-unit-weight",
        ],
    )
)
