"""Input schema for `geotech.compaction` — Proctor compaction test
(BS 1377-4 / ASTM D698 Standard, ASTM D1557 Modified).

The test is entered as **raw laboratory weighings** — the operator supplies what
the balance reads, not values already reduced by hand. Each compaction point
records:

  * the mass of the mould + compacted wet soil, and
  * the moisture-tin weighings (empty tin, tin + wet soil, tin + oven-dry soil),

together with the (constant) empty-mould mass and the mould's internal volume.
From these the engine derives, showing every step:

    bulk (wet) density  ρ  = (m₂ − m₁) / V
    water content       w  = (m_tw − m_td) / (m_td − m_c) × 100
    dry density         ρd = ρ / (1 + w/100)

then fits the compaction curve ρd(w) and reports the maximum dry density (MDD)
at the optimum moisture content (OMC). The zero-air-voids line needs the
particle specific gravity Gs.

Masses are in grams and the mould volume in cm³ (so ρ = mass/volume comes out in
g/cm³ = Mg/m³ directly). Densities are in Mg/m³ (numerically equal to g/cm³ and
t/m³).
"""
from __future__ import annotations

from pydantic import BaseModel, Field, model_validator


class CompactionTrial(BaseModel):
    """One compaction point, as the four numbers a lab bench actually records."""

    mould_soil_mass: float = Field(
        description="Mass of the mould + compacted wet soil, m₂ (g)", gt=0
    )
    tin_mass: float = Field(description="Mass of the empty moisture tin, m_c (g)", ge=0)
    tin_wet_mass: float = Field(description="Mass of the tin + wet soil, m_tw (g)", gt=0)
    tin_dry_mass: float = Field(description="Mass of the tin + oven-dry soil, m_td (g)", gt=0)

    @model_validator(mode="after")
    def _ordering(self) -> "CompactionTrial":
        # The tin weighings must be physically ordered: empty < dry < wet (drying
        # can only remove water, and there must be some dry soil to weigh).
        if self.tin_dry_mass <= self.tin_mass:
            raise ValueError(
                f"tin + dry soil ({self.tin_dry_mass} g) must exceed the empty tin "
                f"({self.tin_mass} g) — the dry-soil mass must be positive"
            )
        if self.tin_wet_mass < self.tin_dry_mass:
            raise ValueError(
                f"tin + wet soil ({self.tin_wet_mass} g) cannot be less than tin + dry "
                f"soil ({self.tin_dry_mass} g) — oven-drying only removes water"
            )
        return self


class CompactionInput(BaseModel):
    mould_mass: float = Field(description="Mass of the empty compaction mould, m₁ (g)", ge=0)
    mould_volume: float = Field(
        default=1000.0,
        description="Internal volume of the mould, V (cm³) — 1000 for the 1 L mould, 2305 for CBR",
        gt=0,
    )
    trials: list[CompactionTrial] = Field(
        min_length=3,
        description="Compaction points as raw weighings; ≥3 to fit the curve, ≥4 recommended",
    )
    specific_gravity: float = Field(
        default=2.65,
        description="Particle specific gravity Gs of the soil solids — sets the zero-air-voids line",
        gt=1.0,
        le=4.0,
    )
    water_density: float = Field(
        default=1.0,
        description="Density of water ρw (Mg/m³) at the test temperature",
        gt=0.9,
        le=1.0,
    )

    @model_validator(mode="after")
    def _mould_soil_exceeds_mould(self) -> "CompactionInput":
        for i, t in enumerate(self.trials, start=1):
            if t.mould_soil_mass <= self.mould_mass:
                raise ValueError(
                    f"trial {i}: mould + soil ({t.mould_soil_mass} g) must exceed the empty "
                    f"mould ({self.mould_mass} g) — the compacted-soil mass must be positive"
                )
        return self
