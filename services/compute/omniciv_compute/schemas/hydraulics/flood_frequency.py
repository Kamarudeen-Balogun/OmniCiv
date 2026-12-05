"""Input schema for ``hyd.flood_frequency`` — design flood from a record
of annual maxima by the Gumbel distribution, fitted by the method of
moments (Chow, Maidment & Mays, *Applied Hydrology*).

Scope (v0.1.0)
--------------
* ``mean`` — mean annual maximum flow Q̄ (m³/s); ``std_dev`` — its
  standard deviation s (m³/s). The Gumbel parameters come from these
  two numbers alone:

      β = s · √6 / π            (scale)
      u = Q̄ − 0.5772 · β        (location; 0.5772 is the
                                Euler–Mascheroni constant)
* ``return_period`` — return period T (years). The reduced variate is
  y_T = −ln(−ln(1 − 1/T)), and the T-year flood is Q_T = u + β·y_T.
  A return period is a probability, not a schedule: a 100-year flood
  has a 1% chance of being equalled or exceeded in any single year.
* ``n_years`` — length of the annual-maxima record (years). It is used
  only for the short-record limitation: extrapolating a short record
  (under 30 years) to a long return period is an extrapolation, and
  its uncertainty is large. It is a limitation, not a failure.
* Log-Pearson III is NOT in this module — flagged and left out.

Inputs
------
* ``mean`` — mean annual maximum flow (m³/s).
* ``std_dev`` — standard deviation of the annual maxima (m³/s).
* ``return_period`` — return period T (years), greater than 1.
* ``n_years`` — length of the record (years), for the short-record
  limitation only.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class FloodFrequencyInput(BaseModel):
    mean: float = Field(
        description="Mean annual maximum flow Q̄ — in the unit given by mean_unit (default m³/s); at most 1,000,000 m³/s in either unit",
        gt=0, le=1_000_000_000,
    )
    mean_unit: Literal["m3/s", "L/s"] = Field(
        default="m3/s",
        description="H13 — the unit mean is given in: 'm3/s' (default) or 'L/s' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    std_dev: float = Field(
        description="Standard deviation of the annual maxima s — in the unit given by std_dev_unit (default m³/s); at most 1,000,000 m³/s in either unit",
        gt=0,
        le=1_000_000_000,
    )
    std_dev_unit: Literal["m3/s", "L/s"] = Field(
        default="m3/s",
        description="H13 — the unit std_dev is given in: 'm3/s' (default) or 'L/s' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    return_period: float = Field(
        description="Return period T (years) — greater than 1", gt=1, le=10_000
    )
    n_years: int = Field(
        description="Length of the annual-maxima record (years) — used only for the short-record limitation",
        ge=2,
        le=10_000,
    )

    @model_validator(mode="after")
    def _flow_caps(self) -> "FloodFrequencyInput":
        # H13 — the flow caps are 1,000,000 m³/s in the canonical unit.
        mean_si = self.mean / 1000.0 if self.mean_unit == "L/s" else self.mean
        if mean_si > 1_000_000:
            raise ValueError("the mean annual maximum is at most 1,000,000 m³/s")
        sd_si = self.std_dev / 1000.0 if self.std_dev_unit == "L/s" else self.std_dev
        if sd_si > 1_000_000:
            raise ValueError("the standard deviation is at most 1,000,000 m³/s")
        return self
