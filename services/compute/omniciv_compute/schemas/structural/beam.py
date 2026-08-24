"""Input schema for `struct.beam_simply_supported`.

A simply-supported (pin + roller) prismatic beam under downward point loads
and/or a full-span uniformly distributed load. All quantities are unit-tagged;
positions are measured from the left support A.
"""
from __future__ import annotations

from pydantic import BaseModel, Field, model_validator


class Quantity(BaseModel):
    value: float
    unit: str  # validated against pint at compute time (e.g. "kN", "m", "kN/m")


class PointLoad(BaseModel):
    magnitude: Quantity = Field(description="Downward point load P (e.g. kN)")
    position: Quantity = Field(description="Distance a from the left support A (e.g. m)")


class BeamInput(BaseModel):
    span: Quantity = Field(description="Clear span L between the two supports")
    point_loads: list[PointLoad] = Field(
        default_factory=list, description="Downward point loads along the span"
    )
    udl: Quantity | None = Field(
        default=None,
        description="Uniformly distributed load w over the full span (e.g. kN/m)",
    )

    @model_validator(mode="after")
    def _at_least_one_load(self) -> "BeamInput":
        if not self.point_loads and self.udl is None:
            raise ValueError("Provide at least one point load or a UDL.")
        return self
