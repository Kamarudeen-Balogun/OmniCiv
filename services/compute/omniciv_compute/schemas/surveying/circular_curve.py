"""Input schema for `svy.circular_curve` — setting-out of a simple circular
horizontal curve by the deflection-angle (Rankine's) method (Ghilani,
*Elementary Surveying*).

A simple curve joins two straights (tangents) that meet at the point of
intersection (PI) with a deflection angle Δ. Given Δ, the radius R and the
through-chainage of the PI, the engine derives — showing every step — the
tangent length, arc length, long chord, external and mid-ordinate distances, the
degree of curve, the chainages of the tangent points (PC and PT), and the
theodolite setting-out schedule (a deflection angle from the back tangent for a
peg at each whole chainage between PC and PT):

    tangent length       T = R·tan(Δ/2)
    arc (curve) length   L = R·Δ_rad = πRΔ/180
    long chord           C = 2R·sin(Δ/2)
    external distance    E = R·(sec(Δ/2) − 1)
    mid-ordinate         M = R·(1 − cos(Δ/2))
    degree of curve      D = 5729.578 / R          (per 100 units of arc)
    chainages            ch_PC = ch_PI − T ,  ch_PT = ch_PC + L
    deflection angle     δ_i = (l_i / L)·(Δ/2)      (l_i = arc from PC to peg i)

Δ is the angle between the two tangents (0 < Δ < 180°). R, the chainages and the
peg interval share ONE length unit (m by default); the engine never mixes units.
The PI chainage must be at least the tangent length so the curve starts at a
non-negative chainage (PC = ch_PI − T ≥ 0).
"""
from __future__ import annotations

import math

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class CircularCurveInput(BaseModel):
    deflection_angle: float = Field(
        description="Deflection (intersection) angle Δ between the two tangents, degrees (0 < Δ < 180)",
        gt=0,
        lt=180,
    )
    radius: float = Field(
        description="Radius R of the circular curve (same unit as the chainages)",
        gt=0,
        le=1_000_000_000,
    )
    pi_station: float = Field(
        description="Through-chainage of the point of intersection (PI), same unit as the radius",
        ge=0,
        le=100_000_000_000,
    )
    peg_interval: float = Field(
        default=20.0,
        description="Chainage interval for setting-out pegs between PC and PT (same length unit)",
        gt=0,
        le=100_000_000,
    )
    length_unit: str = Field(
        default="m",
        max_length=8,
        description="Length-unit label for the radius, chainages and offsets (display only)",
    )
    lengths_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit the radius, chainages and peg interval are given in: 'm' (default) or 'mm'. Converted explicitly in the steps, never silently assumed; the display label length_unit is reset to 'm' when converted",
    )

    @model_validator(mode="after")
    def _h13_caps(self) -> "CircularCurveInput":
        # H13 — caps are on the canonical values (m).
        def _m(v):
            return v / 1000.0 if self.lengths_unit == "mm" else v
        if _m(self.radius) > 1_000_000:
            raise ValueError("the curve radius is at most 1,000,000 m (1,000,000,000 mm)")
        if _m(self.pi_station) > 100_000_000:
            raise ValueError("the PI chainage is at most 100,000,000 m")
        if _m(self.peg_interval) > 100_000:
            raise ValueError("the peg interval is at most 100,000 m (100,000,000 mm)")
        return self

    @model_validator(mode="after")
    def _pc_non_negative(self) -> "CircularCurveInput":
        # PC = ch_PI − T must be ≥ 0: the curve cannot begin at a negative
        # chainage. T = R·tan(Δ/2).
        tangent = self.radius * math.tan(math.radians(self.deflection_angle / 2.0))
        if self.pi_station < tangent - 1e-9:
            raise ValueError(
                f"PI chainage ({self.pi_station:g}) is less than the tangent length "
                f"T = {tangent:.3f}; the curve would start at a negative chainage. "
                f"Increase the PI chainage or reduce R / Δ."
            )
        return self
