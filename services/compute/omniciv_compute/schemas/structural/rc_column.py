"""Input schema for `struct.rc_column` — the axial-moment (N–M) strength of a
short reinforced-concrete column section, for **any common section**, **either
design code**, answering **whichever design question is asked**.

A column carries axial load *and* bending together, so its strength is not a
single number but an **interaction diagram** — the envelope of (N, M) pairs the
section can just resist. Every point on it is a different neutral-axis depth,
found from strain compatibility (plane sections, concrete crushing at ε_cu). The
engine builds that envelope from first principles and reports every anchor point
(squash load, balanced point, pure bending) with its worked steps.

Sections
--------
* ``rectangular`` — width ``b`` × depth ``h``, with symmetric reinforcement: a
  layer of steel near each face (``As1`` at ``d``, ``As2`` at ``d2``). The
  default.
* ``circular`` — diameter ``D`` with ``n`` bars evenly spaced on a bolt circle of
  cover-defined radius; the engine integrates the concrete stress block over the
  segment and sums the discrete bars.

Code
----
* ``EC2`` — BS EN 1992-1-1 rectangular stress block (depth λ·x, stress η·f_cd),
  design strengths ``f_cd = α_cc·f_ck/γ_c`` and ``f_yd = f_yk/γ_s``, steel
  strain-hardening ignored (elastic–perfectly-plastic).
* ``ACI`` — ACI 318 Whitney block (``a = β₁·c``, stress ``0.85·f'_c``) with the
  strength-reduction factor ``φ`` varying with the net tensile strain (0.65
  compression-controlled → 0.90 tension-controlled). ``fck`` reads as ``f'_c``,
  ``fyk`` as ``f_y``.
* ``BS8110`` — BS 8110-1:1997 simplified stress block (uniform stress
  ``0.67·f_cu/γ_m`` over ``0.9x``, γ_m = 1.50 concrete / 1.15 steel, §3.8.4.1
  with the beam assumptions of §3.4.4.1). ``fck`` reads as the cube strength
  ``f_cu``, ``fyk`` as ``f_y``; no ``φ`` — the partial factors already carry
  the safety margin. Minimum compression steel 0.4% of ``A_g`` (Table 3.25).
  Target edition: the final amended BS 8110-1:1997 (Amendment 3, 2005).

Solve for
---------
* ``moment`` — DESIGN CHECK / CAPACITY: given a factored axial load ``N_Ed``
  (``P_u``), return the corresponding moment capacity ``M_Rd`` (the ordinate of
  the interaction diagram at that axial level) and where the point sits relative
  to the balanced point. The default.
* ``check`` — UTILISATION: given a demand pair ``(N_Ed, M_Ed)``, return whether it
  lies inside the interaction envelope and the utilisation ratio.
* ``biaxial`` — BS 8110-1:1997 §3.8.4.5 ONLY (rectangular sections, compressive
  axial load): given a demand triple ``(N_Ed, M_Edx, M_Edy)``, convert the two
  moments to a single equivalent uniaxial moment ``M'`` about the governing axis
  (eq 40/41, coefficient ``β`` from Table 3.22, interpolated linearly) and check
  ``M'`` against the uniaxial capacity about that axis at the same ``N_Ed``.
  The other codes have no equivalent rule in this form — EC2 §5.8.9 is a
  power-law interaction ``(M_Edz/M_Rdz)^a + (M_Edy/M_Rdy)^a ≤ 1`` and ACI 318
  has no simplified biaxial equation (3D interaction surface; Bresler
  reciprocal-load approximation in commentary §R22.4.3 only) — so biaxial is
  refused for EC2/ACI, and for circular sections (the clause covers
  symmetrically-reinforced rectangular sections only).

The full interaction diagram (anchor points + the demand/capacity marker) is
returned as a plot for every mode. Lengths in mm, strengths in MPa, forces in kN,
moments in kN·m. A geometry that cannot be resolved, or a demand outside the
envelope, is reported honestly rather than fabricated.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from omniciv_compute.schemas.shared_derivations import BarSpec, LoadBuildup, TributaryColumnInput


class RcColumnInput(BaseModel):
    # ── Code & section configuration ──────────────────────────────────────────
    code: Literal["EC2", "ACI", "BS8110"] = Field(
        default="EC2",
        description="Design code: EC2 (BS EN 1992-1-1, λ/η block), ACI 318 (Whitney block, φ) or BS 8110-1 (0.67f_cu/γ_m block)",
    )
    shape: Literal["rectangular", "circular"] = Field(
        default="rectangular",
        description="Section shape: rectangular (b × h, steel by face) or circular (D, n bars on a ring)",
    )
    solve_for: Literal["moment", "check", "biaxial"] = Field(
        default="moment",
        description="moment = capacity at a given axial load N_Ed; check = utilisation of a demand pair (N_Ed, M_Ed); "
        "biaxial = BS 8110-1 §3.8.4.5 equivalent-moment check of (N_Ed, M_Edx, M_Edy) — BS 8110 rectangular only",
    )

    # ── Geometry ──────────────────────────────────────────────────────────────
    b: Optional[float] = Field(default=None, description="Section width b (mm) — rectangular — in the unit given by b_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    b_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit b is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    h: Optional[float] = Field(default=None, description="Section depth h in the bending plane (mm) — rectangular — in the unit given by h_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    h_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit h is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    D: Optional[float] = Field(default=None, description="Section diameter D (mm) — circular — in the unit given by D_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    D_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit D is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    cover: float = Field(default=40.0, description="Cover to the bar centroid from the nearest face (mm) — in the unit given by cover_unit (default mm); at most 1000 mm in either unit", gt=0, le=1000)
    cover_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit cover is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Reinforcement ─────────────────────────────────────────────────────────
    # Rectangular: two symmetric layers (tension-side As1 at d, compression-side As2 at d2).
    As1: Optional[float] = Field(default=None, description="Steel area near the tension face A_s1 (mm²) — rectangular. Give this OR bars, not both", gt=0, le=1000000)
    As2: Optional[float] = Field(default=None, description="Steel area near the compression face A_s2 (mm²) — rectangular; defaults to As1 (symmetric)", ge=0, le=1000000)
    # Circular: n bars of total area As_total on a ring.
    n_bars: Optional[int] = Field(default=None, description="Number of longitudinal bars evenly spaced — circular", ge=4, le=100)
    As_total: Optional[float] = Field(default=None, description="Total longitudinal steel area A_s,tot (mm²) — circular. Give this OR bars, not both", gt=0, le=1000000)
    bars: Optional[BarSpec] = Field(default=None, description="Longitudinal steel as bars, e.g. \"8T20\" — the count form. Rectangular: split equally between the two faces (As1 = As2 = half the total); circular: n_bars and As_total come from the notation. Give this OR As1/As_total, not both")
    cast_direction: Literal["vertical", "horizontal"] = Field(
        default="vertical",
        description="Casting direction of the column — BS 8110-1 §3.12.6.2 maximum steel is 6% of A_g vertically cast, 8% horizontally cast (10% at laps); other codes ignore it",
    )

    # ── Demand ────────────────────────────────────────────────────────────────
    N_Ed: Optional[float] = Field(default=None, description="Factored axial load N_Ed / P_u (kN, + compression). Give this OR load_buildup OR tributary, not more than one — in the unit given by N_Ed_unit (default kN); at most 1e+06 kN in either unit", ge=-1000000, le=1000000000)
    N_Ed_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit N_Ed is given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    load_buildup: Optional[LoadBuildup] = Field(default=None, description="Component axial loads (kN) the exam gives — the dead and imposed loads from the floors above — combined into the design axial load N_Ed as the first worked steps. Give this OR N_Ed OR tributary, not more than one")
    tributary: TributaryColumnInput | None = Field(
        default=None,
        description="H10 — the tributary floor area per storey with the characteristic dead and imposed intensities (kN/m²) and the storey count: the design axial load N_Ed is derived from them (area × intensity × storeys, then the code combination) instead of being given. Give this OR N_Ed OR load_buildup, not more than one; the tributary code must match the column code",
    )
    M_Ed: Optional[float] = Field(default=None, description="Factored moment M_Ed / M_u (kN·m) — required when solve_for='check' — in the unit given by M_Ed_unit (default kN·m); at most 1e+06 kN·m in either unit", ge=0, le=1000000000)
    M_Ed_unit: Literal["kN·m", "N·m"] = Field(
        default="kN·m",
        description="H13 — the unit M_Ed is given in: 'kN·m' (default) or 'N·m' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    M_Edx: Optional[float] = Field(default=None, description="Factored moment about the x-axis M_Edx (kN·m, bending in the h-direction) — required when solve_for='biaxial' — in the unit given by M_Edx_unit (default kN·m); at most 1e+06 kN·m in either unit", ge=0, le=1000000000)
    M_Edx_unit: Literal["kN·m", "N·m"] = Field(
        default="kN·m",
        description="H13 — the unit M_Edx is given in: 'kN·m' (default) or 'N·m' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    M_Edy: Optional[float] = Field(default=None, description="Factored moment about the y-axis M_Edy (kN·m, bending in the b-direction) — required when solve_for='biaxial' — in the unit given by M_Edy_unit (default kN·m); at most 1e+06 kN·m in either unit", ge=0, le=1000000000)
    M_Edy_unit: Literal["kN·m", "N·m"] = Field(
        default="kN·m",
        description="H13 — the unit M_Edy is given in: 'kN·m' (default) or 'N·m' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Material strengths ─────────────────────────────────────────────────────
    fck: float = Field(description="Concrete strength: f_ck (EC2 cylinder), f'_c (ACI) or f_cu (BS 8110 cube) (MPa) — in the unit given by fck_unit (default MPa); at most 90 MPa in either unit", gt=0, le=90000)
    fck_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit fck is given in: 'MPa' (default) or 'kPa' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    fyk: float = Field(description="Steel yield: f_yk (EC2), f_y (ACI) or f_y (BS 8110) (MPa) — in the unit given by fyk_unit (default MPa); at most 1000 MPa in either unit", gt=0, le=1000000)
    fyk_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit fyk is given in: 'MPa' (default) or 'kPa' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── EC2 partial / combination factors — defaults are the recommended values ─
    gamma_c: float = Field(default=1.5, description="Partial factor for concrete γ_c (EC2)", gt=0, le=3)
    gamma_s: float = Field(default=1.15, description="Partial factor for reinforcing steel γ_s (EC2)", gt=0, le=3)
    alpha_cc: float = Field(default=0.85, description="Long-term/loading coefficient α_cc (EC2)", gt=0, le=1)

    @model_validator(mode="after")
    def _well_posed(self) -> "RcColumnInput":
        # H13 — canonical-value caps: a value given in the alternate unit
        # must still fit the canonical bound (e.g. b at most 100 000 mm = 100 m).
        for _n, _v, _u, _dflt, _f, _cap, _un in [
            ("b", self.b, self.b_unit, "mm", 1000.0, 100000, "mm"),
            ("h", self.h, self.h_unit, "mm", 1000.0, 100000, "mm"),
            ("D", self.D, self.D_unit, "mm", 1000.0, 100000, "mm"),
            ("cover", self.cover, self.cover_unit, "mm", 1000.0, 1000, "mm"),
            ("N_Ed", self.N_Ed, self.N_Ed_unit, "kN", 0.001, 1000000, "kN"),
            ("M_Ed", self.M_Ed, self.M_Ed_unit, "kN·m", 0.001, 1000000, "kN·m"),
            ("M_Edx", self.M_Edx, self.M_Edx_unit, "kN·m", 0.001, 1000000, "kN·m"),
            ("M_Edy", self.M_Edy, self.M_Edy_unit, "kN·m", 0.001, 1000000, "kN·m"),
            ("fck", self.fck, self.fck_unit, "MPa", 0.001, 90, "MPa"),
            ("fyk", self.fyk, self.fyk_unit, "MPa", 0.001, 1000, "MPa"),
        ]:
            if _v is not None:
                _cv = _v * _f if _u != _dflt else _v
                if _cv > _cap:
                    raise ValueError(f"{_n} is at most {_cap:g} {_un} in the canonical unit")
        # H1/H10 — one axial-load path: a direct N_Ed, the component loads,
        # or the tributary area.
        tributary = self.tributary is not None
        demand = [self.N_Ed is not None, self.load_buildup is not None, tributary]
        if sum(demand) != 1:
            raise ValueError("give exactly one of the factored axial load N_Ed, the component loads (load_buildup) or the tributary area (tributary)")
        if self.load_buildup is not None and self.load_buildup.effect != "none":
            raise ValueError("the column checks a given axial load — load_buildup.effect must be 'none' (no span and no effect conversion)")
        if tributary and self.tributary.code != self.code:
            raise ValueError("the tributary combination code must match the column code")
        # 1) Geometry + reinforcement must be complete for the chosen shape.
        if self.shape == "rectangular":
            if (self.As1 is None) == (self.bars is None):
                raise ValueError("rectangular section requires the tension steel As1 OR the bar notation (bars), not both and not neither")
            if self.As2 is not None and self.bars is not None:
                raise ValueError("bars split the total steel equally between the two faces — do not also supply As2")
            missing = [nm for nm, v in (("width b", self.b), ("depth h", self.h)) if v is None]
            if missing:
                raise ValueError("rectangular section requires " + ", ".join(missing))
            if self.b is not None and self.h is not None and (self.cover * 1000.0 if self.cover_unit == "m" else self.cover) * 2 >= (self.h * 1000.0 if self.h_unit == "m" else self.h):
                raise ValueError("cover is too large for the section depth (2·cover ≥ h leaves no lever arm)")
        else:  # circular
            if self.bars is not None:
                if self.n_bars is not None or self.As_total is not None:
                    raise ValueError("bars carry their own count and total area — do not also supply n_bars or As_total")
            elif self.n_bars is None or self.As_total is None:
                raise ValueError("circular section requires the bar count n_bars and the total steel As_total, OR the bar notation (bars)")
            missing = [nm for nm, v in (("diameter D", self.D),) if v is None]
            if missing:
                raise ValueError("circular section requires " + ", ".join(missing))
            if self.D is not None and (self.cover * 1000.0 if self.cover_unit == "m" else self.cover) * 2 >= (self.D * 1000.0 if self.D_unit == "m" else self.D):
                raise ValueError("cover is too large for the section diameter (2·cover ≥ D)")

        # 2) The inputs the chosen solve target depends on must be present.
        if self.solve_for == "check" and self.M_Ed is None:
            raise ValueError("utilisation (solve_for='check') requires the demand moment M_Ed")
        if self.solve_for == "biaxial":
            # BS 8110-1 §3.8.4.5 covers symmetrically-reinforced RECTANGULAR
            # sections only, under compressive axial load; EC2 §5.8.9 is a
            # different (power-law) rule and ACI 318 has no simplified
            # equivalent — neither is implemented here.
            if self.code != "BS8110":
                raise ValueError("biaxial bending (solve_for='biaxial') is BS 8110-1 §3.8.4.5 only — EC2 and ACI 318 use different biaxial rules that this module does not implement")
            if self.shape != "rectangular":
                raise ValueError("biaxial bending (solve_for='biaxial') applies to symmetrically-reinforced rectangular sections only (BS 8110-1 §3.8.4.5)")
            missing = [nm for nm, v in (("moment about the x-axis M_Edx", self.M_Edx), ("moment about the y-axis M_Edy", self.M_Edy)) if v is None]
            if missing:
                raise ValueError("biaxial bending (solve_for='biaxial') requires " + ", ".join(missing))
            if self.N_Ed is not None and self.N_Ed < 0:
                raise ValueError("biaxial bending (solve_for='biaxial') requires a compressive axial load (N_Ed ≥ 0) — Table 3.22 is tabulated for N/(b·h·f_cu) ≥ 0")
        return self
