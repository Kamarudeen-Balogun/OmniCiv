"""geotech.permeability — hydraulic conductivity (k) of a soil from a
laboratory permeability test, or the Hazen estimate from the grading
curve.

Scope (v0.1.0)
--------------
Three modes, one module — the inputs are exactly what a laboratory
sheet states:

* ``constant_head`` — constant-head test (BS 1377-5 / ASTM D2434):
  the volume V of water collected in time t through a specimen of
  length L and cross-sectional area A under a constant head
  difference h::

      k = V·L / (A·h·t)

* ``falling_head`` — falling-head test (BS 1377-5 / ASTM D5084):
  the head in a standpipe of area a falls from h1 to h2 in time t
  through a specimen of length L and area A::

      k = (a·L / (A·t)) · ln(h1/h2)

* ``hazen`` — Hazen's estimate ``k ≈ C·D10²`` (k in cm/s, D10 in
  cm), with C defaulting to 100. This is an ESTIMATE, labelled as
  such in the steps: it applies only to clean, fairly uniform sands,
  with D10 in the range 0.1–3.0 mm. Outside that range the estimate
  is refused (anomaly), not extrapolated.

The headline result is k in m/s (with the cm/s value alongside).
A typical-material band is reported as indicative guidance, not a
classification — the bands are Das (2010) Table 7.1, typical values
for saturated soils, converted from cm/s to m/s: clean gravel 1–1e-2,
coarse sand 1e-2–1e-4, fine sand 1e-4–1e-5, silty clay 1e-5–1e-7,
clay below 1e-8 m/s. Das's table leaves 1e-8–1e-7 m/s unlabelled
(between the silty-clay and clay rows); values there are reported
under the clay band and the range is stated, so nothing is hidden.

The run carries a ``permeability_test`` plot: the test apparatus in
section (constant-head: specimen under the head difference h with
the collected volume V; falling-head: standpipe with the head
falling h1 → h2) — or, for the Hazen mode, the D10 position on the
0.1–3.0 mm range the estimate is stated for. Only the head-test
modes have an apparatus to show in 3D; the Hazen estimate is a
2D-only scale (no test was run).

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every
number by hand (docs/GUARDRAILS.md §4). The LLM must never
reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.geotechnical.permeability import PermeabilityInput

VERSION = "0.1.0"
_MS = "m/s"
_CMS = "cm/s"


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


def _material_band(k_ms: float) -> str:
    """Indicative typical-material band for a hydraulic conductivity —
    textbook guidance, not a classification. Das (2010) Table 7.1,
    typical values for saturated soils (cm/s → m/s). The old bands were
    ~1 order out (audit finding W7): clean gravel started at 1e-3 and
    everything down to 1e-5 was called clean sand. Note Das's table
    leaves 1e-8–1e-7 m/s unlabelled (between the silty-clay row's lower
    bound and the clay row's < 1e-8); values there fall under the clay
    band — below the silty-clay row — and the stated range shows it."""
    if k_ms >= 1e-2:
        return "clean gravel (typical of clean gravels)"
    if k_ms >= 1e-4:
        return "coarse sand (typical of coarse sands)"
    if k_ms >= 1e-5:
        return "fine sand (typical of fine sands)"
    if k_ms >= 1e-7:
        return "silty clay (typical of silty clays)"
    return "clay (typical of clays)"


def _band_range(k_ms: float) -> str:
    """The indicative band the conductivity falls in, as a stated range."""
    if k_ms >= 1e-2:
        return "k ≥ 1e-2 m/s"
    if k_ms >= 1e-4:
        return "1e-4 ≤ k < 1e-2 m/s"
    if k_ms >= 1e-5:
        return "1e-5 ≤ k < 1e-4 m/s"
    if k_ms >= 1e-7:
        return "1e-7 ≤ k < 1e-5 m/s"
    return "k < 1e-7 m/s"


def _plot(model, k_ms: float, k_cm_s: float, band: str) -> dict:
    """The ``permeability_test`` plot: the apparatus geometry the run
    actually used (specimen length/area, head(s), standpipe) plus the
    result k and its indicative band. Diameters are the equivalent
    circular diameters of the given areas (d = √(4A/π)) — the test
    specimen is a circular cylinder, so no shape is assumed."""
    if model.mode == "hazen":
        return {
            "kind": "permeability_test",
            "mode": "hazen",
            "d10_mm": model.d10_mm,
            "hazen_c": model.hazen_c,
            "k_ms": k_ms,
            "k_cm_s": k_cm_s,
            "band": band,
        }
    plot: dict = {
        "kind": "permeability_test",
        "mode": model.mode,
        "length_mm": model.length_mm,
        "area_mm2": model.area_mm2,
        "diameter_mm": round(math.sqrt(4.0 * model.area_mm2 / math.pi), 1),
        "time_s": model.time_s,
        "k_ms": k_ms,
        "k_cm_s": k_cm_s,
        "band": band,
    }
    if model.mode == "constant_head":
        plot["volume_cm3"] = model.volume_cm3
        plot["head_mm"] = model.head_mm
    else:  # falling_head
        plot["standpipe_area_mm2"] = model.standpipe_area_mm2
        plot["standpipe_diameter_mm"] = round(
            math.sqrt(4.0 * model.standpipe_area_mm2 / math.pi), 1)
        plot["h1_mm"] = model.h1_mm
        plot["h2_mm"] = model.h2_mm
    return plot


def run(model: PermeabilityInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    if model.standard == "ASTM":
        cite = standard_citation or ("ASTM D2434" if model.mode == "constant_head" else "ASTM D5084")
        std_name = "ASTM D2434" if model.mode == "constant_head" else "ASTM D5084"
    else:
        cite = standard_citation or "BS 1377-5"
        std_name = "BS 1377-5"

    results: list[dict] = []
    parameters: list[dict] = []

    # H13 — every specimen length, area and head in the unit the exam gave
    # them, converted explicitly to the module's canonical mm / mm². One
    # shared unit field: a lab sheet states the whole test in one unit;
    # lengths scale by 10³, areas by 10⁶.
    length_converted = model.length_unit == "m"
    if length_converted:
        updates: dict = {}
        parts = []
        for name, sym, scale in (
            ("length_mm", "L", 1000.0), ("head_mm", "h", 1000.0),
            ("h1_mm", "h1", 1000.0), ("h2_mm", "h2", 1000.0), ("d10_mm", "D10", 1000.0),
        ):
            v = getattr(model, name)
            if v is not None:
                updates[name] = v * scale
                parts.append(f"{sym}: {v:g} m × 1000 = {v * scale:g} mm")
        for name, sym in (("area_mm2", "A"), ("standpipe_area_mm2", "a")):
            v = getattr(model, name)
            if v is not None:
                updates[name] = v * 1_000_000.0
                parts.append(f"{sym}: {v:g} m² × 10⁶ = {v * 1_000_000.0:g} mm²")
        model = model.model_copy(update=updates)
        steps.append(_step(
            "Specimen dimensions in millimetres",
            r"L = L_m \times 1000,\quad A = A_{m^2} \times 10^6",
            "; ".join(parts),
            round(next(getattr(model, n) for n in ("length_mm", "d10_mm") if getattr(model, n) is not None), 3), "mm", "unit-length-m-mm", cite,
            note="The lab sheet gives the specimen dimensions in m while the test works in mm (1 m = 1000 mm, 1 m² = 10⁶ mm²) — converted here, not assumed.",
        ))

    if model.mode == "hazen":
        # No test is run in hazen mode — the estimate comes from the
        # grading curve alone, so the head-test assumptions (test
        # procedure, saturated specimen) do not apply here.
        assumptions = [
            "Hazen estimate from the grading curve — an estimate, not a laboratory test (Hazen 1892)",
            "applies only to clean, fairly uniform sands with D10 = 0.1–3.0 mm",
        ]
    else:
        assumptions = [
            f"test procedure to {std_name} — the standard governs how the test is run",
            "laminar flow through a saturated specimen (Darcy's law) — the test is only valid while flow stays laminar",
            "the specimen is fully saturated and the flow is steady (constant-head) or quasi-steady (falling-head) over the timed interval",
        ]

    if model.mode == "constant_head":
        formula_id = "perm_const_head"
        v_mm3 = model.volume_cm3 * 1000.0  # cm³ → mm³
        k_mm_s = v_mm3 * model.length_mm / (model.area_mm2 * model.head_mm * model.time_s)
        k_ms = k_mm_s / 1000.0
        k_cm_s = k_ms * 100.0
        steps.append(_step(
            "Hydraulic conductivity — constant head (Darcy's law)",
            r"k = \dfrac{V\,L}{A\,h\,t}",
            f"k = ({model.volume_cm3:g} cm³ = {v_mm3:.0f} mm³)·{model.length_mm:g} / "
            f"({model.area_mm2:g}·{model.head_mm:g}·{model.time_s:g}) = {k_mm_s:.4f} mm/s = {k_ms:.3e} m/s",
            k_ms, _MS, "perm_const_head", cite,
        ))
        parameters.extend([
            {"symbol": "V", "name": "Volume of water collected", "value": f"{model.volume_cm3:g}", "unit": "cm³", "role": "given"},
            {"symbol": "L", "name": "Specimen length", "value": f"{model.length_mm:g}", "unit": "mm", "role": "derived" if length_converted else "given"},
            {"symbol": "A", "name": "Specimen cross-sectional area", "value": f"{model.area_mm2:g}", "unit": "mm²", "role": "derived" if length_converted else "given"},
            {"symbol": "h", "name": "Constant head difference", "value": f"{model.head_mm:g}", "unit": "mm", "role": "derived" if length_converted else "given"},
            {"symbol": "t", "name": "Elapsed time", "value": f"{model.time_s:g}", "unit": "s", "role": "given"},
        ])
    elif model.mode == "falling_head":
        formula_id = "perm_falling_head"
        k_mm_s = (model.standpipe_area_mm2 * model.length_mm / (model.area_mm2 * model.time_s)) * math.log(model.h1_mm / model.h2_mm)
        k_ms = k_mm_s / 1000.0
        k_cm_s = k_ms * 100.0
        steps.append(_step(
            "Hydraulic conductivity — falling head",
            r"k = \dfrac{a\,L}{A\,t} \cdot \ln\!\left(\dfrac{h_1}{h_2}\right)",
            f"k = ({model.standpipe_area_mm2:g}·{model.length_mm:g}/({model.area_mm2:g}·{model.time_s:g}))·ln({model.h1_mm:g}/{model.h2_mm:g}) "
            f"= {k_mm_s:.6f} mm/s = {k_ms:.3e} m/s",
            k_ms, _MS, "perm_falling_head", cite,
            note=(f"h1 = {model.h1_mm:g} mm > h2 = {model.h2_mm:g} mm, so the head fell and ln(h1/h2) > 0 — k is positive"
                  if model.h1_mm > model.h2_mm else
                  f"h1 = {model.h1_mm:g} mm ≤ h2 = {model.h2_mm:g} mm — the head did not fall, so ln(h1/h2) ≤ 0 "
                  "and k is not positive; check the readings"),
        ))
        parameters.extend([
            {"symbol": "a", "name": "Standpipe cross-sectional area", "value": f"{model.standpipe_area_mm2:g}", "unit": "mm²", "role": "derived" if length_converted else "given"},
            {"symbol": "L", "name": "Specimen length", "value": f"{model.length_mm:g}", "unit": "mm", "role": "derived" if length_converted else "given"},
            {"symbol": "A", "name": "Specimen cross-sectional area", "value": f"{model.area_mm2:g}", "unit": "mm²", "role": "derived" if length_converted else "given"},
            {"symbol": "t", "name": "Elapsed time", "value": f"{model.time_s:g}", "unit": "s", "role": "given"},
            {"symbol": "h_1", "name": "Standpipe head at start", "value": f"{model.h1_mm:g}", "unit": "mm", "role": "derived" if length_converted else "given"},
            {"symbol": "h_2", "name": "Standpipe head at end", "value": f"{model.h2_mm:g}", "unit": "mm", "role": "derived" if length_converted else "given"},
        ])
    else:  # hazen
        formula_id = "perm_hazen"
        d10_cm = model.d10_mm / 10.0
        hazen_ok = 0.1 <= model.d10_mm <= 3.0
        checks.assert_true(
            "hazen_range", hazen_ok,
            f"the Hazen estimate is stated for clean sands with D10 = 0.1–3.0 mm (got {model.d10_mm:g} mm)",
        )
        if hazen_ok:
            k_cm_s = model.hazen_c * d10_cm ** 2
            k_ms = k_cm_s / 100.0
            steps.append(_step(
                "Hydraulic conductivity — Hazen estimate (ESTIMATE, not a test)",
                r"k \approx C \cdot D_{10}^{2}",
                f"k ≈ {model.hazen_c:g}·({d10_cm:g} cm)² = {k_cm_s:.4f} cm/s = {k_ms:.3e} m/s  "
                "(ESTIMATE — clean, fairly uniform sands only, D10 = 0.1–3.0 mm)",
                k_ms, _MS, "perm_hazen", "Hazen (1892)",
                note="ESTIMATE from the grading curve, not a measured permeability — confirm with a head test where the value matters.",
            ))
            parameters.append({"symbol": "D_{10}", "name": "Effective grain size", "value": f"{model.d10_mm:g}", "unit": "mm", "role": "derived" if length_converted else "given"})
            parameters.append({"symbol": "C", "name": "Hazen coefficient", "value": f"{model.hazen_c:g}", "unit": "", "role": "given"})
        else:
            limitations.append(
                f"Hazen estimate NOT computed — D10 = {model.d10_mm:g} mm is outside the stated range of 0.1–3.0 mm "
                "for clean sands; the estimate was not extrapolated"
            )
            steps.append(_step(
                "Hydraulic conductivity — Hazen estimate withheld",
                r"k \approx C \cdot D_{10}^{2}",
                f"D10 = {model.d10_mm:g} mm is outside the stated range of 0.1–3.0 mm for clean sands "
                "— the estimate was not extrapolated, so no k is reported",
                None, None, "perm_hazen", "Hazen (1892)",
            ))
            return {
                "status": "anomaly",
                "results": [],
                "parameters": parameters,
                "assumptions": assumptions,
                "limitations": limitations,
                "steps": steps,
                "plots": [],
                "checks": checks.items,
                "provenance": provenance.build(
                    inputs=model.model_dump(),
                    module_key="geotech.permeability",
                    module_version=VERSION,
                    formula_id=formula_id,
                    standard_citation=standard_citation,
                ),
            }

    checks.assert_true("k_positive", k_ms > 0, f"hydraulic conductivity must be positive (got {k_ms:.3e} m/s)")
    band = _material_band(k_ms)
    steps.append(_step(
        "Typical-material band (indicative guidance)",
        r"k\ \text{band}",
        f"k = {k_ms:.3e} m/s ({k_cm_s:.3e} cm/s) — {band} ({_band_range(k_ms)})",
        k_ms, _MS, formula_id, cite,
        note="Indicative textbook band, not a classification — the value itself is the result.",
    ))
    results.append({"key": "k", "symbol": "k", "value": k_ms, "unit": _MS, "classification": "result"})
    results.append({"key": "k_cm_s", "symbol": "k", "value": k_cm_s, "unit": _CMS, "classification": "result"})
    parameters.append({"symbol": "k", "name": f"Hydraulic conductivity — {band}", "value": f"{k_ms:.3e}", "unit": _MS, "role": "derived"})

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [_plot(model, k_ms, k_cm_s, band)],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="geotech.permeability",
            module_version=VERSION,
            formula_id=formula_id,
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.permeability",
        version=VERSION,
        domain="geotechnical",
        schema=PermeabilityInput,
        fn=run,
        output_keys=["k", "k_cm_s"],
        formula_ids=["perm_const_head", "perm_falling_head", "perm_hazen"],
    )
)
