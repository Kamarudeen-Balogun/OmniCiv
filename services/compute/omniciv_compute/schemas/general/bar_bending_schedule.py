"""Input schema for `general.bar_bending_schedule` — a bar bending schedule
(BBS) for reinforcement: from a bar list, the cutting length, unit weight,
weight per bar and total weight per mark, plus the schedule totals.

Scope (v0.1.0)
--------------
* Each bar row gives a mark, a diameter, the segment lengths that make up
  the bar (straight lengths and bend legs, in mm), an optional
  hook/bend allowance supplied by the user, and how many bars of that mark
  are needed. The cutting length is the sum of the segments plus the
  allowance — the module does not derive bend deductions itself.
* Unit weight uses the standard steel-bar relation w = d²/162 kg/m
  (d in mm): the mass of a 1 m bar, π/4·d²·7850 kg/m³, rounded to the
  conventional d²/162 form.
* Shape codes (e.g. BS 8666 codes such as "00" for a straight bar) are
  accepted as a label on the row and carried through the schedule
  unchanged. They are NOT validated against a shape-code table and no
  shape geometry is derived from them — the segment lengths are the
  geometry. A bar described only by its segments is a straight, cranked
  or bent bar exactly as its segments say.

What is NOT in v0.1.0 (flagged, not faked): bend deductions and hook
lengths from a shape-code table (BS 8666 bend allowances are not
reproduced here — supply the allowance per bar if the detail requires
it); lap lengths and lap positions (a lap is a detailing decision, not
a weight); bar bending to a shape code without segment lengths.
"""
from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field, model_validator


class BarRow(BaseModel):
    mark: str = Field(description="Bar mark, e.g. \"B1\" (main bars) or \"S1\" (stirrups)")
    diameter_mm: float = Field(description="Bar diameter d (mm)", gt=0, le=100)
    shape_code: Optional[str] = Field(
        default=None,
        description="Shape code label as drawn (e.g. BS 8666 \"00\" straight, \"21\" bent) — carried through unchanged, never used to derive geometry",
    )
    segments_mm: list[float] = Field(
        description="Segment lengths that make up one bar (mm) — straight length, bend legs, stirrup sides — in the order bent",
        min_length=1,
        max_length=20,
    )
    hook_allowance_mm: float = Field(
        default=0.0,
        description="Extra length per bar for hooks / bend allowance (mm), supplied by the user — 0 when the segments already include it",
        ge=0, le=10000,
    )
    count: int = Field(description="Number of bars of this mark", gt=0, le=100000)

    @model_validator(mode="after")
    def _segments_positive(self) -> "BarRow":
        if any(s <= 0 or s > 50000 for s in self.segments_mm):
            raise ValueError("every segment length must be positive and at most 50000 mm")
        return self


class BarBendingScheduleInput(BaseModel):
    bars: list[BarRow] = Field(description="Bar list — one row per mark", min_length=1, max_length=200)
    waste_pct: float = Field(
        default=0.0,
        description="Wastage / laps allowance added to the total weight (%), supplied by the user — 0 means the schedule total is the net weight",
        ge=0, le=50,
    )
