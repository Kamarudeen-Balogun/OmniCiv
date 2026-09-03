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

Determinacy is decided from the support reactions: pin/roller = 1 vertical
reaction, fixed = 2 (vertical + moment); a transversely-loaded 2-D beam has 2
useful equilibrium equations (ΣF_y = 0, ΣM = 0). The reaction count r classifies
the beam:

    r = 2  →  determinate    (two simple supports, or one fixed → cantilever)
              — solved in closed form from equilibrium alone
    r > 2  →  indeterminate   (continuous / propped-cantilever / fixed-fixed)
              — solved by the direct-stiffness (matrix displacement) method,
                which adds compatibility to equilibrium (module handles it)
    r < 2  →  unstable / mechanism → rejected (never fabricate a result)

Optional flexural rigidity EI (for deflections; the elastic curve is reported
for ANY beam once EI is known). Supply it however the question states it:

    ei              flexural rigidity EI directly (e.g. kN·m²)
    E + second_moment   Young's modulus E and second moment of area I
    E + section     E and a section shape → I computed (rectangular b·h³/12,
                    circular πd⁴/64) and shown as a worked step, because a
                    question often gives the section, not I itself.

EI is entirely optional — omitted, the beam still returns reactions/SFD/BMD
(for a prismatic beam the reactions are independent of EI); given, it also
returns δ(x) and δ_max.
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


class Section(BaseModel):
    """A cross-section shape from which the second moment of area I is computed
    (used only for deflection). Rectangular → I = b·h³/12; circular → I = πd⁴/64."""

    shape: Literal["rectangular", "circular"] = Field(description="Section shape")
    b: Quantity | None = Field(default=None, description="Width b (rectangular)")
    h: Quantity | None = Field(default=None, description="Height/depth h (rectangular)")
    d: Quantity | None = Field(default=None, description="Diameter d (circular)")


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
    # ── Optional flexural rigidity EI (for deflection δ(x); see module docstring) ──
    E: Quantity | None = Field(
        default=None, description="Young's modulus E (e.g. GPa) — pair with I or a section"
    )
    second_moment: Quantity | None = Field(
        default=None, description="Second moment of area I (e.g. mm⁴, m⁴) — pair with E"
    )
    ei: Quantity | None = Field(
        default=None, description="Flexural rigidity EI directly (e.g. kN·m²) — overrides E·I"
    )
    section: Section | None = Field(
        default=None, description="Section shape to compute I from (pair with E)"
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
        # r < 2 is a mechanism (refused). r = 2 is determinate (closed form);
        # r > 2 is indeterminate and now solved by the module's stiffness method.
        if r < 2:
            raise ValueError(
                "This beam is a mechanism (too few reactions to be stable). A stable beam "
                "needs either two simple supports (pin/roller) or one fixed support (a cantilever)."
            )

        # ── Optional EI inputs: if given, they must be usable ──────────────
        for name, q in (("E", self.E), ("second_moment", self.second_moment), ("ei", self.ei)):
            if q is not None and q.value <= 0:
                raise ValueError(f"{name} must be greater than zero.")
        if self.section is not None:
            s = self.section
            if s.shape == "rectangular" and (s.b is None or s.h is None):
                raise ValueError("A rectangular section needs both width b and height h.")
            if s.shape == "circular" and s.d is None:
                raise ValueError("A circular section needs a diameter d.")
            if self.E is None and self.ei is None:
                raise ValueError("A section gives I; pair it with Young's modulus E (or give EI directly).")
        return self
