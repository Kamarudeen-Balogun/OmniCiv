"""struct.steel_bolted_connection — shear and bearing resistance of a
bolted connection (one bolt group, single or double shear), for **any
of three design codes**.

Scope (v0.1.0): ``n_bolts`` bolts of diameter ``d`` in holes of
diameter ``d0``, in ``n_shear_planes`` shear planes, joining a plate of
thickness ``t`` and width ``b`` with ultimate strength ``fu``. Geometry:
end distance ``e1``, edge distance ``e2``, pitch ``p1``. The bolts are
read as two lines of two where ``n_bolts`` = 4 — two across the width
(gauge p2 = b − 2·e2), two rows at pitch p1 — the arrangement of the
steel-design course's worked joint (the tension lesson's section has two
holes across). ``member_resistance_kn`` (optional) is the connected
member's own design tension resistance — when supplied, the module adds
the "connection vs member" step and check.

Code
----
* **EC3** (BS EN 1993-1-8 §3.6, Table 3.4) — shear per bolt
  F_v,Rd = α_v·f_ub·A/γ_M2 (A = A_s with threads in the shear plane,
  gross shank area otherwise; α_v = 0.6 for grades 4.6/5.6/8.8, 0.5
  for 4.8/5.8/6.8/10.9); bearing per bolt F_b,Rd =
  k1·α_b·f_u·d·t/γ_M2 with k1 from the edge distance e2 and the gauge
  p2, α_b from the end distance e1 and the pitch p1. The group is n
  times the smaller per-bolt value (equal load sharing assumed).
* **BS 5950-1:2000** (§6.3) — shear per bolt P_s = p_s·A_s (Table 30;
  p_s is a typed input defaulting to 375 N/mm² for grade 8.8 with the
  threads in the shear plane); bearing per bolt P_bs =
  k_bs·d·t·p_bs ≤ 0.5·k_bs·e1·t·p_bs (§6.3.3.3, k_bs = 1.0 for standard
  clearance holes) with p_bs from Table 32 (460 N/mm² S275, 550 S355,
  670 S460).
* **AISC 360** (Ch. J, LRFD only) — shear per bolt per plane
  φR_n = 0.75·F_nv·A_b (J3.6, Table J3.2; A_b = πd²/4 nominal area);
  bearing / tearout R_n = min(1.2·L_c·t·F_u, 2.4·d·t·F_u), φ = 0.75
  (J3.10, deformation a design consideration), L_c the clear distance
  (end bolt e1 − d0/2, interior bolt p1 − d0, the smaller governs).

Out of scope (stated in the assumptions, never silently computed):
block shear tearing (EC3 §3.10.2 / BS 5950-1 §6.2.4), slip-critical /
preloaded (friction-grip) bolts (EC3 §3.9, BS 5950-1 §6.4), combined
shear + tension on a bolt (EC3 §3.6.3, AISC J3.7 — no tension load is
supplied), bolt tension capacity (EC3 §3.6.2), prying, and ASD (AISC
allowable-stress design — LRFD design strengths only). The plate is
checked for bearing only — its own tension resistance is the member's,
supplied as ``member_resistance_kn`` or computed by
``struct.steel_tension``.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). A joint whose bolts govern over its
member is reported honestly rather than hidden. The LLM must never
reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import force_to_kn, length_to_mm, stress_to_mpa, upstream_step
from ...core.validation import Checks
from ...schemas.structural.steel_bolted_connection import SteelBoltedConnectionInput

VERSION = "0.1.0"
_MM = "mm"
_MM2 = "mm²"
_MPA = "MPa"
_KN = "kN"

# AISC 360 Table J3.2 nominal shear stress F_nv (MPa) by bolt type and
# thread position: A325-N 54 ksi = 372, A325-X 68 ksi = 469,
# A490-N 68 ksi = 469, A490-X 84 ksi = 579.
_F_NV = {("A325", True): 372.0, ("A325", False): 469.0, ("A490", True): 469.0, ("A490", False): 579.0}
# EC3 Table 3.4 shear factor α_v by bolt grade.
_ALPHA_V = {"4.6": 0.6, "5.6": 0.6, "8.8": 0.6, "4.8": 0.5, "5.8": 0.5, "6.8": 0.5, "10.9": 0.5}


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
    """Render a number for a substituted line: fixed form, never scientific
    notation (``:g`` prints 20,000,000 as 2e+07). Trailing zeroes stripped.
    Negatives use the Unicode minus (−), as the hand examples do."""
    text = f"{float(v):f}"
    if "." in text:
        text = text.rstrip("0").rstrip(".")
    if text in ("", "-"):
        return "0"
    return text.replace("-", "−", 1) if text.startswith("-") else text


def _governing_term(pairs: list[tuple[str, float]]) -> str:
    """Name of the smallest (value, name) pair — the term that governs a
    min() — with its value, for the stated-conditions note."""
    name, value = min(pairs, key=lambda p: p[1])
    return f"{name} = {value:.4g}"


def _num4(v: float) -> str:
    """As _num, but rounded to 4 decimals first — for values carried into
    a later step (the group resistance), so the trace stays reproducible
    to the reported precision without a 6-decimal tail."""
    return _num(round(float(v), 4))


def run(model: SteelBoltedConnectionInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    code = model.code
    cite = standard_citation

    # H13 — the joint geometry, the steel strengths and the member
    # resistance in the units the exam gave them, converted explicitly to
    # the module's canonical mm / MPa / kN.
    if model.length_unit == "m":
        conv = {}
        notes = []
        for f in ("d", "d0", "t", "b", "e1", "e2", "p1"):
            v_mm, _note = length_to_mm(getattr(model, f), "m")
            conv[f] = v_mm
            notes.append(f"{f} = {_note}")
        model = model.model_copy(update=conv)
        steps.append(_step(
            "Joint geometry in mm",
            r"d, d_0, t, b, e_1, e_2, p_1 \text{ in mm}",
            "; ".join(notes),
            round(conv["d"], 3), _MM, "unit-geometry-m-mm", cite,
            note="The exam drawing gives the joint in metres; the calculation works in mm — the conversion is shown, not assumed.",
        ))
    if model.stress_unit == "kPa":
        conv = {}
        notes = []
        for f in ("f_ub", "fu", "plate_fy", "p_s"):
            v = getattr(model, f)
            if v is not None:
                v_mpa, _note = stress_to_mpa(v, "kPa")
                conv[f] = v_mpa
                notes.append(f"{f} = {_note}")
        model = model.model_copy(update=conv)
        steps.append(_step(
            "Steel strengths in MPa",
            r"f_{ub}, f_u, f_y, p_s \text{ in MPa}",
            "; ".join(notes),
            round(conv["fu"], 3), _MPA, "unit-strengths-kpa-mpa", cite,
            note="The exam gives the strengths in kPa; 1 MPa = 1000 kPa — the conversion is shown, not assumed.",
        ))
    if model.force_unit == "N" and model.member_resistance_kn is not None:
        m_rd, _note = force_to_kn(model.member_resistance_kn, "N")
        model = model.model_copy(update={"member_resistance_kn": m_rd})
        steps.append(_step(
            "Member resistance in kN",
            r"N_{t,Rd} = N_{t,Rd,N} / 1000",
            f"N_t,Rd = {_note}",
            round(m_rd, 3), _KN, "unit-member-n-kn", cite,
            note="The exam gives the member resistance in newtons; the calculation works in kN — the conversion is shown, not assumed.",
        ))

    n = model.n_bolts
    planes = model.n_shear_planes
    d = model.d
    d0 = model.d0
    t = model.t
    b = model.b
    e1 = model.e1
    e2 = model.e2
    p1 = model.p1
    fu = model.fu
    threads = model.threads_in_plane

    f_v = f_b = f_rd = None
    sym_v = sym_b = sym_g = None

    # ══ EC3 (BS EN 1993-1-8 §3.6, Table 3.4) ════════════════════════════════
    if code == "EC3":
        # ── Geometry minima (EN 1993-1-8 Table 3.3, §3.5; audit S17) ────
        # e1, e2 ≥ 1.2d0; p1 ≥ 2.2d0; p2 = b − 2·e2 ≥ 2.4d0. A joint below
        # a minimum is refused honestly — no capacity is computed, and the
        # refusal names the broken minimum, the supplied value and the clause.
        p2 = b - 2.0 * e2
        geo = [
            ("e1", e1, 1.2 * d0, "1.2d₀"),
            ("e2", e2, 1.2 * d0, "1.2d₀"),
            ("p1", p1, 2.2 * d0, "2.2d₀"),
            ("p2", p2, 2.4 * d0, "2.4d₀"),
        ]
        geo_fail = [f"{name} = {val:g} mm < {req:g} mm ({rule})" for name, val, req, rule in geo if val < req]
        geo_text = ";  ".join(
            f"{name} = {val:g} mm {'≥' if val >= req else '<'} {req:g} mm ({rule})" for name, val, req, rule in geo
        )
        steps.append(_step(
            "Bolt geometry — minimum distances (EN 1993-1-8 Table 3.3)",
            r"e_1,\,e_2 \ge 1.2d_0,\quad p_1 \ge 2.2d_0,\quad p_2 \ge 2.4d_0",
            geo_text + ("  →  all four minima met" if not geo_fail else f"  →  FAILS: {'; '.join(geo_fail)}"),
            round(p2, 1), _MM, "bolt-geometry", cite,
            note=("all four Table 3.3 minima are met, so the bearing formulae may be used — the maxima (e₁, e₂ ≤ 4t + 40 mm; p₁, p₂ limits) are not validated here"
                  if not geo_fail else
                  "a bolt below its Table 3.3 minimum tears out of the plate edge or crowds its neighbour — fix the joint geometry before any capacity can be trusted"),
        ))
        checks.assert_true(
            "bolt_geometry_minima", not geo_fail,
            ("all four Table 3.3 minima met: " + geo_text) if not geo_fail else
            ("Table 3.3 minimum broken: " + "; ".join(geo_fail) + " — increase the distance and re-run"),
        )
        if geo_fail:
            limitations.append(
                "bolt geometry below the EN 1993-1-8 Table 3.3 minima ("
                + "; ".join(geo_fail)
                + ") — the joint is refused: increase the end/edge distance or the spacing and re-run; "
                "no shear or bearing capacity is reported for a joint that cannot physically hold its bolts"
            )
            return {
                "status": "anomaly",
                "results": [],
                "parameters": [],
                "assumptions": [
                    "one bolt group, load shared equally between the bolts — true only for a compact, well-fitted joint",
                    "four bolts read as two lines of two (two across the plate width, two rows at pitch p1)",
                    "BS EN 1993-1-8 §3.6: shear and bearing per bolt, group resistance n times the smaller per-bolt value",
                ],
                "limitations": limitations,
                "steps": steps,
                "plots": [],
                "checks": checks.items,
                "provenance": provenance.build(
                    inputs=model.model_dump(),
                    module_key="struct.steel_bolted_connection",
                    module_version=VERSION,
                    formula_id="bolt-geometry",
                    standard_citation=standard_citation,
                ),
            }
        # Table 3.4: α_v follows the grade only with the threads in the
        # shear plane; through the unthreaded shank it is 0.6 for every grade.
        alpha_v = _ALPHA_V[model.bolt_grade] if threads else 0.6
        a_used = model.A_s if threads else math.pi * d ** 2 / 4.0
        a_label = "A_s" if threads else "A"
        f_v = planes * alpha_v * model.f_ub * a_used / model.gamma_M2 / 1000.0
        steps.append(_step(
            "Shear resistance per bolt",
            r"F_{v,Rd} = \frac{\alpha_v\,f_{ub}\,A_s}{\gamma_{M2}}" + (r"\ \times n_{planes}" if planes == 2 else ""),
            f"{'α_v = ' + _num(alpha_v) + f' (grade {model.bolt_grade}, threads in the shear plane)' if threads else 'α_v = 0.6, threads excluded — gross shank area'}: "
            f"{_num(planes) + ' × ' if planes == 2 else ''}{_num(alpha_v)} × {_num(model.f_ub)} × {_num(a_used)} ÷ {_num(model.gamma_M2)} = {_num(planes * alpha_v * model.f_ub * a_used / model.gamma_M2)} N = {_num(round(f_v, 1))} {_KN}",
            round(f_v, 1), _KN, "bolt-shear", cite,
            note=("One shear plane, threads in it — α_v = 0.6. A bolt in double shear would resist twice this." if threads else "One shear plane through the unthreaded shank — α_v = 0.6 and the gross shank area. A bolt in double shear would resist twice this.") if planes == 1 else ("Two shear planes, threads in them — the shear resistance doubles." if threads else "Two shear planes through the unthreaded shank — the shear resistance doubles."),
        ))
        # p2 is the gauge, derived from the plate width and edge distance
        # (computed at the top of the EC3 branch, for the geometry check).
        k1_end = min(2.8 * e2 / d0 - 1.7, 2.5)
        k1_inner = min(1.4 * p2 / d0 - 1.7, 2.5)
        k1 = min(k1_end, k1_inner)
        ab_end = min(e1 / (3.0 * d0), model.f_ub / fu, 1.0)
        ab_inner = min(p1 / (3.0 * d0) - 0.25, model.f_ub / fu, 1.0)
        ab = min(ab_end, ab_inner)
        f_b = k1 * ab * fu * d * t / model.gamma_M2 / 1000.0
        steps.append(_step(
            "Bearing resistance per bolt",
            r"F_{b,Rd} = \frac{k_1\,\alpha_b\,f_u\,d\,t}{\gamma_{M2}}",
            f"k₁ = min(2.8·{_num(e2)}/{_num(d0)} − 1.7, 1.4·{_num(p2)}/{_num(d0)} − 1.7, 2.5) = {_num(round(k1, 4))}; "
            f"α_b = min({_num(e1)}/(3·{_num(d0)}), {_num(p1)}/(3·{_num(d0)}) − 1/4, {_num(model.f_ub)}/{_num(fu)}, 1.0) = {_num(round(ab, 4))}; "
            f"F_b,Rd = {_num(round(k1, 4))} × {_num(round(ab, 4))} × {_num(fu)} × {_num(d)} × {_num(t)} ÷ {_num(model.gamma_M2)} = {_num(k1 * ab * fu * d * t / model.gamma_M2)} N = {_num(round(f_b, 1))} {_KN}",
            round(f_b, 1), _KN, "bolt-bearing", cite,
            note=(
                f"k₁: {_governing_term([('edge-distance term 2.8·e₂/d₀ − 1.7', 2.8 * e2 / d0 - 1.7), ('gauge term 1.4·p₂/d₀ − 1.7', 1.4 * p2 / d0 - 1.7), ('2.5 cap', 2.5)])} governs. "
                f"α_b: {_governing_term([('end-distance term e₁/(3d₀)', e1 / (3.0 * d0)), ('pitch term p₁/(3d₀) − 1/4', p1 / (3.0 * d0) - 0.25), ('strength ratio f_ub/f_u', model.f_ub / fu), ('1.0 cap', 1.0)])} governs. "
                "Bearing is the plate crushing against the bolt shank — it grows with plate thickness and bolt diameter."
            ),
        ))
        sym_v, sym_b, sym_g = "F_{v,Rd}", "F_{b,Rd}", "F_{Rd}"

    # ══ BS 5950-1:2000 (§6.3) ═══════════════════════════════════════════════
    elif code == "BS5950":
        p_s = model.p_s
        a_used = model.A_s if threads else math.pi * d ** 2 / 4.0
        f_v = planes * p_s * a_used / 1000.0
        steps.append(_step(
            "Shear capacity per bolt (BS 5950-1 Table 30)",
            r"P_s = p_s\,A_s" + (r"\ \times n_{planes}" if planes == 2 else ""),
            f"p_s = {_num(p_s)} N/mm² (Table 30, grade {model.bolt_grade}{', threads in the shear plane' if threads else ', threads excluded — gross shank area'}): "
            f"{_num(planes) + ' × ' if planes == 2 else ''}{_num(p_s)} × {_num(a_used)} ÷ 10³ = {_num(round(f_v, 1))} {_KN}",
            round(f_v, 1), _KN, "bolt-shear-bs5950", cite,
            note="One shear plane. A bolt in double shear would resist twice this." if planes == 1 else "Two shear planes — the shear capacity doubles.",
        ))
        # BS 5950-1 Table 32 bearing strength by grade (S460 → 670, not the
        # old 550 catch-all for every grade above S275).
        if model.plate_fy <= 275.0:
            p_bs, p_bs_grade = 460.0, "S275"
        elif model.plate_fy <= 355.0:
            p_bs, p_bs_grade = 550.0, "S355"
        else:
            p_bs, p_bs_grade = 670.0, "S460"
        k_bs = 1.0  # standard clearance holes
        p_bs_main = k_bs * d * t * p_bs / 1000.0
        p_bs_end = 0.5 * k_bs * e1 * t * p_bs / 1000.0
        f_b = min(p_bs_main, p_bs_end)
        steps.append(_step(
            "Bearing capacity per bolt (BS 5950-1 §6.3.3.3)",
            r"P_{bs} = k_{bs}\,d\,t\,p_{bs} \le 0.5\,k_{bs}\,e\,t\,p_{bs}",
            f"p_bs = {_num(p_bs)} N/mm² (Table 32, {p_bs_grade}); k_bs = 1.0 (standard holes): "
            f"P_bs = min({_num(d)} × {_num(t)} × {_num(p_bs)}, 0.5 × {_num(e1)} × {_num(t)} × {_num(p_bs)}) ÷ 10³ = min({_num(round(p_bs_main, 1))}, {_num(round(p_bs_end, 1))}) = {_num(round(f_b, 1))} {_KN}",
            round(f_b, 1), _KN, "bolt-bearing-bs5950", cite,
            note=(f"the end-distance (tear-out) term governs: 0.5·e·t·p_bs = {p_bs_end:.1f} kN < d·t·p_bs = {p_bs_main:.1f} kN — the end distance is short, so tear-out controls"
                  if p_bs_end <= p_bs_main else
                  f"the bearing term governs: d·t·p_bs = {p_bs_main:.1f} kN < 0.5·e·t·p_bs = {p_bs_end:.1f} kN — the end distance is long enough that tear-out does not bite"),
        ))
        sym_v, sym_b, sym_g = "P_s", "P_{bs}", "F_{Rd}"

    # ══ AISC 360 (Ch. J, LRFD) ══════════════════════════════════════════════
    else:
        f_nv = _F_NV[(model.bolt_type, threads)]
        a_b = math.pi * d ** 2 / 4.0
        f_v = planes * 0.75 * f_nv * a_b / 1000.0
        steps.append(_step(
            "Shear strength per bolt (AISC 360 §J3.6, Table J3.2)",
            r"\phi R_n = 0.75\,F_{nv}\,A_b" + (r"\ \times n_{planes}" if planes == 2 else ""),
            f"F_nv = {_num(f_nv)} MPa ({model.bolt_type}, {'threads in the shear plane' if threads else 'threads excluded'}, Table J3.2); A_b = π·{_num(d)}²/4 = {_num(round(a_b, 2))} mm²: "
            f"{_num(planes) + ' × ' if planes == 2 else ''}0.75 × {_num(f_nv)} × {_num(round(a_b, 2))} ÷ 10³ = {_num(round(f_v, 1))} {_KN}",
            round(f_v, 1), _KN, "bolt-shear-aisc", cite,
            note="φ = 0.75. One shear plane — a bolt in double shear would resist twice this." if planes == 1 else "φ = 0.75. Two shear planes — the shear strength doubles.",
        ))
        l_c_end = e1 - d0 / 2.0
        l_c_int = p1 - d0
        l_c = min(l_c_end, l_c_int)
        r_n_tear = 1.2 * l_c * t * fu / 1000.0
        r_n_bear = 2.4 * d * t * fu / 1000.0
        f_b = 0.75 * min(r_n_tear, r_n_bear)
        steps.append(_step(
            "Bearing / tearout strength per bolt (AISC 360 §J3.10)",
            r"R_n = \min(1.2\,L_c\,t\,F_u,\ 2.4\,d\,t\,F_u),\quad \phi = 0.75",
            f"L_c = min({_num(e1)} − {_num(d0)}/2, {_num(p1)} − {_num(d0)}) = min({_num(round(l_c_end, 1))}, {_num(round(l_c_int, 1))}) = {_num(round(l_c, 1))} mm; "
            f"R_n = min(1.2 × {_num(round(l_c, 1))} × {_num(t)} × {_num(fu)}, 2.4 × {_num(d)} × {_num(t)} × {_num(fu)}) ÷ 10³ = min({_num(round(r_n_tear, 2))}, {_num(round(r_n_bear, 2))}) = {_num(round(min(r_n_tear, r_n_bear), 2))} kN → "
            f"φR_n = 0.75 × {_num(round(min(r_n_tear, r_n_bear), 2))} = {_num(round(f_b, 1))} {_KN}",
            round(f_b, 1), _KN, "bolt-bearing-aisc", cite,
            note=(
                (f"L_c comes from the end distance (e₁ − d₀/2 = {l_c_end:.1f} mm < p₁ − d₀ = {l_c_int:.1f} mm); "
                 if l_c_end <= l_c_int else
                 f"L_c comes from the pitch (p₁ − d₀ = {l_c_int:.1f} mm < e₁ − d₀/2 = {l_c_end:.1f} mm); ")
                + (f"tearout governs: 1.2·L_c·t·F_u = {r_n_tear:.2f} kN < 2.4·d·t·F_u = {r_n_bear:.2f} kN — the plate rips out from the hole to the end before the hole wall crushes"
                   if r_n_tear <= r_n_bear else
                   f"bearing governs: 2.4·d·t·F_u = {r_n_bear:.2f} kN < 1.2·L_c·t·F_u = {r_n_tear:.2f} kN — the hole wall crushes before the plate tears out")
                + ". Deformation at the hole is a design consideration, so the bearing cap is 2.4·d·t·F_u, not 3.0."
            ),
        ))
        sym_v, sym_b, sym_g = r"\phi R_{n,v}", r"\phi R_{n,b}", "F_{Rd}"

    # ── Group resistance (all codes) ──────────────────────────────────────────
    per_bolt = min(f_v, f_b)
    shear_governs = f_v <= f_b
    f_rd = n * per_bolt
    steps.append(_step(
        f"Connection resistance ({n} bolts)",
        r"F_{Rd} = n\,\min(F_{v,Rd},\,F_{b,Rd})",
        f"{_num(n)} × min({_num4(f_v)}, {_num4(f_b)}) = {_num(n)} × {_num4(per_bolt)} = {_num4(f_rd)} {_KN} = {_num(round(f_rd, 1))} {_KN}",
        round(f_rd, 1), _KN, "bolt-group", cite,
        note=("Shear governs per bolt, so shear governs the group. The load is assumed shared equally — true only if the joint is compact and the bolts are fitted."
              if shear_governs else
              "Bearing governs per bolt, so bearing governs the group. The load is assumed shared equally — true only if the joint is compact and the bolts are fitted."),
    ))
    checks.assert_true(
        "shear_governs_bolt" if shear_governs else "bearing_governs_bolt", True,
        f"{sym_v} = {f_v:.1f} kN vs {sym_b} = {f_b:.1f} kN per bolt — "
        f"{'the bolt shears before the plate bears' if shear_governs else 'the plate bears before the bolt shears'}",
    )

    # ── Check against the member (only when its resistance is supplied) ──────
    if model.upstream is not None:
        # H6 — the member resistance carried forward from the tension run.
        up = model.upstream
        model = model.model_copy(update={"member_resistance_kn": float(up.value)})
        steps.append(upstream_step(up.module_key, up.output_key, float(up.value), "kN", up.label))
    member_rd = model.member_resistance_kn
    if member_rd is not None:
        conn_governs = f_rd < member_rd
        steps.append(_step(
            "Check against the member",
            r"F_{Rd} = " + _num(round(f_rd, 1)) + r"\ \text{kN} < N_{t,Rd} = " + _num(round(member_rd, 1)) + r"\ \text{kN}" if conn_governs else
            r"F_{Rd} = " + _num(round(f_rd, 1)) + r"\ \text{kN} \ge N_{t,Rd} = " + _num(round(member_rd, 1)) + r"\ \text{kN}",
            f"{_num(round(f_rd, 1))} {'<' if conn_governs else '≥'} {_num(round(member_rd, 1))} — "
            f"{'the connection governs the joint' if conn_governs else 'the member governs the joint'}",
            round(f_rd, 1), _KN, "connection-governs", cite,
            note=("The member could carry more, but the joint fails first. A chain is its weakest link — here the link is the bolts. More bolts, or double shear, would be needed to use the member fully."
                  if conn_governs else
                  "The joint is stronger than the member, so the member's resistance sets the capacity of the joint as a whole."),
        ))
        checks.assert_true(
            "connection_governs_joint" if conn_governs else "member_governs_joint", True,
            f"{f_rd:.1f} kN (connection) vs {member_rd:.1f} kN (member) — "
            f"{'the joint, not the bar, sets the capacity' if conn_governs else 'the bar, not the joint, sets the capacity'}",
        )

    # ── Results, in output_keys order ─────────────────────────────────────────
    results: list[dict] = [
        {"key": "F_v_Rd", "symbol": sym_v, "value": round(f_v, 1), "unit": _KN, "classification": "result"},
        {"key": "F_b_Rd", "symbol": sym_b, "value": round(f_b, 1), "unit": _KN, "classification": "result"},
        {"key": "F_Rd", "symbol": sym_g, "value": round(f_rd, 1), "unit": _KN, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "code", "name": "Design code", "value": ("BS 5950-1" if code == "BS5950" else "BS EN 1993-1-8" if code == "EC3" else "AISC 360"), "unit": "", "role": "given"},
        {"symbol": "n", "name": "Number of bolts", "value": f"{n:g}", "unit": "", "role": "given"},
        {"symbol": "n_{planes}", "name": "Shear planes per bolt", "value": f"{planes:g}", "unit": "", "role": "given"},
        {"symbol": "d", "name": "Bolt diameter", "value": f"{d:g}", "unit": _MM, "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "d_0", "name": "Hole diameter", "value": f"{d0:g}", "unit": _MM, "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "t", "name": "Plate thickness", "value": f"{t:g}", "unit": _MM, "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "e_1", "name": "End distance", "value": f"{e1:g}", "unit": _MM, "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "e_2", "name": "Edge distance", "value": f"{e2:g}", "unit": _MM, "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "p_1", "name": "Pitch along the load", "value": f"{p1:g}", "unit": _MM, "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "f_u", "name": "Plate ultimate strength", "value": f"{fu:g}", "unit": _MPA, "role": "derived" if model.stress_unit == "kPa" else "given"},
        {"symbol": sym_v, "name": "Shear resistance per bolt", "value": f"{f_v:.1f}", "unit": _KN, "role": "derived"},
        {"symbol": sym_b, "name": "Bearing resistance per bolt", "value": f"{f_b:.1f}", "unit": _KN, "role": "derived"},
        {"symbol": sym_g, "name": "Connection resistance", "value": f"{f_rd:.1f}", "unit": _KN, "role": "derived"},
    ]
    if member_rd is not None:
        parameters.append({"symbol": "N_{t,Rd}", "name": "Member tension resistance", "value": f"{member_rd:.1f}", "unit": _KN, "role": "derived" if (model.upstream is None and model.force_unit == "N") else "given"})

    assumptions = [
        "one bolt group, load shared equally between the bolts — true only for a compact, well-fitted joint",
        "four bolts read as two lines of two (two across the plate width, two rows at pitch p1) — the tension lesson's section has two holes across",
        ("BS EN 1993-1-8 §3.6: shear and bearing per bolt, group resistance n times the smaller per-bolt value" if code == "EC3"
         else "BS 5950-1:2000 §6.3: shear capacity P_s = p_s·A_s (Table 30) and bearing capacity P_bs (Table 32, §6.3.3.3), group n times the smaller" if code == "BS5950"
         else "AISC 360 Ch. J (LRFD): bolt shear §J3.6 with Table J3.2, bearing / tearout §J3.10 with φ = 0.75, group n times the smaller per-bolt value"),
    ]
    limitations = [
        "block shear tearing (EC3 §3.10.2 / BS 5950-1 §6.2.4) is not checked — a bolt group that can tear out a block of material needs that check as well",
        "slip-critical / preloaded (friction-grip) bolts are outside this module — bearing-type bolts only",
        "combined shear + tension on a bolt (EC3 §3.6.3, AISC J3.7) is not checked — no tension load is supplied",
    ]
    if code == "AISC":
        limitations.append("ASD (allowable-stress design) is not computed — LRFD design strengths (φR_n) only")
    if code == "EC3":
        limitations.append(
            "maximum edge/end distances and pitches (EN 1993-1-8 Table 3.3: "
            "e₁, e₂ ≤ 4t + 40 mm, p₁/p₂ limits for compression and exposed "
            "tension members) are NOT validated — the minima are checked on every "
            "run and a joint below them is refused, but a joint above the maxima "
            "still needs the local-buckling / corrosion check"
        )
    # ── Plot: the plate in plan, with its bolt group ─────────────────────────
    # The module reads the group as two lines of two (two across the plate
    # width at gauge p2 = b − 2·e2, rows at pitch p1) — that layout is an
    # assumption of the module, stated above, and the diagram draws exactly
    # it. An odd bolt count has no two-lines-of-two plan, so it carries no
    # plot rather than a made-up layout; the plate length is the layout's
    # own e1 + (rows−1)·p1 + e1.
    if n % 2 == 0 and n >= 2:
        rows = n // 2
        plot = {
            "kind": "bolted_connection",
            "n_bolts": n,
            "rows": rows,
            "cols": 2,
            "d": d,
            "d0": d0,
            "t": t,
            "b": b,
            "e1": e1,
            "e2": e2,
            "p1": p1,
            "p2": round(b - 2.0 * e2, 1),
            "length_mm": round(2.0 * e1 + (rows - 1) * p1, 1),
            "F_v_Rd": round(f_v, 1),
            "F_b_Rd": round(f_b, 1),
            "F_Rd": round(f_rd, 1),
            "governing": "shear" if shear_governs else "bearing",
            "member_resistance": round(member_rd, 1) if member_rd is not None else None,
            "length_unit": "mm",
            "force_unit": "kN",
        }
        plots = [plot]
    else:
        limitations.append(
            "no plate diagram: an odd bolt count cannot be laid out as two "
            "lines of two — the module reads the group as two lines of two "
            "bolts, so an odd count has no plan to draw"
        )
        plots = []

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": plots,
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.steel_bolted_connection",
            module_version=VERSION,
            formula_id="bolt-shear",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.steel_bolted_connection",
        version=VERSION,
        domain="structural",
        schema=SteelBoltedConnectionInput,
        fn=run,
        output_keys=["F_v_Rd", "F_b_Rd", "F_Rd"],
        formula_ids=[
            "bolt-geometry",
            "bolt-shear",
            "bolt-bearing",
            "bolt-group",
            "connection-governs",
            "bolt-shear-bs5950",
            "bolt-bearing-bs5950",
            "bolt-shear-aisc",
            "bolt-bearing-aisc",
        ],
    )
)
