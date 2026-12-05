"""transport.pavement_flexible — AASHTO 1993 flexible pavement design: the
REQUIRED structural number SN_req is **solved** from the AASHTO 1993 design
equation (never taken as a given), and the PROVIDED structural number comes
from the layer coefficients, thicknesses and drainage coefficients.

Method
------
A flexible pavement is layers: asphalt surface, granular base, granular
subbase, subgrade. The AASHTO method collapses them into one number:

    SN = a₁·D₁ + a₂·D₂·m₂ + a₃·D₃·m₃        (thicknesses in inches)

The required SN is the value that satisfies the AASHTO 1993 flexible
design equation for the design traffic W18, the reliability R, the
overall standard deviation S0, the serviceability loss ΔPSI and the
subgrade resilient modulus M_r (psi):

    log₁₀(W18) = Z_R·S₀ + 9.36·log₁₀(SN+1) − 0.20
               + log₁₀(ΔPSI/(4.2−1.5)) / (0.40 + 1094/(SN+1)^5.19)
               + 2.32·log₁₀(M_r) − 8.07

SN appears inside logarithms on both sides, so there is no closed-form
inverse — this module solves it by bisection and then verifies the solve
by substituting SN_req back into the equation (both sides must agree).
The subgrade modulus comes from CBR: M_r = 10 × CBR (MPa), converted to
psi for the equation.

Codes
-----
* **AASHTO 1993** — the only path implemented (v0.1.0). The UK DMRB route
  (HD 26/06) sizes flexible pavements from design charts, not a
  closed-form equation; no verifiable closed-form path exists, so it is
  left out rather than invented — the schema accepts ``code="AASHTO"``
  only. There is no Eurocode flexible-pavement design method. The gap is
  recorded in docs/HANDOVER.md.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

import math
from statistics import NormalDist

from ...core import provenance, registry
from ...core.derivations import length_to_mm, upstream_step
from ...core.validation import Checks
from ...schemas.transportation.pavement_flexible import PavementFlexibleInput

VERSION = "0.1.0"
_MPA = "MPa"
_PSI = "psi"
_MM = "mm"
_IN = "in"

_MPA_PER_PSI = 145.0377  # 1 MPa = 145.0377 psi
_MM_PER_IN = 25.4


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


def _rhs(sn: float, zr: float, s0: float, dpsi: float, mr_psi: float) -> float:
    """Right-hand side of the AASHTO 1993 flexible design equation for a
    trial structural number SN (log₁₀ W18 the section can carry)."""
    return (
        zr * s0
        + 9.36 * math.log10(sn + 1.0)
        - 0.20
        + math.log10(dpsi / 2.7) / (0.40 + 1094.0 / (sn + 1.0) ** 5.19)
        + 2.32 * math.log10(mr_psi)
        - 8.07
    )


def run(model: PavementFlexibleInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    # H13 — layer thicknesses in the units the exam gave them, converted
    # explicitly to the module's canonical mm.
    d1_alt = model.D1_unit == "m"
    d2_alt = model.D2_mm is not None and model.D2_unit == "m"
    d3_alt = model.D3_mm is not None and model.D3_unit == "m"
    _conv: dict = {}
    for _field, _unit_field, _label in (
        ("D1_mm", "D1_unit", "Surface thickness in millimetres"),
        ("D2_mm", "D2_unit", "Base thickness in millimetres"),
        ("D3_mm", "D3_unit", "Subbase thickness in millimetres"),
    ):
        _val = getattr(model, _field)
        if _val is not None and getattr(model, _unit_field) == "m":
            v, note = length_to_mm(_val, "m")
            _conv[_field] = v
            steps.append(_step(
                _label,
                r"D = D_{m} \times 1000",
                note,
                round(v, 3), "mm", "unit-length-m-mm", cite,
                note="The exam states this layer thickness in m; the design works in mm — the conversion is shown, not assumed.",
            ))
    if _conv:
        model = model.model_copy(update=_conv)

    if model.upstream is not None:
        # H6 — the design ESALs carried forward from the traffic run.
        w18 = float(model.upstream.value)
        steps.append(upstream_step(model.upstream.module_key, model.upstream.output_key, w18, "ESALs", model.upstream.label))
    else:
        w18 = model.W18
    cbr = model.CBR
    r_pct = model.reliability
    s0 = model.S0
    p0, pt = model.p0, model.pt
    dpsi = p0 - pt

    # ── Subgrade resilient modulus from CBR ─────────────────────────────────
    mr_mpa = 10.0 * cbr
    mr_psi = mr_mpa * _MPA_PER_PSI
    steps.append(_step(
        "Subgrade resilient modulus from CBR",
        r"M_r = 10 \times CBR",
        f"M_r = 10 × {cbr:g} = {mr_mpa:.1f} {_MPA} = {mr_mpa:.1f} × 145.038 = {mr_psi:.0f} {_PSI} (the AASHTO equation works in psi)",
        round(mr_mpa, 1), _MPA, "flexible-subgrade-modulus", cite,
        note=("A rough but standard correlation, used here because CBR "
              f"= {cbr:g} ≤ 10 — the subgrade's stiffness, and the weakest input in the design."
              if cbr <= 10 else
              f"CBR = {cbr:g} is above 10, where the 10 × CBR correlation is at the edge of its "
              f"range — treat M_r = {mr_mpa:.1f} MPa as an estimate, not a measured stiffness."),
    ))

    # ── Required SN: solve the AASHTO 1993 equation by bisection ────────────
    zr = NormalDist().inv_cdf(1.0 - r_pct / 100.0)
    log_w18 = math.log10(w18)
    lo, hi = 0.01, 12.0
    f_lo = _rhs(lo, zr, s0, dpsi, mr_psi) - log_w18
    f_hi = _rhs(hi, zr, s0, dpsi, mr_psi) - log_w18
    if not (f_lo < 0.0 < f_hi):
        limitations.append(
            f"the AASHTO 1993 equation has no solution with SN in (0.01, 12) for W18 = {w18:,.0f} ESALs "
            f"(R = {r_pct:g}%, S0 = {s0:g}, ΔPSI = {dpsi:g}, M_r = {mr_psi:.0f} psi) — the traffic is outside the "
            "range this module solves; the required SN is not fabricated"
        )
        checks.assert_true("sn_solvable", False, "SN_req must be solvable in (0.01, 12)")
        return {
            "status": "anomaly",
            "results": [],
            "parameters": [],
            "assumptions": [
                "AASHTO 1993 flexible-pavement design equation, solved for SN_req by bisection",
                "subgrade modulus M_r = 10 × CBR (MPa), converted to psi for the equation",
            ],
            "limitations": limitations,
            "steps": steps,
            "plots": [],
            "checks": checks.items,
            "provenance": provenance.build(
                inputs=model.model_dump(),
                module_key="transport.pavement_flexible",
                module_version=VERSION,
                formula_id="flexible-required-sn",
                standard_citation=standard_citation,
            ),
        }
    for _ in range(200):
        mid = (lo + hi) / 2.0
        if _rhs(mid, zr, s0, dpsi, mr_psi) < log_w18:
            lo = mid
        else:
            hi = mid
    sn_req = (lo + hi) / 2.0
    rhs_check = _rhs(sn_req, zr, s0, dpsi, mr_psi)
    steps.append(_step(
        "Required structural number (AASHTO 1993 equation, solved)",
        r"\log_{10}(W_{18}) = Z_R S_0 + 9.36\log_{10}(SN+1) - 0.20 + \frac{\log_{10}(\Delta PSI/2.7)}{0.40 + 1094/(SN+1)^{5.19}} + 2.32\log_{10}(M_r) - 8.07",
        f"Z_R = {zr:.3f} (R = {r_pct:g}%), S₀ = {s0:g}, ΔPSI = {p0:g} − {pt:g} = {dpsi:g}, M_r = {mr_psi:.0f} psi, "
        f"log₁₀(W18) = {log_w18:.3f} → SN_req = {sn_req:.2f} by bisection; check: RHS at SN = {sn_req:.2f} is {rhs_check:.3f} = log₁₀(W18)",
        round(sn_req, 2), "", "flexible-required-sn", cite,
        note="SN appears inside logarithms on both sides, so there is no closed form — the equation is solved iteratively and the solve is verified by substitution.",
    ))

    # ── Provided SN from the layers (thicknesses in inches) ─────────────────
    d1_in = model.D1_mm / _MM_PER_IN
    sn1 = model.a1 * d1_in
    steps.append(_step(
        "Structural number of the asphalt surface",
        r"SN_1 = a_1\,D_1",
        f"D₁ = {model.D1_mm:g} mm = {d1_in:.2f} in → SN₁ = {model.a1:g} × {d1_in:.2f} = {sn1:.2f}",
        round(sn1, 2), "", "flexible-sn-layer", cite,
        note="Thicknesses in inches for the AASHTO formula. The asphalt contributes the most per millimetre.",
    ))
    layer_terms = [f"{model.a1:g} × {d1_in:.2f} = {sn1:.2f}"]
    sn_prov = sn1
    if model.D2_mm is not None:
        d2_in = model.D2_mm / _MM_PER_IN
        sn2 = model.a2 * d2_in * model.m2
        sn_prov += sn2
        layer_terms.append(f"{model.a2:g} × {d2_in:.2f} × {model.m2:g} = {sn2:.2f}")
    else:
        sn2 = 0.0
    if model.D3_mm is not None:
        d3_in = model.D3_mm / _MM_PER_IN
        sn3 = model.a3 * d3_in * model.m3
        sn_prov += sn3
        layer_terms.append(f"{model.a3:g} × {d3_in:.2f} × {model.m3:g} = {sn3:.2f}")
    else:
        sn3 = 0.0
    if model.D2_mm is not None or model.D3_mm is not None:
        granular_labels = []
        granular_exprs = []
        if model.D2_mm is not None:
            granular_labels.append("base")
            granular_exprs.append(r"a_2\,D_2\,m_2")
        if model.D3_mm is not None:
            granular_labels.append("subbase")
            granular_exprs.append(r"a_3\,D_3\,m_3")
        steps.append(_step(
            "Structural number of the " + " and ".join(granular_labels),
            "SN = " + " + ".join(granular_exprs),
            " + ".join(layer_terms[1:]) + f" = {sn2 + sn3:.2f}",
            round(sn2 + sn3, 2), "", "flexible-sn-layers", cite,
            note="The granular layers contribute less per millimetre than asphalt — they are cheaper, and the design trades the two.",
        ))

    # Layer stack for the diagram: the engine's own thicknesses and the
    # structural number each layer contributes.
    flex_layers = [{"name": "Asphalt surface", "thickness_mm": model.D1_mm, "sn": round(sn1, 2)}]
    if model.D2_mm is not None:
        flex_layers.append({"name": "Granular base", "thickness_mm": model.D2_mm, "sn": round(sn2, 2)})
    if model.D3_mm is not None:
        flex_layers.append({"name": "Granular subbase", "thickness_mm": model.D3_mm, "sn": round(sn3, 2)})
    flex_plot = {
        "kind": "pavement_layers",
        "layers": flex_layers,
        "sn_req": round(sn_req, 2),
        "sn_prov": round(sn_prov, 2),
        "margin": round(sn_prov - sn_req, 2),
        "utilisation": round(sn_req / sn_prov, 3) if sn_prov > 0 else None,
        "mr_mpa": round(mr_mpa, 1),
    }
    margin = sn_prov - sn_req
    utilisation = sn_req / sn_prov if sn_prov > 0 else float("inf")
    steps.append(_step(
        "Provided structural number and margin",
        r"SN = SN_1 + SN_2 + SN_3",
        " + ".join(layer_terms) + f" = {sn_prov:.2f} against SN_req = {sn_req:.2f} → margin {margin:+.2f}, utilisation {utilisation:.3f}",
        round(sn_prov, 2), "", "flexible-structural-number", cite,
        note=(f"SN = {sn_prov:.2f} ≥ SN_req = {sn_req:.2f}, so the section is adequate — "
              f"margin {margin:+.2f}"
              if sn_prov >= sn_req else
              f"SN = {sn_prov:.2f} < SN_req = {sn_req:.2f}, so the section is inadequate — "
              f"short by {-margin:.2f}; thicken a layer or raise a layer coefficient"),
    ))
    checks.assert_true("provided_adequate", sn_prov >= sn_req,
                       f"provided SN = {sn_prov:.2f} must reach required SN_req = {sn_req:.2f}")

    # ── Results, in output_keys order ────────────────────────────────────────
    results: list[dict] = [
        {"key": "Mr", "symbol": "M_r", "value": round(mr_mpa, 1), "unit": _MPA, "classification": "intermediate"},
        {"key": "Mr_psi", "symbol": "M_r", "value": round(mr_psi, 0), "unit": _PSI, "classification": "intermediate"},
        {"key": "SN_req", "symbol": "SN_{req}", "value": round(sn_req, 2), "unit": "", "classification": "result"},
        {"key": "SN_prov", "symbol": "SN", "value": round(sn_prov, 2), "unit": "", "classification": "result"},
        {"key": "margin", "symbol": "SN - SN_{req}", "value": round(margin, 2), "unit": "", "classification": "result"},
        {"key": "utilisation", "symbol": "U", "value": round(utilisation, 3), "unit": "", "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "code", "name": "Design standard", "value": "AASHTO 1993", "unit": "", "role": "given"},
        {"symbol": "W_{18}", "name": "Design ESALs", "value": f"{w18:,.0f}", "unit": "ESALs", "role": "derived" if model.upstream is not None else "given"},
        {"symbol": "CBR", "name": "Subgrade CBR", "value": f"{cbr:g}", "unit": "%", "role": "given"},
        {"symbol": "R", "name": "Design reliability", "value": f"{r_pct:g}", "unit": "%", "role": "given"},
        {"symbol": "Z_R", "name": "Standard normal deviate", "value": f"{zr:.3f}", "unit": "", "role": "derived"},
        {"symbol": "S_0", "name": "Overall standard deviation", "value": f"{s0:g}", "unit": "", "role": "given"},
        {"symbol": "\\Delta PSI", "name": "Serviceability loss", "value": f"{dpsi:g}", "unit": "", "role": "derived"},
        {"symbol": "M_r", "name": "Subgrade resilient modulus", "value": f"{mr_mpa:.1f}", "unit": _MPA, "role": "derived"},
        {"symbol": "SN_{req}", "name": "Required structural number", "value": f"{sn_req:.2f}", "unit": "", "role": "derived"},
        {"symbol": "SN", "name": "Provided structural number", "value": f"{sn_prov:.2f}", "unit": "", "role": "derived"},
        {"symbol": "SN - SN_{req}", "name": "Margin over required SN", "value": f"{margin:+.2f}", "unit": "", "role": "derived"},
        {"symbol": "U", "name": "Utilisation (SN_req / SN)", "value": f"{utilisation:.3f}", "unit": "", "role": "derived"},
    ]

    assumptions = [
        "AASHTO 1993 flexible-pavement design equation, solved for SN_req by bisection and verified by substitution",
        "subgrade modulus M_r = 10 × CBR (MPa), converted to psi for the equation",
        "drainage coefficients m₂ = m₃ = 1.0 (good drainage) unless supplied otherwise; layer coefficients are the standard AASHTO values for these materials",
        "the equation's serviceability term uses the published fixed reference (4.2 − 1.5), not the design's p0/pt",
    ]
    limitations.extend([
        "the DMRB (UK) flexible-pavement method (HD 26/06, design charts) is not implemented — no closed-form path could be verified from the standard itself",
        "layer coefficients are supplied by the user — this module does not derive them from material tests",
        "the design checks the total structural number only; individual layer thicknesses are not checked against AASHTO minimums",
    ])

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [flex_plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="transport.pavement_flexible",
            module_version=VERSION,
            formula_id="flexible-required-sn",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="transport.pavement_flexible",
        version=VERSION,
        domain="transportation",
        schema=PavementFlexibleInput,
        fn=run,
        output_keys=["Mr", "Mr_psi", "SN_req", "SN_prov", "margin", "utilisation"],
        formula_ids=[
            "flexible-subgrade-modulus",
            "flexible-required-sn",
            "flexible-sn-layer",
            "flexible-sn-layers",
            "flexible-structural-number",
        ],
    )
)
