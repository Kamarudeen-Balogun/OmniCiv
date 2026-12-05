"""struct.column_buckling — buckling of an axially loaded compression member.

The elastic critical (Euler) load of an ideal, initially-straight, pin-ended column,
generalised along three orthogonal axes (each defaulting to the original path):

* **method** — ``euler`` (ideal elastic), ``ec3`` (BS EN 1993-1-1 §6.3.1 reduction
  curve → χ, N_b,Rd) or ``aisc`` (AISC 360 §E3 → F_cr, φP_n).
* **shape** — ``custom`` (I and A typed directly) or a real section by its
  dimensions: ``rectangular`` / ``solid_circular`` / ``hollow_circular``.
* **solve_for** — ``capacity`` (load/resistance at a given length) or ``max_length``
  (the longest column carrying a target load — closed-form for Euler, iterative for
  the code curves).

Core relationships (all modes):

    effective length:   L_e  = K·L                 (K: 1.0 / 0.5 / 0.7 / 2.0
                                                    theoretical; AISC design
                                                    uses 1.0 / 0.65 / 0.80 /
                                                    2.10, Table C-A-7.1)
    radius of gyration: r    = √(I / A)
    slenderness:        λ    = L_e / r
    critical load:      P_cr = π²·E·I / L_e²
    critical stress:    σ_cr = P_cr / A = π²·E / λ²

With E in GPa (= kN/mm²), I in mm⁴ and L_e in mm, P_cr comes out directly in kN;
σ_cr follows in MPa. The Euler load is the *ideal* elastic value; the EC3 and AISC
tails reduce it for imperfections and yielding to a real design resistance, and a
slenderness/strength curve (``column_curve`` plot) places this column on the
Euler / yield / code envelope.

Deterministic, self-checking and fully transparent — the returned ``steps[]`` are a
Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import force_to_kn, length_to_mm, stress_to_mpa
from ...core.validation import Checks
from ...schemas.structural.column_buckling import ColumnBucklingInput

VERSION = "0.2.0"
_MM = "mm"
_MM2 = "mm²"
_MM4 = "mm⁴"
_MPA = "MPa"
_KN = "kN"
_PI2 = math.pi * math.pi

# End restraint → theoretical effective-length factor K and a human label.
_K_FACTOR: dict[str, float] = {
    "pinned_pinned": 1.0,
    "fixed_fixed": 0.5,
    "fixed_pinned": 0.7,
    "fixed_free": 2.0,
}
# AISC 360 Table C-A-7.1 recommended DESIGN values for the same restraints.
# They are higher than the theoretical values for fixed ends (0.65 / 0.80 /
# 2.10 vs 0.5 / 0.7 / 2.0) — using them lengthens L_e and lowers the capacity.
_K_DESIGN: dict[str, float] = {
    "pinned_pinned": 1.0,
    "fixed_fixed": 0.65,
    "fixed_pinned": 0.80,
    "fixed_free": 2.10,
}
_END_LABEL: dict[str, str] = {
    "pinned_pinned": "pinned–pinned",
    "fixed_fixed": "fixed–fixed",
    "fixed_pinned": "fixed–pinned",
    "fixed_free": "fixed–free (cantilever)",
}
# EC3 buckling curve → imperfection factor α (EN 1993-1-1 Table 6.1).
_EC3_ALPHA: dict[str, float] = {"a0": 0.13, "a": 0.21, "b": 0.34, "c": 0.49, "d": 0.76}


# --------------------------------------------------------------------------- #
# Cross-section: resolve (A, I) and, for a dimensioned shape, emit a derivation
# step. 'custom' returns the given I/A with NO extra step, so the Euler/custom
# path stays byte-identical to v0.1.0.
# --------------------------------------------------------------------------- #
def _section(model: ColumnBucklingInput, cite: str | None) -> tuple[float, float, list[dict]]:
    if model.shape == "custom":
        return float(model.A), float(model.I), []

    steps: list[dict] = []
    if model.shape == "rectangular":
        b, h = float(model.width_b), float(model.height_h)
        A = b * h
        I_major = b * h**3 / 12.0
        I_minor = h * b**3 / 12.0
        I = min(I_major, I_minor)
        steps.append(
            {
                "label": "Section properties — rectangle (weak axis governs)",
                "expression": r"A = b\,h,\qquad I_{min} = \dfrac{\max(b,h)\,\min(b,h)^3}{12}",
                "substituted": (
                    f"A = {b:g}·{h:g} = {A:g} {_MM2};  "
                    f"I = min(bh³/12, hb³/12) = min({I_major:.0f}, {I_minor:.0f}) = {I:.0f} {_MM4}"
                ),
                "value": round(I, 1),
                "unit": _MM4,
                "formula_id": "section_rectangular",
                "citation": cite,
            }
        )
        return A, I, steps

    if model.shape == "solid_circular":
        D = float(model.D)
        A = math.pi * D * D / 4.0
        I = math.pi * D**4 / 64.0
        steps.append(
            {
                "label": "Section properties — solid circular",
                "expression": r"A = \dfrac{\pi D^2}{4},\qquad I = \dfrac{\pi D^4}{64}",
                "substituted": f"A = π·{D:g}²/4 = {A:.1f} {_MM2};  I = π·{D:g}⁴/64 = {I:.1f} {_MM4}",
                "value": round(I, 1),
                "unit": _MM4,
                "formula_id": "section_circular",
                "citation": cite,
            }
        )
        return A, I, steps

    # hollow_circular
    D, t = float(model.D), float(model.t)
    d = D - 2.0 * t
    A = math.pi * (D * D - d * d) / 4.0
    I = math.pi * (D**4 - d**4) / 64.0
    steps.append(
        {
            "label": "Section properties — hollow circular (CHS / tube)",
            "expression": r"d = D-2t,\quad A = \dfrac{\pi (D^2-d^2)}{4},\quad I = \dfrac{\pi (D^4-d^4)}{64}",
            "substituted": (
                f"d = {D:g}−2·{t:g} = {d:g} {_MM};  "
                f"A = π(D²−d²)/4 = {A:.1f} {_MM2};  I = π(D⁴−d⁴)/64 = {I:.1f} {_MM4}"
            ),
            "value": round(I, 1),
            "unit": _MM4,
            "formula_id": "section_hollow_circular",
            "citation": cite,
        }
    )
    return A, I, steps


# --------------------------------------------------------------------------- #
# Buckling capacity (kN) at a given length — used by the max_length root-find.
# --------------------------------------------------------------------------- #
def _capacity_kn(model: ColumnBucklingInput, A: float, I: float, K: float, E_gpa: float, E_mpa: float, L: float) -> float:
    L_e = K * L
    P_cr = _PI2 * E_gpa * I / (L_e * L_e)  # kN
    if model.method == "euler":
        return P_cr
    f_y = float(model.yield_strength)
    if model.method == "ec3":
        squash = A * f_y / 1000.0  # N_pl, kN
        lam_bar = math.sqrt(squash / P_cr)
        alpha = _EC3_ALPHA[model.buckling_curve]
        if lam_bar <= 0.2:
            chi = 1.0
        else:
            phi = 0.5 * (1.0 + alpha * (lam_bar - 0.2) + lam_bar * lam_bar)
            chi = min(1.0 / (phi + math.sqrt(max(phi * phi - lam_bar * lam_bar, 0.0))), 1.0)
        return chi * squash / model.gamma_m1
    # aisc
    r = math.sqrt(I / A)
    slend = L_e / r
    F_e = _PI2 * E_mpa / (slend * slend)
    limit = 4.71 * math.sqrt(E_mpa / f_y)
    F_cr = (0.658 ** (f_y / F_e)) * f_y if slend <= limit else 0.877 * F_e
    return 0.90 * F_cr * A / 1000.0


def _fail(model: ColumnBucklingInput, steps: list[dict], limitations: list[str], cite: str | None) -> dict:
    """Honest anomaly: return the work done so far with NO fabricated capacity."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [
            {"symbol": "E", "name": "Modulus of elasticity", "value": f"{model.E:g}", "unit": "GPa", "role": "given"},
        ],
        "assumptions": ["ideal Euler column: initially straight, prismatic, axially and concentrically loaded"],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": [],
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.column_buckling",
            module_version=VERSION,
            formula_id="critical_load",
            standard_citation=cite,
        ),
    }


def _solve_max_length(
    model: ColumnBucklingInput, A: float, I: float, K: float, E_gpa: float, E_mpa: float, cite: str | None
) -> tuple[float | None, list[dict], list[str]]:
    """Find the longest column carrying target_load. Euler is closed form; the code
    curves are monotone-decreasing in L, so a bracketed bisection converges with a
    teachable iteration trace. Returns (L_max, steps, limitations)."""
    target = float(model.target_load)
    steps: list[dict] = []

    if model.method == "euler":
        L_e_max = math.sqrt(_PI2 * E_gpa * I / target)
        L_max = L_e_max / K
        steps.append(
            {
                "label": "Maximum length for the target load (Euler, closed form)",
                "expression": r"L_{max} = \dfrac{1}{K}\sqrt{\dfrac{\pi^2 E I}{P_{target}}}",
                "substituted": (
                    f"L_max = (1/{K:g})·√(π²·{E_gpa:g}·{I:g}/{target:g}) = {L_max:.1f} {_MM}  "
                    f"(P_cr = P_target = {target:g} {_KN} at this length)"
                ),
                "value": round(L_max, 1),
                "unit": _MM,
                "formula_id": "euler_max_length",
                "citation": cite,
            }
        )
        return L_max, steps, []

    # Code methods: capacity falls with length. Its ceiling is the near-squash value
    # at a very short length; if the target exceeds that, no length helps.
    cap_ceiling = _capacity_kn(model, A, I, K, E_gpa, E_mpa, 1.0)
    if target >= cap_ceiling:
        return None, steps, [
            f"target load {target:g} kN meets or exceeds the section's short-column resistance ≈ {cap_ceiling:.1f} kN "
            "— no column length carries this load; a larger cross-section is required, not a different length"
        ]

    lo, hi = 1.0, 1000.0
    guard = 0
    while _capacity_kn(model, A, I, K, E_gpa, E_mpa, hi) >= target and guard < 60:
        hi *= 1.6
        guard += 1
    if _capacity_kn(model, A, I, K, E_gpa, E_mpa, hi) >= target:
        return None, steps, ["could not bracket a length for the target load within the modelled range"]
    steps.append(
        {
            "label": "Bracket the length",
            "expression": r"\text{cap}(L)\;\downarrow\;\text{as }L\uparrow\ \Rightarrow\ \text{cap}(L_{lo})\ge P_{target}>\text{cap}(L_{hi})",
            "substituted": (
                f"cap({lo:.0f}) = {_capacity_kn(model, A, I, K, E_gpa, E_mpa, lo):.1f} ≥ {target:g} kN > "
                f"cap({hi:.0f}) = {_capacity_kn(model, A, I, K, E_gpa, E_mpa, hi):.1f} kN"
            ),
            "value": round(hi, 1),
            "unit": _MM,
            "formula_id": "code_max_length",
            "citation": cite,
        }
    )

    trace: list[tuple[int, float, float]] = []
    for it in range(1, 81):
        mid = 0.5 * (lo + hi)
        c = _capacity_kn(model, A, I, K, E_gpa, E_mpa, mid)
        if it <= 5:
            trace.append((it, mid, c))
        if c >= target:
            lo = mid
        else:
            hi = mid
        if (hi - lo) < 0.01:
            break
    L_max = 0.5 * (lo + hi)
    lines = ";  ".join(f"#{it}: L={m:.0f}→cap={cc:.1f}" for it, m, cc in trace)
    steps.append(
        {
            "label": "Bisect to the length where capacity = target",
            "expression": r"\text{find } L:\;\text{cap}(L) = P_{target}",
            "substituted": f"{lines};  …  converged L_max = {L_max:.1f} {_MM}  (cap ≈ {target:g} {_KN})",
            "value": round(L_max, 1),
            "unit": _MM,
            "formula_id": "code_max_length",
            "citation": cite,
        }
    )
    return L_max, steps, []


# --------------------------------------------------------------------------- #
# Slenderness / strength curve — this column placed on the Euler / yield / code
# envelope. Normalised (χ vs λ̄) when a yield strength is known; otherwise the
# dimensional Euler hyperbola (σ_cr vs λ).
# --------------------------------------------------------------------------- #
def _column_curve(
    model: ColumnBucklingInput,
    lam: float,
    sigma_cr: float,
    E_mpa: float,
    f_y: float | None,
    chi_col: float | None,
) -> dict:
    if f_y is None:
        lam_max = max(lam * 1.6, 200.0)
        euler_pts = [
            {"x": round(lam_max * i / 40.0, 2), "y": round(_PI2 * E_mpa / (lam_max * i / 40.0) ** 2, 2)}
            for i in range(1, 41)
        ]
        return {
            "kind": "column_curve",
            "title": "Euler critical stress vs slenderness",
            "curve": "euler",
            "normalized": False,
            "xLabel": "slenderness λ = L_e / r",
            "yLabel": "critical stress σ_cr (MPa)",
            "eulerCurve": euler_pts,
            "codeCurve": None,
            "yieldCut": None,
            "marker": {"x": round(lam, 2), "y": round(sigma_cr, 2), "label": "this column"},
            "shape": model.shape,
            "diameter": model.D,
        }

    lam_bar_col = math.sqrt(f_y / sigma_cr)
    lam_max = max(lam_bar_col * 1.4, 2.5)
    xs = [lam_max * i / 50.0 for i in range(1, 51)]
    euler_pts = [{"x": round(x, 3), "y": round(min(1.0 / (x * x), 1.5), 4)} for x in xs]

    code_pts: list[dict] | None = None
    if model.method == "ec3":
        alpha = _EC3_ALPHA[model.buckling_curve]
        code_pts = []
        for x in xs:
            if x <= 0.2:
                c = 1.0
            else:
                phi = 0.5 * (1.0 + alpha * (x - 0.2) + x * x)
                c = min(1.0 / (phi + math.sqrt(max(phi * phi - x * x, 0.0))), 1.0)
            code_pts.append({"x": round(x, 3), "y": round(c, 4)})
    elif model.method == "aisc":
        code_pts = []
        for x in xs:
            # AISC E3 in λ̄ terms: F_e = F_y/λ̄²; transition at λ̄ = 1.5 (F_e = 0.44 F_y).
            c = 0.658 ** (x * x) if x <= 1.5 else 0.877 / (x * x)
            code_pts.append({"x": round(x, 3), "y": round(min(c, 1.0), 4)})

    y_col = chi_col if chi_col is not None else min(1.0 / (lam_bar_col * lam_bar_col), 1.0)
    return {
        "kind": "column_curve",
        "title": "Reduction χ vs non-dimensional slenderness λ̄",
        "curve": model.method,
        "normalized": True,
        "xLabel": "non-dimensional slenderness λ̄",
        "yLabel": "reduction χ = N / N_pl",
        "eulerCurve": euler_pts,
        "codeCurve": code_pts,
        "yieldCut": 1.0,
        "marker": {"x": round(lam_bar_col, 3), "y": round(y_col, 4), "label": "this column"},
        "shape": model.shape,
        "diameter": model.D,
    }


def marker_chi(model: ColumnBucklingInput, chi: float | None, F_cr: float | None, f_y: float | None) -> float | None:
    """Reduction that places the column marker on its GOVERNING curve: the EC3 χ,
    the AISC nominal F_cr/F_y (matching the nominal AISC curve, no φ_c), or None for
    pure Euler — where the marker rides the ideal Euler branch χ = 1/λ̄²."""
    if model.method == "ec3":
        return chi
    if model.method == "aisc" and F_cr is not None and f_y:
        return F_cr / f_y
    return None


def run(model: ColumnBucklingInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    # H13 — the column dimensions, the yield strength and the axial loads
    # in the units the exam gave them, converted explicitly to the
    # module's canonical mm / MPa / kN.
    if model.length_unit == "m":
        conv = {}
        notes = []
        for f in ("width_b", "height_h", "D", "t", "L"):
            v = getattr(model, f)
            if v is not None:
                v_mm, _note = length_to_mm(v, "m")
                conv[f] = v_mm
                notes.append(f"{f} = {_note}")
        model = model.model_copy(update=conv)
        steps.append(
            {
                "label": "Column dimensions in mm",
                "expression": r"b, h, D, t, L \text{ in mm}",
                "substituted": "; ".join(notes),
                "value": round(conv.get("L", conv.get("D", 0.0)), 3),
                "unit": _MM,
                "formula_id": "unit-dimensions-m-mm",
                "citation": standard_citation,
                "note": "The exam drawing gives the column in metres; the calculation works in mm — the conversion is shown, not assumed.",
            }
        )
    if model.stress_unit == "kPa" and model.yield_strength is not None:
        f_y, _note = stress_to_mpa(model.yield_strength, "kPa")
        model = model.model_copy(update={"yield_strength": f_y})
        steps.append(
            {
                "label": "Yield strength in MPa",
                "expression": r"f_y = f_{y,kPa} / 1000",
                "substituted": f"f_y = {_note}",
                "value": round(f_y, 3),
                "unit": _MPA,
                "formula_id": "unit-yield-kpa-mpa",
                "citation": standard_citation,
                "note": "The exam gives the yield strength in kPa; 1 MPa = 1000 kPa — the conversion is shown, not assumed.",
            }
        )
    if model.force_unit == "N":
        conv = {}
        notes = []
        for f in ("axial_load", "target_load"):
            v = getattr(model, f)
            if v is not None:
                v_kn, _note = force_to_kn(v, "N")
                conv[f] = v_kn
                notes.append(f"{f} = {_note}")
        if conv:
            model = model.model_copy(update=conv)
            steps.append(
                {
                    "label": "Axial load in kN",
                    "expression": r"N = N_{N} / 1000",
                    "substituted": "; ".join(notes),
                    "value": round(next(iter(conv.values())), 3),
                    "unit": _KN,
                    "formula_id": "unit-load-n-kn",
                    "citation": standard_citation,
                    "note": "The exam gives the load in newtons; the calculation works in kN — the conversion is shown, not assumed.",
                }
            )

    E_gpa = model.E
    E_mpa = E_gpa * 1000.0  # GPa → MPa (= N/mm²)
    # S15 (audit): the AISC path designs on the RECOMMENDED design K
    # (Table C-A-7.1 — 0.65 / 0.80 / 2.10 for fixed ends), because no real
    # joint is perfectly fixed. Euler and EC3 keep the theoretical K — the
    # Euler load is the ideal value, and the EC3 buckling length is an
    # analysis input, not a design-K table.
    K = _K_DESIGN[model.end_condition] if model.method == "aisc" else _K_FACTOR[model.end_condition]

    # Resolve the section (A, I) — a derivation step for dimensioned shapes; none
    # for 'custom' (keeps the original Euler/custom path byte-identical).
    A, I, section_steps = _section(model, standard_citation)
    steps.extend(section_steps)

    # Resolve the length. In max_length mode we solve for it first, then verify at
    # that length via the same capacity core.
    if model.solve_for == "max_length":
        L, ml_steps, ml_limits = _solve_max_length(model, A, I, K, E_gpa, E_mpa, standard_citation)
        if L is None:
            return _fail(model, steps + ml_steps, ml_limits, standard_citation)
        steps.extend(ml_steps)
    else:
        L = float(model.L)

    # ---- Capacity core (steps 1–6: byte-identical for euler + custom) --------
    L_e = K * L
    k_design = _K_DESIGN[model.end_condition]
    k_theoretical = _K_FACTOR[model.end_condition]
    if model.method == "aisc":
        k_note = ("theoretical and design K agree for pinned ends" if k_theoretical == k_design else
                  f"AISC 360 Table C-A-7.1 recommended DESIGN value — theoretical K = {k_theoretical:g}; "
                  "the design value is higher because no real joint is perfectly fixed")
    else:
        k_note = ("theoretical and design K agree for pinned ends" if k_theoretical == k_design else
                  f"theoretical K — the design value is {k_design:g} (AISC Table C-A-7.1), "
                  "which would lengthen L_e and lower the capacity")
    steps.append(
        {
            "label": "Effective length",
            "expression": r"L_e = K\,L",
            "substituted": f"L_e = {K:g}·{L:g} = {L_e:.1f} {_MM}  ({_END_LABEL[model.end_condition]}, K = {K:g}; {k_note})",
            "value": round(L_e, 1),
            "unit": _MM,
            "formula_id": "effective_length",
            "citation": standard_citation,
        }
    )
    checks.assert_true("effective_length_positive", L_e > 0.0, "effective length must be positive")

    r = math.sqrt(I / A)
    steps.append(
        {
            "label": "Radius of gyration",
            "expression": r"r = \sqrt{\dfrac{I}{A}}",
            "substituted": f"r = √({I:g}/{A:g}) = {r:.3f} {_MM}",
            "value": round(r, 3),
            "unit": _MM,
            "formula_id": "radius_of_gyration",
            "citation": standard_citation,
        }
    )
    checks.assert_true("radius_positive", r > 0.0, "radius of gyration must be positive")

    lam = L_e / r
    steps.append(
        {
            "label": "Slenderness ratio",
            "expression": r"\lambda = \dfrac{L_e}{r}",
            "substituted": f"λ = {L_e:.1f}/{r:.3f} = {lam:.2f}",
            "value": round(lam, 2),
            "unit": None,
            "formula_id": "slenderness",
            "citation": standard_citation,
        }
    )

    P_cr = _PI2 * E_gpa * I / (L_e * L_e)  # E in GPa (= kN/mm²), I in mm⁴, L_e in mm → kN
    steps.append(
        {
            "label": "Euler critical buckling load",
            "expression": r"P_{cr} = \dfrac{\pi^2\,E\,I}{L_e^2}",
            "substituted": f"P_cr = π²·{E_gpa:g}·{I:g}/{L_e:.1f}² = {P_cr:.2f} {_KN}",
            "value": round(P_cr, 2),
            "unit": _KN,
            "formula_id": "critical_load",
            "citation": standard_citation,
        }
    )
    checks.non_negative("critical_load_positive", P_cr, "P_cr")

    sigma_cr = P_cr * 1000.0 / A  # kN → N over mm² = MPa
    steps.append(
        {
            "label": "Critical (Euler) stress",
            "expression": r"\sigma_{cr} = \dfrac{P_{cr}}{A}",
            "substituted": f"σ_cr = {P_cr:.2f}×10³/{A:g} = {sigma_cr:.2f} {_MPA}",
            "value": round(sigma_cr, 2),
            "unit": _MPA,
            "formula_id": "critical_stress",
            "citation": standard_citation,
        }
    )

    sigma_cr_lambda = _PI2 * E_mpa / (lam * lam)
    steps.append(
        {
            "label": "Critical stress — cross-check via slenderness",
            "expression": r"\sigma_{cr} = \dfrac{\pi^2 E}{\lambda^2}",
            "substituted": f"σ_cr = π²·{E_mpa:g}/{lam:.2f}² = {sigma_cr_lambda:.2f} {_MPA}  (agrees with P_cr/A)",
            "value": round(sigma_cr_lambda, 2),
            "unit": _MPA,
            "formula_id": "critical_stress",
            "citation": standard_citation,
        }
    )
    checks.assert_true(
        "critical_stress_consistent",
        math.isclose(sigma_cr, sigma_cr_lambda, rel_tol=1e-6),
        "the two routes to σ_cr (P_cr/A and π²E/λ²) must agree",
    )

    # ---- Method-specific resistance / classification -------------------------
    f_y = model.yield_strength
    lambda_1: float | None = None
    elastic: bool | None = None
    lambda_bar: float | None = None
    chi: float | None = None
    N_bRd: float | None = None
    F_cr: float | None = None
    P_n: float | None = None
    phi_Pn: float | None = None
    headline_formula = "critical_load"

    if model.method == "euler":
        if f_y is not None:
            lambda_1 = math.pi * math.sqrt(E_mpa / f_y)
            elastic = sigma_cr <= f_y
            steps.append(
                {
                    "label": "Limiting slenderness & buckling mode",
                    "expression": r"\lambda_1 = \pi\sqrt{\dfrac{E}{f_y}}",
                    "substituted": (
                        f"λ₁ = π·√({E_mpa:g}/{f_y:g}) = {lambda_1:.2f};  "
                        f"λ = {lam:.2f} {'≥' if lam >= lambda_1 else '<'} λ₁ → "
                        f"{'slender: elastic (Euler) buckling governs' if elastic else 'short/intermediate: yields before Euler — σ_cr over-predicts'}"
                    ),
                    "value": round(lambda_1, 2),
                    "unit": None,
                    "formula_id": "limiting_slenderness",
                    "citation": standard_citation,
                }
            )
            checks.assert_true(
                "euler_elastic_valid",
                bool(elastic),
                (
                    f"σ_cr = {sigma_cr:.1f} MPa ≤ f_y = {f_y:g} MPa — elastic buckling governs"
                    if elastic
                    else f"σ_cr = {sigma_cr:.1f} MPa exceeds f_y = {f_y:g} MPa — the column squashes/yields first; Euler over-predicts its capacity"
                ),
            )

    elif model.method == "ec3":
        headline_formula = "ec3_nbrd"
        N_cr = P_cr  # kN
        squash = A * f_y / 1000.0  # N_pl = A·f_y, kN
        lambda_bar = math.sqrt(squash / N_cr)
        steps.append(
            {
                "label": "Non-dimensional slenderness",
                "expression": r"\bar{\lambda} = \sqrt{\dfrac{A\,f_y}{N_{cr}}} = \sqrt{\dfrac{N_{pl}}{N_{cr}}}",
                "substituted": (
                    f"N_pl = A·f_y = {A:g}·{f_y:g} = {squash:.1f} kN;  N_cr = {N_cr:.2f} kN;  "
                    f"λ̄ = √({squash:.1f}/{N_cr:.2f}) = {lambda_bar:.3f}"
                ),
                "value": round(lambda_bar, 3),
                "unit": None,
                "formula_id": "ec3_lambda_bar",
                "citation": standard_citation,
            }
        )
        alpha = _EC3_ALPHA[model.buckling_curve]
        if lambda_bar <= 0.2:
            chi = 1.0
            steps.append(
                {
                    "label": "Reduction factor (stocky — no buckling reduction)",
                    "expression": r"\bar{\lambda} \le 0.2 \Rightarrow \chi = 1.0",
                    "substituted": f"λ̄ = {lambda_bar:.3f} ≤ 0.2 → χ = 1.0 (member squashes; no buckling reduction)",
                    "value": 1.0,
                    "unit": None,
                    "formula_id": "ec3_chi",
                    "citation": standard_citation,
                }
            )
        else:
            phi = 0.5 * (1.0 + alpha * (lambda_bar - 0.2) + lambda_bar * lambda_bar)
            steps.append(
                {
                    "label": f"Imperfection factor Φ (curve {model.buckling_curve}, α = {alpha:g})",
                    "expression": r"\Phi = 0.5\left[1 + \alpha(\bar{\lambda}-0.2) + \bar{\lambda}^2\right]",
                    "substituted": f"Φ = 0.5[1 + {alpha:g}({lambda_bar:.3f}−0.2) + {lambda_bar:.3f}²] = {phi:.4f}",
                    "value": round(phi, 4),
                    "unit": None,
                    "formula_id": "ec3_phi",
                    "citation": standard_citation,
                }
            )
            chi = min(1.0 / (phi + math.sqrt(max(phi * phi - lambda_bar * lambda_bar, 0.0))), 1.0)
            steps.append(
                {
                    "label": "Reduction factor χ",
                    "expression": r"\chi = \dfrac{1}{\Phi + \sqrt{\Phi^2 - \bar{\lambda}^2}} \le 1",
                    "substituted": f"λ̄ = {lambda_bar:.3f} > 0.2, so the curve applies — "
                    f"χ = 1/({phi:.4f} + √({phi:.4f}²−{lambda_bar:.3f}²)) = {chi:.4f}",
                    "value": round(chi, 4),
                    "unit": None,
                    "formula_id": "ec3_chi",
                    "citation": standard_citation,
                }
            )
        N_bRd = chi * squash / model.gamma_m1
        steps.append(
            {
                "label": "Design buckling resistance",
                "expression": r"N_{b,Rd} = \dfrac{\chi\,A\,f_y}{\gamma_{M1}}",
                "substituted": f"N_b,Rd = {chi:.4f}·{squash:.1f}/{model.gamma_m1:g} = {N_bRd:.2f} {_KN}",
                "value": round(N_bRd, 2),
                "unit": _KN,
                "formula_id": "ec3_nbrd",
                "citation": standard_citation,
            }
        )
        checks.non_negative("buckling_resistance_positive", N_bRd, "N_b,Rd")

    else:  # aisc
        headline_formula = "aisc_phi_pn"
        F_e = _PI2 * E_mpa / (lam * lam)  # MPa (= σ_cr)
        steps.append(
            {
                "label": "Elastic buckling stress",
                "expression": r"F_e = \dfrac{\pi^2 E}{(L_e/r)^2}",
                "substituted": f"F_e = π²·{E_mpa:g}/{lam:.2f}² = {F_e:.2f} {_MPA}",
                "value": round(F_e, 2),
                "unit": _MPA,
                "formula_id": "aisc_fe",
                "citation": standard_citation,
            }
        )
        limit = 4.71 * math.sqrt(E_mpa / f_y)
        inelastic = lam <= limit
        if inelastic:
            F_cr = (0.658 ** (f_y / F_e)) * f_y
            crit_note = f"λ = {lam:.2f} ≤ 4.71√(E/F_y) = {limit:.2f} → inelastic"
            crit_expr = r"F_{cr} = \left[0.658^{\,F_y/F_e}\right] F_y"
            crit_sub = f"F_cr = 0.658^({f_y:g}/{F_e:.2f})·{f_y:g} = {F_cr:.2f} {_MPA}  ({crit_note})"
        else:
            F_cr = 0.877 * F_e
            crit_note = f"λ = {lam:.2f} > 4.71√(E/F_y) = {limit:.2f} → elastic"
            crit_expr = r"F_{cr} = 0.877\,F_e"
            crit_sub = f"F_cr = 0.877·{F_e:.2f} = {F_cr:.2f} {_MPA}  ({crit_note})"
        steps.append(
            {
                "label": "Critical stress (AISC 360 §E3)",
                "expression": crit_expr,
                "substituted": crit_sub,
                "value": round(F_cr, 2),
                "unit": _MPA,
                "formula_id": "aisc_fcr",
                "citation": standard_citation,
            }
        )
        P_n = F_cr * A / 1000.0  # kN
        phi_Pn = 0.90 * P_n
        steps.append(
            {
                "label": "Nominal & design compressive strength (LRFD)",
                "expression": r"P_n = F_{cr} A_g,\qquad \phi_c P_n\ \ (\phi_c = 0.90)",
                "substituted": f"P_n = {F_cr:.2f}·{A:g}/10³ = {P_n:.2f} kN;  φ_c·P_n = 0.90·{P_n:.2f} = {phi_Pn:.2f} {_KN}",
                "value": round(phi_Pn, 2),
                "unit": _KN,
                "formula_id": "aisc_phi_pn",
                "citation": standard_citation,
            }
        )
        checks.non_negative("design_strength_positive", phi_Pn, "phi_Pn")

    # Design capacity (kN) actually reported as the headline for this method.
    capacity_kN = {"euler": P_cr, "ec3": N_bRd, "aisc": phi_Pn}[model.method]
    capacity_symbol = {"euler": "P_{cr}", "ec3": "N_{b,Rd}", "aisc": r"\phi_c P_n"}[model.method]

    # Optional utilisation / load-factor check when an applied load is supplied.
    if model.solve_for == "capacity" and model.axial_load is not None and capacity_kN:
        N_app = model.axial_load
        if model.method == "euler":
            fos = capacity_kN / N_app
            steps.append(
                {
                    "label": "Load factor against elastic buckling",
                    "expression": r"\lambda_{cr} = \dfrac{P_{cr}}{N}",
                    "substituted": f"λ_cr = {capacity_kN:.2f}/{N_app:g} = {fos:.2f}  (elastic buckling load factor; not a code capacity)",
                    "value": round(fos, 2),
                    "unit": None,
                    "formula_id": "utilization",
                    "citation": standard_citation,
                }
            )
        else:
            util = N_app / capacity_kN
            steps.append(
                {
                    "label": "Utilisation",
                    "expression": r"\text{util} = \dfrac{N_{Ed}}{" + capacity_symbol + r"}",
                    "substituted": f"util = {N_app:g}/{capacity_kN:.2f} = {util:.3f} → {'OK (≤ 1)' if util <= 1.0 + 1e-9 else 'FAILS (> 1)'}",
                    "value": round(util, 3),
                    "unit": None,
                    "formula_id": "utilization",
                    "citation": standard_citation,
                }
            )
            checks.assert_true(
                "member_adequate",
                util <= 1.0 + 1e-9,
                f"utilisation {util:.3f} {'≤' if util <= 1.0 + 1e-9 else '>'} 1 — N_Ed = {N_app:g} kN vs {capacity_symbol} = {capacity_kN:.1f} kN",
            )

    # ---- Results -------------------------------------------------------------
    if model.method == "euler":
        results = [
            {"key": "P_cr", "symbol": "P_{cr}", "value": round(P_cr, 2), "unit": _KN, "classification": "result"},
            {"key": "sigma_cr", "symbol": r"\sigma_{cr}", "value": round(sigma_cr, 2), "unit": _MPA, "classification": "result"},
            {"key": "lambda", "symbol": r"\lambda", "value": round(lam, 2), "unit": "", "classification": "result"},
            {"key": "L_e", "symbol": "L_e", "value": round(L_e, 1), "unit": _MM, "classification": "intermediate"},
            {"key": "r", "symbol": "r", "value": round(r, 3), "unit": _MM, "classification": "intermediate"},
        ]
    elif model.method == "ec3":
        results = [
            {"key": "N_b_Rd", "symbol": "N_{b,Rd}", "value": round(N_bRd, 2), "unit": _KN, "classification": "result"},
            {"key": "chi", "symbol": r"\chi", "value": round(chi, 4), "unit": "", "classification": "result"},
            {"key": "lambda_bar", "symbol": r"\bar{\lambda}", "value": round(lambda_bar, 3), "unit": "", "classification": "result"},
            {"key": "P_cr", "symbol": "N_{cr}", "value": round(P_cr, 2), "unit": _KN, "classification": "intermediate"},
            {"key": "lambda", "symbol": r"\lambda", "value": round(lam, 2), "unit": "", "classification": "intermediate"},
            {"key": "L_e", "symbol": "L_e", "value": round(L_e, 1), "unit": _MM, "classification": "intermediate"},
            {"key": "r", "symbol": "r", "value": round(r, 3), "unit": _MM, "classification": "intermediate"},
        ]
    else:  # aisc
        results = [
            {"key": "phi_Pn", "symbol": r"\phi_c P_n", "value": round(phi_Pn, 2), "unit": _KN, "classification": "result"},
            {"key": "P_n", "symbol": "P_n", "value": round(P_n, 2), "unit": _KN, "classification": "result"},
            {"key": "F_cr", "symbol": "F_{cr}", "value": round(F_cr, 2), "unit": _MPA, "classification": "result"},
            {"key": "lambda", "symbol": r"\lambda", "value": round(lam, 2), "unit": "", "classification": "intermediate"},
            {"key": "L_e", "symbol": "L_e", "value": round(L_e, 1), "unit": _MM, "classification": "intermediate"},
            {"key": "r", "symbol": "r", "value": round(r, 3), "unit": _MM, "classification": "intermediate"},
        ]
    if model.solve_for == "max_length":
        results.insert(
            0, {"key": "L_max", "symbol": "L_{max}", "value": round(L, 1), "unit": _MM, "classification": "result"}
        )

    # ---- Parameters ----------------------------------------------------------
    parameters = [
        {"symbol": "E", "name": "Modulus of elasticity", "value": f"{E_gpa:g}", "unit": "GPa", "role": "given"},
        {"symbol": "I", "name": "Second moment of area (buckling axis)", "value": f"{I:g}", "unit": _MM4, "role": "given" if model.shape == "custom" else "derived"},
        {"symbol": "A", "name": "Cross-sectional area", "value": f"{A:g}", "unit": _MM2, "role": "given" if model.shape == "custom" else "derived"},
        {"symbol": "L", "name": "Unbraced length", "value": f"{L:g}", "unit": _MM, "role": "derived" if (model.solve_for == "max_length" or model.length_unit == "m") else "given"},
        {"symbol": "K", "name": f"Effective-length factor ({_END_LABEL[model.end_condition]})", "value": f"{K:g}", "unit": "", "role": "given"},
        {"symbol": "L_e", "name": "Effective length", "value": f"{L_e:.1f}", "unit": _MM, "role": "derived"},
        {"symbol": "r", "name": "Radius of gyration", "value": f"{r:.3f}", "unit": _MM, "role": "derived"},
        {"symbol": r"\lambda", "name": "Slenderness ratio", "value": f"{lam:.2f}", "unit": "", "role": "derived"},
        {"symbol": "P_{cr}", "name": "Euler critical load", "value": f"{P_cr:.2f}", "unit": _KN, "role": "derived"},
        {"symbol": r"\sigma_{cr}", "name": "Critical stress", "value": f"{sigma_cr:.2f}", "unit": _MPA, "role": "derived"},
    ]
    if f_y is not None:
        parameters.append({"symbol": "f_y", "name": "Yield strength", "value": f"{f_y:g}", "unit": _MPA, "role": "derived" if model.stress_unit == "kPa" else "given"})
    if model.method == "euler" and lambda_1 is not None:
        parameters.append({"symbol": r"\lambda_1", "name": "Limiting slenderness", "value": f"{lambda_1:.2f}", "unit": "", "role": "derived"})
    if model.method == "ec3":
        parameters.append({"symbol": r"\bar{\lambda}", "name": "Non-dimensional slenderness", "value": f"{lambda_bar:.3f}", "unit": "", "role": "derived"})
        parameters.append({"symbol": r"\chi", "name": f"Reduction factor (curve {model.buckling_curve})", "value": f"{chi:.4f}", "unit": "", "role": "derived"})
        parameters.append({"symbol": r"\gamma_{M1}", "name": "Partial factor", "value": f"{model.gamma_m1:g}", "unit": "", "role": "given"})
        parameters.append({"symbol": "N_{b,Rd}", "name": "Design buckling resistance", "value": f"{N_bRd:.2f}", "unit": _KN, "role": "derived"})
    if model.method == "aisc":
        parameters.append({"symbol": "F_{cr}", "name": "Critical stress", "value": f"{F_cr:.2f}", "unit": _MPA, "role": "derived"})
        parameters.append({"symbol": "P_n", "name": "Nominal compressive strength", "value": f"{P_n:.2f}", "unit": _KN, "role": "derived"})
        parameters.append({"symbol": r"\phi_c P_n", "name": "Design compressive strength (LRFD)", "value": f"{phi_Pn:.2f}", "unit": _KN, "role": "derived"})
    if model.solve_for == "max_length":
        parameters.append({"symbol": "P_{target}", "name": "Target axial load", "value": f"{model.target_load:g}", "unit": _KN, "role": "derived" if model.force_unit == "N" else "given"})

    # ---- Limitations ---------------------------------------------------------
    limitations = [
        "elastic Euler theory underlies the critical load: an ideal, initially-straight, concentrically-loaded prismatic column",
        "the minor-axis I must be used unless the column is braced about that axis",
    ]
    if model.method == "euler":
        limitations.append(
            "no material yielding or imperfection is modelled — for a real design resistance choose the EC3 or AISC method"
        )
    if model.method == "ec3":
        limitations.append(
            f"buckling curve '{model.buckling_curve}' (α = {_EC3_ALPHA[model.buckling_curve]:g}) is user-selected — confirm it against EN 1993-1-1 Table 6.2 for the section type and buckling axis"
        )
    if model.method == "aisc":
        limitations.append("LRFD (φ_c = 0.90) reported; for ASD divide the nominal P_n by Ω_c = 1.67")
    if elastic is False:
        limitations.insert(
            0,
            "σ_cr exceeds the yield strength — this is a short/intermediate column that yields before it buckles elastically; the Euler load is not attainable",
        )

    plots = [_column_curve(model, lam, sigma_cr, E_mpa, f_y, marker_chi(model, chi, F_cr, f_y))]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "ideal Euler column: initially straight, prismatic, axially and concentrically loaded",
            "linear-elastic material up to buckling (the code methods add the imperfection/yield reduction on top)",
            "effective length from the AISC recommended design K (Table C-A-7.1) for the stated end restraints"
            if model.method == "aisc" else
            "effective length from the theoretical K for the stated end restraints",
            "buckling about the axis of the supplied second moment of area I",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": plots,
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.column_buckling",
            module_version=VERSION,
            formula_id=headline_formula,
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.column_buckling",
        version=VERSION,
        domain="structural",
        schema=ColumnBucklingInput,
        fn=run,
        output_keys=["P_cr", "sigma_cr", "lambda", "L_e", "r", "N_b_Rd", "chi", "lambda_bar", "phi_Pn", "P_n", "F_cr", "L_max"],
        formula_ids=[
            "effective_length",
            "radius_of_gyration",
            "slenderness",
            "critical_load",
            "critical_stress",
            "limiting_slenderness",
            "section_rectangular",
            "section_circular",
            "section_hollow_circular",
            "ec3_lambda_bar",
            "ec3_phi",
            "ec3_chi",
            "ec3_nbrd",
            "aisc_fe",
            "aisc_fcr",
            "aisc_phi_pn",
            "utilization",
            "euler_max_length",
            "code_max_length",
        ],
    )
)
