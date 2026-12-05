"""Input schema for `geotech.cbr` — California Bearing Ratio from a
load–penetration test (BS 1377-4 / ASTM D1883).

Scope (v0.1.0)
--------------
The laboratory CBR test drives a 50 mm plunger into a compacted
specimen and records the load at 2.5 mm and at 5.0 mm penetration.
The CBR at each penetration is the test load as a percentage of the
standard load for a standard crushed rock:

* CBR at 2.5 mm = load / 13.44 kN × 100
* CBR at 5.0 mm = load / 20.16 kN × 100

The governing value is the 2.5 mm CBR — UNLESS the 5.0 mm value is
higher, in which case the test must be repeated; if the repeat
confirms the higher 5.0 mm value, the 5.0 mm CBR governs. The module
takes ``repeat_confirmed`` (whether that repeat was done and
confirmed); a higher 5.0 mm value without a confirmed repeat is
flagged as a failed check and the run reports ``anomaly``, with the
2.5 mm value still returned and the repeat stated as the required
next step — the higher value is never silently adopted.

The design summary reports the governing CBR, an indicative subgrade
description (typical guidance, not a standard clause), and — for
CBR ≤ 10 only — the resilient modulus ``Mr = 10 × CBR`` (MPa), the
Heukelom & Klomp correlation already used by the pavement module
(``transportation.pavement_flexible``), labelled EMPIRICAL with its
stated range. Above CBR 10 the correlation is withheld, not
extrapolated.

``BS`` is the default standard (BS 1377-4); ``ASTM`` is ASTM D1883.
Loads are in kN; the optional dry density (Mg/m³) and moisture
content (%) are the specimen's compaction state, carried into the
summary for the design record.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class CbrInput(BaseModel):
    standard: Literal["BS", "ASTM"] = Field(
        default="BS",
        description="Test standard: BS = BS 1377-4; ASTM = ASTM D1883",
    )
    load_2_5: float = Field(
        description="Plunger load at 2.5 mm penetration (kN) — in the unit given by load_unit (default kN); standard load 13.2 kN (BS 1377-4) / 13.34 kN (ASTM D1883)", gt=0, le=100_000_000
    )
    load_5_0: float = Field(
        description="Plunger load at 5.0 mm penetration (kN) — in the unit given by load_unit (default kN); standard load 20.0 kN (BS 1377-4) / 20.02 kN (ASTM D1883)", gt=0, le=100_000_000
    )
    load_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit load_2_5 and load_5_0 are given in: 'kN' (default) or 'N' as the exam states them. Converted explicitly in the steps, never silently assumed",
    )
    repeat_confirmed: bool = Field(
        default=False,
        description="True when a higher 5.0 mm CBR was confirmed by repeating the test — only then may the 5.0 mm value govern",
    )
    dry_density: Optional[float] = Field(
        default=None,
        description="Dry density of the compacted specimen (Mg/m³) — optional, carried into the design summary",
        gt=0, le=10,
    )
    moisture_content: Optional[float] = Field(
        default=None,
        description="Moisture content of the compacted specimen (%) — optional, carried into the design summary",
        gt=0, le=100,
    )

    @model_validator(mode="after")
    def _h13_caps(self) -> "CbrInput":
        # H13 — the plunger-load cap is 100,000 kN in the canonical unit.
        for name in ("load_2_5", "load_5_0"):
            v = getattr(self, name)
            canon = v / 1000.0 if self.load_unit == "N" else v
            if canon > 100_000:
                raise ValueError(f"{name} is at most 100,000 kN (100,000,000 N)")
        return self
