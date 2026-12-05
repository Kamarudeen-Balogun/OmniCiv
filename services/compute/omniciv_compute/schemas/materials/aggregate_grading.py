"""Input schema for `mat.aggregate_grading` — sieve analysis of an aggregate
sample (ASTM C136 / BS EN 933-1).

A dry aggregate sample is shaken through a nested stack of sieves of
decreasing aperture; the mass retained on each sieve (and in the pan below
the finest sieve) is weighed. From those masses the percentage passing each
aperture is computed, the grading curve is drawn, and the fineness modulus
is formed:

    total dry mass:      M = Σ mᵢ + m_pan
    percent passing:     Pⱼ = 100·(M − Σ_{i≤j} mᵢ) / M   (cumulative from the top)
    fineness modulus:    FM = Σ Cᵢ / 100,  Cᵢ = cumulative % retained on
                         each sieve of the standard FM series

The FM series is the doubling series 150 µm, 300 µm, 600 µm, 1.18 mm,
2.36 mm, 4.75 mm, 9.5 mm, 19.0 mm, 37.5 mm, 75 mm (and larger, doubling) —
the series named by ASTM C136 / CRD-C 104-80. Only sieves of that series
count towards FM; any other sieve in the stack is still real data for the
grading curve, but it is not part of the FM sum. A sieve within 2% of a
standard FM size (e.g. 38.1 mm for 37.5 mm) counts as that size.

The grading envelope is a USER-SUPPLIED input: the specified minimum and
maximum percent passing at each sieve, taken from the job specification
(or from a grading table the user quotes, e.g. BS 882 / ASTM C33 limits).
This module does not carry any standard's grading table inside it — a
table that cannot be verified here must not be baked in as if it were the
standard. Envelope entries name a sieve aperture; an entry for an aperture
that is not in the stack is ignored (and said so), never interpolated.

For a FINE aggregate the FM is also checked against the ASTM C33 window
2.3–3.1. For a coarse aggregate no FM window is asserted — supply
``fm_min`` / ``fm_max`` to check one.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class AggregateSieveReading(BaseModel):
    size_mm: float = Field(description="Sieve aperture size — in the unit given by sieve_unit (default mm)", gt=0, le=1_000_000.0)
    mass_retained_g: float = Field(description="Dry mass retained on this sieve (g)", ge=0)


class EnvelopeBand(BaseModel):
    size_mm: float = Field(description="Sieve aperture this band applies to — in the unit given by sieve_unit (default mm)", gt=0, le=1_000_000.0)
    min_passing_pct: float = Field(description="Specified minimum percent passing at this sieve (%)", ge=0, le=100)
    max_passing_pct: float = Field(description="Specified maximum percent passing at this sieve (%)", ge=0, le=100)


class AggregateGradingInput(BaseModel):
    sieve_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit the sieve apertures (sieves and envelope) are given in: 'mm' (default) or 'm'. Converted explicitly in the steps, never silently assumed",
    )
    aggregate_type: str = Field(
        default="fine",
        description="Aggregate type — 'fine' (sand, passes 4.75 mm) or 'coarse' (retained on 4.75 mm)",
    )
    sieves: list[AggregateSieveReading] = Field(
        min_length=2,
        description="Sieve stack readings (aperture mm, mass retained g); any order — sorted internally",
    )
    pan_mass_g: float = Field(
        default=0.0,
        description="Mass collected in the pan below the finest sieve (material finer than the finest aperture) (g)",
        ge=0,
    )
    envelope: list[EnvelopeBand] | None = Field(
        default=None,
        description=(
            "Specified grading envelope (user-supplied): minimum and maximum percent "
            "passing at each named sieve. Omit to skip the envelope check."
        ),
    )
    fm_min: float | None = Field(
        default=None,
        description="Specified minimum fineness modulus — supply to check FM against a job limit (coarse aggregate)",
        ge=0,
        le=10,
    )
    fm_max: float | None = Field(
        default=None,
        description="Specified maximum fineness modulus — supply to check FM against a job limit (coarse aggregate)",
        ge=0,
        le=10,
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "AggregateGradingInput":
        if self.aggregate_type not in ("fine", "coarse"):
            raise ValueError("aggregate_type must be 'fine' or 'coarse'")
        sizes = [s.size_mm for s in self.sieves]
        if len(set(sizes)) != len(sizes):
            raise ValueError("each sieve aperture may appear only once in the stack")
        if self.envelope is not None:
            for band in self.envelope:
                if band.min_passing_pct > band.max_passing_pct:
                    raise ValueError(
                        f"envelope band at {band.size_mm:g} mm has min passing "
                        f"({band.min_passing_pct:g}%) above max passing ({band.max_passing_pct:g}%)"
                    )
        if self.fm_min is not None and self.fm_max is not None and self.fm_min > self.fm_max:
            raise ValueError("fm_min must not exceed fm_max")
        # H13 — the aperture cap is 1000 mm in the canonical unit.
        if any((s.size_mm * 1000.0 if self.sieve_unit == "m" else s.size_mm) > 1000.0 for s in self.sieves):
            raise ValueError("each sieve aperture is at most 1000 mm (1 m)")
        if self.envelope is not None and any(
            (b.size_mm * 1000.0 if self.sieve_unit == "m" else b.size_mm) > 1000.0 for b in self.envelope
        ):
            raise ValueError("each envelope sieve aperture is at most 1000 mm (1 m)")
        return self
