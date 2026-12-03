"""Shared beam_diagram plot sampler for the closed-form beam modules
(struct.steel_beam, struct.beam_deflection).

The general beam module (struct.beam_simply_supported) already samples
V(x)/M(x)/delta(x) by FEM; these two modules know their diagrams in
closed form, so they sample their own callables instead — same plot
shape, same conventions, cross-checked against the beam module in the
tests (reactions, fixing moments, sampled V/M/delta, governing moment):

* x in metres from the left end; V in kN, M in kN·m (sagging +ve),
  deflection y in mm downward-positive — exactly the BeamPlot fields.
* Shear jumps (point loads, reactions) carry duplicate x values, left
  limit first — the same convention beam.py uses, so the 2D diagram and
  the frame mapper read the correct side of each jump.
* ``max_moment`` / ``max_hogging`` are the caller's exact values (the
  governing moment is an analytic extremum, not read off the samples);
  contraflexure points are found by bisection on sign changes of M(x).
* ``v_at`` / ``m_at`` / ``d_at`` take (x, side) with side "left"/"right"
  — the limit from that side, so a jump at x reads differently on each
  side. Moment has no jumps in these modules (no couples), so ``m_at``
  may ignore ``side``.
"""
from __future__ import annotations

import math

_EPS = 1e-9


def _dedup_sorted(values):
    out = []
    for v in sorted(values):
        if not out or abs(v - out[-1]) > _EPS:
            out.append(v)
    return out


def _bisect_zero(m_at, x0, x1):
    """Refine an M(x) sign change between x0 and x1 (60 bisection steps)."""
    lo, hi = x0, x1
    flo = m_at(lo, "right")
    for _ in range(60):
        mid = (lo + hi) / 2.0
        fm = m_at(mid, "right")
        if flo * fm <= 0:
            hi = mid
        else:
            lo, flo = mid, fm
    return (lo + hi) / 2.0


def build_beam_plot(
    *,
    length,
    supports,
    point_loads,
    distributed_loads,
    reactions,
    v_at,
    m_at,
    d_at=None,
    max_moment,
    max_hogging=None,
    max_deflection=None,
    length_unit="m",
    force_unit="kN",
    moment_unit="kN·m",
    deflection_unit="mm",
    n=25,
):
    """Sample the closed-form V/M/delta callables into a beam_diagram plot.

    ``length`` is in ``length_unit`` (metres here); the callables take x in
    the same unit and ``side`` ("left"/"right"). ``max_moment`` /
    ``max_hogging`` / ``max_deflection`` are the caller's exact extrema
    (``{"x": ..., "m": ...}`` / ``{"x": ..., "y": ...}``); pass None for
    ``max_deflection`` when the run carries no deflection curve.
    """
    xs = _dedup_sorted(
        [length * i / (n - 1) for i in range(n)]
        + [p["position"] for p in point_loads]
    )
    xs = [x for x in xs if -_EPS <= x <= length + _EPS]
    jump_x = {round(p["position"], 9) for p in point_loads}

    shear = []
    for x in xs:
        interior = _EPS < x < length - _EPS
        if round(x, 9) in jump_x and interior:
            shear.append({"x": round(x, 4), "v": round(v_at(x, "left"), 3)})
            shear.append({"x": round(x, 4), "v": round(v_at(x, "right"), 3)})
        elif x <= _EPS:
            shear.append({"x": round(x, 4), "v": round(v_at(x, "right"), 3)})
        elif x >= length - _EPS:
            shear.append({"x": round(x, 4), "v": round(v_at(x, "left"), 3)})
        else:
            shear.append({"x": round(x, 4), "v": round(v_at(x, "right"), 3)})

    moment = [{"x": round(x, 4), "m": round(m_at(x, "right"), 3)} for x in xs]

    deflection = None
    if d_at is not None:
        deflection = [{"x": round(x, 4), "y": round(d_at(x, "right"), 3)} for x in xs]

    # Contraflexure: interior zeros of M(x) where the sign changes.
    # Two shapes: a sign change between consecutive samples (bisected), or
    # an interior sample that is exactly zero with opposite signs either
    # side (a UDL zero landing on the grid, e.g. the propped cantilever's
    # 3L/4). A stretch of identically-zero moment (a cantilever beyond its
    # point load) has no sign change either side, so it never counts.
    contraflexure = []

    def _add(xc):
        if _EPS < xc < length - _EPS and all(abs(xc - c) > 1e-4 for c in contraflexure):
            contraflexure.append(round(xc, 4))

    for i, pt in enumerate(moment):
        if pt["m"] == 0 and 0 < i < len(moment) - 1:
            prev_m, next_m = moment[i - 1]["m"], moment[i + 1]["m"]
            if prev_m != 0 and next_m != 0 and (prev_m > 0) != (next_m > 0):
                _add(pt["x"])
    for x0, x1 in zip(moment[:-1], moment[1:]):
        m0, m1 = x0["m"], x1["m"]
        if m0 == 0 or m1 == 0 or (m0 > 0) == (m1 > 0):
            continue
        if x0["x"] <= _EPS or x1["x"] >= length - _EPS:
            continue
        _add(_bisect_zero(m_at, x0["x"], x1["x"]))

    return {
        "kind": "beam_diagram",
        "length": length,
        "length_unit": length_unit,
        "force_unit": force_unit,
        "moment_unit": moment_unit,
        "supports": supports,
        "point_loads": point_loads,
        "distributed_loads": distributed_loads,
        "udl": None,
        "applied_moments": [],
        "reactions": reactions,
        "shear": shear,
        "moment": moment,
        "max_moment": max_moment,
        "max_hogging": max_hogging,
        "contraflexure": contraflexure,
        "deflection": deflection,
        "max_deflection": max_deflection,
        "deflection_unit": deflection_unit,
    }
