"""Input schema for `mat.steel_tensile` — reduction of a steel tensile test
(BS EN ISO 6892-1 / ASTM E8).

A coupon — round bar or flat — is pulled in a testing machine until it
breaks. The operator reads the yield load, the maximum load and the final
gauge length off the test, and (for the modulus) two or more load–extension
pairs from the straight, elastic part of the curve. The engine reduces
those readings to the properties the specification asks for:

    cross-section:   A = πd²/4            (round bar)
                     A = b·t              (flat / rectangular)
    yield strength:  f_y = P_y / A
    ultimate:        f_u = P_max / A
    elongation:      A%  = (L_u − L_0) / L_0 · 100
    modulus:         E = slope of σ against ε over the elastic readings
                     (least squares through the origin)

The yield load is supplied by the operator — the upper yield load R_eH,
or the 0.2% proof load R_p0.2 where the material shows no distinct yield
point — as identified under BS EN ISO 6892-1. This module does not pick a
yield point off a curve: a full load–extension curve is not an input here,
and inventing a yield from three numbers would be fabrication.

Specification minima (yield, ultimate, elongation) are USER-SUPPLIED:
they come from the product standard or the job specification for the grade
under test (e.g. the reinforcing-steel standard for the bar grade), which
this module does not carry as a table. Supply them to get a pass/fail
against the specification; omit them to report the properties only.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class ElasticReading(BaseModel):
    load_kN: float = Field(description="Load in the elastic (straight-line) part of the test (kN)", gt=0, le=100_000)
    extension_mm: float = Field(description="Extension at that load, over the gauge length (mm)", gt=0, le=1000)


class SteelTensileInput(BaseModel):
    shape: Literal["round", "rectangular"] = Field(
        default="round",
        description="Coupon shape — 'round' (bar diameter) or 'rectangular' (flat: width × thickness)",
    )
    diameter_mm: float | None = Field(
        default=None, description="Bar diameter d (mm) — round coupons only", gt=0, le=1000
    )
    width_mm: float | None = Field(
        default=None, description="Flat width b (mm) — rectangular coupons only", gt=0, le=1000
    )
    thickness_mm: float | None = Field(
        default=None, description="Flat thickness t (mm) — rectangular coupons only", gt=0, le=1000
    )
    gauge_length_mm: float = Field(
        description="Original gauge length L_0 (mm) — the length the elongation is measured over",
        gt=0,
        le=10000,
    )
    yield_load_kN: float = Field(
        description="Yield load P_y (kN) — upper yield R_eH, or 0.2% proof load R_p0.2, as read off the test",
        gt=0,
        le=100_000,
    )
    max_load_kN: float = Field(
        description="Maximum load P_max (kN) carried before fracture", gt=0, le=100_000
    )
    final_length_mm: float = Field(
        description="Gauge length after fracture L_u (mm) — the two broken pieces fitted back together",
        gt=0,
        le=10000,
    )
    elastic_readings: list[ElasticReading] | None = Field(
        default=None,
        description=(
            "Load–extension pairs from the straight elastic part of the curve "
            "(≥2 for a modulus); omit to skip the modulus"
        ),
    )
    min_yield_mpa: float | None = Field(
        default=None,
        description="Specified minimum yield strength (MPa) — from the product standard / job specification for the grade",
        gt=0,
        le=5000,
    )
    min_ultimate_mpa: float | None = Field(
        default=None,
        description="Specified minimum ultimate tensile strength (MPa) — from the product standard / job specification for the grade",
        gt=0,
        le=5000,
    )
    min_elongation_pct: float | None = Field(
        default=None,
        description="Specified minimum percentage elongation after fracture (%) — from the product standard / job specification for the grade",
        gt=0,
        le=100,
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "SteelTensileInput":
        if self.shape == "round":
            if self.diameter_mm is None:
                raise ValueError("round coupons require diameter_mm")
            if self.width_mm is not None or self.thickness_mm is not None:
                raise ValueError("round coupons take diameter_mm only — do not also supply width_mm / thickness_mm")
        else:
            if self.width_mm is None or self.thickness_mm is None:
                raise ValueError("rectangular coupons require width_mm and thickness_mm")
            if self.diameter_mm is not None:
                raise ValueError("rectangular coupons take width_mm and thickness_mm only — do not also supply diameter_mm")
        if self.elastic_readings is not None and len(self.elastic_readings) < 2:
            raise ValueError("a modulus needs at least 2 elastic readings — supply ≥2 or omit elastic_readings")
        return self
