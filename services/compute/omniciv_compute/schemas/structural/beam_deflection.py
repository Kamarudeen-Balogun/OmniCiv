"""Input schema for `struct.beam_deflection` — closed-form elastic
deflection of a prismatic beam for one standard load case
(Euler–Bernoulli, small deflections, constant EI).

Scope (v0.1.0)
--------------
* One load case per run, chosen by ``case``:
  ``ss_udl`` (simply supported, full-span UDL),
  ``ss_point_mid`` (simply supported, central point load),
  ``ss_point`` (simply supported, point load at distance ``a`` from the
  left support), ``cant_udl`` (cantilever, full-span UDL),
  ``cant_point_end`` (cantilever, point load at the free end),
  ``cant_point`` (cantilever, point load at distance ``a`` from the
  fixed end), ``fixed_udl`` (fixed–fixed, full-span UDL),
  ``fixed_point_mid`` (fixed–fixed, central point load).
* Stiffness is given directly as E and I (E in MPa, I in mm⁴), so a
  question that states the section can supply I = b·h³/12 itself.
  The headline result is the maximum downward deflection, the
  span/deflection ratio L/δ and a check against a user-supplied limit
  ratio (default 250 — a commonly used serviceability value, NOT a
  code clause; supply the project's own limit).
* The general beam module (``struct.beam_simply_supported``) already
  computes δ_max by double integration of M/EI for arbitrary supports
  and load lists, and ``math.beam_ode`` integrates the SS-UDL case.
  This module is the chat-simple closed-form companion: one case, one
  load, E and I as plain numbers, and the textbook formula shown as the
  worked step — so the answer can be checked by hand in one line.

What is NOT in v0.1.0: partial or triangular distributed loads,
multiple loads in one run, continuous/propped beams, non-prismatic
sections (tapered I), shear deflection, creep/long-term deflection and
dynamic effects — all stay with the general beam module or outside
this module.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from ...schemas.shared_derivations import SectionGeometry

Case = Literal[
    "ss_udl",
    "ss_point_mid",
    "ss_point",
    "cant_udl",
    "cant_point_end",
    "cant_point",
    "fixed_udl",
    "fixed_point_mid",
]


class BeamDeflectionInput(BaseModel):
    case: Case = Field(description="Load case (see module docstring)")
    span_m: float = Field(description="Span L between supports — for a cantilever, the length from the fixed end to the free end. In the unit given by span_unit (default m); at most 1000 m in either unit", gt=0, le=1_000_000)
    span_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit span_m (and a_m) are given in: 'm' (default) or 'mm' as the exam drawing states them. Converted explicitly in the steps, never silently assumed",
    )
    E_MPa: float = Field(description="Young's modulus E (MPa) — e.g. 200000 for steel, 25000–30000 for concrete", gt=0, le=1000000)
    I_mm4: float | None = Field(default=None, description="Second moment of area I — e.g. b·h³/12 for a rectangle. In the unit given by I_unit (default mm⁴). Give this OR section, not both", gt=0, le=1e15)
    I_unit: Literal["mm4", "cm4"] = Field(
        default="mm4",
        description="H13 — the unit I_mm4 is given in: 'mm4' (default) or 'cm4' as steel tables state it (1 cm⁴ = 10⁴ mm⁴). Only applies to the direct I; a section derives I in mm⁴ itself",
    )
    section: SectionGeometry | None = Field(default=None, description="H12 — derive I from the section dimensions instead (rectangle b×h or circle d, the form exams give). Give this OR I_mm4, not both")
    w_kn_m: Optional[float] = Field(default=None, description="Uniformly distributed load w (kN/m) — UDL cases only", gt=0, le=100000)
    P_kN: Optional[float] = Field(default=None, description="Point load P (kN) — point-load cases only", gt=0, le=1000000)
    a_m: Optional[float] = Field(default=None, description="Distance a of the point load from the left support (simply supported) or from the fixed end (cantilever) — ss_point / cant_point only. In the unit given by span_unit", gt=0)
    limit_ratio: float = Field(
        default=250.0,
        description="Deflection limit as span/limit_ratio — a commonly used serviceability value, NOT a code clause; supply the project's own limit",
        gt=0, le=100000,
    )

    @model_validator(mode="after")
    def _load_matches_case(self) -> "BeamDeflectionInput":
        # H13 — the span cap is 1000 m in the canonical unit.
        if (self.span_m / 1000.0 if self.span_unit == "mm" else self.span_m) > 1000:
            raise ValueError("the span is at most 1000 m (1,000,000 mm)")
        if (self.I_mm4 is None) == (self.section is None):
            raise ValueError("give the second moment of area I_mm4 OR derive it from the section dimensions (section), not both and not neither")
        # H13 — a section derives I in mm⁴ itself; the cm⁴ unit only
        # applies to a directly given I.
        if self.section is not None and self.I_unit != "mm4":
            raise ValueError("I_unit 'cm4' only applies to a directly given I_mm4 — a section derives I in mm⁴ itself")
        if self.section is not None:
            if self.section.shape == "rectangle" and (self.section.b_mm is None or self.section.h_mm is None):
                raise ValueError("a rectangular section needs b_mm and h_mm")
            if self.section.shape == "circle" and self.section.d_mm is None:
                raise ValueError("a circular section needs d_mm")
        udl_cases = {"ss_udl", "cant_udl", "fixed_udl"}
        point_cases = {"ss_point_mid", "ss_point", "cant_point_end", "cant_point", "fixed_point_mid"}
        if self.case in udl_cases:
            if self.w_kn_m is None:
                raise ValueError(f"{self.case} requires the uniformly distributed load w_kn_m")
            if self.P_kN is not None or self.a_m is not None:
                raise ValueError(f"{self.case} takes a UDL only — do not also supply P_kN or a_m")
        if self.case in point_cases:
            if self.P_kN is None:
                raise ValueError(f"{self.case} requires the point load P_kN")
            if self.w_kn_m is not None:
                raise ValueError(f"{self.case} takes a point load only — do not also supply w_kn_m")
        if self.case in {"ss_point", "cant_point"}:
            if self.a_m is None:
                raise ValueError(f"{self.case} requires the load position a_m")
            if self.a_m >= self.span_m:
                raise ValueError("the load position a_m must lie within the span (a < L)")
        if self.case in {"ss_point_mid", "cant_point_end", "fixed_point_mid"} and self.a_m is not None:
            raise ValueError(f"{self.case} fixes the load position — do not supply a_m")
        return self
