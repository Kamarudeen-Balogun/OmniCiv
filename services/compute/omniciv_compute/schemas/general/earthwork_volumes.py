"""Input schema for `general.earthwork_volumes` — cut and fill volumes
between cross-sections by the average-end-area and prismoidal rules.

Scope (v0.1.0)
--------------
* One or more consecutive segments. Each segment gives the spacing
  between two cross-sections and the cut and fill areas at each end.
  The average-end-area volume is L·(A1 + A2)/2; the prismoidal volume
  is L/6·(A1 + 4·Am + A2), where Am is the mid-section area supplied
  for that segment.
* Cut and fill are kept separate throughout: cut volume, fill volume
  and the net (cut − fill, positive = net cut) are reported for each
  rule. A segment with no mid-section areas contributes to the
  end-area totals only, and the prismoidal totals are flagged as
  partial for that run.
* No mass-haul distance, no shrinkage/bulking factor and no
  borrow/waste costing: those need haul distances and material factors
  the sections alone do not carry, so they are outside this module
  (flagged, not faked).
"""
from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field, model_validator


class EarthworkSegment(BaseModel):
    length_m: float = Field(description="Distance between the two cross-sections (m)", gt=0, le=100000)
    area1_cut_m2: float = Field(description="Cut area at the first section (m²)", ge=0, le=1000000)
    area2_cut_m2: float = Field(description="Cut area at the second section (m²)", ge=0, le=1000000)
    area_mid_cut_m2: Optional[float] = Field(
        default=None, description="Cut area at the mid-section (m²) — required for the prismoidal volume of this segment", ge=0, le=1000000,
    )
    area1_fill_m2: float = Field(default=0.0, description="Fill area at the first section (m²)", ge=0, le=1000000)
    area2_fill_m2: float = Field(default=0.0, description="Fill area at the second section (m²)", ge=0, le=1000000)
    area_mid_fill_m2: Optional[float] = Field(
        default=None, description="Fill area at the mid-section (m²) — required for the prismoidal volume of this segment", ge=0, le=1000000,
    )

    @model_validator(mode="after")
    def _mid_consistent(self) -> "EarthworkSegment":
        cut_mid = self.area_mid_cut_m2 is not None
        fill_mid = self.area_mid_fill_m2 is not None
        if (self.area1_cut_m2 > 0 or self.area2_cut_m2 > 0) and not cut_mid:
            # Prismoidal cut is simply unavailable for this segment; the
            # module flags it rather than rejecting the run.
            pass
        if cut_mid != fill_mid and (self.area1_fill_m2 > 0 or self.area2_fill_m2 > 0):
            raise ValueError("supply mid-section areas for both cut and fill, or for neither")
        return self


class EarthworkVolumesInput(BaseModel):
    segments: list[EarthworkSegment] = Field(description="Consecutive segments between cross-sections, in chainage order", min_length=1, max_length=500)
