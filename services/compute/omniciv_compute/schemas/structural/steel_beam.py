"""Input schema for `struct.steel_beam` — design or check of a hot-rolled
I-section steel beam under vertical loading, for **any of three design
codes**.

Scope (v0.1.0)
--------------
* Hot-rolled I-section (doubly symmetric) beam under a uniformly
  distributed vertical load. Bending capacity (including lateral-torsional
  buckling over the unrestrained length), shear capacity and a deflection
  check. Section properties are EXPLICIT inputs — there is no section
  database in this module; type the published properties of the section
  being checked (e.g. a UB section from BS 4-1 / the Blue Book).
* Modes: ``check`` — given section + span + loads → capacities and
  utilisations; ``design`` — span + loads → the required plastic section
  modulus ``S_req`` and required second moment of area ``I_req``, so the
  user can pick a section and re-run in check mode.

Code
----
* ``BS5950`` — BS 5950-1:2000 §4.2 (moment capacity, shear capacity),
  §4.3.6 (lateral-torsional buckling: m_LT from Table 18, p_b from the
  Annex B.2.1 Perry–Robertson formula, λ_LT from §4.3.6.7 with the
  conservative u = 0.9, x = D/T of §4.3.6.8) and §2.5.1 / Table 8
  (deflection limits). Section classification by Table 11
  (ε = √(275/p_y)). ``fy`` is read as the design strength ``p_y``
  (Table 9 — supply the value for the section thickness).
* ``EC3`` — BS EN 1993-1-1:2005: bending §6.2.5, shear §6.2.6,
  moment–shear interaction §6.2.8, lateral-torsional buckling §6.3.2.3
  (rolled sections, special case) with the UK National Annex values
  (λ_LT,0 = 0.4, β = 0.75, buckling curves of Table NA.1) and the
  §6.3.2.3 f-factor. M_cr by the NCCI SN003a-EN-EU formula for a doubly
  symmetric section. Section classification by Table 5.2
  (ε = √(235/f_y)). ``fy`` is read as ``f_y``.
* ``AISC`` — AISC 360: flexure Ch. F (F2 lateral-torsional buckling with
  C_b from Eq. F1-1, F3 flange local buckling), shear Ch. G §G2.1
  (no transverse stiffeners). Section classification by Table B4.1b.
  ``fy`` is read as ``F_y``. Deflection limits are left to the applicable
  building code (AISC Ch. L), so the limit is a project input here.

Out of scope (stated in the assumptions, never silently computed):
connections, combined axial load + bending, torsion, web openings,
cold-formed sections, fire design, and shear buckling (BS 5950 §4.4.5,
EC3 EN 1993-1-5, AISC Ch. G beyond §G2.1) — a section whose web exceeds
the §4.2.3 threshold (d/t > 70ε rolled, 62ε welded, ε = √(275/p_y))
fails honestly instead of being checked for shear buckling.
Class 4 (BS 5950 / EC3) and noncompact/slender-web (AISC F4/F5) sections
also fail honestly: their effective-section resistance is outside this
module. Column buckling is NOT duplicated here — see
``struct.column_buckling``.

Loads
-----
One design load ``w_Ed`` (kN/m) is used for the whole beam — it is the
TOTAL design uniformly distributed load, including the beam self-weight.
Add the self-weight to the imposed + finishes load before running the
module; the module does not add it, because in design mode the section
is part of the answer. ``w_SLS`` is the serviceability load for the
deflection check (omit it to skip deflection). ``L`` is the span;
``L_b`` is the unrestrained length for lateral-torsional buckling
(defaults to ``L``). A beam that cannot carry the demand is reported
honestly (failed checks, status ``anomaly``) rather than fabricated.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from omniciv_compute.schemas.shared_derivations import LoadBuildup

_SECTION_FIELDS = ("D", "bf", "tf", "tw", "A", "Ix", "Iy", "Zx", "Sx", "ry")


class SteelBeamInput(BaseModel):
    # ── Code & mode ───────────────────────────────────────────────────────────
    code: Literal["BS5950", "EC3", "AISC"] = Field(
        default="BS5950",
        description="Design code: BS5950 (BS 5950-1 §4.2/§4.3.6), EC3 (BS EN 1993-1-1 §§6.2/6.3.2) or AISC (AISC 360 Ch. F/G)",
    )
    solve_for: Literal["design", "check"] = Field(
        default="check",
        description="check = capacities + utilisations of a given section; design = required section modulus S_req + required I_req from span + loads",
    )
    support: Literal["simply_supported", "one_end_continuous", "both_ends_continuous", "cantilever"] = Field(
        default="simply_supported",
        description="Single-span support condition: simply_supported (wL²/8), one_end_continuous (propped cantilever), both_ends_continuous (fixed-fixed wL²/12), cantilever (wL²/2)",
    )

    # ── Demand ────────────────────────────────────────────────────────────────
    L: float = Field(description="Span L (mm) — in the unit given by length_unit (default mm)", gt=0, le=100000)
    L_b: Optional[float] = Field(default=None, description="Unrestrained length for lateral-torsional buckling L_b (mm); defaults to the span L; in the unit given by length_unit", gt=0, le=100000)
    length_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit L and L_b are given in: 'mm' (default) or 'm' as the exam drawing states them. Converted explicitly in the steps, never silently assumed. The section dimensions (D, b_f, t_f, t_w, r, r_y) stay in mm — they come from the published tables, and the schema's cross-checks (√(I_y/A) = r_y, I_x/(D/2) = Z_x) assume them in mm",
    )
    w_Ed: Optional[float] = Field(default=None, description="Total design uniformly distributed load w_Ed (kN/m) — including the beam self-weight; the module does not add it. Supply this OR load_buildup OR M_Ed (design mode only), not more than one. In the unit given by udl_unit (default kN/m); at most 10,000 kN/m in either unit", gt=0, le=10_000_000)
    M_Ed: Optional[float] = Field(default=None, description="H11 — design moment M_Ed (kN·m) given directly (design mode only): S_req is sized from it, with no shear demand and no deflection check unless the load is also given. Supply this OR w_Ed OR load_buildup, not more than one. In the unit given by moment_unit (default kN·m); at most 1,000,000 kN·m in either unit", gt=0, le=1_000_000_000)
    moment_unit: Literal["kN·m", "N·m"] = Field(
        default="kN·m",
        description="H13 — the unit M_Ed is given in: 'kN·m' (default) or 'N·m' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    load_buildup: Optional[LoadBuildup] = Field(default=None, description="Component loads (kN/m) to combine into the design load — self-weight + finishes + partitions + imposed, as the question gives them. Supply this OR w_Ed, not both; the beam converts the design load into moments itself, so leave effect 'none' and span_mm unset (or equal to L)")
    w_SLS: Optional[float] = Field(default=None, description="Serviceability uniformly distributed load w_SLS (kN/m) for the deflection check; omit to skip deflection — when load_buildup is given and w_SLS is omitted, the build-up's serviceability load is used. In the unit given by udl_unit (default kN/m); at most 10,000 kN/m in either unit", gt=0, le=10_000_000)
    udl_unit: Literal["kN/m", "N/m"] = Field(
        default="kN/m",
        description="H13 — the unit w_Ed and w_SLS are given in: 'kN/m' (default) or 'N/m' as the exam states them. Converted explicitly in the steps, never silently assumed. The load_buildup components stay in kN/m — they are a shared schema",
    )

    # ── Section properties (check mode only: explicit published properties) ───
    section: Optional[str] = Field(default=None, description="Section designation, e.g. 'UB 457×191×67' (BS 4-1 table) or 'IPE 300' (Blueprints database) — check mode only. Supply this OR the explicit properties, not both")
    D: Optional[float] = Field(default=None, description="Overall depth D (mm) — check mode only", gt=0, le=100000)
    bf: Optional[float] = Field(default=None, description="Flange width b_f (mm) — check mode only", gt=0, le=100000)
    tf: Optional[float] = Field(default=None, description="Flange thickness t_f (mm) — check mode only", gt=0, le=100000)
    tw: Optional[float] = Field(default=None, description="Web thickness t_w (mm) — check mode only", gt=0, le=100000)
    r: Optional[float] = Field(default=None, description="Root radius r (mm) — check mode only; omit to use the conservative no-fillet web depth D − 2t_f", gt=0, le=100000)
    A: Optional[float] = Field(default=None, description="Cross-sectional area A (mm²) — check mode only", gt=0, le=10000000)
    Ix: Optional[float] = Field(default=None, description="Second moment of area about the major axis I_x (mm⁴) — check mode only", gt=0, le=1e12)
    Iy: Optional[float] = Field(default=None, description="Second moment of area about the minor axis I_y (mm⁴) — check mode only", gt=0, le=1e12)
    Zx: Optional[float] = Field(default=None, description="Elastic section modulus about the major axis Z_x (mm³) — check mode only", gt=0, le=1e10)
    Sx: Optional[float] = Field(default=None, description="Plastic section modulus about the major axis S_x (mm³) — check mode only", gt=0, le=1e10)
    ry: Optional[float] = Field(default=None, description="Radius of gyration about the minor axis r_y (mm) — check mode only", gt=0, le=100000)
    J: Optional[float] = Field(default=None, description="Torsion constant J (mm⁴) — check mode only; estimated as Σbt³/3 when omitted (EC3/AISC LTB only)", gt=0, le=1e12)
    Cw: Optional[float] = Field(default=None, description="Warping constant C_w (mm⁶) — check mode only; estimated as I_y·h_o²/4 when omitted (EC3/AISC LTB only)", gt=0, le=1e16)

    # ── Material ──────────────────────────────────────────────────────────────
    fy: float = Field(description="Steel yield/design strength: p_y (BS 5950 Table 9), f_y (EC3) or F_y (AISC) (MPa). In the unit given by stress_unit (default MPa); at most 1000 MPa in either unit", gt=0, le=1_000_000)
    section_type: Literal["rolled", "welded"] = Field(
        default="rolled",
        description="Section type for the BS 5950 shear-buckling threshold (BS 5950-1 §4.2.3/§4.4.5): rolled = hot-rolled section, d/t ≤ 70ε; welded = built-up/welded section, d/t ≤ 62ε (ε = √(275/p_y)). Only the BS 5950 path uses it.",
    )
    E: Optional[float] = Field(default=None, description="Modulus of elasticity E (MPa); defaults per code — 205000 (BS 5950), 210000 (EC3), 200000 (AISC). In the unit given by stress_unit (default MPa); at most 1,000,000 MPa in either unit", gt=0, le=1_000_000_000)
    stress_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit fy and E are given in: 'MPa' (default) or 'kPa' as the exam states them. Converted explicitly in the steps, never silently assumed",
    )
    gamma_M0: float = Field(default=1.0, description="Partial factor γ_M0 (EC3) — cross-section resistance", gt=0, le=3)
    gamma_M1: float = Field(default=1.0, description="Partial factor γ_M1 (EC3) — member buckling resistance", gt=0, le=3)

    # ── Deflection & restraint ────────────────────────────────────────────────
    defl_limit: float = Field(default=360.0, description="Deflection limit as span/deflection (e.g. 360 = L/360); BS 5950 Table 8 suggests L/360 for beams carrying plaster or brittle finishes and L/200 otherwise — EC3 §7.2 and AISC Ch. L leave the limit to the National Annex / building code, so it is a project input", gt=0, le=10000)
    restrained: bool = Field(default=False, description="True when the compression flange is fully restrained against lateral-torsional buckling along the whole span — LTB is then skipped and M_b,Rd = M_Rd (BS 5950 §4.2.2/§4.3.6.1)")
    LE_factor: float = Field(default=1.0, description="Effective-length factor for LTB: L_E = LE_factor × L_b (BS 5950 Table 13 — 1.0 is both flanges free to rotate on plan with the compression flange torsionally restrained, normal loading; also the k = k_w factor in the EC3 M_cr formula)", gt=0, le=3)

    @model_validator(mode="after")
    def _well_posed(self) -> "SteelBeamInput":
        if self.L_b is None:
            self.L_b = self.L

        # H13 — the caps are on the canonical kN/m / kN·m / MPa values, and
        # the build-up span (mm) is compared with L in mm.
        _u = 1000.0 if self.udl_unit == "N/m" else 1.0
        _m = 1000.0 if self.moment_unit == "N·m" else 1.0
        _s = 1000.0 if self.stress_unit == "kPa" else 1.0
        if self.w_Ed is not None and self.w_Ed / _u > 10_000:
            raise ValueError("the design load is at most 10,000 kN/m (10,000,000 N/m)")
        if self.w_SLS is not None and self.w_SLS / _u > 10_000:
            raise ValueError("the serviceability load is at most 10,000 kN/m (10,000,000 N/m)")
        if self.M_Ed is not None and self.M_Ed / _m > 1_000_000:
            raise ValueError("the design moment is at most 1,000,000 kN·m (1,000,000,000 N·m)")
        if self.fy / _s > 1000:
            raise ValueError("the yield strength is at most 1000 MPa (1,000,000 kPa)")
        if self.E is not None and self.E / _s > 1_000_000:
            raise ValueError("the modulus of elasticity is at most 1,000,000 MPa (1,000,000,000 kPa)")
        L_mm = self.L * 1000.0 if self.length_unit == "m" else self.L

        # H1/H11 — one demand path: a direct w_Ed, the component build-up,
        # or (design mode only) a direct M_Ed.
        if self.solve_for == "design":
            demand = [self.w_Ed is not None, self.load_buildup is not None, self.M_Ed is not None]
            if sum(demand) != 1:
                raise ValueError("design mode needs exactly one of w_Ed (direct design load), load_buildup (component loads) or M_Ed (direct design moment)")
        else:  # check
            if self.M_Ed is not None:
                raise ValueError("check mode takes the load (w_Ed or load_buildup) — a direct M_Ed is design mode only")
            if (self.w_Ed is None) == (self.load_buildup is None):
                raise ValueError("supply exactly one of w_Ed (direct design load) or load_buildup (component loads)")
        if self.load_buildup is not None:
            if self.load_buildup.effect != "none":
                raise ValueError("the steel beam module converts the design load into moments itself — send the component loads only (effect 'none')")
            if self.load_buildup.span_mm is not None and self.load_buildup.span_mm != L_mm:
                raise ValueError("the load build-up span must equal the beam span L")

        if self.solve_for == "design":
            given = [f for f in _SECTION_FIELDS if getattr(self, f) is not None]
            if given:
                raise ValueError(
                    "design (solve_for='design') sizes the section from S_req — do not also supply section properties "
                    f"({', '.join(given)} given)"
                )
            if self.J is not None or self.Cw is not None or self.r is not None:
                raise ValueError("design (solve_for='design') does not use section properties — do not supply r, J or Cw either")
            if self.section is not None:
                raise ValueError("design (solve_for='design') sizes the section from S_req — do not also supply a section designation")
        else:  # check
            # H4 — one section path: the designation or the explicit properties.
            given = [f for f in _SECTION_FIELDS if getattr(self, f) is not None]
            if self.section is not None:
                if given or self.r is not None or self.J is not None or self.Cw is not None:
                    raise ValueError("supply exactly one of section (a designation) or the explicit section properties — not both")
            else:
                missing = [f for f in _SECTION_FIELDS if getattr(self, f) is None]
                if missing:
                    raise ValueError(
                        "check (solve_for='check') requires the explicit section properties "
                        f"({', '.join(missing)} missing) — or supply a section designation instead"
                    )
                # Physical consistency of the supplied published properties.
                # Published tables round values, so the checks allow 10%.
                if self.Sx <= self.Zx:
                    raise ValueError("plastic section modulus S_x must exceed the elastic modulus Z_x for an I-section")
                if self.D <= 2.0 * self.tf:
                    raise ValueError("overall depth D must exceed twice the flange thickness (no web left)")
                if self.bf <= self.tw:
                    raise ValueError("flange width b_f must exceed the web thickness t_w")
                ry_from_iy = (self.Iy / self.A) ** 0.5
                if abs(ry_from_iy - self.ry) / self.ry > 0.10:
                    raise ValueError(
                        f"r_y = {self.ry:g} mm is inconsistent with I_y and A "
                        f"(√(I_y/A) = {ry_from_iy:.1f} mm) — check the published properties"
                    )
                zx_from_ix = self.Ix / (self.D / 2.0)
                if abs(zx_from_ix - self.Zx) / self.Zx > 0.10:
                    raise ValueError(
                        f"Z_x = {self.Zx:g} mm³ is inconsistent with I_x and D "
                        f"(I_x/(D/2) = {zx_from_ix:.0f} mm³) — check the published properties"
                    )

        return self
