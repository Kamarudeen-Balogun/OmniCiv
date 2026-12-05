"""Input schema for `geotech.direct_shear` — direct shear box test
(BS 1377-7 / ASTM D3080).

The test is entered as **raw bench readings** — what the apparatus actually
records, not values already reduced to stresses by hand. A soil is sheared in a
split box of known size under a series of normal loads; for each specimen the
bench records:

  * the applied **normal load** ``N`` on the specimen (from the loading yoke), and
  * the **proving-ring reading** ``R`` at failure (the peak dial deflection),

together with the (constant) shear-box side length and the proving-ring
calibration. From these the engine derives, showing every step:

    shear-box area   A = L²                       (square box)
    normal stress    σₙ = N / A                    (load over area)
    shear force      F  = R · C                    (ring reading × calibration)
    shear stress     τ  = F / A                    (force over area)

then fits the Mohr–Coulomb failure envelope τ = c + σₙ·tan φ (a straight line,
least squares) to the derived (σₙ, τ) points, recovering the effective friction
angle ``φ`` (from the slope) and the cohesion intercept ``c``.

The operator supplies loads in N, the ring calibration in N per division, and
the box side in mm; the engine converts N/mm² to kPa. At least two specimens are
needed to define a line; three or more let the fit expose scatter.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class ShearSpecimen(BaseModel):
    normal_load: float = Field(description="Applied normal load N on the specimen (N)", gt=0, le=1_000_000_000)
    shear_ring_reading: float = Field(
        description="Proving-ring reading at failure, R (divisions)", gt=0, le=1_000_000
    )


class DirectShearInput(BaseModel):
    box_side: float = Field(
        default=60.0,
        description="Internal side length of the square shear box, L (mm) — 60 for the standard box, 100 for the large box. In the unit given by box_side_unit (default mm); at most 1000 mm in either unit",
        gt=0,
        le=1_000_000,
    )
    box_side_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit box_side is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    proving_ring: float = Field(
        description="Proving-ring calibration, C (N per division) — converts the dial reading to shear force",
        gt=0,
        le=100_000,
    )
    normal_load_unit: Literal["N", "kN"] = Field(
        default="N",
        description="H13 — the unit each specimen's normal_load is given in: 'N' (default) or 'kN' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    specimens: list[ShearSpecimen] = Field(
        min_length=2,
        description="Sheared specimens (normal load N, peak proving-ring reading R); ≥2 to fit the envelope, ≥3 recommended",
    )

    @model_validator(mode="after")
    def _h13_caps(self) -> "DirectShearInput":
        # H13 — caps are on the canonical values: box side at most 1000 mm,
        # normal load at most 1,000,000 N.
        box_mm = self.box_side * 1000.0 if self.box_side_unit == "m" else self.box_side
        if box_mm > 1000:
            raise ValueError("the shear-box side is at most 1000 mm (1 m)")
        for i, sp in enumerate(self.specimens):
            load_n = sp.normal_load * 1000.0 if self.normal_load_unit == "kN" else sp.normal_load
            if load_n > 1_000_000:
                raise ValueError(f"specimen {i + 1}: the normal load is at most 1,000,000 N (1000 kN)")
        return self
