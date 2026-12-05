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

from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator


class TorsionInput(BaseModel):
    torque_knm: float = Field(
        description="Applied torque T (kN·m) about the shaft axis, non-zero. In the unit given by moment_unit (default kN·m); at most 1,000,000 kN·m in either unit",
        ge=-1_000_000_000,
        le=1_000_000_000,
    )
    moment_unit: Literal["kN·m", "N·m"] = Field(
        default="kN·m",
        description="H13 — the unit torque_knm is given in: 'kN·m' (default) or 'N·m' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    diameter_mm: float = Field(description="Shaft diameter d (mm) — in the unit given by diameter_unit (default mm)", gt=0, le=1_000_000)
    diameter_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit diameter_mm is given in: 'mm' (default) or 'm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )
    shear_modulus_gpa: float = Field(
        description="Shear modulus G (GPa)", gt=0, le=1000
    )
    length_m: float = Field(description="Shaft length L (m) — in the unit given by length_unit (default m); at most 1000 m in either unit", gt=0, le=1_000_000)
    length_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit length_m is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )

    @model_validator(mode="after")
    def _canonical_caps(self) -> "TorsionInput":
        # H13 — the caps are on the canonical values.
        if abs(self.torque_knm / 1000.0 if self.moment_unit == "N·m" else self.torque_knm) > 1_000_000:
            raise ValueError("the torque is at most 1,000,000 kN·m (1,000,000,000 N·m)")
        if (self.length_m / 1000.0 if self.length_unit == "mm" else self.length_m) > 1000:
            raise ValueError("the shaft length is at most 1000 m (1,000,000 mm)")
        return self

    @field_validator("torque_knm")
    @classmethod
    def _nonzero_torque(cls, v: float) -> float:
        if v == 0:
            raise ValueError("torque T must be non-zero — an untwisted shaft has nothing to calculate")
        return v
