"""Input schema for `mat.concrete_mix_design` — concrete mix proportions
per cubic metre by the absolute-volume method (ACI 211.1 procedure).

Scope (v0.1.0)
--------------
* Target mean strength from the specified characteristic strength and
  the standard deviation of past results, by the ACI 318 target-mean
  equations f_cr = max(f'_c + 1.34·s, f'_c + 2.33·s − 3.45) (MPa).
* Cement content from the water content and the water–cement ratio
  (cement = water / (w/c)); the w/c ratio and the water content are
  INPUTS, chosen by the engineer from the strength/workability
  requirements — the module does not look them up from a table.
* Aggregate contents by the absolute-volume method: the volume left
  after cement, water and entrapped/entrained air is aggregate, split
  fine/coarse by the user-supplied fine-aggregate fraction of the total
  aggregate volume. Batch weights per m³ and the mix ratio by mass
  (cement : fine : coarse) are reported, with a yield check that the
  component volumes sum to 1.000 m³.

What is NOT in v0.1.0 (flagged, not faked): the w/c–strength and
water-content tables (ACI 211.1 Tables 6.3.3 / 6.3.4) — the w/c ratio,
water content, air content and fine-aggregate fraction are supplied by
the user, so no table value is reproduced from memory; the DOE / BS 8500
method (different proportioning basis) is not implemented — only the
ACI 211.1 absolute-volume procedure. Admixtures, moisture corrections
for wet aggregates and trial-mix adjustments are outside this module:
the weights are for dry aggregates at SSD-equivalent specific gravities
as supplied.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class ConcreteMixDesignInput(BaseModel):
    fck: float = Field(description="Specified characteristic (cylinder) strength f'_c — in the unit given by fck_unit (default MPa)", gt=0, le=100_000)
    fck_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit fck is given in: 'MPa' (default) or 'kPa'. Converted explicitly in the steps, never silently assumed",
    )
    std_dev: float = Field(description="Standard deviation s of past strength results — from at least 30 prior tests; without test data, run the module with a conservative s agreed with the engineer. In the unit given by std_dev_unit (default MPa)", gt=0, le=20_000)
    std_dev_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit std_dev is given in: 'MPa' (default) or 'kPa'. Converted explicitly in the steps, never silently assumed",
    )

    @model_validator(mode="after")
    def _h13_caps(self) -> "ConcreteMixDesignInput":
        # H13 — caps are on the canonical values (MPa).
        if (self.fck / 1000.0 if self.fck_unit == "kPa" else self.fck) > 100:
            raise ValueError("the characteristic strength is at most 100 MPa (100,000 kPa)")
        if (self.std_dev / 1000.0 if self.std_dev_unit == "kPa" else self.std_dev) > 20:
            raise ValueError("the standard deviation is at most 20 MPa (20,000 kPa)")
        return self
    wc_ratio: float = Field(description="Water–cement ratio w/c, chosen by the engineer for the target strength and exposure", gt=0.05, le=1.0)
    water_kg_m3: float = Field(description="Mixing water per m³ of concrete (kg/m³), chosen for the required slump and maximum aggregate size", gt=50, le=300)
    air_pct: float = Field(description="Air content (% of 1 m³) — entrapped air, or entrained air where specified", ge=0, le=10)
    sg_cement: float = Field(default=3.15, description="Specific gravity of cement", gt=1, le=5)
    sg_fine: float = Field(description="Specific gravity of the fine aggregate (SSD)", gt=1, le=4)
    sg_coarse: float = Field(description="Specific gravity of the coarse aggregate (SSD)", gt=1, le=4)
    fine_fraction: float = Field(description="Fine aggregate as a fraction of the total aggregate volume (0–1)", gt=0, lt=1)
