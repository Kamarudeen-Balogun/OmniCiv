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

from pydantic import BaseModel, Field, field_validator, model_validator

from omniciv_compute.schemas.shared_derivations import SpanLoadInput


class ShearStressInput(BaseModel):
    shear_kn: float | None = Field(
        default=None,
        description="Shear force V (kN), non-zero. Give this OR span_load, not both",
        ge=-1_000_000,
        le=1_000_000,
    )
    span_load: SpanLoadInput | None = Field(
        default=None, description="H8 — derive the shear from a uniform line load instead (w, span, support — the form exams give; effect must be 'shear'). Give this OR shear_kn, not both",
    )
    width_mm: float = Field(description="Section width b (mm)", gt=0, le=1_000_000)
    depth_mm: float = Field(description="Section depth d (mm)", gt=0, le=1_000_000)

    @field_validator("shear_kn")
    @classmethod
    def _nonzero_shear(cls, v: float | None) -> float | None:
        if v == 0:
            raise ValueError("shear force V must be non-zero — an unloaded section has no shear stress to calculate")
        return v

    @model_validator(mode="after")
    def _shear_or_span_load(self) -> "ShearStressInput":
        if (self.shear_kn is None) == (self.span_load is None):
            raise ValueError("give the shear force shear_kn OR derive it from the span load (span_load), not both and not neither")
        if self.span_load is not None and self.span_load.effect != "shear":
            raise ValueError("shear stress needs the shear effect — span_load.effect must be 'shear'")
        return self
