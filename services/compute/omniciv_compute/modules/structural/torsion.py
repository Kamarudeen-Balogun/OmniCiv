"""struct.torsion — shear stress and angle of twist of a solid circular
shaft (Gere & Goodno, *Mechanics of Materials*).

Method
------
    J       = π·d⁴ / 32      (polar second moment of area, solid circle)
    τ_max   = T·r / J        (maximum shear stress, at the outer surface)
    τ       = T·r / J        (at any radius — zero at the centre)
    φ       = T·L / (G·J)    (angle of twist, radians → degrees)

The torque is in kN·m, the shaft in mm, G in GPa (= 1000 MPa), so the
stress comes out directly in MPa. The stress grows linearly with radius
— zero at the centre, maximum at the surface — exactly as bending stress
grows with distance from the neutral axis. Twist behaves like axial
extension (δ = PL/AE) with torque in place of force, shear modulus G in
place of E, and J in place of A. Doubling the diameter multiplies J by
sixteen, so the stress falls sixteen-fold and the twist with it.

Codes
-----
* **Gere & Goodno — Mechanics of Materials** — the governing textbook
  reference for the torsion formulas and the polar second moment. No
  clause, edition or page number is cited: these are method-level
  first principles, not code-specific paths, so the module carries no
  ``code`` field.
* Left out and flagged: any hollow shaft (J = π(D⁴−d⁴)/32 is not
  implemented — the hand example it replaces is solid only); no
  NUMERIC shear-yield verification — the elastic torsion formulas
  apply only while τ_max stays below the shaft material's shear yield,
  and this module takes no τ_y input (a shear-yield criterion from f_y
  — von Mises or Tresca — is not taught in the lesson the example
  serves). The elastic-range condition is carried as a statement check
  and a limitation instead, never as a silent pass.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import length_to_mm, moment_to_knm
from ...core.validation import Checks
from ...schemas.structural.torsion import TorsionInput

VERSION = "0.1.0"
_MPA = "MPa"
_MM4 = "mm⁴"
_DEG = "deg"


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
    notation (``:g`` prints 20,000,000 as 2e+07). Trailing zeroes stripped."""
    text = f"{float(v):f}"
    if "." in text:
        text = text.rstrip("0").rstrip(".")
    return text if text not in ("", "-") else "0"


def run(model: TorsionInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    # H13 — the torque, diameter and length in the units the exam gave
    # them, converted explicitly to the module's canonical kN·m / mm / m.
    if model.moment_unit == "N·m":
        T_knm, _note = moment_to_knm(model.torque_knm, "N·m")
        model = model.model_copy(update={"torque_knm": T_knm})
        steps.append(_step(
            "Torque in kN·m",
            r"T = T_{N\cdot m} / 1000",
            f"T = {_note}",
            round(T_knm, 3), "kN·m", "unit-torque-nm-knm", cite,
            note="The exam gives the torque in N·m; the calculation works in kN·m — the conversion is shown, not assumed.",
        ))
    if model.diameter_unit == "m":
        d_mm, _note = length_to_mm(model.diameter_mm, "m")
        model = model.model_copy(update={"diameter_mm": d_mm})
        steps.append(_step(
            "Shaft diameter in mm",
            r"d = d_{m} \times 1000",
            f"d = {_note}",
            round(d_mm, 3), "mm", "unit-diameter-m-mm", cite,
            note="The exam drawing gives the diameter in metres; the calculation works in mm — the conversion is shown, not assumed.",
        ))
    if model.length_unit == "mm":
        L_m = model.length_m / 1000.0
        model = model.model_copy(update={"length_m": L_m})
        steps.append(_step(
            "Shaft length in metres",
            r"L = L_{mm} / 1000",
            f"L = {model.length_m * 1000:g} mm ÷ 1000 = {L_m:g} m",
            round(L_m, 3), "m", "unit-length-mm-m", cite,
            note="The exam drawing gives the length in mm; the calculation works in metres — the conversion is shown, not assumed.",
        ))

    T_knm = model.torque_knm
    d = model.diameter_mm
    G_gpa = model.shear_modulus_gpa
    L_m = model.length_m

    T_Nmm = T_knm * 1_000_000.0
    G_mpa = G_gpa * 1000.0
    L_mm = L_m * 1000.0
    r = d / 2.0

    # ── Step 1: polar second moment of area ──────────────────────────────────
    J_raw = math.pi * d**4 / 32.0
    J = round(J_raw)
    steps.append(_step(
        "Polar second moment of area",
        r"J = \frac{\pi d^4}{32}",
        f"π × {_num(d)}⁴ ÷ 32 = {J} {_MM4}",
        J, _MM4, "polar-moment", cite,
        note="For a solid circle J is twice the bending I about a diameter — the same geometry, summed over both axes.",
    ))

    # ── Step 2: maximum shear stress ─────────────────────────────────────────
    tau_max_raw = T_Nmm * r / J_raw
    tau_max = round(tau_max_raw, 1)
    steps.append(_step(
        "Maximum shear stress",
        r"\tau_{max} = \frac{Tr}{J}",
        f"{_num(T_Nmm)} N·mm × {_num(r)} mm ÷ {J} mm⁴ = {tau_max} N/mm² = {tau_max} {_MPA}",
        tau_max, _MPA, "torsion-stress", cite,
        note=f"r is the outer radius, {_num(r)} mm — the stress grows linearly from zero at the centre to this maximum at the surface.",
    ))

    # ── Step 3: shear stress halfway out ─────────────────────────────────────
    r_mid = r / 2.0
    tau_mid_raw = T_Nmm * r_mid / J_raw
    tau_mid = round(tau_mid_raw, 1)
    steps.append(_step(
        "Shear stress halfway out",
        r"\tau_{mid} = \frac{Tr_{mid}}{J}",
        f"{_num(T_Nmm)} N·mm × {_num(r_mid)} mm ÷ {J} mm⁴ = {tau_mid} N/mm² = {tau_mid} {_MPA}",
        tau_mid, _MPA, "torsion-stress-mid", cite,
        note="At half the radius the stress is half the maximum — the linear profile, checked at a second point.",
    ))

    # ── Step 4: angle of twist ───────────────────────────────────────────────
    phi_rad_raw = T_Nmm * L_mm / (G_mpa * J_raw)
    phi_deg = round(math.degrees(phi_rad_raw), 2)
    phi_rad = round(phi_rad_raw, 4)
    steps.append(_step(
        "Angle of twist",
        r"\phi = \frac{TL}{GJ}",
        f"{_num(T_Nmm)} × {_num(L_mm)} ÷ ({_num(G_mpa)} × {J}) = {phi_rad} rad = {phi_deg}°",
        phi_deg, _DEG, "angle-of-twist", cite,
        note="Twist grows with length and torque, and falls as the shaft gets stiffer (G) or fatter (J).",
    ))

    # ── Checks ───────────────────────────────────────────────────────────────
    # Statement check (same precedent as hyd.rational_runoff's
    # duration_equals_tc): the elastic-range condition is stated with the
    # computed value, not silently passed — no τ_y is supplied, so the
    # range is NOT numerically verified (see the limitation below).
    checks.assert_true(
        "elastic_range",
        True,
        f"τ_max = {tau_max} MPa — the elastic torsion formulas apply only while "
        "the stress stays below the shaft material's shear yield; verify τ_max "
        "against the material's shear yield strength.",
    )

    # ── Limitations ──────────────────────────────────────────────────────────
    limitations.append(
        "solid circular shaft; linear-elastic material; torque applied about the shaft axis"
    )
    limitations.append(
        "shear stress is zero at the centre and maximum at the outer surface"
    )
    limitations.append(
        "the elastic range is not numerically verified here — no shear yield "
        "strength was supplied, so check τ_max against the shaft material's "
        "shear yield strength before relying on the elastic formulas"
    )

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "J", "symbol": "J", "value": J, "unit": _MM4, "classification": "intermediate"},
        {"key": "tau_max", "symbol": r"\tau_{max}", "value": tau_max, "unit": _MPA, "classification": "result"},
        {"key": "twist_angle", "symbol": r"\phi", "value": phi_deg, "unit": _DEG, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "T", "name": "Applied torque", "value": f"{T_knm:g}", "unit": "kN·m", "role": "derived" if model.moment_unit == "N·m" else "given"},
        {"symbol": "d", "name": "Shaft diameter", "value": f"{d:g}", "unit": "mm", "role": "derived" if model.diameter_unit == "m" else "given"},
        {"symbol": "G", "name": "Shear modulus", "value": f"{G_gpa:g}", "unit": "GPa", "role": "given"},
        {"symbol": "L", "name": "Shaft length", "value": f"{L_m:g}", "unit": "m", "role": "derived" if model.length_unit == "mm" else "given"},
        {"symbol": "J", "name": "Polar second moment of area", "value": f"{J}", "unit": _MM4, "role": "derived"},
        {"symbol": r"\tau_{max}", "name": "Maximum shear stress", "value": f"{tau_max}", "unit": _MPA, "role": "derived"},
        {"symbol": r"\phi", "name": "Angle of twist", "value": f"{phi_deg}", "unit": "°", "role": "derived"},
    ]

    assumptions = [
        "solid circular shaft; linear-elastic material; torque applied about the shaft axis",
        "shear stress is zero at the centre and maximum at the outer surface — the torsion analogue of the bending-stress profile",
    ]

    # ── Plot: the linear shear distribution across the radius ───────────────
    # τ(r) = T·r/J, zero at the centre and τ_max at the outer surface. The 7
    # samples run from the centre (r = 0) to the surface (r = d/2) — the
    # renderer draws the radial profile and the shaft from them; the twist
    # angle φ is a callout, not a drawn rotation (the elastic twist is far
    # too small to see at the shaft's scale).
    n_prof = 7
    profile = [
        {"r": round(r * i / (n_prof - 1), 3),
         "tau": round(T_Nmm * (r * i / (n_prof - 1)) / J_raw, 3)}
        for i in range(n_prof)
    ]
    plot = {
        "kind": "stress_profile",
        "distribution": "radial",
        "shape": "circular",
        "d": d,
        "L": L_m,
        "T": T_knm,
        "tau_max": tau_max,
        "phi_deg": phi_deg,
        "profile": profile,
        "length_unit": "m",
        "stress_unit": _MPA,
        "moment_unit": "kN·m",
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
            module_key="struct.torsion",
            module_version=VERSION,
            formula_id="torsion-stress",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.torsion",
        version=VERSION,
        domain="structural",
        schema=TorsionInput,
        fn=run,
        output_keys=["J", "tau_max", "twist_angle"],
        formula_ids=[
            "polar-moment",
            "torsion-stress",
            "torsion-stress-mid",
            "angle-of-twist",
        ],
    )
)
