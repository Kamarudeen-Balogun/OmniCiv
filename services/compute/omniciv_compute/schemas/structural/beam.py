"""Input schema for `struct.beam_simply_supported` — a general, statically
**determinate** prismatic beam (reactions, SFD, BMD).

Backward-compatible superset of the original simply-supported schema. The old
inputs still validate and solve unchanged:

    { span, point_loads[], udl }            # pin @ 0 + roller @ L, full-span UDL

and are normalised into the general form. New capability, so a student/lecturer
can enter almost any real-life beam:

    supports[]           pin / roller / fixed at any position
                         → simply-supported, overhang, or cantilever
    distributed_loads[]  partial and trapezoidal/triangular bands
                         (w_start … w_end over [start, end]); a UDL is w_end = w_start
    applied_moments[]    concentrated couples (CCW +)

Positions are measured from the **left end of the beam** (x = 0), not from the
first support (so an overhang to the left of support A is expressible).

ONLY statically-determinate beams are solved. Determinacy is decided from the
support reactions: pin/roller = 1 vertical reaction, fixed = 2 (vertical +
moment); a transversely-loaded 2-D beam has 2 useful equilibrium equations
(ΣF_y = 0, ΣM = 0). So the beam is determinate when the reaction count r = 2:

    r = 2  →  determinate  (two simple supports, or one fixed → cantilever)
    r < 2  →  unstable / mechanism           → rejected (never fabricate)
    r > 2  →  statically indeterminate        → rejected (continuous / propped /
              fixed-fixed need the next release's stiffness/moment-distribution
              solver; refusing is honest — see docs/GUARDRAILS.md §5)
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator

from ...core.units import magnitude, quantity


class Quantity(BaseModel):
    value: float
    unit: str  # validated against pint at compute time (e.g. "kN", "m", "kN/m")


class PointLoad(BaseModel):
    magnitude: Quantity = Field(description="Downward point load P (e.g. kN)")
    position: Quantity = Field(description="Distance x from the left end of the beam")


class Support(BaseModel):
    position: Quantity = Field(description="Distance x from the left end of the beam")
    kind: Literal["pin", "roller", "fixed"] = Field(
        default="pin", description="pin / roller = 1 vertical reaction; fixed = vertical + moment"
    )


class DistributedLoad(BaseModel):
    """A distributed load band. Uniform when w_end is omitted (w_end = w_start);
    triangular/trapezoidal when w_start ≠ w_end. Intensity varies linearly."""

    start: Quantity = Field(description="Band start x from the left end (e.g. m)")
    end: Quantity = Field(description="Band end x from the left end (e.g. m)")
    w_start: Quantity = Field(description="Intensity at the start (e.g. kN/m, downward +)")
    w_end: Quantity | None = Field(
        default=None, description="Intensity at the end; omitted → uniform (= w_start)"
    )


class AppliedMoment(BaseModel):
    magnitude: Quantity = Field(
        description="Concentrated couple M₀ (e.g. kN·m). Positive = counterclockwise"
    )
    position: Quantity = Field(description="Distance x from the left end of the beam")


def _m(q: Quantity | None, unit: str) -> float | None:
    """Numeric magnitude of a schema Quantity in `unit` (None passes through)."""
    return None if q is None else magnitude(quantity(q.model_dump()), unit)


class BeamInput(BaseModel):
    span: Quantity = Field(description="Overall length L of the beam")
    point_loads: list[PointLoad] = Field(
        default_factory=list, description="Downward point loads along the beam"
    )
    udl: Quantity | None = Field(
        default=None,
        description="Legacy full-span uniformly distributed load w (normalised to a band)",
    )
    supports: list[Support] = Field(
        default_factory=list,
        description="Supports along the beam; empty → pin @ 0 + roller @ L (simply-supported)",
    )
    distributed_loads: list[DistributedLoad] = Field(
        default_factory=list, description="Partial / trapezoidal distributed-load bands"
    )
    applied_moments: list[AppliedMoment] = Field(
        default_factory=list, description="Concentrated applied couples (CCW +)"
    )

    @model_validator(mode="after")
    def _normalise_and_gate(self) -> "BeamInput":
        length = _m(self.span, "m")
        if length is None or length <= 0:
            raise ValueError("Span L must be greater than zero.")

        # ── At least one load (any kind) ───────────────────────────────────
        if not (self.point_loads or self.distributed_loads or self.applied_moments or self.udl):
            raise ValueError("Provide at least one load: a point load, a distributed load, or an applied moment.")

        # ── Supports on the beam, distinct ─────────────────────────────────
        supports = self.supports
        if supports:
            for i, s in enumerate(supports):
                sx = _m(s.position, "m")
                if sx < -1e-9 or sx > length + 1e-9:
                    raise ValueError(
                        f"Support {i + 1} at x = {sx:g} m lies outside the beam (0 … {length:g} m)."
                    )
            xs = sorted(_m(s.position, "m") for s in supports)
            if any(abs(b - a) < 1e-9 for a, b in zip(xs, xs[1:])):
                raise ValueError("Two supports share the same position — move them apart.")
            r = sum(2 if s.kind == "fixed" else 1 for s in supports)
        else:
            # Default: simply-supported (pin @ 0 + roller @ L) → determinate.
            r = 2

        # ── Determinacy / stability gate (honest failure, never fabricate) ─
        if r < 2:
            raise ValueError(
                "This beam is a mechanism (too few reactions to be stable). A determinate beam "
                "needs either two simple supports (pin/roller) or one fixed support (a cantilever)."
            )
        if r > 2:
            degree = r - 2
            raise ValueError(
                f"This beam is statically indeterminate to degree {degree} "
                f"({r} reactions, 2 equilibrium equations). Indeterminate beams "
                "(continuous, propped-cantilever, fixed-fixed) are coming in the next release. "
                "For now enter a determinate beam: two simple supports, or one fixed support (cantilever)."
            )
        return self
