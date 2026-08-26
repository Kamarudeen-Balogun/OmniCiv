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

from pydantic import BaseModel, Field


class SieveReading(BaseModel):
    size_mm: float = Field(description="Sieve aperture size (mm)", gt=0, le=1000.0)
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
        description="Sand/fines boundary (BS 0.063 mm; ASTM No. 200 = 0.075 mm)",
        gt=0,
        le=0.1,
    )
    sand_gravel_boundary_mm: float = Field(
        default=2.0,
        description="Sand/gravel boundary (BS 2.0 mm; ASTM No. 4 = 4.75 mm)",
        gt=0,
        le=10.0,
    )
