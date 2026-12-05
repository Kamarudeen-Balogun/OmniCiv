"""Input schema for ``geotech.pile_group`` — a pile group checked for
individual-pile failure against block failure (Das, *Principles of
Geotechnical Engineering*).

Scope (v0.1.0)
--------------
* ``rows`` / ``cols`` — the pile grid (rows × cols = n piles).
* ``spacing`` — centre-to-centre pile spacing s (m); ``diameter`` — pile
  diameter D (m); ``length`` — pile length L (m).
* ``single_capacity`` — ultimate capacity Q_u of ONE pile (kN), GIVEN
  from the single-pile lesson's soil — this module does NOT re-derive
  it from c_u. The same holds for ``shaft_friction`` f_s (kPa) and
  ``base_pressure`` q_b (kPa): they are the single pile's own unit
  resistances, taken as inputs, and the block is checked with them.

The block is the rectangle the outer piles enclose: each side is
``(count − 1)·s + D``, its shaft is the outer perimeter times L times
f_s, and its base is the block area times q_b. The group capacity is
the smaller of n × Q_u and the block capacity.

Left out and flagged: group efficiency (the ratio of group to
n × single-pile capacity beyond the min() check), settlement of the
group, and lateral loading — none is computed here.
"""
from __future__ import annotations

from pydantic import BaseModel, Field, model_validator

from ..shared_derivations import UpstreamResult


class PileGroupInput(BaseModel):
    rows: int = Field(description="Piles along one side of the grid", ge=1, le=100)
    cols: int = Field(description="Piles along the other side of the grid", ge=1, le=100)
    spacing: float = Field(description="Centre-to-centre pile spacing s (m)", gt=0, le=100)
    diameter: float = Field(description="Pile diameter D (m)", gt=0, le=10)
    length: float = Field(description="Pile length L (m)", gt=0, le=200)
    single_capacity: float | None = Field(default=None, description="Ultimate capacity Q_u of one pile (kN) — given from the single-pile calculation. Give this OR carry 'Qult' forward in upstream, not both", gt=0, le=1e9)
    shaft_friction: float | None = Field(default=None, description="Unit shaft friction f_s (kPa) — given from the single-pile soil. Give this OR carry 'fs' forward in upstream, not both", ge=0, le=1e6)
    base_pressure: float | None = Field(default=None, description="End-bearing pressure q_b (kPa) — given from the single-pile soil. Give this OR carry 'qb' forward in upstream, not both", ge=0, le=1e6)
    upstream: list[UpstreamResult] | None = Field(
        default=None,
        description="H6 — the single-pile values carried forward from geotech.pile_capacity: 'Qult' (kN) → single_capacity, 'fs' (kPa) → shaft_friction, 'qb' (kPa) → base_pressure. Each of the three is given directly OR carried forward, not both; unknown keys are refused",
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "PileGroupInput":
        # H6 — each of the three single-pile values comes directly or from
        # the carried-forward pile-capacity run.
        carried = {}
        if self.upstream is not None:
            for up in self.upstream:
                if up.output_key not in ("Qult", "fs", "qb"):
                    raise ValueError(f"this module can only carry forward pile-capacity 'Qult', 'fs' or 'qb' results, not '{up.output_key}'")
                if up.output_key in carried:
                    raise ValueError(f"the '{up.output_key}' result was carried forward twice — give it once")
                carried[up.output_key] = up
        for key, direct in (("Qult", self.single_capacity), ("fs", self.shaft_friction), ("qb", self.base_pressure)):
            if (direct is None) == (key not in carried):
                raise ValueError(f"give the single-pile value '{key}' directly OR carry it forward in upstream, not both and not neither")
        return self
