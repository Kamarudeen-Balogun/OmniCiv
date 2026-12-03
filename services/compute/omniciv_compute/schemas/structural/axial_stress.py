"""Input schema for ``struct.axial_stress`` — axial stress, strain and
extension of a prismatic bar (Gere & Goodno, *Mechanics of Materials*).

Scope (v0.1.0)
--------------
* ``load_kn`` — axial load P (kN). Tension positive; compression (a
  negative P) is allowed — the same formulas give a compressive stress
  and a shortening — but this module does NOT check buckling: a long
  slender bar in compression buckles before it yields (see
  ``struct.column_buckling``). P = 0 is refused: an unloaded bar has
  nothing to calculate.
* ``area_mm2`` — cross-sectional area A (mm²); ``modulus_gpa`` —
  modulus of elasticity E (GPa); ``length_m`` — bar length L (m).
* ``yield_mpa`` — yield strength f_y (MPa) of the bar material. A
  REQUIRED input: the "below yield" check that makes Hooke's law valid
  needs a number to check against, and the hand example it replaces
  stated the condition without one. The golden uses 275 MPa (S275
  structural steel).

Inputs
------
* ``load_kn`` — axial load P (kN), tension positive, non-zero.
* ``area_mm2`` — cross-sectional area A (mm²).
* ``modulus_gpa`` — modulus of elasticity E (GPa).
* ``length_m`` — bar length L (m).
* ``yield_mpa`` — yield strength f_y (MPa).
"""
from __future__ import annotations

from pydantic import BaseModel, Field, field_validator


class AxialStressInput(BaseModel):
    load_kn: float = Field(
        description="Axial load P (kN) — tension positive, compression negative, non-zero",
        ge=-1_000_000,
        le=1_000_000,
    )

    @field_validator("load_kn")
    @classmethod
    def _nonzero_load(cls, v: float) -> float:
        if v == 0:
            raise ValueError("axial load P must be non-zero — an unloaded bar has nothing to calculate")
        return v
    area_mm2: float = Field(
        description="Cross-sectional area A (mm²)", gt=0, le=1_000_000
    )
    modulus_gpa: float = Field(
        description="Modulus of elasticity E (GPa)", gt=0, le=1000
    )
    length_m: float = Field(description="Bar length L (m)", gt=0, le=1000)
    yield_mpa: float = Field(
        description="Yield strength f_y (MPa) — the elastic limit Hooke's law is checked against",
        gt=0,
        le=10_000,
    )
