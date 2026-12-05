"""Input schema for `struct.steel_column` — axial compression resistance of
a steel column to **BS 5950-1:2000 §4.7** (the gap left by
``struct.column_buckling``, which already covers the Euler load and the
EC3 §6.3.1 / AISC 360 §E3 design resistances for a single axis).

Scope (v0.1.0)
--------------
* Axial compression only — concentric load, no moment, no eccentricity.
  Combined axial + bending (N–M interaction), lateral-torsional buckling
  and the rolled-section catalogue are NOT in this module; the catalog
  entry "steel-column" (full member design) stays planned for those.
* Two axes: the effective length and radius of gyration are given about
  both axes (``L_ex``/``r_x`` and ``L_ey``/``r_y``) and each axis gets its
  own strut-curve strength; the smaller resistance governs.
* The section is typed by its properties (``A_g``, ``r_x``, ``r_y``) —
  there is no section database in this module, so the properties come
  from the section tables for the chosen profile.

Code
----
* **BS 5950-1:2000 §4.7.4 / Annex C** — compression resistance
  ``P_c = A_g·p_c``. The compressive strength ``p_c`` is the
  Perry–Robertson strut formula of Annex C (the formula Table 24
  tabulates, so no table interpolation is needed):

  | limiting slenderness ``λ_0 = 0.2·√(π²·E/p_y)``
  | Perry factor ``η = a·(λ − λ_0)/1000`` (``η = 0`` where ``λ ≤ λ_0``)
  | Euler stress ``p_E = π²·E/λ²``
  | ``Φ = (p_y + (1 + η)·p_E)/2``
  | ``p_c = p_E·p_y / (Φ + √(Φ² − p_E·p_y))``

  with ``E = 205,000 N/mm²`` (BS 5950) and Robertson constants
  ``a = 2.0, 3.5, 5.5, 8.0`` for strut curves ``a, b, c, d``
  (Table 23 — the curve is chosen by section type and buckling axis;
  rolled H-sections with flange thickness ≤ 40 mm take curve ``b``
  about the major axis and curve ``c`` about the minor axis).
  The design strength ``p_y`` is supplied directly (Table 9: S275 is
  275 N/mm² for thickness ≤ 16 mm, 265 for 16–40 mm; S355 is 355 / 345
  for the same bands — supply the value for the section's thickness).
* **Section classification (Table 11, §3.5)** — where flange/web
  dimensions are supplied: the outstand of the compression flange
  ``b/T`` against ``9ε / 10ε / 15ε`` (rolled) or ``8ε / 9ε / 13ε``
  (welded), with ``ε = √(275/p_y)``; the web ``d/t`` against
  ``80ε / 100ε / 120ε`` for the neutral axis at mid-depth (the bending
  case). ``P_c = A_g·p_c`` applies to plastic, compact and semi-compact
  sections (§4.7.4); a slender flange is refused — a slender section
  needs an effective area (§3.6), which this module does not compute.
  A column web under axial load is assessed on the Table 11
  "generally" row (stress ratios ``r_1``, ``r_2``), which is not
  implemented here — the web class reported is the mid-depth
  (bending-case) class, and the limitation says so.

BS 5950-1:2000 is withdrawn (superseded by BS EN 1993-1-1) but is
still the working code in parts of Nigerian practice, which is why
this module exists alongside the EC3/AISC column module rather than
replacing it. The two must not be mixed: a column is checked to one
code at a time.

Units: areas in mm², lengths in mm, stresses in MPa (N/mm²), loads
in kN. A slender flange, or a slenderness the strut formula cannot
serve, is reported honestly as an anomaly, never as a number.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class SteelColumnInput(BaseModel):
    # ── Section (designation OR hand-typed properties) ───────────────────────
    section: Optional[str] = Field(default=None, description="Section designation, e.g. \"UC 203×203×46\" or \"HEA 200\" — the area and radii of gyration are looked up from the published tables. Give this OR Ag/r_x/r_y, not both")
    # ── Section properties (both axes — from the section tables) ─────────────
    Ag: Optional[float] = Field(
        default=None,
        description="Gross cross-sectional area A_g (mm²). Give this with r_x/r_y OR section, not both",
        gt=0,
        le=1e7,
    )
    r_x: Optional[float] = Field(
        default=None,
        description="Radius of gyration about the major axis r_x (mm). Give this with Ag/r_y OR section, not both",
        gt=0,
        le=1e4,
    )
    r_y: Optional[float] = Field(
        default=None,
        description="Radius of gyration about the minor axis r_y (mm). Give this with Ag/r_x OR section, not both",
        gt=0,
        le=1e4,
    )

    # ── Effective lengths ────────────────────────────────────────────────────
    L_ex: float = Field(
        description="Effective length about the major axis L_ex (mm) — L·K for the restraint about that axis; in the unit given by length_unit (default mm)",
        gt=0,
        le=1e6,
    )
    L_ey: float = Field(
        description="Effective length about the minor axis L_ey (mm) — L·K for the restraint about that axis; in the unit given by length_unit (default mm)",
        gt=0,
        le=1e6,
    )
    length_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit L_ex, L_ey, b_outstand, T, web_d and web_t are given in: 'mm' (default) or 'm' as the exam drawing states them. Converted explicitly in the steps, never silently assumed. The section properties Ag, r_x, r_y stay in mm²/mm — they come from the published tables",
    )

    # ── Material ─────────────────────────────────────────────────────────────
    py: float = Field(
        default=275.0,
        description="Design strength p_y (MPa) — BS 5950-1 Table 9 for the grade and thickness: S275 is 275 (t ≤ 16 mm) / 265 (16–40 mm); S355 is 355 / 345. In the unit given by stress_unit (default MPa); at most 2000 MPa in either unit",
        gt=0,
        le=2_000_000,
    )
    E: float = Field(
        default=205000.0,
        description="Modulus of elasticity E (MPa) — BS 5950 uses 205,000 N/mm². In the unit given by stress_unit (default MPa); at most 1,000,000 MPa in either unit",
        gt=0,
        le=1_000_000_000,
    )
    stress_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit py and E are given in: 'MPa' (default) or 'kPa' as the exam states them. Converted explicitly in the steps, never silently assumed",
    )

    # ── Strut curves (BS 5950-1 Table 23) ───────────────────────────────────
    curve_x: Literal["a", "b", "c", "d"] = Field(
        default="b",
        description="Strut curve about the major axis (Table 23) — rolled H, flange ≤ 40 mm: b; confirm against Table 23 for the section type and axis",
    )
    curve_y: Literal["a", "b", "c", "d"] = Field(
        default="c",
        description="Strut curve about the minor axis (Table 23) — rolled H, flange ≤ 40 mm: c; confirm against Table 23 for the section type and axis",
    )

    # ── Applied load (optional check) ────────────────────────────────────────
    axial_load: Optional[float] = Field(
        default=None,
        description="Applied design axial load F_c (kN) — optional; when given, the utilisation F_c/P_c is reported. In the unit given by force_unit (default kN); at most 1,000,000 kN in either unit",
        gt=0,
        le=1_000_000_000,
    )
    force_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit axial_load is given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Section classification (BS 5950-1 Table 11 — optional) ──────────────
    section_type: Literal["rolled", "welded"] = Field(
        default="rolled",
        description="How the I/H section was made — sets the flange outstand limits (rolled 9/10/15 ε, welded 8/9/13 ε)",
    )
    b_outstand: Optional[float] = Field(
        default=None,
        description="Outstand of the compression flange b (mm) — (B − t_w)/2 for a rolled I/H section, the larger (conservative) value ignoring the root fillet; in the unit given by length_unit",
        gt=0,
        le=1e4,
    )
    T: Optional[float] = Field(
        default=None,
        description="Flange thickness T (mm) — with b_outstand, classifies the flange (Table 11); in the unit given by length_unit",
        gt=0,
        le=1e4,
    )
    web_d: Optional[float] = Field(
        default=None,
        description="Clear web depth d (mm) — D − 2·(T + r) for a rolled section; with web_t, classifies the web for the neutral axis at mid-depth (the bending case); in the unit given by length_unit",
        gt=0,
        le=1e4,
    )
    web_t: Optional[float] = Field(
        default=None,
        description="Web thickness t (mm) — with web_d, classifies the web (Table 11); in the unit given by length_unit",
        gt=0,
        le=1e4,
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "SteelColumnInput":
        # H13 — the strength/load caps are on the canonical MPa / kN values.
        _k = 1000.0 if self.stress_unit == "kPa" else 1.0
        if self.py / _k > 2000:
            raise ValueError("the design strength is at most 2000 MPa (2,000,000 kPa)")
        if self.E / _k > 1_000_000:
            raise ValueError("the modulus of elasticity is at most 1,000,000 MPa (1,000,000,000 kPa)")
        if self.axial_load is not None and (
            self.axial_load / 1000.0 if self.force_unit == "N" else self.axial_load
        ) > 1_000_000:
            raise ValueError("the applied axial load is at most 1,000,000 kN (1,000,000,000 N)")
        if self.section is not None and (self.Ag is not None or self.r_x is not None or self.r_y is not None):
            raise ValueError("give the section designation OR the hand-typed properties (Ag, r_x, r_y), not both")
        if self.section is None and (self.Ag is None or self.r_x is None or self.r_y is None):
            raise ValueError("give the section designation OR all three hand-typed properties (Ag, r_x, r_y)")
        if (self.b_outstand is None) != (self.T is None):
            raise ValueError("flange classification needs both b_outstand and T, or neither")
        if (self.web_d is None) != (self.web_t is None):
            raise ValueError("web classification needs both web_d and web_t, or neither")
        return self
