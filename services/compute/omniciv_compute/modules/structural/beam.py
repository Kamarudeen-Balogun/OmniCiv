"""struct.beam_simply_supported — reactions, shear & bending-moment diagrams and
deflections for any prismatic beam (determinate OR indeterminate).

Handles:
  • simply-supported and overhanging beams  (two simple supports)
  • cantilevers                              (one fixed support)
  • continuous, propped-cantilever & fixed-fixed beams  (statically
    indeterminate — solved by the direct-stiffness / matrix-displacement method)
under any mix of
  • downward point loads P at a
  • distributed bands w(x): uniform, partial, triangular or trapezoidal
  • concentrated applied couples M₀ (CCW +).

Determinate beams (reaction count r = 2) are solved in closed form from static
equilibrium (ΣF_y = 0, ΣM = 0). Indeterminate beams (r > 2) add compatibility:
the reactions come from assembling and solving K·d = F for a chain of
Euler–Bernoulli beam elements (nodes at every support), which is exact for
prismatic members — so the reactions/SFD/BMD do not depend on the value of EI.

When the flexural rigidity EI is known, the elastic curve δ(x) and δ_max are
reported for EVERY beam by double-integrating the exact M(x)/EI (y = 0 at
supports, y′ = 0 at fixed ends) — one uniform method regardless of determinacy.

Sign & axis conventions (stated once, used throughout):
  x measured from the LEFT END of the beam; downward load +, upward reaction +;
  bending moment sagging +ve (drawn on the tension face); deflection δ downward
  +ve. An applied/reaction couple is CCW +; in the left-side summation it enters
  the bending moment as −M (so a CCW couple steps the BMD DOWN by M as x passes).

Everything is cross-checked against an independent global-equilibrium test, so
every number in `results`/`steps` is reproducible by hand (docs/GUARDRAILS.md §4).
The maximum/minimum moments are found EXACTLY — at every load/support station and
at the zero-shear point of each segment (bisection on a monotone shear) — never
by eyeballing the sampled curve. A mechanism (r < 2) is refused rather than
fabricated. The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

import numpy as np

from ...core import provenance, registry
from ...core.units import magnitude, quantity
from ...core.validation import Checks
from ...schemas.structural.beam import BeamInput

VERSION = "0.3.1"  # wording only: determinacy step states the transverse convention (was 0.3.0)
_LEN = "m"
_FORCE = "kN"
_MOMENT = "kN·m"
_UDL = "kN/m"
_EPS = 1e-9


def _lbl(i: int) -> str:
    return chr(ord("A") + i)


def _g(v: float) -> str:
    """Compact number for substituted strings (drops trailing zeros)."""
    return f"{v:g}"


# ── Distributed-band contributions at a section x (band [a,b], w1@a … w2@b) ──
def _band_shear(a: float, b: float, w1: float, w2: float, x: float) -> float:
    """Downward resultant of the band lying to the LEFT of x (0 if x ≤ a)."""
    if x <= a + _EPS:
        return 0.0
    t = min(x, b)
    lb = b - a
    dw = (w2 - w1) / lb if lb > _EPS else 0.0
    u = t - a
    return w1 * u + dw * u * u / 2.0


def _band_moment(a: float, b: float, w1: float, w2: float, x: float) -> float:
    """∫ w(s)·(x−s) ds over the loaded part left of x — its sagging-reducing moment."""
    if x <= a + _EPS:
        return 0.0
    t = min(x, b)
    lb = b - a
    dw = (w2 - w1) / lb if lb > _EPS else 0.0
    u = t - a
    xx = x - a
    return w1 * xx * u + dw * xx * u * u / 2.0 - w1 * u * u / 2.0 - dw * u**3 / 3.0


def _band_resultant(a: float, b: float, w1: float, w2: float) -> tuple[float, float]:
    """Total downward force of the band and its centroid x̄ (from the left end)."""
    r = (w1 + w2) / 2.0 * (b - a)
    if abs(w1 + w2) < _EPS:
        c = (a + b) / 2.0
    else:
        c = a + (b - a) * (w1 + 2.0 * w2) / (3.0 * (w1 + w2))
    return r, c


# ── Euler–Bernoulli beam element (for the indeterminate stiffness solve) ─────
# DOF order per element: [v_i, θ_i, v_j, θ_j], v up +, θ CCW +. Loads are entered
# downward +, so a downward intensity enters the consistent load vector as −w.
_GAUSS4 = (
    (-0.8611363115940526, 0.3478548451374538),
    (-0.3399810435848563, 0.6521451548625461),
    (0.3399810435848563, 0.6521451548625461),
    (0.8611363115940526, 0.3478548451374538),
)


def _hermite(xi: float, L: float) -> tuple[float, float, float, float]:
    """Cubic (Hermite) shape functions at local coord xi ∈ [0, L]."""
    s = xi / L
    return (
        1 - 3 * s * s + 2 * s**3,      # N1  (v_i)
        xi * (1 - s) ** 2,             # N2  (θ_i)
        3 * s * s - 2 * s**3,          # N3  (v_j)
        xi * (s * s - s),              # N4  (θ_j)
    )


def _hermite_d(xi: float, L: float) -> tuple[float, float, float, float]:
    """dN/dξ — the slope shape functions (used for a concentrated couple)."""
    s = xi / L
    return (
        6 * (s * s - s) / L,
        1 - 4 * s + 3 * s * s,
        6 * (s - s * s) / L,
        3 * s * s - 2 * s,
    )


def _ke(L: float) -> np.ndarray:
    """4×4 Euler–Bernoulli beam element stiffness with EI = 1 (prismatic)."""
    return np.array(
        [
            [12, 6 * L, -12, 6 * L],
            [6 * L, 4 * L * L, -6 * L, 2 * L * L],
            [-12, -6 * L, 12, -6 * L],
            [6 * L, 2 * L * L, -6 * L, 4 * L * L],
        ],
        dtype=float,
    ) / L**3


def _consistent_load(
    L: float,
    el_points: list[tuple[float, float]],
    el_bands: list[tuple[float, float, float, float]],
    el_couples: list[tuple[float, float]],
) -> np.ndarray:
    """Work-equivalent nodal load vector for one element (local coords)."""
    f = np.zeros(4)
    for p, a in el_points:  # downward point load P at local a
        f -= p * np.array(_hermite(a, L))
    for a, b, w1, w2 in el_bands:  # downward band, w linear a→b (local)
        span = b - a
        if span <= _EPS:
            continue
        for t, wt in _GAUSS4:  # 4-pt Gauss (exact for the cubic·linear integrand)
            xi = 0.5 * (a + b) + 0.5 * span * t
            wq = w1 + (w2 - w1) * (xi - a) / span
            f -= 0.5 * span * wt * wq * np.array(_hermite(xi, L))
    for m0, c in el_couples:  # applied couple (CCW +) at local c
        f += m0 * np.array(_hermite_d(c, L))
    return f


def _elem_of(node_x: list[float], a: float) -> int:
    """Index of the element [node_x[e], node_x[e+1]) containing position a."""
    for e in range(len(node_x) - 1):
        if node_x[e] - _EPS <= a < node_x[e + 1] - _EPS:
            return e
    return len(node_x) - 2  # a at the far right end → last element


def _solve_indeterminate(
    length: float,
    supports: list[tuple[float, str]],
    points: list[tuple[float, float]],
    bands: list[tuple[float, float, float, float]],
    couples: list[tuple[float, float]],
    standard_citation: str | None,
) -> dict:
    """Reactions of a statically-indeterminate prismatic beam by the direct
    stiffness method. EI cancels for a prismatic beam, so it is solved with
    EI = 1 and the reactions are exact. Returns the same reaction structures the
    determinate branch builds, plus teachable steps."""
    node_x = sorted({0.0, length} | {sx for sx, _ in supports})
    # merge near-duplicate nodes (supports coinciding with the ends)
    merged: list[float] = []
    for x in node_x:
        if not merged or abs(x - merged[-1]) > 1e-9:
            merged.append(x)
    node_x = merged
    n_nodes = len(node_x)
    n_dof = 2 * n_nodes
    node_of = {round(x, 9): i for i, x in enumerate(node_x)}

    K = np.zeros((n_dof, n_dof))
    F = np.zeros(n_dof)
    span_fems: list[tuple[float, float, float, float]] = []  # (xi, xj, |Mi|, |Mj|)
    support_x = {round(sx, 9) for sx, _ in supports}

    for e in range(n_nodes - 1):
        xi, xj = node_x[e], node_x[e + 1]
        Le = xj - xi
        el_points = [(p, a - xi) for p, a in points if _elem_of(node_x, a) == e]
        el_couples = [(m0, a - xi) for m0, a in couples if _elem_of(node_x, a) == e]
        el_bands: list[tuple[float, float, float, float]] = []
        for a, b, w1, w2 in bands:
            lo, hi = max(a, xi), min(b, xj)
            if hi - lo > _EPS:
                span = b - a
                wl = w1 + (w2 - w1) * (lo - a) / span if span > _EPS else w1
                wh = w1 + (w2 - w1) * (hi - a) / span if span > _EPS else w1
                el_bands.append((lo - xi, hi - xi, wl, wh))
        fe = _consistent_load(Le, el_points, el_bands, el_couples)
        ke = _ke(Le)
        idx = [2 * e, 2 * e + 1, 2 * e + 2, 2 * e + 3]
        for r in range(4):
            F[idx[r]] += fe[r]
            for c in range(4):
                K[idx[r], idx[c]] += ke[r, c]
        if round(xi, 9) in support_x and round(xj, 9) in support_x:
            span_fems.append((xi, xj, abs(fe[1]), abs(fe[3])))

    # Boundary conditions: v = 0 at every support; θ = 0 additionally at fixed.
    constrained: set[int] = set()
    for sx, kd in supports:
        n = node_of[round(sx, 9)]
        constrained.add(2 * n)
        if kd == "fixed":
            constrained.add(2 * n + 1)
    free = [d for d in range(n_dof) if d not in constrained]

    d = np.zeros(n_dof)
    if free:
        Kff = K[np.ix_(free, free)]
        Ff = F[free]
        try:
            d[free] = np.linalg.solve(Kff, Ff)
        except np.linalg.LinAlgError as exc:  # pragma: no cover - gated upstream
            raise ValueError(
                "This support arrangement is unstable (the stiffness system is singular)."
            ) from exc
    reactions = K @ d - F  # support forces on the structure (up +, CCW +)

    reaction_forces: list[tuple[float, float]] = []
    reaction_couples: list[tuple[float, float]] = []
    reactions_out: list[dict] = []
    result_rows: list[dict] = []
    param_reactions: list[dict] = []
    fixing: list[tuple[str, float]] = []
    for i, (sx, kd) in enumerate(supports):
        n = node_of[round(sx, 9)]
        r_up = float(reactions[2 * n])
        lab = _lbl(i)
        reaction_forces.append((sx, r_up))
        m_fix = None
        if kd == "fixed":
            m_fix = float(reactions[2 * n + 1])
            reaction_couples.append((sx, m_fix))
            fixing.append((lab, m_fix))
        reactions_out.append(
            {"position": sx, "value": round(r_up, 3), "label": f"R_{lab}", "moment": (round(m_fix, 3) if m_fix is not None else None)}
        )
        result_rows.append(
            {"key": f"R_{lab}", "symbol": f"R_{lab}", "value": round(r_up, 3), "unit": _FORCE, "classification": "result"}
        )
        param_reactions.append(
            {"symbol": f"R_{lab}", "name": f"Reaction at support {lab} ({kd})", "value": f"{r_up:.3g}", "unit": _FORCE, "role": "derived"}
        )
    if fixing:
        # Governing fixing moment: largest magnitude. A tie is decided by
        # the LEFTMOST fixed end, not by floating-point noise — the
        # stiffness solve returns 23.999999999999996 at one wall and
        # exactly -24.0 at the other for a symmetric fixed-fixed UDL, and
        # max() on raw magnitudes picked the noisier end's sign, reporting
        # M_fix = -24 while the cantilever/propped branches, the reactions
        # step in this same output and the plot's own reaction moments all
        # give the CCW+ couple at the left wall (+24). Magnitudes are
        # compared at the reported precision (3 decimals) so a sub-ulp
        # difference can never flip the sign again.
        _gov_i, (gov_lab, gov_m) = max(
            enumerate(fixing), key=lambda t: (round(abs(t[1][1]), 3), -t[0])
        )
        result_rows.append(
            {"key": "M_fix", "symbol": "M_fix", "value": round(gov_m, 3), "unit": _MOMENT, "classification": "result"}
        )
        for lab, mf in fixing:
            param_reactions.append(
                {"symbol": f"M_fix,{lab}", "name": f"Fixing moment at {lab}", "value": f"{mf:.3g}", "unit": _MOMENT, "role": "derived"}
            )

    steps: list[dict] = []
    if span_fems:
        parts = ", ".join(
            f"{_lbl(node_of[round(xi, 9)])}{_lbl(node_of[round(xj, 9)])} (ℓ={_g(xj - xi)} m): |Mᶠ| = {_g(mi)}"
            + ("" if abs(mi - mj) < 1e-6 else f", {_g(mj)}")
            + " kN·m"
            for xi, xj, mi, mj in span_fems
        )
        steps.append(
            {
                "label": "Fixed-end moments per span (each span clamped)",
                "expression": r"\text{UDL span: } M^{F}=\tfrac{w\ell^{2}}{12}; \quad \text{central } P: \tfrac{P\ell}{8}",
                "substituted": parts,
                "value": round(span_fems[0][2], 3),
                "unit": _MOMENT,
                "formula_id": "beam_statics",
            }
        )
    react_txt = "; ".join(
        f"R_{r['label'][2:]} = {_g(r['value'])} kN"
        + ("" if r["moment"] is None else f" (M_fix = {_g(r['moment'])} kN·m)")
        for r in reactions_out
    )
    steps.append(
        {
            "label": "Support reactions (compatibility + equilibrium)",
            "expression": r"K\,\mathbf{d}=\mathbf{F}\ \Rightarrow\ \mathbf{R}=K\mathbf{d}-\mathbf{F}",
            "substituted": react_txt,
            "value": round(reaction_forces[0][1], 3),
            "unit": _FORCE,
            "formula_id": "beam_statics",
            "citation": standard_citation,
        }
    )

    return {
        "reaction_forces": reaction_forces,
        "reaction_couples": reaction_couples,
        "reactions_out": reactions_out,
        "result_rows": result_rows,
        "param_reactions": param_reactions,
        "steps": steps,
    }


def _resolve_ei(model: BeamInput, steps: list[dict]) -> float | None:
    """Flexural rigidity EI in kN·m² from whatever the question gives (ei, or
    E·I, or E and a section shape → I). Appends the I / EI worked steps. None
    when EI is not supplied (statics only, no deflection)."""
    if model.ei is not None:
        return magnitude(quantity(model.ei.model_dump()), "kN*m**2")
    E = magnitude(quantity(model.E.model_dump()), "kPa") if model.E is not None else None  # kN/m²
    I = None
    if model.second_moment is not None:
        I = magnitude(quantity(model.second_moment.model_dump()), "m**4")
    elif model.section is not None:
        sec = model.section
        if sec.shape == "rectangular":
            b = magnitude(quantity(sec.b.model_dump()), "m")
            h = magnitude(quantity(sec.h.model_dump()), "m")
            I = b * h**3 / 12.0
            steps.append(
                {
                    "label": "Second moment of area (rectangular section)",
                    "expression": r"I = \dfrac{b\,h^{3}}{12}",
                    "substituted": f"I = {_g(b * 1000)}·{_g(h * 1000)}³/12 = {I * 1e12:.4g} mm⁴ ({I:.4g} m⁴)",
                    "value": round(I * 1e12, 3),
                    "unit": "mm⁴",
                    "formula_id": "beam_statics",
                }
            )
        elif sec.shape == "circular":
            dia = magnitude(quantity(sec.d.model_dump()), "m")
            I = math.pi * dia**4 / 64.0
            steps.append(
                {
                    "label": "Second moment of area (circular section)",
                    "expression": r"I = \dfrac{\pi d^{4}}{64}",
                    "substituted": f"I = π·{_g(dia * 1000)}⁴/64 = {I * 1e12:.4g} mm⁴ ({I:.4g} m⁴)",
                    "value": round(I * 1e12, 3),
                    "unit": "mm⁴",
                    "formula_id": "beam_statics",
                }
            )
    if E is None or I is None:
        return None
    ei = E * I  # (kN/m²)·(m⁴) = kN·m²
    steps.append(
        {
            "label": "Flexural rigidity",
            "expression": r"EI = E\,I",
            "substituted": f"EI = {_g(E / 1e6)} GPa × {I:.4g} m⁴ = {ei:.4g} kN·m²",
            "value": round(ei, 3),
            "unit": "kN·m²",
            "formula_id": "beam_statics",
        }
    )
    return ei


def _deflection_curve(
    length: float,
    ei: float,
    m_at,
    supports: list[tuple[float, str]],
) -> tuple[list[dict], dict]:
    """Elastic curve by double integration of M(x)/EI, with y = 0 at supports
    and y′ = 0 at fixed ends. Returns (curve[{x,y}], max_deflection{x,y}) with y
    the downward deflection in mm. Uniform for determinate & indeterminate."""
    n = 400
    xs = sorted(set(length * i / n for i in range(n + 1)) | {sx for sx, _ in supports})
    X = np.array([x for x in xs if -_EPS <= x <= length + _EPS])
    M = np.array([m_at(float(x)) for x in X])  # kN·m
    kappa = M / ei  # curvature, 1/m
    dx = np.diff(X)
    theta_p = np.concatenate([[0.0], np.cumsum(0.5 * (kappa[:-1] + kappa[1:]) * dx)])
    y_p = np.concatenate([[0.0], np.cumsum(0.5 * (theta_p[:-1] + theta_p[1:]) * dx)])

    # y(x) = y_p + C1·x + C2 ; θ(x) = θ_p + C1. Fit C1,C2 to the BCs.
    rows: list[list[float]] = []
    rhs: list[float] = []
    for sx, _kd in supports:  # y = 0 at every support
        rows.append([sx, 1.0])
        rhs.append(-float(np.interp(sx, X, y_p)))
    for sx, kd in supports:  # y' = 0 additionally at fixed ends
        if kd == "fixed":
            rows.append([1.0, 0.0])
            rhs.append(-float(np.interp(sx, X, theta_p)))
    (c1, c2), *_ = np.linalg.lstsq(np.array(rows), np.array(rhs), rcond=None)

    y_up = y_p + c1 * X + c2          # metres, positive up
    defl_mm = -y_up * 1000.0          # downward +, mm
    curve = [{"x": round(float(x), 4), "y": round(float(v), 4)} for x, v in zip(X, defl_mm)]
    k = int(np.argmax(np.abs(defl_mm)))
    return curve, {"x": round(float(X[k]), 4), "y": round(float(defl_mm[k]), 3)}


def run(model: BeamInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    # ── 0. Read inputs into one unit system (unit-safe via pint) ────────────
    length = magnitude(quantity(model.span.model_dump()), _LEN)
    checks.assert_true("span_positive", length > 0, "span L must be > 0")

    # Supports (default: simply-supported pin @ 0 + roller @ L), left → right.
    if model.supports:
        supports = sorted(
            (
                (magnitude(quantity(s.position.model_dump()), _LEN), s.kind)
                for s in model.supports
            ),
            key=lambda t: t[0],
        )
    else:
        supports = [(0.0, "pin"), (length, "roller")]
    for i, (sx, _k) in enumerate(supports):
        checks.in_range(f"support_on_beam[{i}]", sx, 0.0, length, f"support {_lbl(i)} position")

    # Point loads (P, a).
    points: list[tuple[float, float]] = []
    for i, pl in enumerate(model.point_loads):
        p = magnitude(quantity(pl.magnitude.model_dump()), _FORCE)
        a = magnitude(quantity(pl.position.model_dump()), _LEN)
        checks.in_range(f"load_pos_on_beam[{i}]", a, 0.0, length, f"point load {i + 1} position a")
        points.append((p, a))

    # Distributed bands (a, b, w1, w2) — legacy full-span UDL folds in as one band.
    bands: list[tuple[float, float, float, float]] = []
    if model.udl is not None:
        w = magnitude(quantity(model.udl.model_dump()), _UDL)
        checks.non_negative("udl_non_negative", w, "w")
        bands.append((0.0, length, w, w))
    for i, dl in enumerate(model.distributed_loads):
        a = magnitude(quantity(dl.start.model_dump()), _LEN)
        b = magnitude(quantity(dl.end.model_dump()), _LEN)
        w1 = magnitude(quantity(dl.w_start.model_dump()), _UDL)
        w2 = w1 if dl.w_end is None else magnitude(quantity(dl.w_end.model_dump()), _UDL)
        if b < a:
            a, b, w1, w2 = b, a, w2, w1
        checks.in_range(f"band_start_on_beam[{i}]", a, 0.0, length, f"band {i + 1} start")
        checks.in_range(f"band_end_on_beam[{i}]", b, 0.0, length, f"band {i + 1} end")
        bands.append((a, b, w1, w2))

    # Applied couples (M0 CCW +, at a).
    couples: list[tuple[float, float]] = []
    for i, mo in enumerate(model.applied_moments):
        m0 = magnitude(quantity(mo.magnitude.model_dump()), _MOMENT)
        a = magnitude(quantity(mo.position.model_dump()), _LEN)
        checks.in_range(f"moment_pos_on_beam[{i}]", a, 0.0, length, f"applied moment {i + 1} position")
        couples.append((m0, a))

    # ── 1. Resolve every distributed band to a resultant (for the ΣM steps) ─
    band_resultants = [_band_resultant(*bd) for bd in bands]
    for i, ((a, b, w1, w2), (r_i, c_i)) in enumerate(zip(bands, band_resultants)):
        uniform = abs(w1 - w2) < _EPS
        steps.append(
            {
                "label": f"Resultant of distributed load {i + 1}"
                + (" (uniform)" if uniform else " (trapezoidal)"),
                "expression": r"R = \tfrac{1}{2}(w_1 + w_2)(b-a),\quad \bar{x} = a + \dfrac{(b-a)(w_1 + 2w_2)}{3(w_1 + w_2)}",
                "substituted": (
                    f"R = ½({_g(w1)} + {_g(w2)})({_g(b)}−{_g(a)}) = {_g(r_i)} kN "
                    f"at x̄ = {_g(c_i)} m"
                ),
                "value": round(r_i, 3),
                "unit": _FORCE,
                "formula_id": "beam_statics",
            }
        )

    total_down = sum(p for p, _ in points) + sum(r for r, _ in band_resultants)
    n_fixed = sum(1 for _, k in supports if k == "fixed")

    # ── 2. Classify determinacy (r transverse restraints vs 2 equations) ──
    # TRANSVERSE count — the beam carries vertical loads only, so a fixed end
    # counts 2 (vertical reaction + fixing moment) and pin/roller 1 each,
    # against the 2 transverse equilibrium equations (ΣF_y = 0, ΣM = 0). In
    # full 2-D a fixed end has a third, horizontal restraint; the verdict
    # says so, so r = 2 for a cantilever is never mistaken for the frame
    # count. The web (/try, wizard) and the beam-statics course use the
    # same count — propped cantilever degree 1, fixed–fixed degree 2.
    r_count = sum(2 if k == "fixed" else 1 for _, k in supports)
    degree = r_count - 2
    indeterminate = degree > 0
    if indeterminate:
        if n_fixed == 2 and len(supports) == 2:
            kind_word = "fixed–fixed"
        elif n_fixed == 1 and len(supports) == 2:
            kind_word = "propped cantilever"
        elif len(supports) >= 3:
            kind_word = "continuous"
        else:
            kind_word = "indeterminate"
        verdict = (
            f"  →  r = {r_count} > 2  ⇒  statically indeterminate to degree {degree} "
            f"({kind_word}); the {degree} extra unknown(s) need compatibility "
            "(matching slopes/deflections), solved here by the direct-stiffness method. "
            "r counts transverse restraints against the 2 transverse equilibrium equations."
        )
    else:
        kind_word = "cantilever" if n_fixed == 1 else "simply-supported / overhanging"
        verdict = (
            f"  →  r = {r_count} = 2  ⇒  statically determinate ({kind_word}) — r counts "
            "transverse restraints (fixed 2, pin/roller 1) against the 2 transverse "
            "equilibrium equations (ΣF_y = 0, ΣM = 0); in full 2-D a fixed end also "
            f"restrains horizontally (r = {r_count + n_fixed}), still determinate."
        )
    steps.append(
        {
            "label": "Support conditions & determinacy",
            "expression": r"r = \sum r_i;\ \ r = 2 \Rightarrow \text{determinate},\ \ r > 2 \Rightarrow \text{indeterminate to degree } (r-2)",
            "substituted": (
                "supports: "
                + ", ".join(f"{_lbl(i)} {k} @ x = {_g(sx)} m" for i, (sx, k) in enumerate(supports))
                + verdict
            ),
            "value": r_count,
            "unit": None,
        }
    )

    # ── 3. Reactions from equilibrium ───────────────────────────────────────
    # Σ of every downward force × its lever arm (x − p): appears in every ΣM = 0.
    def sum_F_lever(p: float) -> float:
        return sum(pp * (a - p) for pp, a in points) + sum(
            r_i * (c_i - p) for (r_i, c_i) in band_resultants
        )

    sum_M0 = sum(m0 for m0, _ in couples)

    reaction_forces: list[tuple[float, float]] = []  # (x, R_up)
    reaction_couples: list[tuple[float, float]] = []  # (x, M_fix CCW+)
    reactions_out: list[dict] = []  # for the plot + results, left → right
    result_rows: list[dict] = []
    param_reactions: list[dict] = []

    if indeterminate:
        # r > 2: compatibility is required. The direct-stiffness solve returns the
        # reactions (exact for a prismatic beam, and independent of EI) plus its
        # teachable steps, in the SAME shape the determinate branches produce — so
        # §4–§9 (v_at / m_at, extrema, diagrams, equilibrium check) are all shared.
        sol = _solve_indeterminate(length, supports, points, bands, couples, standard_citation)
        reaction_forces = sol["reaction_forces"]
        reaction_couples = sol["reaction_couples"]
        reactions_out = sol["reactions_out"]
        result_rows = sol["result_rows"]
        param_reactions = sol["param_reactions"]
        steps += sol["steps"]
    elif n_fixed == 1:
        # Cantilever: one fixed support carries the whole load + the fixing moment.
        xf, _k = next((sx, k) for sx, k in supports if k == "fixed")
        r_v = total_down
        m_fix = sum_F_lever(xf) - sum_M0  # ΣM about the fixed point = 0
        reaction_forces = [(xf, r_v)]
        reaction_couples = [(xf, m_fix)]
        lab = _lbl([i for i, (sx, k) in enumerate(supports) if k == "fixed"][0])
        steps.append(
            {
                "label": f"Vertical reaction at the fixed support {lab} (ΣF_y = 0)",
                "expression": r"R = \sum P_i + \sum R_{w}",
                "substituted": f"R = {_g(total_down)} kN",
                "value": round(r_v, 3),
                "unit": _FORCE,
                "formula_id": "beam_statics",
                "citation": standard_citation,
            }
        )
        steps.append(
            {
                "label": f"Fixing moment at {lab} (ΣM_{lab} = 0)",
                "expression": r"M_{fix} = \sum F_i\,(x_i - x_"
                + lab
                + r") - \sum M_{0}",
                "substituted": f"M_fix = {_g(sum_F_lever(xf))} − {_g(sum_M0)} = {_g(m_fix)} kN·m (CCW +)",
                "value": round(m_fix, 3),
                "unit": _MOMENT,
                "formula_id": "beam_statics",
                "citation": standard_citation,
            }
        )
        reactions_out.append(
            {"position": xf, "value": round(r_v, 3), "label": f"R_{lab}", "moment": round(m_fix, 3)}
        )
        result_rows += [
            {"key": "R_A", "symbol": f"R_{lab}", "value": round(r_v, 3), "unit": _FORCE, "classification": "result"},
            {"key": "M_fix", "symbol": "M_fix", "value": round(m_fix, 3), "unit": _MOMENT, "classification": "result"},
        ]
        param_reactions = [
            {"symbol": f"R_{lab}", "name": f"Vertical reaction at fixed support {lab}", "value": f"{r_v:.3g}", "unit": _FORCE, "role": "derived"},
            {"symbol": "M_fix", "name": f"Fixing moment at {lab}", "value": f"{m_fix:.3g}", "unit": _MOMENT, "role": "derived"},
        ]
    else:
        # Two simple supports A (left) and B (right).
        (xa, _ka), (xb, _kb) = supports[0], supports[1]
        span_ab = xb - xa
        r_b = (sum_F_lever(xa) - sum_M0) / span_ab  # ΣM_A = 0
        r_a = total_down - r_b  # ΣF_y = 0
        reaction_forces = [(xa, r_a), (xb, r_b)]
        steps.append(
            {
                "label": "Right reaction R_B (ΣM_A = 0)",
                "expression": r"R_B = \dfrac{\sum F_i\,(x_i - x_A) - \sum M_0}{x_B - x_A}",
                "substituted": f"R_B = ({_g(sum_F_lever(xa))} − {_g(sum_M0)}) / {_g(span_ab)} = {_g(r_b)} kN",
                "value": round(r_b, 3),
                "unit": _FORCE,
                "formula_id": "beam_statics",
                "citation": standard_citation,
            }
        )
        steps.append(
            {
                "label": "Left reaction R_A (ΣF_y = 0)",
                "expression": r"R_A = \sum P_i + \sum R_w - R_B",
                "substituted": f"R_A = {_g(total_down)} − {_g(r_b)} = {_g(r_a)} kN",
                "value": round(r_a, 3),
                "unit": _FORCE,
                "formula_id": "beam_statics",
                "citation": standard_citation,
            }
        )
        reactions_out += [
            {"position": xa, "value": round(r_a, 3), "label": "R_A", "moment": None},
            {"position": xb, "value": round(r_b, 3), "label": "R_B", "moment": None},
        ]
        result_rows += [
            {"key": "R_A", "symbol": "R_A", "value": round(r_a, 3), "unit": _FORCE, "classification": "result"},
            {"key": "R_B", "symbol": "R_B", "value": round(r_b, 3), "unit": _FORCE, "classification": "result"},
        ]
        param_reactions = [
            {"symbol": "R_A", "name": "Left support reaction", "value": f"{r_a:.3g}", "unit": _FORCE, "role": "derived"},
            {"symbol": "R_B", "name": "Right support reaction", "value": f"{r_b:.3g}", "unit": _FORCE, "role": "derived"},
        ]

    # All couples in the left-summation enter as −M (CCW +): applied + reaction.
    couples_all: list[tuple[float, float]] = [(m0, a) for m0, a in couples] + [
        (mf, xf) for xf, mf in reaction_couples
    ]

    # ── 4. Internal actions by left-side summation ──────────────────────────
    def v_at(x: float, side: str) -> float:
        val = 0.0
        for xr, rr in reaction_forces:
            if xr < x - _EPS or (side == "R" and abs(xr - x) <= _EPS):
                val += rr
        for pp, a in points:
            if a < x - _EPS or (side == "R" and abs(a - x) <= _EPS):
                val -= pp
        for bd in bands:
            val -= _band_shear(*bd, x)
        return val

    def m_at(x: float, at: str = "right") -> float:
        val = 0.0
        for xr, rr in reaction_forces:
            if xr <= x + _EPS:
                val += rr * (x - xr)
        for pp, a in points:
            if a <= x + _EPS:
                val -= pp * (x - a)
        for bd in bands:
            val -= _band_moment(*bd, x)
        for m0, a in couples_all:
            if a < x - _EPS or (abs(a - x) <= _EPS and at == "right"):
                val -= m0
        return val

    # Breakpoints: ends, supports, point loads, band edges, couples, and any
    # in-band sign change of intensity (keeps shear monotone within a segment).
    breakpoints = {0.0, length}
    breakpoints |= {sx for sx, _ in supports}
    breakpoints |= {a for _, a in points}
    for a, b, w1, w2 in bands:
        breakpoints |= {a, b}
        if w1 * w2 < -_EPS:  # intensity crosses zero inside the band
            breakpoints.add(a + (b - a) * w1 / (w1 - w2))
    breakpoints |= {a for _, a in couples_all}
    bps = sorted(x for x in breakpoints if -_EPS <= x <= length + _EPS)

    # ── 5. Extremum candidates: every station + exact zero-shear points ─────
    def _bisect_zero_v(lo: float, hi: float) -> float:
        vlo = v_at(lo, "R")
        for _ in range(80):
            mid = 0.5 * (lo + hi)
            vm = v_at(mid, "R")
            if abs(vm) < 1e-12 or (hi - lo) < 1e-12:
                return mid
            if (vm > 0) == (vlo > 0):
                lo, vlo = mid, vm
            else:
                hi = mid
        return 0.5 * (lo + hi)

    candidates: set[float] = set(bps)
    for lo, hi in zip(bps, bps[1:]):
        span = hi - lo
        if span <= _EPS:
            continue
        xl, xr = lo + span * 1e-6, hi - span * 1e-6
        vl, vr = v_at(xl, "R"), v_at(xr, "R")
        if (vl > 0) != (vr > 0):  # single monotone crossing in this segment
            candidates.add(_bisect_zero_v(xl, xr))

    # The BMD steps at every couple, so evaluate BOTH one-sided limits there;
    # otherwise a sagging peak sitting just before a couple would be missed.
    # Candidates are walked left-to-right so an exact tie (e.g. -wL^2/12 at
    # BOTH walls of a fixed-fixed beam) is always reported at the leftmost
    # location instead of wherever set iteration happened to land.
    jm_x = {round(a, 9) for _, a in couples_all}
    m_pairs: list[tuple[float, float]] = []
    for c in sorted(candidates):
        if round(c, 9) in jm_x:
            m_pairs.append((c, m_at(c, "left")))
            m_pairs.append((c, m_at(c, "right")))
        else:
            m_pairs.append((c, m_at(c)))
    # Ties are decided at the REPORTED precision (3 decimals): the raw
    # stiffness values differ in the last ulp between the two walls
    # (-23.999999999999996 at x=0 vs -24.000000000000025 at x=6 for a
    # symmetric fixed-fixed UDL), and a raw min()/max() lets that noise
    # pick the location. Rounding first makes the tie exact, and max()/
    # min() then return the leftmost occurrence, deterministically.
    rounded = [(x, round(m, 3)) for x, m in m_pairs]
    x_pos, m_pos = max(rounded, key=lambda t: t[1])
    x_neg, m_neg = min(rounded, key=lambda t: t[1])
    # Governing extreme = larger magnitude (signed); this is what the BMD marks.
    if abs(m_pos) >= abs(m_neg):
        m_gov_x, m_gov = x_pos, m_pos
    else:
        m_gov_x, m_gov = x_neg, m_neg
    has_hog = m_neg < -1e-6
    has_sag = m_pos > 1e-6

    steps.append(
        {
            "label": "Maximum sagging moment" if abs(m_pos) >= abs(m_neg) else "Maximum sagging moment (local)",
            "expression": r"M^{+}_{max} = \max_x M(x)",
            "substituted": f"M+ = {_g(m_pos)} kN·m at x = {_g(x_pos)} m",
            "value": round(m_pos, 3),
            "unit": _MOMENT,
            "formula_id": "beam_statics",
            "citation": standard_citation,
        }
    )
    if has_hog:
        steps.append(
            {
                "label": "Maximum hogging moment",
                "expression": r"M^{-}_{max} = \min_x M(x)",
                "substituted": f"M− = {_g(m_neg)} kN·m at x = {_g(x_neg)} m (hogging)",
                "value": round(m_neg, 3),
                "unit": _MOMENT,
                "formula_id": "beam_statics",
                "citation": standard_citation,
            }
        )

    # ── 6. Sampled diagrams (double points at shear jumps / moment jumps) ───
    n = 160
    grid = [length * i / n for i in range(n + 1)]
    xs = sorted({*bps, *grid})
    xs = [x for x in xs if -_EPS <= x <= length + _EPS]
    jump_v = {round(x, 9) for x, _ in reaction_forces} | {round(a, 9) for _, a in points}
    jump_m = {round(a, 9) for _, a in couples_all}

    shear: list[dict] = []
    for x in xs:
        interior = _EPS < x < length - _EPS
        if round(x, 9) in jump_v and interior:
            shear.append({"x": round(x, 4), "v": round(v_at(x, "L"), 4)})
            shear.append({"x": round(x, 4), "v": round(v_at(x, "R"), 4)})
        elif x <= _EPS:
            shear.append({"x": round(x, 4), "v": round(v_at(x, "R"), 4)})
        elif x >= length - _EPS:
            shear.append({"x": round(x, 4), "v": round(v_at(x, "L"), 4)})
        else:
            shear.append({"x": round(x, 4), "v": round(v_at(x, "R"), 4)})

    moment_pts: list[dict] = []
    for x in xs:
        if round(x, 9) in jump_m and _EPS < x < length - _EPS:
            moment_pts.append({"x": round(x, 4), "m": round(m_at(x, "left"), 4)})
            moment_pts.append({"x": round(x, 4), "m": round(m_at(x, "right"), 4)})
        else:
            # At the right end a fixing/end couple must show the internal moment
            # just inside the beam (its "left" limit), not the zero limit beyond.
            at = "left" if x >= length - _EPS else "right"
            moment_pts.append({"x": round(x, 4), "m": round(m_at(x, at), 4)})

    v_max = max((abs(pt["v"]) for pt in shear), default=0.0)

    # ── 7. Points of contraflexure (interior M = 0 sign changes) ────────────
    contraflexure: list[float] = []
    prev = None
    for i, pt in enumerate(moment_pts):
        cur = (pt["x"], pt["m"])
        if abs(pt["m"]) <= _EPS and 0 < i < len(moment_pts) - 1:
            # M is exactly zero AT a sampled point (e.g. the L/4 points of
            # a fixed-fixed central point load land on the 160-grid): the
            # sign-change pairs either side are both rejected by the
            # abs(m) > _EPS guard below, so the zero would be missed
            # entirely. It counts when the moment changes sign across it;
            # a stretch of identically-zero moment (cantilever beyond its
            # point load) has zero neighbours and never counts.
            prev_m, next_m = moment_pts[i - 1]["m"], moment_pts[i + 1]["m"]
            if prev_m != 0 and next_m != 0 and (prev_m > 0) != (next_m > 0):
                if all(abs(pt["x"] - c) > 1e-4 for c in contraflexure):
                    contraflexure.append(round(pt["x"], 4))
        if prev is not None:
            (x0, m0v), (x1, m1v) = prev, cur
            if x1 - x0 > _EPS and (m0v > _EPS) != (m1v > _EPS) and abs(m0v) > _EPS and abs(m1v) > _EPS:
                lo, hi = x0, x1
                for _ in range(60):
                    mid = 0.5 * (lo + hi)
                    if (m_at(mid) > 0) == (m0v > 0):
                        lo = mid
                    else:
                        hi = mid
                xc = 0.5 * (lo + hi)
                if all(abs(xc - c) > 1e-4 for c in contraflexure):
                    contraflexure.append(round(xc, 4))
        prev = cur
    if contraflexure:
        steps.append(
            {
                "label": "Point(s) of contraflexure",
                "expression": r"M(x) = 0",
                "substituted": "x = " + ", ".join(f"{_g(c)} m" for c in contraflexure),
                "value": round(contraflexure[0], 3),
                "unit": _LEN,
            }
        )

    # ── 8. Independent global-equilibrium check (must close) ────────────────
    sum_fy = sum(rr for _, rr in reaction_forces) - total_down
    sum_m0 = (
        sum(rr * xr for xr, rr in reaction_forces)
        - sum(pp * a for pp, a in points)
        - sum(r_i * c_i for (r_i, c_i) in band_resultants)
        + sum(m0 for m0, _ in couples)
        + sum(mf for _, mf in reaction_couples)
    )
    ftol = 1e-6 * max(1.0, total_down)
    mtol = 1e-6 * max(1.0, total_down * max(1.0, length))
    checks.assert_true("vertical_equilibrium", abs(sum_fy) < ftol, "ΣF_y = 0 (equilibrium closes)")
    checks.assert_true("moment_equilibrium", abs(sum_m0) < mtol, "ΣM = 0 (equilibrium closes)")
    steps.append(
        {
            "label": "Equilibrium check (ΣF_y = 0, ΣM_O = 0)",
            "expression": r"\sum F_y = 0,\qquad \sum M_O = 0",
            "substituted": f"ΣF_y = {sum_fy:.3g} kN,  ΣM_O = {sum_m0:.3g} kN·m  (→ 0, closes)",
            "value": round(sum_m0, 6),
            "unit": _MOMENT,
        }
    )

    # ── 8b. Deflection δ(x) — for ANY beam once EI is known ─────────────────
    # Same double-integration of the exact M(x)/EI regardless of determinacy.
    ei = _resolve_ei(model, steps)
    deflection_curve: list[dict] | None = None
    max_deflection: dict | None = None
    if ei is not None and ei > 0:
        deflection_curve, max_deflection = _deflection_curve(length, ei, m_at, supports)
        steps.append(
            {
                "label": "Maximum deflection (double integration of M/EI)",
                "expression": r"EI\,\dfrac{d^{2}y}{dx^{2}} = M(x)\ \Rightarrow\ \delta_{max} = \max_x |y(x)|",
                "substituted": f"δ_max = {_g(max_deflection['y'])} mm at x = {_g(max_deflection['x'])} m (downward +)",
                "value": round(max_deflection["y"], 3),
                "unit": "mm",
                "formula_id": "beam_statics",
                "citation": standard_citation,
            }
        )

    # ── 9. Results, parameters, plot ────────────────────────────────────────
    result_rows.append(
        {"key": "M_max", "symbol": "M_max", "value": round(m_gov, 3), "unit": _MOMENT, "classification": "result"}
    )
    if has_hog and has_sag:
        # Both regions exist → report the non-governing peak too, so neither hides.
        result_rows.append(
            {"key": "M_hog", "symbol": "M_hog", "value": round(m_neg, 3), "unit": _MOMENT, "classification": "result"}
            if abs(m_pos) >= abs(m_neg)
            else {"key": "M_sag", "symbol": "M_sag", "value": round(m_pos, 3), "unit": _MOMENT, "classification": "result"}
        )
    result_rows.append(
        {"key": "V_max", "symbol": "V_max", "value": round(v_max, 3), "unit": _FORCE, "classification": "result"}
    )
    if max_deflection is not None:
        result_rows.append(
            {"key": "delta_max", "symbol": "δ_max", "value": round(max_deflection["y"], 3), "unit": "mm", "classification": "result"}
        )

    parameters = [
        {"symbol": "L", "name": "Beam length", "value": f"{length:g}", "unit": _LEN, "role": "given"},
        *[
            {"symbol": f"P_{i + 1}", "name": f"Point load {i + 1} at x = {a:g} m", "value": f"{p:g}", "unit": _FORCE, "role": "given"}
            for i, (p, a) in enumerate(points)
        ],
        *[
            {
                "symbol": f"w_{i + 1}",
                "name": (
                    f"Uniform load over {a:g}–{b:g} m"
                    if abs(w1 - w2) < _EPS
                    else f"Trapezoidal load {w1:g}→{w2:g} over {a:g}–{b:g} m"
                ),
                "value": f"{w1:g}" if abs(w1 - w2) < _EPS else f"{w1:g}→{w2:g}",
                "unit": _UDL,
                "role": "given",
            }
            for i, (a, b, w1, w2) in enumerate(bands)
        ],
        *[
            {"symbol": f"M_{i + 1}", "name": f"Applied couple at x = {a:g} m (CCW +)", "value": f"{m0:g}", "unit": _MOMENT, "role": "given"}
            for i, (m0, a) in enumerate(couples)
        ],
        *param_reactions,
        {"symbol": "M_{max}", "name": "Governing bending moment", "value": f"{m_gov:.3g}", "unit": _MOMENT, "role": "derived"},
    ]

    assumptions = [
        (
            f"statically indeterminate to degree {degree} ({kind_word}); reactions from the "
            "direct-stiffness (compatibility) method — exact and EI-independent for a prismatic beam"
            if indeterminate
            else f"statically determinate ({kind_word}); solved by equilibrium alone"
        ),
        "small deflections; prismatic, linear-elastic beam (constant EI)",
        "downward loads +, upward reactions +; sagging moment +ve; deflection δ downward +",
        "applied/reaction couples counterclockwise +; self-weight excluded unless entered",
    ]
    if max_deflection is not None:
        assumptions.append(
            "deflection by double integration of M(x)/EI (y = 0 at supports, y′ = 0 at fixed ends)"
        )
    elif model.E is not None or model.ei is not None or model.section is not None:
        assumptions.append(
            "EI input incomplete → deflection not computed (reactions / SFD / BMD are unaffected)"
        )
    # An interior fixed support is valid but easily mistaken for "continuous over
    # a support": it fully clamps the beam (θ = 0), decoupling the spans. Flag it.
    interior_fixed = [sx for sx, k in supports if k == "fixed" and _EPS < sx < length - _EPS]
    if interior_fixed:
        where = ", ".join(f"x = {sx:g} m" for sx in interior_fixed)
        assumptions.append(
            f"a fixed support at an interior point ({where}) rigidly clamps the beam there "
            "(θ = 0), so the spans on either side act independently and do not share bending "
            "moment — use a pin/roller if the beam is meant to be continuous over that support"
        )

    # Legacy single-UDL field kept for older renderers: only when the whole
    # distributed load is exactly one full-span uniform band. The current
    # renderer draws `distributed_loads[]` and ignores this when both are set.
    legacy_udl = None
    if len(bands) == 1:
        a, b, w1, w2 = bands[0]
        if abs(a) < _EPS and abs(b - length) < _EPS and abs(w1 - w2) < _EPS:
            legacy_udl = {"w": w1, "from": 0.0, "to": length}

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": result_rows,
        "parameters": parameters,
        "assumptions": assumptions,
        "steps": steps,
        "plots": [
            {
                "kind": "beam_diagram",
                "format": "svg",
                "storage_path": None,
                "length": length,
                "length_unit": _LEN,
                "force_unit": _FORCE,
                "moment_unit": _MOMENT,
                "supports": [{"position": sx, "kind": k} for sx, k in supports],
                "point_loads": [{"position": a, "magnitude": p} for p, a in points],
                "distributed_loads": [
                    {"start": a, "end": b, "w_start": w1, "w_end": w2} for a, b, w1, w2 in bands
                ],
                "udl": legacy_udl,
                "applied_moments": [{"position": a, "magnitude": m0} for m0, a in couples],
                "reactions": reactions_out,
                "shear": shear,
                "moment": moment_pts,
                "max_moment": {"x": round(m_gov_x, 4), "m": round(m_gov, 3)},
                "max_hogging": ({"x": round(x_neg, 4), "m": round(m_neg, 3)} if has_hog else None),
                "contraflexure": contraflexure,
                "deflection": deflection_curve,
                "max_deflection": max_deflection,
                "deflection_unit": "mm",
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.beam_simply_supported",
            module_version=VERSION,
            formula_id="beam_statics",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.beam_simply_supported",
        version=VERSION,
        domain="structural",
        schema=BeamInput,
        fn=run,
        output_keys=["R_A", "R_B", "R_C", "R_D", "R_E", "R_F", "M_fix", "M_max", "M_hog", "V_max", "delta_max"],
        formula_ids=["beam_statics"],
    )
)
