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

from pydantic import BaseModel, Field


class FlexuralSpecimen(BaseModel):
    failure_load: float = Field(
        description="Maximum (failure) load F the prism carried in the flexure rig (kN)",
        gt=0,
        le=100_000,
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
    span: float = Field(description="Span L between the supporting rollers (mm)", gt=0, le=10_000)
    width: float = Field(description="Specimen width b of the cross-section (mm)", gt=0, le=2_000)
    depth: float = Field(description="Specimen depth d of the cross-section (mm)", gt=0, le=2_000)
    specimens: list[FlexuralSpecimen] = Field(
        min_length=1,
        description="Tested prisms (failure load F, kN); ≥3 recommended for meaningful sample statistics",
    )
    specified_strength: float | None = Field(
        default=None,
        description=(
            "Specified minimum modulus of rupture f_r (MPa) — supply to check the "
            "characteristic estimate against it (e.g. a pavement class); omit to skip"
        ),
        ge=0,
        le=100,
    )
    fractile_k: float = Field(
        default=1.64,
        description="Lower-fractile factor k in f_rk = f_rm − k·s (1.64 ⇒ 5% fractile of a normal distribution, EN 1990)",
        gt=0,
        le=5,
    )
