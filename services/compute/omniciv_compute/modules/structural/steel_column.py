"""struct.steel_column — axial compression resistance of a steel column to
**BS 5950-1:2000 §4.7** (v0.1.0).

This is the gap ``struct.column_buckling`` leaves: that module already
covers the Euler load and the EC3 §6.3.1 / AISC 360 §E3 design
resistances for a single axis. This module covers the BS 5950 route —
the Perry–Robertson strut formula of Annex C (the formula Table 24
tabulates) — about BOTH axes, with the BS 5950 Table 11 section
classification alongside it.

Per axis (``x`` and ``y``):

    slenderness          λ   = L_e / r
    limiting slenderness λ_0 = 0.2·√(π²·E/p_y)
    Perry factor         η   = a·(λ − λ_0)/1000   (η = 0 where λ ≤ λ_0)
    Euler stress         p_E = π²·E/λ²
    Φ = (p_y + (1 + η)·p_E)/2
    compressive strength p_c = p_E·p_y / (Φ + √(Φ² − p_E·p_y))

with ``E = 205,000 N/mm²`` and Robertson constants ``a = 2.0, 3.5, 5.5,
8.0`` for strut curves ``a, b, c, d`` (Table 23). The governing axis is
the one with the smaller ``p_c``; the compression resistance is
``P_c = A_g·p_c`` (§4.7.4), for plastic, compact and semi-compact
sections. A slender flange is refused — a slender section needs an
effective area (§3.6), which this module does not compute.

Axial compression only — concentric load, no moment, no eccentricity.
Combined axial + bending (N–M interaction), lateral-torsional buckling
and the rolled-section catalogue are NOT in this module; the catalog
entry "steel-column" (full member design) stays planned for those.

BS 5950-1:2000 is withdrawn (superseded by BS EN 1993-1-1) but is
still the working code in parts of Nigerian practice — which is why
this module exists alongside the EC3/AISC column module rather than
replacing it. A column is checked to one code at a time; the two must
not be mixed.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every
number by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce
this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import force_to_kn, length_to_mm, lookup_steel_section, stress_to_mpa
from ...core.validation import Checks
from ...schemas.structural.steel_column import SteelColumnInput

VERSION = "0.1.0"
_MM = "mm"
_MM2 = "mm²"
_MPA = "MPa"
_KN = "kN"

# BS 5950-1 Annex C: Robertson constant a per strut curve.
_ROBERTSON_A: dict[str, float] = {"a": 2.0, "b": 3.5, "c": 5.5, "d": 8.0}

# BS 5950-1 Table 11: flange outstand b/T limits (× ε) for classes 1/2/3.
_FLANGE_LIMITS: dict[str, tuple[float, float, float]] = {
    "rolled": (9.0, 10.0, 15.0),
    "welded": (8.0, 9.0, 13.0),
}
# BS 5950-1 Table 11: web d/t limits (× ε), neutral axis at mid-depth.
_WEB_LIMITS = (80.0, 100.0, 120.0)
_CLASS_NAMES = ("plastic (class 1)", "compact (class 2)", "semi-compact (class 3)", "slender (class 4)")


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


def _classify(ratio: float, limits: tuple[float, float, float], eps: float) -> int:
    """Table 11 class index 0–3 (plastic … slender) for a ratio against
    the ε-scaled limits."""
    lim = [L * eps for L in limits]
    if ratio <= lim[0]:
        return 0
    if ratio <= lim[1]:
        return 1
    if ratio <= lim[2]:
        return 2
    return 3


def _class_note(ratio: float, limits: tuple[float, float, float], eps: float, cls: int) -> str:
    """Which Table 11 limit band the ratio falls in, stated with the comparison."""
    lim = [L * eps for L in limits]
    if cls == 0:
        return f"{ratio:.2f} ≤ {lim[0]:.2f} (the class-1 limit), so {_CLASS_NAMES[0]}"
    if cls == 1:
        return f"{lim[0]:.2f} < {ratio:.2f} ≤ {lim[1]:.2f} (the class-2 limit), so {_CLASS_NAMES[1]}"
    if cls == 2:
        return f"{lim[1]:.2f} < {ratio:.2f} ≤ {lim[2]:.2f} (the class-3 limit), so {_CLASS_NAMES[2]}"
    return f"{ratio:.2f} > {lim[2]:.2f} (the class-3 limit), so {_CLASS_NAMES[3]}"


def _fail(model, steps, checks, limitations, standard_citation):
    """Honest failure: no fabricated number. The reason is shown in the steps
    and stated as a limitation, with the checks accumulated so far preserved."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "axial compression only — concentric load, no moment, no eccentricity",
            "BS 5950-1:2000 §4.7.4 / Annex C Perry–Robertson strut curves; E = 205,000 N/mm²",
            "the strut curve for each axis is user-selected — confirm it against Table 23 for the section type and buckling axis",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.steel_column",
            module_version=VERSION,
            formula_id="bs5950_pc",
            standard_citation=standard_citation,
        ),
    }


def run(model: SteelColumnInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []
    cite = standard_citation

    # H13 — the effective lengths, the classification dimensions, the
    # material strengths and the applied load in the units the exam gave
    # them, converted explicitly to the module's canonical mm / MPa / kN.
    if model.length_unit == "m":
        conv = {}
        notes = []
        for f in ("L_ex", "L_ey", "b_outstand", "T", "web_d", "web_t"):
            v = getattr(model, f)
            if v is not None:
                v_mm, _note = length_to_mm(v, "m")
                conv[f] = v_mm
                notes.append(f"{f} = {_note}")
        model = model.model_copy(update=conv)
        steps.append(_step(
            "Lengths in mm",
            r"L_{ex}, L_{ey}, b, T, d, t \text{ in mm}",
            "; ".join(notes),
            round(conv["L_ex"], 3), _MM, "unit-lengths-m-mm", cite,
            note="The exam drawing gives the column in metres; the calculation works in mm — the conversion is shown, not assumed.",
        ))
    if model.stress_unit == "kPa":
        # Only values the user actually typed are in kPa — the schema
        # defaults (p_y 275, E 205000) are MPa and stay as they are.
        conv = {}
        notes = []
        if "py" in model.model_fields_set:
            py_mpa, _py_note = stress_to_mpa(model.py, "kPa")
            conv["py"] = py_mpa
            notes.append(f"p_y = {_py_note}")
        if "E" in model.model_fields_set:
            E_mpa, _E_note = stress_to_mpa(model.E, "kPa")
            conv["E"] = E_mpa
            notes.append(f"E = {_E_note}")
        if conv:
            model = model.model_copy(update=conv)
            steps.append(_step(
                "Material strengths in MPa",
                r"p_y = p_{y,kPa} / 1000, \quad E = E_{kPa} / 1000",
                "; ".join(notes),
                round(conv.get("py", model.py), 3), _MPA, "unit-strengths-kpa-mpa", cite,
                note="The exam gives the strengths in kPa; 1 MPa = 1000 kPa — the conversion is shown, not assumed.",
            ))
    if model.force_unit == "N" and model.axial_load is not None:
        Fc, _note = force_to_kn(model.axial_load, "N")
        model = model.model_copy(update={"axial_load": Fc})
        steps.append(_step(
            "Applied axial load in kN",
            r"F_c = F_{c,N} / 1000",
            f"F_c = {_note}",
            round(Fc, 3), _KN, "unit-load-n-kn", cite,
            note="The exam gives the load in newtons; the calculation works in kN — the conversion is shown, not assumed.",
        ))

    py = float(model.py)
    E = float(model.E)
    # ── H4 preamble: resolve the section properties from the designation ─────
    if model.section is not None:
        props = lookup_steel_section(model.section)
        Ag = props["A"]
        r_x = props["rx"]
        r_y = props["ry"]
        steps.append(_step(
            "Section properties from the designation",
            r"A_g,\ r_x,\ r_y\ \text{from the published section tables}",
            f"{props['designation']}: A_g = {Ag:g} mm², r_x = {r_x:g} mm, r_y = {r_y:g} mm",
            round(Ag, 1), _MM2, "section_lookup", cite,
        ))
        model = model.model_copy(update={"Ag": Ag, "r_x": r_x, "r_y": r_y})
    else:
        Ag = float(model.Ag)
        r_x = float(model.r_x)
        r_y = float(model.r_y)
    eps = math.sqrt(275.0 / py)

    steps.append(_step(
        "Design strength and ε",
        r"\varepsilon = \sqrt{\dfrac{275}{p_y}}",
        f"p_y = {py:g} MPa (BS 5950-1 Table 9, supplied) → ε = √(275/{py:g}) = {eps:.4f};  E = {E:g} MPa",
        round(eps, 4), None, "bs5950_eps", cite,
    ))

    # ── Section classification (Table 11), where dimensions are given ───────
    flange_class: int | None = None
    web_class: int | None = None
    if model.b_outstand is not None:
        b, T = float(model.b_outstand), float(model.T)
        ratio = b / T
        lims = _FLANGE_LIMITS[model.section_type]
        flange_class = _classify(ratio, lims, eps)
        steps.append(_step(
            "Flange classification (Table 11 — outstand of compression flange)",
            r"\dfrac{b}{T} \le 9\varepsilon\ /\ 10\varepsilon\ /\ 15\varepsilon\ \text{(rolled)}",
            f"b/T = {b:g}/{T:g} = {ratio:.2f};  limits ({model.section_type}) "
            f"{lims[0]:g}ε / {lims[1]:g}ε / {lims[2]:g}ε = {lims[0] * eps:.2f} / {lims[1] * eps:.2f} / {lims[2] * eps:.2f} "
            f"→ {_class_note(ratio, lims, eps, flange_class)}",
            round(ratio, 2), None, "bs5950_flange_class", cite,
        ))
        checks.assert_true(
            "flange_not_slender",
            flange_class < 3,
            f"flange b/T = {ratio:.2f} is {_CLASS_NAMES[flange_class]} — a slender flange needs an effective area (§3.6), which this module does not compute",
        )
        if flange_class == 3:
            limitations.append(
                f"flange is slender (b/T = {ratio:.2f} exceeds {lims[2]:g}ε = {lims[2] * eps:.2f}) — "
                "P_c = A_g·p_c applies only to plastic, compact and semi-compact sections (§4.7.4); "
                "a slender section needs an effective area (BS 5950-1 §3.6)"
            )
            return _fail(model, steps, checks, limitations, cite)
    if model.web_d is not None:
        d, t = float(model.web_d), float(model.web_t)
        ratio = d / t
        web_class = _classify(ratio, _WEB_LIMITS, eps)
        steps.append(_step(
            "Web classification (Table 11 — neutral axis at mid-depth)",
            r"\dfrac{d}{t} \le 80\varepsilon\ /\ 100\varepsilon\ /\ 120\varepsilon",
            f"d/t = {d:g}/{t:g} = {ratio:.2f};  limits 80ε / 100ε / 120ε = "
            f"{80 * eps:.2f} / {100 * eps:.2f} / {120 * eps:.2f} → {_class_note(ratio, _WEB_LIMITS, eps, web_class)} "
            "(bending case — see the limitation on the axial web check)",
            round(ratio, 2), None, "bs5950_web_class", cite,
        ))
        if web_class == 3:
            limitations.append(
                f"web is slender on the mid-depth (bending-case) row (d/t = {ratio:.2f} exceeds 120ε = {120 * eps:.2f}) — "
                "the web of a column under axial load is assessed on the Table 11 'generally' row "
                "with the stress ratios r_1 / r_2, which this module does not implement; confirm it before relying on P_c"
            )

    # ── Strut strength per axis (Annex C) ────────────────────────────────────
    lam0 = 0.2 * math.sqrt(math.pi * math.pi * E / py)
    steps.append(_step(
        "Limiting slenderness",
        r"\lambda_0 = 0.2\sqrt{\dfrac{\pi^2 E}{p_y}}",
        f"λ_0 = 0.2·√(π²·{E:g}/{py:g}) = {lam0:.2f}",
        round(lam0, 2), None, "bs5950_lambda0", cite,
    ))

    pc_by_axis: dict[str, float] = {}
    lam_by_axis: dict[str, float] = {}
    for axis, (L_e, r, curve) in (
        ("x", (float(model.L_ex), float(model.r_x), model.curve_x)),
        ("y", (float(model.L_ey), float(model.r_y), model.curve_y)),
    ):
        lam = L_e / r
        lam_by_axis[axis] = lam
        a = _ROBERTSON_A[curve]
        eta = a * (lam - lam0) / 1000.0 if lam > lam0 else 0.0
        # The η = 0 branch must be stated as a branch: printing the formula
        # with λ ≤ λ₀ would show false arithmetic (a negative η that is 0.0).
        eta_txt = (f"η = {a:g}·({lam:.2f}−{lam0:.2f})/1000 = {eta:.4f}" if lam > lam0 else
                   f"λ = {lam:.2f} ≤ λ₀ = {lam0:.2f}, so η = 0 (no Perry imperfection allowance)")
        pE = math.pi * math.pi * E / (lam * lam)
        phi = (py + (1.0 + eta) * pE) / 2.0
        pc = pE * py / (phi + math.sqrt(max(phi * phi - pE * py, 0.0)))
        pc_by_axis[axis] = pc
        steps.append(_step(
            f"Compressive strength about the {axis}–{axis} axis (Annex C, curve {curve})",
            r"\lambda = \dfrac{L_e}{r},\quad \eta = \dfrac{a(\lambda-\lambda_0)}{1000},\quad p_E = \dfrac{\pi^2 E}{\lambda^2},\quad \Phi = \dfrac{p_y + (1+\eta)p_E}{2},\quad p_c = \dfrac{p_E\,p_y}{\Phi + \sqrt{\Phi^2 - p_E p_y}}",
            f"λ_{axis} = {L_e:g}/{r:g} = {lam:.2f};  {eta_txt};  "
            f"p_E = π²·{E:g}/{lam:.2f}² = {pE:.1f} MPa;  Φ = ({py:g} + (1+{eta:.4f})·{pE:.1f})/2 = {phi:.1f} MPa;  "
            f"p_c = {pE:.1f}·{py:g}/({phi:.1f} + √({phi:.1f}² − {pE:.1f}·{py:g})) = {pc:.1f} MPa",
            round(pc, 1), _MPA, "bs5950_pc", cite,
        ))
        checks.assert_true(f"pc_positive_{axis}", pc > 0, f"p_c about the {axis}–{axis} axis must be positive")

    gov_axis = "x" if pc_by_axis["x"] <= pc_by_axis["y"] else "y"
    pc_gov = pc_by_axis[gov_axis]
    lam_gov = lam_by_axis[gov_axis]
    Pc = Ag * pc_gov / 1000.0  # N → kN
    gov_note = (f"p_c,x = {pc_by_axis['x']:.1f} MPa ≤ p_c,y = {pc_by_axis['y']:.1f} MPa, so the x–x axis governs"
                if gov_axis == "x" else
                f"p_c,y = {pc_by_axis['y']:.1f} MPa < p_c,x = {pc_by_axis['x']:.1f} MPa, so the y–y axis governs")
    steps.append(_step(
        "Compression resistance (§4.7.4)",
        r"P_c = A_g\,p_c",
        f"{gov_note} (p_c = {pc_gov:.1f} MPa, λ = {lam_gov:.2f}) → "
        f"P_c = {Ag:g}·{pc_gov:.1f}/1000 = {Pc:.1f} {_KN}",
        round(Pc, 1), _KN, "bs5950_Pc", cite,
    ))
    checks.non_negative("compression_resistance_positive", Pc, "P_c")

    # ── Utilisation (optional applied load) ──────────────────────────────────
    util = None
    if model.axial_load is not None:
        N = float(model.axial_load)
        util = N / Pc
        steps.append(_step(
            "Utilisation",
            r"\text{util} = \dfrac{F_c}{P_c}",
            f"util = {N:g}/{Pc:.1f} = {util:.3f} → {'OK (≤ 1)' if util <= 1.0 + 1e-9 else 'FAILS (> 1)'}",
            round(util, 3), None, "bs5950_utilisation", cite,
        ))
        checks.assert_true(
            "member_adequate",
            util <= 1.0 + 1e-9,
            f"utilisation {util:.3f} {'≤' if util <= 1.0 + 1e-9 else '>'} 1 — F_c = {N:g} kN vs P_c = {Pc:.1f} kN",
        )

    results: list[dict] = [
        {"key": "P_c", "symbol": "P_c", "value": round(Pc, 1), "unit": _KN, "classification": "result"},
        {"key": "p_c", "symbol": "p_c", "value": round(pc_gov, 1), "unit": _MPA, "classification": "result"},
        {"key": "lambda", "symbol": r"\lambda", "value": round(lam_gov, 2), "unit": "", "classification": "result"},
        {"key": "lambda_x", "symbol": r"\lambda_x", "value": round(lam_by_axis["x"], 2), "unit": "", "classification": "intermediate"},
        {"key": "lambda_y", "symbol": r"\lambda_y", "value": round(lam_by_axis["y"], 2), "unit": "", "classification": "intermediate"},
    ]
    if util is not None:
        results.append({"key": "utilisation", "symbol": "U", "value": round(util, 3), "unit": "", "classification": "result"})

    parameters: list[dict] = [
        {"symbol": "A_g", "name": "Gross cross-sectional area", "value": f"{Ag:g}", "unit": _MM2, "role": "given"},
        {"symbol": "r_x", "name": "Radius of gyration, major axis", "value": f"{float(model.r_x):g}", "unit": _MM, "role": "given"},
        {"symbol": "r_y", "name": "Radius of gyration, minor axis", "value": f"{float(model.r_y):g}", "unit": _MM, "role": "given"},
        {"symbol": "L_{ex}", "name": "Effective length, major axis", "value": f"{float(model.L_ex):g}", "unit": _MM, "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "L_{ey}", "name": "Effective length, minor axis", "value": f"{float(model.L_ey):g}", "unit": _MM, "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "p_y", "name": "Design strength", "value": f"{py:g}", "unit": _MPA, "role": "derived" if model.stress_unit == "kPa" else "given"},
        {"symbol": "E", "name": "Modulus of elasticity", "value": f"{E:g}", "unit": _MPA, "role": "derived" if model.stress_unit == "kPa" else "given"},
        {"symbol": r"\lambda_x", "name": "Slenderness, major axis", "value": f"{lam_by_axis['x']:.2f}", "unit": "", "role": "derived"},
        {"symbol": r"\lambda_y", "name": "Slenderness, minor axis", "value": f"{lam_by_axis['y']:.2f}", "unit": "", "role": "derived"},
        {"symbol": "p_c", "name": f"Compressive strength (governing, {gov_axis}–{gov_axis} axis, curve {model.curve_x if gov_axis == 'x' else model.curve_y})", "value": f"{pc_gov:.1f}", "unit": _MPA, "role": "derived"},
        {"symbol": "P_c", "name": "Compression resistance", "value": f"{Pc:.1f}", "unit": _KN, "role": "derived"},
    ]
    if flange_class is not None:
        parameters.append({"symbol": "flange", "name": "Flange class (Table 11)", "value": _CLASS_NAMES[flange_class], "unit": "", "role": "derived"})
    if web_class is not None:
        parameters.append({"symbol": "web", "name": "Web class, mid-depth row (Table 11, bending case)", "value": _CLASS_NAMES[web_class], "unit": "", "role": "derived"})
    if util is not None:
        parameters.append({"symbol": "U", "name": "Utilisation (F_c / P_c)", "value": f"{util:.3f}", "unit": "", "role": "derived"})

    assumptions = [
        "axial compression only — concentric load, no moment, no eccentricity",
        "BS 5950-1:2000 §4.7.4 / Annex C Perry–Robertson strut curves; E = 205,000 N/mm²",
        "the strut curve for each axis is user-selected — confirm it against Table 23 for the section type and buckling axis",
        "section properties (A_g, r_x, r_y) are taken from the section tables for the chosen profile — this module holds no section database",
    ]
    limitations.extend([
        "BS 5950-1:2000 is withdrawn (superseded by BS EN 1993-1-1) — it is implemented because it is still the working code in parts of Nigerian practice; check it against the edition that governs the project, and do not mix it with an EC3 or AISC check on the same column",
        "combined axial + bending (N–M interaction), lateral-torsional buckling and the rolled-section catalogue are outside this module — the catalog entry 'steel-column' (full member design) stays planned for those",
        "a column web under axial load is assessed on the Table 11 'generally' row with the stress ratios r_1 / r_2 — not implemented here; the web class reported is the mid-depth (bending-case) row",
    ])
    # ── Plot: the column elevation ────────────────────────────────────────────
    # Height is the governing effective length (the longer of L_ex, L_ey);
    # the 3D view draws the section as an I when flange/web dims are
    # supplied (bf = 2·b_outstand + web_t, D = web_d + 2·T — the section
    # outline the classification already uses) and as a nominal 200 mm
    # square prism without them. Either way the outline is a display aid:
    # P_c, λ and the governing axis are the run's own numbers.
    if model.b_outstand is not None and model.web_d is not None:
        bf = round(2.0 * float(model.b_outstand) + float(model.web_t), 1)
        depth = round(float(model.web_d) + 2.0 * float(model.T), 1)
        limitations.append(
            "the 3D view draws the section as an I with bf = 2·b_outstand + "
            "web_t and D = web_d + 2·T — the section outline is a display "
            "aid, not a result"
        )
    else:
        bf = depth = None
        limitations.append(
            "the 3D view draws a nominal 200 mm square prism — no flange or "
            "web dimensions were supplied, so the section outline is a "
            "display aid, not a result"
        )
    plot = {
        "kind": "steel_column",
        "height_mm": round(max(float(model.L_ex), float(model.L_ey)), 1),
        "L_ex": float(model.L_ex),
        "L_ey": float(model.L_ey),
        "lambda_x": round(lam_by_axis["x"], 2),
        "lambda_y": round(lam_by_axis["y"], 2),
        "governing_axis": gov_axis,
        "P_c": round(Pc, 1),
        "axial_load": float(model.axial_load) if model.axial_load is not None else None,
        "utilisation": round(util, 3) if util is not None else None,
        "bf": bf,
        "D": depth,
        "tf": float(model.T) if model.T is not None else None,
        "tw": float(model.web_t) if model.web_t is not None else None,
        "length_unit": "mm",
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
            module_key="struct.steel_column",
            module_version=VERSION,
            formula_id="bs5950_Pc",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.steel_column",
        version=VERSION,
        domain="structural",
        schema=SteelColumnInput,
        fn=run,
        output_keys=["P_c", "p_c", "lambda", "lambda_x", "lambda_y", "utilisation"],
        formula_ids=[
            "bs5950_eps",
            "bs5950_flange_class",
            "bs5950_web_class",
            "bs5950_lambda0",
            "bs5950_pc",
            "bs5950_Pc",
            "bs5950_utilisation",
        ],
    )
)
