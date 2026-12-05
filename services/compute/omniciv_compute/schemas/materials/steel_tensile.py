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
        default=None, description="Bar diameter d — in the unit given by diameter_unit (default mm); round coupons only", gt=0, le=1_000_000
    )
    diameter_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit diameter_mm is given in: 'mm' (default) or 'm'. Converted explicitly in the steps, never silently assumed",
    )
    width_mm: float | None = Field(
        default=None, description="Flat width b — in the unit given by width_unit (default mm); rectangular coupons only", gt=0, le=1_000_000
    )
    width_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit width_mm is given in: 'mm' (default) or 'm'. Converted explicitly in the steps, never silently assumed",
    )
    thickness_mm: float | None = Field(
        default=None, description="Flat thickness t — in the unit given by thickness_unit (default mm); rectangular coupons only", gt=0, le=1_000_000
    )
    thickness_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit thickness_mm is given in: 'mm' (default) or 'm'. Converted explicitly in the steps, never silently assumed",
    )
    gauge_length_mm: float = Field(
        description="Original gauge length L_0 — in the unit given by gauge_length_unit (default mm); the length the elongation is measured over",
        gt=0,
        le=10_000_000,
    )
    gauge_length_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit gauge_length_mm is given in: 'mm' (default) or 'm'. Converted explicitly in the steps, never silently assumed",
    )
    yield_load_kN: float = Field(
        description="Yield load P_y — in the unit given by yield_load_unit (default kN); upper yield R_eH, or 0.2% proof load R_p0.2, as read off the test",
        gt=0,
        le=100_000_000,
    )
    yield_load_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit yield_load_kN is given in: 'kN' (default) or 'N'. Converted explicitly in the steps, never silently assumed",
    )
    max_load_kN: float = Field(
        description="Maximum load P_max carried before fracture — in the unit given by max_load_unit (default kN)", gt=0, le=100_000_000
    )
    max_load_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit max_load_kN is given in: 'kN' (default) or 'N'. Converted explicitly in the steps, never silently assumed",
    )
    final_length_mm: float = Field(
        description="Gauge length after fracture L_u — in the unit given by final_length_unit (default mm); the two broken pieces fitted back together",
        gt=0,
        le=10_000_000,
    )
    final_length_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit final_length_mm is given in: 'mm' (default) or 'm'. Converted explicitly in the steps, never silently assumed",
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
        description="Specified minimum yield strength — in the unit given by min_yield_unit (default MPa); from the product standard / job specification for the grade",
        gt=0,
        le=5_000_000,
    )
    min_yield_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit min_yield_mpa is given in: 'MPa' (default) or 'kPa'. Converted explicitly in the steps, never silently assumed",
    )
    min_ultimate_mpa: float | None = Field(
        default=None,
        description="Specified minimum ultimate tensile strength — in the unit given by min_ultimate_unit (default MPa); from the product standard / job specification for the grade",
        gt=0,
        le=5_000_000,
    )
    min_ultimate_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit min_ultimate_mpa is given in: 'MPa' (default) or 'kPa'. Converted explicitly in the steps, never silently assumed",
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
        # H13 — caps are on the canonical values (mm / kN / MPa).
        def _mm(v, u):
            return v * 1000.0 if u == "m" else v
        for val, unit, cap, name in (
            (self.diameter_mm, self.diameter_unit, 1000, "bar diameter"),
            (self.width_mm, self.width_unit, 1000, "flat width"),
            (self.thickness_mm, self.thickness_unit, 1000, "flat thickness"),
            (self.gauge_length_mm, self.gauge_length_unit, 10000, "gauge length"),
            (self.final_length_mm, self.final_length_unit, 10000, "final gauge length"),
        ):
            if val is not None and _mm(val, unit) > cap:
                raise ValueError(f"the {name} is at most {cap:g} mm ({cap / 1000:g} m)")
        for val, unit, cap, name in (
            (self.yield_load_kN, self.yield_load_unit, 100_000, "yield load"),
            (self.max_load_kN, self.max_load_unit, 100_000, "maximum load"),
        ):
            if (val / 1000.0 if unit == "N" else val) > cap:
                raise ValueError(f"the {name} is at most {cap:g} kN ({cap * 1000:g} N)")
        for val, unit, name in (
            (self.min_yield_mpa, self.min_yield_unit, "minimum yield strength"),
            (self.min_ultimate_mpa, self.min_ultimate_unit, "minimum ultimate strength"),
        ):
            if val is not None and (val / 1000.0 if unit == "kPa" else val) > 5000:
                raise ValueError(f"the {name} is at most 5000 MPa (5,000,000 kPa)")
        return self
