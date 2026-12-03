"""Input schema for ``struct.torsion`` — shear stress and angle of twist
of a solid circular shaft (Gere & Goodno, *Mechanics of Materials*).

Scope (v0.1.0)
--------------
* ``torque_knm`` — applied torque T (kN·m) about the shaft axis. The
  sign follows the torque direction; the stress and twist magnitudes
  are what matter. T = 0 is refused: an untwisted shaft has nothing to
  calculate.
* ``diameter_mm`` — shaft diameter d (mm). SOLID circular shaft only:
  J = πd⁴/32. A hollow shaft (J = π(D⁴−d⁴)/32) is not implemented.
* ``shear_modulus_gpa`` — shear modulus G (GPa); ``length_m`` — shaft
  length L (m).

Inputs
------
* ``torque_knm`` — applied torque T (kN·m), non-zero.
* ``diameter_mm`` — shaft diameter d (mm).
* ``shear_modulus_gpa`` — shear modulus G (GPa).
* ``length_m`` — shaft length L (m).
"""
from __future__ import annotations

from pydantic import BaseModel, Field, field_validator


class TorsionInput(BaseModel):
    torque_knm: float = Field(
        description="Applied torque T (kN·m) about the shaft axis, non-zero",
        ge=-1_000_000,
        le=1_000_000,
    )
    diameter_mm: float = Field(description="Shaft diameter d (mm)", gt=0, le=1_000_000)
    shear_modulus_gpa: float = Field(
        description="Shear modulus G (GPa)", gt=0, le=1000
    )
    length_m: float = Field(description="Shaft length L (m)", gt=0, le=1000)

    @field_validator("torque_knm")
    @classmethod
    def _nonzero_torque(cls, v: float) -> float:
        if v == 0:
            raise ValueError("torque T must be non-zero — an untwisted shaft has nothing to calculate")
        return v
