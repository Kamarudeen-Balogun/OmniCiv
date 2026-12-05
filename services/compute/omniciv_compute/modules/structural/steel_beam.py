"""struct.steel_beam — design or check of a hot-rolled I-section steel beam
under vertical loading, for **any of three design codes**.

Scope (v0.1.0): hot-rolled I-section (doubly symmetric) beam under a
uniformly distributed vertical load. Bending capacity (including
lateral-torsional buckling over the unrestrained length), shear capacity
and a deflection check. Section properties are EXPLICIT inputs — there is
no section database in this module; type the published properties of the
section being checked (e.g. a UB section from BS 4-1 / the Blue Book).
Modes: ``check`` (given section + span + loads → capacities and
utilisations) and ``design`` (span + loads → the required plastic section
modulus ``S_req`` and required second moment of area ``I_req``, so the
user can pick a section and re-run in check mode).

Code
----
* **BS 5950-1:2000** — moment capacity §4.2.5 (M_c = p_y·S, capped at
  1.2·p_y·Z for a simply supported beam or cantilever, 1.5·p_y·Z
  otherwise; high-shear reduction §4.2.5.3), shear §4.2.3
  (P_v = 0.6·p_y·A_v, A_v = t·D for a rolled I) with the §4.2.3/§4.4.5
  shear-buckling gate d/t ≤ 70ε for a rolled section, 62ε for a welded
  section (ε = √(275/p_y)), lateral-torsional
  buckling §4.3.6 (m_LT from Table 18, p_b from the Annex B.2.1
  Perry–Robertson formula, λ_LT = u·v·λ·√β_w from §4.3.6.7 with the
  conservative u = 0.9, x = D/T of §4.3.6.8), section classification
  Table 11 (ε = √(275/p_y)), deflection Table 8 (§2.5.1).
  BS 5950-1 was withdrawn in the UK in 2010 (superseded by BS EN 1993)
  but remains the working steel code in Nigerian practice, as BS 8110
  remains the working concrete code.
* **EC3** (BS EN 1993-1-1:2005) — bending §6.2.5, shear §6.2.6,
  moment–shear interaction §6.2.8, lateral-torsional buckling §6.3.2.3
  (rolled sections, special case) with the UK National Annex values
  (λ_LT,0 = 0.4, β = 0.75, buckling curves of Table NA.1) and the
  §6.3.2.3 f-factor (k_c = 0.94 for a simply supported beam under UDL).
  M_cr by NCCI SN003a-EN-EU for a doubly symmetric section, load at
  the top flange (z_g = +D/2). Section classification Table 5.2
  (ε = √(235/f_y)). Shear buckling (h_w/t_w > 72ε/η) is EN 1993-1-5
  and fails honestly instead.
* **AISC 360** — flexure Ch. F (F2 lateral-torsional buckling with C_b
  from Eq. F1-1, F3 flange local buckling), shear Ch. G §G2.1 (no
  transverse stiffeners; C_v1 = 1.0, or the G2.1(b) formula when
  h/t_w > 2.24√(E/F_y)). Section classification Table B4.1b.
  A noncompact or slender web (F4/F5) fails honestly instead.
  Deflection limits are left to the applicable building code
  (Ch. L), so the limit is a project input here.

Out of scope (stated in the assumptions, never silently computed):
connections, combined axial load + bending, torsion, web openings,
cold-formed sections, fire design, shear buckling beyond the §4.2.3
d/t gate, and the effective section of a class 4 (BS 5950 / EC3) section. Column buckling is NOT
duplicated here — see ``struct.column_buckling``. The hogging region of
a continuous beam needs its own lateral restraint check at the supports
— the LTB check here uses the span moment diagram and the unrestrained
length the user supplies.

The design load w_Ed is the TOTAL design uniformly distributed load,
including the beam's own self-weight — the module does not add it,
because in design mode the section is part of the answer.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). A beam that cannot carry the demand is
reported honestly (failed checks, status ``anomaly``) rather than
fabricated. The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import (
    compute_load_buildup,
    length_to_mm,
    lookup_steel_section,
    moment_to_knm,
    steel_self_weight_kn_m,
    stress_to_mpa,
    udl_to_kn_m,
)
from ...core.validation import Checks
from ...core.assumption_impact import AssumptionImpactDeclaration, BoundarySpec
from ...schemas.structural.steel_beam import SteelBeamInput
from ._beam_plot import build_beam_plot

VERSION = "0.1.0"
_MM = "mm"
_MM2 = "mm²"
_MM3 = "mm³"
_MM4 = "mm⁴"
_MPA = "MPa"
_KNM = "kN·m"
_KN = "kN"
_E_DEFAULT = {"BS5950": 205000.0, "EC3": 210000.0, "AISC": 200000.0}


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
            (
                "BS 5950-1:2000 rolled I-section; plane sections remain plane"
                if model.code == "BS5950"
                else "BS EN 1993-1-1 rolled I-section; plane sections remain plane"
                if model.code == "EC3"
                else "AISC 360 rolled I-section; plane sections remain plane"
            ),
            "hot-rolled I-section beam under a uniformly distributed vertical load",
            "no connections, axial load, torsion, web openings or fire design",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.steel_beam",
            module_version=VERSION,
            formula_id="sb_moments",
            standard_citation=standard_citation,
        ),
    }


# Support conditions: (moment coefficient at midspan, at the support, shear
# coefficient) for a single span under a uniform load w. All are closed-form
# elastic results for the stated idealisation, not code coefficient tables.
_SUPPORT = {
    "simply_supported": (1.0 / 8.0, 0.0, 1.0 / 2.0),
    "one_end_continuous": (9.0 / 128.0, 1.0 / 8.0, 5.0 / 8.0),
    "both_ends_continuous": (1.0 / 24.0, 1.0 / 12.0, 1.0 / 2.0),
    "cantilever": (0.0, 1.0 / 2.0, 1.0),
}
_SUPPORT_LABEL = {
    "simply_supported": "simply supported",
    "one_end_continuous": "one end continuous (propped cantilever)",
    "both_ends_continuous": "both ends continuous (fixed–fixed)",
    "cantilever": "cantilever",
}
# Deflection coefficient k in δ = k·w·L⁴/(E·I): 5/384 (SS), 1/185 (propped
# cantilever, maximum at ≈0.4215L), 1/384 (fixed–fixed), 1/8 (cantilever).
_DEFL_K = {
    "simply_supported": 5.0 / 384.0,
    "one_end_continuous": 1.0 / 185.0,
    "both_ends_continuous": 1.0 / 384.0,
    "cantilever": 1.0 / 8.0,
}
# Absolute moments at the quarter points, midspan and the maximum, as
# fractions of w·L² — for the BS 5950 Table 18 m_LT factor and the AISC
# Eq. F1-1 C_b factor. Exact for the span's elastic moment diagram; when
# the unrestrained length L_b is shorter than the span, the factors are
# computed on the whole span, which is the conservative reading used here
# (the segment's own diagram would give a higher m_LT / lower C_b only
# where the moment falls away from midspan — see the limitation).
_M_Q = {
    "simply_supported": (3.0 / 32.0, 1.0 / 8.0, 3.0 / 32.0, 1.0 / 8.0),
    "one_end_continuous": (1.0 / 16.0, 1.0 / 16.0, 0.0, 1.0 / 8.0),
    "both_ends_continuous": (1.0 / 96.0, 1.0 / 24.0, 1.0 / 96.0, 1.0 / 12.0),
    "cantilever": (9.0 / 32.0, 1.0 / 8.0, 1.0 / 32.0, 1.0 / 2.0),
}


def _beam_plot(support, w, L_m, w_sls, E, Ix, delta):
    """Closed-form V(x)/M(x)/delta(x) diagram for this run's support
    condition under its uniform load. The fixing-moment signs follow the
    probe-verified convention (left wall +|M|, right wall −|M|); the
    deflection curves are the standard elastic ones, cross-checked
    against struct.beam_simply_supported in test_steel_beam.py. ``w_sls`` /
    ``Ix`` / ``delta`` are None in design mode (no section to deflect), so
    the diagram carries shear and moment only there."""
    if support == "simply_supported":
        def v_at(x, side):
            return w * L_m / 2.0 - w * x

        def m_at(x, side):
            return w * L_m * x / 2.0 - w * x * x / 2.0

        max_moment = {"x": round(L_m / 2.0, 4), "m": round(w * L_m ** 2 / 8.0, 3)}
        max_hogging = None
        x_defl = L_m / 2.0

        def d_at(x, side):
            xm, Lm = x * 1000.0, L_m * 1000.0
            return w_defl * xm * (Lm ** 3 - 2.0 * Lm * xm ** 2 + xm ** 3) / (24.0 * E * Ix)

        supports = [{"position": 0.0, "kind": "pin"}, {"position": L_m, "kind": "roller"}]
        reactions = [
            {"position": 0.0, "value": w * L_m / 2.0, "label": "R_A"},
            {"position": L_m, "value": w * L_m / 2.0, "label": "R_B"},
        ]
    elif support == "one_end_continuous":
        def v_at(x, side):
            return 3.0 * w * L_m / 8.0 - w * x

        def m_at(x, side):
            return 3.0 * w * L_m * x / 8.0 - w * x * x / 2.0

        max_moment = {"x": L_m, "m": round(-w * L_m ** 2 / 8.0, 3)}
        max_hogging = {"x": L_m, "m": round(-w * L_m ** 2 / 8.0, 3)}
        x_defl = L_m * (1.0 + math.sqrt(33.0)) / 16.0

        def d_at(x, side):
            xm, Lm = x * 1000.0, L_m * 1000.0
            return w_defl * xm * (Lm ** 3 - 3.0 * Lm * xm ** 2 + 2.0 * xm ** 3) / (48.0 * E * Ix)

        supports = [{"position": 0.0, "kind": "pin"}, {"position": L_m, "kind": "fixed"}]
        reactions = [
            {"position": 0.0, "value": 3.0 * w * L_m / 8.0, "label": "R_A"},
            {"position": L_m, "value": 5.0 * w * L_m / 8.0, "label": "R_B",
             "moment": -w * L_m ** 2 / 8.0},
        ]
    elif support == "both_ends_continuous":
        def v_at(x, side):
            return w * L_m / 2.0 - w * x

        def m_at(x, side):
            return -w * L_m ** 2 / 12.0 + w * L_m * x / 2.0 - w * x * x / 2.0

        max_moment = {"x": 0.0, "m": round(-w * L_m ** 2 / 12.0, 3)}
        max_hogging = {"x": 0.0, "m": round(-w * L_m ** 2 / 12.0, 3)}
        x_defl = L_m / 2.0

        def d_at(x, side):
            xm, Lm = x * 1000.0, L_m * 1000.0
            return w_defl * xm ** 2 * (Lm - xm) ** 2 / (24.0 * E * Ix)

        supports = [{"position": 0.0, "kind": "fixed"}, {"position": L_m, "kind": "fixed"}]
        reactions = [
            {"position": 0.0, "value": w * L_m / 2.0, "label": "R_A",
             "moment": w * L_m ** 2 / 12.0},
            {"position": L_m, "value": w * L_m / 2.0, "label": "R_B",
             "moment": -w * L_m ** 2 / 12.0},
        ]
    else:  # cantilever
        def v_at(x, side):
            return w * L_m - w * x

        def m_at(x, side):
            return -w * L_m ** 2 / 2.0 + w * L_m * x - w * x * x / 2.0

        max_moment = {"x": 0.0, "m": round(-w * L_m ** 2 / 2.0, 3)}
        max_hogging = {"x": 0.0, "m": round(-w * L_m ** 2 / 2.0, 3)}
        x_defl = L_m

        def d_at(x, side):
            xm, Lm = x * 1000.0, L_m * 1000.0
            return w_defl * xm ** 2 * (xm ** 2 - 4.0 * Lm * xm + 6.0 * Lm ** 2) / (24.0 * E * Ix)

        supports = [{"position": 0.0, "kind": "fixed"}]
        reactions = [
            {"position": 0.0, "value": w * L_m, "label": "R_A",
             "moment": w * L_m ** 2 / 2.0},
        ]
    has_defl = w_sls is not None and Ix is not None and delta is not None
    # The deflection curve is drawn under the SERVICE load w_SLS (the load
    # the headline delta is computed from), not the design load w_Ed —
    # the curve's peak must equal delta, not 1.5× it.
    if has_defl:
        w_defl = w_sls
    else:
        w_defl = w
    return build_beam_plot(
        length=L_m,
        supports=supports,
        point_loads=[],
        distributed_loads=[{"start": 0.0, "end": L_m, "w_start": w, "w_end": w}],
        reactions=reactions,
        v_at=v_at,
        m_at=m_at,
        d_at=d_at if has_defl else None,
        max_moment=max_moment,
        max_hogging=max_hogging,
        max_deflection={"x": round(x_defl, 4), "y": round(delta, 3)} if has_defl else None,
    )


def run(model: SteelBeamInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    code = model.code
    solve_for = model.solve_for
    support = model.support
    cite = standard_citation

    # H13 — the span, the loads, the direct moment and the steel strengths
    # in the units the exam gave them, converted explicitly to the
    # module's canonical mm / kN/m / kN·m / MPa.
    if model.length_unit == "m":
        L_mm, _L_note = length_to_mm(model.L, "m")
        Lb_mm, _Lb_note = length_to_mm(model.L_b, "m")
        model = model.model_copy(update={"L": L_mm, "L_b": Lb_mm})
        steps.append(_step(
            "Span in mm",
            r"L = L_{m} \times 1000, \quad L_b = L_{b,m} \times 1000",
            f"L = {_L_note}; L_b = {_Lb_note}",
            round(L_mm, 3), _MM, "unit-span-m-mm", cite,
            note="The exam drawing gives the span in metres; the calculation works in mm — the conversion is shown, not assumed.",
        ))
    if model.udl_unit == "N/m":
        conv = {}
        notes = []
        for f in ("w_Ed", "w_SLS"):
            v = getattr(model, f)
            if v is not None:
                v_knm, _note = udl_to_kn_m(v, "N/m")
                conv[f] = v_knm
                notes.append(f"{f} = {_note}")
        model = model.model_copy(update=conv)
        steps.append(_step(
            "Loads in kN/m",
            r"w = w_{N/m} / 1000",
            "; ".join(notes),
            round(next(iter(conv.values())), 3), "kN/m", "unit-udl-nm-knm", cite,
            note="The exam gives the loads in N/m; the calculation works in kN/m — the conversion is shown, not assumed.",
        ))
    if model.moment_unit == "N·m" and model.M_Ed is not None:
        M_knm, _note = moment_to_knm(model.M_Ed, "N·m")
        model = model.model_copy(update={"M_Ed": M_knm})
        steps.append(_step(
            "Design moment in kN·m",
            r"M_{Ed} = M_{Ed,N\cdot m} / 1000",
            f"M_Ed = {_note}",
            round(M_knm, 3), _KNM, "unit-moment-nm-knm", cite,
            note="The exam gives the moment in N·m; the calculation works in kN·m — the conversion is shown, not assumed.",
        ))
    if model.stress_unit == "kPa":
        fy_mpa, _fy_note = stress_to_mpa(model.fy, "kPa")
        conv = {"fy": fy_mpa}
        notes = [f"f_y = {_fy_note}"]
        if model.E is not None:
            E_mpa, _E_note = stress_to_mpa(model.E, "kPa")
            conv["E"] = E_mpa
            notes.append(f"E = {_E_note}")
        model = model.model_copy(update=conv)
        steps.append(_step(
            "Steel strengths in MPa",
            r"f_y = f_{y,kPa} / 1000, \quad E = E_{kPa} / 1000",
            "; ".join(notes),
            round(fy_mpa, 3), _MPA, "unit-strengths-kpa-mpa", cite,
            note="The exam gives the strengths in kPa; 1 MPa = 1000 kPa — the conversion is shown, not assumed.",
        ))

    L_mm = model.L
    L_m = L_mm / 1000.0
    L_b = model.L_b  # mm (schema defaults it to L)
    fy = model.fy
    E = model.E if model.E is not None else _E_DEFAULT[code]
    defl_limit = model.defl_limit
    restrained = model.restrained
    le_factor = model.LE_factor

    # ── Classroom givens → design values (H1–H5) ─────────────────────────────
    # Resolved first, so the worked steps run in classroom order: givens →
    # combine loads → design/check. A direct value still works exactly as
    # before — the derivations only run when the givens are given instead.
    section_props = None
    section_mass_kg_m = None
    if model.section is not None:
        section_props = lookup_steel_section(model.section)
        # The same 10% consistency checks the schema runs on hand-typed
        # properties — a published table must pass them too.
        ry_from_iy = (section_props["Iy"] / section_props["A"]) ** 0.5
        zx_from_ix = section_props["Ix"] / (section_props["D"] / 2.0)
        if section_props["Sx"] <= section_props["Zx"]:
            raise ValueError(f"the looked-up properties for {model.section!r} fail the S_x > Z_x check — the section table is inconsistent")
        if abs(ry_from_iy - section_props["ry"]) / section_props["ry"] > 0.10:
            raise ValueError(f"the looked-up properties for {model.section!r} fail the √(I_y/A) = r_y check — the section table is inconsistent")
        if abs(zx_from_ix - section_props["Zx"]) / section_props["Zx"] > 0.10:
            raise ValueError(f"the looked-up properties for {model.section!r} fail the I_x/(D/2) = Z_x check — the section table is inconsistent")
        section_mass_kg_m = section_props["mass_kg_m"]
        steps.append(_step(
            "Section properties from the designation",
            r"D,\ b_f,\ t_f,\ t_w,\ A,\ I_x,\ I_y,\ Z_x,\ S_x,\ r_y",
            f"{section_props['designation']} ({section_props['source']}):  "
            f"D = {section_props['D']:g} mm, b_f = {section_props['bf']:g} mm, "
            f"t_f = {section_props['tf']:g} mm, t_w = {section_props['tw']:g} mm, "
            f"A = {section_props['A']:.0f} mm², I_x = {section_props['Ix'] / 1e4:.0f} cm⁴, "
            f"I_y = {section_props['Iy'] / 1e4:.0f} cm⁴, Z_x = {section_props['Zx'] / 1000:.0f} cm³, "
            f"S_x = {section_props['Sx'] / 1000:.0f} cm³, r_y = {section_props['ry']:.1f} mm, "
            f"mass {section_mass_kg_m:g} kg/m",
            section_props["A"], _MM2, "steel_section_lookup", cite,
        ))
    w = model.w_Ed
    w_sls = model.w_SLS
    if model.load_buildup is not None:
        bu = model.load_buildup
        sw = bu.self_weight
        sw_label = bu.self_weight_label
        if sw is None:
            if section_mass_kg_m is not None:
                # H5 — the beam's own weight, from the looked-up section mass.
                sw = steel_self_weight_kn_m(section_mass_kg_m)
                sw_label = f"self-weight ({section_mass_kg_m:g} kg/m × 9.81/1000)"
            elif model.A is not None:
                # H5 — from the hand-typed area (steel 7850 kg/m³).
                mass = model.A * 7850.0 / 1.0e6
                sw = steel_self_weight_kn_m(mass)
                sw_label = f"self-weight (A = {model.A:g} mm² × 7850 kg/m³ = {mass:.2f} kg/m)"
            elif solve_for == "design":
                limitations.append(
                    "self-weight is NOT included in the load build-up — the section "
                    "is not known yet in design mode, so its weight could not be "
                    "derived; add the beam's own weight as a dead component "
                    "(e.g. 0.66 kN/m for a UB 457×191×67) or check the chosen "
                    "section afterwards"
                )
            else:
                limitations.append(
                    "self-weight is NOT included in the load build-up — no section "
                    "was given, so the beam's own weight could not be derived; add "
                    "it as a dead component or supply a section designation"
                )
        bu_out = compute_load_buildup(
            bu.components, code, "kN/m",
            self_weight=sw, self_weight_label=sw_label,
            effect="none", imposed_category=bu.imposed_category,
            citation=(
                "BS 5950-1:2000, Table 2 (§2.4.1.2)" if code == "BS5950"
                else "EN 1990:2002, §6.4.3.2 (Eq. 6.10)" if code == "EC3"
                else "ASCE/SEI 7-16, §2.3 (LRFD) / §2.4 (ASD)" if code == "AISC"
                else None
            ),
        )
        steps.extend(bu_out["steps"])
        w = bu_out["w_ed"]
        if w_sls is None:
            w_sls = bu_out["w_sls"]

    if L_b != L_mm:
        limitations.append(
            "the m_LT / C_b moment-distribution factors are computed on the whole "
            "span's elastic moment diagram — exact when the unrestrained length "
            "equals the span; with intermediate restraints (L_b < L) they are the "
            "whole-span reading, stated here rather than recomputed per segment"
        )

    # ── Moments and shear ─────────────────────────────────────────────────────
    c_span, c_sup, c_shear = _SUPPORT[support]
    if w is None:
        # H11 — the design moment given directly (design mode only): no load,
        # so no shear demand follows from it.
        m_ed = float(model.M_Ed)
        v_ed = None
        steps.append(_step(
            "Design moment M_Ed (given directly)",
            r"M_{Ed} = \text{given}",
            f"M_Ed = {m_ed:g} kN·m — the moment the question gives, used directly for S_req",
            round(m_ed, 3), _KNM, "sb_moment_direct", cite,
            note="No shear demand follows from a moment alone — the shear check needs the load; it happens in check mode with the picked section and the load.",
        ))
        limitations.append(
            "no shear demand V_Ed — only the design moment was given; the shear check happens in check mode with the picked section and the load"
        )
    else:
        m_span = w * L_m ** 2 * c_span    # kN·m (sagging, midspan)
        m_sup = w * L_m ** 2 * c_sup      # kN·m (hogging, support)
        m_ed = max(m_span, m_sup)
        v_ed = w * L_m * c_shear          # kN
        steps.append(_step(
            "Design moment and shear (elastic analysis, single span)",
            r"M = c\,w\,L^{2},\quad V = c_V\,w\,L",
            f"{_SUPPORT_LABEL[support]}, L = {L_m:g} m, w_Ed = {w:g} kN/m:  "
            f"M_span = {c_span:.4f}·{w:g}·{L_m:g}² = {m_span:.3f} {_KNM};  "
            f"M_sup = {c_sup:.4f}·{w:g}·{L_m:g}² = {m_sup:.3f} {_KNM};  "
            f"V_Ed = {c_shear:.3f}·{w:g}·{L_m:g} = {v_ed:.3f} {_KN}",
            round(m_ed, 3), _KNM, "sb_moments", cite,
            note=(f"the span moment governs (M_span = {m_span:.3f} ≥ M_sup = {m_sup:.3f} kN·m), so M_Ed = M_span"
                  if m_span >= m_sup else
                  f"the support moment governs (M_sup = {m_sup:.3f} > M_span = {m_span:.3f} kN·m), so M_Ed = M_sup"),
        ))

    # ── Required section (design mode, and the check-mode comparison) ─────────
    # S_req is the plastic modulus the demand needs at the cross-section
    # level: BS 5950 M_c = p_y·S; EC3 M_c,Rd = W_pl·f_y/γ_M0; AISC
    # φ_b·M_n with M_n = F_y·Z_x (compact, laterally supported). It does NOT
    # cover lateral-torsional buckling — the section picked from S_req must
    # still be re-run in check mode for LTB.
    if code == "BS5950":
        s_req = m_ed * 1.0e6 / fy
        s_req_expr = r"S_{req} = \dfrac{M_{Ed}}{p_y}"
        s_req_sub = f"S_req = {m_ed:.3f}·10⁶/{fy:g} = {s_req:.0f} {_MM3}"
    elif code == "EC3":
        s_req = m_ed * 1.0e6 * model.gamma_M0 / fy
        s_req_expr = r"S_{req} = \dfrac{M_{Ed}\,\gamma_{M0}}{f_y}"
        s_req_sub = f"S_req = {m_ed:.3f}·10⁶·{model.gamma_M0:g}/{fy:g} = {s_req:.0f} {_MM3}"
    else:  # AISC — the required plastic modulus Z_x
        s_req = m_ed * 1.0e6 / (0.90 * fy)
        s_req_expr = r"Z_{req} = \dfrac{M_{Ed}}{\phi_b\,F_y},\quad \phi_b = 0.90"
        s_req_sub = f"Z_req = {m_ed:.3f}·10⁶/(0.90·{fy:g}) = {s_req:.0f} {_MM3}"
    steps.append(_step(
        "Required plastic section modulus (cross-section level — LTB not included)",
        s_req_expr,
        s_req_sub,
        round(s_req, 0), _MM3, "sb_s_req", cite,
        note="S_req sizes the cross-section only. A section picked from S_req must be re-run in check mode — lateral-torsional buckling can still govern.",
    ))

    # I_req from the deflection limit δ = k·w_SLS·L⁴/(E·I) ≤ L/defl_limit.
    k_defl = _DEFL_K[support]
    if w_sls is not None:
        i_req = k_defl * w_sls * L_mm ** 3 * defl_limit / E
        steps.append(_step(
            "Required second moment of area (deflection)",
            r"I_{req} = \dfrac{k\,w_{SLS}\,L^{3}\,(\text{limit})}{E}",
            f"I_req = {k_defl:.5f}·{w_sls:g}·{L_mm:g}³·{defl_limit:g}/{E:g} = {i_req:.3e} {_MM4}",
            round(i_req, 0), _MM4, "sb_i_req", cite,
        ))
    else:
        i_req = 0.0
        limitations.append(
            "deflection not evaluated and I_req not computed — no serviceability "
            "load w_SLS supplied; supply w_SLS to enable the deflection check"
        )
        steps.append(_step(
            "Required second moment of area (deflection)",
            r"I_{req} = \dfrac{k\,w_{SLS}\,L^{3}\,(\text{limit})}{E}",
            "I_req not evaluated — no serviceability load w_SLS supplied",
            0.0, _MM4, "sb_i_req", cite,
        ))

    if solve_for == "design":
        # No section to check — the answers are S_req and I_req.
        results: list[dict] = [
            {"key": "M_Ed", "symbol": "M_{Ed}", "value": round(m_ed, 3), "unit": _KNM, "classification": "result"},
            *([{"key": "V_Ed", "symbol": "V_{Ed}", "value": round(v_ed, 3), "unit": _KN, "classification": "result"}] if v_ed is not None else []),
            {"key": "M_Rd", "symbol": "M_{Rd}", "value": 0.0, "unit": _KNM, "classification": "result"},
            {"key": "M_b_Rd", "symbol": "M_{b,Rd}", "value": 0.0, "unit": _KNM, "classification": "result"},
            {"key": "V_Rd", "symbol": "V_{Rd}", "value": 0.0, "unit": _KN, "classification": "result"},
            {"key": "S_req", "symbol": "S_{req}", "value": round(s_req, 0), "unit": _MM3, "classification": "result"},
            {"key": "I_req", "symbol": "I_{req}", "value": round(i_req, 0), "unit": _MM4, "classification": "result"},
            {"key": "delta", "symbol": r"\delta", "value": 0.0, "unit": _MM, "classification": "result"},
            {"key": "utilisation", "symbol": "U", "value": 0.0, "unit": "", "classification": "result"},
        ]
        parameters: list[dict] = [
            {"symbol": "code", "name": "Design code", "value": ("BS 5950-1" if code == "BS5950" else "BS EN 1993-1-1" if code == "EC3" else "AISC 360"), "unit": "", "role": "given"},
            {"symbol": "support", "name": "Support condition", "value": _SUPPORT_LABEL[support], "unit": "", "role": "given"},
            {"symbol": "L", "name": "Span", "value": f"{L_mm:g}", "unit": _MM, "role": "derived" if model.length_unit == "m" else "given"},
            *([{"symbol": "w_{Ed}", "name": "Total design load (incl. self-weight)", "value": f"{w:g}", "unit": "kN/m", "role": "derived" if model.udl_unit == "N/m" else "given"}] if w is not None else []),
            *([{"symbol": "M_{Ed}", "name": "Design moment (given directly)", "value": f"{m_ed:g}", "unit": _KNM, "role": "derived" if model.moment_unit == "N·m" else "given"}] if model.M_Ed is not None else []),
            {"symbol": "S_{req}", "name": "Required plastic section modulus", "value": f"{s_req:.0f}", "unit": _MM3, "role": "derived"},
            {"symbol": "I_{req}", "name": "Required second moment of area", "value": f"{i_req:.0f}", "unit": _MM4, "role": "derived"},
        ]
        assumptions = [
            "design mode: the section is sized from S_req (cross-section level) and I_req (deflection) — pick a section meeting both, then re-run in check mode for bending, shear and lateral-torsional buckling",
            ("the design load w_Ed is the total design load including the beam self-weight — the module adds it from the section mass when the component loads are given"
             if model.load_buildup is not None
             else "the design load w_Ed is the total design load including the beam self-weight — the module does not add it"),
        ]
        limitations.append(
            "design mode reports no capacities (M_Rd, M_b,Rd, V_Rd are 0) and no utilisation — they need a section; re-run in check mode with the picked section"
        )
        return {
            "status": "ok",
            "results": results,
            "parameters": parameters,
            "assumptions": assumptions,
            "limitations": limitations,
            "steps": steps,
            "plots": [_beam_plot(support, w, L_m, None, None, None, None)] if w is not None else [],
            "checks": checks.items,
            "provenance": provenance.build(
                inputs=model.model_dump(),
                module_key="struct.steel_beam",
                module_version=VERSION,
                formula_id="sb_s_req",
                standard_citation=standard_citation,
            ),
        }

    # ── Check mode: section geometry ──────────────────────────────────────────
    if section_props is not None:
        # H4 — the designation was looked up in the preamble.
        D = section_props["D"]
        bf = section_props["bf"]
        tf = section_props["tf"]
        tw = section_props["tw"]
        r_root = section_props["r"]
        A = section_props["A"]
        Ix = section_props["Ix"]
        Iy = section_props["Iy"]
        Zx = section_props["Zx"]
        Sx = section_props["Sx"]
        ry = section_props["ry"]
        J = section_props["J"]
        Cw = section_props["Cw"]
    else:
        D = model.D
        bf = model.bf
        tf = model.tf
        tw = model.tw
        r_root = model.r if model.r is not None else 0.0
        A = model.A
        Ix = model.Ix
        Iy = model.Iy
        Zx = model.Zx
        Sx = model.Sx
        ry = model.ry
        J = model.J
        Cw = model.Cw
    h_o = D - tf
    d_web = D - 2.0 * tf - 2.0 * r_root  # clear web depth between fillets
    # Torsion and warping constants when not supplied: J ≈ Σbt³/3 (slightly
    # conservative — it omits the fillets), C_w = I_y·h_o²/4 (exact for a
    # doubly symmetric I). Both are used for LTB only (EC3/AISC).
    if J is None:
        J = (2.0 * bf * tf ** 3 + d_web * tw ** 3) / 3.0
    if Cw is None:
        Cw = Iy * h_o ** 2 / 4.0
    if section_props is None and (model.J is None or model.Cw is None):
        limitations.append(
            "torsion constant J and/or warping constant C_w estimated, not "
            "supplied (J ≈ Σbt³/3, C_w = I_y·h_o²/4) — type the published "
            "values for the tightest LTB result"
        )

    m_rd = m_b_rd = v_rd = None
    sec_class = None
    class_label = None

    # ══ BS 5950-1:2000 ═══════════════════════════════════════════════════════
    if code == "BS5950":
        py = fy
        eps = math.sqrt(275.0 / py)
        b_fl = (bf - tw) / 2.0
        b_t = b_fl / tf
        d_t = d_web / tw
        fl_class = 1 if b_t <= 9.0 * eps else 2 if b_t <= 10.0 * eps else 3 if b_t <= 15.0 * eps else 4
        web_class = 1 if d_t <= 80.0 * eps else 2 if d_t <= 100.0 * eps else 3 if d_t <= 120.0 * eps else 4
        sec_class = max(fl_class, web_class)
        class_label = f"class {sec_class}"
        steps.append(_step(
            "Section classification (BS 5950-1 Table 11)",
            r"\varepsilon = \sqrt{\dfrac{275}{p_y}},\quad \dfrac{b}{T} \le 9/10/15\varepsilon,\quad \dfrac{d}{t} \le 80/100/120\varepsilon",
            f"ε = √(275/{py:g}) = {eps:.4f}; flange b/T = {b_fl:.1f}/{tf:g} = {b_t:.2f} (class {fl_class}); "
            f"web d/t = {d_web:.1f}/{tw:g} = {d_t:.2f} (class {web_class}) → section class {sec_class}",
            sec_class, None, "sb_bs5950_class", cite,
            note=(f"the flange governs the section class (class {fl_class} > web class {web_class})"
                  if fl_class > web_class else
                  f"the web governs the section class (class {web_class} > flange class {fl_class})"
                  if web_class > fl_class else
                  f"flange and web are both class {sec_class}, so neither governs alone"),
        ))
        checks.assert_true("section_class_ok", sec_class <= 3, f"section class {sec_class} must be 1–3 (class 4 needs effective properties, BS 5950 §3.6)")
        if sec_class == 4:
            limitations.append(
                "class 4 section — the effective section properties of BS 5950-1 §3.6 "
                "are outside this module; use a stockier section"
            )
            return _fail(model, steps, checks, limitations, cite)
        # Shear-buckling gate (BS 5950-1 §4.2.3/§4.4.5): d/t ≤ 70ε for a
        # rolled section, 62ε for a welded section (ε = √(275/p_y)). A web
        # past the gate needs the §4.4.5 shear-buckling check, which is
        # outside this module — it fails honestly instead.
        sb_mult = 70.0 if model.section_type == "rolled" else 62.0
        sb_limit = sb_mult * eps
        if d_t > sb_limit:
            limitations.append(
                f"web d/t = {d_t:.1f} exceeds {sb_limit:.1f} = {sb_mult:g}ε for a {model.section_type} section "
                "— shear buckling to BS 5950-1 §4.4.5 is outside this module; use a thicker web "
                "(BS 5950-1 §4.2.3/§4.4.5: d/t > 70ε rolled, 62ε welded, ε = √(275/p_y))"
            )
            checks.assert_true("shear_buckling_ok", False, f"web d/t = {d_t:.1f} must not exceed {sb_limit:.1f} ({sb_mult:g}ε, {model.section_type} section, BS 5950-1 §4.4.5)")
            return _fail(model, steps, checks, limitations, cite)
        checks.assert_true("shear_buckling_ok", True, f"web d/t = {d_t:.1f} ≤ {sb_limit:.1f} ({sb_mult:g}ε, {model.section_type} section) — no shear-buckling check needed (BS 5950-1 §4.2.3/§4.4.5)")

        # Shear (§4.2.3): P_v = 0.6·p_y·A_v, A_v = t·D for a rolled I.
        a_v = tw * D
        p_v = 0.6 * py * a_v / 1000.0  # kN
        steps.append(_step(
            "Shear capacity (BS 5950-1 §4.2.3)",
            r"P_v = 0.6\,p_y\,A_v,\quad A_v = t\,D",
            f"A_v = {tw:g}·{D:g} = {a_v:.0f} mm² → P_v = 0.6·{py:g}·{a_v:.0f}/10³ = {p_v:.1f} kN vs V_Ed = {v_ed:.1f} kN",
            round(p_v, 1), _KN, "sb_bs5950_shear", cite,
            note=(f"P_v = {p_v:.1f} kN ≥ V_Ed = {v_ed:.1f} kN, so shear is adequate"
                  if p_v >= v_ed else
                  f"P_v = {p_v:.1f} kN < V_Ed = {v_ed:.1f} kN, so shear FAILS — the web is too thin for this shear"),
        ))
        v_rd = p_v

        # Moment capacity (§4.2.5), with the high-shear reduction §4.2.5.3.
        cap_mult = 1.2 if support in ("simply_supported", "cantilever") else 1.5
        m_cap = cap_mult * py * Zx / 1.0e6
        if v_ed > 0.6 * p_v:
            rho_v = (2.0 * v_ed / p_v - 1.0) ** 2
            s_v = tw * D ** 2 / 4.0  # plastic modulus of the shear area
            if sec_class <= 2:
                m_c = py * (Sx - rho_v * s_v) / 1.0e6
                m_c_expr = r"M_c = p_y\,(S - \rho\,S_v),\quad \rho = \left(2\dfrac{F_v}{P_v} - 1\right)^{2}"
                m_c_sub = (f"high shear (V_Ed = {v_ed:.1f} > 0.6·P_v = {0.6 * p_v:.1f} kN): ρ = (2·{v_ed:.1f}/{p_v:.1f} − 1)² = {rho_v:.4f}; "
                           f"S_v = {tw:g}·{D:g}²/4 = {s_v:.0f} mm³ → M_c = {py:g}·({Sx:.0f} − {rho_v:.4f}·{s_v:.0f})/10⁶ = {m_c:.1f} kN·m")
            else:
                m_c = py * (Zx - rho_v * s_v / 1.5) / 1.0e6
                m_c_expr = r"M_c = p_y\,\left(Z - \dfrac{\rho\,S_v}{1.5}\right),\quad \rho = \left(2\dfrac{F_v}{P_v} - 1\right)^{2}"
                m_c_sub = (f"high shear (V_Ed = {v_ed:.1f} > 0.6·P_v = {0.6 * p_v:.1f} kN): ρ = (2·{v_ed:.1f}/{p_v:.1f} − 1)² = {rho_v:.4f}; "
                           f"S_v = {tw:g}·{D:g}²/4 = {s_v:.0f} mm³ → M_c = {py:g}·({Zx:.0f} − {rho_v:.4f}·{s_v:.0f}/1.5)/10⁶ = {m_c:.1f} kN·m")
        else:
            if sec_class <= 2:
                m_c = py * Sx / 1.0e6
                m_c_expr = r"M_c = p_y\,S"
                m_c_sub = f"low shear (V_Ed = {v_ed:.1f} ≤ 0.6·P_v = {0.6 * p_v:.1f} kN): M_c = {py:g}·{Sx:.0f}/10⁶ = {m_c:.1f} kN·m"
            else:
                m_c = py * Zx / 1.0e6
                m_c_expr = r"M_c = p_y\,Z"
                m_c_sub = f"class 3 (conservative M_c = p_y·Z, not the §3.5.6.2 S_eff); low shear: M_c = {py:g}·{Zx:.0f}/10⁶ = {m_c:.1f} kN·m"
        m_c_uncapped = m_c
        m_c = min(m_c, m_cap)
        steps.append(_step(
            "Moment capacity (BS 5950-1 §4.2.5)",
            m_c_expr,
            m_c_sub + f"; capped at {cap_mult:g}·p_y·Z = {m_cap:.1f} kN·m",
            round(m_c, 1), _KNM, "sb_bs5950_mc", cite,
            note=(f"the {cap_mult:g}·p_y·Z cap governs: M_c uncapped = {m_c_uncapped:.1f} > cap {m_cap:.1f} kN·m, so M_c = {m_c:.1f} kN·m"
                  if m_c_uncapped > m_cap else
                  f"the cap does not bite: M_c = {m_c_uncapped:.1f} ≤ cap {m_cap:.1f} kN·m, so the calculated capacity stands"),
        ))
        m_rd = m_c

        # Lateral-torsional buckling (§4.3.6).
        if restrained:
            m_b_rd = m_c
            steps.append(_step(
                "Lateral-torsional buckling — restrained (BS 5950-1 §4.2.2/§4.3.6.1)",
                r"M_b = M_c",
                "compression flange fully restrained — no LTB check; M_b = M_c = "
                f"{m_c:.1f} kN·m",
                round(m_b_rd, 1), _KNM, "sb_bs5950_ltb", cite,
            ))
        else:
            l_e = le_factor * L_b
            lam = l_e / ry
            x_tors = D / tf
            v_ltb = 1.0 / (1.0 + 0.05 * (lam / x_tors) ** 2) ** 0.25
            beta_w = 1.0 if sec_class <= 2 else Zx / Sx
            lam_lt = 0.9 * v_ltb * lam * math.sqrt(beta_w)
            lam_l0 = 0.4 * math.sqrt(math.pi ** 2 * E / py)
            if lam_lt <= lam_l0:
                p_b = py
                p_b_sub = f"λ_LT = {lam_lt:.1f} ≤ λ_L0 = {lam_l0:.1f} → p_b = p_y = {py:g} MPa (no Perry–Robertson reduction — the beam is stocky enough in LTB)"
            else:
                p_e = math.pi ** 2 * E / lam_lt ** 2
                eta_lt = 7.0 * (lam_lt - lam_l0) / 1000.0
                phi_lt = (py + (eta_lt + 1.0) * p_e) / 2.0
                p_b = p_e * py / (phi_lt + math.sqrt(phi_lt ** 2 - p_e * py))
                p_b_sub = (f"λ_LT = {lam_lt:.1f} > λ_L0 = {lam_l0:.1f}, so the Perry–Robertson reduction applies: "
                           f"p_E = π²·{E:g}/{lam_lt:.1f}² = {p_e:.1f} MPa; η_LT = 7.0·({lam_lt:.1f} − {lam_l0:.1f})/1000 = {eta_lt:.4f}; "
                           f"φ_LT = ({py:g} + (1 + {eta_lt:.4f})·{p_e:.1f})/2 = {phi_lt:.1f} → "
                           f"p_b = {p_e:.1f}·{py:g}/({phi_lt:.1f} + √({phi_lt:.1f}² − {p_e:.1f}·{py:g})) = {p_b:.1f} MPa")
            m_b = p_b * (Sx if sec_class <= 2 else Zx) / 1.0e6
            if support == "cantilever":
                m_lt = 1.00
                m_lt_sub = "cantilever without intermediate restraint: m_LT = 1.00 (Table 18)"
            else:
                mq1, mq2, mq3, mqmax = _M_Q[support]
                m_lt_raw = 0.2 + (0.15 * mq1 + 0.5 * mq2 + 0.15 * mq3) / mqmax
                m_lt = max(0.44, m_lt_raw)
                m_lt_sub = (f"Table 18 general case: m_LT = 0.2 + (0.15·{mq1:.4f} + 0.5·{mq2:.4f} + 0.15·{mq3:.4f})/{mqmax:.4f} "
                            f"= {m_lt_raw:.3f}" + (f" < 0.44, so the 0.44 floor bites — m_LT = 0.44" if m_lt_raw < 0.44 else
                                                  f" ≥ 0.44, so the 0.44 floor does not bite — m_LT = {m_lt:.3f}"))
            m_b_rd = m_b / m_lt
            steps.append(_step(
                "Lateral-torsional buckling (BS 5950-1 §4.3.6, Annex B.2.1)",
                r"\lambda_{LT} = u\,v\,\lambda\sqrt{\beta_w},\quad p_b = \dfrac{p_E\,p_y}{\phi_{LT} + \sqrt{\phi_{LT}^{2} - p_E\,p_y}},\quad M_b = \dfrac{p_b\,S_x}{m_{LT}}",
                f"L_E = {le_factor:g}·{L_b:g} = {l_e:.0f} mm; λ = {l_e:.0f}/{ry:g} = {lam:.2f}; x = D/T = {D:g}/{tf:g} = {x_tors:.2f}; "
                f"v = [1 + 0.05·({lam:.2f}/{x_tors:.2f})²]^(−1/4) = {v_ltb:.4f}; β_w = {beta_w:.4f} → λ_LT = 0.9·{v_ltb:.4f}·{lam:.2f}·√{beta_w:.4f} = {lam_lt:.1f}. "
                f"{p_b_sub}. M_b = {p_b:.1f}·{Sx if sec_class <= 2 else Zx:.0f}/10⁶ = {m_b:.1f} kN·m. {m_lt_sub} → M_b/m_LT = {m_b:.1f}/{m_lt:.3f} = {m_b_rd:.1f} kN·m",
                round(m_b_rd, 1), _KNM, "sb_bs5950_ltb", cite,
            ))

    # ══ EC3 (BS EN 1993-1-1:2005) ═════════════════════════════════════════════
    elif code == "EC3":
        eps = math.sqrt(235.0 / fy)
        c_fl = (bf - tw - 2.0 * r_root) / 2.0
        c_web = d_web
        c_fl_t = c_fl / tf
        c_web_t = c_web / tw
        fl_class = 1 if c_fl_t <= 9.0 * eps else 2 if c_fl_t <= 10.0 * eps else 3 if c_fl_t <= 14.0 * eps else 4
        web_class = 1 if c_web_t <= 72.0 * eps else 2 if c_web_t <= 83.0 * eps else 3 if c_web_t <= 124.0 * eps else 4
        sec_class = max(fl_class, web_class)
        class_label = f"class {sec_class}"
        steps.append(_step(
            "Section classification (EC3 Table 5.2)",
            r"\varepsilon = \sqrt{\dfrac{235}{f_y}},\quad \dfrac{c}{t_f} \le 9/10/14\varepsilon,\quad \dfrac{c}{t_w} \le 72/83/124\varepsilon",
            f"ε = √(235/{fy:g}) = {eps:.4f}; flange c/t_f = {c_fl:.1f}/{tf:g} = {c_fl_t:.2f} (class {fl_class}); "
            f"web c/t_w = {c_web:.1f}/{tw:g} = {c_web_t:.2f} (class {web_class}) → section class {sec_class}",
            sec_class, None, "sb_ec3_class", cite,
            note=(f"the flange governs the section class (class {fl_class} > web class {web_class})"
                  if fl_class > web_class else
                  f"the web governs the section class (class {web_class} > flange class {fl_class})"
                  if web_class > fl_class else
                  f"flange and web are both class {sec_class}, so neither governs alone"),
        ))
        checks.assert_true("section_class_ok", sec_class <= 3, f"section class {sec_class} must be 1–3 (class 4 needs the EN 1993-1-5 effective section)")
        if sec_class == 4:
            limitations.append(
                "class 4 section — the effective section of EN 1993-1-5 is "
                "outside this module; use a stockier section"
            )
            return _fail(model, steps, checks, limitations, cite)
        h_w = D - 2.0 * tf
        if h_w / tw > 72.0 * eps / 1.0:
            limitations.append(
                f"web h_w/t_w = {h_w / tw:.1f} exceeds 72ε/η = {72.0 * eps:.1f} (η = 1.0, UK NA) — "
                "shear buckling to EN 1993-1-5 is outside this module; use a thicker web"
            )
            checks.assert_true("shear_buckling_ok", False, f"web h_w/t_w = {h_w / tw:.1f} must not exceed 72ε/η = {72.0 * eps:.1f} (EN 1993-1-5)")
            return _fail(model, steps, checks, limitations, cite)

        # Bending (§6.2.5).
        w_y = Sx if sec_class <= 2 else Zx
        m_c_rd = w_y * fy / model.gamma_M0 / 1.0e6
        steps.append(_step(
            "Bending resistance (EC3 §6.2.5)",
            r"M_{c,Rd} = \dfrac{W_{pl}\,f_y}{\gamma_{M0}}\ \text{(class 1/2)},\quad M_{c,Rd} = \dfrac{W_{el,min}\,f_y}{\gamma_{M0}}\ \text{(class 3)}",
            f"{'W_pl' if sec_class <= 2 else 'W_el,min'} = {w_y:.0f} mm³ → M_c,Rd = {w_y:.0f}·{fy:g}/{model.gamma_M0:g}/10⁶ = {m_c_rd:.1f} kN·m",
            round(m_c_rd, 1), _KNM, "sb_ec3_mc", cite,
        ))

        # Shear (§6.2.6): A_v = A − 2·b·t_f + (t_w + 2r)·t_f, floored at η·h_w·t_w.
        a_v_raw = A - 2.0 * bf * tf + (tw + 2.0 * r_root) * tf
        a_v = max(a_v_raw, 1.0 * h_w * tw)  # η = 1.0 (UK National Annex)
        v_pl_rd = a_v * (fy / math.sqrt(3.0)) / model.gamma_M0 / 1000.0  # kN
        steps.append(_step(
            "Shear resistance (EC3 §6.2.6)",
            r"V_{pl,Rd} = \dfrac{A_v\,(f_y/\sqrt{3})}{\gamma_{M0}},\quad A_v = A - 2bt_f + (t_w + 2r)t_f \ge \eta\,h_w t_w",
            f"A_v = {A:.0f} − 2·{bf:g}·{tf:g} + ({tw:g} + 2·{r_root:g})·{tf:g} = {a_v:.0f} mm² (floor η·h_w·t_w = {h_w * tw:.0f} mm²) → "
            f"V_pl,Rd = {a_v:.0f}·({fy:g}/√3)/{model.gamma_M0:g}/10³ = {v_pl_rd:.1f} kN vs V_Ed = {v_ed:.1f} kN",
            round(v_pl_rd, 1), _KN, "sb_ec3_shear", cite,
            note=(
                (f"A_v from the formula ({a_v_raw:.0f} mm²) is above the η·h_w·t_w floor ({h_w * tw:.0f} mm²), so the floor does not bite; "
                 if a_v_raw >= h_w * tw else
                 f"A_v from the formula ({a_v_raw:.0f} mm²) is below the η·h_w·t_w floor ({h_w * tw:.0f} mm²), so the floor governs and A_v = {a_v:.0f} mm²; ")
                + f"h_w/t_w = {h_w / tw:.1f} ≤ 72ε/η = {72.0 * eps:.1f}, so no shear-buckling check to EN 1993-1-5 is needed; "
                + (f"V_pl,Rd = {v_pl_rd:.1f} kN ≥ V_Ed = {v_ed:.1f} kN, so shear is adequate"
                   if v_pl_rd >= v_ed else
                   f"V_pl,Rd = {v_pl_rd:.1f} kN < V_Ed = {v_ed:.1f} kN, so shear FAILS")
            ),
        ))
        v_rd = v_pl_rd

        # Moment–shear interaction (§6.2.8).
        shear_ratio = 1.0
        if v_ed > 0.5 * v_pl_rd:
            rho_v = (2.0 * v_ed / v_pl_rd - 1.0) ** 2
            a_w = h_w * tw
            m_c_red = (w_y - rho_v * a_w ** 2 / (4.0 * tw)) * fy / model.gamma_M0 / 1.0e6
            shear_ratio = m_c_red / m_c_rd
            steps.append(_step(
                "Moment–shear interaction (EC3 §6.2.8)",
                r"M_{y,V,Rd} = \left[W_{pl,y} - \dfrac{\rho\,A_w^{2}}{4\,t_w}\right]\dfrac{f_y}{\gamma_{M0}},\quad \rho = \left(2\dfrac{V_{Ed}}{V_{pl,Rd}} - 1\right)^{2}",
                f"high shear (V_Ed = {v_ed:.1f} > 0.5·V_pl,Rd = {0.5 * v_pl_rd:.1f} kN): ρ = (2·{v_ed:.1f}/{v_pl_rd:.1f} − 1)² = {rho_v:.4f}; "
                f"A_w = {h_w:.1f}·{tw:g} = {a_w:.0f} mm² → M_y,V,Rd = [{w_y:.0f} − {rho_v:.4f}·{a_w:.0f}²/(4·{tw:g})]·{fy:g}/{model.gamma_M0:g}/10⁶ = {m_c_red:.1f} kN·m",
                round(m_c_red, 1), _KNM, "sb_ec3_mc", cite,
                note="For a class 3 section the §6.2.8 expression is applied with W_el,min in place of W_pl,y — the conservative generalisation, stated here.",
            ))
            m_c_rd = m_c_red
        else:
            steps.append(_step(
                "Moment–shear interaction (EC3 §6.2.8)",
                r"M_{y,V,Rd} = M_{c,Rd}\ \text{when } V_{Ed} \le 0.5\,V_{pl,Rd}",
                f"low shear (V_Ed = {v_ed:.1f} ≤ 0.5·V_pl,Rd = {0.5 * v_pl_rd:.1f} kN): no reduction — M_c,Rd stands at {m_c_rd:.1f} kN·m",
                round(m_c_rd, 1), _KNM, "sb_ec3_mc", cite,
                note="§6.2.8 reduces the moment resistance only above half the shear resistance — below it the full M_c,Rd applies.",
            ))
        m_rd = m_c_rd

        # Lateral-torsional buckling (§6.3.2.3, rolled sections, special case).
        if restrained:
            m_b_rd = m_c_rd
            steps.append(_step(
                "Lateral-torsional buckling — restrained (EC3 §6.3.2.1)",
                r"M_{b,Rd} = M_{c,Rd}",
                "compression flange fully restrained — no LTB check; M_b,Rd = M_c,Rd = "
                f"{m_c_rd:.1f} kN·m",
                round(m_b_rd, 1), _KNM, "sb_ec3_ltb", cite,
            ))
        else:
            k_lat = le_factor
            k_w = le_factor
            c1, c2 = (1.13, 0.45) if support == "simply_supported" else (1.0, 0.45)
            z_g = D / 2.0  # load at the top flange (destabilising)
            g_mod = E / 2.6  # SN003a §2: G = 80770 N/mm² at E = 210000 N/mm²
            m_cr = (
                c1 * math.pi ** 2 * E * Iy / (k_lat * L_b) ** 2
                * (
                    math.sqrt(
                        (k_lat / k_w) ** 2 * Cw / Iy
                        + (k_lat * L_b) ** 2 * g_mod * J / (math.pi ** 2 * E * Iy)
                        + (c2 * z_g) ** 2
                    )
                    - c2 * z_g
                )
            ) / 1.0e6  # kN·m
            lam_lt = math.sqrt(w_y * fy / (m_cr * 1.0e6))
            h_b = D / bf
            alpha_lt = 0.34 if h_b <= 2.0 else 0.49 if h_b <= 3.1 else 0.76
            curve = "b" if h_b <= 2.0 else "c" if h_b <= 3.1 else "d"
            phi_lt = 0.5 * (1.0 + alpha_lt * (lam_lt - 0.4) + 0.75 * lam_lt ** 2)
            chi_lt_raw = 1.0 / (phi_lt + math.sqrt(phi_lt ** 2 - lam_lt ** 2))
            chi_lt = min(chi_lt_raw, 1.0)  # the 1/λ_LT² cap applies to χ_LT,mod below, not to χ_LT itself
            k_c = 0.94 if support == "simply_supported" else 1.0
            f_fac_raw = 1.0 - 0.5 * (1.0 - k_c) * (1.0 - 2.0 * (lam_lt - 0.8) ** 2)
            f_fac = min(f_fac_raw, 1.0)
            chi_mod_cands = {"χ_LT/f": chi_lt / f_fac, "1.0": 1.0, "1/λ_LT²": 1.0 / lam_lt ** 2}
            chi_mod = min(chi_mod_cands.values())
            chi_mod_gov = min(chi_mod_cands, key=chi_mod_cands.get)
            m_b_rd = chi_mod * w_y * fy / model.gamma_M1 / 1.0e6
            m_b_rd *= shear_ratio
            steps.append(_step(
                "Lateral-torsional buckling (EC3 §6.3.2.3, UK NA; M_cr by NCCI SN003a)",
                r"M_{cr} = C_1\dfrac{\pi^{2}EI_z}{(kL)^{2}}\left\{\sqrt{\left(\dfrac{k}{k_w}\right)^{2}\dfrac{I_w}{I_z} + \dfrac{(kL)^{2}GI_t}{\pi^{2}EI_z} + (C_2 z_g)^{2}} - C_2 z_g\right\},\quad \chi_{LT} = \dfrac{1}{\Phi_{LT} + \sqrt{\Phi_{LT}^{2} - \bar{\lambda}_{LT}^{2}}}",
                f"C₁ = {c1:g}, C₂ = {c2:g} (SN003a, {'simply supported UDL' if support == 'simply_supported' else 'conservative uniform-moment value'}); z_g = +D/2 = {z_g:.1f} mm (top-flange load); "
                f"G = E/2.6 = {g_mod:.0f} MPa; M_cr = {m_cr:.1f} kN·m. λ_LT = √({w_y:.0f}·{fy:g}/{m_cr:.1f}·10⁶) = {lam_lt:.4f}; "
                f"h/b = {h_b:.3f} → curve {curve} (UK NA Table NA.1, α_LT = {alpha_lt:g}); Φ_LT = {phi_lt:.5f} → χ_LT = {chi_lt:.5f}; "
                f"f = {f_fac:.5f} (k_c = {k_c:g}) → χ_LT,mod = {chi_mod:.5f} (capped at 1/λ_LT² = {1.0 / lam_lt ** 2:.5f}) → "
                f"M_b,Rd = {chi_mod:.5f}·{w_y:.0f}·{fy:g}/{model.gamma_M1:g}/10⁶ = {m_b_rd:.1f} kN·m"
                + (f" (× {shear_ratio:.4f} high-shear ratio — conservative)" if shear_ratio < 1.0 else ""),
                round(m_b_rd, 1), _KNM, "sb_ec3_ltb", cite,
                note=(
                    (f"χ_LT = {chi_lt_raw:.5f} is below the 1.0 cap, so the cap does not bite; "
                     if chi_lt_raw <= 1.0 else
                     f"χ_LT = {chi_lt_raw:.5f} exceeds 1.0, so the 1.0 cap bites and χ_LT = 1.0; ")
                    + (f"f = {f_fac_raw:.5f} is below 1.0, so the f cap does not bite; "
                       if f_fac_raw <= 1.0 else
                       f"f = {f_fac_raw:.5f} exceeds 1.0, so the f cap bites and f = 1.0; ")
                    + f"χ_LT,mod = min(χ_LT/f = {chi_mod_cands['χ_LT/f']:.5f}, 1.0, 1/λ_LT² = {chi_mod_cands['1/λ_LT²']:.5f}) — {chi_mod_gov} governs"
                ),
            ))

    # ══ AISC 360 ══════════════════════════════════════════════════════════════
    else:
        sqrt_e_fy = math.sqrt(E / fy)
        lam_f = bf / (2.0 * tf)
        lam_pf = 0.38 * sqrt_e_fy
        lam_rf = 1.0 * sqrt_e_fy
        lam_w = d_web / tw
        lam_pw = 3.76 * sqrt_e_fy
        lam_rw = 5.70 * sqrt_e_fy
        fl_class = "compact" if lam_f <= lam_pf else "noncompact" if lam_f <= lam_rf else "slender"
        web_class = "compact" if lam_w <= lam_pw else "noncompact" if lam_w <= lam_rw else "slender"
        sec_class = 1 if (fl_class == "compact" and web_class == "compact") else 2
        class_label = f"flange {fl_class}, web {web_class}"
        steps.append(_step(
            "Section classification (AISC 360 Table B4.1b)",
            r"\lambda_{pf} = 0.38\sqrt{E/F_y},\ \lambda_{rf} = 1.0\sqrt{E/F_y},\ \lambda_{pw} = 3.76\sqrt{E/F_y},\ \lambda_{rw} = 5.70\sqrt{E/F_y}",
            f"√(E/F_y) = {sqrt_e_fy:.3f}; flange λ_f = {bf:g}/(2·{tf:g}) = {lam_f:.3f} vs λ_pf = {lam_pf:.3f}, λ_rf = {lam_rf:.3f} → {fl_class}; "
            f"web λ_w = {d_web:.1f}/{tw:g} = {lam_w:.2f} vs λ_pw = {lam_pw:.2f}, λ_rw = {lam_rw:.2f} → {web_class}",
            0.0, None, "sb_aisc_class", cite,
            note=(f"flange and web are both compact, so the section is class 1 (compact)"
                  if sec_class == 1 else
                  f"the flange is {fl_class} (not compact), so the section is class 2"
                  if fl_class != "compact" else
                  f"the web is {web_class} (not compact), so the section is class 2"),
        ))
        checks.assert_true("section_class_ok", web_class == "compact",
                           f"web must be compact (F4 noncompact-web and F5 slender-web flexure are outside this module); web is {web_class}")
        if web_class != "compact":
            limitations.append(
                f"{web_class} web — AISC 360 Ch. F §F4 (noncompact web) / §F5 "
                "(slender web) flexure is outside this module; use a stockier web"
            )
            return _fail(model, steps, checks, limitations, cite)

        m_p = fy * Sx / 1.0e6
        m_y = fy * Zx / 1.0e6
        l_p = 1.76 * ry * sqrt_e_fy
        r_ts = math.sqrt(math.sqrt(Iy * Cw) / Zx)
        j_term = J / (Zx * h_o)  # J·c/(S_x·h_o), c = 1.0 doubly symmetric
        l_r = (
            1.95 * r_ts * E / (0.7 * fy)
            * math.sqrt(j_term + math.sqrt(j_term ** 2 + 6.76 * (0.7 * fy / E) ** 2))
        )
        mq1, mq2, mq3, mqmax = _M_Q[support]
        c_b_raw = 12.5 * mqmax / (2.5 * mqmax + 3.0 * mq1 + 4.0 * mq2 + 3.0 * mq3)
        c_b = min(c_b_raw, 3.0)
        if restrained:
            m_n_ltb = m_p
            ltb_sub = "compression flange fully restrained — no LTB check; M_n = M_p"
        elif L_b <= l_p:
            m_n_ltb = m_p
            ltb_sub = f"L_b = {L_b:g} mm ≤ L_p = {l_p:.1f} mm — full plastic moment (F2-1)"
        elif L_b <= l_r:
            m_n_ltb_raw = c_b * (m_p - (m_p - 0.7 * m_y) * (L_b - l_p) / (l_r - l_p))
            m_n_ltb = min(m_n_ltb_raw, m_p)
            ltb_sub = (f"L_p = {l_p:.1f} < L_b = {L_b:g} ≤ L_r = {l_r:.1f} mm — inelastic LTB (F2-2): "
                       f"M_n = {c_b:.3f}·[{m_p:.1f} − ({m_p:.1f} − 0.7·{m_y:.1f})·({L_b:g} − {l_p:.1f})/({l_r:.1f} − {l_p:.1f})] = {m_n_ltb_raw:.1f} kN·m"
                       + (f" > M_p = {m_p:.1f} kN·m, so the M_p cap governs and M_n,LTB = {m_n_ltb:.1f} kN·m" if m_n_ltb_raw > m_p else
                          f" ≤ M_p = {m_p:.1f} kN·m, so the M_p cap does not bite and M_n,LTB = {m_n_ltb:.1f} kN·m"))
        else:
            f_cr = (
                c_b * math.pi ** 2 * E / (L_b / r_ts) ** 2
                * math.sqrt(1.0 + 0.078 * j_term * (L_b / r_ts) ** 2)
            )
            m_n_ltb_raw = f_cr * Zx / 1.0e6
            m_n_ltb = min(m_n_ltb_raw, m_p)
            ltb_sub = (f"L_b = {L_b:g} > L_r = {l_r:.1f} mm — elastic LTB (F2-3): "
                       f"F_cr = {c_b:.3f}·π²·{E:g}/({L_b:g}/{r_ts:.2f})²·√(1 + 0.078·{j_term:.6f}·({L_b:g}/{r_ts:.2f})²) = {f_cr:.1f} MPa → "
                       f"M_n = {f_cr:.1f}·{Zx:.0f}/10⁶ = {m_n_ltb_raw:.1f} kN·m"
                       + (f" > M_p = {m_p:.1f} kN·m, so the M_p cap governs and M_n,LTB = {m_n_ltb:.1f} kN·m" if m_n_ltb_raw > m_p else
                          f" ≤ M_p = {m_p:.1f} kN·m, so the M_p cap does not bite and M_n,LTB = {m_n_ltb:.1f} kN·m"))
        # Flange local buckling (F3) — the lower of LTB (F2) and FLB (F3) governs.
        if fl_class == "compact":
            m_n_flb = m_p
            flb_sub = f"compact flange (λ_f = {lam_f:.3f} ≤ λ_pf = {lam_pf:.3f}) — no FLB reduction (F3 does not apply)"
        elif fl_class == "noncompact":
            m_n_flb = c_b * (m_p - (m_p - 0.7 * m_y) * (lam_f - lam_pf) / (lam_rf - lam_pf))
            m_n_flb = min(m_n_flb, m_p)
            flb_sub = (f"noncompact flange (F3-1): M_n = {c_b:.3f}·[{m_p:.1f} − ({m_p:.1f} − 0.7·{m_y:.1f})·({lam_f:.3f} − {lam_pf:.3f})/({lam_rf:.3f} − {lam_pf:.3f})] = {m_n_flb:.1f} kN·m")
        else:
            k_c_fl = min(max(4.0 / math.sqrt(lam_w), 0.35), 0.76)
            f_cr_fl = 0.9 * E * k_c_fl / lam_f ** 2
            m_n_flb = min(f_cr_fl * Zx / 1.0e6, m_p)
            flb_sub = (f"slender flange (F3-2): k_c = 4/√(h/t_w) = {k_c_fl:.3f} (0.35–0.76); "
                       f"F_cr = 0.9·{E:g}·{k_c_fl:.3f}/{lam_f:.3f}² = {f_cr_fl:.1f} MPa → M_n = {m_n_flb:.1f} kN·m")
        m_n = min(m_n_ltb, m_n_flb)
        steps.append(_step(
            "Flexural strength (AISC 360 Ch. F — F2 LTB, F3 flange local buckling)",
            r"M_p = F_y Z_x,\quad L_p = 1.76\,r_y\sqrt{E/F_y},\quad C_b = \dfrac{12.5 M_{max}}{2.5 M_{max} + 3 M_A + 4 M_B + 3 M_C}",
            f"M_p = {fy:g}·{Sx:.0f}/10⁶ = {m_p:.1f} kN·m; M_y = F_y·S_x = {m_y:.1f} kN·m (0.7·M_y = {0.7 * m_y:.1f} kN·m); "
            f"L_p = 1.76·{ry:g}·{sqrt_e_fy:.3f} = {l_p:.1f} mm; r_ts = {r_ts:.2f} mm; L_r = {l_r:.1f} mm; "
            f"C_b = {c_b:.3f}" + (f" (capped at 3.0 — the calculated {c_b_raw:.3f} exceeds it)" if c_b_raw > 3.0 else
                                 f" (below the 3.0 cap, so the cap does not bite)") + ". "
            f"{ltb_sub}. {flb_sub}. M_n = min(M_n,LTB, M_n,FLB) = {m_n:.1f} kN·m",
            round(m_n, 1), _KNM, "sb_aisc_ltb", cite,
            note=(f"lateral-torsional buckling governs: M_n,LTB = {m_n_ltb:.1f} ≤ M_n,FLB = {m_n_flb:.1f} kN·m"
                  if m_n_ltb <= m_n_flb else
                  f"flange local buckling governs: M_n,FLB = {m_n_flb:.1f} < M_n,LTB = {m_n_ltb:.1f} kN·m"),
        ))
        m_rd = 0.90 * m_n
        m_b_rd = 0.90 * m_n_ltb
        steps.append(_step(
            "Design flexural resistance (AISC 360 §F1, φ_b = 0.90)",
            r"\phi_b M_n,\quad \phi_b = 0.90",
            f"φ_b·M_n = 0.90·{m_n:.1f} = {m_rd:.1f} kN·m; LTB alone φ_b·M_n,LTB = 0.90·{m_n_ltb:.1f} = {m_b_rd:.1f} kN·m",
            round(m_rd, 1), _KNM, "sb_aisc_ltb", cite,
        ))

        # Shear (Ch. G §G2.1, no transverse stiffeners).
        a_w = D * tw
        h_t_w = lam_w
        if h_t_w <= 2.24 * sqrt_e_fy:
            c_v1 = 1.0
            c_v_sub = f"h/t_w = {h_t_w:.2f} ≤ 2.24·√(E/F_y) = {2.24 * sqrt_e_fy:.2f} → C_v1 = 1.0 (G2.1(a))"
        else:
            c_v1_raw = 1.10 * math.sqrt(5.34 * E / fy) / h_t_w
            c_v1 = min(c_v1_raw, 1.0)
            c_v_sub = (f"h/t_w = {h_t_w:.2f} > 2.24·√(E/F_y) = {2.24 * sqrt_e_fy:.2f} → C_v1 = 1.10·√(5.34·E/F_y)/(h/t_w) = {c_v1_raw:.4f}"
                       + (f" > 1.0, so the 1.0 cap bites and C_v1 = 1.0 (G2.1(b), k_v = 5.34, no stiffeners)" if c_v1_raw > 1.0 else
                          f" ≤ 1.0, so the 1.0 cap does not bite (G2.1(b), k_v = 5.34, no stiffeners)"))
        v_n = 0.6 * fy * a_w * c_v1 / 1000.0  # kN
        v_rd = 0.90 * v_n
        steps.append(_step(
            "Shear resistance (AISC 360 §G2.1)",
            r"V_n = 0.6\,F_y\,A_w\,C_{v1},\quad A_w = d\,t_w,\quad \phi_v = 0.90",
            f"A_w = {D:g}·{tw:g} = {a_w:.0f} mm²; {c_v_sub}; V_n = 0.6·{fy:g}·{a_w:.0f}·{c_v1:.4f}/10³ = {v_n:.1f} kN → "
            f"φ_v·V_n = 0.90·{v_n:.1f} = {v_rd:.1f} kN vs V_Ed = {v_ed:.1f} kN",
            round(v_rd, 1), _KN, "sb_aisc_shear", cite,
            note=(f"φ_v·V_n = {v_rd:.1f} kN ≥ V_Ed = {v_ed:.1f} kN, so shear is adequate"
                  if v_rd >= v_ed else
                  f"φ_v·V_n = {v_rd:.1f} kN < V_Ed = {v_ed:.1f} kN, so shear FAILS"),
        ))

    # ── Deflection ────────────────────────────────────────────────────────────
    delta = None
    delta_lim = L_mm / defl_limit
    if w_sls is not None:
        # w_SLS kN/m = N/mm; E MPa = N/mm²; I mm⁴ → δ mm.
        delta = k_defl * w_sls * L_mm ** 4 / (E * Ix)
        steps.append(_step(
            "Deflection",
            r"\delta = \dfrac{k\,w_{SLS}\,L^{4}}{E\,I_x} \le \dfrac{L}{\text{limit}}",
            f"δ = {k_defl:.5f}·{w_sls:g}·{L_mm:g}⁴/({E:g}·{Ix:.3e}) = {delta:.3f} mm vs L/{defl_limit:g} = {delta_lim:.2f} mm",
            round(delta, 3), _MM, "sb_deflection", cite,
            note=(f"δ = {delta:.3f} mm ≤ L/{defl_limit:g} = {delta_lim:.2f} mm, so deflection is adequate. "
                  "BS 5950 Table 8 suggests L/360 for beams carrying plaster or a brittle finish and L/200 otherwise; EC3 §7.2 and AISC Ch. L leave the limit to the National Annex / building code — the limit used here is the project input."
                  if delta <= delta_lim else
                  f"δ = {delta:.3f} mm > L/{defl_limit:g} = {delta_lim:.2f} mm, so deflection FAILS — the section is not stiff enough. "
                  "BS 5950 Table 8 suggests L/360 for beams carrying plaster or a brittle finish and L/200 otherwise; EC3 §7.2 and AISC Ch. L leave the limit to the National Annex / building code — the limit used here is the project input."),
        ))
        checks.assert_true("deflection_adequate", delta <= delta_lim,
                           f"deflection δ = {delta:.3f} mm must not exceed L/{defl_limit:g} = {delta_lim:.2f} mm")
    else:
        steps.append(_step(
            "Deflection — not evaluated",
            r"\delta = \dfrac{k\,w_{SLS}\,L^{4}}{E\,I_x}",
            "δ not evaluated — no serviceability load w_SLS supplied",
            0.0, _MM, "sb_deflection", cite,
        ))

    # ── Checks and governing utilisation ──────────────────────────────────────
    checks.assert_true("flexure_adequate", m_ed <= m_rd,
                       f"demand M_Ed = {m_ed:.3f} kN·m must not exceed M_Rd = {m_rd:.1f} kN·m")
    checks.assert_true("ltb_adequate", m_ed <= m_b_rd,
                       f"demand M_Ed = {m_ed:.3f} kN·m must not exceed M_b,Rd = {m_b_rd:.1f} kN·m")
    checks.assert_true("shear_adequate", v_ed <= v_rd,
                       f"demand V_Ed = {v_ed:.3f} kN must not exceed V_Rd = {v_rd:.1f} kN")
    utils = {
        "flexure": m_ed / m_rd if m_rd else 0.0,
        "lateral-torsional buckling": m_ed / m_b_rd if m_b_rd else 0.0,
        "shear": v_ed / v_rd if v_rd else 0.0,
    }
    if delta is not None:
        utils["deflection"] = delta / delta_lim
    utilisation = max(utils.values())
    gov_name = max(utils, key=utils.get)
    steps.append(_step(
        "Governing utilisation",
        r"U = \max\!\left(\dfrac{M_{Ed}}{M_{Rd}},\ \dfrac{M_{Ed}}{M_{b,Rd}},\ \dfrac{V_{Ed}}{V_{Rd}},\ \dfrac{\delta}{\delta_{lim}}\right)",
        ";  ".join(f"{k} {v:.3f}" for k, v in utils.items()) + f"  → governing: {gov_name} ({utilisation:.3f})",
        round(utilisation, 3), None, "sb_moments", cite,
    ))

    # ── Results, in output_keys order ─────────────────────────────────────────
    results: list[dict] = [
        {"key": "M_Ed", "symbol": "M_{Ed}", "value": round(m_ed, 3), "unit": _KNM, "classification": "result"},
        {"key": "V_Ed", "symbol": "V_{Ed}", "value": round(v_ed, 3), "unit": _KN, "classification": "result"},
        {"key": "M_Rd", "symbol": "M_{Rd}" if code != "AISC" else r"\phi_b M_n", "value": round(m_rd, 1), "unit": _KNM, "classification": "result"},
        {"key": "M_b_Rd", "symbol": "M_{b,Rd}", "value": round(m_b_rd, 1), "unit": _KNM, "classification": "result"},
        {"key": "V_Rd", "symbol": "V_{Rd}" if code != "AISC" else r"\phi_v V_n", "value": round(v_rd, 1), "unit": _KN, "classification": "result"},
        {"key": "S_req", "symbol": "S_{req}" if code != "AISC" else "Z_{req}", "value": round(s_req, 0), "unit": _MM3, "classification": "result"},
        {"key": "I_req", "symbol": "I_{req}", "value": round(i_req, 0), "unit": _MM4, "classification": "result"},
        {"key": "delta", "symbol": r"\delta", "value": round(delta, 3) if delta is not None else 0.0, "unit": _MM, "classification": "result"},
        {"key": "utilisation", "symbol": "U", "value": round(utilisation, 3), "unit": "", "classification": "result"},
    ]

    # ── Parameters (nomenclature) ─────────────────────────────────────────────
    parameters: list[dict] = [
        {"symbol": "code", "name": "Design code", "value": ("BS 5950-1" if code == "BS5950" else "BS EN 1993-1-1" if code == "EC3" else "AISC 360"), "unit": "", "role": "given"},
        {"symbol": "support", "name": "Support condition", "value": _SUPPORT_LABEL[support], "unit": "", "role": "given"},
        {"symbol": "L", "name": "Span", "value": f"{L_mm:g}", "unit": _MM, "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "L_b", "name": "Unrestrained length (LTB)", "value": f"{L_b:g}", "unit": _MM, "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "w_{Ed}", "name": "Total design load (incl. self-weight)", "value": f"{w:g}", "unit": "kN/m", "role": "derived" if model.udl_unit == "N/m" else "given"},
        {"symbol": "section", "name": "Section", "value": f"{D:g} × {bf:g} mm, t_f {tf:g}, t_w {tw:g} ({class_label})", "unit": "", "role": "given"},
        {"symbol": "S_x", "name": "Plastic section modulus", "value": f"{Sx:.0f}", "unit": _MM3, "role": "given"},
        {"symbol": "Z_x", "name": "Elastic section modulus", "value": f"{Zx:.0f}", "unit": _MM3, "role": "given"},
        {"symbol": "I_x", "name": "Second moment of area (major axis)", "value": f"{Ix:.0f}", "unit": _MM4, "role": "given"},
        {"symbol": "M_{Ed}", "name": "Design moment", "value": f"{m_ed:.3f}", "unit": _KNM, "role": "derived"},
        {"symbol": "V_{Ed}", "name": "Design shear", "value": f"{v_ed:.3f}", "unit": _KN, "role": "derived"},
        {"symbol": "M_{Rd}", "name": "Moment resistance", "value": f"{m_rd:.1f}", "unit": _KNM, "role": "derived"},
        {"symbol": "M_{b,Rd}", "name": "Lateral-torsional buckling resistance", "value": f"{m_b_rd:.1f}", "unit": _KNM, "role": "derived"},
        {"symbol": "V_{Rd}", "name": "Shear resistance", "value": f"{v_rd:.1f}", "unit": _KN, "role": "derived"},
        {"symbol": "U", "name": f"Governing utilisation ({gov_name})", "value": f"{utilisation:.3f}", "unit": "", "role": "derived"},
    ]

    assumptions = [
        "hot-rolled I-section beam under a uniformly distributed vertical load; moments and shear from elastic analysis of the stated single-span support condition",
        ("the design load w_Ed is the total design load including the beam self-weight — the module adds it from the section mass when the component loads are given"
         if model.load_buildup is not None
         else "the design load w_Ed is the total design load including the beam self-weight — the module does not add it"),
        ("BS 5950-1:2000 §4.2/§4.3.6; p_y is the Table 9 design strength for the section thickness, supplied as fy" if code == "BS5950"
         else "BS EN 1993-1-1 §§6.2/6.3.2 with the UK National Annex; M_cr by NCCI SN003a-EN-EU, load at the top flange" if code == "EC3"
         else "AISC 360 Ch. F/G; no transverse stiffeners (Ch. G §G2.1)"),
        ("section properties are the published BS 4-1 / Blueprints values for the stated designation"
         if section_props is not None
         else "section properties are the published values typed in by the user — no section database is used"),
        "the compression flange is taken as restrained only where the user says so (restrained); otherwise the full unrestrained length L_b is used for LTB",
    ]
    if code == "BS5950":
        assumptions.append("class 3 moment capacity uses the conservative M_c = p_y·Z (the §3.5.6.2 effective modulus S_eff is not computed)")
    if code == "EC3":
        assumptions.append("the high-shear reduction of §6.2.8 is applied to M_c,Rd and the same ratio to M_b,Rd (conservative — the code states the M_c,Rd reduction only)")
        assumptions.append("a class 3 web with class 1/2 flanges is treated as class 3 overall (no §5.5.2(11) effective-web refinement)")
    if code == "AISC":
        assumptions.append("S_req is the required plastic modulus Z_x at the cross-section level — a section picked from it must still be checked for LTB")
    limitations.extend([
        "connections, combined axial load + bending, torsion, web openings, cold-formed sections and fire design are outside this module",
        "shear buckling (BS 5950-1 §4.4.5, EN 1993-1-5, AISC Ch. G beyond §G2.1) is outside this module — a web slender enough to need it fails honestly instead",
        "the hogging region of a continuous beam needs its own lateral restraint check at the supports — the LTB check here uses the span moment diagram and the unrestrained length supplied",
    ])

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [_beam_plot(support, w, L_m, w_sls, E, Ix, delta)],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.steel_beam",
            module_version=VERSION,
            formula_id="sb_moments",
            standard_citation=standard_citation,
        ),
    }


# ── Assumption-impact declarations (core/assumption_impact.py) ───────────────
# The stated design load w_Ed is the total load including self-weight — the
# module does not add it. Growing w_Ed relaxes that assumption: it asks how
# much uncounted load the beam tolerates before lateral-torsional buckling
# governs (ltb_adequate flips; in the golden section LTB governs at a
# utilisation of 0.807 against 0.334 for flexure, so it flips first). Check
# mode only: in design mode the section is sized from the load, so no fixed
# member exists to test. Verified live (BS 5950, UB 457x191x67, L 6000 mm,
# w_Ed 30 kN/m): LTB boundary w_Ed ≈ 37.2 kN/m (+24.0%). The other
# assumptions (elastic moments, published section properties, restraint as
# stated) have no computable relaxation.
ASSUMPTION_IMPACTS = (
    AssumptionImpactDeclaration(
        assumption="the design load w_Ed is the total design load including the beam self-weight — the module does not add it",
        check="ltb_adequate",
        boundaries=(
            BoundarySpec(
                label="lateral-torsional buckling boundary",
                param="w_Ed",
                direction="up",
                unit="kN/m",
                headline_key="M_Ed",
                headroom_phrase="the design load could rise {pct}% before lateral-torsional buckling governs",
            ),
        ),
        when={"solve_for": "check"},
        short="Design load includes self-weight",
        holds_template="M_Ed {actual} kN·m vs M_b,Rd {required} kN·m",
    ),
)

registry.register(
    registry.Module(
        key="struct.steel_beam",
        version=VERSION,
        domain="structural",
        schema=SteelBeamInput,
        fn=run,
        output_keys=["M_Ed", "V_Ed", "M_Rd", "M_b_Rd", "V_Rd", "S_req", "I_req", "delta", "utilisation"],
        assumption_impacts=ASSUMPTION_IMPACTS,
        formula_ids=[
            "sb_moments",
            "sb_s_req",
            "sb_i_req",
            "sb_bs5950_class",
            "sb_bs5950_shear",
            "sb_bs5950_mc",
            "sb_bs5950_ltb",
            "sb_ec3_class",
            "sb_ec3_mc",
            "sb_ec3_shear",
            "sb_ec3_ltb",
            "sb_aisc_class",
            "sb_aisc_ltb",
            "sb_aisc_shear",
            "sb_deflection",
            "load_buildup_gk",
            "load_buildup_qk",
            "load_buildup_uls",
            "load_buildup_sls",
            "steel_section_lookup",
        ],
    )
)
