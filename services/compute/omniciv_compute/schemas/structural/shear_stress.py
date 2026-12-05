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

from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from omniciv_compute.schemas.shared_derivations import SpanLoadInput


class ShearStressInput(BaseModel):
    shear_kn: float | None = Field(
        default=None,
        description="Shear force V (kN), non-zero. Give this OR span_load, not both. In the unit given by force_unit (default kN); at most 1,000,000 kN in either unit",
        ge=-1_000_000_000,
        le=1_000_000_000,
    )
    force_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit shear_kn is given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed. Applies to the direct shear only, not to span_load",
    )
    span_load: SpanLoadInput | None = Field(
        default=None, description="H8 — derive the shear from a uniform line load instead (w, span, support — the form exams give; effect must be 'shear'). Give this OR shear_kn, not both",
    )
    width_mm: float = Field(description="Section width b (mm) — in the unit given by length_unit (default mm)", gt=0, le=1_000_000)
    depth_mm: float = Field(description="Section depth d (mm) — in the unit given by length_unit (default mm)", gt=0, le=1_000_000)
    length_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit width_mm and depth_mm are given in: 'mm' (default) or 'm' as the exam drawing states them. Converted explicitly in the steps, never silently assumed",
    )

    @field_validator("shear_kn")
    @classmethod
    def _nonzero_shear(cls, v: float | None) -> float | None:
        if v == 0:
            raise ValueError("shear force V must be non-zero — an unloaded section has no shear stress to calculate")
        return v

    @model_validator(mode="after")
    def _shear_or_span_load(self) -> "ShearStressInput":
        # H13 — the shear cap is on the canonical kN value.
        if self.shear_kn is not None and abs(self.shear_kn / 1000.0 if self.force_unit == "N" else self.shear_kn) > 1_000_000:
            raise ValueError("the shear force is at most 1,000,000 kN (1,000,000,000 N)")
        if (self.shear_kn is None) == (self.span_load is None):
            raise ValueError("give the shear force shear_kn OR derive it from the span load (span_load), not both and not neither")
        if self.span_load is not None and self.span_load.effect != "shear":
            raise ValueError("shear stress needs the shear effect — span_load.effect must be 'shear'")
        return self
