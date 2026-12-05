"""struct.rc_beam_flexure — flexure of a reinforced-concrete beam section, for
**any common section**, under **any of three design codes**, solving for
**whichever quantity is unknown**.

Sections
--------
* **rectangular** width b, effective depth d (the default).
* **T / L (flanged)** effective flange (b_f × h_f) on a web of width b_w. When
  the compression block stays within the flange the section behaves like a
  rectangle of width b_f; when it reaches into the web the compression is split
  into a flange part and a web part.

Reinforcement
-------------
Tension steel A_s at depth d, plus optional compression steel A_s' at depth d'
(a *doubly-reinforced* section). In design mode the required A_s' is found
automatically when a singly-reinforced section would be over-reinforced.

Code
----
* **EC2** (BS EN 1992-1-1): rectangular stress block, depth λ·x, stress η·f_cd,
  with f_cd = α_cc·f_ck/γ_c and f_yd = f_yk/γ_s. Ductility limit on x/d.
* **ACI 318**: Whitney stress block, depth a = β₁·c, stress 0.85·f'_c, with the
  strength-reduction factor φ from the net tensile strain ε_t. f_ck is read as
  f'_c and f_yk as f_y.
* **BS 8110-1:1997**: simplified stress block, uniform stress 0.67·f_cu/γ_m
  (γ_m = 1.50) over a depth 0.9x, design steel strength f_y/γ_m (γ_m = 1.15),
  ductility limit x ≤ d/2 (K′ = 0.156, §3.4.4.4). f_ck is read as the cube
  strength f_cu and f_yk as f_y. Minimum/maximum steel (Table 3.25, §3.12.6)
  are on the gross area A_c = b·h and need the overall depth h. Target edition:
  the final amended BS 8110-1:1997 (Amendment 3, 2005).

Solve-for
---------
* **moment** (analysis): steel → design moment capacity M_Rd (EC2) / φ·M_n (ACI).
* **steel** (design): design moment M_Ed → required tension steel A_s (and
  compression steel A_s' when the section must be doubly-reinforced).

Deterministic, self-checking and fully transparent — the returned ``steps[]`` are
a Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). A section that cannot carry the demand, or a geometry
that is impossible, is reported honestly rather than fabricated. The LLM must
never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import (
    bar_area,
    compute_load_buildup,
    effective_depth,
    length_to_mm,
    moment_to_knm,
    parse_bar_spec,
    propose_bars,
    single_span_effect,
    stress_to_mpa,
)
from ...core.validation import Checks
from ...core.assumption_impact import AssumptionImpactDeclaration, BoundarySpec
from ...schemas.structural.rc_beam_flexure import RcBeamFlexureInput

VERSION = "0.3.0"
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



def _cap_note(z_unc: float, z: float, d: float, capped: bool, nd: int = 3) -> str:
    """Teacher-voice outcome of the 0.95d lever-arm cap check (Phase 1)."""
    if not capped:
        return f"no 0.95d cap applies here, so z = {z:.{nd}f} mm stands as calculated"
    cap = 0.95 * d
    if z_unc > cap + 1e-9:
        return (f"0.95d cap governs: z uncapped = {z_unc:.{nd}f} mm > 0.95d = {cap:.{nd}f} mm, "
                f"so 0.95d = {z:.{nd}f} mm is used")
    return (f"0.95d cap checked: z uncapped = {z_unc:.{nd}f} mm \u2264 0.95d = {cap:.{nd}f} mm, "
            "so the calculated lever arm stands \u2014 the cap does not bite")


def _k_note(k: float, k_bal: float, code: str) -> str:
    """Teacher-voice outcome of the K vs K' singly/doubly check (Phase 1)."""
    lim = "0.156, BS 8110-1 \u00a73.4.4.4" if code == "BS8110" else "EC2 ductility limit"
    if k <= k_bal + 1e-12:
        return (f"K = {k:.4f} \u2264 K\u2032 = {k_bal:.4f} ({lim}), so singly reinforced "
                "\u2014 no compression steel needed")
    return (f"K = {k:.4f} > K\u2032 = {k_bal:.4f} ({lim}), so doubly reinforced "
            "\u2014 compression steel carries the excess moment")


def _beam_min_note(as_final: float, as_min: float) -> str:
    """Teacher-voice outcome of the minimum-steel check (Phase 1). The beam
    module does NOT raise the steel to the minimum, so the note says so."""
    if as_final >= as_min:
        return (f"A_s = {as_final:.1f} mm\u00b2 \u2265 A_s,min = {as_min:.1f} mm\u00b2, "
                "so the calculated steel stands \u2014 the minimum does not govern")
    return (f"A_s = {as_final:.1f} mm\u00b2 < A_s,min = {as_min:.1f} mm\u00b2, "
            "so the minimum governs \u2014 the steel must be increased to at least "
            f"A_s,min = {as_min:.1f} mm\u00b2; this section as sized does not yet meet it")

def _stress_block_factors(fck: float) -> tuple[float, float, float]:
    """EC2 §3.1.7 rectangular-block factors (λ, η) and ultimate concrete strain
    ε_cu3, valid across the whole strength range (constant to C50/60)."""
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
    """ACI 318 strength-reduction factor φ for a tied member, from the net
    tensile strain ε_t (0.65 compression-controlled → 0.90 tension-controlled)."""
    if eps_t >= 0.005:
        return 0.90, "tension-controlled"
    if eps_t <= eps_ty:
        return 0.65, "compression-controlled"
    return 0.65 + 0.25 * (eps_t - eps_ty) / (0.005 - eps_ty), "transition"


def _compression(shape: str, b, bf, hf, bw, sigma: float, a: float) -> tuple[float, float]:
    """Concrete compression force F_c (N) and the depth ȳ of its resultant below
    the top fibre, for a stress block of depth ``a`` and uniform stress ``sigma``.
    Handles the flange/web split of a T/L section when the block reaches the web."""
    if shape in ("T", "L") and a > hf:
        a_f = bf * hf            # flange contribution (full width over the flange)
        a_w = bw * (a - hf)      # web contribution below the flange
        fc = sigma * (a_f + a_w)
        ybar = (a_f * (hf / 2.0) + a_w * (hf + (a - hf) / 2.0)) / (a_f + a_w)
        return fc, ybar
    width = bf if shape in ("T", "L") else b
    return sigma * width * a, a / 2.0


def _solve_a_singly(shape: str, b, bf, hf, bw, sigma: float, Fs: float) -> float:
    """Block depth ``a`` that balances a tension force ``Fs`` (singly-reinforced),
    following the flange→web transition for a T/L section."""
    if shape in ("T", "L"):
        a = Fs / (sigma * bf)
        if a > hf:  # block reaches into the web
            a = hf + (Fs - sigma * bf * hf) / (sigma * bw)
        return a
    return Fs / (sigma * b)


def _solve_x_doubly(shape, b, bf, hf, bw, sigma, beta, As, Asp, fyd, eps_cu, eps_y, dprime, ES):
    """Neutral-axis depth ``x`` for a doubly-reinforced section (audit G4).

    Horizontal equilibrium: F_c(a) + A_s'·f_sc(x) = A_s·f_yd, where F_c
    follows the flange/web split of a T/L section (``_compression``) and
    f_sc = E_s·ε_cu·(x−d′)/x capped at f_yd. The old code solved x over
    the flange width alone even when the block reached the web, so the
    F_c it then computed did not balance the steel force. This solver
    tries the flange branch first and the web branch when the block
    passes h_f, in both the yielded and the unyielded case.
    Returns (x, f_sc, yielded, branch) with branch "flange" or "web".
    """
    # Yielded first: F_conc = (As − Asp)·f_yd, block depth from the split.
    F_conc = (As - Asp) * fyd
    if shape in ("T", "L"):
        f_flange = sigma * bf * hf
        if F_conc <= f_flange:
            a = F_conc / (sigma * bf)
            branch = "flange"
        else:
            a = hf + (F_conc - f_flange) / (sigma * bw)
            branch = "web"
    else:
        a = F_conc / (sigma * b)
        branch = "flange"
    x = a / beta
    eps_sc = eps_cu * (x - dprime) / x
    if eps_sc >= eps_y:
        return x, fyd, True, branch
    # Unyielded: f_sc = E_s·ε_cu·(x−d′)/x — solve the quadratic in x,
    # flange branch first, web branch when the block passes h_f.
    k = Asp * eps_cu * ES
    if shape in ("T", "L"):
        a2 = sigma * bf * beta
        b2 = k - As * fyd
        c2 = -k * dprime
        disc = b2 * b2 - 4.0 * a2 * c2
        x_f = (-b2 + math.sqrt(disc)) / (2.0 * a2) if disc >= 0 else None
        if x_f is not None and beta * x_f <= hf:
            return x_f, min(fyd, eps_cu * (x_f - dprime) / x_f * ES), False, "flange"
        a2w = sigma * bw * beta
        b2w = sigma * (bf - bw) * hf + k - As * fyd
        disc_w = b2w * b2w - 4.0 * a2w * c2
        if disc_w >= 0:
            x_w = (-b2w + math.sqrt(disc_w)) / (2.0 * a2w)
            if x_w > 0 and beta * x_w > hf:
                return x_w, min(fyd, eps_cu * (x_w - dprime) / x_w * ES), False, "web"
        # No consistent web root — keep the flange-branch root.
        if x_f is not None:
            return x_f, min(fyd, eps_cu * (x_f - dprime) / x_f * ES), False, "flange"
        return x, min(fyd, eps_sc * ES), False, branch
    a2 = sigma * b * beta
    b2 = k - As * fyd
    c2 = -k * dprime
    disc = b2 * b2 - 4.0 * a2 * c2
    x_r = (-b2 + math.sqrt(disc)) / (2.0 * a2) if disc >= 0 else x
    return x_r, min(fyd, eps_cu * (x_r - dprime) / x_r * ES), False, "flange"


def _fctm(fck: float) -> float:
    return 0.30 * fck ** (2.0 / 3.0) if fck <= 50.0 else 2.12 * math.log(1.0 + (fck + 8.0) / 10.0)


def _fail(model, steps, checks, limitations, standard_citation):
    """Honest failure: no fabricated number. The reason is shown in the steps and
    stated as a limitation, with the checks accumulated so far preserved."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            (
                "EC2 rectangular concrete stress block; plane sections remain plane"
                if model.code == "EC2"
                else "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane"
                if model.code == "BS8110"
                else "ACI 318 Whitney stress block; plane sections remain plane"
            ),
            "concrete tensile strength neglected in flexure",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.rc_beam_flexure",
            module_version=VERSION,
            formula_id="rc_moment_resistance",
            standard_citation=standard_citation,
        ),
    }


def run(model: RcBeamFlexureInput, standard_citation: str | None = None) -> dict:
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
        ('d', "d", 'Effective depth d', 'len'),
        ('h', "h", 'Overall depth h', 'len'),
        ('bf', "b_f", 'Flange width b_f', 'len'),
        ('hf', "h_f", 'Flange thickness h_f', 'len'),
        ('bw', "b_w", 'Web width b_w', 'len'),
        ('d_prime', "d'", "Compression-steel depth d'", 'len'),
        ('M_Ed', "M_{Ed}", 'Design moment M_Ed', 'moment'),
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
    b = model.b
    bf = model.bf
    hf = model.hf
    bw = model.bw
    fck, fyk = model.fck, model.fyk

    # ── Classroom givens → design values (H1–H5) ─────────────────────────────
    # Resolved first, so the worked steps run in classroom order: givens →
    # combine loads → design/check. A direct value still works exactly as
    # before — the derivations only run when the givens are given instead.
    h = model.h
    if model.d_from is not None:
        dd = effective_depth(
            model.d_from.h, model.d_from.cover, model.d_from.bar_dia, model.d_from.layers
        )
        steps.append(_step(
            "Effective depth d",
            dd["formula"],
            dd["substituted"] + f" = {dd['d']:.1f} mm",
            dd["d"], _MM, "effective_depth", cite,
            note=("one layer of main steel — the centroid sits Ø/2 below the cover"
                  if model.d_from.layers == 1
                  else "two layers — the inner (second) layer governs, its centroid sits 3Ø/2 below the cover"),
        ))
        d = dd["d"]
        if h is None:
            h = model.d_from.h
    else:
        d = model.d
    m_ed_from_buildup = None
    if model.load_buildup is not None:
        bu = model.load_buildup
        sw = bu.self_weight
        sw_label = bu.self_weight_label
        if sw is None:
            if h is not None:
                # H5 — the beam's own weight, derived from its section
                # (25 kN/m³ × b × h for a rectangular beam, × b_w × h for T/L).
                bw_eff = bw if shape in ("T", "L") else b
                sw = 25.0 * bw_eff * h / 1.0e6
                sw_label = f"self-weight (25 kN/m³ × {bw_eff:g} × {h:g} mm)"
            else:
                limitations.append(
                    "self-weight is NOT included in the load build-up — the overall "
                    "depth h was not supplied, so the beam's own weight could not be "
                    "derived; add it as a dead component or supply h"
                )
        bu_out = compute_load_buildup(
            bu.components, code, "kN/m",
            self_weight=sw, self_weight_label=sw_label,
            span_mm=bu.span_mm, support=bu.support, effect="moment",
            imposed_category=bu.imposed_category,
        )
        steps.extend(bu_out["steps"])
        m_ed_from_buildup = bu_out["m_ed"]
    elif model.span_load is not None:
        # H8 — the design moment from the uniform line load itself.
        eff = single_span_effect(model.span_load.w_kn_m, model.span_load.span_m, model.span_load.support, "moment")
        steps.append(_step(
            f"Design moment M_Ed ({eff['support_label']})",
            eff["formula"],
            eff["substituted"],
            eff["value"], _KNM, eff["formula_id"], cite,
            note="Single-span elastic analysis under the uniform line load — the moment the exam's load produces.",
        ))
        m_ed_from_buildup = eff["value"]
    as_input = model.As
    if model.bars is not None:
        spec = parse_bar_spec(model.bars.text)
        steps.append(_step(
            "Tension steel from the bar notation",
            r"A_s = n\,A_\phi",
            f"{spec['n']}T{spec['dia']} → A_s = {spec['n']}·{bar_area(spec['dia']):g} = {spec['area']:.1f} {_MM2}",
            spec["area"], _MM2, "bars_to_area", cite,
        ))
        as_input = spec["area"]

    # ── Design basis: stress-block parameters and design strengths per code ────
    if code == "EC2":
        acc, gc, gs = model.alpha_cc, model.gamma_c, model.gamma_s
        fcd = acc * fck / gc
        fyd = fyk / gs
        lam, eta, eps_cu = _stress_block_factors(fck)
        sigma = eta * fcd          # effective compressive stress on the block
        beta = lam                 # a = beta·x
        xd_lim = 0.45 if fck <= 50.0 else 0.35
        cap95 = True               # EC2 caps the lever arm at 0.95 d
        steps.append(_step(
            "Design compressive strength of concrete",
            r"f_{cd} = \dfrac{\alpha_{cc}\,f_{ck}}{\gamma_c}",
            f"f_cd = {acc:g}·{fck:g}/{gc:g} = {fcd:.3f} {_MPA}",
            round(fcd, 3), _MPA, "rc_fcd", cite,
        ))
        steps.append(_step(
            "Design yield strength of reinforcement",
            r"f_{yd} = \dfrac{f_{yk}}{\gamma_s}",
            f"f_yd = {fyk:g}/{gs:g} = {fyd:.3f} {_MPA}",
            round(fyd, 3), _MPA, "rc_fyd", cite,
        ))
        steps.append(_step(
            "Rectangular stress-block factors (EC2 §3.1.7)",
            r"\lambda,\ \eta,\ \varepsilon_{cu}",
            f"f_ck = {fck:g} MPa → λ = {lam:.4f}, η = {eta:.4f}, ε_cu = {eps_cu:.4f}  "
            + ("(f_ck ≤ 50 MPa, so λ, η stay at their constant values and ε_cu = 0.0035)"
               if fck <= 50.0 else
               "(f_ck > 50 MPa, so λ and η reduce and ε_cu falls with strength)"),
            round(lam, 4), None, "rc_stress_block", cite,
        ))
        sigma_expr = r"\eta\,f_{cd}"
    elif code == "BS8110":
        # BS 8110-1:1997 — simplified stress block (Fig 3.3): uniform stress
        # 0.67·f_cu/γ_m (γ_m = 1.50, Table 2.2) over 0.9x; steel f_y/γ_m
        # (γ_m = 1.15, Table 2.2); ε_cu = 0.0035; x ≤ d/2 (§3.4.4.4).
        # The exact 0.67/1.5 = 0.447 is used (not the rounded 0.45 of Fig 3.3),
        # so the balanced limit comes out at K′ = 0.1558 against the code's 0.156.
        fcd = 0.67 * fck / 1.5
        fyd = fyk / 1.15
        sigma = fcd                # uniform compressive stress on the block
        beta = 0.9                 # a = 0.9·x
        eps_cu = 0.0035
        xd_lim = 0.5               # §3.4.4.4: x ≤ d/2 (redistribution ≤ 10%)
        cap95 = True               # z ≤ 0.95 d (§3.4.4.4)
        steps.append(_step(
            "Design concrete stress (BS 8110-1 §2.4.4.1, Fig 2.1)",
            r"\sigma = \dfrac{0.67\,f_{cu}}{\gamma_m},\quad \gamma_m = 1.50",
            f"σ = 0.67·{fck:g}/1.50 = {fcd:.3f} {_MPA}  (Fig 3.3 rounds this to 0.45f_cu)",
            round(fcd, 3), _MPA, "bs8110_fcd", cite,
        ))
        steps.append(_step(
            "Design yield strength of reinforcement (BS 8110-1 Table 2.2)",
            r"f_{yd} = \dfrac{f_y}{\gamma_m},\quad \gamma_m = 1.15",
            f"f_yd = {fyk:g}/1.15 = {fyd:.3f} {_MPA}  (0.87 f_y)",
            round(fyd, 3), _MPA, "bs8110_fyd", cite,
        ))
        steps.append(_step(
            "Simplified stress block (BS 8110-1 §3.4.4.1, Fig 3.3)",
            r"\sigma \text{ over } 0.9x,\quad \varepsilon_{cu} = 0.0035",
            f"f_cu = {fck:g} MPa → σ = {sigma:.3f} MPa over 0.9x;  ε_cu = {eps_cu:.4f}",
            round(sigma, 3), _MPA, "bs8110_stress_block", cite,
        ))
        sigma_expr = r"0.67\,f_{cu}/\gamma_m"
    else:  # ACI 318
        beta1 = _aci_beta1(fck)
        sigma = 0.85 * fck
        beta = beta1
        fyd = fyk                  # ACI uses f_y directly; φ carries the safety margin
        eps_cu = 0.003
        eps_ty = fyk / _ES
        xd_lim = 0.375             # tension-controlled target: c/d ≤ 0.003/0.008
        cap95 = False
        fcd = sigma
        steps.append(_step(
            "Whitney stress-block factor (ACI 318 §22.2.2.4)",
            r"\beta_1,\quad \sigma = 0.85\,f'_c",
            f"f'_c = {fck:g} MPa → β₁ = {beta1:.4f};  0.85 f'_c = {sigma:.3f} {_MPA}  "
            + ("(f'_c ≤ 28 MPa, so β₁ stays at 0.85)" if fck <= 28.0 else
               "(β₁ has hit its 0.65 floor)" if beta1 <= 0.65 + 1e-9 else
               "(f'_c > 28 MPa, so β₁ reduces 0.05 per 7 MPa above 28 MPa)"),
            round(beta1, 4), None, "aci_beta1", cite,
        ))
        sigma_expr = r"0.85\,f'_c"

    eps_y = fyd / _ES  # yield strain of the tension steel (EC2 ε_yd / ACI ε_ty)

    # width used for reinforcement ratio & minimum steel (web for flanged)
    bt = bw if shape in ("T", "L") else b

    # values the common tail (results / plot / params) reads, filled per mode
    Asp_used = 0.0
    bars_proposal = None
    dprime_used = None
    Fsc = 0.0
    phi = 1.0
    phi_label = None

    # ══════════════════════════════════════════════════════════════════════════
    # ANALYSIS  (solve_for == "moment"):  steel → capacity
    # ══════════════════════════════════════════════════════════════════════════
    if solve_for == "moment":
        As = as_input
        Asp = model.As_prime or 0.0
        dprime = model.d_prime
        doubly = Asp > 0.0
        Fs = As * fyd

        if not doubly:
            a = _solve_a_singly(shape, b, bf, hf, bw, sigma, Fs)
            x = a / beta
            Fc, ybar = _compression(shape, b, bf, hf, bw, sigma, a)
            width_note = (
                f"flange width b_f = {bf:g}" if shape in ("T", "L") and a <= hf
                else (f"flange + web (block reaches {a - hf:.1f} mm into the web)" if shape in ("T", "L") else f"width b = {b:g}")
            )
            steps.append(_step(
                "Neutral-axis depth from horizontal equilibrium",
                r"F_c = \sigma\,A_{c}(a) = A_s\,f_{yd},\quad a = \beta\,x",
                f"F_s = {As:g}·{fyd:.3f} = {Fs / 1e3:.1f} kN → block depth a = {a:.3f} mm ({width_note}); x = a/β = {x:.3f} {_MM}",
                round(x, 3), _MM, "rc_neutral_axis", cite,
            ))
        else:
            # Doubly-reinforced: solve x with the compression block split
            # over flange/web for T/L sections (audit G4 — the old code
            # solved x over the flange width alone even when the block
            # reached the web, so the F_c from _compression did not
            # balance the steel force).
            dprime_used = dprime
            if (As - Asp) * fyd <= 0:
                limitations.append("compression steel exceeds tension steel — section is not a valid singly/doubly beam")
                checks.assert_true("valid_doubly_section", False, "A_s must exceed A_s' for a doubly-reinforced beam in flexure")
                return _fail(model, steps, checks, limitations, cite)
            x, fsc, yielded, branch = _solve_x_doubly(
                shape, b, bf, hf, bw, sigma, beta, As, Asp, fyd, eps_cu, eps_y, dprime, _ES
            )
            eps_sc = eps_cu * (x - dprime) / x
            a = beta * x
            Fc, ybar = _compression(shape, b, bf, hf, bw, sigma, a)
            Fsc = Asp * fsc
            steps.append(_step(
                "Neutral-axis depth (doubly-reinforced equilibrium)",
                (r"\sigma\,b\,(0.9x) + A'_s\,f_{sc} = A_s\,f_{yd}" if code == "BS8110"
                 else r"\sigma\,b\,\lambda x + A'_s\,f_{sc} = A_s\,f_{yd}"),
                f"solve → x = {x:.3f} mm, a = {a:.3f} mm; compression steel stress f_sc = {fsc:.1f} MPa"
                + (f"  (ε_sc = {eps_sc:.5f} ≥ ε_y = {eps_y:.5f}, so the compression steel has yielded — f_sc = f_yd)"
                   if yielded else
                   f"  (ε_sc = {eps_sc:.5f} < ε_y = {eps_y:.5f}, so the compression steel has not yielded — f_sc = E_s·ε_sc < f_yd is used)")
                + (f"; block reaches {a - hf:.1f} mm into the web, so the flange + web split governs"
                   if branch == "web" else
                   "; block stays in the flange"
                   if shape in ("T", "L") else ""),
                round(x, 3), _MM, "rc_compression_steel", cite,
            ))

        checks.assert_true("neutral_axis_in_section", 0.0 < x < d, "neutral axis must lie within the effective depth (0 < x < d)")

        # Ductility / net-tensile-strain check.
        xd = x / d
        if code == "EC2":
            ductile = xd <= xd_lim
            steps.append(_step(
                "Ductility check (limit on x/d)",
                r"\dfrac{x}{d} \le \left(\dfrac{x}{d}\right)_{lim}",
                f"x/d = {xd:.4f} {'≤' if ductile else '>'} {xd_lim:g} → {'ductile' if ductile else 'OVER-reinforced'}"
                f"  (limit {xd_lim:g} for f_ck ≤ 50 MPa; 0.35 above 50 MPa)"
                + (" — singly reinforced stands" if ductile else
                   " — singly reinforced cannot carry it; compression steel is required"),
                round(xd, 4), None, "rc_neutral_axis", cite,
            ))
            eps_s = eps_cu * (d - x) / x
            checks.assert_true("tension_steel_yields", eps_s >= eps_y, f"tension steel strain ε_s = {eps_s:.5f} must reach yield ε_yd = {eps_y:.5f}")
        elif code == "BS8110":
            ductile = xd <= xd_lim
            steps.append(_step(
                "Ductility check (limit on x/d)",
                r"\dfrac{x}{d} \le 0.5",
                f"x/d = {xd:.4f} {'≤' if ductile else '>'} 0.5 → {'ductile' if ductile else 'OVER-reinforced'}"
                "  (BS 8110-1 §3.4.4.4: x ≤ d/2, K′ = 0.156)"
                + (" — singly reinforced stands" if ductile else
                   " — singly reinforced cannot carry it; compression steel is required"),
                round(xd, 4), None, "bs8110_ductility", cite,
            ))
            eps_s = eps_cu * (d - x) / x
            checks.assert_true("tension_steel_yields", eps_s >= eps_y, f"tension steel strain ε_s = {eps_s:.5f} must reach yield ε_yd = {eps_y:.5f}")
        else:
            eps_s = eps_cu * (d - x) / x  # net tensile strain ε_t at the tension steel
            phi, phi_label = _aci_phi(eps_s, eps_y)
            ductile = eps_s >= 0.004
            steps.append(_step(
                "Net tensile strain and strength-reduction factor",
                r"\varepsilon_t = \varepsilon_{cu}\dfrac{d-c}{c},\quad \phi(\varepsilon_t)",
                f"ε_t = {eps_s:.5f} → {phi_label}, φ = {phi:.3f}  (c/d = {xd:.4f})  "
                + (f"(ε_t ≥ 0.005, so tension-controlled — φ = 0.90)" if eps_s >= 0.005 else
                   f"(ε_t ≤ ε_ty = {eps_y:.5f}, so compression-controlled — φ = 0.65)" if eps_s <= eps_y else
                   f"(ε_ty = {eps_y:.5f} < ε_t < 0.005, so transition — φ interpolates between 0.65 and 0.90)"),
                round(eps_s, 5), None, "aci_phi_factor", cite,
            ))
            checks.assert_true("tension_steel_yields", eps_s >= eps_y, f"tension steel strain ε_t = {eps_s:.5f} must reach yield ε_ty = {eps_y:.5f}")

        # Over-reinforced singly section: honest anomaly — no fabricated capacity.
        if not ductile and not doubly:
            checks.assert_true("section_ductile", False, "section is over-reinforced")
            limitations.append(
                "the section is over-reinforced — compression reinforcement is required (not computed here); "
                "provide A_s' to analyse a doubly-reinforced section, or use design mode (solve_for='steel')"
            )
            return _fail(model, steps, checks, limitations, cite)
        checks.assert_true("section_ductile", ductile, "section must be under-reinforced / tension-controlled")

        # Lever arm and internal couple.
        z_unc = d - ybar
        z = min(z_unc, 0.95 * d) if cap95 else z_unc
        steps.append(_step(
            "Lever arm of the internal couple",
            r"z = d - \bar{y}_c" + (r" \le 0.95\,d" if cap95 else ""),
            f"z = {d:g} − {ybar:.3f} = {z_unc:.3f} mm;  " + _cap_note(z_unc, z, d, cap95),
            round(z, 3), _MM, "rc_lever_arm", cite,
        ))

        if doubly:
            m_couple = Fc * (d - ybar) + Fsc * (d - dprime_used)
            m_expr = r"M = F_c\,(d-\bar{y}_c) + F'_s\,(d-d')"
            m_sub = f"M = {Fc / 1e3:.1f}·{(d - ybar) / 1e3:.4f} + {Fsc / 1e3:.1f}·{(d - dprime_used) / 1e3:.4f}"
        else:
            m_couple = Fc * z
            m_expr = r"M = F_c\,z = A_s\,f_{yd}\,z"
            m_sub = f"M = {Fs / 1e3:.1f}·{z / 1e3:.4f}"
        if code == "ACI":
            m_rd = phi * m_couple / 1.0e6
            steps.append(_step(
                "Design flexural strength",
                r"\phi M_n = \phi\,F_c\,z",
                f"φM_n = {phi:.3f}·{m_couple / 1e6:.3f} = {m_rd:.3f} {_KNM}",
                round(m_rd, 3), _KNM, "aci_moment_nominal", cite,
            ))
        else:
            m_rd = m_couple / 1.0e6
            steps.append(_step(
                "Design moment of resistance",
                m_expr,
                f"{m_sub} = {m_rd:.3f} {_KNM}",
                round(m_rd, 3), _KNM, "rc_moment_resistance", cite,
            ))
        checks.non_negative("moment_positive", m_rd, "M_Rd")
        Asp_used = Asp
        As_final = As
        m_ed_kn = None

    # ══════════════════════════════════════════════════════════════════════════
    # DESIGN  (solve_for == "steel"):  moment → required steel
    # ══════════════════════════════════════════════════════════════════════════
    else:
        m_ed_kn = m_ed_from_buildup if m_ed_from_buildup is not None else model.M_Ed
        M_ed = m_ed_kn * 1.0e6  # kN·m → N·mm
        if code == "ACI":
            phi = 0.90            # design for a tension-controlled section
            phi_label = "tension-controlled"
            M_target = M_ed / phi
        else:
            M_target = M_ed
        dprime = model.d_prime

        a_bal = beta * xd_lim * d

        def design_block(w: float, m_tgt: float):
            """Design a rectangular compression zone of width ``w`` for moment
            ``m_tgt``. Returns (ok, info) — singly or doubly with the extra steel."""
            disc = d * d - 2.0 * m_tgt / (sigma * w)
            a_try = (d - math.sqrt(disc)) if disc >= 0.0 else (a_bal + 1.0)
            if a_try <= a_bal + 1e-9:
                a_ = a_try
                x_ = a_ / beta
                z_unc_ = d - a_ / 2.0
                z_ = min(z_unc_, 0.95 * d) if cap95 else z_unc_
                As_ = sigma * w * a_ / fyd
                return True, {"mode": "singly", "a": a_, "x": x_, "z": z_, "z_unc": z_unc_, "As": As_, "Asp": 0.0}
            # Doubly: cap concrete at the balanced block, add compression steel.
            a_ = a_bal
            x_ = xd_lim * d
            z_bal = d - a_ / 2.0
            m_bal = sigma * w * a_ * z_bal
            dp = dprime if dprime is not None else 0.10 * d
            if dp >= x_:
                return False, {"detail": f"compression steel at d' = {dp:.0f} mm lies below the neutral axis x = {x_:.0f} mm — it cannot act in compression; reduce d' or deepen the section"}
            eps_sc = eps_cu * (x_ - dp) / x_
            fsc = min(fyd, eps_sc * _ES)
            if fsc <= 0.0:
                return False, {"detail": "compression steel would not be in compression at the balanced neutral axis"}
            dM = m_tgt - m_bal
            Asp_ = dM / (fsc * (d - dp))
            As_ = m_bal / (fyd * z_bal) + Asp_ * fsc / fyd
            return True, {"mode": "doubly", "a": a_, "x": x_, "z": z_bal, "z_unc": z_bal, "As": As_, "Asp": Asp_,
                          "m_bal": m_bal, "dM": dM, "fsc": fsc, "dprime": dp}

        def _design_xd(w: float, m_tgt: float):
            """Neutral-axis ratio x/d of the design block of width ``w``.

            Mirrors ``design_block`` exactly (singly → a from the disc;
            doubly → the balanced limit), so the value stated in the K
            step is the x/d the design actually uses. Returns None for a
            flanged section whose block reaches the web — there the web
            design uses a different width, so this width would give the
            wrong x and nothing is stated instead of a wrong number.
            """
            disc = d * d - 2.0 * m_tgt / (sigma * w)
            if disc < 0.0:
                # Rectangular: a negative disc is exactly the doubly case
                # (x at the balanced limit). Flanged: the block reaches
                # the web, whose design uses another width.
                return xd_lim if shape not in ("T", "L") else None
            a_try = d - math.sqrt(disc)
            if shape in ("T", "L") and a_try > hf:
                return None  # block reaches the web — web design uses b_w
            if a_try > a_bal + 1e-9:
                return xd_lim
            return (a_try / beta) / d

        # Report the demand utilisation (EC2 K / ACI R_n).
        w0 = bf if shape in ("T", "L") else b
        xd_k = _design_xd(w0, M_target)
        if code == "EC2":
            K = M_ed / (w0 * d * d * fck)
            K_bal = sigma / fck * beta * xd_lim * (1.0 - beta * xd_lim / 2.0)
            steps.append(_step(
                "Demand ratio K and balanced limit K'",
                r"K = \dfrac{M_{Ed}}{b\,d^{2}\,f_{ck}},\quad K' \text{ at } (x/d)_{lim}",
                f"K = {m_ed_kn:g}·10⁶/({w0:g}·{d:g}²·{fck:g}) = {K:.4f};  " + _k_note(K, K_bal, code)
                + (f";  x/d = {xd_k:.4f} ≤ (x/d)_lim = {xd_lim:g} → ductile"
                   if xd_k is not None else ""),
                round(K, 4), None, "rc_design_K", cite,
            ))
        elif code == "BS8110":
            K = M_ed / (w0 * d * d * fck)
            K_bal = sigma / fck * beta * xd_lim * (1.0 - beta * xd_lim / 2.0)
            steps.append(_step(
                "Demand ratio K and balanced limit K'",
                r"K = \dfrac{M_{Ed}}{b\,d^{2}\,f_{cu}},\quad K' = 0.156\ \text{(BS 8110-1 §3.4.4.4)}",
                f"K = {m_ed_kn:g}·10⁶/({w0:g}·{d:g}²·{fck:g}) = {K:.4f};  K' = {K_bal:.4f} (code 0.156 — "
                "the 0.67f_cu/γ_m = 0.447f_cu used here gives 0.1558);  " + _k_note(K, K_bal, code)
                + (f";  x/d = {xd_k:.4f} ≤ {xd_lim:g} → ductile (BS 8110-1 §3.4.4.4: x ≤ d/2)"
                   if xd_k is not None else ""),
                round(K, 4), None, "bs8110_design_K", cite,
            ))
        else:
            Rn = M_ed / (phi * w0 * d * d)
            steps.append(_step(
                "Required flexural resistance factor R_n",
                r"R_n = \dfrac{M_u}{\phi\,b\,d^{2}}",
                f"R_n = {m_ed_kn:g}·10⁶/({phi:g}·{w0:g}·{d:g}²) = {Rn:.4f} {_MPA}  "
                "(φ = 0.90 is the tension-controlled value used for design; the balanced check below decides singly vs doubly)",
                round(Rn, 4), _MPA, "aci_rho_required", cite,
            ))

        if shape in ("T", "L"):
            # Does the compression block stay within the flange?
            disc_f = d * d - 2.0 * M_target / (sigma * bf)
            a_flange = (d - math.sqrt(disc_f)) if disc_f >= 0.0 else (hf + 1.0)
            if a_flange <= hf + 1e-9:
                ok, info = design_block(bf, M_target)  # rectangular within the flange
                steps.append(_step(
                    "Compression block within the flange",
                    r"a \le h_f \Rightarrow \text{design as rectangular } b_f",
                    f"a = {a_flange:.3f} mm ≤ h_f = {hf:g} mm → rectangular flange behaviour (b_f = {bf:g} mm)",
                    round(a_flange, 3), _MM, "rc_flange_web", cite,
                ))
            else:
                # Block reaches the web: overhanging flanges + web.
                m1 = sigma * (bf - bw) * hf * (d - hf / 2.0)
                as1 = sigma * (bf - bw) * hf / fyd
                m2 = M_target - m1
                steps.append(_step(
                    "Flanged section — split into overhang + web",
                    r"M_{1}=\sigma(b_f-b_w)h_f(d-\tfrac{h_f}{2}),\ M_{2}=M-M_{1}",
                    f"M₁ (overhang) = {m1 / 1e6:.3f} kN·m (A_s1 = {as1:.0f} mm²); M₂ (web) = {m2 / 1e6:.3f} {_KNM}",
                    round(m2 / 1e6, 3), _KNM, "rc_flange_web", cite,
                ))
                if m2 < 0:
                    return _fail(model, steps, checks, ["the flange overhangs alone exceed the demand — reduce b_f or check the geometry"], cite)
                ok, info = design_block(bw, m2)
                if ok:
                    info["As"] += as1
                    info["as1"] = as1
        else:
            ok, info = design_block(b, M_target)

        if not ok:
            limitations.append(info["detail"] + " — section too small for the demand even with compression steel")
            checks.assert_true("section_adequate", False, info["detail"])
            return _fail(model, steps, checks, limitations, cite)

        a = info["a"]
        x = info["x"]
        z = info["z"]
        As_final = info["As"]
        Asp_used = info["Asp"]
        Fs = As_final * fyd
        Fc, ybar = _compression(shape, b, bf, hf, bw, sigma, a)

        if info["mode"] == "doubly":
            dprime_used = info["dprime"]
            fsc = info["fsc"]
            Fsc = Asp_used * fsc
            if dprime is None:
                limitations.append(f"compression-steel depth d' not given — assumed d' = {dprime_used:.0f} mm (0.10 d)")
            steps.append(_step(
                "Balanced concrete couple and the excess moment",
                r"M_{bal}=\sigma\,b\,a_{bal}\,z_{bal},\quad \Delta M = M - M_{bal}",
                f"M_bal = {info['m_bal'] / 1e6:.3f} kN·m; ΔM = {info['dM'] / 1e6:.3f} {_KNM} (carried by compression steel);  "
                f"d' = {dprime_used:.0f} mm < x = {x:.0f} mm, so the compression steel lies above the neutral axis and can act in compression;  "
                + _cap_note(info["z_unc"], z, d, cap95),
                round(info["dM"] / 1e6, 3), _KNM, "rc_compression_steel", cite,
            ))
            steps.append(_step(
                "Required compression steel",
                r"A'_s = \dfrac{\Delta M}{f_{sc}\,(d-d')}",
                f"A'_s = {info['dM'] / 1e6:.3f}·10⁶/({fsc:.1f}·({d:g}−{dprime_used:.0f})) = {Asp_used:.1f} {_MM2}  (f_sc = {fsc:.1f} MPa)",
                round(Asp_used, 1), _MM2, "rc_compression_steel", cite,
            ))
        else:
            steps.append(_step(
                "Lever arm of the internal couple",
                r"z = d - \tfrac{a}{2}" + (r"\le 0.95 d" if cap95 else ""),
                f"a = {a:.3f} mm → z = {z:.3f} {_MM};  " + _cap_note(info["z_unc"], z, d, cap95),
                round(z, 3), _MM, "rc_lever_arm", cite,
            ))

        steps.append(_step(
            "Required tension steel",
            r"A_s = \dfrac{M}{f_{yd}\,z}" if info["mode"] == "singly" else r"A_s = \dfrac{M_{bal}}{f_{yd} z_{bal}} + A'_s\dfrac{f_{sc}}{f_{yd}}",
            f"A_s = {As_final:.1f} {_MM2}" + (f"  (incl. flange steel {info['as1']:.0f} mm²)" if "as1" in info else "")
            + ("  — singly reinforced, no compression steel" if info["mode"] == "singly" else
               "  — doubly reinforced, compression steel carries the excess moment"),
            round(As_final, 1), _MM2, "rc_design_steel", cite,
        ))
        # H3 — propose bars for the required steel (design mode, when asked).
        bars_proposal = None
        if model.propose_bars:
            bars_proposal = propose_bars(As_final)
            steps.append(_step(
                "Bar proposal for the required steel (a suggestion — change it if you like)",
                r"A_s = n\,A_\phi",
                f"A_s,req = {As_final:.1f} {_MM2} → {bars_proposal['label']} gives "
                f"A_s,prov = {bars_proposal['as_prov']:.1f} {_MM2}",
                bars_proposal["as_prov"], _MM2, "bars_proposal", cite,
                note="Smallest-excess arrangement from 2–10 bars of T12–T32; any arrangement with A_s,prov ≥ A_s,req works.",
            ))
        checks.assert_true("neutral_axis_in_section", 0.0 < x < d, "neutral axis must lie within the effective depth")

        # Verify the designed section actually carries the demand.
        if info["mode"] == "doubly":
            m_check = (Fc * (d - ybar) + Fsc * (d - dprime_used))
        else:
            m_check = Fc * z
        m_check_kn = (phi * m_check if code == "ACI" else m_check) / 1e6
        checks.assert_true(
            "resists_design_moment",
            m_check_kn >= m_ed_kn - max(1e-3 * m_ed_kn, 1e-3),
            f"designed capacity {m_check_kn:.3f} kN·m must reach the demand {m_ed_kn:g} kN·m",
        )
        m_rd = m_ed_kn  # the section is designed to resist M_Ed
        As = As_final
        eps_s = eps_cu * (d - x) / x
        xd = x / d

    # ══════════════════════════════════════════════════════════════════════════
    # Common tail — reinforcement ratio, minimum steel, results, plot, params
    # ══════════════════════════════════════════════════════════════════════════
    rho = As_final / (bt * d) * 100.0
    if code == "EC2":
        fctm = _fctm(fck)
        as_min = max(0.26 * fctm / fyk * bt * d, 0.0013 * bt * d)
        min_expr = r"A_{s,min} = \max\!\left(0.26\dfrac{f_{ctm}}{f_{yk}}b_t d,\ 0.0013\,b_t d\right)"
        steps.append(_step(
            "Reinforcement ratio and minimum-steel check",
            r"\rho = \dfrac{A_s}{b_t\,d};\quad " + min_expr,
            f"ρ = {As_final:.0f}/({bt:g}·{d:g}) = {rho:.3f} %;  A_s,min = {as_min:.1f} mm² → A_s = {As_final:.0f} mm² {'≥' if As_final >= as_min else '<'} A_s,min;  "
            + _beam_min_note(As_final, as_min)
            + f"  (0.26·f_ctm/f_yk = {0.26 * fctm / fyk:.5f} vs 0.0013 — the "
              f"{'first' if 0.26 * fctm / fyk >= 0.0013 else 'second'} term governs)",
            round(rho, 3), "%", "rc_min_steel", cite,
        ))
        checks.assert_true("minimum_reinforcement", As_final >= as_min, f"A_s must be ≥ A_s,min = {as_min:.1f} mm²")
    elif code == "BS8110":
        # BS 8110-1 Table 3.25 (minimum) and §3.12.6.1 (maximum) are on the
        # gross concrete area A_c, so they need the overall depth h. Table 3.25
        # tabulates only f_y = 250 and 460 N/mm² — other grades are not checked.
        # (h is the resolved overall depth — from the model or from d_from.)
        if h is None:
            limitations.append(
                "BS 8110 minimum/maximum steel (Table 3.25, §3.12.6) not evaluated — they are on the "
                "gross area A_c = b·h and the overall depth h was not supplied; supply h to enable them"
            )
            steps.append(_step(
                "Reinforcement ratio and minimum-steel check",
                r"\rho = \dfrac{A_s}{b_t\,d};\quad A_{s,min}\ \text{on } A_c = b\,h",
                f"ρ = {As_final:.0f}/({bt:g}·{d:g}) = {rho:.3f} %;  A_s,min not evaluated — overall depth h not supplied",
                round(rho, 3), "%", "bs8110_min_steel", cite,
                note="Minimum steel — BS 8110-1 Table 3.25",
            ))
        else:
            if shape in ("T", "L"):
                ac_min = bw * h
                ratio = bw / bf
                if ratio < 0.4:
                    pct = 0.0032 if fyk == 250 else 0.0018 if fyk == 460 else None
                else:
                    pct = 0.0024 if fyk == 250 else 0.0013 if fyk == 460 else None
                min_note = f"flanged, b_w/b_f = {ratio:.2f}"
            else:
                ac_min = b * h
                pct = 0.0024 if fyk == 250 else 0.0013 if fyk == 460 else None
                min_note = "rectangular"
            ac_gross = (b * h) if shape not in ("T", "L") else (bf * hf + bw * (h - hf))
            as_max = 0.04 * ac_gross
            parts = [f"ρ = {As_final:.0f}/({bt:g}·{d:g}) = {rho:.3f} %"]
            if pct is None:
                limitations.append(
                    "BS 8110 minimum steel not evaluated — Table 3.25 gives minima only for "
                    f"f_y = 250 and 460 N/mm² (supplied f_y = {fyk:g})"
                )
                parts.append(f"A_s,min not evaluated (f_y = {fyk:g} not tabulated in Table 3.25)")
            else:
                as_min = pct * ac_min
                parts.append(
                    f"A_s,min = {pct * 100:.2f}%·A_c = {as_min:.1f} mm² ({min_note}) → A_s = {As_final:.0f} mm² "
                    f"{'≥' if As_final >= as_min else '<'} A_s,min;  " + _beam_min_note(As_final, as_min)
                )
                checks.assert_true("minimum_reinforcement", As_final >= as_min, f"A_s must be ≥ A_s,min = {as_min:.1f} mm²")
            parts.append(
                f"A_s,max = 4%·A_c = {as_max:.1f} mm² → A_s = {As_final:.0f} mm² "
                f"{'≤' if As_final <= as_max else '>'} A_s,max"
                + (f" — the maximum does not govern" if As_final <= as_max else
                   " — too much steel, the maximum governs and A_s must be reduced")
                + (f";  A'_s = {Asp_used:.1f} mm² {'≤' if Asp_used <= as_max else '>'} A_s,max"
                   + (" — the maximum does not govern" if Asp_used <= as_max else
                      " — too much compression steel, the maximum governs") if Asp_used > 0 else "")
            )
            steps.append(_step(
                "Reinforcement ratio and minimum-steel check",
                r"\rho = \dfrac{A_s}{b_t\,d};\quad A_{s,min},\ A_{s,max} = 0.04\,A_c",
                ";  ".join(parts),
                round(rho, 3), "%", "bs8110_min_steel", cite,
                note="Minimum steel — BS 8110-1 Table 3.25; maximum steel — §3.12.6.1",
            ))
            checks.assert_true(
                "maximum_reinforcement",
                As_final <= as_max and (Asp_used <= as_max if Asp_used > 0 else True),
                f"A_s and A'_s must each be ≤ A_s,max = {as_max:.1f} mm²",
            )
    else:
        rho_min = max(0.25 * math.sqrt(fck) / fyk, 1.4 / fyk)
        as_min = rho_min * bt * d
        min_expr = r"A_{s,min} = \max\!\left(\dfrac{0.25\sqrt{f'_c}}{f_y},\dfrac{1.4}{f_y}\right) b_w d"
        steps.append(_step(
            "Reinforcement ratio and minimum-steel check",
            r"\rho = \dfrac{A_s}{b_t\,d};\quad " + min_expr,
            f"ρ = {As_final:.0f}/({bt:g}·{d:g}) = {rho:.3f} %;  A_s,min = {as_min:.1f} mm² → A_s = {As_final:.0f} mm² {'≥' if As_final >= as_min else '<'} A_s,min;  "
            + _beam_min_note(As_final, as_min)
            + f"  (0.25√f'_c/f_y = {0.25 * math.sqrt(fck) / fyk:.5f} vs 1.4/f_y = {1.4 / fyk:.5f} — the "
              f"{'first' if 0.25 * math.sqrt(fck) / fyk >= 1.4 / fyk else 'second'} term governs)",
            round(rho, 3), "%", "rc_min_steel", cite,
        ))
        checks.assert_true("minimum_reinforcement", As_final >= as_min, f"A_s must be ≥ A_s,min = {as_min:.1f} mm²")

    # ── Results: solved unknown first (design), then the headline capacity ─────
    headline = [
        {"key": "M_Rd", "symbol": "M_{Rd}", "value": round(m_rd, 3), "unit": _KNM, "classification": "result"},
        {"key": "x", "symbol": "x" if code in ("EC2", "BS8110") else "c", "value": round(x, 3), "unit": _MM, "classification": "result"},
        {"key": "z", "symbol": "z", "value": round(z, 3), "unit": _MM, "classification": "result"},
        {"key": "x_over_d", "symbol": "x/d", "value": round(xd, 4), "unit": "", "classification": "intermediate"},
        {"key": "rho", "symbol": r"\rho", "value": round(rho, 3), "unit": "%", "classification": "intermediate"},
    ]
    solved: list[dict] = []
    if solve_for == "steel":
        solved.append({"key": "A_s_req", "symbol": "A_s", "value": round(As_final, 1), "unit": _MM2, "classification": "result"})
        if Asp_used > 0:
            solved.append({"key": "A_s_prime", "symbol": "A'_s", "value": round(Asp_used, 1), "unit": _MM2, "classification": "result"})
    results = solved + headline

    # ── Parameters (nomenclature) ─────────────────────────────────────────────
    parameters: list[dict] = []
    parameters.append({"symbol": "code", "name": "Design code", "value": ("BS EN 1992-1-1" if code == "EC2" else "BS 8110-1" if code == "BS8110" else "ACI 318"), "unit": "", "role": "given"})
    if shape in ("T", "L"):
        parameters.append({"symbol": "b_f", "name": "Effective flange width", "value": f"{bf:g}", "unit": _MM, "role": "given"})
        parameters.append({"symbol": "h_f", "name": "Flange thickness", "value": f"{hf:g}", "unit": _MM, "role": "given"})
        parameters.append({"symbol": "b_w", "name": "Web width", "value": f"{bw:g}", "unit": _MM, "role": "given"})
    else:
        parameters.append({"symbol": "b", "name": "Section width", "value": f"{b:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "d", "name": "Effective depth", "value": f"{d:g}", "unit": _MM, "role": "given"})
    as_role = "derived" if solve_for == "steel" else "given"
    parameters.append({"symbol": "A_s", "name": "Tension reinforcement", "value": f"{As_final:.1f}" if as_role == "derived" else f"{As_final:g}", "unit": _MM2, "role": as_role})
    if bars_proposal is not None:
        parameters.append({"symbol": "A_{s,prov}", "name": "Proposed bars (suggestion)", "value": f"{bars_proposal['label']} ({bars_proposal['as_prov']:.1f} {_MM2})", "unit": "", "role": "derived"})
    if Asp_used > 0 or (solve_for == "moment" and model.As_prime):
        parameters.append({"symbol": "A'_s", "name": "Compression reinforcement", "value": f"{Asp_used:.1f}", "unit": _MM2, "role": as_role})
        if dprime_used is not None:
            parameters.append({"symbol": "d'", "name": "Depth to compression steel", "value": f"{dprime_used:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": ("f_{ck}" if code == "EC2" else "f_{cu}" if code == "BS8110" else "f'_c"), "name": "Concrete strength", "value": f"{fck:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": ("f_{yk}" if code == "EC2" else "f_y"), "name": "Steel yield strength", "value": f"{fyk:g}", "unit": _MPA, "role": "given"})
    if solve_for == "steel":
        parameters.append({"symbol": "M_{Ed}", "name": "Design moment (demand)", "value": f"{m_ed_kn:g}", "unit": _KNM, "role": "given"})
    if code == "ACI":
        parameters.append({"symbol": r"\phi", "name": "Strength-reduction factor" + (f" ({phi_label})" if phi_label else ""), "value": f"{phi:.3f}", "unit": "", "role": "derived"})
    parameters.extend([
        {"symbol": ("f_{cd}" if code == "EC2" else "0.67 f_{cu}/\\gamma_m" if code == "BS8110" else "0.85 f'_c"), "name": "Design concrete stress", "value": f"{sigma:.3f}", "unit": _MPA, "role": "derived"},
        {"symbol": ("x" if code in ("EC2", "BS8110") else "c"), "name": "Neutral-axis depth", "value": f"{x:.3f}", "unit": _MM, "role": "derived"},
        {"symbol": "z", "name": "Lever arm", "value": f"{z:.3f}", "unit": _MM, "role": "derived"},
        {"symbol": "M_{Rd}", "name": "Design moment capacity", "value": f"{m_rd:.3f}", "unit": _KNM, "role": "derived"},
    ])

    assumptions = [
        f"{shape} section, {'doubly' if Asp_used > 0 else 'singly'}-reinforced",
        ("EC2 rectangular concrete stress block" if code == "EC2"
         else "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x)" if code == "BS8110"
         else "ACI 318 Whitney stress block") + "; plane sections remain plane",
        "tension steel has yielded at the ultimate limit state (verified)",
        "concrete tensile strength neglected in flexure",
    ]
    if solve_for == "steel":
        assumptions.append("design mode: A_s (and A_s' when needed) sized so the section resists M_Ed; provide/adjust bar sizes to suit")

    a_block = beta * x
    status = "ok" if checks.all_passed else "anomaly"
    # H13 — parameters converted from an alternate unit are "derived", not "given".
    for _p in parameters:
        if _p.get("symbol") in _h13_converted:
            _p["role"] = "derived"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [
            {
                "kind": "rc_section",
                "format": "svg",
                "storage_path": None,
                "code": code,
                "shape": shape,
                "mode": solve_for,
                "b": round(b, 3),
                "d": round(d, 3),
                "bf": round(bf, 3) if bf else None,
                "hf": round(hf, 3) if hf else None,
                "bw": round(bw, 3) if bw else None,
                "x": round(x, 3),
                "lambda_x": round(a_block, 3),
                "z": round(z, 3),
                "d_prime": round(dprime_used, 3) if dprime_used else None,
                "As_prime": round(Asp_used, 1) if Asp_used else None,
                "fcd": round(fcd, 3),
                "eta_fcd": round(sigma, 3),
                "Fc": round(Fc / 1000.0, 3),
                "Fs": round(Fs / 1000.0, 3),
                "Fsc": round(Fsc / 1000.0, 3) if Fsc else None,
                "phi": round(phi, 3) if code == "ACI" else None,
                "eps_cu": round(eps_cu, 5),
                "eps_s": round(eps_s, 5),
                "eps_yd": round(eps_y, 5),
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
            formula_id="rc_moment_resistance" if solve_for == "moment" else "rc_design_steel",
            standard_citation=standard_citation,
        ),
    }


# ── Assumption-impact declarations (core/assumption_impact.py) ───────────────
# The yield assumption is verified by the tension_steel_yields check. Growing
# the tension steel relaxes it in two stages, both found by re-running this
# module: first the section turns over-reinforced (section_ductile flips at
# x/d = the code limit), then the steel itself stops yielding
# (tension_steel_yields flips). Analysis mode only: in design mode A_s is
# solved for, so there is no governing input to vary. Verified live (BS 8110,
# b 300, d 450, As 1470, f_cu 30, f_y 460): ductility boundary As ≈ 1858.2 mm²
# (+26.4%), yield-break boundary As ≈ 2285.8 mm² (+55.5%). The other
# assumptions (section shape, stress block, concrete tension neglected) have
# no computable relaxation and are reported not_quantifiable.
ASSUMPTION_IMPACTS = (
    AssumptionImpactDeclaration(
        assumption="tension steel has yielded at the ultimate limit state (verified)",
        check="tension_steel_yields",
        boundaries=(
            BoundarySpec(
                label="ductility boundary",
                param="As",
                direction="up",
                unit="mm²",
                headline_key="M_Rd",
                check="section_ductile",
                headroom_phrase="steel could grow {pct}% before the section turns over-reinforced",
            ),
            BoundarySpec(
                label="yield-break boundary",
                param="As",
                direction="up",
                unit="mm²",
                headline_key="M_Rd",
                check="tension_steel_yields",
                headroom_phrase="steel could grow {pct}% before the steel stops yielding",
            ),
        ),
        when={"solve_for": "moment"},
        short="Tension steel has yielded",
        holds_template="ε_s {actual} vs {required} required",
    ),
)

registry.register(
    registry.Module(
        key="struct.rc_beam_flexure",
        version=VERSION,
        domain="structural",
        schema=RcBeamFlexureInput,
        fn=run,
        output_keys=["M_Rd", "x", "z", "x_over_d", "rho"],
        assumption_impacts=ASSUMPTION_IMPACTS,
        formula_ids=[
            "rc_fcd",
            "rc_fyd",
            "rc_stress_block",
            "rc_neutral_axis",
            "rc_lever_arm",
            "rc_moment_resistance",
            "rc_flange_web",
            "rc_compression_steel",
            "rc_design_K",
            "rc_design_steel",
            "load_buildup_gk",
            "load_buildup_qk",
            "load_buildup_uls",
            "load_buildup_sls",
            "load_buildup_moment",
            "effective_depth",
            "bars_to_area",
            "bars_proposal",
            "rc_min_steel",
            "bs8110_fcd",
            "bs8110_fyd",
            "bs8110_stress_block",
            "bs8110_ductility",
            "bs8110_design_K",
            "bs8110_min_steel",
            "aci_beta1",
            "aci_phi_factor",
            "aci_moment_nominal",
            "aci_rho_required",
        ],
    )
)
