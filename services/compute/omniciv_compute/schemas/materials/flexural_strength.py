"""Input schema for `mat.flexural_strength` — flexural strength of concrete, i.e.
the modulus of rupture of a prism in a flexure test (BS EN 12390-5 / ASTM C78 for
third-point loading, ASTM C293 for centre-point loading).

The test is entered as **raw bench readings** — the maximum (failure) load each
prism carried in the flexure rig, plus the specimen geometry and the loading
configuration. Nothing is reduced to a stress by hand: the engine derives,
showing every step,

    section modulus      Z   = b·d² / 6                       (elastic, rectangular)
    modulus of rupture   f_r = M / Z
        third-point (four-point):  M = F·L/6   ⇒  f_r =   F·L / (b·d²)
        centre-point (three-point):M = F·L/4   ⇒  f_r = 3·F·L / (2·b·d²)
    mean strength        f_rm = Σ f_r,i / n
    standard deviation   s    = √[ Σ(f_r,i − f_rm)² / (n−1) ]
    characteristic (est.)f_rk = f_rm − k·s                    (k = 1.64 ⇒ 5% fractile)

and, when a specified minimum modulus of rupture is supplied (e.g. a pavement
flexural-strength class), reports whether the characteristic estimate clears it.

The operator supplies loads in kN and dimensions in mm; the engine reports the
modulus of rupture in MPa (1 N/mm² = 1 MPa). One prism gives a spot value; three
or more let the sample statistics mean something.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class FlexuralSpecimen(BaseModel):
    failure_load: float = Field(
        description="Maximum (failure) load F the prism carried in the flexure rig — in the unit given by load_unit (default kN)",
        gt=0,
        le=100_000_000,
    )


class FlexuralStrengthInput(BaseModel):
    loading: Literal["third_point", "centre_point"] = Field(
        default="third_point",
        description=(
            "Loading configuration — third-point (four-point) loading per BS EN "
            "12390-5 / ASTM C78, where failure is within the middle third and "
            "f_r = F·L/(b·d²); or centre-point (three-point) loading per ASTM C293, "
            "where f_r = 3·F·L/(2·b·d²). Fixes the maximum-moment coefficient."
        ),
    )
    span: float = Field(description="Span L between the supporting rollers — in the unit given by span_unit (default mm)", gt=0, le=10_000_000)
    span_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit span is given in: 'mm' (default) or 'm'. Converted explicitly in the steps, never silently assumed",
    )
    width: float = Field(description="Specimen width b of the cross-section — in the unit given by width_unit (default mm)", gt=0, le=2_000_000)
    width_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit width is given in: 'mm' (default) or 'm'. Converted explicitly in the steps, never silently assumed",
    )
    depth: float = Field(description="Specimen depth d of the cross-section — in the unit given by depth_unit (default mm)", gt=0, le=2_000_000)
    depth_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit depth is given in: 'mm' (default) or 'm'. Converted explicitly in the steps, never silently assumed",
    )
    load_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit the specimen failure loads are given in: 'kN' (default) or 'N'. Converted explicitly in the steps, never silently assumed",
    )
    specified_strength_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit specified_strength is given in: 'MPa' (default) or 'kPa'. Converted explicitly in the steps, never silently assumed",
    )
    specimens: list[FlexuralSpecimen] = Field(
        min_length=1,
        description="Tested prisms (failure load F, kN); ≥3 recommended for meaningful sample statistics",
    )
    specified_strength: float | None = Field(
        default=None,
        description=(
            "Specified minimum modulus of rupture f_r — supply to check the "
            "characteristic estimate against it (e.g. a pavement class); omit to skip. "
            "In the unit given by specified_strength_unit (default MPa)"
        ),
        ge=0,
        le=100_000,
    )
    @model_validator(mode="after")
    def _h13_caps(self) -> "FlexuralStrengthInput":
        # H13 — caps are on the canonical values (mm / kN / MPa).
        if (self.span * 1000.0 if self.span_unit == "m" else self.span) > 10_000:
            raise ValueError("the span is at most 10,000 mm (10 m)")
        if (self.width * 1000.0 if self.width_unit == "m" else self.width) > 2_000:
            raise ValueError("the specimen width is at most 2,000 mm (2 m)")
        if (self.depth * 1000.0 if self.depth_unit == "m" else self.depth) > 2_000:
            raise ValueError("the specimen depth is at most 2,000 mm (2 m)")
        if any(
            (sp.failure_load / 1000.0 if self.load_unit == "N" else sp.failure_load) > 100_000
            for sp in self.specimens
        ):
            raise ValueError("each specimen failure load is at most 100,000 kN (100,000,000 N)")
        if self.specified_strength is not None and (
            self.specified_strength / 1000.0 if self.specified_strength_unit == "kPa" else self.specified_strength
        ) > 100:
            raise ValueError("the specified strength is at most 100 MPa (100,000 kPa)")
        return self

    fractile_k: float = Field(
        default=1.64,
        description="Lower-fractile factor k in f_rk = f_rm − k·s (1.64 ⇒ 5% fractile of a normal distribution, EN 1990)",
        gt=0,
        le=5,
    )
