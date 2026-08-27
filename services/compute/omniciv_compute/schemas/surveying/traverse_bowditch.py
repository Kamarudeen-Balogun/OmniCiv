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
"""
from __future__ import annotations

from pydantic import BaseModel, Field


class TraverseLeg(BaseModel):
    bearing: float = Field(
        description="Whole-circle bearing (azimuth) of the leg, degrees clockwise from north (0–360)",
        ge=0,
        le=360,
    )
    length: float = Field(
        description="Horizontal length of the leg (same unit as the coordinates)",
        gt=0,
        le=1_000_000,
    )


class TraverseBowditchInput(BaseModel):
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
