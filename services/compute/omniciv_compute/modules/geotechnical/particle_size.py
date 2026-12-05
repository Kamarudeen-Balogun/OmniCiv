"""geotech.particle_size — particle-size distribution by sieving
(BS 1377-2 / ASTM D6913).

From the dry mass retained on each sieve of a nested stack (plus the pan) it
builds the grading curve and reads off the characteristic sizes and the grading
coefficients that classify a coarse soil:

    total dry mass:     M = Σ mᵢ + m_pan
    percent passing:    Pⱼ = 100·(M − Σ_{i≤j} mᵢ) / M         (cumulative from the top)
    characteristic size D_n:  log-linear interpolation of size vs percent passing
    uniformity coeff.:  Cᵤ = D₆₀ / D₁₀
    curvature coeff.:   C𝒸 = D₃₀² / (D₁₀·D₆₀)
    fractions:          gravel = 100 − P(2 mm),  sand = P(2 mm) − P(0.063 mm),
                        fines = P(0.063 mm)

Well-graded (clean coarse soil, <5 % fines) requires Cᵤ ≥ 6 (sand) / ≥ 4 (gravel)
AND 1 ≤ C𝒸 ≤ 3; otherwise the soil is poorly (uniformly or gap-) graded. Where the
fines exceed ~5 % the group symbol is borderline and needs the Atterberg limits —
the module says so rather than guessing.

Deterministic, self-checking and fully transparent — the returned `steps[]` are a
Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import numpy as np

from ...core import provenance, registry
from ...core.derivations import length_to_mm
from ...core.validation import Checks
from ...schemas.geotechnical.particle_size import ParticleSizeInput

VERSION = "0.1.0"
_PCT = "%"
_MM = "mm"


def run(model: ParticleSizeInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    # H13 — every aperture and both grading boundaries in the unit the exam
    # gave them, converted explicitly to the module's canonical mm. One
    # shared unit field: a sieve stack is stated in one unit throughout.
    aperture_converted = model.aperture_unit == "m"
    if aperture_converted:
        new_sieves = []
        sieve_notes = []
        for s in model.sieves:
            size_mm, size_note = length_to_mm(s.size_mm, "m")
            new_sieves.append(s.model_copy(update={"size_mm": size_mm}))
            sieve_notes.append(size_note)
        fines_mm, fines_note = length_to_mm(model.fines_boundary_mm, "m")
        sg_mm, sg_note = length_to_mm(model.sand_gravel_boundary_mm, "m")
        model = model.model_copy(update={
            "sieves": new_sieves,
            "fines_boundary_mm": fines_mm,
            "sand_gravel_boundary_mm": sg_mm,
        })
        steps.append(
            {
                "label": "Sieve apertures and grading boundaries in millimetres",
                "expression": r"L = L_m \times 1000",
                "substituted": "apertures: " + "; ".join(sieve_notes)
                + f";  sand/fines boundary: {fines_note};  sand/gravel boundary: {sg_note}",
                "value": round(model.sieves[0].size_mm, 3),
                "unit": "mm",
                "formula_id": "unit-length-m-mm",
                "citation": standard_citation,
                "note": "The exam gives the sieve stack in m while the grading curve works in mm — converted here, not assumed.",
            }
        )

    # Sort the stack coarse → fine (descending aperture); the pan sits below all.
    sieves = sorted(model.sieves, key=lambda s: s.size_mm, reverse=True)
    sizes = [s.size_mm for s in sieves]
    retained = [s.mass_retained_g for s in sieves]
    pan = model.pan_mass_g

    # 1. Total dry mass = everything retained on the sieves plus the pan.
    total = float(sum(retained) + pan)
    steps.append(
        {
            "label": "Total dry mass of the specimen",
            "expression": r"M = \sum m_i + m_{pan}",
            "substituted": " + ".join(f"{m:g}" for m in retained)
            + (f" + {pan:g}" if pan else "")
            + f" = {total:g} g",
            "value": round(total, 4),
            "unit": "g",
            "formula_id": "psd_percent_passing",
            "citation": standard_citation,
        }
    )
    checks.assert_true("total_mass_positive", total > 0.0, "total dry mass must be > 0")

    # 2. Cumulative mass retained and percent passing at each aperture.
    cum = np.cumsum(retained).astype(float)
    passing = [100.0 * (total - c) / total for c in cum]
    steps.append(
        {
            "label": "Percent passing each sieve",
            "expression": r"P_j = 100\,\dfrac{M - \sum_{i \le j} m_i}{M}",
            "substituted": "; ".join(
                f"{sz:g} mm: 100·({total:g}−{c:g})/{total:g} = {p:.2f}%"
                for sz, c, p in zip(sizes, cum, passing)
            ),
            "value": None,
            "unit": None,
            "formula_id": "psd_percent_passing",
            "citation": standard_citation,
        }
    )
    checks.in_range("passing_bounded", max(passing), 0.0, 100.0, "percent passing")
    checks.assert_true(
        "passing_monotonic",
        all(passing[i] >= passing[i + 1] - 1e-9 for i in range(len(passing) - 1)),
        "percent passing must decrease as the aperture decreases",
    )

    # Ascending-by-size arrays (so percent passing ascends too) for interpolation.
    order = np.argsort(sizes)
    sizes_asc = np.array(sizes)[order]
    passing_asc = np.array(passing)[order]
    log_sizes_asc = np.log10(sizes_asc)
    strictly_increasing = bool(np.all(np.diff(passing_asc) > 0))

    def d_value(target: float) -> float | None:
        """Size at which `target`% passes, by log-linear interpolation.
        Returns None if the target lies outside the measured sieve range (i.e. it
        would require extrapolation below the finest / above the coarsest sieve)."""
        if not strictly_increasing:
            return None
        if target < passing_asc[0] - 1e-9 or target > passing_asc[-1] + 1e-9:
            return None
        log_d = float(np.interp(target, passing_asc, log_sizes_asc))
        return float(10.0**log_d)

    def passing_at(size_mm: float) -> float:
        """Percent passing at an arbitrary aperture (log-linear; clamped to the
        measured range at the ends)."""
        return float(np.interp(np.log10(size_mm), log_sizes_asc, passing_asc))

    # 3. Characteristic sizes D10, D30, D60.
    d10 = d_value(10.0)
    d30 = d_value(30.0)
    d60 = d_value(60.0)
    checks.assert_true(
        "d_values_within_range",
        None not in (d10, d30, d60),
        "D10/D30/D60 require the 10/30/60 % passing levels to fall within the sieve range",
    )
    steps.append(
        {
            "label": "Characteristic sizes (log-linear interpolation of the grading curve)",
            "expression": r"\log_{10} D_n = \log_{10} s_{lo} + \dfrac{n - P_{lo}}{P_{hi} - P_{lo}}\,(\log_{10} s_{hi} - \log_{10} s_{lo})",
            "substituted": "; ".join(
                f"D{n} = {d:.4f} mm" if d is not None else f"D{n} = indeterminate"
                for n, d in ((10, d10), (30, d30), (60, d60))
            ),
            "value": None,
            "unit": None,
            "formula_id": "psd_d_value",
            "citation": standard_citation,
            "note": ("all three passing levels (10/30/60 %) fall inside the measured sieve range, "
                     "so the sizes are interpolated, not extrapolated"
                     if d10 is not None and d30 is not None and d60 is not None else
                     "the " + ", ".join(f"D{n}" for n, d in ((10, d10), (30, d30), (60, d60)) if d is None)
                     + " passing level falls outside the measured sieve range — extend the stack to "
                       "finer/coarser sieves to read it; it is left indeterminate rather than extrapolated"),
        }
    )

    # 4. Grading coefficients (only when the D-values resolved).
    cu = cc = None
    if d10 and d30 and d60:
        cu = d60 / d10
        cc = (d30 * d30) / (d10 * d60)
        steps.append(
            {
                "label": "Uniformity coefficient",
                "expression": r"C_u = \dfrac{D_{60}}{D_{10}}",
                "substituted": f"C_u = {d60:.4f} / {d10:.4f} = {cu:.2f}",
                "value": round(cu, 2),
                "unit": "",
                "formula_id": "uniformity_coefficient",
                "citation": standard_citation,
            }
        )
        steps.append(
            {
                "label": "Coefficient of curvature",
                "expression": r"C_c = \dfrac{D_{30}^2}{D_{10}\,D_{60}}",
                "substituted": f"C_c = {d30:.4f}² / ({d10:.4f}·{d60:.4f}) = {cc:.2f}",
                "value": round(cc, 2),
                "unit": "",
                "formula_id": "coefficient_of_curvature",
                "citation": standard_citation,
            }
        )
        checks.assert_true("cu_ge_one", cu >= 1.0 - 1e-9, "Cu must be ≥ 1")
        checks.assert_true("cc_positive", cc > 0.0, "Cc must be > 0")

    # 5. Gravel / sand / fines fractions at the standard boundaries.
    fines_b = model.fines_boundary_mm
    sg_b = model.sand_gravel_boundary_mm
    p_fines = passing_at(fines_b)
    p_sg = passing_at(sg_b)
    gravel = max(0.0, 100.0 - p_sg)
    sand = max(0.0, p_sg - p_fines)
    fines = max(0.0, p_fines)
    steps.append(
        {
            "label": "Gravel / sand / fines fractions",
            "expression": r"\text{gravel}=100-P(2),\; \text{sand}=P(2)-P(0.063),\; \text{fines}=P(0.063)",
            "substituted": (
                f"gravel = 100 − {p_sg:.1f} = {gravel:.1f}%; "
                f"sand = {p_sg:.1f} − {p_fines:.1f} = {sand:.1f}%; "
                f"fines = {fines:.1f}%"
            ),
            "value": None,
            "unit": None,
            "formula_id": "psd_fractions",
            "citation": standard_citation,
        }
    )
    checks.in_range("fractions_sum", gravel + sand + fines, 99.0, 101.0, "gravel+sand+fines")

    # 6. Grading verdict (honest USCS group symbol, with the fines caveat).
    coarse_is_gravel = gravel > sand
    frac_word = "gravel" if coarse_is_gravel else "sand"
    base = "G" if coarse_is_gravel else "S"
    cu_threshold = 4.0 if coarse_is_gravel else 6.0
    well_graded = bool(cu and cc and cu >= cu_threshold and 1.0 <= cc <= 3.0)

    if cu is None or cc is None:
        classification = "indeterminate"
        grading_word = "indeterminate"
        description = "D-values fall outside the sieve range — extend the stack to grade this soil."
    elif fines > 12.0:
        classification = f"{base}M / {base}C"
        grading_word = "with fines"
        description = (
            f"Coarse soil ({frac_word}-dominant) with {fines:.0f}% fines — the group symbol "
            f"({base}M silty vs {base}C clayey) needs the Atterberg limits to settle."
        )
    else:
        grading_word = "well-graded" if well_graded else "poorly graded"
        suffix = "W" if well_graded else "P"
        classification = f"{base}{suffix}"
        borderline = " (borderline — 5–12% fines, dual symbol advisable)" if 5.0 <= fines <= 12.0 else ""
        secondary = ""
        if coarse_is_gravel and sand >= 15.0:
            secondary = " with sand"
        elif (not coarse_is_gravel) and gravel >= 15.0:
            secondary = " with gravel"
        description = f"{grading_word.capitalize()} {frac_word}{secondary}{borderline}."
    steps.append(
        {
            "label": "Grading verdict",
            "expression": (
                r"\text{well-graded} \iff C_u \ge "
                + ("4" if coarse_is_gravel else "6")
                + r"\ \text{and}\ 1 \le C_c \le 3"
            ),
            "substituted": (
                f"{frac_word}-dominant; "
                + (
                    f"Cu = {cu:.2f} (≥{cu_threshold:g}? {'yes' if cu and cu >= cu_threshold else 'no'}), "
                    f"Cc = {cc:.2f} (1–3? {'yes' if cc and 1.0 <= cc <= 3.0 else 'no'}) → {classification}"
                    if cu and cc
                    else "grading coefficients indeterminate"
                )
            ),
            "value": None,
            "unit": None,
            "formula_id": "coefficient_of_curvature",
            "citation": standard_citation,
            "note": description,
        }
    )

    results = [
        {"key": "D10", "symbol": "D_{10}", "value": round(d10, 4) if d10 else None, "unit": _MM, "classification": "result"},
        {"key": "D30", "symbol": "D_{30}", "value": round(d30, 4) if d30 else None, "unit": _MM, "classification": "result"},
        {"key": "D60", "symbol": "D_{60}", "value": round(d60, 4) if d60 else None, "unit": _MM, "classification": "result"},
        {"key": "Cu", "symbol": "C_u", "value": round(cu, 2) if cu else None, "unit": "", "classification": "result"},
        {"key": "Cc", "symbol": "C_c", "value": round(cc, 2) if cc else None, "unit": "", "classification": "result"},
    ]

    parameters = [
        {"symbol": "s", "name": "Sieve apertures (coarse→fine)",
         "value": ", ".join(f"{s:g}" for s in sizes), "unit": _MM, "role": "derived" if aperture_converted else "given"},
        {"symbol": "m", "name": "Mass retained (per sieve)",
         "value": ", ".join(f"{m:g}" for m in retained), "unit": "g", "role": "given"},
        {"symbol": "m_{pan}", "name": "Mass in pan (finer than finest sieve)", "value": f"{pan:g}", "unit": "g", "role": "given"},
        {"symbol": "M", "name": "Total dry mass", "value": f"{total:g}", "unit": "g", "role": "derived"},
        {"symbol": "P", "name": "Percent passing (per sieve, derived)",
         "value": ", ".join(f"{p:.1f}" for p in passing), "unit": _PCT, "role": "derived"},
        {"symbol": "D_{10}", "name": "Effective size", "value": f"{d10:.4f}" if d10 else "—", "unit": _MM, "role": "derived"},
        {"symbol": "D_{30}", "name": "Thirty-percent size", "value": f"{d30:.4f}" if d30 else "—", "unit": _MM, "role": "derived"},
        {"symbol": "D_{60}", "name": "Sixty-percent size", "value": f"{d60:.4f}" if d60 else "—", "unit": _MM, "role": "derived"},
        {"symbol": "C_u", "name": "Uniformity coefficient", "value": f"{cu:.2f}" if cu else "—", "unit": "", "role": "derived"},
        {"symbol": "C_c", "name": "Coefficient of curvature", "value": f"{cc:.2f}" if cc else "—", "unit": "", "role": "derived"},
        {"symbol": "F_{gravel}", "name": "Gravel fraction", "value": f"{gravel:.1f}", "unit": _PCT, "role": "derived"},
        {"symbol": "F_{sand}", "name": "Sand fraction", "value": f"{sand:.1f}", "unit": _PCT, "role": "derived"},
        {"symbol": "F_{fines}", "name": "Fines fraction (silt + clay)", "value": f"{fines:.1f}", "unit": _PCT, "role": "derived"},
        {"symbol": "USCS", "name": "Grading classification", "value": f"{classification} — {description}", "unit": "", "role": "derived"},
    ]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "single dry sieving run; no loss of material during sieving/washing",
            f"sand/fines boundary at {fines_b:g} mm, sand/gravel boundary at {sg_b:g} mm",
            "grading verdict is for a clean coarse soil; a plastic-fines soil needs the Atterberg limits for a full USCS symbol",
        ],
        "steps": steps,
        "plots": [
            {
                "kind": "grading_curve",
                "format": "svg",
                "storage_path": None,  # TODO: render with matplotlib in implementation
                "unit": _MM,
                # Ascending by size for a left→right semi-log plot.
                "points": [
                    {"size": round(float(s), 5), "passing": round(float(p), 2)}
                    for s, p in zip(sizes_asc, passing_asc)
                ],
                "d_values": {
                    "d10": round(d10, 4) if d10 else None,
                    "d30": round(d30, 4) if d30 else None,
                    "d60": round(d60, 4) if d60 else None,
                },
                "fractions": {"gravel": round(gravel, 1), "sand": round(sand, 1), "fines": round(fines, 1)},
                "boundaries": {"fines": fines_b, "sand_gravel": sg_b},
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="geotech.particle_size",
            module_version=VERSION,
            formula_id="uniformity_coefficient",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.particle_size",
        version=VERSION,
        domain="geotechnical",
        schema=ParticleSizeInput,
        fn=run,
        output_keys=["D10", "D30", "D60", "Cu", "Cc"],
        formula_ids=[
            "psd_percent_passing",
            "psd_d_value",
            "uniformity_coefficient",
            "coefficient_of_curvature",
            "psd_fractions",
        ],
    )
)
