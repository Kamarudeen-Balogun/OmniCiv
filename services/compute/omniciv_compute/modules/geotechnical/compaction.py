"""geotech.compaction — Proctor compaction (BS 1377-4 / ASTM D698 / D1557).

From a set of compaction points entered as **raw laboratory weighings** it
derives, showing every step, the bulk density and water content of each point,
reduces them to dry density, fits the compaction curve, and reports the maximum
dry density (MDD) at the optimum moisture content (OMC):

    bulk density:   ρ  = (m₂ − m₁) / V                     (mould + soil, empty mould, volume)
    water content:  w  = (m_tw − m_td) / (m_td − m_c) × 100 (tin: +wet, +dry, empty)
    dry density:    ρd = ρ / (1 + w/100)
    compaction curve (least squares):   ρd = a·w² + b·w + c      (a < 0, concave)
    optimum moisture:   w_opt = −b / (2a)          (vertex of the parabola)
    max dry density:    ρd,max = a·w_opt² + b·w_opt + c
    zero-air-voids:     ρd,zav = Gs·ρw / (1 + Gs·w/100)   (S = 100 %, unattainable)
    saturation at OMC:  S = w·Gs / e,   e = Gs·ρw/ρd − 1

Nothing is pre-computed by the operator: the engine takes the balance readings
and does the reduction itself, so the returned `steps[]` are a Worked Calculation
sufficient to reproduce every number by hand (docs/GUARDRAILS.md §4). The LLM must
never reproduce this math itself.
"""
from __future__ import annotations

import numpy as np

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.geotechnical.compaction import CompactionInput

VERSION = "0.1.0"
_PCT = "%"
_RHO = "Mg/m³"
_G = "g"


def run(model: CompactionInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    gs = model.specific_gravity
    rho_w = model.water_density
    m_mould = model.mould_mass
    v_mould = model.mould_volume

    # Raw bench weighings, per trial.
    m_ms = [t.mould_soil_mass for t in model.trials]  # mould + wet soil (g)
    m_tin = [t.tin_mass for t in model.trials]         # empty moisture tin (g)
    m_tw = [t.tin_wet_mass for t in model.trials]      # tin + wet soil (g)
    m_td = [t.tin_dry_mass for t in model.trials]      # tin + oven-dry soil (g)

    # 1. Bulk (wet) density from the mould weighings: ρ = (m₂ − m₁)/V.
    #    Mass in g, volume in cm³ → g/cm³ = Mg/m³ with no conversion.
    rho_bulk = [(ms - m_mould) / v_mould for ms in m_ms]
    steps.append(
        {
            "label": "Bulk (wet) density of each point",
            "expression": r"\rho = \dfrac{m_2 - m_1}{V}",
            "substituted": "; ".join(
                f"({ms:g}−{m_mould:g})/{v_mould:g} = {rb:.4f}" for ms, rb in zip(m_ms, rho_bulk)
            )
            + f"  {_RHO}",
            "value": None,
            "unit": None,
            "formula_id": "bulk_density_mould",
            "citation": standard_citation,
        }
    )
    checks.assert_true("bulk_density_positive", all(rb > 0 for rb in rho_bulk), "every bulk density must be > 0")

    # 2. Water content from the moisture-tin weighings: w = mass of water / mass
    #    of dry soil × 100 = (m_tw − m_td)/(m_td − m_c) × 100. Derived, not given.
    w = [(tw - td) / (td - tc) * 100.0 for tw, td, tc in zip(m_tw, m_td, m_tin)]
    steps.append(
        {
            "label": "Water content of each point (oven-dry method)",
            "expression": r"w = \dfrac{m_{tw} - m_{td}}{m_{td} - m_c}\times 100",
            "substituted": "; ".join(
                f"({tw:g}−{td:g})/({td:g}−{tc:g})·100 = {wi:.2f}"
                for tw, td, tc, wi in zip(m_tw, m_td, m_tin, w)
            )
            + f"  {_PCT}",
            "value": None,
            "unit": None,
            "formula_id": "water_content_gravimetric",
            "citation": standard_citation,
        }
    )
    checks.assert_true("water_content_positive", all(wi > 0 for wi in w), "every water content must be > 0")
    checks.assert_true("water_content_ordered", all(wi < 100.0 for wi in w), "water content must be < 100 %")

    # 3. Dry density of each compacted specimen.
    rho_dry = [rb / (1.0 + wi / 100.0) for rb, wi in zip(rho_bulk, w)]
    steps.append(
        {
            "label": "Dry density of each point",
            "expression": r"\rho_d = \dfrac{\rho}{1 + w/100}",
            "substituted": "; ".join(
                f"{rb:.4f}/(1+{wi:.2f}/100) = {rd:.4f}" for rb, wi, rd in zip(rho_bulk, w, rho_dry)
            )
            + f"  {_RHO}",
            "value": None,
            "unit": None,
            "formula_id": "compaction_dry_density",
            "citation": standard_citation,
        }
    )
    checks.assert_true("dry_density_positive", all(rd > 0 for rd in rho_dry), "every dry density must be > 0")

    # 4. Compaction curve — least-squares parabola ρd = a·w² + b·w + c.
    a, b, c = (float(x) for x in np.polyfit(np.array(w), np.array(rho_dry), 2))
    steps.append(
        {
            "label": "Compaction curve (quadratic least-squares fit)",
            "expression": r"\rho_d = a\,w^2 + b\,w + c",
            "substituted": f"fit over {len(w)} points → a = {a:.6f}, b = {b:.5f}, c = {c:.5f} {_RHO}",
            "value": None,
            "unit": None,
            "formula_id": "compaction_curve_fit",
            "citation": standard_citation,
            "note": f"least-squares parabola over all {len(w)} trial points (not restricted to "
                    "points near the peak — distant points can pull the vertex)",
        }
    )
    checks.assert_true("curve_concave_down", a < 0.0, "curve must be concave (a < 0) for a compaction peak to exist")

    # 5. Optimum moisture content — the vertex of the parabola.
    omc = -b / (2.0 * a)
    steps.append(
        {
            "label": "Optimum moisture content (curve peak)",
            "expression": r"w_{opt} = -\dfrac{b}{2a}",
            "substituted": f"w_opt = −{b:.5f} / (2·{a:.6f}) = {omc:.2f} %",
            "value": round(omc, 2),
            "unit": _PCT,
            "formula_id": "optimum_moisture_content",
            "citation": standard_citation,
            "note": (f"a = {a:.6f} < 0, so the parabola opens downward and the vertex is a true maximum — the peak exists"
                     if a < 0 else
                     f"a = {a:.6f} ≥ 0 — the parabola opens upward, so there is no peak; this 'optimum' is a minimum, not a maximum"),
        }
    )
    checks.in_range("omc_within_trials", omc, min(w), max(w), "w_opt (must be interpolated, not extrapolated)")

    # 6. Maximum dry density — the parabola evaluated at the optimum.
    mdd = a * omc**2 + b * omc + c
    steps.append(
        {
            "label": "Maximum dry density",
            "expression": r"\rho_{d,max} = a\,w_{opt}^2 + b\,w_{opt} + c",
            "substituted": f"ρ_d,max = {a:.6f}·{omc:.2f}² + {b:.5f}·{omc:.2f} + {c:.5f} = {mdd:.4f} {_RHO}",
            "value": round(mdd, 4),
            "unit": _RHO,
            "formula_id": "compaction_curve_fit",
            "citation": standard_citation,
        }
    )
    checks.assert_true("mdd_positive", mdd > 0.0, "maximum dry density must be > 0")
    checks.assert_true(
        "mdd_ge_measured", mdd >= max(rho_dry) - 1e-6, "fitted peak must be ≥ the highest measured dry density"
    )

    # 7. Zero-air-voids density at the optimum (the physical ceiling, S = 100 %).
    rho_zav = gs * rho_w / (1.0 + gs * omc / 100.0)
    steps.append(
        {
            "label": "Zero-air-voids density at OMC",
            "expression": r"\rho_{d,zav} = \dfrac{G_s\,\rho_w}{1 + G_s\,w_{opt}/100}",
            "substituted": f"ρ_d,zav = {gs:g}·{rho_w:g} / (1 + {gs:g}·{omc:.2f}/100) = {rho_zav:.4f} {_RHO}",
            "value": round(rho_zav, 4),
            "unit": _RHO,
            "formula_id": "zero_air_voids",
            "citation": standard_citation,
            "note": (f"MDD = {mdd:.4f} < ρ_d,zav = {rho_zav:.4f} {_RHO} — the fitted peak lies below the zero-air-voids line, "
                     "so some air remains in the soil, as it must"
                     if mdd < rho_zav else
                     f"MDD = {mdd:.4f} ≥ ρ_d,zav = {rho_zav:.4f} {_RHO} — the fitted peak sits on or above the "
                     "zero-air-voids line, which is physically impossible; check the data"),
        }
    )
    checks.assert_true(
        "mdd_below_zav", mdd < rho_zav + 1e-9, "MDD must lie below the zero-air-voids line (some air always remains)"
    )

    # 8. Void ratio, degree of saturation and air voids at the optimum.
    e_opt = gs * rho_w / mdd - 1.0
    s_opt = (omc / 100.0) * gs / e_opt  # fraction
    n_opt = e_opt / (1.0 + e_opt)
    air_voids = (1.0 - s_opt) * n_opt * 100.0  # % by volume
    steps.append(
        {
            "label": "Degree of saturation at the optimum",
            "expression": r"e = \dfrac{G_s\,\rho_w}{\rho_{d,max}} - 1,\quad S = \dfrac{w_{opt}\,G_s}{100\,e}",
            "substituted": f"e = {gs:g}·{rho_w:g}/{mdd:.4f} − 1 = {e_opt:.4f}; "
            f"S = {omc:.2f}·{gs:g}/(100·{e_opt:.4f}) = {s_opt * 100:.1f} %",
            "value": round(s_opt * 100.0, 1),
            "unit": _PCT,
            "formula_id": "degree_of_saturation",
            "citation": standard_citation,
            "note": (f"S = {s_opt * 100:.1f} % ≤ 100 % — the optimum is physically possible, with air still in the voids"
                     if s_opt <= 1.0 else
                     f"S = {s_opt * 100:.1f} % > 100 % — impossible: the voids cannot hold more water than their own volume; "
                     "check the data"),
        }
    )
    checks.in_range("saturation_physical", s_opt * 100.0, 0.0, 100.0, "S at OMC")

    results = [
        {"key": "MDD", "symbol": r"\rho_{d,max}", "value": round(mdd, 3), "unit": _RHO, "classification": "result"},
        {"key": "OMC", "symbol": "w_{opt}", "value": round(omc, 2), "unit": _PCT, "classification": "result"},
        {"key": "S_opt", "symbol": "S_{opt}", "value": round(s_opt * 100.0, 1), "unit": _PCT, "classification": "result"},
    ]

    parameters = [
        {"symbol": "m_1", "name": "Mass of empty mould", "value": f"{m_mould:g}", "unit": _G, "role": "given"},
        {"symbol": "V", "name": "Volume of mould", "value": f"{v_mould:g}", "unit": "cm³", "role": "given"},
        {"symbol": "m_2", "name": "Mass of mould + wet soil (per trial)",
         "value": ", ".join(f"{x:g}" for x in m_ms), "unit": _G, "role": "given"},
        {"symbol": "m_c", "name": "Mass of empty tin (per trial)",
         "value": ", ".join(f"{x:g}" for x in m_tin), "unit": _G, "role": "given"},
        {"symbol": "m_{tw}", "name": "Mass of tin + wet soil (per trial)",
         "value": ", ".join(f"{x:g}" for x in m_tw), "unit": _G, "role": "given"},
        {"symbol": "m_{td}", "name": "Mass of tin + dry soil (per trial)",
         "value": ", ".join(f"{x:g}" for x in m_td), "unit": _G, "role": "given"},
        {"symbol": "G_s", "name": "Particle specific gravity", "value": f"{gs:g}", "unit": "", "role": "given"},
        {"symbol": r"\rho_w", "name": "Density of water", "value": f"{rho_w:g}", "unit": _RHO, "role": "given"},
        {"symbol": r"\rho", "name": "Bulk (wet) density (per trial, derived)",
         "value": ", ".join(f"{x:.4f}" for x in rho_bulk), "unit": _RHO, "role": "derived"},
        {"symbol": "w", "name": "Water content (per trial, derived)",
         "value": ", ".join(f"{x:.2f}" for x in w), "unit": _PCT, "role": "derived"},
        {"symbol": r"\rho_d", "name": "Dry density (per trial, derived)",
         "value": ", ".join(f"{x:.4f}" for x in rho_dry), "unit": _RHO, "role": "derived"},
        {"symbol": "w_{opt}", "name": "Optimum moisture content", "value": f"{omc:.2f}", "unit": _PCT, "role": "derived"},
        {"symbol": r"\rho_{d,max}", "name": "Maximum dry density", "value": f"{mdd:.3f}", "unit": _RHO, "role": "derived"},
        {"symbol": r"\rho_{d,zav}", "name": "Zero-air-voids density at OMC",
         "value": f"{rho_zav:.3f}", "unit": _RHO, "role": "derived"},
        {"symbol": "e_{opt}", "name": "Void ratio at OMC", "value": f"{e_opt:.3f}", "unit": "", "role": "derived"},
        {"symbol": "S_{opt}", "name": "Degree of saturation at OMC",
         "value": f"{s_opt * 100.0:.1f}", "unit": _PCT, "role": "derived"},
        {"symbol": "A_v", "name": "Air voids at OMC (by volume)",
         "value": f"{air_voids:.1f}", "unit": _PCT, "role": "derived"},
    ]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "single soil, one compactive effort (Proctor mould)",
            "water content by oven-drying to constant mass (BS 1377-2)",
            f"particle specific gravity Gs = {gs:g}",
            "compaction curve modelled as a parabola near the peak",
        ],
        "steps": steps,
        "plots": [
            {
                "kind": "compaction_curve",
                "format": "svg",
                "storage_path": None,  # TODO: render with matplotlib in implementation
                "unit": _RHO,
                "points": [{"water": round(wi, 3), "dry_density": round(rd, 4)} for wi, rd in zip(w, rho_dry)],
                "fit": {"a": a, "b": b, "c": c},
                "peak": {"omc": round(omc, 2), "mdd": round(mdd, 4)},
                # Zero-air-voids line: renderer draws ρd = Gs·ρw/(1 + Gs·w/100) across the range.
                "zav": {"gs": gs, "water_density": rho_w},
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="geotech.compaction",
            module_version=VERSION,
            formula_id="compaction_curve_fit",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.compaction",
        version=VERSION,
        domain="geotechnical",
        schema=CompactionInput,
        fn=run,
        output_keys=["MDD", "OMC", "S_opt"],
        formula_ids=[
            "bulk_density_mould",
            "water_content_gravimetric",
            "compaction_dry_density",
            "compaction_curve_fit",
            "optimum_moisture_content",
            "zero_air_voids",
            "degree_of_saturation",
        ],
    )
)
