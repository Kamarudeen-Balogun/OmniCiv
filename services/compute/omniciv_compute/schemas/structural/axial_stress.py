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

from pydantic import BaseModel, Field, field_validator, model_validator

from omniciv_compute.schemas.shared_derivations import SectionGeometry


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
    area_mm2: float | None = Field(
        default=None, description="Cross-sectional area A (mm²). Give this OR section, not both", gt=0, le=1_000_000
    )
    section: SectionGeometry | None = Field(
        default=None, description="H12 — derive A from the section dimensions instead (rectangle b×h or circle d, the form exams give). Give this OR area_mm2, not both"
    )

    @model_validator(mode="after")
    def _area_or_section(self) -> "AxialStressInput":
        if (self.area_mm2 is None) == (self.section is None):
            raise ValueError("give the cross-sectional area area_mm2 OR derive it from the section dimensions (section), not both and not neither")
        if self.section is not None:
            if self.section.shape == "rectangle" and (self.section.b_mm is None or self.section.h_mm is None):
                raise ValueError("a rectangular section needs b_mm and h_mm")
            if self.section.shape == "circle" and self.section.d_mm is None:
                raise ValueError("a circular section needs d_mm")
        return self
    modulus_gpa: float = Field(
        description="Modulus of elasticity E (GPa)", gt=0, le=1000
    )
    length_m: float = Field(description="Bar length L (m)", gt=0, le=1000)
    yield_mpa: float = Field(
        description="Yield strength f_y (MPa) — the elastic limit Hooke's law is checked against",
        gt=0,
        le=10_000,
    )
