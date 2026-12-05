"""struct.rc_column — axial-moment (N–M) interaction strength of a short
reinforced-concrete column section, for **any common section**, under **any of
three design codes**, answering **whichever design question is asked**.

A column resists axial load *and* bending at once, so its strength is not one
number but an **interaction diagram**: the envelope of (N, M) pairs the section
can just carry. Each point on it corresponds to a different neutral-axis depth
``c`` and is found from strain compatibility — plane sections stay plane, the
concrete crushes at ε_cu at the extreme compression fibre, every steel layer
takes the stress its strain earns (elastic up to yield). The engine builds that
envelope from first principles and reports its anchor points with worked steps:

* **squash load** ``N_0`` (pure axial, M = 0) — every fibre in compression;
* **balanced point** (``M_bal``, ``N_bal``) — the extreme tension steel reaches
  yield just as the concrete crushes; the moment is near its maximum here;
* **pure bending** ``M_0`` (N = 0) — the section behaves as a beam;
* **pure tension** ``N_t`` (M = 0) — every bar yields in tension.

Sections
--------
* ``rectangular`` — width ``b`` × depth ``h`` with symmetric reinforcement: a
  layer near each face (``As2`` at the compression face, ``As1`` at the tension
  face, both at ``cover`` to the bar centre). The default.
* ``circular`` — diameter ``D`` with ``n_bars`` evenly spaced on a ring at
  ``cover`` to the bar centres; the concrete compression block is a circular
  segment (closed-form area and centroid) and the bars are summed discretely.

Code
----
* ``EC2`` — BS EN 1992-1-1 rectangular stress block (depth λ·c, stress η·f_cd),
  design strengths ``f_cd = α_cc·f_ck/γ_c`` and ``f_yd = f_yk/γ_s``; the partial
  factors already carry the safety margin, so the interaction curve is N_Rd–M_Rd.
* ``ACI`` — ACI 318 Whitney block (``a = β₁·c``, stress ``0.85·f'_c``) with the
  strength-reduction factor ``φ`` that varies with the extreme-fibre tensile
  strain (0.65 compression-controlled → 0.90 tension-controlled). The curve is
  the φ-reduced φM_n–φP_n envelope, with the tied-column axial cap φ·0.80·P_0.
* ``BS8110`` — BS 8110-1:1997 simplified stress block (uniform stress
  ``0.67·f_cu/γ_m`` over ``0.9x``, γ_m = 1.50 concrete / 1.15 steel, §3.8.4.1
  with the beam assumptions of §3.4.4.1). ``fck`` is read as the cube strength
  ``f_cu``; no ``φ`` — the partial factors already carry the safety margin.
  Minimum compression steel 0.4% of ``A_g`` (Table 3.25). Target edition:
  the final amended BS 8110-1:1997 (Amendment 3, 2005).

Bars inside the compression block get the usual displaced-concrete deduction
(their force uses ``f_si − σ``) so the squash anchor reduces exactly to the
textbook ``N_0 = σ(A_g − A_st) + f_yd A_st``.

Solve for
---------
* ``moment`` — CAPACITY at a given axial load: given ``N_Ed`` (``P_u``), find the
  neutral axis that carries it and return the moment capacity ``M_Rd`` — the
  ordinate of the interaction diagram at that axial level — with where the point
  sits relative to the balanced point. The default.
* ``check`` — UTILISATION of a demand pair ``(N_Ed, M_Ed)``: return the capacity
  ``M_Rd`` at ``N_Ed`` and the ratio ``M_Ed / M_Rd`` (≤ 1 ⇒ inside the envelope).
* ``biaxial`` — BS 8110-1:1997 §3.8.4.5 ONLY (symmetrically-reinforced
  rectangular sections, compressive axial load): given ``(N_Ed, M_Edx, M_Edy)``,
  read the coefficient ``β`` from Table 3.22 at ``N/(b·h·f_cu)`` (linear
  interpolation; β = 0.30 at a ratio ≥ 0.6), pick the governing axis by
  ``M_x/h'`` vs ``M_y/b'`` (``h' = h − cover``, ``b' = b − cover`` — the
  effective depths of Figure 3.22), form the equivalent uniaxial moment
  ``M'`` (eq 40/41), and check ``M'`` against the uniaxial capacity about
  that axis at the same ``N_Ed``. The y-axis capacity is the capacity of the
  section rotated 90° (same layer areas at the same cover) — the clause's
  symmetrically-reinforced assumption applied to this module's two-layer
  steel model. EC2 §5.8.9 is a different rule (a power-law interaction) and
  ACI 318 has no simplified biaxial equation, so biaxial is refused for
  those codes and for circular sections.

The full interaction diagram (anchors + the demand/capacity marker) is returned
as a plot for every mode. Lengths in mm, strengths in MPa, forces in kN, moments
in kN·m. An axial demand beyond the section's capacity, or a geometry that cannot
be resolved, is reported honestly rather than fabricated. Deterministic,
self-checking and fully transparent (docs/GUARDRAILS.md §4); the LLM must never
reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import bar_area, compute_load_buildup, force_to_kn, length_to_mm, moment_to_knm, parse_bar_spec, stress_to_mpa
from ...core.validation import Checks
from ...schemas.structural.rc_column import RcColumnInput

VERSION = "0.3.0"
_MM = "mm"
_MM2 = "mm²"
_MPA = "MPa"
_KNM = "kN·m"
_KN = "kN"
_ES = 200000.0  # modulus of elasticity of reinforcement, MPa

# BS 8110-1:1997 Table 3.22 — coefficient β for biaxial bending (§3.8.4.5),
# against N/(b·h·f_cu). The tabulated values are the linear form
# β = 1 − 0.7·N/(0.6·b·h·f_cu) rounded to 2 dp at every point (max deviation
# 0.0033), so linear interpolation between them is the module's rule; at a
# ratio ≥ 0.6 the table gives β = 0.30.
_BETA_TABLE_3_22: tuple[tuple[float, float], ...] = (
    (0.0, 1.00), (0.1, 0.88), (0.2, 0.77), (0.3, 0.65),
    (0.4, 0.53), (0.5, 0.42), (0.6, 0.30),
)


def _beta_3_22(ratio: float) -> float:
    """β from BS 8110-1 Table 3.22, linearly interpolated; 0.30 at ratio ≥ 0.6."""
    if ratio <= 0.0:
        return 1.00
    if ratio >= 0.6:
        return 0.30
    for (r0, b0), (r1, b1) in zip(_BETA_TABLE_3_22, _BETA_TABLE_3_22[1:]):
        if r0 <= ratio <= r1:
            return b0 + (ratio - r0) / (r1 - r0) * (b1 - b0)
    return 0.30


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


def _stress_block_factors(fck: float) -> tuple[float, float, float]:
    """EC2 §3.1.7 rectangular-block factors (λ, η) and ultimate strain ε_cu."""
    if fck <= 50.0:
        return 0.8, 1.0, 0.0035
    lam = 0.8 - (fck - 50.0) / 400.0
    eta = 1.0 - (fck - 50.0) / 200.0
    eps_cu3 = (2.6 + 35.0 * ((90.0 - fck) / 100.0) ** 4) / 1000.0
    return lam, eta, eps_cu3


def _aci_beta1(fc: float) -> float:
    """ACI 318 §22.2.2.4.3 stress-block depth factor β₁ (SI)."""
    if fc <= 28.0:
        return 0.85
    return max(0.65, 0.85 - 0.05 * (fc - 28.0) / 7.0)


def _aci_phi(eps_t: float, eps_ty: float) -> tuple[float, str]:
    """ACI 318 strength-reduction factor φ for a tied member, from the net tensile
    strain ε_t (0.65 compression-controlled → 0.90 tension-controlled)."""
    if eps_t >= 0.005:
        return 0.90, "tension-controlled"
    if eps_t <= eps_ty:
        return 0.65, "compression-controlled"
    return 0.65 + 0.25 * (eps_t - eps_ty) / (0.005 - eps_ty), "transition"


# ── Phase 1 stated-conditions helpers: each states the condition tested, the
# numbers compared and the branch taken, phrased for the exact condition
# happening — whether it bites or not. Text only; no value is computed here. ──

def _ec2_block_note(fck: float, lam: float, eta: float, eps_cu: float) -> str:
    """EC2 §3.1.7 stress-block branch: constant factors up to C50/60, reducing above."""
    if fck <= 50.0:
        return (f"f_ck = {fck:g} MPa ≤ 50 MPa, so λ, η stay at their constant values "
                f"(λ = {lam:.3f}, η = {eta:.3f}) and ε_cu = {eps_cu:.4f}")
    return (f"f_ck = {fck:g} MPa > 50 MPa, so λ and η reduce with strength "
            f"(λ = {lam:.3f}, η = {eta:.3f}) and ε_cu falls to {eps_cu:.4f}")


def _aci_beta1_note(fc: float, beta1: float) -> str:
    """ACI 318 §22.2.2.4.3 β₁ branch: 0.85 up to 28 MPa, reducing above, 0.65 floor."""
    if fc <= 28.0:
        return f"f'_c = {fc:g} MPa ≤ 28 MPa, so β₁ stays at 0.85 (β₁ = {beta1:.4f})"
    if beta1 <= 0.65 + 1e-9:
        return (f"f'_c = {fc:g} MPa > 28 MPa, so β₁ reduces 0.05 per 7 MPa above 28 MPa "
                f"and has hit its 0.65 floor (β₁ = {beta1:.4f})")
    return (f"f'_c = {fc:g} MPa > 28 MPa, so β₁ reduces 0.05 per 7 MPa above 28 MPa "
            f"(β₁ = {beta1:.4f})")


def _aci_phi_note(eps_t: float, eps_ty: float, phi: float) -> str:
    """ACI 318 φ branch from the net tensile strain, stated with the comparison.

    The 1e-6 strain tolerance is a solver-noise guard only: at the balanced
    point ε_t equals ε_ty analytically, and the root-finder lands a hair
    either side — without it the note would print the false-looking
    "0.00250 < 0.00250". The φ value itself is untouched.
    """
    if eps_t >= 0.005 - 1e-6:
        return f"ε_t = {eps_t:.5f} ≥ 0.005, so tension-controlled — φ = {phi:.3f}"
    if eps_t <= eps_ty + 1e-6:
        return f"ε_t = {eps_t:.5f} ≤ ε_ty = {eps_ty:.5f}, so compression-controlled — φ = {phi:.3f}"
    return (f"ε_ty = {eps_ty:.5f} < ε_t = {eps_t:.5f} < 0.005, so transition — "
            f"φ interpolates between 0.65 and 0.90 (φ = {phi:.3f})")


# --------------------------------------------------------------------------- #
# Concrete compression block: gross area and its first moment about the top
# fibre, for a rectangular width or a circular segment. Returns (area, q_top)
# so the resultant depth is q_top / area.
# --------------------------------------------------------------------------- #
def _concrete_block(shape: str, b: float, h: float, D: float, a: float) -> tuple[float, float]:
    if shape == "rectangular":
        ae = min(max(a, 0.0), h)
        area = b * ae
        return area, area * ae / 2.0
    # circular — segment (cap) of height ae measured from the top of the disk
    R = D / 2.0
    ae = min(max(a, 0.0), D)
    if ae <= 0.0:
        return 0.0, 0.0
    if ae >= D:
        area = math.pi * R * R
        return area, area * R  # centroid at the centre
    root = math.sqrt(max(2.0 * R * ae - ae * ae, 0.0))  # = √(R² − (R−ae)²)
    area = R * R * math.acos((R - ae) / R) - (R - ae) * root
    # first moment about the top fibre: Q = R·A − (2/3)·root³  (derived by integration)
    q_top = R * area - (2.0 / 3.0) * root ** 3
    return area, q_top


def _steel_layers(model: RcColumnInput) -> list[tuple[float, float]]:
    """Reinforcement as (area, depth-from-compression-face) pairs."""
    if model.shape == "rectangular":
        As2 = model.As2 if model.As2 is not None else model.As1  # compression face
        return [
            (float(As2), float(model.cover)),
            (float(model.As1), float(model.h) - float(model.cover)),
        ]
    # circular: n bars evenly spaced on a ring at radius r_s, angle from the top
    R = float(model.D) / 2.0
    r_s = R - float(model.cover)
    n = int(model.n_bars)
    a_bar = float(model.As_total) / n
    layers: list[tuple[float, float]] = []
    for i in range(n):
        theta = 2.0 * math.pi * i / n          # 0 at the top, increasing downward
        d_i = R - r_s * math.cos(theta)        # depth from the compression face
        layers.append((a_bar, d_i))
    return layers


def _fail(model, steps, checks, limitations, cite):
    """Honest failure: no fabricated number. The reason is shown in the steps and
    stated as a limitation, with the checks accumulated so far preserved."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "plane sections remain plane; concrete crushes at ε_cu; concrete tensile strength neglected",
            "symmetric reinforcement → the plastic centroid coincides with the geometric centroid",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.rc_column",
            module_version=VERSION,
            formula_id="rc_col_interaction",
            standard_citation=cite,
        ),
    }


def run(model: RcColumnInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    code = model.code
    shape = model.shape
    solve_for = model.solve_for
    cite = standard_citation

    # H13 — units the exam gave, converted explicitly to the module's
    # canonical mm / kN / MPa / kN·m / kPa before any use. A default unit
    # adds no step and changes nothing.
    _h13_updates: dict = {}
    _h13_converted: set[str] = set()
    _h13_parts: dict[str, list[str]] = {}
    _h13_first: dict[str, float] = {}
    for _f, _sym, _label, _kind in [
        ('b', "b", 'Section width b', 'len'),
        ('h', "h", 'Section depth h', 'len'),
        ('D', "D", 'Section diameter D', 'len'),
        ('cover', "cover", 'Cover to bar centroid', 'len'),
        ('N_Ed', "N_{Ed}", 'Factored axial load N_Ed', 'force'),
        ('M_Ed', "M_{Ed}", 'Factored moment M_Ed', 'moment'),
        ('M_Edx', "M_{Edx}", 'Factored moment M_Edx', 'moment'),
        ('M_Edy', "M_{Edy}", 'Factored moment M_Edy', 'moment'),
        ('fck', ("f_{ck}" if code == "EC2" else "f_{cu}" if code == "BS8110" else "f'_c"), 'Concrete strength f_ck', 'stress'),
        ('fyk', ("f_{yk}" if code == "EC2" else "f_y"), 'Steel yield f_yk', 'stress'),
    ]:
        _v = getattr(model, _f, None)
        if _v is None:
            continue
        if _f == "q_allow" and getattr(model, "upstream", None) is not None:
            continue  # carried forward (H6) — already in kPa, no unit applies
        _u = getattr(model, f"{_f}_unit")
        _cv = None
        _note = None
        if _kind == "len" and _u == "m":
            _cv, _note = length_to_mm(_v, "m")
        elif _kind == "force" and _u == "N":
            _cv, _note = force_to_kn(_v, "N")
        elif _kind == "moment" and _u == "N·m":
            _cv, _note = moment_to_knm(_v, "N·m")
        elif _kind == "stress" and _u == "kPa":
            _cv, _note = stress_to_mpa(_v, "kPa")
        elif _kind == "press" and _u == "MPa":
            _cv = _v * 1000.0
            _note = f"{_v:g} MPa × 1000 = {_cv:g} kPa"
        elif _kind == "press2" and _u == "N/m²":
            _cv = _v / 1000.0
            _note = f"{_v:g} N/m² ÷ 1000 = {_cv:g} kN/m²"
        elif _kind == "mompm" and _u == "N·m/m":
            _cv = _v / 1000.0
            _note = f"{_v:g} N·m/m ÷ 1000 = {_cv:g} kN·m/m"
        elif _kind == "udl" and _u == "N/m":
            _cv, _note = udl_to_kn_m(_v, "N/m")
        if _cv is None:
            continue
        _h13_updates[_f] = _cv
        _h13_converted.add(_sym)
        _h13_parts.setdefault(_kind, []).append(f"{_label}: {_note}")
        _h13_first.setdefault(_kind, _cv)
    if _h13_updates:
        model = model.model_copy(update=_h13_updates)
    for _kind, _meta in {
        'len': ('Lengths in millimetres', 'l = l_{m} \\times 1000', 'mm', 'unit-length-m-mm', 'The exam gives these lengths in metres; the calculation works in millimetres — converted here, not assumed.'),
        'force': ('Forces in kilonewtons', 'F = F_{N} / 1000', 'kN', 'unit-force-n-kn', 'The exam gives these forces in newtons; the calculation works in kilonewtons — converted here, not assumed.'),
        'moment': ('Moments in kilonewton-metres', 'M = M_{N\\cdot m} / 1000', 'kN·m', 'unit-moment-nm-knm', 'The exam gives these moments in newton-metres; the calculation works in kilonewton-metres — converted here, not assumed.'),
        'stress': ('Strengths in megapascals', 'f = f_{kPa} / 1000', 'MPa', 'unit-stress-kpa-mpa', 'The exam gives these strengths in kilopascals; the calculation works in megapascals — converted here, not assumed.'),
        'press': ('Pressures in kilopascals', 'q = q_{MPa} \\times 1000', 'kPa', 'unit-pressure-mpa-kpa', 'The exam gives this pressure in megapascals; the calculation works in kilopascals — converted here, not assumed.'),
        'press2': ('Pressures in kilonewtons per square metre', 'w = w_{N/m^2} / 1000', 'kN/m²', 'unit-pressure-nm2-knm2', 'The exam gives these pressures in newtons per square metre; the calculation works in kilonewtons per square metre — converted here, not assumed.'),
        'mompm': ('Moments per metre in kilonewton-metres per metre', 'm = m_{N\\cdot m/m} / 1000', 'kN·m/m', 'unit-moment-per-m-nm-knm', 'The exam gives these moments in newton-metres per metre; the calculation works in kilonewton-metres per metre — converted here, not assumed.'),
        'udl': ('Line loads in kilonewtons per metre', 'w = w_{N/m} / 1000', 'kN/m', 'unit-udl-nm-knm', 'The exam gives this line load in newtons per metre; the calculation works in kilonewtons per metre — converted here, not assumed.'),
    }.items():
        _ps = _h13_parts.get(_kind)
        if _ps:
            _label, _expr, _unit, _fid, _note = _meta
            steps.append(_step(_label, _expr, "; ".join(_ps), round(_h13_first[_kind], 3), _unit, _fid, cite, note=_note))
    # ── H1/H3 preamble: resolve the axial load and the steel first ───────────
    updates: dict = {}
    if model.bars is not None:
        spec = parse_bar_spec(model.bars.text)
        if shape == "rectangular":
            # Split equally between the two faces (symmetric reinforcement).
            updates["As1"] = spec["area"] / 2.0
            updates["As2"] = spec["area"] / 2.0
            steps.append(_step(
                "Longitudinal steel from the bar notation (BS 4449 Table 7 bar areas)",
                r"A_s = n\,A_\phi",
                f"{spec['label']} → A_s,tot = {spec['n']} × {bar_area(spec['dia']):g} = {spec['area']:.1f} mm², "
                f"split equally between the two faces: A_s1 = A_s2 = {spec['area'] / 2.0:.1f} mm²",
                spec["area"], _MM2, "bars_to_area", cite,
            ))
        else:
            updates["n_bars"] = spec["n"]
            updates["As_total"] = spec["area"]
            steps.append(_step(
                "Longitudinal steel from the bar notation (BS 4449 Table 7 bar areas)",
                r"A_s = n\,A_\phi",
                f"{spec['label']} → n = {spec['n']} bars, A_s,tot = {spec['n']} × {bar_area(spec['dia']):g} = {spec['area']:.1f} mm²",
                spec["area"], _MM2, "bars_to_area", cite,
            ))
    if model.load_buildup is not None:
        bu = model.load_buildup
        bu_out = compute_load_buildup(
            bu.components, code, "kN",
            self_weight=bu.self_weight, self_weight_label=bu.self_weight_label,
            effect="none", imposed_category=bu.imposed_category,
        )
        steps.extend(bu_out["steps"])
        updates["N_Ed"] = bu_out["w_ed"]
        if solve_for == "biaxial" and bu_out["w_ed"] < 0:
            raise ValueError("biaxial bending (solve_for='biaxial') requires a compressive axial load (N_Ed ≥ 0) — Table 3.22 is tabulated for N/(b·h·f_cu) ≥ 0")
    elif model.tributary is not None:
        # H10 — the design axial load from the tributary area: per-storey
        # characteristic loads, times the storey count, then the code
        # combination (the same build-up the component path uses).
        tr = model.tributary
        g_storey = tr.g_k * tr.area_m2
        q_storey = tr.q_k * tr.area_m2
        g_tot = g_storey * tr.storeys
        q_tot = q_storey * tr.storeys
        steps.append(_step(
            "Tributary load from the floor area",
            r"G_k = g_k\,A\,n,\quad Q_k = q_k\,A\,n",
            f"per storey: G_k = {tr.g_k:g} × {tr.area_m2:g} = {g_storey:.1f} kN; Q_k = {tr.q_k:g} × {tr.area_m2:g} = {q_storey:.1f} kN; "
            f"over {tr.storeys} storeys: G_k = {g_tot:.1f} kN, Q_k = {q_tot:.1f} kN",
            round(g_tot, 1), _KN, "tributary-load", cite,
        ))
        bu_out = compute_load_buildup(
            [{"label": "dead load (tributary area × storeys)", "kind": "dead", "value": g_tot},
             {"label": "imposed load (tributary area × storeys)", "kind": "imposed", "value": q_tot}],
            code, "kN", effect="none", imposed_category=tr.imposed_category,
        )
        steps.extend(bu_out["steps"])
        updates["N_Ed"] = bu_out["w_ed"]
        if solve_for == "biaxial" and bu_out["w_ed"] < 0:
            raise ValueError("biaxial bending (solve_for='biaxial') requires a compressive axial load (N_Ed ≥ 0) — Table 3.22 is tabulated for N/(b·h·f_cu) ≥ 0")
    if updates:
        model = model.model_copy(update=updates)

    b = float(model.b) if model.b is not None else 0.0
    h = float(model.h) if model.h is not None else 0.0
    D = float(model.D) if model.D is not None else 0.0
    fck, fyk = model.fck, model.fyk

    # Section reference geometry: overall depth H and centroid y_c (from the top).
    H = h if shape == "rectangular" else D
    y_c = H / 2.0
    A_gross = b * h if shape == "rectangular" else math.pi * D * D / 4.0
    layers = _steel_layers(model)
    A_st = sum(a for a, _ in layers)
    d_max = max(d for _, d in layers)  # depth to the extreme tension steel

    # ── Design basis: stress-block parameters and design strengths per code ────
    if code == "EC2":
        acc, gc, gs = model.alpha_cc, model.gamma_c, model.gamma_s
        fcd = acc * fck / gc
        fyd = fyk / gs
        lam, eta, eps_cu = _stress_block_factors(fck)
        sigma = eta * fcd          # uniform compressive stress on the block
        beta = lam                 # a = β·c
        steps.append(_step(
            "Design strengths and stress-block factors (EC2)",
            r"f_{cd}=\dfrac{\alpha_{cc}f_{ck}}{\gamma_c},\ f_{yd}=\dfrac{f_{yk}}{\gamma_s},\ (\lambda,\eta,\varepsilon_{cu})",
            f"f_cd = {acc:g}·{fck:g}/{gc:g} = {fcd:.3f} MPa;  f_yd = {fyk:g}/{gs:g} = {fyd:.3f} MPa;  "
            f"λ = {lam:.3f}, η = {eta:.3f}, ε_cu = {eps_cu:.4f};  {_ec2_block_note(fck, lam, eta, eps_cu)}",
            round(fcd, 3), _MPA, "rc_col_fcd", cite,
        ))
    elif code == "BS8110":
        # BS 8110-1:1997 §3.8.4.1 with the beam assumptions of §3.4.4.1:
        # uniform stress 0.67·f_cu/γ_m (γ_m = 1.50) over 0.9x; steel f_y/γ_m
        # (γ_m = 1.15); ε_cu = 0.0035. No φ — the partial factors carry the margin.
        sigma = 0.67 * fck / 1.5
        beta = 0.9
        fyd = fyk / 1.15
        eps_cu = 0.0035
        fcd = sigma
        steps.append(_step(
            "Design strengths and simplified stress block (BS 8110-1 §3.8.4.1)",
            r"\sigma = \dfrac{0.67\,f_{cu}}{\gamma_m},\quad f_{yd} = \dfrac{f_y}{\gamma_m},\quad \varepsilon_{cu}=0.0035",
            f"σ = 0.67·{fck:g}/1.50 = {sigma:.3f} MPa over 0.9x;  f_yd = {fyk:g}/1.15 = {fyd:.3f} MPa;  ε_cu = {eps_cu:g}",
            round(sigma, 3), _MPA, "bs8110_col_stress", cite,
        ))
    else:  # ACI 318
        beta1 = _aci_beta1(fck)
        sigma = 0.85 * fck
        beta = beta1
        fyd = fyk                  # ACI uses f_y directly; φ carries the safety margin
        eps_cu = 0.003
        fcd = sigma
        steps.append(_step(
            "Design strengths and Whitney block (ACI 318)",
            r"\sigma = 0.85 f'_c,\quad \beta_1,\quad \varepsilon_{cu}=0.003",
            f"0.85 f'_c = {sigma:.3f} MPa;  β₁ = {beta1:.4f};  f_y = {fyd:g} MPa;  ε_cu = {eps_cu:g};  "
            f"{_aci_beta1_note(fck, beta1)}",
            round(sigma, 3), _MPA, "aci_beta1", cite,
        ))
    eps_ty = fyd / _ES  # steel yield strain

    # Section-properties step (nomenclature made explicit).
    layer_txt = "; ".join(f"A={a:g} mm² @ d={d:.1f} mm" for a, d in layers)
    steps.append(_step(
        "Section properties and reinforcement layers",
        r"A_g,\ A_{st},\ \text{layers }(A_{si}, d_i),\ y_c",
        (f"{shape}: " + (f"b×h = {b:g}×{h:g}" if shape == "rectangular" else f"D = {D:g}")
         + f";  A_g = {A_gross:.0f} mm²;  A_st = {A_st:.0f} mm²;  y_c = {y_c:.1f} mm;  [{layer_txt}]"),
        round(A_st, 1), _MM2, "rc_col_section", cite,
    ))

    # ── BS 8110 minimum compression steel (Table 3.25: 0.4% of A_g) ───────────
    if code == "BS8110":
        as_min_col = 0.004 * A_gross
        min_ok = A_st >= as_min_col - 1e-9
        bar_note = ""
        if shape == "circular":
            n_bars = int(model.n_bars)
            a_bar = A_st / n_bars
            d_bar = math.sqrt(4.0 * a_bar / math.pi)
            bar_ok = n_bars >= 6 and d_bar >= 12.0 - 1e-9
            bar_note = (
                f";  bars: n = {n_bars} "
                f"{'≥ 6 — met' if n_bars >= 6 else '< 6 — FAILS the §3.12.5.3 minimum of 6 bars'}, "
                f"Ø = {d_bar:.1f} mm "
                f"{'≥ 12 mm — met' if d_bar >= 12.0 - 1e-9 else '< 12 mm — FAILS the §3.12.5.3 minimum of 12 mm'}"
            )
            checks.assert_true(
                "min_bars_bs8110", bar_ok,
                "a circular column needs at least 6 bars of at least 12 mm (BS 8110-1 §3.12.5.3)",
            )
        else:
            limitations.append(
                "BS 8110 bar-count rule (§3.12.5.3: at least 4 bars in a rectangular column, each ≥ 12 mm) "
                "not checked — bar data is not an input to this module"
            )
        steps.append(_step(
            "Minimum compression steel (BS 8110-1 Table 3.25)",
            r"A_{st} \ge 0.4\%\,A_g",
            f"A_st,min = 0.4%·{A_gross:.0f} = {as_min_col:.1f} mm² → A_st = {A_st:.0f} mm² "
            f"{'≥' if min_ok else '<'} A_st,min" + bar_note
            + (";  the minimum is met — it does not govern" if min_ok else
               f";  the minimum governs — the steel must be increased to at least A_st,min = {as_min_col:.1f} mm²; "
               "this section as sized does not yet meet it"),
            round(A_st, 1), _MM2, "bs8110_col_min_steel", cite,
        ))
        checks.assert_true(
            "minimum_reinforcement", min_ok,
            f"A_st must be ≥ 0.4%·A_g = {as_min_col:.1f} mm² (BS 8110-1 Table 3.25)",
        )

    # ── Maximum longitudinal steel (audit G2) ─────────────────────────────────
    # BS 8110-1 §3.12.6.2: 6% of A_g for vertically-cast columns, 8% for
    # horizontally-cast, 10% at laps. EC2 §9.5.2(2): A_s,max = 0.04·A_c,
    # 0.08·A_c at laps. ACI 318-19 §10.6.1.1: 0.01·A_g ≤ A_st ≤ 0.08·A_g.
    if code == "BS8110":
        max_pct = 0.08 if model.cast_direction == "horizontal" else 0.06
        as_max_col = max_pct * A_gross
        max_ok = A_st <= as_max_col + 1e-9
        steps.append(_step(
            "Maximum longitudinal steel (BS 8110-1 §3.12.6.2)",
            r"A_{st} \le 6\%\,A_g\ \text{(vertically cast)}",
            f"A_st,max = {max_pct * 100:.0f}%·{A_gross:.0f} = {as_max_col:.1f} mm² → A_st = {A_st:.0f} mm² "
            f"{'≤' if max_ok else '>'} A_st,max"
            + (";  the maximum is met" if max_ok else
               ";  the steel exceeds the maximum — reduce the bars or enlarge the section"),
            round(A_st, 1), _MM2, "bs8110_col_max_steel", cite,
            note=("6% applies to vertically-cast columns; 8% to horizontally-cast, 10% at laps (§3.12.6.2)"
                  if model.cast_direction == "vertical" else
                  "8% applies to horizontally-cast columns; 6% to vertically-cast, 10% at laps (§3.12.6.2)"),
        ))
        checks.assert_true(
            "maximum_reinforcement", max_ok,
            f"A_st must be ≤ {max_pct * 100:.0f}%·A_g = {as_max_col:.1f} mm² (BS 8110-1 §3.12.6.2)",
        )
    elif code == "EC2":
        as_max_col = 0.04 * A_gross
        max_ok = A_st <= as_max_col + 1e-9
        steps.append(_step(
            "Maximum longitudinal steel (EC2 §9.5.2(2))",
            r"A_{s,max} = 0.04\,A_c",
            f"A_s,max = 4%·{A_gross:.0f} = {as_max_col:.1f} mm² → A_st = {A_st:.0f} mm² "
            f"{'≤' if max_ok else '>'} A_s,max"
            + (";  the maximum is met" if max_ok else
               ";  the steel exceeds the maximum — reduce the bars or enlarge the section"),
            round(A_st, 1), _MM2, "ec2_col_max_steel", cite,
            note="0.08·A_c is allowed at laps (§9.5.2(2))",
        ))
        checks.assert_true(
            "maximum_reinforcement", max_ok,
            f"A_st must be ≤ 0.04·A_c = {as_max_col:.1f} mm² (EC2 §9.5.2(2))",
        )
    else:  # ACI
        as_max_col = 0.08 * A_gross
        max_ok = A_st <= as_max_col + 1e-9
        steps.append(_step(
            "Maximum longitudinal steel (ACI 318-19 §10.6.1.1)",
            r"0.01\,A_g \le A_{st} \le 0.08\,A_g",
            f"A_st,max = 8%·{A_gross:.0f} = {as_max_col:.1f} mm² → A_st = {A_st:.0f} mm² "
            f"{'≤' if max_ok else '>'} A_st,max"
            + (";  the maximum is met" if max_ok else
               ";  the steel exceeds the maximum — reduce the bars or enlarge the section"),
            round(A_st, 1), _MM2, "aci_col_max_steel", cite,
            note="§10.6.1.1 also requires A_st ≥ 0.01·A_g",
        ))
        checks.assert_true(
            "maximum_reinforcement", max_ok,
            f"A_st must be ≤ 0.08·A_g = {as_max_col:.1f} mm² (ACI 318-19 §10.6.1.1)",
        )

    # ── Section-force kernel: given the neutral-axis depth c, return the nominal
    # axial N_n (kN) and moment M_n (kN·m) about the centroid, plus the extreme
    # tensile strain ε_t (positive in tension) used for the ACI φ factor. The
    # kernel is parameterised by a geometry dict so the biaxial mode can reuse
    # it for the rotated (y-axis) section: geom_x is the section as given,
    # geom_y swaps b ↔ h with the same layer areas at the same cover. ────────
    geom_x = {
        "shape": shape, "b": b, "h": h, "D": D, "layers": layers,
        "y_c": y_c, "A_gross": A_gross, "d_max": d_max, "H": H,
    }

    def _forces(c: float, g: dict) -> tuple[float, float, float]:
        a = beta * c
        c_area, c_qtop = _concrete_block(g["shape"], g["b"], g["h"], g["D"], a)
        Fc = sigma * c_area                       # N, compression +ve
        c_depth = (c_qtop / c_area) if c_area > 0 else 0.0
        N = Fc
        M = Fc * (g["y_c"] - c_depth)
        for a_si, d_i in g["layers"]:
            eps_i = eps_cu * (c - d_i) / c        # +ve compression
            f_i = max(-fyd, min(fyd, _ES * eps_i))
            inside = d_i <= a
            F_i = a_si * (f_i - (sigma if inside else 0.0))
            N += F_i
            M += F_i * (g["y_c"] - d_i)
        eps_t = eps_cu * (g["d_max"] - c) / c     # +ve when the extreme bar is in tension
        return N / 1e3, M / 1e6, eps_t

    def _phi(eps_t: float) -> tuple[float, str]:
        if code == "ACI":
            return _aci_phi(max(eps_t, 0.0), eps_ty)
        return 1.0, "—"

    def _design(c: float, g: dict) -> tuple[float, float, float, float, str]:
        """(N_d, M_d, φ, ε_t, label) — the design point on the curve at depth c."""
        N_n, M_n, eps_t = _forces(c, g)
        phi, label = _phi(eps_t)
        return phi * N_n, phi * M_n, phi, eps_t, label

    # Squash and pure-tension anchors (closed form; exact hand checks).
    N0 = (sigma * (A_gross - A_st) + fyd * A_st) / 1e3          # nominal squash, kN
    Nt = -(fyd * A_st) / 1e3                                     # nominal pure tension, kN
    if code == "ACI":
        phi0, cap_note = 0.65, "φ·0.80·P₀ (tied-column axial cap, ACI §22.4.2)"
        N_axial_cap = 0.80 * phi0 * N0
        Nt_d = 0.90 * Nt
    elif code == "BS8110":
        # §3.8.4.3 eq 38 (N ≤ 0.4f_cu·A_c + 0.75A_sc·f_y) governs only columns
        # without significant moments, so it is reported — not applied as a
        # cap on this N–M run. The envelope itself caps at the squash load.
        cap_note = "N₀ (BS 8110-1 §3.8.4.3 eq 38 gives a lower axial limit for columns without significant moments — apply separately)"
        N_axial_cap = N0
        Nt_d = Nt
        N38 = (0.4 * fck * A_gross + 0.75 * A_st * fyk) / 1e3
    else:
        cap_note = "N₀ (with EC2 minimum-eccentricity to be verified separately)"
        N_axial_cap = N0
        Nt_d = Nt
    # What caps the axial load — stated with the comparison, per code.
    if code == "ACI":
        cap_outcome = (f"φ·0.80·P₀ = {N_axial_cap:.1f} kN < N₀ = {N0:.1f} kN, so the tied-column cap "
                       "— not the squash — limits the axial load")
    elif code == "BS8110":
        cap_outcome = (f"eq 38 (no significant moment): N ≤ 0.4f_cu·A_c + 0.75A_sc·f_y = {N38:.1f} kN — "
                       f"below the squash load {N0:.1f} kN, so for a column without significant moments "
                       "eq 38 would cap the axial load; it is reported here and must be applied separately")
    else:
        cap_outcome = ("no separate axial cap applies in this module — the squash load itself is the ceiling; "
                       "the EC2 minimum first-order eccentricity must still be checked separately")
    steps.append(_step(
        "Squash load and pure-tension anchors",
        r"N_0 = \sigma(A_g-A_{st}) + f_{yd}A_{st},\quad N_t = -f_{yd}A_{st}",
        f"N₀ = {sigma:.3f}({A_gross:.0f}−{A_st:.0f}) + {fyd:.3f}·{A_st:.0f} = {N0:.1f} kN;  "
        f"N_t = −{fyd:.3f}·{A_st:.0f} = {Nt:.1f} kN;  max design axial ≈ {N_axial_cap:.1f} kN [{cap_note}];  "
        f"{cap_outcome}",
        round(N0, 1), _KN, "rc_col_squash", cite,
    ))

    # Monotone root-find: N_design(c) rises with c, so bisect for a target axial.
    def _solve_c(target_Nd: float, g: dict) -> float | None:
        H_g = g["H"]
        lo, hi = 1e-4 * H_g, 1e-4 * H_g
        # expand hi until it carries at least the target (or we hit the ceiling)
        hi = 0.05 * H_g
        guard = 0
        while _design(hi, g)[0] < target_Nd and guard < 200:
            hi *= 1.3
            guard += 1
            if hi > 500.0 * H_g:
                break
        if _design(hi, g)[0] < target_Nd:
            return None
        # ensure the low end is below the target
        if _design(lo, g)[0] > target_Nd:
            return lo
        for _ in range(200):
            mid = 0.5 * (lo + hi)
            if _design(mid, g)[0] < target_Nd:
                lo = mid
            else:
                hi = mid
            if (hi - lo) < 1e-6 * H_g:
                break
        return 0.5 * (lo + hi)

    def _axis_anchors(g: dict) -> tuple[float, float, float, float, float | None, float]:
        """Balanced point + pure-bending anchor for one axis geometry.

        Returns (c_bal, N_bal, M_bal, φ_bal, c_pb, M_0) — the design values
        on that axis's interaction curve.
        """
        d_g = g["d_max"]
        c_bal_g = eps_cu / (eps_cu + eps_ty) * d_g
        n_bal_g, m_bal_g, phi_bal_g, _e_bal, _l_bal = _design(c_bal_g, g)
        c_pb_g = _solve_c(0.0, g)
        if c_pb_g is not None:
            _n0_g, m0_g, _p0_g, _e0_g, _l0_g = _design(c_pb_g, g)
        else:
            m0_g = 0.0
        return c_bal_g, n_bal_g, m_bal_g, phi_bal_g, c_pb_g, m0_g

    # Balanced point: extreme tension steel reaches yield as concrete crushes.
    c_bal, Nbal_d, Mbal_d, phibal, c_pb, M0_d = _axis_anchors(geom_x)
    steps.append(_step(
        "Balanced point (extreme steel yields as concrete crushes)",
        r"c_{bal} = \dfrac{\varepsilon_{cu}}{\varepsilon_{cu}+\varepsilon_{y}}\,d",
        f"c_bal = {eps_cu:.4f}/({eps_cu:.4f}+{eps_ty:.5f})·{d_max:.1f} = {c_bal:.2f} mm → "
        f"(M_bal, N_bal) = ({Mbal_d:.1f} kN·m, {Nbal_d:.1f} kN)"
        + (f";  at the balanced point ε_t = ε_ty = {eps_ty:.5f}, so φ = {phibal:.3f} — "
            "the compression-controlled boundary" if code == "ACI" else ""),
        round(c_bal, 2), _MM, "rc_col_balanced", cite,
    ))

    # Pure-bending anchor (N = 0) — already computed by _axis_anchors above.
    steps.append(_step(
        "Pure-bending capacity (N = 0)",
        r"\text{find } c:\; N_{d}(c) = 0 \Rightarrow M_0",
        f"c = {c_pb:.2f} mm → M₀ = {M0_d:.1f} kN·m" if c_pb is not None else "no pure-bending root found",
        round(M0_d, 1), _KNM, "rc_col_pure_bending", cite,
    ))

    # ── The design question ────────────────────────────────────────────────────
    N_Ed = float(model.N_Ed)
    # Feasible axial window: pure tension (design) up to the code axial cap.
    if N_Ed > N_axial_cap + 1e-6:
        limitations.append(
            f"axial demand N_Ed = {N_Ed:g} kN exceeds the section's maximum design axial ≈ {N_axial_cap:.1f} kN "
            f"[{cap_note}] — enlarge the section or add reinforcement; no moment capacity is reported"
        )
        checks.assert_true("axial_within_capacity", False, "N_Ed must not exceed the maximum design axial load")
        return _fail(model, steps, checks, limitations, cite)
    if N_Ed < Nt_d - 1e-6:
        limitations.append(
            f"axial demand N_Ed = {N_Ed:g} kN is more tensile than the section's tension capacity ≈ {Nt_d:.1f} kN "
            "— the reinforcement cannot carry this tension; no moment capacity is reported"
        )
        checks.assert_true("axial_within_capacity", False, "N_Ed must not be below the pure-tension capacity")
        return _fail(model, steps, checks, limitations, cite)

    if N_Ed <= Nt_d + 1e-6:
        # At the pure-tension corner the moment capacity is zero.
        c_star, M_Rd, phi_star, eps_t_star, cls = None, 0.0, (0.90 if code == "ACI" else 1.0), eps_ty, "pure tension"
    else:
        c_star = _solve_c(N_Ed, geom_x)
        if c_star is None:
            limitations.append("could not locate a neutral-axis depth for the axial demand within the modelled range")
            checks.assert_true("interaction_solved", False, "the interaction root-find did not converge")
            return _fail(model, steps, checks, limitations, cite)
        _nd, M_Rd, phi_star, eps_t_star, cls = _design(c_star, geom_x)

    # Classification relative to the balanced point — stated with the comparison.
    # The 0.05 mm tolerance on c is a solver-noise guard only: at the balanced
    # point c_star equals c_bal analytically, and the root-finder lands a hair
    # either side (both print as 245.45 mm). No value is affected.
    if c_star is None:
        region = "pure tension (M = 0)"
    elif abs(N_Ed - Nbal_d) <= 1e-6 or abs(c_star - c_bal) <= 0.05:
        region = f"at the balanced point (N_Ed = {N_Ed:g} kN ≈ N_bal = {Nbal_d:.1f} kN)"
    elif N_Ed > Nbal_d:
        region = (f"compression-controlled (N_Ed = {N_Ed:g} kN > N_bal = {Nbal_d:.1f} kN — above the balanced point; "
                  "the concrete crushes before the steel yields)")
    else:
        region = (f"tension-controlled (N_Ed = {N_Ed:g} kN < N_bal = {Nbal_d:.1f} kN — below the balanced point; "
                  "the steel yields first, giving warning by deflection and cracking)")

    ecc = (M_Rd * 1e3 / N_Ed) if abs(N_Ed) > 1e-9 else None  # e = M/N, mm
    steps.append(_step(
        "Moment capacity at the axial demand",
        r"\text{find } c:\; N_d(c) = N_{Ed} \Rightarrow M_{Rd} = M_d(c)",
        (f"c = {c_star:.2f} mm → M_Rd = {M_Rd:.2f} kN·m at N_Ed = {N_Ed:g} kN"
         if c_star is not None else f"N_Ed = {N_Ed:g} kN at the pure-tension corner → M_Rd = 0")
        + (f";  {_aci_phi_note(eps_t_star, eps_ty, phi_star)}" if code == "ACI" and c_star is not None else "")
        + f";  {region}"
        + ";  short-column strength only — slenderness / second-order effects not included",
        round(M_Rd, 2), _KNM, "rc_col_capacity", cite,
    ))
    checks.assert_true("axial_within_capacity", True, "N_Ed lies within the pure-tension … axial-cap window")
    checks.non_negative("moment_capacity_nonneg", M_Rd, "M_Rd")

    # ── Biaxial bending (BS 8110-1 §3.8.4.5, equivalent uniaxial moment) ─────
    # M_Rd above is the x-axis capacity M_Rx. The y-axis capacity comes from
    # the same kernel on the rotated section; β from Table 3.22 picks the
    # governing axis, and the equivalent moment M' is checked against that
    # axis's capacity. The plot below is drawn on the governing axis.
    M_Ry = c_y = M_eq = beta_biaxial = util_biax = None
    gov_axis = "x"
    plot_geom = geom_x
    if solve_for == "biaxial":
        As2v = model.As2 if model.As2 is not None else model.As1
        layers_y = [(float(As2v), float(model.cover)),
                    (float(model.As1), float(model.b) - float(model.cover))]
        geom_y = {
            "shape": "rectangular", "b": h, "h": b, "D": 0.0, "layers": layers_y,
            "y_c": b / 2.0, "A_gross": A_gross, "d_max": b - float(model.cover), "H": b,
        }
        c_y = _solve_c(N_Ed, geom_y)
        if c_y is None:
            limitations.append("could not locate a neutral-axis depth for the y-axis capacity at the axial demand within the modelled range")
            checks.assert_true("interaction_solved", False, "the y-axis interaction root-find did not converge")
            return _fail(model, steps, checks, limitations, cite)
        _nd_y, M_Ry, _phi_y, _eps_y, _cls_y = _design(c_y, geom_y)
        steps.append(_step(
            "Uniaxial moment capacity about the y-axis at N_Ed",
            r"\text{find } c_y:\; N_d(c_y) = N_{Ed} \Rightarrow M_{Ry} = M_d(c_y)",
            f"rotated section {h:g}×{b:g} (b ↔ h, same layers at {model.cover:g} mm cover): "
            f"c_y = {c_y:.2f} mm → M_Ry = {M_Ry:.2f} kN·m at N_Ed = {N_Ed:g} kN",
            round(M_Ry, 2), _KNM, "rc_col_biaxial_mry", cite,
        ))
        # Table 3.22 coefficient + effective depths (Figure 3.22).
        ratio_n = N_Ed * 1e3 / (b * h * fck)
        beta_biaxial = _beta_3_22(ratio_n)
        beta_note = ("ratio ≥ 0.6, so β has hit its 0.30 floor" if ratio_n >= 0.6 else
                     "ratio < 0.6, so β is interpolated between the tabulated Table 3.22 values")
        h_prime = h - float(model.cover)
        b_prime = b - float(model.cover)
        steps.append(_step(
            "Biaxial coefficient β (BS 8110-1 Table 3.22)",
            r"\beta = \beta\left(\dfrac{N}{b\,h\,f_{cu}}\right),\quad h' = h - \mathrm{cover},\quad b' = b - \mathrm{cover}",
            f"N/(b·h·f_cu) = {N_Ed:g}·10³/({b:g}·{h:g}·{fck:g}) = {ratio_n:.3f} → β = {beta_biaxial:.3f} "
            f"(Table 3.22: {beta_note});  h' = {h:g}−{model.cover:g} = {h_prime:.1f} mm;  "
            f"b' = {b:g}−{model.cover:g} = {b_prime:.1f} mm",
            round(beta_biaxial, 3), "", "rc_col_biaxial_beta", cite,
        ))
        # Governing axis + equivalent moment (eq 40/41) — stated with the comparison.
        M_Edx = float(model.M_Edx)
        M_Edy = float(model.M_Edy)
        if M_Edx / h_prime >= M_Edy / b_prime:
            gov_axis = "x"
            M_eq = M_Edx + beta_biaxial * (h_prime / b_prime) * M_Edy
            M_Rgov = M_Rd
            gov_note = (f"M_x/h' = {M_Edx / h_prime:.4f} ≥ M_y/b' = {M_Edy / b_prime:.4f}, "
                        "so the x-axis governs (eq 40)")
            eq_txt = (f"M_x' = M_x + β·(h'/b')·M_y = {M_Edx:g} + {beta_biaxial:.3f}·"
                      f"({h_prime:.1f}/{b_prime:.1f})·{M_Edy:g} = {M_eq:.2f} kN·m (eq 40)")
        else:
            gov_axis = "y"
            M_eq = M_Edy + beta_biaxial * (b_prime / h_prime) * M_Edx
            M_Rgov = M_Ry
            gov_note = (f"M_y/b' = {M_Edy / b_prime:.4f} > M_x/h' = {M_Edx / h_prime:.4f}, "
                        "so the y-axis governs (eq 41)")
            eq_txt = (f"M_y' = M_y + β·(b'/h')·M_x = {M_Edy:g} + {beta_biaxial:.3f}·"
                      f"({b_prime:.1f}/{h_prime:.1f})·{M_Edx:g} = {M_eq:.2f} kN·m (eq 41)")
        steps.append(_step(
            "Equivalent uniaxial moment (BS 8110-1 §3.8.4.5)",
            r"M_x' = M_x + \beta\,\dfrac{h'}{b'}\,M_y \;\; \text{or} \;\; M_y' = M_y + \beta\,\dfrac{b'}{h'}\,M_x",
            f"M_x/h' = {M_Edx:g}/{h_prime:.1f} = {M_Edx / h_prime:.4f} kN·m/mm;  "
            f"M_y/b' = {M_Edy:g}/{b_prime:.1f} = {M_Edy / b_prime:.4f} kN·m/mm;  {gov_note};  {eq_txt}",
            round(M_eq, 2), _KNM, "rc_col_biaxial_equiv", cite,
        ))
        # Utilisation of the equivalent moment against the governing capacity.
        if M_Rgov <= 1e-9:
            util_biax = math.inf if M_eq > 1e-9 else 0.0
        else:
            util_biax = M_eq / M_Rgov
        inside_biax = util_biax <= 1.0 + 1e-9
        steps.append(_step(
            "Biaxial utilisation against the governing-axis capacity",
            r"\text{util} = \dfrac{M'}{M_{R,gov}} \le 1",
            f"util = {M_eq:.2f}/{M_Rgov:.2f} = {util_biax:.3f} → {'INSIDE the envelope (OK)' if inside_biax else 'OUTSIDE the envelope (FAILS)'}"
            + f"  (equivalent moment about the {gov_axis}-axis; demand N_Ed = {N_Ed:g} kN, M_Edx = {M_Edx:g} kN·m, M_Edy = {M_Edy:g} kN·m)",
            round(util_biax, 3) if math.isfinite(util_biax) else None, "", "rc_col_biaxial_utilization", cite,
        ))
        checks.assert_true(
            "biaxial_within_envelope", inside_biax,
            f"the equivalent moment M' = {M_eq:.2f} kN·m must not exceed the {gov_axis}-axis capacity M_R,gov = {M_Rgov:.2f} kN·m at N_Ed = {N_Ed:g} kN (BS 8110-1 §3.8.4.5)",
        )
        plot_geom = geom_y if gov_axis == "y" else geom_x

    # Utilisation (check mode).
    util = None
    if solve_for == "check":
        M_Ed = float(model.M_Ed)
        if M_Rd <= 1e-9:
            util = math.inf if M_Ed > 1e-9 else 0.0
        else:
            util = M_Ed / M_Rd
        inside = util <= 1.0 + 1e-9
        steps.append(_step(
            "Utilisation against the interaction envelope",
            r"\text{util} = \dfrac{M_{Ed}}{M_{Rd}} \le 1",
            f"util = {M_Ed:g}/{M_Rd:.2f} = {util:.3f} → {'INSIDE the envelope (OK)' if inside else 'OUTSIDE the envelope (FAILS)'}"
            + (f"  (demand N_Ed = {N_Ed:g} kN, M_Ed = {M_Ed:g} kN·m)"),
            round(util, 3) if math.isfinite(util) else None, "", "rc_col_utilization", cite,
        ))
        checks.assert_true(
            "demand_inside_envelope", inside,
            f"the factored demand (N_Ed, M_Ed) = ({N_Ed:g}, {M_Ed:g}) must lie inside the interaction envelope",
        )

    # ── Interaction diagram: sample the design curve from tension to squash ─────
    # In biaxial mode the curve is the GOVERNING axis's envelope (the axis the
    # equivalent moment is checked against); otherwise it is the x-axis envelope.
    plot_H = plot_geom["H"]
    _c_bal_p, _n_bal_p, _m_bal_p, _phi_p, _c_pb_p, _m0_p = _axis_anchors(plot_geom)
    curve: list[dict] = []
    n_samples = 48
    c_top = max(_c_bal_p * 6.0, plot_H * 3.0)
    for i in range(n_samples + 1):
        cc = 1e-3 * plot_H + (c_top - 1e-3 * plot_H) * i / n_samples
        nd, md, _p, _e, _l = _design(cc, plot_geom)
        curve.append({"M": round(md, 2), "N": round(nd, 2)})
    # cap the compression end at the code axial limit and close to the squash line
    curve.append({"M": 0.0, "N": round(N_axial_cap, 2)})
    curve.sort(key=lambda p: p["N"])
    if solve_for == "biaxial":
        marker = {"M": round(M_eq, 2), "N": round(N_Ed, 2), "label": "equivalent moment"}
    else:
        marker = {"M": round(M_Rd, 2), "N": round(N_Ed, 2),
                  "label": ("demand" if solve_for == "check" else "capacity at N_Ed")}

    plot = {
        "kind": "rc_interaction",
        "format": "svg",
        "storage_path": None,
        "code": code,
        "shape": shape,
        "mode": solve_for,
        "b": round(b, 2) if shape == "rectangular" else None,
        "h": round(h, 2) if shape == "rectangular" else None,
        "D": round(D, 2) if shape == "circular" else None,
        "curve": curve,
        "anchors": {
            "squash": {"M": 0.0, "N": round(N_axial_cap if code == "ACI" else N0, 2)},
            "squash_nominal": {"M": 0.0, "N": round(N0, 2)},
            "balanced": {"M": round(_m_bal_p, 2), "N": round(_n_bal_p, 2)},
            "pure_bending": {"M": round(_m0_p, 2), "N": 0.0},
            "pure_tension": {"M": 0.0, "N": round(Nt_d, 2)},
        },
        "marker": marker,
        "moment_unit": _KNM,
        "axial_unit": _KN,
    }

    # ── Results: solved unknown first ──────────────────────────────────────────
    results: list[dict] = []
    if solve_for == "check":
        results.append({"key": "utilization", "symbol": r"M_{Ed}/M_{Rd}",
                        "value": round(util, 3) if (util is not None and math.isfinite(util)) else None,
                        "unit": "", "classification": "result"})
    if solve_for == "biaxial":
        results.append({"key": "utilization", "symbol": r"M'/M_{R,gov}",
                        "value": round(util_biax, 3) if (util_biax is not None and math.isfinite(util_biax)) else None,
                        "unit": "", "classification": "result"})
        results.append({"key": "M_eq", "symbol": r"M'_{eq}",
                        "value": round(M_eq, 2), "unit": _KNM, "classification": "result"})
    results.append({"key": "M_Rd", "symbol": "M_{Rd}", "value": round(M_Rd, 2), "unit": _KNM, "classification": "result"})
    if solve_for == "biaxial":
        results.append({"key": "M_Rx", "symbol": "M_{Rx}", "value": round(M_Rd, 2), "unit": _KNM, "classification": "intermediate"})
        results.append({"key": "M_Ry", "symbol": "M_{Ry}", "value": round(M_Ry, 2), "unit": _KNM, "classification": "intermediate"})
        results.append({"key": "beta_biaxial", "symbol": r"\beta",
                        "label": "Biaxial coefficient (BS 8110-1 Table 3.22)",
                        "value": round(beta_biaxial, 3), "unit": "", "classification": "intermediate"})
    results.append({"key": "N_Ed", "symbol": "N_{Ed}", "value": round(N_Ed, 2), "unit": _KN, "classification": "result"})
    if c_star is not None:
        results.append({"key": "c", "symbol": "c", "label": "Neutral-axis depth", "value": round(c_star, 2), "unit": _MM, "classification": "intermediate"})
    if solve_for == "biaxial" and c_y is not None:
        results.append({"key": "c_y", "symbol": "c_y", "label": "Neutral-axis depth, y-axis", "value": round(c_y, 2), "unit": _MM, "classification": "intermediate"})
    if ecc is not None:
        results.append({"key": "e", "symbol": "e = M/N", "value": round(ecc, 1), "unit": _MM, "classification": "intermediate"})
    results.append({"key": "N_0", "symbol": "N_0", "value": round(N0, 1), "unit": _KN, "classification": "intermediate"})
    results.append({"key": "N_bal", "symbol": "N_{bal}", "value": round(Nbal_d, 1), "unit": _KN, "classification": "intermediate"})
    results.append({"key": "M_bal", "symbol": "M_{bal}", "value": round(Mbal_d, 1), "unit": _KNM, "classification": "intermediate"})
    results.append({"key": "M_0", "symbol": "M_0", "value": round(M0_d, 1), "unit": _KNM, "classification": "intermediate"})
    results.append({"key": "N_t", "symbol": "N_t", "value": round(Nt_d, 1), "unit": _KN, "classification": "intermediate"})
    if code == "ACI":
        results.append({"key": "phi", "symbol": r"\phi", "label": "Strength-reduction factor", "value": round(phi_star, 3), "unit": "", "classification": "intermediate"})

    # ── Parameters (nomenclature) ──────────────────────────────────────────────
    parameters: list[dict] = [
        {"symbol": "code", "name": "Design code", "value": ("BS EN 1992-1-1" if code == "EC2" else "BS 8110-1" if code == "BS8110" else "ACI 318"), "unit": "", "role": "given"},
    ]
    if shape == "rectangular":
        parameters.append({"symbol": "b", "name": "Section width", "value": f"{b:g}", "unit": _MM, "role": "given"})
        parameters.append({"symbol": "h", "name": "Section depth", "value": f"{h:g}", "unit": _MM, "role": "given"})
    else:
        parameters.append({"symbol": "D", "name": "Section diameter", "value": f"{D:g}", "unit": _MM, "role": "given"})
        parameters.append({"symbol": "n", "name": "Number of bars", "value": f"{model.n_bars:g}", "unit": "", "role": "given"})
    parameters.append({"symbol": "A_{st}", "name": "Total longitudinal steel", "value": f"{A_st:.0f}", "unit": _MM2, "role": "given"})
    parameters.append({"symbol": ("f_{ck}" if code == "EC2" else "f_{cu}" if code == "BS8110" else "f'_c"), "name": "Concrete strength", "value": f"{fck:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": ("f_{yk}" if code == "EC2" else "f_y"), "name": "Steel yield strength", "value": f"{fyk:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": "N_{Ed}", "name": "Axial demand", "value": f"{N_Ed:g}", "unit": _KN, "role": "derived" if (model.tributary is not None or model.load_buildup is not None) else "given"})
    if solve_for == "check":
        parameters.append({"symbol": "M_{Ed}", "name": "Moment demand", "value": f"{model.M_Ed:g}", "unit": _KNM, "role": "given"})
    if solve_for == "biaxial":
        parameters.append({"symbol": "M_{Edx}", "name": "Moment demand about the x-axis", "value": f"{model.M_Edx:g}", "unit": _KNM, "role": "given"})
        parameters.append({"symbol": "M_{Edy}", "name": "Moment demand about the y-axis", "value": f"{model.M_Edy:g}", "unit": _KNM, "role": "given"})
    parameters.extend([
        {"symbol": ("f_{cd}" if code == "EC2" else "0.67 f_{cu}/\\gamma_m" if code == "BS8110" else "0.85f'_c"), "name": "Design concrete stress", "value": f"{sigma:.3f}", "unit": _MPA, "role": "derived"},
        {"symbol": "N_0", "name": "Squash load", "value": f"{N0:.1f}", "unit": _KN, "role": "derived"},
        {"symbol": "N_{bal}", "name": "Balanced axial load", "value": f"{Nbal_d:.1f}", "unit": _KN, "role": "derived"},
        {"symbol": "M_{bal}", "name": "Balanced moment", "value": f"{Mbal_d:.1f}", "unit": _KNM, "role": "derived"},
        {"symbol": "M_{Rd}", "name": "Moment capacity at N_Ed", "value": f"{M_Rd:.2f}", "unit": _KNM, "role": "derived"},
    ])
    if solve_for == "biaxial":
        parameters.extend([
            {"symbol": r"\beta", "name": "Biaxial coefficient (BS 8110-1 Table 3.22)", "value": f"{beta_biaxial:.3f}", "unit": "", "role": "derived"},
            {"symbol": "h'", "name": "Effective depth, x-axis (h − cover)", "value": f"{h_prime:.1f}", "unit": _MM, "role": "derived"},
            {"symbol": "b'", "name": "Effective depth, y-axis (b − cover)", "value": f"{b_prime:.1f}", "unit": _MM, "role": "derived"},
            {"symbol": "M_{Rx}", "name": "Uniaxial capacity about the x-axis at N_Ed", "value": f"{M_Rd:.2f}", "unit": _KNM, "role": "derived"},
            {"symbol": "M_{Ry}", "name": "Uniaxial capacity about the y-axis at N_Ed", "value": f"{M_Ry:.2f}", "unit": _KNM, "role": "derived"},
            {"symbol": "M'_{eq}", "name": f"Equivalent uniaxial moment ({gov_axis}-axis governs, eq 40)" if gov_axis == "x" else f"Equivalent uniaxial moment ({gov_axis}-axis governs, eq 41)", "value": f"{M_eq:.2f}", "unit": _KNM, "role": "derived"},
        ])
    if code == "ACI":
        parameters.append({"symbol": r"\phi", "name": f"Strength-reduction factor ({cls})", "value": f"{phi_star:.3f}", "unit": "", "role": "derived"})

    # ── Limitations ────────────────────────────────────────────────────────────
    limitations.extend([
        "short-column strength only — slenderness (second-order P–δ / P–Δ) effects are NOT included; check the column is non-slender or amplify the moments separately",
        "uniaxial bending about one principal axis; symmetric reinforcement assumed so the plastic centroid is the geometric centroid",
        "bars inside the compression block carry the displaced-concrete deduction (f_si − σ); concrete tensile strength neglected",
    ])
    if code == "EC2":
        limitations.append("EC2 minimum first-order eccentricity e₀ = max(h/30, 20 mm) must be applied to the axial demand separately")
    elif code == "BS8110":
        if solve_for == "biaxial":
            limitations.append(
                "biaxial bending checked by the BS 8110-1 §3.8.4.5 equivalent-moment method (eq 40/41, Table 3.22) — "
                "the simplified alternative to a rigorous biaxial strain-compatibility analysis; "
                "§3.8.4.3 eq 38 (N ≤ 0.4f_cu·A_c + 0.75A_sc·f_y) applies to columns without significant moments — apply separately; "
                "§3.8.4.4 eq 39 (short braced columns with an approximately symmetrical beam arrangement) is not evaluated here; "
                "shear in columns (§3.8.4.6) is not covered by this module; "
                "h' and b' are the single-layer effective depths (h − cover, b − cover) — a section with bars at several depths per face would need a weighted effective depth, which this module does not take"
            )
        else:
            limitations.append(
                "BS 8110-1 §3.8.4.3 eq 38 (N ≤ 0.4f_cu·A_c + 0.75A_sc·f_y) applies to columns without significant moments — apply separately; "
                "§3.8.4.4 eq 39 (short braced columns with an approximately symmetrical beam arrangement) is not evaluated here; "
                "biaxial bending (§3.8.4.5) is covered only in solve_for='biaxial' (BS 8110 rectangular sections); "
                "shear in columns (§3.8.4.6) is not covered by this module"
            )
    else:
        limitations.append("ACI tied-column axial cap φ·0.80·P₀ applied; φ varies with the extreme tensile strain (0.65 → 0.90)")

    status = "ok" if checks.all_passed else "anomaly"
    # H13 — parameters converted from an alternate unit are "derived", not "given".
    for _p in parameters:
        if _p.get("symbol") in _h13_converted:
            _p["role"] = "derived"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            f"{shape} short RC column, symmetric reinforcement",
            ("EC2 rectangular concrete stress block" if code == "EC2"
             else "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x)" if code == "BS8110"
             else "ACI 318 Whitney stress block") + "; plane sections remain plane",
            "steel elastic–perfectly-plastic to ±f_yd; concrete tensile strength neglected",
            "interaction diagram built by strain compatibility over the neutral-axis depth",
        ] + ([
            "biaxial check by the BS 8110-1 §3.8.4.5 equivalent-moment method: the two moments are combined into one equivalent moment about the governing axis (β from Table 3.22, h' = h − cover, b' = b − cover); the y-axis capacity is the capacity of the section rotated 90° (same layer areas at the same cover)",
        ] if solve_for == "biaxial" else []),
        "limitations": limitations,
        "steps": steps,
        "plots": [plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.rc_column",
            module_version=VERSION,
            formula_id="rc_col_biaxial" if solve_for == "biaxial" else "rc_col_capacity" if solve_for == "moment" else "rc_col_utilization",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.rc_column",
        version=VERSION,
        domain="structural",
        schema=RcColumnInput,
        fn=run,
        output_keys=["M_Rd", "N_Ed", "c", "e", "N_0", "N_bal", "M_bal", "M_0", "N_t", "phi", "utilization",
                      "M_eq", "M_Rx", "M_Ry", "beta_biaxial", "c_y"],
        formula_ids=[
            "rc_col_fcd",
            "bs8110_col_stress",
            "bs8110_col_min_steel",
            "bs8110_col_max_steel",
            "ec2_col_max_steel",
            "aci_col_max_steel",
            "aci_beta1",
            "rc_col_section",
            "rc_col_squash",
            "rc_col_balanced",
            "rc_col_pure_bending",
            "rc_col_capacity",
            "rc_col_utilization",
            "rc_col_interaction",
            "rc_col_biaxial",
            "rc_col_biaxial_beta",
            "rc_col_biaxial_mry",
            "rc_col_biaxial_equiv",
            "rc_col_biaxial_utilization",
        ],
    )
)
