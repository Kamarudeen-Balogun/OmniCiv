"""Input schema for `geotech.particle_size` — particle-size distribution by
sieving (BS 1377-2 / ASTM D6913).

A dry soil sample is washed and shaken through a nested stack of sieves of
decreasing aperture; the mass retained on each sieve (and in the pan below the
finest sieve) is weighed. From those masses the percentage passing each aperture
is computed, the grading curve is drawn, and the characteristic sizes
D10 / D30 / D60 are read off to give the uniformity and curvature coefficients.

Masses may be entered in any consistent unit (g is conventional) — only their
ratios matter. Apertures are in millimetres.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class SieveReading(BaseModel):
    size_mm: float = Field(description="Sieve aperture size (mm)", gt=0, le=1_000_000)
    mass_retained_g: float = Field(description="Dry mass retained on this sieve", ge=0)


class ParticleSizeInput(BaseModel):
    sieves: list[SieveReading] = Field(
        min_length=3,
        description="Sieve stack readings (aperture mm, mass retained); any order — sorted internally",
    )
    pan_mass_g: float = Field(
        default=0.0,
        description="Mass collected in the pan below the finest sieve (material finer than the finest aperture)",
        ge=0,
    )
    fines_boundary_mm: float = Field(
        default=0.063,
        description="Sand/fines boundary (BS 0.063 mm; ASTM No. 200 = 0.075 mm). In the unit given by aperture_unit (default mm)",
        gt=0,
        le=100,
    )
    sand_gravel_boundary_mm: float = Field(
        default=2.0,
        description="Sand/gravel boundary (BS 2.0 mm; ASTM No. 4 = 4.75 mm). In the unit given by aperture_unit (default mm)",
        gt=0,
        le=10_000,
    )
    aperture_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit every sieve aperture and both grading boundaries are given in: 'mm' (default) or 'm' as the exam states them. Converted explicitly in the steps, never silently assumed",
    )

    @model_validator(mode="after")
    def _h13_caps(self) -> "ParticleSizeInput":
        # H13 — caps are on the canonical values (mm): apertures at most
        # 1000 mm, the fines boundary at most 0.1 mm, the sand/gravel
        # boundary at most 10 mm.
        if self.aperture_unit == "m":
            for s in self.sieves:
                if s.size_mm * 1000.0 > 1000:
                    raise ValueError("a sieve aperture is at most 1000 mm (1 m)")
            if self.fines_boundary_mm * 1000.0 > 0.1:
                raise ValueError("the sand/fines boundary is at most 0.1 mm")
            if self.sand_gravel_boundary_mm * 1000.0 > 10:
                raise ValueError("the sand/gravel boundary is at most 10 mm")
        else:
            for s in self.sieves:
                if s.size_mm > 1000:
                    raise ValueError("a sieve aperture is at most 1000 mm (1 m)")
            if self.fines_boundary_mm > 0.1:
                raise ValueError("the sand/fines boundary is at most 0.1 mm")
            if self.sand_gravel_boundary_mm > 10:
                raise ValueError("the sand/gravel boundary is at most 10 mm")
        return self
