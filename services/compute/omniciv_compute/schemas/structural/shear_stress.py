"""Input schema for ``struct.shear_stress`` — maximum shear stress in a
rectangular beam (Gere & Goodno, *Mechanics of Materials*).

Scope (v0.1.0)
--------------
* ``shear_kn`` — shear force V (kN). The sign follows the beam sign
  convention; the stress magnitude is what matters, and the maximum
  exceeds the average in magnitude either way. V = 0 is refused: an
  unloaded section has no shear stress to calculate.
* ``width_mm`` — section width b (mm); ``depth_mm`` — section depth d
  (mm). RECTANGULAR section only: the 1.5 factor is a property of the
  rectangle's parabolic shear distribution, not a general rule. For an
  I-beam the web carries nearly all the shear and this factor does not
  apply.

Inputs
------
* ``shear_kn`` — shear force V (kN), non-zero.
* ``width_mm`` — section width b (mm).
* ``depth_mm`` — section depth d (mm).
"""
from __future__ import annotations

from pydantic import BaseModel, Field, field_validator


class ShearStressInput(BaseModel):
    shear_kn: float = Field(
        description="Shear force V (kN), non-zero",
        ge=-1_000_000,
        le=1_000_000,
    )
    width_mm: float = Field(description="Section width b (mm)", gt=0, le=1_000_000)
    depth_mm: float = Field(description="Section depth d (mm)", gt=0, le=1_000_000)

    @field_validator("shear_kn")
    @classmethod
    def _nonzero_shear(cls, v: float) -> float:
        if v == 0:
            raise ValueError("shear force V must be non-zero — an unloaded section has no shear stress to calculate")
        return v
