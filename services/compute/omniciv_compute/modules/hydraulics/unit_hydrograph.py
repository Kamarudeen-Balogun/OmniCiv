"""hyd.unit_hydrograph — direct-runoff hydrograph from a design storm by
the triangular hydrograph (Chow, Maidment & Mays, *Applied Hydrology*).

Method
------
Only the rainfall excess becomes runoff, and the area under the
hydrograph must equal exactly the runoff volume:

    Pe   = P − L                    (rainfall excess)
    V    = Pe · A                   (runoff volume; Pe in m, A in m²)
    Qp   = 2V / Tb                 (triangular peak — a triangle's area
                                    is half base times height)
    Qavg = V / Tb                  (average flow — exactly half the peak,
                                    as a triangle requires)

Codes
-----
* **Chow — Applied Hydrology** — the governing textbook reference for
  rainfall excess and the triangular hydrograph. No clause, edition or
  page number is cited: these are method-level first principles, not
  code-specific paths, so the module carries no ``code`` field.
* Left out and flagged: SCS / Snyder synthetic-unit-hydrograph
  convolution (no verifiable closed form reproduced here); the
  time-varying loss rate (see hyd.infiltration for the Φ-index, and
  its own Horton/Green–Ampt flag).

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.hydraulics.unit_hydrograph import UnitHydrographInput

VERSION = "0.1.0"
_MM = "mm"
_M3 = "m³"
_M3_S = "m³/s"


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


def run(model: UnitHydrographInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    P = model.rainfall_mm
    L = model.losses_mm
    A = model.area_km2
    Tb = model.base_time_hr

    # ── Step 1: rainfall excess ──────────────────────────────────────────────
    Pe = round(P - L, 2)
    steps.append(_step(
        "Rainfall excess",
        r"P_e = P - L",
        f"{P:g} − {L:g} = {Pe:g} {_MM}",
        Pe, _MM, "rainfall-excess", cite,
        note="Only the excess becomes runoff — the losses never reach the channel.",
    ))
    checks.assert_true("excess_positive", Pe > 0, f"rainfall excess Pe = {Pe:g} mm must be positive")

    # ── Step 2: runoff volume ────────────────────────────────────────────────
    V_raw = (Pe / 1000.0) * (A * 1_000_000.0)
    V = round(V_raw, 2)
    steps.append(_step(
        "Runoff volume",
        r"V = P_e\,A",
        f"{Pe / 1000:g} m × {A:g} × 10⁶ m² = {V:,.0f} {_M3}",
        V, _M3, "runoff-volume", cite,
        note="The area under the hydrograph must equal this volume.",
    ))

    # ── Step 3: peak discharge (triangular hydrograph) ───────────────────────
    Tb_s = Tb * 3600.0
    Qp_raw = 2 * V_raw / Tb_s
    Qp = round(Qp_raw, 2)
    steps.append(_step(
        "Peak discharge (triangular hydrograph)",
        r"Q_p = \frac{2V}{T_b}",
        f"2 × {V:,.0f} ÷ ({Tb:g} × 3,600) = {Qp} {_M3_S}",
        Qp, _M3_S, "triangular-peak", cite,
        note="A triangle's area is half base times height, so the peak is twice the volume over the base time.",
    ))
    checks.assert_true("qp_positive", Qp > 0, f"peak discharge Qp = {Qp} m³/s must be positive")

    # ── Step 4: average flow over the hydrograph ─────────────────────────────
    Qavg = round(V_raw / Tb_s, 2)
    steps.append(_step(
        "Average flow over the hydrograph",
        r"Q_{avg} = \frac{V}{T_b}",
        f"{V:,.0f} ÷ {Tb_s:,.0f} = {Qavg} {_M3_S}",
        Qavg, _M3_S, "hydrograph-average", cite,
        note="Exactly half the peak — as a triangle requires. A check that the shape and the volume agree.",
    ))

    # ── Checks and limitations ───────────────────────────────────────────────
    # Volume conservation, on the unrounded values: half base × peak == V.
    hydro_area = 0.5 * Tb_s * Qp_raw
    checks.assert_true(
        "volume_conserved",
        abs(hydro_area - V_raw) <= 1e-6 * max(V_raw, 1.0),
        f"The triangular hydrograph's area (½ × {Tb:g} hr × {Qp} m³/s) is {V:,.0f} m³ — the runoff volume.",
    )
    limitations.append(
        "triangular hydrograph shape assumed — a simplification; a real hydrograph rises faster than it falls"
    )
    limitations.append(
        "losses are taken as a single lump; the infiltration lesson shows how losses actually vary through a storm"
    )

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "Pe", "symbol": "P_e", "value": Pe, "unit": _MM, "classification": "result"},
        {"key": "runoff_volume", "symbol": "V", "value": V, "unit": _M3, "classification": "result"},
        {"key": "Qp", "symbol": "Q_p", "value": Qp, "unit": _M3_S, "classification": "result"},
        {"key": "Qavg", "symbol": "Q_{avg}", "value": Qavg, "unit": _M3_S, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "P", "name": "Storm rainfall", "value": f"{P:g}", "unit": _MM, "role": "given"},
        {"symbol": "L", "name": "Losses", "value": f"{L:g}", "unit": _MM, "role": "given"},
        {"symbol": "P_e", "name": "Rainfall excess", "value": f"{Pe:g}", "unit": _MM, "role": "derived"},
        {"symbol": "A", "name": "Catchment area", "value": f"{A:g}", "unit": "km²", "role": "given"},
        {"symbol": "T_b", "name": "Hydrograph base time", "value": f"{Tb:g}", "unit": "hr", "role": "given"},
        {"symbol": "V", "name": "Runoff volume", "value": f"{V:,.0f}", "unit": _M3, "role": "derived"},
        {"symbol": "Q_p", "name": "Peak discharge", "value": f"{Qp}", "unit": _M3_S, "role": "derived"},
    ]

    assumptions = [
        "triangular hydrograph shape assumed — a simplification; a real hydrograph rises faster than it falls",
        "losses are taken as a single lump; the infiltration lesson shows how losses actually vary through a storm",
    ]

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
                "kind": "unit_hydrograph",
                "format": "svg",
                "storage_path": None,
                # The module states the triangle's base and peak but not the
                # time-to-peak: the peak is drawn at mid-base, a drawing
                # choice the renderer discloses — the volume (½·T_b·Q_p)
                # is the same wherever the peak sits.
                "rainfall_mm": P,
                "losses_mm": L,
                "rainfall_excess_mm": Pe,
                "area_km2": A,
                "base_time_hr": Tb,
                "peak_time_hr": round(Tb / 2.0, 2),
                "runoff_volume_m3": V,
                "Qp": Qp,
                "Qavg": Qavg,
                "discharge_unit": _M3_S,
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="hyd.unit_hydrograph",
            module_version=VERSION,
            formula_id="triangular-peak",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="hyd.unit_hydrograph",
        version=VERSION,
        domain="hydraulics",
        schema=UnitHydrographInput,
        fn=run,
        output_keys=["Pe", "runoff_volume", "Qp", "Qavg"],
        formula_ids=[
            "rainfall-excess",
            "runoff-volume",
            "triangular-peak",
            "hydrograph-average",
        ],
    )
)
