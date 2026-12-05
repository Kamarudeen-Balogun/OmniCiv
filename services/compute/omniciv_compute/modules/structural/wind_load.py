"""struct.wind_load — design wind pressure and total wind force on a building
face, by **one of two codes, never blended** (v0.1.0).

* **ASCE7** — ASCE 7-16 directional procedure (Ch. 27): ``q_z`` from
  §26.10.2, ``K_z`` from Table 26.10-1, design pressure from §27.3.1.
  The directionality factor ``K_d`` sits inside ``q_z`` in ASCE 7-16
  (ASCE 7-22 moved it into the pressure equation — the two editions
  must not be mixed; see the limitation).
* **EC1** — BS EN 1991-1-4:2005 recommended procedure: ``q_b`` (§4.5),
  ``k_r`` / ``c_r(z)`` (§4.3.2), ``v_m(z)`` (§4.3.1), ``I_v(z)`` (§4.4),
  ``q_p(z)`` (§4.5), ``w_e = q_p·c_pe`` (§5.2) with the ``c_pe,10``
  wall coefficients of Table 7.1 (zones D/E) interpolated in ``h/d``.

One rectangular face, ``B`` wide by ``H`` high: the reference pressure
is evaluated at the roof height and applied uniformly over the face.
The total horizontal force is ``F = (p_windward − p_leeward)·A`` with
each face at its governing net pressure — the internal pressure that
governs that face (ASCE: ``GC_pi`` = −0.18 windward, +0.18 leeward;
Eurocode: ``c_pi`` = −0.3 windward, +0.2 leeward) — because the
pressure equation is applied surface by surface. That is conservative
against the single internal pressure a real building has at any one
instant; the external-only force is reported alongside it.

No roof pressures, no side-wall zones, no local cladding pressures,
no dynamic response (no ``c_s c_d``, no resonant gust factor beyond
the rigid-building ``G``). A face the code cannot handle is an
anomaly, never a number.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every
number by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce
this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.structural.wind_load import WindLoadInput

VERSION = "0.1.0"
_KPA = "kPa"
_KN = "kN"

# ASCE 7-16 Table 26.10-1: power-law exponent α, gradient height z_g (m),
# minimum height z_min (m) — K_z is floored at z_min.
_ASCE_EXPOSURE: dict[str, tuple[float, float, float]] = {
    "B": (7.0, 365.76, 9.14),
    "C": (9.5, 274.32, 4.57),
    "D": (11.5, 213.36, 2.13),
}

# EN 1991-1-4 Table 4.1: roughness length z_0 (m), minimum height z_min (m).
_EC_TERRAIN: dict[str, tuple[float, float]] = {
    "0": (0.003, 1.0),
    "I": (0.01, 1.0),
    "II": (0.05, 2.0),
    "III": (0.3, 5.0),
    "IV": (1.0, 10.0),
}
_EC_RHO = 1.25  # kg/m³, EN 1991-1-4 §4.5 Note 2 (recommended value)
_EC_ZMAX = 200.0  # m, EN 1991-1-4 §4.3.2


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


def _fail(model, steps, checks, limitations, standard_citation):
    """Honest failure: no fabricated number. The reason is shown in the steps
    and stated as a limitation, with the checks accumulated so far preserved."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "one rectangular building face, B wide by H high; the reference pressure is evaluated at the roof height and applied uniformly over the whole face",
            "walls only — windward (zone D) and leeward (zone E) faces; no roof, side-wall or local cladding pressures",
            "no dynamic response — no structural factor c_s c_d, no resonant gust factor beyond the rigid-building G",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.wind_load",
            module_version=VERSION,
            formula_id="wind_total_force",
            standard_citation=standard_citation,
        ),
    }


def _ec_cpe(h_over_d: float) -> tuple[float, float]:
    """EN 1991-1-4 Table 7.1 c_pe,10 for vertical walls, zones D (windward)
    and E (leeward), linearly interpolated in h/d between the tabulated
    points (0.25, 1, 5) and clamped outside them."""
    pts_d = [(0.25, 0.7), (1.0, 0.8), (5.0, 0.8)]
    pts_e = [(0.25, -0.3), (1.0, -0.5), (5.0, -0.7)]

    def _interp(pts, x):
        if x <= pts[0][0]:
            return pts[0][1]
        if x >= pts[-1][0]:
            return pts[-1][1]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            if x0 <= x <= x1:
                return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
        return pts[-1][1]

    return _interp(pts_d, h_over_d), _interp(pts_e, h_over_d)


def run(model: WindLoadInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []
    cite = standard_citation

    # H13 — the building face in the units the exam gave it, converted
    # explicitly to the module's canonical metres.
    if model.length_unit == "mm":
        H_m = model.height / 1000.0
        B_m = model.width / 1000.0
        model = model.model_copy(update={"height": H_m, "width": B_m})
        steps.append(_step(
            "Building face in metres",
            r"H = H_{mm} / 1000, \quad B = B_{mm} / 1000",
            f"H = {model.height * 1000:g} mm ÷ 1000 = {H_m:g} m; B = {model.width * 1000:g} mm ÷ 1000 = {B_m:g} m",
            round(H_m, 3), "m", "unit-face-mm-m", cite,
            note="The exam drawing gives the building in mm; the calculation works in metres — the conversion is shown, not assumed.",
        ))

    V = model.wind_speed
    H = model.height
    B = model.width
    A = B * H  # m²

    steps.append(_step(
        "Loaded face area",
        r"A = B \cdot H",
        f"A = {B:g}·{H:g} = {A:.1f} m²",
        round(A, 1), "m²", "wind_face_area", cite,
    ))

    if model.code == "ASCE7":
        alpha, zg, zmin = _ASCE_EXPOSURE[model.exposure]
        if H > zg:
            steps.append(_step(
                "Velocity pressure exposure coefficient — out of scope",
                r"K_z = 2.01\left(\dfrac{z}{z_g}\right)^{2/\alpha}",
                f"H = {H:g} m exceeds the gradient height z_g = {zg:g} m for exposure {model.exposure} — "
                "ASCE 7-16 Table 26.10-1 does not give K_z above z_g",
                0.0, None, "asce_kz", cite,
            ))
            limitations.append(
                f"building height H = {H:g} m exceeds the gradient height z_g = {zg:g} m "
                f"(exposure {model.exposure}) — ASCE 7-16 Table 26.10-1 gives no K_z above z_g; "
                "a taller building needs the full code procedure"
            )
            checks.assert_true("height_within_gradient", False, "H must not exceed z_g")
            return _fail(model, steps, checks, limitations, cite)

        z_eff = max(H, zmin)
        Kz = 2.01 * (z_eff / zg) ** (2.0 / alpha)
        steps.append(_step(
            "Velocity pressure exposure coefficient",
            r"K_z = 2.01\left(\dfrac{z}{z_g}\right)^{2/\alpha}",
            f"exposure {model.exposure}: α = {alpha:g}, z_g = {zg:g} m, z_min = {zmin:g} m; "
            f"z = max(H, z_min) = {z_eff:g} m → K_z = 2.01·({z_eff:g}/{zg:g})^(2/{alpha:g}) = {Kz:.3f}",
            round(Kz, 3), None, "asce_kz", cite,
            note=(f"H = {H:g} m ≥ z_min = {zmin:g} m, so the height itself sets z — the z_min floor does not bite"
                  if H >= zmin else
                  f"H = {H:g} m < z_min = {zmin:g} m, so z is floored at z_min = {zmin:g} m (Table 26.10-1)"),
        ))
        checks.assert_true("kz_positive", Kz > 0, "K_z must be positive")

        qh_pa = 0.613 * Kz * model.Kzt * model.Kd * model.Ke * V * V  # N/m²
        qh = qh_pa / 1000.0  # kPa
        steps.append(_step(
            "Velocity pressure at roof height",
            r"q_h = 0.613\,K_z\,K_{zt}\,K_d\,K_e\,V^2",
            f"q_h = 0.613·{Kz:.3f}·{model.Kzt:g}·{model.Kd:g}·{model.Ke:g}·{V:g}² = {qh_pa:.1f} N/m² = {qh:.3f} {_KPA}  (ASCE 7-16 §26.10.2)",
            round(qh, 3), _KPA, "asce_qz", cite,
        ))
        checks.non_negative("velocity_pressure_positive", qh, "q_h")

        p_w_ext = qh * model.G * model.Cp_windward
        p_l_ext = qh * model.G * model.Cp_leeward
        steps.append(_step(
            "External pressures (before internal pressure)",
            r"p_{ext} = q_h\,G\,C_p",
            f"windward: {qh:.3f}·{model.G:g}·{model.Cp_windward:g} = {p_w_ext:.3f} kPa;  "
            f"leeward: {qh:.3f}·{model.G:g}·({model.Cp_leeward:g}) = {p_l_ext:.3f} kPa",
            round(p_w_ext, 3), _KPA, "asce_pressure", cite,
        ))

        # Governing net pressures: internal suction (−GC_pi) adds to the
        # windward push; internal pressure (+GC_pi) adds to the leeward pull.
        p_w = p_w_ext + qh * model.GCpi
        p_l = p_l_ext - qh * model.GCpi
        steps.append(_step(
            "Net design pressures (governing internal pressure)",
            r"p = q_h\,G\,C_p - q_h\,(GC_{pi})",
            f"windward (GC_pi = −{model.GCpi:g}): {p_w_ext:.3f} + {qh:.3f}·{model.GCpi:g} = {p_w:.3f} kPa;  "
            f"leeward (GC_pi = +{model.GCpi:g}): {p_l_ext:.3f} − {qh:.3f}·{model.GCpi:g} = {p_l:.3f} kPa",
            round(p_w, 3), _KPA, "asce_pressure", cite,
        ))

        q_ref, q_ref_label = qh, "q_h"
        exposure_factor, exposure_label = Kz, "K_z"
        limitations.append(
            "ASCE 7-16 convention: K_d sits inside q_z (§26.10.2) — ASCE 7-22 moved K_d into the "
            "pressure equation, so a 7-22 pressure must not apply K_d twice"
        )
    else:  # EC1
        z0, zmin = _EC_TERRAIN[model.terrain]
        if H > _EC_ZMAX:
            steps.append(_step(
                "Peak velocity pressure — out of scope",
                r"q_p(z) = \left[1 + 7\,I_v(z)\right]\tfrac{1}{2}\rho\,v_m(z)^2",
                f"H = {H:g} m exceeds z_max = {_EC_ZMAX:.0f} m (EN 1991-1-4 §4.3.2) — "
                "the recommended roughness procedure stops at 200 m",
                0.0, None, "ec_qp", cite,
            ))
            limitations.append(
                f"building height H = {H:g} m exceeds z_max = {_EC_ZMAX:.0f} m "
                "(EN 1991-1-4 §4.3.2) — the recommended procedure does not apply above 200 m"
            )
            checks.assert_true("height_within_zmax", False, "H must not exceed z_max = 200 m")
            return _fail(model, steps, checks, limitations, cite)

        kr = 0.19 * (z0 / 0.05) ** 0.07
        z_eff = max(H, zmin)
        cr = kr * math.log(z_eff / z0)
        steps.append(_step(
            "Terrain and roughness factors",
            r"k_r = 0.19\left(\dfrac{z_0}{0.05}\right)^{0.07},\qquad c_r(z) = k_r\,\ln\!\left(\dfrac{z}{z_0}\right)",
            f"terrain {model.terrain}: z_0 = {z0:g} m, z_min = {zmin:g} m; "
            f"k_r = 0.19·({z0:g}/0.05)^0.07 = {kr:.4f};  z = max(H, z_min) = {z_eff:g} m → "
            f"c_r = {kr:.4f}·ln({z_eff:g}/{z0:g}) = {cr:.4f}",
            round(cr, 4), None, "ec_roughness", cite,
            note=(f"H = {H:g} m ≥ z_min = {zmin:g} m, so the height itself sets z — the z_min floor does not bite"
                  if H >= zmin else
                  f"H = {H:g} m < z_min = {zmin:g} m, so z is floored at z_min = {zmin:g} m (§4.3.2)"),
        ))

        vm = cr * model.c0 * V
        steps.append(_step(
            "Mean wind velocity at height z",
            r"v_m(z) = c_r(z)\,c_o(z)\,v_b",
            f"v_m = {cr:.4f}·{model.c0:g}·{V:g} = {vm:.3f} m/s",
            round(vm, 3), "m/s", "ec_mean_wind", cite,
        ))

        Iv = 1.0 / (model.c0 * math.log(z_eff / z0))
        steps.append(_step(
            "Turbulence intensity",
            r"I_v(z) = \dfrac{k_I}{c_o(z)\,\ln(z/z_0)},\quad k_I = 1.0",
            f"I_v = 1.0/({model.c0:g}·ln({z_eff:g}/{z0:g})) = {Iv:.4f}",
            round(Iv, 4), None, "ec_turbulence", cite,
        ))

        qb_pa = 0.5 * _EC_RHO * V * V
        qp_pa = (1.0 + 7.0 * Iv) * 0.5 * _EC_RHO * vm * vm
        qp = qp_pa / 1000.0  # kPa
        ce = qp_pa / qb_pa
        steps.append(_step(
            "Peak velocity pressure",
            r"q_p(z) = \left[1 + 7\,I_v(z)\right]\tfrac{1}{2}\rho\,v_m(z)^2 = c_e(z)\,q_b",
            f"q_b = ½·{_EC_RHO:g}·{V:g}² = {qb_pa:.1f} Pa;  "
            f"q_p = (1 + 7·{Iv:.4f})·½·{_EC_RHO:g}·{vm:.3f}² = {qp_pa:.1f} Pa = {qp:.3f} {_KPA}  (c_e = {ce:.3f})",
            round(qp, 3), _KPA, "ec_qp", cite,
        ))
        checks.non_negative("peak_pressure_positive", qp, "q_p")

        cpe_w, cpe_l = _ec_cpe(model.h_over_d)
        p_w_ext = qp * cpe_w
        p_l_ext = qp * cpe_l
        steps.append(_step(
            "External pressures (Table 7.1, c_pe,10)",
            r"w_e = q_p(z_e)\,c_{pe}",
            f"h/d = {model.h_over_d:g} → c_pe,D = {cpe_w:g} (windward), c_pe,E = {cpe_l:g} (leeward);  "
            f"w_e,D = {qp:.3f}·{cpe_w:g} = {p_w_ext:.3f} kPa;  w_e,E = {qp:.3f}·({cpe_l:g}) = {p_l_ext:.3f} kPa",
            round(p_w_ext, 3), _KPA, "ec_pressure", cite,
            note=(f"h/d = {model.h_over_d:g} is between the tabulated 0.25 and 5.0, so c_pe is interpolated in h/d"
                  if 0.25 <= model.h_over_d <= 5.0 else
                  f"h/d = {model.h_over_d:g} is below the tabulated 0.25, so the 0.25 value is used (clamped — Table 7.1 stops there)"
                  if model.h_over_d < 0.25 else
                  f"h/d = {model.h_over_d:g} is above the tabulated 5.0, so the 5.0 value is used (clamped — Table 7.1 stops there)"),
        ))

        # Governing net pressures: c_pi = −0.3 adds to the windward push,
        # c_pi = +0.2 adds to the leeward pull (§7.2.9, openings unknown).
        p_w = qp * (cpe_w - (-0.3))
        p_l = qp * (cpe_l - 0.2)
        steps.append(_step(
            "Net design pressures (governing internal pressure)",
            r"w = q_p\,(c_{pe} - c_{pi})",
            f"windward (c_pi = −0.3): {qp:.3f}·({cpe_w:g} + 0.3) = {p_w:.3f} kPa;  "
            f"leeward (c_pi = +0.2): {qp:.3f}·({cpe_l:g} − 0.2) = {p_l:.3f} kPa",
            round(p_w, 3), _KPA, "ec_pressure", cite,
        ))

        q_ref, q_ref_label = qp, "q_p"
        exposure_factor, exposure_label = ce, "c_e"
        limitations.append(
            "UK National Annex uses a different method for q_p — confirm the National Annex that applies where you build"
        )

    # ── Total force (both codes) ─────────────────────────────────────────────
    # The internal pressure cancels in the difference: it pushes both faces
    # the same way, so F is the same for either internal-pressure case.
    F_ext = (p_w_ext - p_l_ext) * A  # kPa × m² = kN
    F = (p_w - p_l) * A  # kN
    steps.append(_step(
        "Total wind force on the face",
        r"F_w = (p_{windward} - p_{leeward})\,A",
        f"F_w = ({p_w:.3f} − ({p_l:.3f}))·{A:.1f} = {F:.2f} {_KN}  "
        f"(external pressures alone give {F_ext:.2f} kN; each face uses the internal pressure that governs it)",
        round(F, 2), _KN, "wind_total_force", cite,
    ))
    checks.assert_true("force_positive", F > 0, "the total wind force must push the face (F > 0)")

    results: list[dict] = [
        {"key": "q_ref", "symbol": q_ref_label, "value": round(q_ref, 3), "unit": _KPA, "classification": "result"},
        {"key": "exposure_factor", "symbol": exposure_label, "value": round(exposure_factor, 3), "unit": "", "classification": "result"},
        {"key": "p_windward", "symbol": "p_D", "value": round(p_w, 3), "unit": _KPA, "classification": "result"},
        {"key": "p_leeward", "symbol": "p_E", "value": round(p_l, 3), "unit": _KPA, "classification": "result"},
        {"key": "F_wind", "symbol": "F_w", "value": round(F, 2), "unit": _KN, "classification": "result"},
        {"key": "F_external", "symbol": "F_{w,ext}", "value": round(F_ext, 2), "unit": _KN, "classification": "intermediate"},
    ]

    parameters: list[dict] = [
        {"symbol": "code", "name": "Design code", "value": ("ASCE 7-16" if model.code == "ASCE7" else "BS EN 1991-1-4:2005"), "unit": "", "role": "given"},
        {"symbol": "V" if model.code == "ASCE7" else "v_b", "name": "Basic wind speed / velocity", "value": f"{V:g}", "unit": "m/s", "role": "given"},
        {"symbol": "H", "name": "Building (roof) height", "value": f"{H:g}", "unit": "m", "role": "derived" if model.length_unit == "mm" else "given"},
        {"symbol": "B", "name": "Face width across the wind", "value": f"{B:g}", "unit": "m", "role": "derived" if model.length_unit == "mm" else "given"},
        {"symbol": "A", "name": "Loaded face area", "value": f"{A:.1f}", "unit": "m²", "role": "derived"},
        {"symbol": q_ref_label, "name": "Reference pressure at roof height", "value": f"{q_ref:.3f}", "unit": _KPA, "role": "derived"},
        {"symbol": exposure_label, "name": "Exposure factor", "value": f"{exposure_factor:.3f}", "unit": "", "role": "derived"},
        {"symbol": "p_D", "name": "Net windward pressure", "value": f"{p_w:.3f}", "unit": _KPA, "role": "derived"},
        {"symbol": "p_E", "name": "Net leeward pressure", "value": f"{p_l:.3f}", "unit": _KPA, "role": "derived"},
        {"symbol": "F_w", "name": "Total wind force on the face", "value": f"{F:.2f}", "unit": _KN, "role": "derived"},
    ]
    if model.code == "ASCE7":
        parameters.insert(4, {"symbol": "exposure", "name": "Exposure category", "value": model.exposure, "unit": "", "role": "given"})
        parameters.append({"symbol": "K_d", "name": "Wind directionality factor", "value": f"{model.Kd:g}", "unit": "", "role": "given"})
        parameters.append({"symbol": "G", "name": "Gust-effect factor (rigid building)", "value": f"{model.G:g}", "unit": "", "role": "given"})
    else:
        parameters.insert(4, {"symbol": "terrain", "name": "Terrain category", "value": model.terrain, "unit": "", "role": "given"})
        parameters.append({"symbol": "h/d", "name": "Building slenderness", "value": f"{model.h_over_d:g}", "unit": "", "role": "given"})
        parameters.append({"symbol": "c_{pe,D}", "name": "Windward pressure coefficient", "value": f"{cpe_w:g}", "unit": "", "role": "derived"})
        parameters.append({"symbol": "c_{pe,E}", "name": "Leeward pressure coefficient", "value": f"{cpe_l:g}", "unit": "", "role": "derived"})

    assumptions = [
        "one rectangular building face, B wide by H high; the reference pressure is evaluated at the roof height and applied uniformly over the whole face",
        "walls only — windward (zone D) and leeward (zone E) faces; no roof, side-wall or local cladding pressures",
        "no dynamic response — no structural factor c_s c_d, no resonant gust factor beyond the rigid-building G",
        "each face is checked with the internal pressure that governs that face (worst case per surface, as the pressure equation is applied surface by surface) — conservative against the single internal pressure a real building has at any one instant",
    ]
    if model.code == "ASCE7":
        assumptions.append("ASCE 7-16 directional procedure for enclosed, rigid buildings (Ch. 27)")
    else:
        assumptions.append("EN 1991-1-4 recommended procedure on flat ground (c_o = 1.0 unless supplied otherwise); c_dir = c_season = 1.0, so v_b = v_b,0")
    limitations.extend([
        "roof pressures, side-wall zones (A/B/C), local c_pe,1 cladding pressures, parapets and free-standing walls are outside this module",
    ])
    # ── Plot: the loaded face, windward push + leeward suction ───────────────
    # The face is B × H with the uniform net pressures of this run; the
    # 3D block's depth is H/(h/d) for EC1 (an input of the run) and, for
    # ASCE 7, a nominal depth equal to the face width B — ASCE 7 takes no
    # depth input, so the depth is a display choice and is labelled as one.
    if model.code == "EC1":
        depth = H / model.h_over_d
    else:
        depth = B
        limitations.append(
            "the 3D view draws the building B deep — no depth is an input "
            "for ASCE 7, so the depth is a nominal display choice equal to "
            "the face width"
        )
    plot = {
        "kind": "wind_load",
        "B": B,
        "H": H,
        "depth": round(depth, 3),
        "p_windward": round(p_w, 3),
        "p_leeward": round(p_l, 3),
        "F_wind": round(F, 2),
        "F_external": round(F_ext, 2),
        "code": model.code,
        "length_unit": "m",
        "pressure_unit": "kPa",
        "force_unit": "kN",
    }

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
            module_key="struct.wind_load",
            module_version=VERSION,
            formula_id="wind_total_force",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.wind_load",
        version=VERSION,
        domain="structural",
        schema=WindLoadInput,
        fn=run,
        output_keys=["q_ref", "exposure_factor", "p_windward", "p_leeward", "F_wind", "F_external"],
        formula_ids=[
            "wind_face_area",
            "asce_kz",
            "asce_qz",
            "asce_pressure",
            "ec_roughness",
            "ec_mean_wind",
            "ec_turbulence",
            "ec_qp",
            "ec_pressure",
            "wind_total_force",
        ],
    )
)
