"""Input schema for `struct.rc_section` — ONE rectangular reinforced-concrete
section, entered once, analysed for flexure + shear + axial-moment together.

Scope (v0.1.0)
--------------
* **Rectangular sections only.** Flanged (T/L) and circular sections are NOT
  included.
* **One design code** (``EC2``, ``ACI`` or ``BS8110``) for all three parts.
* **Links are required** (``Asw`` and ``s``). Without them the shear part could
  not run in capacity mode, so there is no no-links variant in v0.1.0.
* **One steel yield strength** ``fyk`` is used for the longitudinal steel AND
  the link steel.
* The column part is the **short-column N–M envelope** — slenderness and
  second-order effects are NOT included.
* Demands (``N_Ed``, ``M_Ed``, ``V_Ed``) are **factored design values already**;
  the module applies no load factors (that is ``struct.load_combinations``' job).

Composition
-----------
The module does not re-derive any maths: it builds the three single-purpose
inputs from this one section and calls their ``run()`` functions in-process
(``struct.rc_beam_flexure`` for ``M_Rd``, ``struct.rc_beam_shear`` for ``V_Rd``,
``struct.rc_column`` for the moment capacity at ``N_Ed``), then combines the
utilisations and the governing verdict in the engine.

* Flexure: ``solve_for="moment"``, ``As_prime = As2``, ``d_prime = cover``.
* Shear: ``solve_for="capacity"``, ``Asl = As``, ``N_Ed = N_Ed``.
* Column: ``solve_for="moment"``, ``As1 = As``, ``As2 = As2`` (the column
  module's own ``"check"`` mode is NOT used — the verdict logic lives in
  exactly one place, this module).

Lengths are in millimetres, strengths in MPa (N/mm²), forces in kN, moments in
kN·m. A demand of 0 means "not checked" for that action.
"""
from __future__ import annotations

import math
from typing import Literal

from pydantic import BaseModel, Field, model_validator


class RcSectionInput(BaseModel):
    # ── Code ──────────────────────────────────────────────────────────────────
    code: Literal["EC2", "ACI", "BS8110"] = Field(
        default="EC2",
        description="Design code: EC2 (BS EN 1992-1-1), ACI 318 or BS 8110-1 — one code for all three parts",
    )

    # ── Geometry (rectangular only in v0.1.0) ──────────────────────────────────
    b: float = Field(description="Section width b (mm) — in the unit given by b_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    b_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit b is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    h: float = Field(description="Overall depth h (mm) — in the unit given by h_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    h_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit h is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    d: float = Field(description="Effective depth d to the tension-steel centroid (mm) — in the unit given by d_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    d_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit d is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    cover: float = Field(
        default=50.0,
        description="Cover to the bar centroid (mm); compression steel sits at d' = cover — in the unit given by cover_unit (default mm); at most 1000 mm in either unit",
        gt=0, le=1000
    )
    cover_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit cover is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Longitudinal reinforcement ────────────────────────────────────────────
    As: float = Field(description="Area of tension reinforcement A_s (mm²)", gt=0)
    As2: float = Field(
        default=0.0,
        description="Area of compression reinforcement A_s' (mm²); 0 = singly reinforced",
        ge=0,
    )

    # ── Links / stirrups — REQUIRED in v0.1.0 ─────────────────────────────────
    Asw: float = Field(
        description="Area of shear reinforcement per set A_sw / A_v (mm²) — all legs; required so the shear part can run in capacity mode",
        gt=0,
    )
    s: float = Field(description="Link / stirrup spacing s along the member (mm) — in the unit given by s_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    s_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit s is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Material strengths ────────────────────────────────────────────────────
    fck: float = Field(description="Concrete strength: f_ck (EC2 cylinder), f'_c (ACI) or f_cu (BS 8110 cube) (MPa) — in the unit given by fck_unit (default MPa); at most 90 MPa in either unit", gt=0, le=90000)
    fck_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit fck is given in: 'MPa' (default) or 'kPa' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    fyk: float = Field(
        description="Steel yield: f_yk (EC2), f_y (ACI) or f_y (BS 8110) (MPa) — used for longitudinal AND link steel — in the unit given by fyk_unit (default MPa); at most 1000 MPa in either unit",
        gt=0,
        le=1000000,
    )
    fyk_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit fyk is given in: 'MPa' (default) or 'kPa' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Factored demands (0 = not checked) ────────────────────────────────────
    N_Ed: float = Field(default=0.0, description="Factored axial load N_Ed (kN, + compression) — in the unit given by N_Ed_unit (default kN); at most 1e+06 kN in either unit", le=1000000000)
    N_Ed_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit N_Ed is given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    M_Ed: float = Field(default=0.0, description="Factored moment demand M_Ed (kN·m); 0 = not checked — in the unit given by M_Ed_unit (default kN·m); at most 1e+06 kN·m in either unit", le=1000000000)
    M_Ed_unit: Literal["kN·m", "N·m"] = Field(
        default="kN·m",
        description="H13 — the unit M_Ed is given in: 'kN·m' (default) or 'N·m' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    V_Ed: float = Field(default=0.0, description="Factored shear demand V_Ed (kN); 0 = not checked — in the unit given by V_Ed_unit (default kN); at most 1e+06 kN in either unit", le=1000000000)
    V_Ed_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit V_Ed is given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── EC2 partial / combination factors — defaults are the recommended values ─
    gamma_c: float = Field(default=1.5, description="Partial factor for concrete γ_c (EC2)", gt=0, le=3)
    gamma_s: float = Field(default=1.15, description="Partial factor for reinforcing steel γ_s (EC2)", gt=0, le=3)
    alpha_cc: float = Field(default=0.85, description="Long-term/loading coefficient α_cc (EC2)", gt=0, le=1)

    @model_validator(mode="after")
    def _well_posed(self) -> "RcSectionInput":
        # H13 — canonical-value caps: a value given in the alternate unit
        # must still fit the canonical bound (e.g. b at most 100 000 mm = 100 m).
        for _n, _v, _u, _dflt, _f, _cap, _un in [
            ("b", self.b, self.b_unit, "mm", 1000.0, 100000, "mm"),
            ("h", self.h, self.h_unit, "mm", 1000.0, 100000, "mm"),
            ("d", self.d, self.d_unit, "mm", 1000.0, 100000, "mm"),
            ("cover", self.cover, self.cover_unit, "mm", 1000.0, 1000, "mm"),
            ("s", self.s, self.s_unit, "mm", 1000.0, 100000, "mm"),
            ("N_Ed", self.N_Ed, self.N_Ed_unit, "kN", 0.001, 1000000, "kN"),
            ("M_Ed", self.M_Ed, self.M_Ed_unit, "kN·m", 0.001, 1000000, "kN·m"),
            ("V_Ed", self.V_Ed, self.V_Ed_unit, "kN", 0.001, 1000000, "kN"),
            ("fck", self.fck, self.fck_unit, "MPa", 0.001, 90, "MPa"),
            ("fyk", self.fyk, self.fyk_unit, "MPa", 0.001, 1000, "MPa"),
        ]:
            if _v is not None:
                _cv = _v * _f if _u != _dflt else _v
                if _cv > _cap:
                    raise ValueError(f"{_n} is at most {_cap:g} {_un} in the canonical unit")
        if not (self.d * 1000.0 if self.d_unit == "m" else self.d) < (self.h * 1000.0 if self.h_unit == "m" else self.h):
            raise ValueError("effective depth d must be less than the overall depth h")
        if not (self.cover * 1000.0 if self.cover_unit == "m" else self.cover) * 2 < (self.h * 1000.0 if self.h_unit == "m" else self.h):
            raise ValueError("cover is too large for the section depth (2·cover ≥ h leaves no lever arm)")
        # The flexure part needs d' < d whenever compression steel is present.
        if self.As2 > 0 and not (self.cover * 1000.0 if self.cover_unit == "m" else self.cover) < (self.d * 1000.0 if self.d_unit == "m" else self.d):
            raise ValueError("compression steel at d' = cover requires cover < d")
        for name, value in (
            ("b", self.b), ("h", self.h), ("d", self.d), ("cover", self.cover),
            ("As", self.As), ("As2", self.As2), ("Asw", self.Asw), ("s", self.s),
            ("fck", self.fck), ("fyk", self.fyk),
            ("N_Ed", self.N_Ed), ("M_Ed", self.M_Ed), ("V_Ed", self.V_Ed),
            ("gamma_c", self.gamma_c), ("gamma_s", self.gamma_s), ("alpha_cc", self.alpha_cc),
        ):
            if not math.isfinite(value):
                raise ValueError(f"{name} must be finite")
        return self
