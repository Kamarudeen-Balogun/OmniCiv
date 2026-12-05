"""Input schema for `svy.traverse_bowditch` — closed-loop traverse adjustment by
the Bowditch (compass) rule (Ghilani, *Elementary Surveying*).

A traverse is entered as its **legs** — for each leg the whole-circle bearing
(azimuth, degrees clockwise from north) and the horizontal length — plus the
known coordinates of the start station. Nothing is reduced by hand: the engine
derives, showing every step,

    latitude / departure   ΔN_i = L_i·cos θ_i ,  ΔE_i = L_i·sin θ_i
    closing error          e_N = ΣΔN ,  e_E = ΣΔE
    linear misclosure      e   = √(e_N² + e_E²)
    relative precision     1 : (P / e)                (P = ΣL, the perimeter)
    Bowditch correction    δΔN_i = −e_N·(L_i/P) ,  δΔE_i = −e_E·(L_i/P)
    adjusted coordinates   E_i = E_{i−1} + ΔE_i' ,  N_i = N_{i−1} + ΔN_i'
    enclosed area          A = ½ |Σ (E_i·N_{i+1} − E_{i+1}·N_i)|   (coordinate method)

Bearings are whole-circle (0–360°). Lengths, coordinates and the misclosure all
share ONE length unit (m by default); the engine never mixes units. A closed
polygon traverse needs at least three legs.

Acceptance (v0.2.0): an optional project-specified minimum relative precision
``min_precision`` — the denominator X in 1:X. The engine judges the RAW closure
against it before any adjustment: when the raw precision is worse than the
project limit the adjustment is withheld, so no adjusted coordinates or area
are presented as accepted survey output. Omitting the limit does not imply
acceptance — the precision is reported and the limitation is stated. No
universal tolerance is built in; the project supplies its own limit.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator

from ...core.units import Q_


class TraverseLeg(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)

    bearing: float = Field(
        description="Whole-circle bearing (azimuth) of the leg, degrees clockwise from north (0–360)",
        ge=0,
        le=360,
    )
    length: float = Field(
        description="Horizontal length of the leg (same unit as the coordinates)",
        gt=0,
        le=1_000_000_000,
    )


class TraverseBowditchInput(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)

    legs: list[TraverseLeg] = Field(
        min_length=3,
        description="Traverse legs in survey order; at least 3 for a closed polygon",
    )
    start_e: float = Field(
        default=0.0,
        description="Easting of the start station (same unit as the leg lengths)",
    )
    start_n: float = Field(
        default=0.0,
        description="Northing of the start station (same unit as the leg lengths)",
    )
    length_unit: str = Field(
        default="m",
        max_length=8,
        description="Length-unit label for lengths, coordinates and misclosure (display only)",
    )
    lengths_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit the leg lengths and start coordinates are given in: 'm' (default) or 'mm' as the exam states them. Converted explicitly in the steps, never silently assumed; the display label length_unit is reset to 'm' when converted",
    )
    min_precision: Optional[float] = Field(
        default=None,
        description=(
            "Project-specified minimum relative precision — the denominator X in 1:X. "
            "The raw closure must achieve at least this precision (1:5000 means "
            "min_precision=5000). Omit to report the precision without an acceptance "
            "assessment; omitting it does not imply acceptance."
        ),
        gt=0,
    )
    adjust: bool = Field(
        default=True,
        description=(
            "Apply the Bowditch adjustment when the traverse is accepted. "
            "Adjustment is always withheld when the raw closure fails the "
            "project-specified minimum precision."
        ),
    )

    @model_validator(mode="after")
    def _validate_length_unit(self) -> "TraverseBowditchInput":
        try:
            Q_(1, self.length_unit).to("m")
        except Exception as exc:
            raise ValueError("length_unit must be a supported length unit") from exc
        # H13 — caps are on the canonical values (m).
        if any((leg.length / 1000.0 if self.lengths_unit == "mm" else leg.length) > 1_000_000 for leg in self.legs):
            raise ValueError("each traverse leg is at most 1,000,000 m (1,000,000,000 mm)")
        for val, name in ((self.start_e, "start easting"), (self.start_n, "start northing")):
            if abs(val / 1000.0 if self.lengths_unit == "mm" else val) > 100_000_000:
                raise ValueError(f"the {name} is at most 100,000,000 m in magnitude")
        return self
