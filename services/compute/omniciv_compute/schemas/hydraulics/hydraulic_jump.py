"""Input schema for ``hyd.hydraulic_jump`` — the sequent depths and energy loss
of a hydraulic jump in a wide rectangular channel (Chow, *Open-Channel
Hydraulics*, 1959, §15; Bélanger's momentum equation).

A supercritical stream of unit discharge ``q`` (discharge per unit width) arriving
at depth ``y1`` abruptly deepens to its subcritical **sequent depth** ``y2`` across
a jump, dissipating energy ``ΔE``. The problem is one-dimensional and needs only
the approach depth, the unit discharge and gravity:

    y1  — upstream (supercritical) depth, m
    q   — unit discharge Q/width, m²/s        (so the mean velocity is V = q/y)
    g   — gravitational acceleration, m/s²     (9.81 by default)

SI units throughout. ``y1`` and ``q`` must be positive; a jump is physical only
when the approach is supercritical (Fr₁ > 1), which the module reports as a check
rather than rejecting here — the sequent-depth algebra is valid for any positive
depth, and flagging Fr₁ ≤ 1 as an *anomaly* is more transparent than a bare
validation error.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class HydraulicJumpInput(BaseModel):
    """One hydraulic jump in a wide rectangular channel."""

    y1: float = Field(
        description="Upstream (supercritical) flow depth y₁ before the jump — in the unit given by y1_unit (default m); at most 100 m in either unit",
        gt=0.0,
        le=100_000.0,
    )
    y1_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit y1 is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )
    q: float = Field(
        description="Unit discharge q = Q/width (discharge per unit width, m²/s)",
        gt=0.0,
        le=1000.0,
    )
    g: float = Field(
        default=9.81,
        description="Gravitational acceleration g (m/s²)",
        gt=0.0,
        le=30.0,
    )

    @model_validator(mode="after")
    def _depth_cap(self) -> "HydraulicJumpInput":
        # H13 — the depth cap is 100 m in the canonical unit.
        y1_m = self.y1 / 1000.0 if self.y1_unit == "mm" else self.y1
        if y1_m > 100:
            raise ValueError("the upstream depth is at most 100 m (100,000 mm)")
        return self
