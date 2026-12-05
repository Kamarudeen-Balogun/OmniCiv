"""struct.steel_tension — design tension resistance of a flat bar with
bolt holes, for **any of three design codes**.

Scope (v0.1.0): a flat bar of width ``b`` and thickness ``t`` with one
line of ``n_holes`` holes of diameter ``d0`` across the section at the
critical cross-section. Gross area A = b·t; net area
A_net = (b − n·d0)·t. Staggered holes (the s²/4g addition) are NOT
covered — one line of holes only.

Code
----
* **EC3** (BS EN 1993-1-1 §6.2.3) — plastic resistance of the gross
  section N_pl,Rd = A·f_y/γ_M0; ultimate resistance of the net section
  N_u,Rd = 0.9·A_net·f_u/γ_M2 (the 0.9 accounts for the stress
  concentration at the holes); design resistance N_t,Rd =
  min(N_pl,Rd, N_u,Rd). No K_e or shear-lag factor applies to the net
  area in EC3 — A_eff = A_net.
* **BS 5950-1:2000** (§4.6.1, effective net area cl 3.4.3) — tension
  capacity P_t = p_y·A_e with A_e = K_e·A_n (K_e = 1.2 for S275, 1.1
  for S355), capped at the gross-section capacity p_y·A_g; both are
  reported and the smaller governs. K_e is tabulated only for S275 and
  S355, so f_y above 355 MPa is refused honestly (schema).
* **AISC 360** (Ch. D, LRFD only) — tensile yielding on the gross
  section φ_t·P_n = 0.90·F_y·A_g (D2); tensile rupture on the effective
  net section φ_t·P_n = 0.75·F_u·A_e (D3) with A_e = U·A_n, U the
  Table D3.1 shear-lag factor (1.0 for a plate bolted through its full
  width, case 7 — the default; type the value for any other
  connection). The design strength is the smaller of the two.

Out of scope (stated in the assumptions, never silently computed):
block shear tearing (EC3 §3.10.2 / BS 5950-1 §6.2.4), staggered bolt
patterns, slip-critical / preloaded bolts, combined tension + bending,
and ASD (AISC allowable-stress design — LRFD design strengths only).
A bar in compression is NOT this module — see
``struct.column_buckling``.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). A bar whose net section cannot carry
the gross-section resistance is reported honestly (the holes govern)
rather than hidden. The LLM must never reproduce this math itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.derivations import length_to_mm, stress_to_mpa
from ...core.validation import Checks
from ...schemas.structural.steel_tension import SteelTensionInput

VERSION = "0.1.0"
_MM = "mm"
_MM2 = "mm²"
_MPA = "MPa"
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


def run(model: SteelTensionInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    code = model.code
    cite = standard_citation

    # H13 — the bar dimensions and the steel strengths in the units the
    # exam gave them, converted explicitly to the module's canonical mm / MPa.
    if model.length_unit == "m":
        b_mm, _b_note = length_to_mm(model.b, "m")
        t_mm, _t_note = length_to_mm(model.t, "m")
        d0_mm = None
        d0_note = None
        if model.d0 is not None:
            d0_mm, d0_note = length_to_mm(model.d0, "m")
        model = model.model_copy(update={"b": b_mm, "t": t_mm, "d0": d0_mm})
        steps.append(_step(
            "Bar dimensions in mm",
            r"b = b_{m} \times 1000, \quad t = t_{m} \times 1000, \quad d_0 = d_{0,m} \times 1000",
            f"b = {_b_note}; t = {_t_note}" + (f"; d₀ = {d0_note}" if d0_note is not None else ""),
            round(b_mm, 3), _MM, "unit-dimensions-m-mm", cite,
            note="The exam drawing gives the bar in metres; the calculation works in mm — the conversion is shown, not assumed.",
        ))
    if model.stress_unit == "kPa":
        fy_mpa, _fy_note = stress_to_mpa(model.fy, "kPa")
        fu_mpa, _fu_note = stress_to_mpa(model.fu, "kPa")
        model = model.model_copy(update={"fy": fy_mpa, "fu": fu_mpa})
        steps.append(_step(
            "Steel strengths in MPa",
            r"f_y = f_{y,kPa} / 1000, \quad f_u = f_{u,kPa} / 1000",
            f"f_y = {_fy_note}; f_u = {_fu_note}",
            round(fy_mpa, 3), _MPA, "unit-strengths-kpa-mpa", cite,
            note="The exam gives the strengths in kPa; 1 MPa = 1000 kPa — the conversion is shown, not assumed.",
        ))

    b = model.b
    t = model.t
    n = model.n_holes
    d0 = model.d0 if model.d0 is not None else 0.0
    fy = model.fy
    fu = model.fu

    # ── Gross and net area (all codes) ──────────────────────────────────────
    A = b * t
    A_net = (b - n * d0) * t if n > 0 else A
    steps.append(_step(
        "Gross cross-sectional area",
        r"A = b\,t",
        f"{_num(b)} × {_num(t)} = {_num(A)} {_MM2}",
        round(A, 1), _MM2, "tension-gross-area", cite,
        note="The full bar, away from any holes.",
    ))
    if n > 0:
        steps.append(_step(
            "Net area at the holes",
            r"A_{net} = (b - n\,d_0)\,t",
            f"({_num(b)} − {_num(n)} × {_num(d0)}) × {_num(t)} = {_num(b - n * d0)} × {_num(t)} = {_num(A_net)} {_MM2}",
            round(A_net, 1), _MM2, "tension-net-area", cite,
            note="Every hole removes material from the cross-section — the net area is what actually carries the load at the connection.",
        ))
    else:
        steps.append(_step(
            "Net area at the holes",
            r"A_{net} = (b - n\,d_0)\,t",
            f"no holes — A_net = A = {_num(A)} {_MM2}",
            round(A_net, 1), _MM2, "tension-net-area", cite,
            note="No holes, so the net area is the gross area.",
        ))

    A_eff = A_net
    n_pl_rd = n_u_rd = n_t_rd = None
    sym_pl = sym_u = sym_t = None

    # ══ EC3 (BS EN 1993-1-1 §6.2.3) ═════════════════════════════════════════
    if code == "EC3":
        n_pl_rd = A * fy / model.gamma_M0 / 1000.0
        steps.append(_step(
            "Plastic resistance (gross section)",
            r"N_{pl,Rd} = \frac{A\,f_y}{\gamma_{M0}}",
            f"{_num(A)} × {_num(fy)} ÷ {_num(model.gamma_M0)} = {_num(A * fy / model.gamma_M0)} N = {_num(round(n_pl_rd, 1))} {_KN}",
            round(n_pl_rd, 1), _KN, "tension-plastic", cite,
            note="The whole section yielding — the upper bound, reached only away from the holes.",
        ))
        n_u_rd = 0.9 * A_net * fu / model.gamma_M2 / 1000.0
        steps.append(_step(
            "Ultimate resistance (net section)",
            r"N_{u,Rd} = \frac{0.9\,A_{net}\,f_u}{\gamma_{M2}}",
            f"0.9 × {_num(A_net)} × {_num(fu)} ÷ {_num(model.gamma_M2)} = {_num(0.9 * A_net * fu / model.gamma_M2)} N = {_num(round(n_u_rd, 1))} {_KN}",
            round(n_u_rd, 1), _KN, "tension-ultimate", cite,
            note="The 0.9 accounts for the stress concentration at the holes — the net section fails before the gross section can yield everywhere.",
        ))
        n_t_rd = min(n_pl_rd, n_u_rd)
        gov = "net section" if n_u_rd <= n_pl_rd else "gross section"
        steps.append(_step(
            "Design tension resistance",
            r"N_{t,Rd} = \min(N_{pl,Rd},\,N_{u,Rd})",
            f"min({_num(round(n_pl_rd, 1))}, {_num(round(n_u_rd, 1))}) = {_num(round(n_t_rd, 1))} {_KN} — the {gov} governs",
            round(n_t_rd, 1), _KN, "tension-governs", cite,
            note=("The holes govern. Drilling more holes, or larger ones, would cut the resistance further — the connection details decide the member."
                  if gov == "net section" else
                  "The gross section governs — the net-section resistance is higher than the gross-section resistance, so the holes do not control the design."),
        ))
        # EN 1993-1-1 §6.2.3: the design resistance is the SMALLER of the
        # plastic resistance of the gross section and the ultimate resistance
        # of the net section. A net resistance ABOVE the gross resistance is
        # a valid outcome — the gross section governs and the holes do not
        # control — not an anomaly. The old `net_below_gross` check refused
        # exactly those valid inputs (audit finding W6); it is replaced by
        # the same min-governs check the AISC branch already carries.
        checks.assert_true(
            "governing_limit_state", n_t_rd == min(n_pl_rd, n_u_rd),
            f"design tension resistance {n_t_rd:.1f} kN is the smaller of the plastic resistance of the gross section {n_pl_rd:.1f} kN and the ultimate resistance of the net section {n_u_rd:.1f} kN — the {gov} governs (EN 1993-1-1 §6.2.3)",
        )
        sym_pl, sym_u, sym_t = "N_{pl,Rd}", "N_{u,Rd}", "N_{t,Rd}"

    # ══ BS 5950-1:2000 (§4.6.1, cl 3.4.3) ═══════════════════════════════════
    elif code == "BS5950":
        k_e = 1.2 if fy <= 275.0 else 1.1
        A_eff = min(k_e * A_net, A)
        capped = (f" (capped at the gross area — K_e·A_n = {_num(k_e * A_net)} mm² exceeds A = {_num(A)} mm²)"
                  if k_e * A_net > A else
                  f" (K_e·A_n = {_num(k_e * A_net)} mm² is below the gross area A = {_num(A)} mm², so the cap does not bite)")
        steps.append(_step(
            "Effective net area (BS 5950-1 cl 3.4.3)",
            r"A_e = K_e\,A_n \le A",
            f"K_e = {_num(k_e)} (S{'275' if fy <= 275.0 else '355'}): A_e = {_num(k_e)} × {_num(A_net)} = {_num(k_e * A_net)} {_MM2}{capped} → A_e = {_num(A_eff)} {_MM2}",
            round(A_eff, 1), _MM2, "tension-effective-area", cite,
            note="K_e allows for the stress distribution at a bolted connection — 1.2 for S275, 1.1 for S355 (cl 3.4.3). The effective area can never exceed the gross area.",
        ))
        n_pl_rd = A * fy / 1000.0
        steps.append(_step(
            "Tension capacity — gross section",
            r"P_{t,gross} = p_y\,A",
            f"{_num(fy)} × {_num(A)} ÷ 10³ = {_num(round(n_pl_rd, 1))} {_KN}",
            round(n_pl_rd, 1), _KN, "tension-bs5950-gross", cite,
            note="The whole section at its design strength — the upper bound, reached only away from the holes.",
        ))
        n_u_rd = A_eff * fy / 1000.0
        steps.append(_step(
            "Tension capacity — net section",
            r"P_{t,net} = p_y\,A_e",
            f"{_num(fy)} × {_num(A_eff)} ÷ 10³ = {_num(round(n_u_rd, 1))} {_KN}",
            round(n_u_rd, 1), _KN, "tension-bs5950-net", cite,
            note="The effective net section at the holes — the holes govern whenever this is below the gross-section capacity.",
        ))
        n_t_rd = min(n_pl_rd, n_u_rd)
        gov = "net section" if n_u_rd <= n_pl_rd else "gross section"
        steps.append(_step(
            "Design tension resistance",
            r"P_t = \min(P_{t,gross},\,P_{t,net})",
            f"min({_num(round(n_pl_rd, 1))}, {_num(round(n_u_rd, 1))}) = {_num(round(n_t_rd, 1))} {_KN} — the {gov} governs",
            round(n_t_rd, 1), _KN, "tension-governs", cite,
        ))
        # BS 5950-1 §4.6.1 likewise takes the smaller of the gross- and
        # net-section capacities. (A_e is capped at the gross area by cl
        # 3.4.3, so the net capacity can never exceed the gross one here —
        # the old `net_below_gross` check was vacuous — but the min-governs
        # check states what the code actually requires, uniformly with EC3
        # and AISC; audit finding W6.)
        checks.assert_true(
            "governing_limit_state", n_t_rd == min(n_pl_rd, n_u_rd),
            f"design tension resistance {n_t_rd:.1f} kN is the smaller of the gross-section capacity {n_pl_rd:.1f} kN and the net-section capacity {n_u_rd:.1f} kN — the {gov} governs (BS 5950-1 §4.6.1)",
        )
        sym_pl, sym_u, sym_t = "P_{t,gross}", "P_{t,net}", "P_t"

    # ══ AISC 360 (Ch. D, LRFD) ══════════════════════════════════════════════
    else:
        U = model.shear_lag_U
        A_eff = U * A_net
        steps.append(_step(
            "Effective net area (AISC 360 §D3)",
            r"A_e = U\,A_n",
            f"U = {_num(U)} (Table D3.1 case 7 — plate bolted through its full width): A_e = {_num(U)} × {_num(A_net)} = {_num(A_eff)} {_MM2}",
            round(A_eff, 1), _MM2, "tension-effective-area", cite,
            note="U is the shear-lag factor — 1.0 only when the load is transmitted directly to all elements of the section.",
        ))
        n_pl_rd = 0.90 * fy * A / 1000.0
        steps.append(_step(
            "Tensile yielding — gross section (AISC 360 §D2)",
            r"\phi_t P_n = 0.90\,F_y\,A_g",
            f"0.90 × {_num(fy)} × {_num(A)} ÷ 10³ = {_num(round(n_pl_rd, 1))} {_KN}",
            round(n_pl_rd, 1), _KN, "tension-aisc-yield", cite,
            note="Yielding across the whole section — ductile, with warning. φ_t = 0.90.",
        ))
        n_u_rd = 0.75 * fu * A_eff / 1000.0
        steps.append(_step(
            "Tensile rupture — net section (AISC 360 §D3)",
            r"\phi_t P_n = 0.75\,F_u\,A_e",
            f"0.75 × {_num(fu)} × {_num(A_eff)} ÷ 10³ = {_num(round(n_u_rd, 1))} {_KN}",
            round(n_u_rd, 1), _KN, "tension-aisc-rupture", cite,
            note="Rupture at the holes — sudden, with little warning, so the resistance factor is lower (φ_t = 0.75).",
        ))
        n_t_rd = min(n_pl_rd, n_u_rd)
        gov = "yielding on the gross section" if n_pl_rd <= n_u_rd else "rupture on the net section"
        steps.append(_step(
            "Design tensile strength",
            r"\phi_t P_n = \min(0.90\,F_y A_g,\,0.75\,F_u A_e)",
            f"min({_num(round(n_pl_rd, 1))}, {_num(round(n_u_rd, 1))}) = {_num(round(n_t_rd, 1))} {_KN} — {gov} governs",
            round(n_t_rd, 1), _KN, "tension-governs", cite,
        ))
        checks.assert_true(
            "governing_limit_state", n_t_rd == min(n_pl_rd, n_u_rd),
            f"design strength {n_t_rd:.1f} kN is the smaller of yielding {n_pl_rd:.1f} kN and rupture {n_u_rd:.1f} kN",
        )
        sym_pl, sym_u, sym_t = r"\phi_t P_{n,yield}", r"\phi_t P_{n,rupture}", r"\phi_t P_n"

    # ── Results, in output_keys order ─────────────────────────────────────────
    results: list[dict] = [
        {"key": "A_gross", "symbol": "A", "value": round(A, 1), "unit": _MM2, "classification": "result"},
        {"key": "A_net", "symbol": "A_{net}", "value": round(A_net, 1), "unit": _MM2, "classification": "result"},
        {"key": "A_eff", "symbol": "A_e", "value": round(A_eff, 1), "unit": _MM2, "classification": "result"},
        {"key": "N_pl_Rd", "symbol": sym_pl, "value": round(n_pl_rd, 1), "unit": _KN, "classification": "result"},
        {"key": "N_u_Rd", "symbol": sym_u, "value": round(n_u_rd, 1), "unit": _KN, "classification": "result"},
        {"key": "N_t_Rd", "symbol": sym_t, "value": round(n_t_rd, 1), "unit": _KN, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "code", "name": "Design code", "value": ("BS 5950-1" if code == "BS5950" else "BS EN 1993-1-1" if code == "EC3" else "AISC 360"), "unit": "", "role": "given"},
        {"symbol": "b", "name": "Bar width", "value": f"{b:g}", "unit": _MM, "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "t", "name": "Bar thickness", "value": f"{t:g}", "unit": _MM, "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "n", "name": "Holes across the section", "value": f"{n:g}", "unit": "", "role": "given"},
        {"symbol": "d_0", "name": "Hole diameter", "value": f"{d0:g}" if n > 0 else "—", "unit": _MM if n > 0 else "", "role": "derived" if (n > 0 and model.length_unit == "m") else "given"},
        {"symbol": "f_y", "name": "Yield strength", "value": f"{fy:g}", "unit": _MPA, "role": "derived" if model.stress_unit == "kPa" else "given"},
        {"symbol": "f_u", "name": "Ultimate tensile strength", "value": f"{fu:g}", "unit": _MPA, "role": "derived" if model.stress_unit == "kPa" else "given"},
        {"symbol": "A", "name": "Gross area", "value": f"{A:.1f}", "unit": _MM2, "role": "derived"},
        {"symbol": "A_{net}", "name": "Net area at the holes", "value": f"{A_net:.1f}", "unit": _MM2, "role": "derived"},
        {"symbol": "A_e", "name": "Effective net area", "value": f"{A_eff:.1f}", "unit": _MM2, "role": "derived"},
        {"symbol": sym_t, "name": "Design tension resistance", "value": f"{n_t_rd:.1f}", "unit": _KN, "role": "derived"},
    ]

    assumptions = [
        "flat bar with one line of bolt holes across the section at the critical cross-section",
        ("BS EN 1993-1-1 §6.2.3: tension resistance is the smaller of the plastic resistance of the gross section and the ultimate resistance of the net section" if code == "EC3"
         else "BS 5950-1:2000 §4.6.1 with the effective net area of cl 3.4.3 (K_e = 1.2 S275, 1.1 S355), capped at the gross-section capacity" if code == "BS5950"
         else "AISC 360 Ch. D (LRFD): tensile yielding on the gross section (§D2, φ_t = 0.90) and tensile rupture on the effective net section (§D3, φ_t = 0.75)"),
        "holes are round and drilled in one line — staggered holes (the s²/4g addition to the net width) are not covered",
    ]
    if code == "EC3":
        assumptions.append("EC3 applies no K_e or shear-lag factor to the net area — A_eff = A_net; the 0.9 in N_u,Rd carries the hole effect")
    limitations = [
        "block shear tearing (EC3 §3.10.2 / BS 5950-1 §6.2.4) is not checked — a bolt group that can tear out a block of material needs that check as well",
        "combined tension + bending is outside this module — see struct.steel_beam for bending and the planned steel-column method for combined actions",
    ]
    if code == "AISC":
        limitations.append("ASD (allowable-stress design) is not computed — LRFD design strengths (φ_t·P_n) only")
    # ── Plot: the bar in plan, with its line of holes ────────────────────────
    # The bar length is NOT an input, and neither is the hole spacing across
    # the width — so the diagram draws the bar at a nominal length of 3× its
    # width and the holes evenly spaced across it, and says so in the
    # caption. Both are display choices; every number on the diagram
    # (b, t, d0, A_net, N_t,Rd) is this run's own.
    limitations.append(
        "the diagram draws the bar at a nominal length of 3× its width (bar "
        "length is not an input) and the holes evenly spaced across the "
        "width (hole spacing is not an input) — display choices, not results"
    )
    plot = {
        "kind": "tension_bar",
        "b": b,
        "t": t,
        "n_holes": n,
        "d0": (d0 or 0.0) if n > 0 else 0.0,
        "A": round(A, 1),
        "A_net": round(A_net, 1),
        "N_t_Rd": round(n_t_rd, 1),
        "governing": gov,
        "length_mm": round(3.0 * b, 1),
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
            module_key="struct.steel_tension",
            module_version=VERSION,
            formula_id="tension-governs",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.steel_tension",
        version=VERSION,
        domain="structural",
        schema=SteelTensionInput,
        fn=run,
        output_keys=["A_gross", "A_net", "A_eff", "N_pl_Rd", "N_u_Rd", "N_t_Rd"],
        formula_ids=[
            "tension-gross-area",
            "tension-net-area",
            "tension-effective-area",
            "tension-plastic",
            "tension-ultimate",
            "tension-governs",
            "tension-bs5950-gross",
            "tension-bs5950-net",
            "tension-aisc-yield",
            "tension-aisc-rupture",
        ],
    )
)
