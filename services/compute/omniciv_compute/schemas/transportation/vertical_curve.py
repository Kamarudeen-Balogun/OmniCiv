"""Input schema for ``trn.vertical_curve`` — the equal-tangent parabolic
vertical curve (AASHTO, *A Policy on Geometric Design of Highways and Streets* —
the Green Book).

A vertical curve joins an incoming grade ``g1`` to an outgoing grade ``g2`` over
a horizontal length ``L``, centred on the point of vertical intersection (PVI).
Grades are entered in **percent** (a +2.0 % grade rises 2 m per 100 m of run).
From these the engine derives the algebraic grade difference A, the rate of
vertical curvature K = L/A, the begin/end-of-curve (BVC/EVC) stations and
elevations, the elevation profile, and the high/low (turning) point.

Stations and elevations share one length unit (metres by default). ``g1`` and
``g2`` must differ — equal grades need no curve (A = 0 ⇒ K is undefined).
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class VerticalCurveInput(BaseModel):
    """One equal-tangent parabolic vertical curve."""

    g1: float = Field(
        description="Incoming grade g1 in percent (e.g. +2.0 = 2 % uphill, −3.5 = downhill)",
        ge=-100.0,
        le=100.0,
    )
    g2: float = Field(
        description="Outgoing grade g2 in percent",
        ge=-100.0,
        le=100.0,
    )
    length: float = Field(
        description="Curve length L (horizontal distance BVC→EVC), same unit as the stations",
        gt=0.0,
        le=100_000_000.0,
    )
    lengths_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit the curve length, stations and elevations are given in: 'm' (default) or 'mm'. Converted explicitly in the steps, never silently assumed; the display label length_unit is reset to 'm' when converted",
    )
    pvi_station: float = Field(
        default=0.0,
        description="Station (chainage) of the PVI along the alignment",
    )
    pvi_elevation: float = Field(
        default=0.0,
        description="Elevation of the PVI",
    )
    length_unit: str = Field(
        default="m",
        max_length=8,
        description="Length-unit label for stations and elevations (display only)",
    )

    @model_validator(mode="after")
    def _h13_cap(self) -> "VerticalCurveInput":
        # H13 — the length cap is 100,000 m in the canonical unit.
        if (self.length / 1000.0 if self.lengths_unit == "mm" else self.length) > 100_000:
            raise ValueError("the curve length is at most 100,000 m (100,000,000 mm)")
        return self

    @model_validator(mode="after")
    def _grades_must_differ(self) -> "VerticalCurveInput":
        if abs(self.g2 - self.g1) < 1e-9:
            raise ValueError(
                "equal grades (g1 = g2) need no vertical curve: the algebraic "
                "difference A = 0, so the rate of curvature K = L/A is undefined"
            )
        return self
