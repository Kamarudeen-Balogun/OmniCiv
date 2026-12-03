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

from pydantic import BaseModel, Field


class PileGroupInput(BaseModel):
    rows: int = Field(description="Piles along one side of the grid", ge=1, le=100)
    cols: int = Field(description="Piles along the other side of the grid", ge=1, le=100)
    spacing: float = Field(description="Centre-to-centre pile spacing s (m)", gt=0, le=100)
    diameter: float = Field(description="Pile diameter D (m)", gt=0, le=10)
    length: float = Field(description="Pile length L (m)", gt=0, le=200)
    single_capacity: float = Field(description="Ultimate capacity Q_u of one pile (kN) — given from the single-pile calculation", gt=0, le=1e9)
    shaft_friction: float = Field(description="Unit shaft friction f_s (kPa) — given from the single-pile soil", ge=0, le=1e6)
    base_pressure: float = Field(description="End-bearing pressure q_b (kPa) — given from the single-pile soil", ge=0, le=1e6)
