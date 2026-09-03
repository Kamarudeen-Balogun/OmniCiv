"""struct.beam_simply_supported — reactions, shear & bending-moment diagrams for
any statically-**determinate** prismatic beam.

Handles, from static equilibrium alone (ΣF_y = 0, ΣM = 0):
  • simply-supported and overhanging beams  (two simple supports)
  • cantilevers                              (one fixed support, at either end
                                              or — determinate too — interior)
under any mix of
  • downward point loads P at a
  • distributed bands w(x): uniform, partial, triangular or trapezoidal
  • concentrated applied couples M₀ (CCW +).

Sign & axis conventions (stated once, used throughout):
  x measured from the LEFT END of the beam; downward load +, upward reaction +;
  bending moment sagging +ve (drawn on the tension face). An applied/reaction
  couple is CCW +; in the left-side summation it enters the bending moment as
  −M (so a CCW couple steps the BMD DOWN by M as x passes it).

Everything is derived by direct left-side summation and cross-checked against an
independent global-equilibrium test, so every number in `results`/`steps` is
reproducible by hand (docs/GUARDRAILS.md §4). The maximum/minimum moments are
found EXACTLY — at every load/support station and at the zero-shear point of each
segment (bisection on a monotone shear) — never by eyeballing the sampled curve.
Only determinate beams reach here; the schema rejects indeterminate/unstable
configurations rather than fabricating a result. The LLM must never reproduce
this math itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.units import magnitude, quantity
from ...core.validation import Checks
from ...schemas.structural.beam import BeamInput

VERSION = "0.2.0"  # generalized to any determinate beam (was 0.1.0, simply-supported only)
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

    # ── 2. Classify (echo the determinacy the schema already gated on) ──────
    r_count = sum(2 if k == "fixed" else 1 for _, k in supports)
    kind_word = "cantilever" if n_fixed == 1 else ("simply-supported / overhanging" if len(supports) == 2 else "determinate")
    steps.append(
        {
            "label": "Support conditions & determinacy",
            "expression": r"r = \sum r_i,\quad \text{determinate when } r = 2 \ (\Sigma F_y,\ \Sigma M)",
            "substituted": (
                "supports: "
                + ", ".join(f"{_lbl(i)} {k} @ x = {_g(sx)} m" for i, (sx, k) in enumerate(supports))
                + f"  →  r = {r_count} = 2  ⇒  statically determinate ({kind_word})"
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

    if n_fixed == 1:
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
    jm_x = {round(a, 9) for _, a in couples_all}
    m_pairs: list[tuple[float, float]] = []
    for c in candidates:
        if round(c, 9) in jm_x:
            m_pairs.append((c, m_at(c, "left")))
            m_pairs.append((c, m_at(c, "right")))
        else:
            m_pairs.append((c, m_at(c)))
    x_pos, m_pos = max(m_pairs, key=lambda t: t[1])
    x_neg, m_neg = min(m_pairs, key=lambda t: t[1])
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
            moment_pts.append({"x": round(x, 4), "m": round(m_at(x), 4)})

    v_max = max((abs(pt["v"]) for pt in shear), default=0.0)

    # ── 7. Points of contraflexure (interior M = 0 sign changes) ────────────
    contraflexure: list[float] = []
    prev = None
    for pt in moment_pts:
        cur = (pt["x"], pt["m"])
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
        f"statically determinate ({kind_word}); solved by equilibrium alone",
        "small deflections; prismatic, linear-elastic beam",
        "downward loads +, upward reactions +; sagging moment +ve",
        "applied/reaction couples counterclockwise +; self-weight excluded unless entered",
    ]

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
        output_keys=["R_A", "R_B", "M_fix", "M_max", "M_hog", "V_max"],
        formula_ids=["beam_statics"],
    )
)
