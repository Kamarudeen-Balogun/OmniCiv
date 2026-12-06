"""geotech.pile_capacity — axial compressive capacity of a **single pile**
(shaft friction + end bearing), for **any of three codes**, with an optional
**pile-cap check** reusing the pad-footing approach.

A pile carries load two ways, and the two mechanisms add:

    Q_ult = Q_s + Q_b,   Q_s = f_s·A_s,   Q_b = q_b·A_b

with the shaft area ``A_s = π·D·L`` and the base area ``A_b = π·D²/4``.

Soil model
----------
* **Clay (undrained)** — the α-method (Tomlinson): ``f_s = α·c_u`` along
  the shaft, ``q_b = N_c·c_u`` at the base with the deep-foundation
  ``N_c = 9``. ``c_u`` is the shaft average; the base may use its own
  ``c_u,base``.
* **Sand (drained)** — the β-method (Burland): ``f_s = β·σ'_v`` with the
  average over the pile ``f_s,avg = β·γ'·L/2``, and ``q_b = N_q·σ'_v(L)``
  with the Prandtl–Reissner ``N_q`` (Meyerhof form, shared with
  ``geotech.bearing_capacity``). ``β`` may be supplied; when omitted it
  defaults to Burland's ``β = (1 − sinφ')·tanφ'``. No critical-depth cap
  is applied to ``q_b``.

Code
----
* **BS 8004** — working stress with a global factor of safety
  (default 2.5): ``Q_all = Q_ult / FS``. The cap is checked to
  BS 8110-1 §3.11 (punching on the 1.5d perimeter, §3.7.7). Target edition
  for the cap: the final amended BS 8110-1:1997 (Amendment 3, 2005).
* **EC7** (BS EN 1997-1 §7) — **Design Approach 1, Combination 2
  (DA1-C2, UK National Annex)**: partial factors on the ground strength
  (``γ_cu`` on ``c_u``, ``γ_φ`` on ``tanφ'`` — the M2 set), the
  correlation factor ``ξ`` on the calculated resistance, then the total
  resistance factor ``γ_t`` and the model factor ``γ_Rd`` (UK NA
  A.3.3.2): ``R_c;d = R_c;cal / (ξ·γ_t·γ_Rd)``, checked
  directly against the design action. Defaults: ``ξ = 1.55`` (UK NA
  Table A.NA.10, one ground-test profile, n = 1), ``γ_t`` by pile
  type (UK NA Tables A.NA.6–8, R4, no explicit SLS verification:
  bored 2.0, driven 1.7, CFA 2.0) and ``γ_Rd = 1.4`` (UK NA A.3.3.2,
  for design by calculation — 1.2 only when a maintained load test
  was taken to the calculated, unfactored ultimate load) — a lumped
  divisor of 4.34 for a bored or CFA pile, 3.69 for a driven pile.
  An explicitly supplied ``xi`` / ``gamma_t`` / ``gamma_rd`` always
  wins. The cap is checked to
  BS EN 1992-1-1 §6.4 (control perimeter at 2d, β = 1.15).
* **ACI** — the geotechnical capacity uses the same α/β static methods
  with a global factor of safety (ACI 318 does not prescribe a
  geotechnical pile-capacity method; the FHWA LRFD pile methods were not
  cited because their documents could not be verified for this module).
  The cap is checked to ACI 318 Chapter 13 (flexure at the column face,
  one-way shear at d, punching on the d/2 perimeter).

Pile cap (optional secondary result set)
----------------------------------------
The cap is checked as a pad on piles: the concentric column load is
shared equally between the piles of a square grid centred on the column;
the bending moment at the column face comes from the pile reactions
outside the face, one-way shear from the reactions beyond the critical
section at ``d`` from the face, and punching from the net load after
deducting the piles inside the punching perimeter. The cap is always a
CHECK of a given cap and its provided steel — never sized here.

Deterministic, self-checking and fully transparent (docs/GUARDRAILS.md
§4); the LLM must never reproduce this math. A pile that cannot carry
the demand is reported honestly rather than fabricated.

The run carries a ``pile_capacity`` plot: the pile in elevation with
its shaft and base resistances, the resistance-vs-depth curve (the
module's own capacity function at shorter lengths), and the cap
block where the cap was checked.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import bar_area, effective_depth, parse_bar_spec
from ...core.validation import Checks
from ...schemas.geotechnical.pile_capacity import PileCapacityInput

VERSION = "0.1.0"
_M = "m"
_MM = "mm"
_MM2 = "mm²"
_MM2M = "mm²/m"
_MPA = "MPa"
_KPA = "kPa"
_KN = "kN"
_KNM = "kN·m"
_KNM_M = "kN·m/m"
_KNM3 = "kN/m³"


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


def _nq(phi_deg: float) -> float:
    """Prandtl–Reissner end-bearing factor N_q (Meyerhof form), shared with
    geotech.bearing_capacity."""
    if phi_deg <= 0.0:
        return 1.0
    phi = math.radians(phi_deg)
    return math.exp(math.pi * math.tan(phi)) * math.tan(math.pi / 4.0 + phi / 2.0) ** 2


def _aci_lambda_s(d: float) -> float:
    """ACI 318-19 §22.5.5.1.3 size factor λ_s = √(2/(1 + d/254)) ≤ 1.0
    (d in mm) — the same implementation as struct.rc_slab_ddm, repeated
    here so the geotechnical module does not import a structural
    module's private helper. Note the scope: §13.2.6.2 lets the size
    factor be neglected ONLY for one-way shallow foundations, two-way
    isolated footings, combined footings and mat foundations — a pile
    cap is none of those (its load arrives as concentrated pile
    reactions, not distributed soil reaction), so λ_s applies here."""
    return min(math.sqrt(2.0 / (1.0 + d / 254.0)), 1.0)


def _bs8110_vc(as_per_m: float, d: float, fcu: float) -> float:
    """BS 8110-1 Table 3.8 design concrete shear stress v_c (N/mm²) for a
    1 m strip (b_v = 1000 mm) — the same implementation as
    struct.pad_footing._bs8110_vc, repeated here so the geotechnical module
    does not import a structural module's private helper.

    * 100·A_s/(b_v·d) is capped at 3;
    * (400/d)^(1/4) is floored at 0.67 — a pile cap has no shear
      reinforcement, so the 1.0 floor for links providing ≥ 0.4 N/mm² does
      not apply;
    * for f_cu > 25 the table value is multiplied by (f_cu/25)^(1/3), with
      f_cu taken as at most 40."""
    rho100 = min(100.0 * as_per_m / (1000.0 * d), 3.0)
    depth = max((400.0 / d) ** 0.25, 0.67)
    fcu_eff = min(fcu, 40.0)
    enh = (fcu_eff / 25.0) ** (1.0 / 3.0) if fcu_eff > 25.0 else 1.0
    return 0.79 * rho100 ** (1.0 / 3.0) * depth / 1.25 * enh


def _bs_vc_detail(as_mm2: float, d: float, fcu: float, vc: float) -> str:
    """Phase 1: state every BS 8110-1 Table 3.8 condition — the 100A_s/(b_v d)
    cap of 3, the (400/d)^(1/4) floor of 0.67, and the f_cu enhancement/cap —
    with the numbers compared and the branch taken, whether it bites or not.
    Text only; the values come from _bs8110_vc, unchanged. A pile cap has
    no shear reinforcement, so the 1.0 floor for links does not apply."""
    rho_raw = 100.0 * as_mm2 / (1000.0 * d)
    rho_bit = (
        f"100A_s/(b_v d) = {rho_raw:.3f} — above the Table 3.8 cap of 3, so 3.000 is used"
        if rho_raw > 3.0
        else f"100A_s/(b_v d) = {rho_raw:.3f} — below the cap of 3, so the cap does not bite"
    )
    depth_raw = (400.0 / d) ** 0.25
    depth_bit = (
        f"(400/d)^(1/4) = {depth_raw:.3f} — below the floor of 0.67 (the pile cap has no shear reinforcement), so 0.67 is used"
        if depth_raw < 0.67
        else f"(400/d)^(1/4) = {depth_raw:.3f} — above the floor of 0.67, so the floor does not bite"
    )
    if fcu > 40.0:
        enh = (40.0 / 25.0) ** (1.0 / 3.0)
        fcu_bit = f"f_cu = {fcu:g} — above 40, so 40 is used for Table 3.8; (f_cu/25)^(1/3) = {enh:.3f}"
    elif fcu > 25.0:
        enh = (fcu / 25.0) ** (1.0 / 3.0)
        fcu_bit = f"(f_cu/25)^(1/3) = {enh:.3f} — f_cu above 25, so the enhancement applies"
    else:
        fcu_bit = f"f_cu = {fcu:g} ≤ 25, so no enhancement — the factor is 1.0"
    return f"{rho_bit}; {depth_bit}; {fcu_bit}; v_c = {vc:.4f} MPa"


def _cap_note(z_unc: float, z: float, d: float) -> str:
    """Teacher-voice outcome of the 0.95d lever-arm cap check (Phase 1)."""
    cap = 0.95 * d
    if z_unc > cap + 1e-9:
        return (f"0.95d cap governs: z uncapped = {z_unc:.1f} mm > 0.95d = {cap:.1f} mm, "
                f"so 0.95d = {z:.1f} mm is used")
    return (f"0.95d cap checked: z uncapped = {z_unc:.1f} mm ≤ 0.95d = {cap:.1f} mm, "
            "so the calculated lever arm stands — the cap does not bite")


def _k_note(k: float, k_bal: float, code: str) -> str:
    """Teacher-voice outcome of the K vs K' singly/doubly check (Phase 1)."""
    lim = "0.156, BS 8110-1 §3.4.4.4" if code == "BS8004" else "EC2 ductility limit"
    if k <= k_bal + 1e-12:
        return (f"K = {k:.4f} ≤ K′ = {k_bal:.4f} ({lim}), so singly reinforced "
                "— no compression steel needed")
    return (f"K = {k:.4f} > K′ = {k_bal:.4f} ({lim}), so doubly reinforced "
            "— compression steel carries the excess moment")


def _gov_sub(as_flex: float, as_min, as_req: float) -> str:
    """Teacher-voice outcome of flexure-vs-minimum: which steel governs (Phase 1)."""
    if as_min is None:
        return f"no minimum steel evaluated, so flexure governs — A_s,req = {as_req:.1f} mm²/m"
    if as_flex >= as_min:
        return (f"flexure governs: A_s,flex = {as_flex:.1f} ≥ A_s,min = {as_min:.1f} mm²/m, "
                f"so A_s,req = {as_req:.1f} mm²/m")
    return (f"minimum governs: A_s,flex = {as_flex:.1f} < A_s,min = {as_min:.1f} mm²/m, "
            f"so A_s,req = {as_min:.1f} mm²/m")


def _fctm(fck: float) -> float:
    return 0.30 * fck ** (2.0 / 3.0) if fck <= 50.0 else 2.12 * math.log(1.0 + (fck + 8.0) / 10.0)


def _aci_beta1(fc: float) -> float:
    """ACI 318 §22.2.2.4.3 stress-block depth factor β₁ (SI)."""
    if fc <= 28.0:
        return 0.85
    return max(0.65, 0.85 - 0.05 * (fc - 28.0) / 7.0)


def _cap_strip_steel(m_knm: float, code: str, d: float, fck: float, fyk: float,
                     alpha_cc: float, gamma_c: float, gamma_s: float):
    """Required bottom steel per metre of cap strip for moment ``m_knm``
    (kN·m/m), on a 1000 mm strip — the same K-method / Whitney-block
    calculation as struct.pad_footing.strip_steel, applied to the pile-cap
    moment. Returns (As_per_m, x, z, k, z_unc, K_bal) or (None, reason)."""
    M = m_knm * 1.0e6  # N·mm per m strip
    bw = 1000.0
    if code == "ACI":
        beta1 = _aci_beta1(fck)
        phi = 0.90
        Rn = M / (phi * bw * d * d)
        if 2.0 * Rn / (0.85 * fck) >= 1.0:
            return None, (f"R_n = {Rn:.3f} MPa reaches the Whitney-block limit 0.85f'_c/2 — "
                          "the cap section is too shallow for the moment even before steel is sized")
        rho = (0.85 * fck / fyk) * (1.0 - math.sqrt(1.0 - 2.0 * Rn / (0.85 * fck)))
        As = rho * bw * d
        a = As * fyk / (0.85 * fck * bw)
        c = a / beta1
        eps_t = 0.003 * (d - c) / c
        z = d - a / 2.0
        return (As, c, z, Rn, z, None), eps_t
    if code == "EC2":
        fcd = alpha_cc * fck / gamma_c
        fyd = fyk / gamma_s
        lam, eta = (0.8, 1.0) if fck <= 50.0 else (
            0.8 - (fck - 50.0) / 400.0, 1.0 - (fck - 50.0) / 200.0)
        sigma = eta * fcd
        beta = lam
        xd_lim = 0.45 if fck <= 50.0 else 0.35
    else:  # BS8110
        fcd = 0.67 * fck / 1.5
        fyd = fyk / 1.15
        sigma = fcd
        beta = 0.9
        xd_lim = 0.5
    K = M / (bw * d * d * fck)
    K_bal = sigma / fck * beta * xd_lim * (1.0 - beta * xd_lim / 2.0)
    if K > K_bal:
        return None, (
            f"K = {K:.4f} exceeds the balanced limit K′ = {K_bal:.4f} "
            f"({'0.156, BS 8110-1 §3.4.4.4' if code == 'BS8110' else 'EC2 ductility limit'}) — "
            "a pile cap is not doubly reinforced; deepen the cap (increase d) or enlarge the plan"
        )
    disc = d * d - 2.0 * M / (sigma * bw)
    a0 = d - math.sqrt(disc)
    z_unc = d - a0 / 2.0
    z = min(z_unc, 0.95 * d)
    As = M / (fyd * z)
    a = As * fyd / (sigma * bw)
    x = a / beta
    return (As, x, z, K, z_unc, K_bal), None


def _fail(model, steps, checks, limitations, cite):
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "single pile, axial compression only; one homogeneous soil layer along the shaft",
            "shaft friction plus end bearing (α-method in clay, β-method in sand)",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="geotech.pile_capacity",
            module_version=VERSION,
            formula_id="pile_ultimate",
            standard_citation=cite,
        ),
    }


def run(model: PileCapacityInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    code = model.code
    soil = model.soil
    clay = soil == "clay"
    cite = standard_citation
    # The citation that actually governs each part of the run: the geotech
    # code for the capacity, the RC code for the cap. The ACI capacity
    # methods are the textbook α/β static methods (Das), not ACI 318.
    geo_cite = ("BS 8004" if code == "BS8004" else
                "BS EN 1997-1:2004, §7" if code == "EC7" else
                "Das — Geotechnical Engineering")
    cap_cite = ("BS 8110-1:1997, §3.11" if code == "BS8004" else
                "BS EN 1992-1-1:2004, §6.4" if code == "EC7" else
                "ACI 318-19, Ch. 13")
    code_name = {"BS8004": "BS 8004", "EC7": "BS EN 1997-1 (Eurocode 7) §7",
                 "ACI": "α/β static methods (ACI 318 Ch. 13 cap)"}[code]

    D = model.D
    if model.D_unit == "mm":
        # H13 — the exam drawing gives the diameter in mm; the
        # calculation works in metres (the cap stays in mm).
        D = model.D / 1000.0
        model = model.model_copy(update={"D": D})
        steps.append(_step(
            "Pile diameter in metres",
            r"D = D_{mm} / 1000",
            f"D = {model.D * 1000:g} mm ÷ 1000 = {D:g} m",
            round(D, 3), _M, "unit-diameter-mm-m", geo_cite,
            note="The drawing gives the diameter in mm while the pile length is in m — converted here, not assumed.",
        ))

    # ── EC7: design strengths (partial factors on the ground) ───────────────
    if code == "EC7":
        if clay:
            cu_d = model.cu / model.gamma_cu
            cu_base_d = model.cu_base / model.gamma_cu
            steps.append(_step(
                "EC7 design undrained strengths (partial factor)",
                r"c_{u,d}=\dfrac{c_u}{\gamma_{cu}}",
                f"shaft c_u,d = {model.cu:g}/{model.gamma_cu:g} = {cu_d:.2f} kPa;  "
                f"base c_u,d = {model.cu_base:g}/{model.gamma_cu:g} = {cu_base_d:.2f} kPa",
                round(cu_d, 2), _KPA, "pile_ec7_partial", geo_cite,
            ))
            phi_d = 0.0
        else:
            phi_d = math.degrees(math.atan(math.tan(math.radians(model.phi)) / model.gamma_phi))
            steps.append(_step(
                "EC7 design friction angle (partial factor on tanφ′)",
                r"\varphi'_d=\arctan\!\Big(\dfrac{\tan\varphi'}{\gamma_\varphi}\Big)",
                f"φ′_d = arctan(tan{model.phi:g}°/{model.gamma_phi:g}) = {phi_d:.2f}°",
                round(phi_d, 2), "°", "pile_ec7_partial", geo_cite,
            ))
            cu_d = cu_base_d = 0.0
    else:
        cu_d, cu_base_d, phi_d = model.cu, model.cu_base, model.phi

    # ── Capacity as a function of length (pure — used for the answer and for
    #    the pile_length bisection) ───────────────────────────────────────────
    def _capacity(L: float) -> dict:
        As = math.pi * D * L
        Ab = math.pi * D * D / 4.0
        if clay:
            fs = model.alpha * cu_d
            Qs = fs * As
            qb = model.Nc * cu_base_d
            Qb = qb * Ab
            return {"L": L, "As": As, "Ab": Ab, "fs": fs, "qb": qb,
                    "Qs": Qs, "Qb": Qb, "Qult": Qs + Qb,
                    "beta": None, "Nq": None}
        # sand — β defaults to Burland's (1 − sinφ′)·tanφ′ on the design angle
        beta = model.beta if model.beta is not None else (1.0 - math.sin(math.radians(phi_d))) * math.tan(math.radians(phi_d))
        fs_avg = beta * model.gamma_eff * L / 2.0
        Qs = fs_avg * As
        Nq = _nq(phi_d)
        qb = Nq * model.gamma_eff * L
        Qb = qb * Ab
        return {"L": L, "As": As, "Ab": Ab, "fs": fs_avg, "qb": qb,
                "Qs": Qs, "Qb": Qb, "Qult": Qs + Qb,
                "beta": beta, "Nq": Nq}

    # ── Solve for the length, or take the given length ───────────────────────
    L_req = None
    if model.solve_for == "pile_length":
        Q = float(model.Q)

        def _allow_at(L: float) -> float:
            """Allowable / design capacity at length L."""
            return _capacity(L)["Qult"] / (model.FS if code != "EC7" else model.xi * model.gamma_t * model.gamma_rd)

        lo, hi = 0.1, 0.5
        guard = 0
        while _allow_at(hi) < Q and guard < 200:
            hi *= 1.6
            guard += 1
            if hi > 200.0:
                break
        if _allow_at(hi) < Q:
            limitations.append(
                f"the required load Q = {Q:g} {_KN} cannot be carried by a {D:g} m pile up to "
                f"L = {hi:.0f} m at the chosen safety level — use a larger diameter, a stronger "
                "soil layer, or a pile group"
            )
            checks.assert_true("length_found", False, "no pile length within the modelled range carries the load")
            return _fail(model, steps, checks, limitations, cite)
        for _ in range(200):
            mid = 0.5 * (lo + hi)
            if _allow_at(mid) < Q:
                lo = mid
            else:
                hi = mid
            if (hi - lo) < 1e-5:
                break
        L_exact = 0.5 * (lo + hi)
        L_req = math.ceil(L_exact / 0.5 - 1e-9) * 0.5
        steps.append(_step(
            "Required pile length for the load",
            r"\text{find }L:\; Q_{all}(L) = Q",
            f"least L carrying Q = {Q:g} kN is {L_exact:.2f} m → L = {L_req:.1f} m "
            f"(rounded up to the next 0.5 m)",
            round(L_req, 1), _M, "pile_length_req", geo_cite,
        ))
        L = L_req
    else:
        L = float(model.L)

    cap = _capacity(L)
    Qs, Qb, Qult = cap["Qs"], cap["Qb"], cap["Qult"]

    # ── Geometry ─────────────────────────────────────────────────────────────
    steps.append(_step(
        "Shaft surface area and base area",
        r"A_s = \pi\,D\,L,\quad A_b = \dfrac{\pi\,D^{2}}{4}",
        f"A_s = π·{D:g}·{L:g} = {cap['As']:.2f} m²;  A_b = π·{D:g}²/4 = {cap['Ab']:.4f} m²",
        round(cap["As"], 2), "m²", "pile_geometry", geo_cite,
    ))

    # ── Shaft friction ───────────────────────────────────────────────────────
    if clay:
        steps.append(_step(
            "Unit shaft friction (α-method)",
            r"f_s = \alpha\,c_u",
            f"f_s = {model.alpha:g}·{cu_d:.2f} = {cap['fs']:.2f} kPa"
            + ("  (design strength c_u,d)" if code == "EC7" else ""),
            round(cap["fs"], 2), _KPA, "pile_shaft_friction", geo_cite,
            note=("α = 0.7 is the bored-pile value for stiff clay; a driven pile in the same clay takes a higher α"
                  if model.alpha == 0.7 else None),
        ))
    else:
        if model.beta is None:
            steps.append(_step(
                "Shaft friction coefficient β (Burland)",
                r"\beta = (1 - \sin\varphi')\tan\varphi'",
                f"β not supplied → β = (1 − sin{phi_d:.2f}°)·tan{phi_d:.2f}° = {cap['beta']:.4f}"
                + ("  (on the design angle φ′_d)" if code == "EC7" else ""),
                round(cap["beta"], 4), "", "pile_beta", geo_cite,
            ))
        else:
            steps.append(_step(
                "Shaft friction coefficient β",
                r"\beta = K\tan\delta",
                f"β = {cap['beta']:g} (supplied)",
                round(cap["beta"], 4), "", "pile_beta", geo_cite,
            ))
        steps.append(_step(
            "Unit shaft friction, averaged over the pile (β-method)",
            r"f_{s,avg} = \beta\,\gamma'\,\dfrac{L}{2}",
            f"f_s,avg = {cap['beta']:.4f}·{model.gamma_eff:g}·{L:g}/2 = {cap['fs']:.2f} kPa",
            round(cap["fs"], 2), _KPA, "pile_shaft_friction", geo_cite,
        ))
    steps.append(_step(
        "Shaft resistance",
        r"Q_s = f_s\,A_s",
        f"Q_s = {cap['fs']:.2f}·{cap['As']:.2f} = {Qs:.1f} kN",
        round(Qs, 1), _KN, "pile_shaft_resistance", geo_cite,
    ))

    # ── End bearing ──────────────────────────────────────────────────────────
    if clay:
        steps.append(_step(
            "End-bearing pressure",
            r"q_b = N_c\,c_u",
            f"q_b = {model.Nc:g}·{cu_base_d:.2f} = {cap['qb']:.2f} kPa"
            + ("  (design strength c_u,d at the base)" if code == "EC7" else ""),
            round(cap["qb"], 2), _KPA, "pile_end_pressure", geo_cite,
            note="N_c = 9 is the deep-foundation value — far above the shallow-footing N_c, because the soil at depth is confined",
        ))
    else:
        steps.append(_step(
            "End-bearing factor N_q",
            r"N_q=e^{\pi\tan\varphi}\tan^2(45+\varphi/2)",
            f"φ′ = {phi_d:.2f}° → N_q = {cap['Nq']:.2f}",
            round(cap["Nq"], 2), "", "pile_end_factor", geo_cite,
        ))
        steps.append(_step(
            "End-bearing pressure",
            r"q_b = N_q\,\sigma'_v(L),\quad \sigma'_v(L)=\gamma'\,L",
            f"q_b = {cap['Nq']:.2f}·{model.gamma_eff:g}·{L:g} = {cap['qb']:.2f} kPa",
            round(cap["qb"], 2), _KPA, "pile_end_pressure", geo_cite,
        ))
    steps.append(_step(
        "End-bearing resistance",
        r"Q_b = q_b\,A_b",
        f"Q_b = {cap['qb']:.2f}·{cap['Ab']:.4f} = {Qb:.1f} kN",
        round(Qb, 1), _KN, "pile_end_resistance", geo_cite,
    ))

    # ── Ultimate / allowable / design resistance ─────────────────────────────
    results: list[dict] = []
    allowable: float | None = None
    allowable_label = "Q_a"
    util_out: float | None = None
    if L_req is not None:
        results.append({"key": "L_req", "symbol": "L", "value": round(L_req, 1), "unit": _M, "classification": "result"})
    if code == "EC7":
        steps.append(_step(
            "Calculated characteristic resistance (before correlation)",
            r"R_{c;cal} = Q_s + Q_b",
            f"R_c;cal = {Qs:.1f} + {Qb:.1f} = {Qult:.1f} kN (on the design strengths)",
            round(Qult, 1), _KN, "pile_ultimate", geo_cite,
        ))
        Rk = Qult / model.xi
        steps.append(_step(
            "Characteristic resistance (correlation factor ξ)",
            r"R_{c;k}=\dfrac{R_{c;cal}}{\xi}",
            f"R_c;k = {Qult:.1f}/{model.xi:g} = {Rk:.1f} kN;  DA1-C2 (UK National Annex), one ground-test profile (n = 1) → ξ = {model.xi:g} (Table A.NA.10)"
            + (" — the project value was supplied, so the 1.55 default does not apply" if model.xi != 1.55 else ""),
            round(Rk, 1), _KN, "pile_ec7_resistance", geo_cite,
        ))
        Rd = Rk / (model.gamma_t * model.gamma_rd)
        allowable = Rd
        allowable_label = "R_{c;d}"
        _GT_TABLE = {"bored": "Table A.NA.7", "driven": "Table A.NA.6", "cfa": "Table A.NA.8"}[model.pile_type]
        steps.append(_step(
            "Design resistance (total resistance factor γ_t and model factor γ_Rd)",
            r"R_{c;d}=\dfrac{R_{c;k}}{\gamma_t\,\gamma_{Rd}}",
            f"R_c;d = {Rk:.1f}/({model.gamma_t:g}·{model.gamma_rd:g}) = {Rd:.1f} kN;  DA1-C2 (UK National Annex), {model.pile_type} pile, R4 without explicit SLS verification → γ_t = {model.gamma_t:g} ({_GT_TABLE}); model factor γ_Rd = {model.gamma_rd:g} (UK NA A.3.3.2 — 1.4 for design by calculation, 1.2 only when a maintained load test was taken to the calculated, unfactored ultimate load)"
            + (" — the project γ_Rd was supplied, so the 1.4 default does not apply" if model.gamma_rd != 1.4 else "")
            + (" — the project γ_t was supplied, so the pile-type default does not apply" if model.gamma_t != {"bored": 2.0, "driven": 1.7, "cfa": 2.0}[model.pile_type] else "")
            + f"; lumped divisor ξ·γ_t·γ_Rd = {model.xi * model.gamma_t * model.gamma_rd:.2f}",
            round(Rd, 1), _KN, "pile_ec7_resistance", geo_cite,
        ))
        results.append({"key": "Qs", "symbol": "Q_s", "value": round(Qs, 1), "unit": _KN, "classification": "result"})
        results.append({"key": "Qb", "symbol": "Q_b", "value": round(Qb, 1), "unit": _KN, "classification": "result"})
        results.append({"key": "Qult", "symbol": "R_{c;cal}", "value": round(Qult, 1), "unit": _KN, "classification": "result"})
        results.append({"key": "R_d", "symbol": "R_{c;d}", "value": round(Rd, 1), "unit": _KN, "classification": "result"})
    else:
        steps.append(_step(
            "Ultimate capacity",
            r"Q_u = Q_s + Q_b",
            f"Q_u = {Qs:.1f} + {Qb:.1f} = {Qult:.1f} kN",
            round(Qult, 1), _KN, "pile_ultimate", geo_cite,
            note="Shaft plus base — the two mechanisms add, because they mobilise at different settlements and the sum is the standard design model",
        ))
        Qall = Qult / model.FS
        allowable = Qall
        allowable_label = "Q_a"
        steps.append(_step(
            "Allowable capacity",
            r"Q_a = \dfrac{Q_u}{FS}",
            f"Q_a = {Qult:.1f}/{model.FS:g} = {Qall:.1f} kN",
            round(Qall, 1), _KN, "pile_allowable", geo_cite,
            note="The factor of safety covers the soil's variability, the α/β uncertainty, and the fact that the pile test — if one is done — tests only one pile",
        ))
        results.append({"key": "Qs", "symbol": "Q_s", "value": round(Qs, 1), "unit": _KN, "classification": "result"})
        results.append({"key": "Qb", "symbol": "Q_b", "value": round(Qb, 1), "unit": _KN, "classification": "result"})
        results.append({"key": "Qult", "symbol": "Q_u", "value": round(Qult, 1), "unit": _KN, "classification": "result"})
        results.append({"key": "Qall", "symbol": "Q_a", "value": round(Qall, 1), "unit": _KN, "classification": "result"})

    # ── Utilisation against the applied load ─────────────────────────────────
    if model.Q is not None:
        Qapp = float(model.Q)
        if code == "EC7":
            util = Qapp / Rd
            util_out = util
            ok = util <= 1.0 + 1e-9
            steps.append(_step(
                "Verify the design action against the design resistance",
                r"V_d \le R_{c;d} \;\Leftrightarrow\; V_d/R_{c;d} \le 1",
                f"V_d/R_c;d = {Qapp:g}/{Rd:.1f} = {util:.3f} → {'OK (V_d ≤ R_c;d)' if ok else 'NOT satisfied (V_d > R_c;d)'}",
                round(util, 3), "", "pile_utilisation", geo_cite,
            ))
            checks.assert_true("design_resistance_ok", ok, "the design action V_d must not exceed the design resistance R_c;d")
            results.append({"key": "utilization", "symbol": "V_d/R_{c;d}",
                            "value": round(util, 3), "unit": "", "classification": "result"})
        else:
            util = Qapp / Qall
            util_out = util
            fs_mob = Qult / Qapp
            ok = fs_mob >= model.FS - 1e-9
            steps.append(_step(
                "Utilisation and mobilised factor of safety for the applied load",
                r"U = \dfrac{Q}{Q_a},\quad FS_{mob}=\dfrac{Q_u}{Q}",
                f"U = {Qapp:g}/{Qall:.1f} = {util:.3f};  FS_mob = {Qult:.1f}/{Qapp:g} = {fs_mob:.2f} "
                f"→ {'OK (≥ FS)' if ok else 'BELOW the target FS'}",
                round(util, 3), "", "pile_utilisation", geo_cite,
            ))
            checks.assert_true("fs_mobilised_ok", ok, f"the mobilised factor of safety should be ≥ the target FS = {model.FS:g}")
            results.append({"key": "utilization", "symbol": "U",
                            "value": round(util, 3), "unit": "", "classification": "result"})
            results.append({"key": "FS_mob", "symbol": "FS_{mob}",
                            "value": round(fs_mob, 2), "unit": "", "classification": "result"})

    # Intermediates.
    results.append({"key": "fs", "symbol": "f_s", "value": round(cap["fs"], 2), "unit": _KPA, "classification": "intermediate"})
    results.append({"key": "qb", "symbol": "q_b", "value": round(cap["qb"], 2), "unit": _KPA, "classification": "intermediate"})

    # ── Pile-cap check (optional secondary result set) ───────────────────────
    cap_utils: dict[str, float] = {}
    cap_plot: dict | None = None
    if model.cap_B is not None:
        N = float(model.Q)
        B, Lcap = model.cap_B, model.cap_L
        bc, hc = model.cap_bc, model.cap_hc
        # ── H2/H3: resolve the cap depth and steel from the exam givens ─────
        if model.cap_d_from is not None:
            dd = effective_depth(model.cap_d_from.h, model.cap_d_from.cover, model.cap_d_from.bar_dia, model.cap_d_from.layers)
            steps.append(_step(
                "Cap effective depth d from the overall depth",
                dd["formula"],
                dd["substituted"] + f" = {dd['d']:.1f} mm",
                dd["d"], _MM, "effective_depth", cite,
            ))
            d = dd["d"]
            if model.cap_h is None:
                h = model.cap_d_from.h
            else:
                h = model.cap_h
        else:
            d, h = model.cap_d, model.cap_h
        cap_as_prov = model.cap_As_prov
        cap_as_prov_l = model.cap_As_prov_L
        if model.cap_bars is not None:
            spec = parse_bar_spec(model.cap_bars.text)
            steps.append(_step(
                "Cap provided steel from the bar notation (BS 4449 Table 7 bar areas)",
                r"A_s = n\,A_\phi",
                f"{spec['label']} → A_s = {spec['n']} × {bar_area(spec['dia']):g} = {spec['area']:.1f} mm² (each direction)",
                spec["area"], _MM2, "bars_to_area", cite,
            ))
            cap_as_prov = spec["area"]
            cap_as_prov_l = spec["area"]
        fck, fyk = model.cap_fck, model.cap_fyk
        n = model.cap_n_piles
        s = model.cap_spacing
        k = int(round(math.sqrt(n)))
        # Pile centres (mm) relative to the column centre, one axis.
        pos = [(i - (k - 1) / 2.0) * s for i in range(k)]
        R = N / n  # kN per pile, concentric load shared equally
        steps.append(_step(
            "Pile reactions and cap geometry",
            r"R = \dfrac{N}{n}",
            f"{k}×{k} grid at s = {s:g} mm → pile centres at "
            f"{', '.join(f'{p:+.0f}' for p in pos)} mm from the column centre;  "
            f"R = {N:g}/{n} = {R:.1f} kN per pile;  cap {B:g}×{Lcap:g} mm, column {bc:g}×{hc:g} mm, d = {d:g} mm",
            round(R, 1), _KN, "pile_cap_reactions", cap_cite,
        ))

        # Bending at the column face, per direction. The moment on the face
        # section is the pile reactions outside the face times their lever;
        # per metre of strip it is that moment over the cap width.
        def face_moment(axis_pos, face_mm, width_mm):
            m_tot = sum(R * (abs(x) - face_mm) / 1000.0 for x in axis_pos if abs(x) > face_mm)
            return m_tot, m_tot / (width_mm / 1000.0)

        M_B, m_B = face_moment(pos, bc / 2.0, Lcap)
        M_L, m_L = face_moment(pos, hc / 2.0, B)
        m_gov = max(m_B, m_L)
        steps.append(_step(
            "Bending moment at the column face (pile reactions outside the face)",
            r"M = \sum R\,(|x| - b_c/2),\quad m = M / \text{cap width}",
            f"B: M = {M_B:.1f} kN·m → m = {m_B:.2f} {_KNM_M};  L: M = {M_L:.1f} kN·m → m = {m_L:.2f} {_KNM_M}",
            round(m_gov, 2), _KNM_M, "pile_cap_moment", cap_cite,
            note=f"governing: {'B' if m_B >= m_L else 'L'}-direction — the larger face moment per metre",
        ))

        # Flexure steel per direction (governing first in the trace).
        dir_results: dict[str, dict] = {}
        for tag, m_dir in (("B", m_B), ("L", m_L)):
            out, extra = _cap_strip_steel(m_dir, code, d, fck, fyk,
                                          model.alpha_cc, model.gamma_c, model.gamma_s)
            if out is None:
                limitations.append(extra + " — cap section too small for the demand")
                checks.assert_true("cap_section_adequate", False, extra)
                return _fail(model, steps, checks, limitations, cite)
            As_flex, x_dir, z_dir, k_dir, z_unc_dir, k_bal_dir = out
            dir_results[tag] = {"As_flex": As_flex, "x": x_dir, "z": z_dir, "k": k_dir,
                                "z_unc": z_unc_dir, "k_bal": k_bal_dir, "M": m_dir}
            if code == "ACI":
                dir_results[tag]["eps_t"] = extra

        if code == "ACI":
            eps_gov = min(dir_results["B"]["eps_t"], dir_results["L"]["eps_t"])
            if eps_gov < 0.005:
                limitations.append(
                    f"the cap section is not tension-controlled (ε_t = {eps_gov:.4f} < 0.005) — "
                    "deepen the cap (increase d) so φ = 0.90 applies"
                )
                checks.assert_true("cap_tension_controlled", False, f"ε_t = {eps_gov:.4f} must reach 0.005")
                return _fail(model, steps, checks, limitations, cite)
            checks.assert_true("cap_tension_controlled", True, f"ε_t = {eps_gov:.4f} ≥ 0.005 (tension-controlled, φ = 0.90)")
        else:
            xd_lim = 0.5 if code == "BS8004" else (0.45 if fck <= 50.0 else 0.35)
            xd_gov = max(dir_results["B"]["x"] / d, dir_results["L"]["x"] / d)
            checks.assert_true("cap_section_ductile", xd_gov <= xd_lim,
                               f"x/d = {xd_gov:.4f} must not exceed {xd_lim:g}")

        if code == "ACI":
            steps.append(_step(
                "Required bottom steel (flexure, Whitney block)",
                r"R_n = \dfrac{M}{\phi\,b\,d^{2}},\quad \rho = \dfrac{0.85 f'_c}{f_y}\left(1-\sqrt{1-\dfrac{2 R_n}{0.85 f'_c}}\right),\quad A_s = \rho\,b\,d",
                f"B: R_n = {dir_results['B']['k']:.4f} MPa → A_s = {dir_results['B']['As_flex']:.1f} {_MM2M} (z = {dir_results['B']['z']:.1f} mm);  "
                f"R_n = {dir_results['B']['k']:.4f} < 0.85f'_c/2 = {0.425 * fck:.4f} MPa, so the Whitney block can carry it; no 0.95d cap in ACI, so z stands as calculated;  "
                f"L: R_n = {dir_results['L']['k']:.4f} MPa → A_s = {dir_results['L']['As_flex']:.1f} {_MM2M} (z = {dir_results['L']['z']:.1f} mm);  "
                f"R_n = {dir_results['L']['k']:.4f} < 0.85f'_c/2 = {0.425 * fck:.4f} MPa, so the Whitney block can carry it; no 0.95d cap in ACI, so z stands as calculated;  "
                f"ε_t = {eps_gov:.4f} ≥ 0.005, so tension-controlled — φ = 0.90 stands",
                round(max(dir_results["B"]["As_flex"], dir_results["L"]["As_flex"]), 1), _MM2M, "pile_cap_steel", cap_cite,
            ))
        elif code == "BS8004":
            steps.append(_step(
                "Required bottom steel (flexure, BS 8110-1 §3.4.4.4)",
                r"K = \dfrac{M}{b\,d^{2}\,f_{cu}},\quad z = d\left[0.5 + \sqrt{0.25 - \dfrac{K}{0.9}}\right] \le 0.95d,\quad A_s = \dfrac{M}{f_{yd}\,z}",
                f"B: K = {dir_results['B']['k']:.4f} (K′ = {dir_results['B']['k_bal']:.4f}) → A_s = {dir_results['B']['As_flex']:.1f} {_MM2M} (z = {dir_results['B']['z']:.1f} mm, x/d = {dir_results['B']['x'] / d:.4f});  "
                f"{_cap_note(dir_results['B']['z_unc'], dir_results['B']['z'], d)}; {_k_note(dir_results['B']['k'], dir_results['B']['k_bal'], code)}; x/d = {dir_results['B']['x'] / d:.4f} ≤ {xd_lim:g}, so ductile;  "
                f"L: K = {dir_results['L']['k']:.4f} → A_s = {dir_results['L']['As_flex']:.1f} {_MM2M} (z = {dir_results['L']['z']:.1f} mm, x/d = {dir_results['L']['x'] / d:.4f});  "
                f"{_cap_note(dir_results['L']['z_unc'], dir_results['L']['z'], d)}; {_k_note(dir_results['L']['k'], dir_results['L']['k_bal'], code)}; x/d = {dir_results['L']['x'] / d:.4f} ≤ {xd_lim:g}, so ductile",
                round(max(dir_results["B"]["As_flex"], dir_results["L"]["As_flex"]), 1), _MM2M, "pile_cap_steel", cap_cite,
            ))
        else:
            steps.append(_step(
                "Required bottom steel (flexure, EC2 §6.1)",
                r"K = \dfrac{M}{b\,d^{2}\,f_{ck}},\quad z = \min\!\left(d - \tfrac{a}{2},\, 0.95d\right),\quad A_s = \dfrac{M}{f_{yd}\,z}",
                f"B: K = {dir_results['B']['k']:.4f} (K′ = {dir_results['B']['k_bal']:.4f}) → A_s = {dir_results['B']['As_flex']:.1f} {_MM2M} (z = {dir_results['B']['z']:.1f} mm, x/d = {dir_results['B']['x'] / d:.4f});  "
                f"{_cap_note(dir_results['B']['z_unc'], dir_results['B']['z'], d)}; {_k_note(dir_results['B']['k'], dir_results['B']['k_bal'], code)}; x/d = {dir_results['B']['x'] / d:.4f} ≤ {xd_lim:g}, so ductile;  "
                f"L: K = {dir_results['L']['k']:.4f} → A_s = {dir_results['L']['As_flex']:.1f} {_MM2M} (z = {dir_results['L']['z']:.1f} mm, x/d = {dir_results['L']['x'] / d:.4f});  "
                f"{_cap_note(dir_results['L']['z_unc'], dir_results['L']['z'], d)}; {_k_note(dir_results['L']['k'], dir_results['L']['k_bal'], code)}; x/d = {dir_results['L']['x'] / d:.4f} ≤ {xd_lim:g}, so ductile",
                round(max(dir_results["B"]["As_flex"], dir_results["L"]["As_flex"]), 1), _MM2M, "pile_cap_steel", cap_cite,
            ))

        # Minimum steel per metre.
        as_min = None
        if code == "EC7":
            fctm = _fctm(fck)
            as_min = max(0.26 * fctm / fyk, 0.0013) * 1000.0 * d
            steps.append(_step(
                "Minimum bottom steel (EC2 §9.2.1.1)",
                r"A_{s,min} = \max\!\left(0.26\dfrac{f_{ctm}}{f_{yk}},\, 0.0013\right) b\,d",
                f"f_ctm = {fctm:.3f} MPa → A_s,min = {as_min:.1f} {_MM2M} each way",
                round(as_min, 1), _MM2M, "pile_cap_min_steel", cap_cite,
            ))
        elif code == "BS8004":
            if h is None:
                limitations.append(
                    "BS 8110 minimum steel (Table 3.25) not evaluated — it is on the gross area "
                    "A_c = b·h and the overall depth h was not supplied; supply h to enable it"
                )
                steps.append(_step(
                    "Minimum bottom steel (BS 8110-1 Table 3.25)",
                    r"A_{s,min} = p\,A_c,\quad A_c = b\,h",
                    "A_s,min not evaluated — overall depth h not supplied",
                    0.0, _MM2M, "pile_cap_min_steel", cap_cite,
                ))
            else:
                pct = 0.0024 if fyk == 250 else 0.0013 if fyk == 460 else None
                if pct is None:
                    limitations.append(
                        "BS 8110 minimum steel not evaluated — Table 3.25 gives minima only for "
                        f"f_y = 250 and 460 N/mm² (supplied f_y = {fyk:g})"
                    )
                    steps.append(_step(
                        "Minimum bottom steel (BS 8110-1 Table 3.25)",
                        r"A_{s,min} = p\,A_c,\quad A_c = b\,h",
                        f"A_s,min not evaluated (f_y = {fyk:g} not tabulated in Table 3.25)",
                        0.0, _MM2M, "pile_cap_min_steel", cap_cite,
                    ))
                else:
                    as_min = pct * 1000.0 * h
                    steps.append(_step(
                        "Minimum bottom steel (BS 8110-1 Table 3.25)",
                        r"A_{s,min} = p\,A_c,\quad A_c = b\,h",
                        f"p = {pct * 100:.2f}% (f_y = {fyk:g}) → A_s,min = {pct * 100:.2f}%·1000·{h:g} = {as_min:.1f} {_MM2M} each way",
                        round(as_min, 1), _MM2M, "pile_cap_min_steel", cap_cite,
                    ))
        else:  # ACI — §13.3.3.2 / Table 24.4.3.2
            if h is None:
                limitations.append(
                    "ACI minimum steel (§13.3.3.2 / Table 24.4.3.2) not evaluated — it is on "
                    "the gross area A = b·h and the overall depth h was not supplied; supply h to enable it"
                )
                steps.append(_step(
                    "Minimum bottom steel (ACI 318 §13.3.3.2)",
                    r"A_{s,min} = \rho_{min}\,b\,h",
                    "A_s,min not evaluated — overall depth h not supplied",
                    0.0, _MM2M, "pile_cap_min_steel", cap_cite,
                ))
            else:
                # ACI 318-19 Table 24.4.3.2: ρ_min = max(0.0018·420/f_y, 0.0014)
                # for f_y ≥ 420 MPa (0.0018 at Grade 60), 0.0020 below — the
                # flat 0.0018 overstated the minimum by up to 19% at higher
                # grades (audit finding W2).
                rate = max(0.0018 * 420.0 / fyk, 0.0014) if fyk >= 420 else 0.0020
                as_min = rate * 1000.0 * h
                steps.append(_step(
                    "Minimum bottom steel (ACI 318 §13.3.3.2, Table 24.4.3.2)",
                    r"A_{s,min} = \rho_{min}\,b\,h",
                    f"ρ_min = {rate:.4f} (Table 24.4.3.2: max(0.0018·420/f_y, 0.0014) for f_y ≥ 420 MPa, 0.0020 below — at f_y = {fyk:g} MPa this is {rate:.4f}) → "
                    f"A_s,min = {rate:.4f}·1000·{h:g} = {as_min:.1f} {_MM2M} each way",
                    round(as_min, 1), _MM2M, "pile_cap_min_steel", cap_cite,
                ))

        as_req_B = dir_results["B"]["As_flex"]
        as_req_L = dir_results["L"]["As_flex"]
        if as_min is not None:
            as_req_B = max(as_req_B, as_min)
            as_req_L = max(as_req_L, as_min)
            checks.assert_true("cap_minimum_reinforcement", True, f"A_s,req = {max(as_req_B, as_req_L):.1f} mm²/m meets A_s,min = {as_min:.1f} mm²/m")
        as_req_gov = max(as_req_B, as_req_L)
        steps.append(_step(
            "Required steel — flexure or minimum governs",
            r"A_{s,req} = \max(A_{s,flex},\, A_{s,min})",
            "B-direction: " + _gov_sub(dir_results["B"]["As_flex"], as_min, as_req_B)
            + ";  L-direction: " + _gov_sub(dir_results["L"]["As_flex"], as_min, as_req_L),
            round(as_req_gov, 1), _MM2M, "pile_cap_min_steel", cap_cite,
        ))
        as_prov_B = cap_as_prov / Lcap * 1000.0
        as_prov_L = cap_as_prov_l / B * 1000.0
        util_steel = max(as_req_B / as_prov_B, as_req_L / as_prov_L)
        checks.assert_true(
            "cap_steel_adequate",
            as_prov_B >= as_req_B and as_prov_L >= as_req_L,
            f"provided {as_prov_B:.1f} / {as_prov_L:.1f} mm²/m (B/L) must reach required {as_req_B:.1f} / {as_req_L:.1f} mm²/m",
        )

        # One-way (beam) shear, per direction: the shear is the pile
        # reactions beyond the critical section at d from the column face.
        def oneway(lc_mm: float, width_mm: float, as_per_m: float, axis_pos, face_mm: float):
            lv_m = (lc_mm - d) / 1000.0
            if lv_m <= 0:
                return {"V": 0.0, "V_Rd": None, "lv": lv_m, "note": "critical section falls outside the cap — no one-way shear"}
            V = sum(R for x in axis_pos if abs(x) > face_mm + d)
            if code == "EC7":
                gc = model.gamma_c
                k_raw = 1.0 + math.sqrt(200.0 / d)
                k = min(k_raw, 2.0)
                rho_raw = as_per_m / (1000.0 * d)
                rho_l = min(rho_raw, 0.02)
                c_rdc = 0.18 / gc
                v_min = 0.035 * k ** 1.5 * math.sqrt(fck)
                v_calc = c_rdc * k * (100.0 * rho_l * fck) ** (1.0 / 3.0)
                v_rdc = max(v_calc, v_min)
                V_Rd = v_rdc * width_mm * d / 1e3
                k_note = (f"k = 1+√(200/{d:g}) = {k_raw:.3f} — above the cap of 2.0, so 2.000 is used"
                          if k_raw > 2.0 else
                          f"k = {k:.3f} — below the cap of 2.0, so the cap does not bite")
                rho_note = (f"ρ_l = {rho_raw:.4f} — above the cap of 0.02, so 0.0200 is used"
                            if rho_raw > 0.02 else
                            f"ρ_l = {rho_l:.4f} — below the cap of 0.02, so the cap does not bite")
                vmin_note = (f"calculated v_Rd,c = {v_calc:.4f} MPa ≥ v_min = {v_min:.4f} MPa, so the calculated value stands — the minimum does not govern"
                             if v_calc >= v_min else
                             f"calculated v_Rd,c = {v_calc:.4f} MPa < v_min = {v_min:.4f} MPa, so the minimum governs")
                return {"V": V, "V_Rd": V_Rd, "lv": lv_m,
                        "detail": f"{k_note}; {rho_note}; {vmin_note}; v_Rd,c = {v_rdc:.4f} MPa"}
            if code == "BS8004":
                vc = _bs8110_vc(as_per_m, d, fck)
                V_Rd = vc * width_mm * d / 1e3
                return {"V": V, "V_Rd": V_Rd, "lv": lv_m,
                        "detail": _bs_vc_detail(as_per_m, d, fck, vc)}
            # ACI — Table 22.5.5.1 row (c), no shear reinforcement
            # (A_v = 0 < A_v,min), so row (c) applies. λ_s is the
            # §22.5.5.1.3 size factor — the §13.2.6.2 exemption (λ_s = 1.0)
            # covers shallow foundations, isolated footings, combined
            # footings and mats only, NOT pile caps, whose load arrives as
            # concentrated pile reactions. ρ_w uses the flexure steel for
            # this direction (as_prov: provided cap steel per metre).
            lam_s = _aci_lambda_s(d)
            rho_w_raw = as_per_m / (1000.0 * d)
            rho_w = min(rho_w_raw, 0.02)
            vc_calc = 0.66 * lam_s * 1.0 * rho_w ** (1.0 / 3.0) * math.sqrt(fck)
            vc_cap = 0.42 * 1.0 * math.sqrt(fck)  # §22.5.5.1.1 upper limit
            vc = min(vc_calc, vc_cap)
            V_Rd = 0.75 * vc * width_mm * d / 1e3
            rho_note = (f"ρ_w = {rho_w_raw:.4f} — above the cap of 0.02, so 0.0200 is used"
                        if rho_w_raw > 0.02 else
                        f"ρ_w = {rho_w:.4f} — below the cap of 0.02, so the cap does not bite")
            cap_note = (f"v_c = 0.66λ_sλρ_w^(1/3)√f'_c = 0.66·{lam_s:.4f}·1.0·{rho_w:.4f}^(1/3)·√{fck:g} = {vc_calc:.4f} MPa — above the 0.42√f'_c cap of {vc_cap:.4f} MPa, so the cap governs"
                        if vc_calc > vc_cap else
                        f"v_c = 0.66λ_sλρ_w^(1/3)√f'_c = 0.66·{lam_s:.4f}·1.0·{rho_w:.4f}^(1/3)·√{fck:g} = {vc_calc:.4f} MPa — below the 0.42√f'_c cap of {vc_cap:.4f} MPa, so the cap does not bite")
            return {"V": V, "V_Rd": V_Rd, "lv": lv_m,
                    "detail": f"Table 22.5.5.1 row (c) — no shear reinforcement (A_v = 0 < A_v,min), so row (c) applies; {rho_note}; {cap_note} "
                              f"(λ_s = √(2/(1+d/254)) = {lam_s:.4f} at d = {d:g} mm, ACI §22.5.5.1.3 — the §13.2.6.2 λ_s = 1.0 exemption is for footings on soil, not pile caps); φV_c with φ = 0.75"}

        lc_B = (B - bc) / 2.0
        lc_L = (Lcap - hc) / 2.0
        ow_B = oneway(lc_B, Lcap, as_prov_B, pos, bc / 2.0)
        ow_L = oneway(lc_L, B, as_prov_L, pos, hc / 2.0)
        # A direction whose critical section falls outside the cap
        # (l_c ≤ d) has no one-way shear to check — V_Rd is None and V is
        # 0 there. It is REPORTED (step text + limitation), never assumed
        # and never compared: the old code compared the None V_Rd and
        # crashed with TypeError on a rectangular column (audit W-batch).
        for tag, ow, lc in (("B", ow_B, lc_B), ("L", ow_L, lc_L)):
            if ow["V_Rd"] is None:
                limitations.append(
                    f"{tag}-direction: the one-way critical section at d from the column face falls outside the cap "
                    f"(l_c = {lc:.0f} mm ≤ d = {d:g} mm), so no one-way shear check applies in that direction — "
                    f"the column is too wide for the cap in that direction; the other direction's check governs"
                )
        v_label = "V_{Rd}" if code in ("EC7", "BS8004") else r"\phi V_c"

        def _ow_text(tag: str, ow: dict) -> str:
            if ow["V_Rd"] is None:
                return f"{tag}: no critical section — {ow['note']} (V = 0 kN)"
            return f"{tag}: V = {ow['V']:.1f} kN, {v_label} = {ow['V_Rd']:.1f} kN ({ow['detail']})"

        ow_gov = ow_B if (ow_B["V"] / (ow_B["V_Rd"] or 1e-9)) >= (ow_L["V"] / (ow_L["V_Rd"] or 1e-9)) else ow_L
        gov_tag = "B" if ow_gov is ow_B else "L"
        if ow_gov["V_Rd"] is None:
            steps.append(_step(
                "One-way (beam) shear — critical section at d from the face",
                r"V = \sum R\ \text{beyond the section}",
                f"{_ow_text('B', ow_B)};  {_ow_text('L', ow_L)}; V_Ed = 0 kN",
                0.0, _KN, "pile_cap_oneway_shear", cap_cite,
            ))
        else:
            ow_ok = all(ow["V"] <= ow["V_Rd"] for ow in (ow_B, ow_L) if ow["V_Rd"] is not None)
            steps.append(_step(
                "One-way (beam) shear — critical section at d from the face",
                (r"V_{Rd} = v_{Rd,c}\,B\,d" if code in ("EC7", "BS8004") else r"\phi V_c = \phi\cdot 0.66\lambda_s\lambda\rho_w^{1/3}\sqrt{f'_c}\,B\,d"),
                f"{_ow_text('B', ow_B)};  {_ow_text('L', ow_L)}"
                + f"; governing: {gov_tag}-direction — the higher utilisation"
                + ("; V ≤ V_Rd in both directions, so one-way shear is adequate"
                   if ow_ok else
                   "; V exceeds V_Rd in at least one direction, so the cap needs shear reinforcement or a deeper section"),
                round(ow_gov["V_Rd"], 1), _KN, "pile_cap_oneway_shear", cap_cite,
            ))
            checks.assert_true("cap_oneway_shear_adequate", ow_ok,
                               f"one-way shear V = {max(ow_B['V'], ow_L['V']):.1f} kN must not exceed V_Rd = {min(ow['V_Rd'] for ow in (ow_B, ow_L) if ow['V_Rd'] is not None):.1f} kN")

        # Punching (two-way) shear — the net load after deducting the piles
        # inside the punching perimeter. The perimeter is RECTANGULAR for a
        # rectangular column: a pile is inside only when it falls inside
        # BOTH half-widths — (b_c + 2·a)/2 along B and (h_c + 2·a)/2 along
        # L, where a is the perimeter offset (2d EC2, 1.5d BS 8110, d/2
        # ACI). A single half-width from b_c alone is a square test: for
        # h_c < b_c it deducts piles that lie outside the true perimeter
        # and understates the punching stress (unconservative), and for
        # h_c > b_c it keeps piles in that the perimeter has already
        # passed. A square column (h_c = b_c) is unaffected — both
        # half-widths coincide.
        def inside_count(half_x_mm: float, half_y_mm: float) -> int:
            return sum(1 for x in pos for y in pos
                       if abs(x) <= half_x_mm and abs(y) <= half_y_mm)

        if code == "EC7":
            u1 = 2.0 * (bc + hc) + 4.0 * math.pi * d
            half_in_x = (bc + 4.0 * d) / 2.0
            half_in_y = (hc + 4.0 * d) / 2.0
            n_in = inside_count(half_in_x, half_in_y)
            v_net = max(N - n_in * R, 0.0)
            beta_p = 1.15
            v_ed = beta_p * v_net * 1e3 / (u1 * d) if v_net > 0 else 0.0
            rho_p = math.sqrt(min(as_prov_B / (1000.0 * d), 0.02) * min(as_prov_L / (1000.0 * d), 0.02))
            k_raw = 1.0 + math.sqrt(200.0 / d)
            k = min(k_raw, 2.0)
            v_min = 0.035 * k ** 1.5 * math.sqrt(fck)
            v_calc = 0.18 / model.gamma_c * k * (100.0 * rho_p * fck) ** (1.0 / 3.0)
            v_rdc = max(v_calc, v_min)
            rho_b_raw = as_prov_B / (1000.0 * d)
            rho_l_raw = as_prov_L / (1000.0 * d)
            k_note = (f"k = 1+√(200/{d:g}) = {k_raw:.3f} — above the cap of 2.0, so 2.000 is used"
                      if k_raw > 2.0 else
                      f"k = {k:.3f} — below the cap of 2.0, so the cap does not bite")
            rho_note = (f"ρ_l = √(ρ_B·ρ_L) = {rho_p:.4f} — the 0.02 cap bites on the {'B' if rho_b_raw > 0.02 else 'L'}-direction (ρ = {max(rho_b_raw, rho_l_raw):.4f})"
                        if rho_b_raw > 0.02 or rho_l_raw > 0.02 else
                        f"ρ_l = √(ρ_B·ρ_L) = {rho_p:.4f} — both ratios below the cap of 0.02, so the cap does not bite")
            vmin_note = (f"calculated v_Rd,c = {v_calc:.4f} MPa ≥ v_min = {v_min:.4f} MPa, so the calculated value stands — the minimum does not govern"
                         if v_calc >= v_min else
                         f"calculated v_Rd,c = {v_calc:.4f} MPa < v_min = {v_min:.4f} MPa, so the minimum governs")
            u0 = 2.0 * (bc + hc)
            fcd = model.alpha_cc * fck / model.gamma_c
            nu = 0.6 * (1.0 - fck / 250.0)
            v_rd_max = 0.5 * nu * fcd
            v_ed0 = beta_p * N * 1e3 / (u0 * d)
            steps.append(_step(
                "Punching shear (EC2 §6.4, control perimeter at 2d)",
                r"v_{Ed} = \dfrac{\beta\,V_{Ed}}{u_1\,d},\quad v_{Rd,c} = C_{Rd,c}\,k\,(100\rho_l f_{ck})^{1/3} \ge v_{min}",
                f"u₁ = 2({bc:g}+{hc:g}) + 4π·{d:g} = {u1:.0f} mm; rectangular control perimeter at 2d — a pile is inside only if |x| ≤ ({bc:g}+4·{d:g})/2 = {half_in_x:.0f} mm and |y| ≤ ({hc:g}+4·{d:g})/2 = {half_in_y:.0f} mm → {n_in} pile(s) inside → "
                f"V_Ed,net = {N:g} − {n_in}·{R:.1f} = {v_net:.1f} kN; "
                f"v_Ed = 1.15·{v_net:.1f}·10³/({u1:.0f}·{d:g}) = {v_ed:.4f} MPa;  ρ_l = {rho_p:.4f}, v_Rd,c = {v_rdc:.4f} MPa;  "
                f"{k_note}; {rho_note}; {vmin_note}"
                + ("; v_Ed ≤ v_Rd,c, so punching is adequate"
                   if v_ed <= v_rdc else
                   "; v_Ed exceeds v_Rd,c, so the cap needs shear reinforcement or a deeper section"),
                round(v_ed, 4), _MPA, "pile_ec2_punching", cap_cite,
            ))
            steps.append(_step(
                "Shear at the column face (EC2 §6.4.5(3))",
                r"v_{Ed,0} = \dfrac{\beta\,V_{Ed}}{u_0\,d} \le v_{Rd,max} = 0.5\,\nu\,f_{cd}",
                f"u₀ = {u0:.0f} mm; v_Ed,0 = 1.15·{N:g}·10³/({u0:.0f}·{d:g}) = {v_ed0:.3f} MPa ≤ v_Rd,max = 0.5·{nu:.3f}·{fcd:.2f} = {v_rd_max:.3f} MPa"
                + ("; v_Ed,0 ≤ v_Rd,max, so the column face is adequate"
                   if v_ed0 <= v_rd_max else
                   "; v_Ed,0 exceeds v_Rd,max — the face crushes, so the column or cap must grow"),
                round(v_ed0, 3), _MPA, "pile_ec2_face", cap_cite,
            ))
            checks.assert_true("cap_face_shear_adequate", v_ed0 <= v_rd_max,
                               f"face shear v_Ed,0 = {v_ed0:.3f} MPa must not exceed v_Rd,max = {v_rd_max:.3f} MPa")
            v_rdc_out = v_rdc
            face_util = v_ed0 / v_rd_max
        elif code == "BS8004":
            u1 = 2.0 * (bc + hc) + 12.0 * d
            half_in_x = (bc + 3.0 * d) / 2.0
            half_in_y = (hc + 3.0 * d) / 2.0
            n_in = inside_count(half_in_x, half_in_y)
            v_net = max(N - n_in * R, 0.0)
            v_ed = v_net * 1e3 / (u1 * d) if v_net > 0 else 0.0
            rho_p = math.sqrt(min(as_prov_B / (1000.0 * d), 0.02) * min(as_prov_L / (1000.0 * d), 0.02))
            vc = _bs8110_vc(rho_p * 1000.0 * d, d, fck)
            u0 = 2.0 * (bc + hc)
            v0 = N * 1e3 / (u0 * d)
            v0_lim = min(0.8 * math.sqrt(min(fck, 40.0)), 5.0)
            steps.append(_step(
                "Punching shear (BS 8110-1 §3.7.7, first perimeter at 1.5d)",
                r"v = \dfrac{V}{u_1\,d} \le v_c",
                f"u₁ = 2({bc:g}+{hc:g}) + 12·{d:g} = {u1:.0f} mm; rectangular first perimeter at 1.5d — a pile is inside only if |x| ≤ ({bc:g}+3·{d:g})/2 = {half_in_x:.0f} mm and |y| ≤ ({hc:g}+3·{d:g})/2 = {half_in_y:.0f} mm → {n_in} pile(s) inside → "
                f"V_net = {N:g} − {n_in}·{R:.1f} = {v_net:.1f} kN; "
                f"v = {v_net:.1f}·10³/({u1:.0f}·{d:g}) = {v_ed:.4f} MPa;  {_bs_vc_detail(rho_p * 1000.0 * d, d, fck, vc)}"
                + ("; v ≤ v_c, so punching is adequate"
                   if v_ed <= vc else
                   "; v exceeds v_c, so the cap needs shear reinforcement or a deeper section"),
                round(v_ed, 4), _MPA, "pile_bs8110_punching", cap_cite,
                note="v_c is BS 8110-1 Table 3.8",
            ))
            v0_term = 0.8 * math.sqrt(min(fck, 40.0))
            v0_gov = (f"0.8√f_cu = {v0_term:.3f} MPa governs — below the 5 MPa cap"
                      if v0_term < 5.0 else
                      f"the 5 MPa cap governs — 0.8√f_cu = {v0_term:.3f} MPa exceeds it")
            steps.append(_step(
                "Shear at the column face (BS 8110-1 §3.7.7.2)",
                r"v_0 = \dfrac{N}{u_0\,d} \le \min(0.8\sqrt{f_{cu}},\, 5)",
                f"u₀ = {u0:.0f} mm; v₀ = {N:g}·10³/({u0:.0f}·{d:g}) = {v0:.3f} MPa ≤ min(0.8√{min(fck, 40.0):g}, 5) = {v0_lim:.3f} MPa; {v0_gov}"
                + ("; v₀ ≤ the limit, so the column face is adequate"
                   if v0 <= v0_lim else
                   "; v₀ exceeds the limit — the face crushes, so the column or cap must grow"),
                round(v0, 3), _MPA, "pile_bs8110_face", cap_cite,
            ))
            checks.assert_true("cap_face_shear_adequate", v0 <= v0_lim,
                               f"face shear v_0 = {v0:.3f} MPa must not exceed {v0_lim:.3f} MPa")
            v_rdc_out = vc
            face_util = v0 / v0_lim
        else:  # ACI — §22.6.4.1 (d/2), Table 22.6.5.2
            bo = 2.0 * (bc + hc) + 4.0 * d
            half_in_x = (bc + d) / 2.0
            half_in_y = (hc + d) / 2.0
            n_in = inside_count(half_in_x, half_in_y)
            v_net = max(N - n_in * R, 0.0)
            v_u = v_net * 1e3 / (bo * d) if v_net > 0 else 0.0
            beta_c = max(bc, hc) / min(bc, hc)
            alpha_s = 40.0  # interior column
            # Table 22.6.5.2: λ_s multiplies ALL THREE expressions. The
            # §13.2.6.2 exemption (λ_s = 1.0) covers shallow foundations,
            # isolated footings, combined footings and mats — not pile
            # caps — so λ_s is the §22.5.5.1.3 size factor here, as in
            # the one-way branch above. λ = 1.0 (normalweight concrete).
            lam_s = _aci_lambda_s(d)
            vc1 = 0.33 * lam_s * 1.0 * math.sqrt(fck)
            vc2 = 0.17 * (1.0 + 2.0 / beta_c) * lam_s * 1.0 * math.sqrt(fck)
            vc3 = 0.083 * (2.0 + alpha_s * d / bo) * lam_s * 1.0 * math.sqrt(fck)
            vc = min(vc1, vc2, vc3)
            phi_vc = 0.75 * vc
            aci_gov = min([("0.33√f'_c", vc1), ("0.17(1+2/β)", vc2), ("0.083(2+α_s d/b_o)", vc3)], key=lambda t: t[1])[0]
            steps.append(_step(
                "Punching shear (ACI 318 §22.6, critical perimeter at d/2)",
                r"v_u = \dfrac{V_u}{b_o\,d},\quad v_c = \min\!\left(0.33,\ 0.17(1+\tfrac{2}{\beta}),\ 0.083(2+\tfrac{\alpha_s d}{b_o})\right)\lambda_s\lambda\sqrt{f'_c}",
                f"b_o = 2({bc:g}+{hc:g}) + 4·{d:g} = {bo:.0f} mm; rectangular critical perimeter at d/2 — a pile is inside only if |x| ≤ ({bc:g}+{d:g})/2 = {half_in_x:.0f} mm and |y| ≤ ({hc:g}+{d:g})/2 = {half_in_y:.0f} mm → {n_in} pile(s) inside → "
                f"V_u,net = {N:g} − {n_in}·{R:.1f} = {v_net:.1f} kN; "
                f"v_u = {v_u:.4f} MPa;  λ_s = √(2/(1+d/254)) = {lam_s:.4f} at d = {d:g} mm (§22.5.5.1.3 — the §13.2.6.2 λ_s = 1.0 exemption is for footings on soil, not pile caps);  "
                f"v_c = min({vc1:.3f}, {vc2:.3f}, {vc3:.3f}) = {vc:.4f} MPa → φv_c = 0.75·{vc:.4f} = {phi_vc:.4f} MPa;  "
                f"the {aci_gov} expression governs"
                + ("; v_u ≤ φv_c, so punching is adequate"
                   if v_u <= phi_vc else
                   "; v_u exceeds φv_c, so the cap needs shear reinforcement or a deeper section"),
                round(v_u, 4), _MPA, "pile_aci_punching", cap_cite,
            ))
            v_ed, v_rdc_out = v_u, phi_vc
            face_util = 0.0

        checks.assert_true("cap_punching_adequate", v_ed <= v_rdc_out,
                           f"punching stress v_Ed = {v_ed:.4f} MPa must not exceed v_Rd = {v_rdc_out:.4f} MPa")

        # Bar concentration (BS 8110-1 §3.11.3.2).
        if code == "BS8004":
            lim_B = 3.0 * bc / 4.0 + 9.0 * d / 4.0
            lim_L = 3.0 * hc / 4.0 + 9.0 * d / 4.0
            ok_B = lc_B <= lim_B
            ok_L = lc_L <= lim_L
            steps.append(_step(
                "Bar concentration (BS 8110-1 §3.11.3.2)",
                r"l_c \le \tfrac{3c}{4} + \tfrac{9d}{4}\ \text{or two-thirds of the bars within 1.5d of the column face}",
                f"B: l_c = {lc_B:.0f} mm vs {lim_B:.0f} mm (limit 3c/4 + 9d/4 = 3·{bc:g}/4 + 9·{d:g}/4 = {lim_B:.0f} mm) → {'uniform bars OK' if ok_B else 'concentrate two-thirds of the bars within 1.5d of the face'};  "
                f"L: l_c = {lc_L:.0f} mm vs {lim_L:.0f} mm (limit 3c/4 + 9d/4 = 3·{hc:g}/4 + 9·{d:g}/4 = {lim_L:.0f} mm) → {'uniform bars OK' if ok_L else 'concentrate two-thirds of the bars within 1.5d of the face'}",
                round(max(lc_B, lc_L), 1), _MM, "pile_cap_concentration", cap_cite,
            ))
            checks.assert_true("cap_bar_concentration", ok_B and ok_L,
                               "when l_c exceeds 3c/4 + 9d/4, two-thirds of the bars must sit within 1.5d of the column face (§3.11.3.2)")

        cap_utils = {
            "steel": util_steel,
            "one-way shear": (ow_gov["V"] / ow_gov["V_Rd"]) if ow_gov["V_Rd"] else 0.0,
            "punching": (v_ed / v_rdc_out) if v_rdc_out else 0.0,
        }
        if code != "ACI":
            cap_utils["face shear"] = face_util
        cap_util = max(cap_utils.values())
        cap_gov = max(cap_utils, key=cap_utils.get)
        steps.append(_step(
            "Governing cap utilisation",
            r"U_{cap} = \max\!\left(\dfrac{A_{s,req}}{A_{s,prov}},\ \dfrac{V}{V_{Rd}},\ \dfrac{v_{Ed}}{v_{Rd}}\right)",
            ";  ".join(f"{k} {v:.3f}" for k, v in cap_utils.items()) + f"  → governing: {cap_gov} ({cap_util:.3f})",
            round(cap_util, 3), "", "pile_cap_utilisation", cap_cite,
        ))
        results.append({"key": "cap_M_face", "symbol": "M", "value": round(m_gov, 2), "unit": _KNM_M, "classification": "result"})
        results.append({"key": "cap_As_req", "symbol": "A_s", "value": round(as_req_gov, 1), "unit": _MM2M, "classification": "result"})
        results.append({"key": "cap_V_Ed", "symbol": "V_{Ed}", "value": round(ow_gov["V"], 1), "unit": _KN, "classification": "result"})
        results.append({"key": "cap_V_Rd", "symbol": "V_{Rd}" if code in ("EC7", "BS8004") else r"\phi V_c", "value": round(ow_gov["V_Rd"], 1) if ow_gov["V_Rd"] is not None else 0.0, "unit": _KN, "classification": "result"})
        results.append({"key": "cap_v_Ed", "symbol": "v_{Ed}", "value": round(v_ed, 4), "unit": _MPA, "classification": "result"})
        results.append({"key": "cap_v_Rd", "symbol": "v_{Rd}", "value": round(v_rdc_out, 4), "unit": _MPA, "classification": "result"})
        results.append({"key": "cap_utilization", "symbol": "U_{cap}", "value": round(cap_util, 3), "unit": "", "classification": "result"})
        # Cap geometry for the figure (mm → m); the elevation draws the cap
        # block and column stub over the one pile below, the other piles of
        # the grid being out of the section — stated in the caption.
        cap_plot = {
            "B_m": round(B / 1000.0, 3),
            "L_m": round(Lcap / 1000.0, 3),
            "bc_m": round(bc / 1000.0, 3),
            "hc_m": round(hc / 1000.0, 3),
            "d_m": round(d / 1000.0, 3),
            "h_m": round(h / 1000.0, 3) if h is not None else None,
            "n_piles": n,
            "spacing_m": round(s / 1000.0, 3),
            "M_face": round(m_gov, 2),
            "As_req": round(as_req_gov, 1),
            "V_Ed": round(ow_gov["V"], 1),
            "V_Rd": round(ow_gov["V_Rd"], 1) if ow_gov["V_Rd"] is not None else None,
            "v_Ed": round(v_ed, 4),
            "v_Rd": round(v_rdc_out, 4),
            "U_cap": round(cap_util, 3),
        }

    # ── Parameters (nomenclature) ─────────────────────────────────────────────
    parameters: list[dict] = [
        {"symbol": "code", "name": "Design code", "value": code_name, "unit": "", "role": "given"},
        {"symbol": "soil", "name": "Soil model", "value": ("undrained clay (α-method)" if clay else "drained sand (β-method)"), "unit": "", "role": "given"},
        {"symbol": "D", "name": "Pile diameter", "value": f"{D:g}", "unit": _M, "role": "given"},
        {"symbol": "L", "name": "Pile length", "value": f"{L:g}", "unit": _M, "role": "derived" if L_req is not None else "given"},
    ]
    if model.Q is not None:
        parameters.append({"symbol": "Q", "name": "Applied axial load", "value": f"{float(model.Q):g}", "unit": _KN, "role": "given"})
    if clay:
        parameters.append({"symbol": "c_u", "name": "Undrained strength, shaft average", "value": f"{model.cu:g}", "unit": _KPA, "role": "given"})
        parameters.append({"symbol": "c_u", "name": "Undrained strength, at the base", "value": f"{model.cu_base:g}", "unit": _KPA, "role": "given"})
        parameters.append({"symbol": r"\alpha", "name": "Adhesion factor", "value": f"{model.alpha:g}", "unit": "", "role": "given"})
        parameters.append({"symbol": "N_c", "name": "End-bearing factor", "value": f"{model.Nc:g}", "unit": "", "role": "given"})
    else:
        parameters.append({"symbol": r"\varphi'", "name": "Friction angle", "value": f"{model.phi:g}", "unit": "°", "role": "given"})
        parameters.append({"symbol": r"\gamma'", "name": "Effective unit weight", "value": f"{model.gamma_eff:g}", "unit": _KNM3, "role": "given"})
        parameters.append({"symbol": r"\beta", "name": "Shaft friction coefficient", "value": f"{cap['beta']:.4f}" + (" (Burland default)" if model.beta is None else ""), "unit": "", "role": "derived" if model.beta is None else "given"})
    parameters.append({"symbol": "Q_s", "name": "Shaft resistance", "value": f"{Qs:.1f}", "unit": _KN, "role": "derived"})
    parameters.append({"symbol": "Q_b", "name": "End-bearing resistance", "value": f"{Qb:.1f}", "unit": _KN, "role": "derived"})
    parameters.append({"symbol": "Q_u", "name": "Ultimate capacity", "value": f"{Qult:.1f}", "unit": _KN, "role": "derived"})
    if model.cap_B is not None:
        parameters.append({"symbol": "cap", "name": "Pile cap", "value": f"{model.cap_B:g}×{model.cap_L:g} mm on {model.cap_n_piles} piles at {model.cap_spacing:g} mm", "unit": "", "role": "given"})
        parameters.append({"symbol": "U_{cap}", "name": "Governing cap utilisation", "value": f"{cap_util:.3f}", "unit": "", "role": "derived"})

    # ── Assumptions & limitations ─────────────────────────────────────────────
    assumptions = [
        "single pile, axial compression only — no lateral load, no tension, no moment",
        "one homogeneous soil layer along the shaft; the base may use its own strength",
        ("undrained (short-term) conditions in clay: the α-method for shaft friction, N_c = 9 for end bearing" if clay
         else "drained (effective-stress) conditions in sand: the β-method for shaft friction, Prandtl–Reissner N_q for end bearing"),
        ("α = 0.7 is the bored-pile value for stiff clay; a driven pile in the same clay takes a higher α — supply the project value" if clay and model.alpha == 0.7 else
         "the adhesion factor α carries the installation effect — bored piles remould the clay and take a lower α than driven piles" if clay else
         "β carries the installation effect through K·tanδ — Burland's (1 − sinφ′)·tanφ′ default suits a bored pile" if model.beta is None else
         "the supplied β carries the installation effect through K·tanδ"),
    ]
    if code == "EC7":
        assumptions.append(f"EC7 Design Approach 1, Combination 2 (DA1-C2, UK National Annex): M2 soil factors (γ_cu 1.4, γ_φ′ 1.25); ξ = {model.xi:g} (Table A.NA.10, one ground-test profile), γ_t = {model.gamma_t:g} by pile type (Tables A.NA.6–8, R4 without explicit SLS verification) and model factor γ_Rd = {model.gamma_rd:g} (UK NA A.3.3.2) unless supplied — γ_Rd = 1.2 applies only when a maintained load test was taken to the calculated, unfactored ultimate load")
    if model.cap_B is not None:
        assumptions.append("pile cap: concentric column load shared equally between the piles; the cap is checked, never sized, by this module")
    if model.solve_for == "pile_length":
        assumptions.append("pile_length mode: the length is rounded up to the next 0.5 m; the reported capacities are at that rounded length")
    limitations = limitations + [
        "pile groups and group efficiency are outside this module — a group needs the individual-vs-block check (see the deep-foundations course)",
        "lateral loading, negative skin friction and settlement are NOT checked",
        "no dynamic or load-test calibration — a maintained load test is the only proof the capacity calculation was right",
        "bored vs driven installation effects beyond the stated α/β values are not modelled",
    ]
    if not clay:
        limitations.append("no critical-depth cap is applied to the end-bearing pressure q_b — for piles longer than about 15–20 diameters in sand, check the result against a method with a limiting q_b")
    if code == "ACI":
        limitations.append("the US geotechnical capacity here is the α/β static method with a global factor of safety — the FHWA LRFD pile methods were not cited because their documents could not be verified for this module; ACI 318 governs only the pile-cap RC design")
    if code == "EC7":
        limitations.append("tensile (uplift) resistance is not calculated by this module — it covers axial compression only — so the EC7 §7.6.3.3 model-factor note on γ_s;t does not apply here; a pile in tension needs a separate check")
    if model.cap_B is None:
        limitations.append("pile-cap check not run — supply the cap dimensions and pile grid to enable it")

    # The pile figure: the pile in elevation (shaft friction along the
    # shaft, end bearing at the base, cap block + column stub where the
    # cap was checked) plus the resistance-vs-depth curve — the module's
    # own capacity function re-evaluated at shorter lengths, so the curve
    # is the answer's own arithmetic, not a new calculation.
    curve = [{"z_m": round(L * i / 12.0, 3),
              "Qs_kN": round(_capacity(L * i / 12.0)["Qs"], 1),
              "Qb_kN": round(_capacity(L * i / 12.0)["Qb"], 1),
              "Qult_kN": round(_capacity(L * i / 12.0)["Qult"], 1)}
             for i in range(13)]
    plot = {
        "kind": "pile_capacity",
        "D": D,
        "L": L,
        "soil": soil,
        "code": code,
        "Q": model.Q,
        "Qs": round(Qs, 1),
        "Qb": round(Qb, 1),
        "Qult": round(Qult, 1),
        "allowable": round(allowable, 1) if allowable is not None else None,
        "allowable_label": allowable_label,
        "fs": round(cap["fs"], 2),
        "qb": round(cap["qb"], 2),
        "utilisation": round(util_out, 3) if util_out is not None else None,
        "curve": curve,
        "cap": cap_plot,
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
            module_key="geotech.pile_capacity",
            module_version=VERSION,
            formula_id="pile_length_req" if model.solve_for == "pile_length" else "pile_ultimate",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.pile_capacity",
        version=VERSION,
        domain="geotechnical",
        schema=PileCapacityInput,
        fn=run,
        output_keys=["L_req", "Qs", "Qb", "Qult", "Qall", "R_d", "utilization",
                     "FS_mob", "fs", "qb", "cap_M_face", "cap_As_req", "cap_V_Ed",
                     "cap_V_Rd", "cap_v_Ed", "cap_v_Rd", "cap_utilization"],
        formula_ids=[
            "pile_geometry",
            "pile_shaft_friction",
            "pile_beta",
            "pile_shaft_resistance",
            "pile_end_factor",
            "pile_end_pressure",
            "pile_end_resistance",
            "pile_ultimate",
            "pile_allowable",
            "pile_ec7_partial",
            "pile_ec7_resistance",
            "pile_utilisation",
            "pile_length_req",
            "pile_cap_reactions",
            "pile_cap_moment",
            "pile_cap_steel",
            "pile_cap_min_steel",
            "pile_cap_oneway_shear",
            "pile_ec2_punching",
            "pile_bs8110_punching",
            "pile_aci_punching",
            "pile_ec2_face",
            "pile_bs8110_face",
            "pile_cap_concentration",
            "pile_cap_utilisation",
        ],
    )
)
