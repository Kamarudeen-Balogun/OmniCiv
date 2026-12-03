"""Input schema for `geotech.permeability` — hydraulic conductivity (k) of a
soil from a laboratory permeability test, or the Hazen estimate from the
grading curve.

Scope (v0.1.0)
--------------
Three modes, one module — the inputs are exactly what a laboratory sheet
states:

* ``constant_head`` — constant-head test (BS 1377-5 / ASTM D2434):
  the volume ``V`` of water collected in time ``t`` through a specimen
  of length ``L`` and cross-sectional area ``A`` under a constant head
  difference ``h``: ``k = V·L / (A·h·t)``.
* ``falling_head`` — falling-head test (BS 1377-5 / ASTM D5084): the
  head in a standpipe of area ``a`` falls from ``h1`` to ``h2`` in time
  ``t`` through a specimen of length ``L`` and area ``A``:
  ``k = (a·L / (A·t)) · ln(h1/h2)``.
* ``hazen`` — Hazen's estimate ``k ≈ C·D10²`` (k in cm/s, D10 in cm),
  with ``C`` defaulting to 100. This is an ESTIMATE, labelled as such:
  it applies only to clean, fairly uniform sands, with D10 in the
  range 0.1–3.0 mm. Outside that range the estimate is refused
  (anomaly), not extrapolated.

The headline result is ``k`` in m/s (with the cm/s value alongside);
a typical-material band is reported as indicative guidance, not a
classification. ``BS`` is the default standard (BS 1377-5); ``ASTM``
is ASTM D2434 (constant head) / ASTM D5084 (falling head).
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class PermeabilityInput(BaseModel):
    mode: Literal["constant_head", "falling_head", "hazen"] = Field(
        default="constant_head",
        description="constant_head = k from a constant-head test (volume collected over time under a steady head); falling_head = k from a falling-head test (standpipe head falling h1 → h2); hazen = Hazen estimate k ≈ C·D10² from the grading curve (clean sands only, estimate, not a test)",
    )
    standard: Literal["BS", "ASTM"] = Field(
        default="BS",
        description="Test standard: BS = BS 1377-5; ASTM = ASTM D2434 (constant head) / ASTM D5084 (falling head)",
    )

    # ── Specimen (constant-head and falling-head) ───────────────────────────
    length_mm: Optional[float] = Field(
        default=None, description="Specimen length L (mm) — constant-head and falling-head modes", gt=0, le=10000
    )
    area_mm2: Optional[float] = Field(
        default=None, description="Specimen cross-sectional area A (mm²) — constant-head and falling-head modes", gt=0, le=10000000
    )
    time_s: Optional[float] = Field(
        default=None, description="Elapsed time t (s) — constant-head and falling-head modes", gt=0, le=100000000
    )

    # ── Constant-head ───────────────────────────────────────────────────────
    volume_cm3: Optional[float] = Field(
        default=None, description="Volume of water collected V (cm³) in time t — constant-head mode only", gt=0, le=100000000
    )
    head_mm: Optional[float] = Field(
        default=None, description="Constant head difference h across the specimen (mm) — constant-head mode only", gt=0, le=100000
    )

    # ── Falling-head ────────────────────────────────────────────────────────
    standpipe_area_mm2: Optional[float] = Field(
        default=None, description="Standpipe (burette) cross-sectional area a (mm²) — falling-head mode only", gt=0, le=10000000
    )
    h1_mm: Optional[float] = Field(
        default=None, description="Standpipe head at the start of the timing h1 (mm) — falling-head mode only", gt=0, le=100000
    )
    h2_mm: Optional[float] = Field(
        default=None, description="Standpipe head at the end of the timing h2 (mm) — falling-head mode only", gt=0, le=100000
    )

    # ── Hazen estimate ──────────────────────────────────────────────────────
    d10_mm: Optional[float] = Field(
        default=None, description="Effective grain size D10 (mm) from the grading curve — hazen mode only; valid 0.1–3.0 mm, clean sands only", gt=0, le=100
    )
    hazen_c: float = Field(
        default=100.0, description="Hazen coefficient C (k in cm/s, D10 in cm; usual value 100) — hazen mode only", gt=0, le=1000
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "PermeabilityInput":
        if self.mode == "constant_head":
            for name in ("length_mm", "area_mm2", "time_s", "volume_cm3", "head_mm"):
                if getattr(self, name) is None:
                    raise ValueError(f"constant-head mode requires {name}")
        elif self.mode == "falling_head":
            for name in ("length_mm", "area_mm2", "time_s", "standpipe_area_mm2", "h1_mm", "h2_mm"):
                if getattr(self, name) is None:
                    raise ValueError(f"falling-head mode requires {name}")
            if self.h2_mm >= self.h1_mm:  # type: ignore[operator]
                raise ValueError("falling-head mode requires the head to fall (h2 < h1)")
        else:  # hazen
            if self.d10_mm is None:
                raise ValueError("hazen mode requires the effective grain size D10 (mm)")
        return self
