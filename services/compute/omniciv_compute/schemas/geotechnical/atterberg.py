"""Input schema for `geotech.atterberg` — Atterberg limits (BS 1377-2 / ASTM D4318).

Consistency limits of a fine-grained soil, entered as **raw laboratory
weighings** — the operator supplies what the balance reads, not water contents
already reduced by hand. Every moisture determination is the three masses a
bench actually records (empty tin, tin + wet soil, tin + oven-dry soil); the
engine derives the water content itself:

    water content:  w = (m_tw − m_td) / (m_td − m_c) × 100

* **Liquid-limit trials** — the Casagrande cup: each trial records the number of
  blows ``N`` to close the groove and one moisture determination. The liquid
  limit is the water content at ``N = 25`` read off the flow line.
* **Plastic-limit trials** — the thread-rolling test: each trial is one moisture
  determination on a 3 mm thread that just crumbles. The plastic limit is their
  mean.
* **Natural water content** (optional) — one moisture determination on the
  in-situ soil; enables the liquidity index.

Masses are in grams; water contents come out as percentages.
"""
from __future__ import annotations

from pydantic import BaseModel, Field, model_validator


class MoistureSpecimen(BaseModel):
    """One water-content determination, as the three numbers a bench records."""

    tin_mass: float = Field(description="Mass of the empty moisture tin, m_c (g)", ge=0)
    tin_wet_mass: float = Field(description="Mass of the tin + wet soil, m_tw (g)", gt=0)
    tin_dry_mass: float = Field(description="Mass of the tin + oven-dry soil, m_td (g)", gt=0)

    @model_validator(mode="after")
    def _ordering(self) -> "MoistureSpecimen":
        # Physically ordered: empty < dry < wet (drying only removes water, and
        # there must be some dry soil to weigh).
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

    @property
    def water_content(self) -> float:
        """Gravimetric water content w (%) derived from the three weighings."""
        return (self.tin_wet_mass - self.tin_dry_mass) / (self.tin_dry_mass - self.tin_mass) * 100.0


class LiquidLimitTrial(MoistureSpecimen):
    """A Casagrande-cup point: blow count plus its moisture determination."""

    blows: int = Field(description="Number of blows N to close the groove (Casagrande cup)", ge=1, le=200)


class AtterbergInput(BaseModel):
    liquid_limit_trials: list[LiquidLimitTrial] = Field(
        min_length=2,
        description="Casagrande-cup trials (blows N + raw tin weighings); ≥2 to fit the flow line",
    )
    plastic_limit_trials: list[MoistureSpecimen] = Field(
        min_length=1,
        description="Plastic-limit trials as raw tin weighings, one per thread-rolling determination",
    )
    natural_water_specimen: MoistureSpecimen | None = Field(
        default=None,
        description="In-situ moisture determination (raw tin weighings), optional — enables the liquidity index",
    )
