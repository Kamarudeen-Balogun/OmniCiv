"""Input schema for `mat.slump` — consistence class of fresh concrete from
the slump test (BS EN 12350-2 test, BS EN 206 classes).

The slump test produces a single measurement: the drop, in millimetres, of
a cone of fresh concrete after the mould is lifted (BS EN 12350-2). This
module does the honest computation that measurement supports — it reports
the result the way the standard reports it and maps it to the consistence
class the standard defines:

    reported slump:  the measured slump rounded to the nearest 10 mm
                     (BS EN 12350-2 reporting)
    consistence:     S1 10–40 mm, S2 50–90 mm, S3 100–150 mm,
                     S4 160–210 mm, S5 ≥ 220 mm   (BS EN 206)

A slump below 10 mm (reported 0 mm) falls below the S1 range — BS EN 206
assigns it no class, and this module says so rather than forcing it into
S1. A shear or collapse slump is not a true slump: the cone shears or
collapses instead of subsiding evenly, the measurement does not represent
the mix, and the test is repeated on a fresh sample — so no class is
assigned for those types at all.

A specified class may be supplied (the class the mix was ordered to);
the module then checks the measured slump against that class's range.
No workability verdict beyond the class is invented: the class IS the
verdict the standard gives, and the descriptive words attached to each
class (stiff → flowing) are plain-language descriptions of the range,
not a second measurement.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class SlumpInput(BaseModel):
    slump_mm: float = Field(
        description="Measured slump — the drop of the concrete cone after the mould is lifted; in the unit given by slump_unit (default mm)",
        ge=0,
        le=300_000,
    )
    slump_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit slump_mm is given in: 'mm' (default) or 'm'. Converted explicitly in the steps, never silently assumed",
    )

    @model_validator(mode="after")
    def _h13_cap(self) -> "SlumpInput":
        # H13 — the cap is 300 mm in the canonical unit.
        if (self.slump_mm * 1000.0 if self.slump_unit == "m" else self.slump_mm) > 300:
            raise ValueError("the slump is at most 300 mm (0.3 m)")
        return self
    slump_type: Literal["true", "shear", "collapse"] = Field(
        default="true",
        description=(
            "Slump type as observed — 'true' (even subsidence), 'shear' (part of "
            "the cone shears away) or 'collapse' (the cone collapses completely)"
        ),
    )
    specified_class: Literal["S1", "S2", "S3", "S4", "S5"] | None = Field(
        default=None,
        description="Specified consistence class the mix was ordered to — supply to check the measured slump against it",
    )
