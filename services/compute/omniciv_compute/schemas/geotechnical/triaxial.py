"""Input schema for `geotech.triaxial`.

A consolidated set of triaxial tests, each giving the cell (confining) pressure
and the major principal stress at failure. All quantities are unit-tagged.
"""
from __future__ import annotations

from pydantic import BaseModel, Field


class Quantity(BaseModel):
    value: float
    unit: str  # validated against pint at compute time (e.g. "kPa")


class TriaxialTest(BaseModel):
    sigma3: Quantity = Field(description="Cell / confining pressure σ₃")
    sigma1_failure: Quantity = Field(description="Major principal stress at failure σ₁")


class TriaxialInput(BaseModel):
    tests: list[TriaxialTest] = Field(
        min_length=2,
        description="At least two tests are required to fit a failure envelope.",
    )
    drained: bool = Field(default=True, description="Drained (effective-stress) test?")
