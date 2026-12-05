"""Input schema for `mat.concrete_strength` — concrete compressive strength
(BS EN 12390-3 / ASTM C39), with statistical acceptance to BS EN 206 / EN 1990.

The test is entered as **raw bench readings** — the maximum (failure) load each
specimen carried in the compression machine, plus the specimen geometry and the
(optional) specified strength class. Nothing is reduced to a stress by hand: the
engine derives, showing every step,

    cross-sectional area   A = d²           (cube)     or   A = πD²/4   (cylinder)
    compressive strength   f_c,i = P_i / A                  (load over area)
    mean strength          f_cm  = Σ f_c,i / n
    standard deviation     s     = √[ Σ(f_c,i − f_cm)² / (n−1) ]
    characteristic (est.)  f_ck  = f_cm − k·s               (k = 1.64 ⇒ 5% fractile)

and, when a specified characteristic strength is supplied, applies the two BS EN
206 conformity criteria (mean margin + minimum individual result).

The operator supplies loads in kN and dimensions in mm; the engine reports
strengths in MPa (1 N/mm² = 1 MPa). One specimen gives a spot strength; three or
more let the sample statistics and the conformity check mean something.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class ConcreteSpecimen(BaseModel):
    failure_load: float = Field(
        description="Maximum (failure) load P the specimen carried in the machine — in the unit given by load_unit (default kN)",
        gt=0,
        le=100_000_000,
    )


class ConcreteStrengthInput(BaseModel):
    specimen: Literal["cube_150", "cube_100", "cylinder_150x300"] = Field(
        default="cube_150",
        description=(
            "Specimen type — a 150 mm or 100 mm cube (A = d²) or a 150×300 mm "
            "cylinder (A = πD²/4). Fixes the cross-sectional area."
        ),
    )
    specimens: list[ConcreteSpecimen] = Field(
        min_length=1,
        description="Tested specimens (failure load P, kN); ≥3 recommended for meaningful sample statistics",
    )
    load_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit the specimen failure loads are given in: 'kN' (default) or 'N' as the exam states them. Converted explicitly in the steps, never silently assumed",
    )
    specified_strength_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit specified_strength is given in: 'MPa' (default) or 'kPa'. Converted explicitly in the steps, never silently assumed",
    )
    specified_strength: float | None = Field(
        default=None,
        description=(
            "Specified characteristic strength f_ck for the specimen type (MPa) — "
            "supply to run the BS EN 206 conformity check; omit to skip it. "
            "In the unit given by specified_strength_unit (default MPa)"
        ),
        ge=0,
        le=200_000,
    )
    @model_validator(mode="after")
    def _h13_caps(self) -> "ConcreteStrengthInput":
        # H13 — caps are on the canonical values (kN / MPa).
        if any(
            (sp.failure_load / 1000.0 if self.load_unit == "N" else sp.failure_load) > 100_000
            for sp in self.specimens
        ):
            raise ValueError("each specimen failure load is at most 100,000 kN (100,000,000 N)")
        if self.specified_strength is not None and (
            self.specified_strength / 1000.0 if self.specified_strength_unit == "kPa" else self.specified_strength
        ) > 200:
            raise ValueError("the specified strength is at most 200 MPa (200,000 kPa)")
        return self

    fractile_k: float = Field(
        default=1.64,
        description="Lower-fractile factor k in f_ck = f_cm − k·s (1.64 ⇒ 5% fractile of a normal distribution, EN 1990)",
        gt=0,
        le=5,
    )
