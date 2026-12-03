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

from pydantic import BaseModel, Field


class FloodFrequencyInput(BaseModel):
    mean: float = Field(
        description="Mean annual maximum flow Q̄ (m³/s)", gt=0, le=1_000_000
    )
    std_dev: float = Field(
        description="Standard deviation of the annual maxima s (m³/s)",
        gt=0,
        le=1_000_000,
    )
    return_period: float = Field(
        description="Return period T (years) — greater than 1", gt=1, le=10_000
    )
    n_years: int = Field(
        description="Length of the annual-maxima record (years) — used only for the short-record limitation",
        ge=2,
        le=10_000,
    )
