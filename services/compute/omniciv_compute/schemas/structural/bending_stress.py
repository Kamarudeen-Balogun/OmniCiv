"""Input schema for ``struct.bending_stress`` — maximum bending stress in
a rectangular section by the flexure formula (Gere & Goodno,
*Mechanics of Materials*).

Scope (v0.1.0)
--------------
* ``moment_knm`` — bending moment M (kN·m). Sagging positive, hogging
  negative (the sign carries through to σ_max: tension at the bottom
  for sagging, at the top for hogging). M = 0 is refused: an unloaded
  section has no bending stress to calculate.
* ``width_mm`` — section width b (mm); ``depth_mm`` — section depth d
  (mm). RECTANGULAR section only: I = bd³/12 and Z = bd²/6 are
  properties of the rectangle. Any other shape needs its own I and Z,
  which this module does not take.

Inputs
------
* ``moment_knm`` — bending moment M (kN·m), sagging positive, non-zero.
* ``width_mm`` — section width b (mm).
* ``depth_mm`` — section depth d (mm).
"""
from __future__ import annotations

from pydantic import BaseModel, Field, field_validator


class BendingStressInput(BaseModel):
    moment_knm: float = Field(
        description="Bending moment M (kN·m) — sagging positive, hogging negative, non-zero",
        ge=-1_000_000,
        le=1_000_000,
    )
    width_mm: float = Field(description="Section width b (mm)", gt=0, le=1_000_000)
    depth_mm: float = Field(description="Section depth d (mm)", gt=0, le=1_000_000)

    @field_validator("moment_knm")
    @classmethod
    def _nonzero_moment(cls, v: float) -> float:
        if v == 0:
            raise ValueError("bending moment M must be non-zero — an unloaded section has no bending stress to calculate")
        return v
