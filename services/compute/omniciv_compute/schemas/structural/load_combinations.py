"""Input schema for `struct.load_combinations` — combine characteristic
load-case effects into code design combinations (load-linking).

Each load case is one characteristic effect: the same effect (e.g. the bending
moment at midspan, the axial force in a column) from a separate analysis run —
a dead-load run, an imposed-load run, a wind run — all in the same unit. The
module combines them per code; it does not analyse a structure itself.

* **code** — ``EC0`` (EN 1990 §6.4.3.2, Eq. 6.10 only), ``ASCE7``
  (ASCE/SEI 7-16 §2.3 LRFD and §2.4 ASD) or ``BS8110`` (BS 8110-1:1997
  Table 2.1, §2.4.3.1 — ULS combinations 1–3 with γ_f, SLS unfactored).
* **imposed_category** — EC0 only: the EN 1990 Table A1.1 category of the
  imposed load, fixing its ψ₀/ψ₁/ψ₂ combination factors.
* **cases** — 1..12 load cases, each with a type and a characteristic value.
  All values must share one effect and one unit, so they are directly
  additive; a negative value (e.g. wind uplift) is allowed and is carried
  through the combinations with its sign.
"""
from __future__ import annotations

import math
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

CaseType = Literal["dead", "imposed", "wind", "snow", "roof_live", "rain", "seismic"]


class LoadCase(BaseModel):
    name: str = Field(
        description="Load-case name, e.g. 'Dead load', 'Imposed load' — must be unique (case-insensitive)",
        min_length=1,
        max_length=80,
    )
    type: CaseType = Field(
        description=(
            "Load type: 'dead', 'imposed', 'wind', 'snow', 'roof_live', 'rain' or 'seismic'. "
            "EC0 (EN 1990) has no combination factors for 'rain' or 'seismic' in this module; "
            "BS 8110 Table 2.1 likewise covers only dead / imposed / wind (snow and roof live "
            "are treated as imposed loads)."
        ),
    )
    value: float = Field(
        description="Characteristic effect of this load case — same effect and unit for every case",
    )

    @field_validator("name", mode="before")
    @classmethod
    def _strip_name(cls, v):
        return v.strip() if isinstance(v, str) else v


class LoadCombinationInput(BaseModel):
    code: Literal["EC0", "ASCE7", "BS8110"] = Field(
        default="EC0",
        description=(
            "Combination code: 'EC0' (EN 1990 §6.4.3.2, Eq. 6.10 only — the 6.10a/6.10b "
            "twin expressions are not in v0.1.0), 'ASCE7' (ASCE/SEI 7-16 §2.3 LRFD and §2.4 ASD) "
            "or 'BS8110' (BS 8110-1:1997 Table 2.1 ULS combinations 1–3; SLS unfactored)."
        ),
    )
    effect_label: str = Field(
        default="Design effect",
        description="What the combined effect is, e.g. 'Bending moment at midspan'",
        max_length=80,
    )
    effect_unit: str = Field(
        default="kN",
        description="Unit of the effect, e.g. 'kN', 'kN·m' — the same unit for every case",
        max_length=20,
    )
    imposed_category: Literal["A", "B", "C", "D", "E", "H"] = Field(
        default="A",
        description=(
            "EC0 only: the EN 1990 Table A1.1 category of the imposed load, fixing its "
            "ψ₀/ψ₁/ψ₂ factors (A domestic, B offices, C congregation, D shopping, "
            "E storage, H roofs). Ignored for ASCE7 and BS8110."
        ),
    )
    cases: list[LoadCase] = Field(
        description="Load cases to combine — 1..12 cases, each one characteristic effect in the same unit",
        min_length=1,
        max_length=12,
    )

    @field_validator("effect_label", "effect_unit", mode="before")
    @classmethod
    def _strip_labels(cls, v):
        return v.strip() if isinstance(v, str) else v

    @model_validator(mode="after")
    def _check_cases(self) -> "LoadCombinationInput":
        if not self.cases:
            raise ValueError("at least one load case is required")
        if not self.effect_label:
            raise ValueError("effect_label must not be empty")
        if not self.effect_unit:
            raise ValueError("effect_unit must not be empty")
        for case in self.cases:
            if not case.name:
                raise ValueError("every load case needs a non-empty name")
            if not math.isfinite(case.value):
                raise ValueError(f"load case '{case.name}': value must be finite (got {case.value})")
        seen: dict[str, str] = {}
        for case in self.cases:
            key = case.name.lower()
            if key in seen:
                raise ValueError(
                    f"duplicate load-case name '{case.name}' (matches '{seen[key]}' — names must be unique, case-insensitive)"
                )
            seen[key] = case.name
        if self.code in ("EC0", "BS8110"):
            for case in self.cases:
                if case.type in ("rain", "seismic"):
                    code_name = "EN 1990" if self.code == "EC0" else "BS 8110-1 Table 2.1"
                    raise ValueError(
                        f"load case '{case.name}' has type '{case.type}', which has no {code_name} "
                        f"combination factors in this module — code '{self.code}' does not accept "
                        f"'rain' or 'seismic' cases (use code 'ASCE7' for those)"
                    )
        return self
