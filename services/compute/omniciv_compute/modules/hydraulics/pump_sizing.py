"""hyd.pump_sizing — total dynamic head (TDH), pump power and NPSH check for a
pumped water line.

    TDH:            H  = H_static + hf + h_minor + H_residual
    water power:    P_w = ρ g Q H
    shaft power:    P  = P_w / η
    NPSH available: NPSHa = H_atm − H_vap + z_suction − h_f,suction

The friction kernel is REUSED from ``hyd.pipe_flow`` (``_evaluate``) — the
same Darcy–Weisbach / Colebrook–White / Swamee–Jain / Hazen–Williams
relations, not a copy — so a head loss computed here agrees with one
computed there for the same pipe and flow.

This module sizes the HEAD and POWER a pump must provide for a stated duty
flow. It does NOT fit a pump curve or find an operating point by
intersecting a pump curve with the system curve — no pump curve is an input
here, so no operating point is claimed. A pump whose NPSH available falls
below its NPSH required is REFUSED — status ``anomaly`` with no results at
all (like the signal-timing Y ≥ 1 refusal): the head and power the duty
needs are not reported for a duty the pump cannot run, because presenting
them reads as a sizing that passed. The steps still show how NPSHa and the
margin were reached, the failed check says why, and the parameters carry
the refusal quantities. A refused duty carries no plot either; a duty the
pump can run carries the system elevation and the head stack.

Deterministic, self-checking and fully transparent — the returned ``steps[]``
are a Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import flow_to_m3_s, upstream_step
from ...core.validation import Checks
from ...schemas.hydraulics.pump_sizing import PumpSizingInput
from .pipe_flow import _evaluate

VERSION = "0.1.0"
_M = "m"
_M2 = "m²"
_M3S = "m³/s"
_MS = "m/s"
_G = 9.81  # gravitational acceleration, m/s²
_RHO_WATER = 1000.0  # kg/m³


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


def _regime_note(Re: float, relation: str) -> str:
    """State the Reynolds comparison for the friction-factor relation used
    (mirror of hyd.pipe_flow's helper — the same kernel, the same words)."""
    if Re < 4000.0:
        return (
            f"Re = {Re:,.0f} lies in the transitional range (2300–4000), so the "
            f"{relation} relation is used anyway and the head loss is indicative — "
            "see the limitation"
        )
    return (
        f"Re = {Re:,.0f} ≥ 4000, so the flow is fully turbulent and the "
        f"{relation} relation applies"
    )


def run(model: PumpSizingInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    if model.upstream is not None:
        # H6 — the suction-line head loss carried forward from pipe flow.
        up = model.upstream
        model = model.model_copy(update={"h_f_suction": float(up.value)})
        steps.append(upstream_step(up.module_key, up.output_key, float(up.value), "m", up.label))

    # H13 — discharge and delivery-pipe dimensions in the units the exam
    # gave them, converted explicitly to the module's canonical m³/s / m.
    converted: dict[str, bool] = {"Q": False, "L": False, "D": False}
    if model.Q_unit != "m3/s":
        q_si, q_note = flow_to_m3_s(model.Q, model.Q_unit)
        model = model.model_copy(update={"Q": q_si})
        converted["Q"] = True
        steps.append(_step(
            "Discharge in m³/s",
            r"Q = Q_{given} \times \text{conversion}",
            f"Q = {q_note}",
            round(q_si, 6), _M3S, "unit-flow-to-m3s", standard_citation,
            note="The exam states the discharge in L/s; the calculation works in m³/s — the conversion is shown, not assumed.",
        ))
    if model.L_unit == "mm":
        l_m = model.L / 1000.0
        model = model.model_copy(update={"L": l_m})
        converted["L"] = True
        steps.append(_step(
            "Delivery-pipe length in metres",
            r"L = L_{mm} / 1000",
            f"L = {model.L * 1000:g} mm ÷ 1000 = {l_m:g} m",
            round(l_m, 3), _M, "unit-length-mm-m", standard_citation,
            note="The exam drawing gives the length in mm; the calculation works in metres — the conversion is shown, not assumed.",
        ))
    if model.D_unit == "mm":
        d_m = model.D / 1000.0
        model = model.model_copy(update={"D": d_m})
        converted["D"] = True
        steps.append(_step(
            "Delivery-pipe diameter in metres",
            r"D = D_{mm} / 1000",
            f"D = {model.D * 1000:g} mm ÷ 1000 = {d_m:g} m",
            round(d_m, 3), _M, "unit-diameter-mm-m", standard_citation,
            note="The exam drawing gives the diameter in mm; the calculation works in metres — the conversion is shown, not assumed.",
        ))

    method = model.method
    fmodel = model.friction_model
    Q = model.Q
    H_static = model.H_static
    H_residual = model.H_residual
    L = model.L
    D = model.D
    eps_m = model.roughness / 1000.0  # mm → m
    nu = model.nu
    C = model.hw_C
    K = model.minor_K
    eta = model.efficiency
    rho = model.rho
    is_hw = method == "hazen_williams"

    # ── 1. Delivery-pipe hydraulics — the hyd.pipe_flow kernel ───────────────
    ev = _evaluate(method, L, D, Q, eps_m, nu, C, K, fmodel)
    area = ev["A"]
    V = ev["V"]
    Re = ev["Re"]
    f = ev["f"]
    regime = ev["regime"]
    hf = ev["hf"]
    h_minor = ev["h_minor"]
    h_total = ev["h_total"]

    steps.append(_step(
        "Flow area",
        r"A = \dfrac{\pi}{4}\,D^{2}",
        f"A = (π/4)·{D:.4g}² = {area:.5f} {_M2}",
        round(area, 5), _M2, "pump_area", standard_citation,
    ))
    steps.append(_step(
        "Mean velocity (continuity)",
        r"V = \dfrac{Q}{A}",
        f"V = {Q:.5g}/{area:.5f} = {V:.4f} {_MS}",
        round(V, 4), _MS, "pump_velocity", standard_citation,
        note=(
            f"V = {V:.4f} m/s is above the usual 3 m/s guide for pumped water lines — "
            "head loss grows with V², so a larger pipe may pay for itself (see the limitation)"
            if V > 3.0
            else f"V = {V:.4f} m/s ≤ 3 m/s, inside the usual guide for pumped water lines"
        ),
    ))
    checks.non_negative("velocity_positive", V, "V")

    if is_hw:
        steps.append(_step(
            "Friction head loss (Hazen–Williams)",
            r"h_f = \dfrac{10.67\,L\,Q^{1.852}}{C^{1.852}\,D^{4.87}}",
            f"h_f = 10.67·{L:g}·{Q:.4g}^1.852/({C:g}^1.852·{D:.4g}^4.87) = {hf:.4f} {_M}",
            round(hf, 4), _M, "pump_hazen_williams", standard_citation,
            note="Hazen–Williams presumes fully turbulent water flow — no Reynolds "
                 "number is computed, so no laminar/transitional branch applies here",
        ))
        limitations.append(
            "Hazen–Williams is an empirical water-only correlation (≈10–25 °C, turbulent); "
            "for other fluids or laminar flow use the Darcy–Weisbach method."
        )
    else:
        steps.append(_step(
            "Reynolds number",
            r"Re = \dfrac{V\,D}{\nu}",
            f"Re = {V:.4f}·{D:.4g}/{nu:g} = {Re:,.0f} ({regime})",
            round(Re, 0), None, "pump_reynolds", standard_citation,
        ))
        if Re < 2300.0:
            steps.append(_step(
                "Friction factor (laminar, Hagen–Poiseuille)",
                r"f = \dfrac{64}{Re}",
                f"Re = {Re:,.0f} < 2300 ⇒ laminar; f = 64/{Re:,.0f} = {f:.5f}",
                round(f, 5), None, "pump_friction_laminar", standard_citation,
            ))
        elif fmodel == "swamee_jain":
            steps.append(_step(
                "Friction factor (Swamee–Jain, explicit)",
                r"f = \dfrac{0.25}{\left[\log_{10}\!\left(\dfrac{\varepsilon}{3.7 D} + \dfrac{5.74}{Re^{0.9}}\right)\right]^{2}}",
                f"f = 0.25/[log₁₀({eps_m / D:.3g}/3.7 + 5.74/{Re:,.0f}^0.9)]² = {f:.5f}",
                round(f, 5), None, "pump_friction_swamee_jain", standard_citation,
                note=_regime_note(Re, "Swamee–Jain"),
            ))
        else:
            steps.append(_step(
                "Friction factor (Colebrook–White, implicit)",
                r"\dfrac{1}{\sqrt f} = -2\log_{10}\!\left(\dfrac{\varepsilon}{3.7 D} + \dfrac{2.51}{Re\sqrt f}\right)",
                f"iterated for ε/D = {eps_m / D:.3g}, Re = {Re:,.0f} (seed = Swamee–Jain) → f = {f:.5f}",
                round(f, 5), None, "pump_friction_colebrook", standard_citation,
                note=_regime_note(Re, "Colebrook–White"),
            ))
        if 2300.0 <= Re < 4000.0:
            limitations.append(
                f"Re = {Re:,.0f} lies in the transitional range (2300–4000) where the friction "
                "factor is uncertain; treat the head loss as indicative."
            )
        steps.append(_step(
            "Friction head loss (Darcy–Weisbach)",
            r"h_f = f\,\dfrac{L}{D}\,\dfrac{V^{2}}{2g}",
            f"h_f = {f:.5f}·({L:g}/{D:.4g})·{V:.4f}²/(2·{_G:g}) = {hf:.4f} {_M}",
            round(hf, 4), _M, "pump_darcy_weisbach", standard_citation,
        ))
    checks.non_negative("positive_friction_loss", hf, "hf")

    # ── 2. Minor (local) losses, if any ───────────────────────────────────────
    if K > 0.0:
        steps.append(_step(
            "Minor (local) losses",
            r"h_{minor} = \textstyle\sum K\,\dfrac{V^{2}}{2g}",
            f"h_minor = {K:g}·{V:.4f}²/(2·{_G:g}) = {h_minor:.4f} {_M}",
            round(h_minor, 4), _M, "pump_minor_losses", standard_citation,
        ))

    # ── 3. Total dynamic head ─────────────────────────────────────────────────
    H = H_static + h_total + H_residual
    steps.append(_step(
        "Total dynamic head",
        r"H = H_{static} + h_f + h_{minor} + H_{residual}",
        f"H = {H_static:g} + {hf:.4f}" + (f" + {h_minor:.4f}" if K > 0.0 else "") + f" + {H_residual:g} = {H:.3f} {_M}",
        round(H, 3), _M, "pump_total_dynamic_head", standard_citation,
        note=(
            f"ΣK = {K:g} > 0, so the minor losses are part of the head the pump must provide"
            if K > 0.0
            else "ΣK = 0, so there are no minor losses — friction is the only loss in the head"
        ),
    ))
    checks.assert_true("tdh_positive", H > 0, f"total dynamic head H = {H:.3f} m must be positive")

    # ── 4. Power ──────────────────────────────────────────────────────────────
    P_w = rho * _G * Q * H / 1000.0  # kW
    steps.append(_step(
        "Water (hydraulic) power",
        r"P_w = \rho\,g\,Q\,H",
        f"P_w = {rho:g}·{_G:g}·{Q:.5g}·{H:.3f}/1000 = {P_w:.3f} kW",
        round(P_w, 3), "kW", "pump_water_power", standard_citation,
    ))
    P = P_w / eta
    eta_note = (
        " (η = 0.70 is the default assumption — replace it with the manufacturer's efficiency at the duty flow)"
        if eta == 0.70
        else f" (η = {eta:g} as supplied)"
    )
    steps.append(_step(
        "Shaft power",
        r"P = \dfrac{P_w}{\eta}",
        f"P = {P_w:.3f}/{eta:g} = {P:.3f} kW{eta_note}",
        round(P, 3), "kW", "pump_shaft_power", standard_citation,
    ))
    checks.assert_true("power_positive", P > 0, f"shaft power P = {P:.3f} kW must be positive")

    # ── 5. NPSH available vs required ─────────────────────────────────────────
    npsha = model.p_atm_head - model.p_vap_head + model.suction_static - model.h_f_suction
    steps.append(_step(
        "NPSH available",
        r"NPSH_a = H_{atm} - H_{vap} + z_{suction} - h_{f,suction}",
        f"NPSHa = {model.p_atm_head:g} − {model.p_vap_head:g} + ({model.suction_static:g}) − {model.h_f_suction:g} = {npsha:.3f} {_M}",
        round(npsha, 3), _M, "pump_npsh_available", standard_citation,
        note=(
            f"NPSHr = {model.NPSH_required:g} m was supplied, so the margin is checked in the next step"
            if model.NPSH_required is not None
            else "no NPSHr was supplied, so the margin cannot be checked — cavitation cannot be ruled out (see the limitation)"
        ),
    ))
    npsh_margin = None
    if model.NPSH_required is not None:
        npshr = model.NPSH_required
        npsh_margin = npsha - npshr
        steps.append(_step(
            "NPSH margin",
            r"\Delta NPSH = NPSH_a - NPSH_r",
            f"ΔNPSH = {npsha:.3f} − {npshr:g} = {npsh_margin:.3f} {_M}",
            round(npsh_margin, 3), _M, "pump_npsh_available", standard_citation,
            note=(
                f"ΔNPSH = {npsh_margin:.3f} m < 0, so NPSHa falls short of NPSHr — "
                "the pump cavitates and the duty is refused"
                if npsh_margin < 0
                else (
                    f"ΔNPSH = {npsh_margin:.3f} m ≥ 0, so the pump does not cavitate — "
                    "but the margin is under the usual 0.5 m allowance, so the duty is marginal"
                    if npsh_margin < 0.5
                    else f"ΔNPSH = {npsh_margin:.3f} m ≥ 0.5 m, so the pump has comfortable "
                         "head to spare — no cavitation"
                )
            ),
        ))
        checks.assert_true(
            "npsh_adequate", npsha >= npshr,
            f"NPSH available {npsha:.3f} m must reach NPSH required {npshr:g} m — otherwise the pump cavitates. "
            "Lower the pump, shorten or enlarge the suction line, or pick a pump with a lower NPSHr.",
        )
        if npsha < npshr:
            # Hard refusal, like the signal-timing Y ≥ 1 case: the duty is
            # NOT sized — no head, no power, no result at all. The steps
            # above show how NPSHa and the margin were reached; the failed
            # check says why this pump must not be run on it; the
            # parameters carry the refusal quantities (the head the duty
            # needs is there so a replacement pump can be picked).
            limitations.append(
                f"the pump CAVITATES at this duty: NPSHa = {npsha:.3f} m < NPSHr = {npshr:g} m "
                "— lower the pump, shorten or enlarge the suction line, or pick a pump with a lower NPSHr; "
                "no head or power is reported for a duty the pump cannot run"
            )
            return {
                "status": "anomaly",
                "results": [],
                "parameters": [
                    {"symbol": "Q", "name": "Duty discharge", "value": f"{Q:g}", "unit": _M3S, "role": "given"},
                    {"symbol": "H", "name": "Total dynamic head the duty needs", "value": f"{H:.3f}", "unit": _M, "role": "derived"},
                    {"symbol": "NPSH_a", "name": "NPSH available", "value": f"{npsha:.3f}", "unit": _M, "role": "derived"},
                    {"symbol": "NPSH_r", "name": "NPSH required", "value": f"{npshr:g}", "unit": _M, "role": "given"},
                    {"symbol": "ΔNPSH", "name": "NPSH margin", "value": f"{npsh_margin:.3f}", "unit": _M, "role": "derived"},
                ],
                "assumptions": [
                    "steady, incompressible, full-bore (pressurised) flow in a straight prismatic delivery pipe",
                    "the pump curve is not modelled — this module sizes the head and power for a stated duty flow, it does not find an operating point",
                    "NPSH available uses the sea-level atmospheric head (10.33 m) and the vapour-pressure head of water at 20 °C (0.24 m) unless the user states otherwise",
                    "the suction-line loss h_f,suction is taken as given (from a hyd.pipe_flow run on the suction pipe, or 0 when negligible) — it is not computed from a suction pipe here",
                ],
                "limitations": limitations,
                "steps": steps,
                "plots": [],
                "checks": checks.items,
                "provenance": provenance.build(
                    inputs=model.model_dump(),
                    module_key="hyd.pump_sizing",
                    module_version=VERSION,
                    formula_id="pump_npsh_available",
                    standard_citation=standard_citation,
                ),
            }
        if npsh_margin < 0.5:
            limitations.append(
                f"NPSH margin is only {npsh_margin:.3f} m — a 0.5 m margin over NPSHr is the usual "
                "minimum allowance for a pump that must keep running; treat this duty as marginal"
            )
    else:
        limitations.append(
            "NPSH was NOT checked — no NPSH_required was supplied, so cavitation cannot be ruled out; "
            "supply the manufacturer's NPSHr at the duty flow to enable the check"
        )

    if V > 3.0:
        limitations.append(
            f"delivery velocity V = {V:.2f} m/s is above the usual 3 m/s guide for pumped water lines — "
            "the head loss (and the power) grows with V², so a larger pipe may pay for itself"
        )

    # ── Results ───────────────────────────────────────────────────────────────
    results: list[dict] = [
        {"key": "H", "symbol": "H", "value": round(H, 3), "unit": _M, "classification": "result"},
        {"key": "hf", "symbol": "h_f", "value": round(hf, 4), "unit": _M, "classification": "result"},
    ]
    if K > 0.0:
        results.append({"key": "h_minor", "symbol": "h_minor", "value": round(h_minor, 4), "unit": _M, "classification": "result"})
    results.extend([
        {"key": "V", "symbol": "V", "value": round(V, 4), "unit": _MS, "classification": "result"},
        {"key": "P_water", "symbol": "P_w", "value": round(P_w, 3), "unit": "kW", "classification": "result"},
        {"key": "P_shaft", "symbol": "P", "value": round(P, 3), "unit": "kW", "classification": "result"},
        {"key": "NPSHa", "symbol": "NPSH_a", "value": round(npsha, 3), "unit": _M, "classification": "result"},
    ])
    if npsh_margin is not None:
        results.append({"key": "NPSH_margin", "symbol": "ΔNPSH", "value": round(npsh_margin, 3), "unit": _M, "classification": "result"})
    if not is_hw:
        results.append({"key": "Re", "symbol": "Re", "value": round(Re, 0), "unit": "", "classification": "result"})
        results.append({"key": "f", "symbol": "f", "value": round(f, 5), "unit": "", "classification": "result"})

    # ── Parameters (nomenclature) ─────────────────────────────────────────────
    parameters: list[dict] = [
        {"symbol": "Q", "name": "Duty discharge", "value": f"{Q:g}", "unit": _M3S, "role": "derived" if converted["Q"] else "given"},
        {"symbol": "H_{static}", "name": "Static lift", "value": f"{H_static:g}", "unit": _M, "role": "given"},
        {"symbol": "H_{residual}", "name": "Residual pressure head at delivery", "value": f"{H_residual:g}", "unit": _M, "role": "given"},
        {"symbol": "L", "name": "Delivery-pipe length", "value": f"{L:g}", "unit": _M, "role": "derived" if converted["L"] else "given"},
        {"symbol": "D", "name": "Delivery-pipe diameter", "value": f"{D:g}", "unit": _M, "role": "derived" if converted["D"] else "given"},
        {"symbol": "A", "name": "Flow area", "value": f"{area:.5f}", "unit": _M2, "role": "derived"},
        {"symbol": "V", "name": "Mean velocity", "value": f"{V:.4f}", "unit": _MS, "role": "derived"},
    ]
    if is_hw:
        parameters.append({"symbol": "C", "name": "Hazen–Williams coefficient", "value": f"{C:g}", "unit": "", "role": "given"})
    else:
        parameters.append({"symbol": "ε", "name": "Absolute roughness", "value": f"{model.roughness:g}", "unit": "mm", "role": "given"})
        parameters.append({"symbol": "ν", "name": "Kinematic viscosity", "value": f"{nu:g}", "unit": _M2 + "/s", "role": "given"})
        parameters.append({"symbol": "Re", "name": "Reynolds number", "value": f"{Re:,.0f}", "unit": "", "role": "derived"})
        parameters.append({"symbol": "f", "name": "Darcy friction factor", "value": f"{f:.5f}", "unit": "", "role": "derived"})
    if K > 0.0:
        parameters.append({"symbol": "ΣK", "name": "Minor-loss coefficient", "value": f"{K:g}", "unit": "", "role": "given"})
    parameters.extend([
        {"symbol": "h_f", "name": "Friction head loss", "value": f"{hf:.4f}", "unit": _M, "role": "derived"},
        {"symbol": "H", "name": "Total dynamic head", "value": f"{H:.3f}", "unit": _M, "role": "derived"},
        {"symbol": "η", "name": "Pump efficiency", "value": f"{eta:g}", "unit": "", "role": "given"},
        {"symbol": "P_w", "name": "Water power", "value": f"{P_w:.3f}", "unit": "kW", "role": "derived"},
        {"symbol": "P", "name": "Shaft power", "value": f"{P:.3f}", "unit": "kW", "role": "derived"},
        {"symbol": "NPSH_a", "name": "NPSH available", "value": f"{npsha:.3f}", "unit": _M, "role": "derived"},
    ])
    if model.NPSH_required is not None:
        parameters.append({"symbol": "NPSH_r", "name": "NPSH required", "value": f"{model.NPSH_required:g}", "unit": _M, "role": "given"})
        parameters.append({"symbol": "ΔNPSH", "name": "NPSH margin", "value": f"{npsh_margin:.3f}", "unit": _M, "role": "derived"})

    assumptions = [
        "steady, incompressible, full-bore (pressurised) flow in a straight prismatic delivery pipe",
        "the pump curve is not modelled — this module sizes the head and power for a stated duty flow, it does not find an operating point",
        "pump efficiency η = 0.70 is the default assumption when no manufacturer figure is supplied — the shaft power scales as 1/η, so replace it with the efficiency at the duty flow",
        "NPSH available uses the sea-level atmospheric head (10.33 m) and the vapour-pressure head of water at 20 °C (0.24 m) unless the user states otherwise",
        "the suction-line loss h_f,suction is taken as given (from a hyd.pipe_flow run on the suction pipe, or 0 when negligible) — it is not computed from a suction pipe here",
    ]
    if is_hw:
        assumptions.append("Hazen–Williams: water at ordinary temperature in turbulent flow (SI constant 10.67)")
    else:
        assumptions.append(f"friction factor from the {'Swamee–Jain' if fmodel == 'swamee_jain' else 'Colebrook–White'} relation; roughness and ν constant")
    limitations.extend([
        "no pump curve, so no operating point, no check that a chosen pump actually delivers the duty flow at this head, and no part-load behaviour",
    ])

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [
            {
                "kind": "pump_system",
                "format": "svg",
                "storage_path": None,
                # The duty's geometry: source surface (datum), suction lift
                # (negative suction_static — the pump sits above the source)
                # or flooded suction, static lift to delivery, and the head
                # stack that sums to the total dynamic head. The delivery
                # pipe's length L is along the pipe, not a horizontal run —
                # the elevation drawing keeps horizontal distances nominal.
                "Q": Q,
                "H_static": H_static,
                "H_residual": H_residual,
                "hf": round(hf, 4),
                "h_minor": round(h_minor, 4),
                "H": round(H, 3),
                "V": round(V, 4),
                "D": D,
                "L": L,
                "suction_static": model.suction_static,
                "h_f_suction": model.h_f_suction,
                "NPSHa": round(npsha, 3),
                "NPSHr": model.NPSH_required,
                "NPSH_margin": round(npsh_margin, 3) if npsh_margin is not None else None,
                "P_water": round(P_w, 3),
                "P_shaft": round(P, 3),
                "efficiency": eta,
                "length_unit": _M,
                "power_unit": "kW",
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="hyd.pump_sizing",
            module_version=VERSION,
            formula_id="pump_total_dynamic_head",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="hyd.pump_sizing",
        version=VERSION,
        domain="hydraulics",
        schema=PumpSizingInput,
        fn=run,
        output_keys=["H", "hf", "h_minor", "V", "P_water", "P_shaft", "NPSHa", "NPSH_margin", "Re", "f"],
        formula_ids=[
            "pump_area",
            "pump_velocity",
            "pump_reynolds",
            "pump_friction_laminar",
            "pump_friction_colebrook",
            "pump_friction_swamee_jain",
            "pump_darcy_weisbach",
            "pump_hazen_williams",
            "pump_minor_losses",
            "pump_total_dynamic_head",
            "pump_water_power",
            "pump_shaft_power",
            "pump_npsh_available",
        ],
    )
)
