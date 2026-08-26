"""Input schema for `hyd.manning` — uniform (normal) flow in a prismatic open
channel by the Manning equation (Chow, *Open-Channel Hydraulics*).

A trapezoidal channel of bottom width ``b`` and side slope ``side_slope`` (given
as the horizontal run ``z`` per unit of vertical rise, i.e. z H : 1 V) carries a
steady uniform flow at normal depth ``y``. With Manning roughness ``n`` and bed
slope ``bed_slope`` the section conveys a discharge ``Q``. A rectangular channel
is the special case ``side_slope = 0``; a triangular channel is ``b = 0``.

SI units throughout: lengths in metres, ``n`` in s·m^(-1/3), slope dimensionless
(m/m). A section with neither a bottom width nor sloping sides has zero area and
is rejected rather than silently returning a divide-by-zero.
"""
from __future__ import annotations

from pydantic import BaseModel, Field, model_validator


class ManningChannelInput(BaseModel):
    b: float = Field(description="Bottom width b of the channel (m)", ge=0, le=1000)
    y: float = Field(description="Flow (normal) depth y (m)", gt=0, le=100)
    side_slope: float = Field(
        default=0.0,
        description="Side slope z as horizontal run per unit rise (z H : 1 V); 0 = vertical walls",
        ge=0,
        le=10,
    )
    n: float = Field(description="Manning roughness coefficient n (s·m^(-1/3))", gt=0, le=0.2)
    bed_slope: float = Field(description="Channel bed slope S (m/m)", gt=0, le=1)

    @model_validator(mode="after")
    def _section_must_have_width(self) -> "ManningChannelInput":
        if self.b <= 0 and self.side_slope <= 0:
            raise ValueError(
                "degenerate section: set a positive bottom width b or a positive side slope z"
            )
        return self
