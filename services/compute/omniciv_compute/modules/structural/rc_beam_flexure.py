"""struct.rc_beam_flexure — ultimate moment of resistance of a singly-reinforced
rectangular RC section (EC2 / BS EN 1992-1-1, §3.1.7 & §6.1).

Given a rectangular beam (width b, effective depth d) with a tension-steel area
A_s, and the material strengths f_ck (concrete) and f_yk (steel), the section is
analysed with the EC2 rectangular concrete stress block:

    design strengths:   f_cd = α_cc·f_ck / γ_c ,   f_yd = f_yk / γ_s
    stress-block:        depth = λ·x ,  stress = η·f_cd     (λ, η per EC2 §3.1.7)
    equilibrium:         η·f_cd·b·(λ·x) = A_s·f_yd    →    x = A_s·f_yd / (η·f_cd·b·λ)
    lever arm:           z = min( d − λ·x/2 ,  0.95·d )
    resistance:          M_Rd = A_s·f_yd·z

Only a *singly-reinforced* section is handled. If the neutral-axis depth exceeds
the ductility limit x/d (0.45 for ≤ C50/60, else 0.35) the section would need
compression reinforcement — this is flagged as a failed check and a limitation,
never silently reported as an over-reinforced capacity.

Deterministic, self-checking and fully transparent — the returned `steps[]` are
a Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.structural.rc_beam_flexure import RcBeamFlexureInput

VERSION = "0.1.0"
_MM = "mm"
_MPA = "MPa"
_KNM = "kN·m"
_KN = "kN"
_ES = 200000.0  # modulus of elasticity of reinforcement, MPa (EC2 §3.2.7)


def _stress_block_factors(fck: float) -> tuple[float, float, float]:
    """EC2 §3.1.7 rectangular-block factors (λ, η) and ultimate concrete strain
    ε_cu3, valid across the whole strength range (constant to C50/60)."""
    if fck <= 50.0:
        return 0.8, 1.0, 0.0035
    lam = 0.8 - (fck - 50.0) / 400.0
    eta = 1.0 - (fck - 50.0) / 200.0
    eps_cu3 = (2.6 + 35.0 * ((90.0 - fck) / 100.0) ** 4) / 1000.0
    return lam, eta, eps_cu3


def run(model: RcBeamFlexureInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    b, d, As = model.b, model.d, model.As
    fck, fyk = model.fck, model.fyk
    acc, gc, gs = model.alpha_cc, model.gamma_c, model.gamma_s

    # 1. Design compressive strength of the concrete.
    fcd = acc * fck / gc
    steps.append(
        {
            "label": "Design compressive strength of concrete",
            "expression": r"f_{cd} = \dfrac{\alpha_{cc}\,f_{ck}}{\gamma_c}",
            "substituted": f"f_cd = {acc:g}·{fck:g}/{gc:g} = {fcd:.3f} {_MPA}",
            "value": round(fcd, 3),
            "unit": _MPA,
            "formula_id": "rc_fcd",
            "citation": standard_citation,
        }
    )

    # 2. Design yield strength of the reinforcement.
    fyd = fyk / gs
    steps.append(
        {
            "label": "Design yield strength of reinforcement",
            "expression": r"f_{yd} = \dfrac{f_{yk}}{\gamma_s}",
            "substituted": f"f_yd = {fyk:g}/{gs:g} = {fyd:.3f} {_MPA}",
            "value": round(fyd, 3),
            "unit": _MPA,
            "formula_id": "rc_fyd",
            "citation": standard_citation,
        }
    )

    # 3. Rectangular stress-block factors (EC2 §3.1.7).
    lam, eta, eps_cu = _stress_block_factors(fck)
    steps.append(
        {
            "label": "Rectangular stress-block factors",
            "expression": r"\lambda,\ \eta \ \text{(EC2 §3.1.7)}",
            "substituted": (
                f"f_ck = {fck:g} MPa → λ = {lam:.4f}, η = {eta:.4f}, ε_cu = {eps_cu:.4f}"
            ),
            "value": round(lam, 4),
            "unit": None,
            "formula_id": "rc_neutral_axis",
            "citation": standard_citation,
        }
    )

    # 4. Neutral-axis depth from force equilibrium (tension steel assumed to yield).
    Fs = As * fyd  # N
    x = Fs / (eta * fcd * b * lam)
    steps.append(
        {
            "label": "Neutral-axis depth (force equilibrium)",
            "expression": r"x = \dfrac{A_s\,f_{yd}}{\eta\,f_{cd}\,b\,\lambda}",
            "substituted": (
                f"x = ({As:g}·{fyd:.3f})/({eta:g}·{fcd:.3f}·{b:g}·{lam:g}) = {x:.3f} {_MM}"
            ),
            "value": round(x, 3),
            "unit": _MM,
            "formula_id": "rc_neutral_axis",
            "citation": standard_citation,
        }
    )
    checks.assert_true("neutral_axis_in_section", 0.0 < x < d, "neutral axis must lie within the effective depth (0 < x < d)")

    # 5. Ductility limit — a singly-reinforced section must be under-reinforced.
    xd = x / d
    xd_limit = 0.45 if fck <= 50.0 else 0.35
    steps.append(
        {
            "label": "Ductility check (limit on x/d)",
            "expression": r"\dfrac{x}{d} \le \left(\dfrac{x}{d}\right)_{lim}",
            "substituted": f"x/d = {xd:.4f} ≤ {xd_limit:g} → {'ductile' if xd <= xd_limit else 'OVER-reinforced'}",
            "value": round(xd, 4),
            "unit": None,
            "formula_id": "rc_neutral_axis",
            "citation": standard_citation,
        }
    )
    checks.assert_true(
        "section_ductile",
        xd <= xd_limit,
        f"x/d must be ≤ {xd_limit:g} for a singly-reinforced (ductile) section; otherwise compression steel is required",
    )

    # Steel-yield verification (the equilibrium above assumed f_s = f_yd).
    eps_s = eps_cu * (d - x) / x
    eps_yd = fyd / _ES
    checks.assert_true(
        "tension_steel_yields",
        eps_s >= eps_yd,
        f"tension steel strain ε_s = {eps_s:.5f} must reach yield ε_yd = {eps_yd:.5f}",
    )

    # 6. Lever arm (EC2 caps it at 0.95 d).
    z_uncapped = d - lam * x / 2.0
    z = min(z_uncapped, 0.95 * d)
    capped = z < z_uncapped - 1e-9
    steps.append(
        {
            "label": "Lever arm of the internal couple",
            "expression": r"z = \min\!\left(d - \tfrac{\lambda x}{2},\; 0.95\,d\right)",
            "substituted": (
                f"z = min({d:g} − {lam:g}·{x:.3f}/2, 0.95·{d:g}) = min({z_uncapped:.3f}, {0.95 * d:.3f})"
                f" = {z:.3f} {_MM}" + ("  (0.95 d governs)" if capped else "")
            ),
            "value": round(z, 3),
            "unit": _MM,
            "formula_id": "rc_lever_arm",
            "citation": standard_citation,
        }
    )

    # 7. Design moment of resistance.
    m_rd = Fs * z / 1.0e6  # N·mm → kN·m
    steps.append(
        {
            "label": "Design moment of resistance",
            "expression": r"M_{Rd} = A_s\,f_{yd}\,z",
            "substituted": f"M_Rd = {As:g}·{fyd:.3f}·{z:.3f} = {m_rd:.3f} {_KNM}",
            "value": round(m_rd, 3),
            "unit": _KNM,
            "formula_id": "rc_moment_resistance",
            "citation": standard_citation,
        }
    )
    checks.non_negative("moment_positive", m_rd, "M_Rd")

    # 8. Reinforcement ratio and EC2 minimum-steel check (§9.2.1.1).
    rho = As / (b * d) * 100.0
    fctm = 0.30 * fck ** (2.0 / 3.0) if fck <= 50.0 else 2.12 * math.log(1.0 + (fck + 8.0) / 10.0)
    as_min = max(0.26 * fctm / fyk * b * d, 0.0013 * b * d)
    steps.append(
        {
            "label": "Reinforcement ratio and minimum-steel check",
            "expression": r"\rho = \dfrac{A_s}{b\,d}, \quad A_{s,min} = \max\!\left(0.26\dfrac{f_{ctm}}{f_{yk}}b d,\ 0.0013\,b d\right)",
            "substituted": (
                f"ρ = {As:g}/({b:g}·{d:g}) = {rho:.3f} %;  A_s,min = {as_min:.1f} mm²"
                f" → A_s = {As:g} mm² {'≥' if As >= as_min else '<'} A_s,min"
            ),
            "value": round(rho, 3),
            "unit": "%",
            "formula_id": "rc_moment_resistance",
            "citation": standard_citation,
        }
    )
    checks.assert_true("minimum_reinforcement", As >= as_min, f"A_s must be ≥ A_s,min = {as_min:.1f} mm² (EC2 §9.2.1.1)")

    results = [
        {"key": "M_Rd", "symbol": "M_{Rd}", "value": round(m_rd, 3), "unit": _KNM, "classification": "result"},
        {"key": "x", "symbol": "x", "value": round(x, 3), "unit": _MM, "classification": "result"},
        {"key": "z", "symbol": "z", "value": round(z, 3), "unit": _MM, "classification": "result"},
        {"key": "x_over_d", "symbol": "x/d", "value": round(xd, 4), "unit": "", "classification": "intermediate"},
        {"key": "rho", "symbol": r"\rho", "value": round(rho, 3), "unit": "%", "classification": "intermediate"},
    ]

    parameters = [
        {"symbol": "b", "name": "Section width", "value": f"{b:g}", "unit": _MM, "role": "given"},
        {"symbol": "d", "name": "Effective depth to tension steel", "value": f"{d:g}", "unit": _MM, "role": "given"},
        {"symbol": "A_s", "name": "Area of tension reinforcement", "value": f"{As:g}", "unit": "mm²", "role": "given"},
        {"symbol": "f_{ck}", "name": "Characteristic concrete cylinder strength", "value": f"{fck:g}", "unit": _MPA, "role": "given"},
        {"symbol": "f_{yk}", "name": "Characteristic steel yield strength", "value": f"{fyk:g}", "unit": _MPA, "role": "given"},
        {"symbol": r"\alpha_{cc}", "name": "Concrete long-term coefficient", "value": f"{acc:g}", "unit": "", "role": "given"},
        {"symbol": r"\gamma_c", "name": "Partial factor, concrete", "value": f"{gc:g}", "unit": "", "role": "given"},
        {"symbol": r"\gamma_s", "name": "Partial factor, steel", "value": f"{gs:g}", "unit": "", "role": "given"},
        {"symbol": "f_{cd}", "name": "Design concrete strength", "value": f"{fcd:.3f}", "unit": _MPA, "role": "derived"},
        {"symbol": "f_{yd}", "name": "Design steel strength", "value": f"{fyd:.3f}", "unit": _MPA, "role": "derived"},
        {"symbol": r"\lambda", "name": "Stress-block depth factor", "value": f"{lam:.4f}", "unit": "", "role": "derived"},
        {"symbol": r"\eta", "name": "Stress-block intensity factor", "value": f"{eta:.4f}", "unit": "", "role": "derived"},
        {"symbol": "x", "name": "Neutral-axis depth", "value": f"{x:.3f}", "unit": _MM, "role": "derived"},
        {"symbol": "z", "name": "Lever arm", "value": f"{z:.3f}", "unit": _MM, "role": "derived"},
        {"symbol": "M_{Rd}", "name": "Design moment of resistance", "value": f"{m_rd:.3f}", "unit": _KNM, "role": "derived"},
    ]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "singly-reinforced rectangular section (no compression steel)",
            "EC2 rectangular concrete stress block; plane sections remain plane",
            "tension steel has yielded at the ultimate limit state (verified)",
            "concrete tensile strength neglected in flexure",
        ],
        "limitations": (
            []
            if checks.all_passed
            else ["x/d exceeds the ductility limit — compression reinforcement is required (not computed here)"]
        ),
        "steps": steps,
        "plots": [
            {
                "kind": "rc_section",
                "format": "svg",
                "storage_path": None,  # TODO: render with matplotlib in implementation
                "b": round(b, 3),
                "d": round(d, 3),
                "x": round(x, 3),
                "lambda_x": round(lam * x, 3),
                "z": round(z, 3),
                "fcd": round(fcd, 3),
                "eta_fcd": round(eta * fcd, 3),
                "Fc": round(eta * fcd * b * lam * x / 1000.0, 3),
                "Fs": round(Fs / 1000.0, 3),
                "eps_cu": round(eps_cu, 5),
                "eps_s": round(eps_s, 5),
                "eps_yd": round(eps_yd, 5),
                "length_unit": _MM,
                "stress_unit": _MPA,
                "force_unit": _KN,
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.rc_beam_flexure",
            module_version=VERSION,
            formula_id="rc_moment_resistance",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.rc_beam_flexure",
        version=VERSION,
        domain="structural",
        schema=RcBeamFlexureInput,
        fn=run,
        output_keys=["M_Rd", "x", "z", "x_over_d", "rho"],
        formula_ids=["rc_fcd", "rc_fyd", "rc_neutral_axis", "rc_lever_arm", "rc_moment_resistance"],
    )
)
