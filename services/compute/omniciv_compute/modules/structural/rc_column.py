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
  ``0.67·f_cu/γ_m`` over ``0.9x``, γ_m = 1.50 concrete / 1.05 steel, §3.8.4.1
  with the beam assumptions of §3.4.4.1). ``fck`` is read as the cube strength
  ``f_cu``; no ``φ`` — the partial factors already carry the safety margin.
  Minimum compression steel 0.4% of ``A_g`` (Table 3.25).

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
from ...core.validation import Checks
from ...schemas.structural.rc_column import RcColumnInput

VERSION = "0.2.0"
_MM = "mm"
_MM2 = "mm²"
_MPA = "MPa"
_KNM = "kN·m"
_KN = "kN"
_ES = 200000.0  # modulus of elasticity of reinforcement, MPa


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
            f"λ = {lam:.3f}, η = {eta:.3f}, ε_cu = {eps_cu:.4f}",
            round(fcd, 3), _MPA, "rc_col_fcd", cite,
        ))
    elif code == "BS8110":
        # BS 8110-1:1997 §3.8.4.1 with the beam assumptions of §3.4.4.1:
        # uniform stress 0.67·f_cu/γ_m (γ_m = 1.50) over 0.9x; steel f_y/γ_m
        # (γ_m = 1.05); ε_cu = 0.0035. No φ — the partial factors carry the margin.
        sigma = 0.67 * fck / 1.5
        beta = 0.9
        fyd = fyk / 1.05
        eps_cu = 0.0035
        fcd = sigma
        steps.append(_step(
            "Design strengths and simplified stress block (BS 8110-1 §3.8.4.1)",
            r"\sigma = \dfrac{0.67\,f_{cu}}{\gamma_m},\quad f_{yd} = \dfrac{f_y}{\gamma_m},\quad \varepsilon_{cu}=0.0035",
            f"σ = 0.67·{fck:g}/1.50 = {sigma:.3f} MPa over 0.9x;  f_yd = {fyk:g}/1.05 = {fyd:.3f} MPa;  ε_cu = {eps_cu:g}",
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
            f"0.85 f'_c = {sigma:.3f} MPa;  β₁ = {beta1:.4f};  f_y = {fyd:g} MPa;  ε_cu = {eps_cu:g}",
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
            bar_note = f";  bars: n = {n_bars} (≥ 6), Ø = {d_bar:.1f} mm (≥ 12 mm)"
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
            f"{'≥' if min_ok else '<'} A_st,min" + bar_note,
            round(A_st, 1), _MM2, "bs8110_col_min_steel", cite,
        ))
        checks.assert_true(
            "minimum_reinforcement", min_ok,
            f"A_st must be ≥ 0.4%·A_g = {as_min_col:.1f} mm² (BS 8110-1 Table 3.25)",
        )

    # ── Section-force kernel: given the neutral-axis depth c, return the nominal
    # axial N_n (kN) and moment M_n (kN·m) about the centroid, plus the extreme
    # tensile strain ε_t (positive in tension) used for the ACI φ factor. ────────
    def _forces(c: float) -> tuple[float, float, float]:
        a = beta * c
        c_area, c_qtop = _concrete_block(shape, b, h, D, a)
        Fc = sigma * c_area                       # N, compression +ve
        c_depth = (c_qtop / c_area) if c_area > 0 else 0.0
        N = Fc
        M = Fc * (y_c - c_depth)
        for a_si, d_i in layers:
            eps_i = eps_cu * (c - d_i) / c        # +ve compression
            f_i = max(-fyd, min(fyd, _ES * eps_i))
            inside = d_i <= a
            F_i = a_si * (f_i - (sigma if inside else 0.0))
            N += F_i
            M += F_i * (y_c - d_i)
        eps_t = eps_cu * (d_max - c) / c          # +ve when the extreme bar is in tension
        return N / 1e3, M / 1e6, eps_t

    def _phi(eps_t: float) -> tuple[float, str]:
        if code == "ACI":
            return _aci_phi(max(eps_t, 0.0), eps_ty)
        return 1.0, "—"

    def _design(c: float) -> tuple[float, float, float, float, str]:
        """(N_d, M_d, φ, ε_t, label) — the design point on the curve at depth c."""
        N_n, M_n, eps_t = _forces(c)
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
        # §3.8.4.3 eq 38 (N ≤ 0.4f_cu·A_c + 0.8A_sc·f_y) governs only columns
        # without significant moments, so it is reported — not applied as a
        # cap on this N–M run. The envelope itself caps at the squash load.
        cap_note = "N₀ (BS 8110-1 §3.8.4.3 eq 38 gives a lower axial limit for columns without significant moments — apply separately)"
        N_axial_cap = N0
        Nt_d = Nt
        N38 = (0.4 * fck * A_gross + 0.8 * A_st * fyk) / 1e3
    else:
        cap_note = "N₀ (with EC2 minimum-eccentricity to be verified separately)"
        N_axial_cap = N0
        Nt_d = Nt
    steps.append(_step(
        "Squash load and pure-tension anchors",
        r"N_0 = \sigma(A_g-A_{st}) + f_{yd}A_{st},\quad N_t = -f_{yd}A_{st}",
        f"N₀ = {sigma:.3f}({A_gross:.0f}−{A_st:.0f}) + {fyd:.3f}·{A_st:.0f} = {N0:.1f} kN;  "
        f"N_t = −{fyd:.3f}·{A_st:.0f} = {Nt:.1f} kN;  max design axial ≈ {N_axial_cap:.1f} kN [{cap_note}]"
        + (f";  eq 38 (no significant moment): N ≤ 0.4f_cu·A_c + 0.8A_sc·f_y = {N38:.1f} kN" if code == "BS8110" else ""),
        round(N0, 1), _KN, "rc_col_squash", cite,
    ))

    # Monotone root-find: N_design(c) rises with c, so bisect for a target axial.
    def _solve_c(target_Nd: float) -> float | None:
        lo, hi = 1e-4 * H, 1e-4 * H
        # expand hi until it carries at least the target (or we hit the ceiling)
        hi = 0.05 * H
        guard = 0
        while _design(hi)[0] < target_Nd and guard < 200:
            hi *= 1.3
            guard += 1
            if hi > 500.0 * H:
                break
        if _design(hi)[0] < target_Nd:
            return None
        # ensure the low end is below the target
        if _design(lo)[0] > target_Nd:
            return lo
        for _ in range(200):
            mid = 0.5 * (lo + hi)
            if _design(mid)[0] < target_Nd:
                lo = mid
            else:
                hi = mid
            if (hi - lo) < 1e-6 * H:
                break
        return 0.5 * (lo + hi)

    # Balanced point: extreme tension steel reaches yield as concrete crushes.
    c_bal = eps_cu / (eps_cu + eps_ty) * d_max
    Nbal_d, Mbal_d, phibal, epsbal, _lbl = _design(c_bal)
    steps.append(_step(
        "Balanced point (extreme steel yields as concrete crushes)",
        r"c_{bal} = \dfrac{\varepsilon_{cu}}{\varepsilon_{cu}+\varepsilon_{y}}\,d",
        f"c_bal = {eps_cu:.4f}/({eps_cu:.4f}+{eps_ty:.5f})·{d_max:.1f} = {c_bal:.2f} mm → "
        f"(M_bal, N_bal) = ({Mbal_d:.1f} kN·m, {Nbal_d:.1f} kN)"
        + (f", φ = {phibal:.3f}" if code == "ACI" else ""),
        round(c_bal, 2), _MM, "rc_col_balanced", cite,
    ))

    # Pure-bending anchor (N = 0).
    c_pb = _solve_c(0.0)
    if c_pb is not None:
        _n0, M0_d, _p0, _e0, _l0 = _design(c_pb)
    else:
        M0_d = 0.0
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
        c_star = _solve_c(N_Ed)
        if c_star is None:
            limitations.append("could not locate a neutral-axis depth for the axial demand within the modelled range")
            checks.assert_true("interaction_solved", False, "the interaction root-find did not converge")
            return _fail(model, steps, checks, limitations, cite)
        _nd, M_Rd, phi_star, eps_t_star, cls = _design(c_star)

    # Classification relative to the balanced point.
    if c_star is None:
        region = "pure tension (M = 0)"
    elif abs(N_Ed - Nbal_d) <= 1e-6 or abs(c_star - c_bal) <= 1e-3:
        region = "at the balanced point"
    elif N_Ed > Nbal_d:
        region = "compression-controlled (above the balanced point)"
    else:
        region = "tension-controlled (below the balanced point)"

    ecc = (M_Rd * 1e3 / N_Ed) if abs(N_Ed) > 1e-9 else None  # e = M/N, mm
    steps.append(_step(
        "Moment capacity at the axial demand",
        r"\text{find } c:\; N_d(c) = N_{Ed} \Rightarrow M_{Rd} = M_d(c)",
        (f"c = {c_star:.2f} mm → M_Rd = {M_Rd:.1f} kN·m at N_Ed = {N_Ed:g} kN"
         if c_star is not None else f"N_Ed = {N_Ed:g} kN at the pure-tension corner → M_Rd = 0")
        + (f";  ε_t = {eps_t_star:.5f} → φ = {phi_star:.3f} ({cls})" if code == "ACI" and c_star is not None else "")
        + f";  {region}"
        + ";  short-column strength only — slenderness / second-order effects not included",
        round(M_Rd, 2), _KNM, "rc_col_capacity", cite,
    ))
    checks.assert_true("axial_within_capacity", True, "N_Ed lies within the pure-tension … axial-cap window")
    checks.non_negative("moment_capacity_nonneg", M_Rd, "M_Rd")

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
    curve: list[dict] = []
    n_samples = 48
    c_top = max(c_bal * 6.0, H * 3.0)
    for i in range(n_samples + 1):
        cc = 1e-3 * H + (c_top - 1e-3 * H) * i / n_samples
        nd, md, _p, _e, _l = _design(cc)
        curve.append({"M": round(md, 2), "N": round(nd, 2)})
    # cap the compression end at the code axial limit and close to the squash line
    curve.append({"M": 0.0, "N": round(N_axial_cap, 2)})
    curve.sort(key=lambda p: p["N"])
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
            "balanced": {"M": round(Mbal_d, 2), "N": round(Nbal_d, 2)},
            "pure_bending": {"M": round(M0_d, 2), "N": 0.0},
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
    results.append({"key": "M_Rd", "symbol": "M_{Rd}", "value": round(M_Rd, 2), "unit": _KNM, "classification": "result"})
    results.append({"key": "N_Ed", "symbol": "N_{Ed}", "value": round(N_Ed, 2), "unit": _KN, "classification": "result"})
    if c_star is not None:
        results.append({"key": "c", "symbol": "c", "value": round(c_star, 2), "unit": _MM, "classification": "intermediate"})
    if ecc is not None:
        results.append({"key": "e", "symbol": "e = M/N", "value": round(ecc, 1), "unit": _MM, "classification": "intermediate"})
    results.append({"key": "N_0", "symbol": "N_0", "value": round(N0, 1), "unit": _KN, "classification": "intermediate"})
    results.append({"key": "N_bal", "symbol": "N_{bal}", "value": round(Nbal_d, 1), "unit": _KN, "classification": "intermediate"})
    results.append({"key": "M_bal", "symbol": "M_{bal}", "value": round(Mbal_d, 1), "unit": _KNM, "classification": "intermediate"})
    results.append({"key": "M_0", "symbol": "M_0", "value": round(M0_d, 1), "unit": _KNM, "classification": "intermediate"})
    results.append({"key": "N_t", "symbol": "N_t", "value": round(Nt_d, 1), "unit": _KN, "classification": "intermediate"})
    if code == "ACI":
        results.append({"key": "phi", "symbol": r"\phi", "value": round(phi_star, 3), "unit": "", "classification": "intermediate"})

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
    parameters.append({"symbol": "N_{Ed}", "name": "Axial demand", "value": f"{N_Ed:g}", "unit": _KN, "role": "given"})
    if solve_for == "check":
        parameters.append({"symbol": "M_{Ed}", "name": "Moment demand", "value": f"{model.M_Ed:g}", "unit": _KNM, "role": "given"})
    parameters.extend([
        {"symbol": ("f_{cd}" if code == "EC2" else "0.67 f_{cu}/\\gamma_m" if code == "BS8110" else "0.85f'_c"), "name": "Design concrete stress", "value": f"{sigma:.3f}", "unit": _MPA, "role": "derived"},
        {"symbol": "N_0", "name": "Squash load", "value": f"{N0:.1f}", "unit": _KN, "role": "derived"},
        {"symbol": "N_{bal}", "name": "Balanced axial load", "value": f"{Nbal_d:.1f}", "unit": _KN, "role": "derived"},
        {"symbol": "M_{bal}", "name": "Balanced moment", "value": f"{Mbal_d:.1f}", "unit": _KNM, "role": "derived"},
        {"symbol": "M_{Rd}", "name": "Moment capacity at N_Ed", "value": f"{M_Rd:.2f}", "unit": _KNM, "role": "derived"},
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
        limitations.append(
            "BS 8110-1 §3.8.4.3 eq 38 (N ≤ 0.4f_cu·A_c + 0.8A_sc·f_y) applies to columns without significant moments — apply separately; "
            "§3.8.4.4 eq 39 (short braced columns with an approximately symmetrical beam arrangement) is not evaluated here; "
            "biaxial bending (§3.8.4.5) and shear in columns (§3.8.4.6) are not covered by this module"
        )
    else:
        limitations.append("ACI tied-column axial cap φ·0.80·P₀ applied; φ varies with the extreme tensile strain (0.65 → 0.90)")

    status = "ok" if checks.all_passed else "anomaly"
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
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.rc_column",
            module_version=VERSION,
            formula_id="rc_col_capacity" if solve_for == "moment" else "rc_col_utilization",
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
        output_keys=["M_Rd", "N_Ed", "c", "e", "N_0", "N_bal", "M_bal", "M_0", "N_t", "phi", "utilization"],
        formula_ids=[
            "rc_col_fcd",
            "bs8110_col_stress",
            "bs8110_col_min_steel",
            "aci_beta1",
            "rc_col_section",
            "rc_col_squash",
            "rc_col_balanced",
            "rc_col_pure_bending",
            "rc_col_capacity",
            "rc_col_utilization",
            "rc_col_interaction",
        ],
    )
)
