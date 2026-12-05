"""Input schema for `struct.seismic_base_shear` — equivalent lateral force /
base shear by **one of two codes, never blended**.

Scope (v0.1.0)
--------------
* The **equivalent-static (lateral force) method only**: the earthquake is
  replaced by one static sideways push, sized so its total equals what the
  building's first vibration mode would demand. This is NOT a full dynamic
  analysis — no modal response spectrum analysis, no time history, no
  torsion beyond the accidental eccentricity the codes add elsewhere, no
  vertical component, no soil-structure interaction.
* Regular buildings in elevation only. An irregular building (soft storey,
  setback, mass/stiffness jump) is outside the method's scope and is
  refused honestly (``regular_in_elevation = False`` → anomaly).
* One horizontal direction at a time; the base shear is distributed over
  the storeys only when the storey weights/heights are supplied.

Code
----
* ``ASCE7`` — ASCE 7-10 Ch. 11–12, equivalent lateral force procedure
  (§12.8): site coefficients ``F_a`` (Table 11.4-1) and ``F_v``
  (Table 11.4-2) with straight-line interpolation, ``S_MS = F_a·S_s``,
  ``S_M1 = F_v·S_1``, design values ``S_DS = (2/3)·S_MS``,
  ``S_D1 = (2/3)·S_M1`` (§11.4.4), approximate period
  ``T_a = C_t·h_n^x`` (Table 12.8-2), seismic response coefficient
  ``C_s = S_DS/(R/I_e)`` bounded above by ``S_D1/(T·(R/I_e))``
  (and by ``S_D1·T_L/(T²·(R/I_e))`` for ``T > T_L``) and below by
  ``max(0.044·S_DS·I_e, 0.01)`` — plus ``C_s ≥ 0.5·S_1/(R/I_e)``
  where ``S_1 ≥ 0.6g`` (Eqs. 12.8-2…12.8-6), base shear ``V = C_s·W``
  (Eq. 12.8-1), vertical distribution ``F_x = V·(w_x·h_x^k)/(Σ w_i·h_i^k)``
  with ``k = 1`` for ``T ≤ 0.5 s``, ``k = 2`` for ``T ≥ 2.5 s``,
  linear between (§12.8.3). The ``F_a``/``F_v`` tables implemented here
  are the ASCE 7-10 values — ASCE 7-16/22 revised the site coefficients,
  so confirm which edition governs the project. A supplied period is
  capped at ``T ≤ C_u·T_a`` (§12.8.2, Table 12.8-1, C_u from the next
  higher tabulated S_D1 row) whenever h_n is given; without h_n the cap
  cannot be checked and the run says so.
* ``EC8`` — BS EN 1998-1:2004, lateral force method (§4.3.3.2):
  design spectrum ``S_d(T)`` (§3.2.2.5, Type 1 spectrum, recommended
  values, 5% damping) from the design ground acceleration ``a_g``
  (already including the importance factor, ``a_g = γ_I·a_gR``),
  ground-type parameters ``S, T_B, T_C, T_D`` (Table 3.2, Type 1),
  behaviour factor ``q`` (user-supplied — it depends on the structural
  system and ductility class), fundamental period
  ``T_1 = C_t·H^(3/4)`` (§4.3.3.2.2, for buildings up to 40 m),
  correction factor ``λ = 0.85`` where ``T_1 ≤ 2·T_C`` and the building
  has more than two storeys, else ``λ = 1.0`` (§4.3.3.2.2(1)P),
  base shear ``F_b = S_d(T_1)·m·λ`` (§4.3.3.2.2), storey forces
  ``F_i = F_b·(z_i·m_i)/(Σ z_j·m_j)`` (Eq. 4.11). The method applies
  only where ``T_1 ≤ min(4·T_C, 2.0 s)`` and the building is regular
  in elevation — otherwise this module refuses and a modal response
  spectrum analysis is required. Type 2 spectra are not implemented
  (Table 3.3 not verified in this pass).

The two codes take different inputs (mapped accelerations + site class
vs ground acceleration + ground type; ``R``/``I_e`` vs ``q``), so each
code path has its own inputs and its own steps.

Units: accelerations in g, weights in kN (ASCE) / masses in tonnes
(EC8), heights in m, periods in s, forces in kN.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class Storey(BaseModel):
    height: float = Field(description="Storey height above the base (m) — in the unit given by the parent length_unit (default m); at most 1000 m in either unit", gt=0, le=1_000_000)
    load: float = Field(
        description="Storey seismic weight (kN, ASCE 7) or storey mass (tonnes, EC8) — same unit as the total W / m",
        gt=0,
        le=1e9,
    )


class SeismicBaseShearInput(BaseModel):
    # ── Code & scope ────────────────────────────────────────────────────────
    code: Literal["ASCE7", "EC8"] = Field(
        default="ASCE7",
        description="Design code: ASCE7 (ASCE 7-10 Ch. 12 equivalent lateral force) or EC8 (BS EN 1998-1:2004 lateral force method, Type 1 spectrum)",
    )
    regular_in_elevation: bool = Field(
        default=True,
        description="Building regular in elevation (ASCE 7-10 Table 12.3-2 / EN 1998-1 §4.2.3.3) — False refuses the run: the equivalent-static method does not apply to an irregular building",
    )

    # ── ASCE 7-10 ───────────────────────────────────────────────────────────
    Ss: Optional[float] = Field(
        default=None,
        description="ASCE 7-10 mapped MCE_R spectral acceleration at short period S_s (g) — ASCE 7 Ch. 22 maps (§11.4.1)",
        gt=0,
        le=5,
    )
    S1: Optional[float] = Field(
        default=None,
        description="ASCE 7-10 mapped MCE_R spectral acceleration at 1 s S_1 (g) — ASCE 7 Ch. 22 maps (§11.4.1)",
        gt=0,
        le=5,
    )
    site_class: Literal["A", "B", "C", "D", "E", "F"] = Field(
        default="D",
        description="ASCE 7-10 site class (Table 20.3-1): A hard rock, B rock, C very dense soil, D stiff soil, E soft clay, F site-specific study required (refused)",
    )
    R: float = Field(
        default=8.0,
        description="ASCE 7-10 response modification factor R (Table 12.2-1) — e.g. 8 special steel moment frame, 5 special RC moment frame, 3 ordinary systems; confirm against Table 12.2-1 for the system. Give this OR ductility (with system), not both",
        gt=0,
        le=12,
    )
    ductility: Literal["special", "intermediate", "ordinary"] | None = Field(
        default=None,
        description="H9 — ASCE 7 detailing class: R is looked up from Table 12.2-1 for the named system + this ductility instead of being given. Give this (with system) OR R, not both (there is no intermediate concentrically-braced row — that combination is refused)",
    )
    Ie: float = Field(
        default=1.0,
        description="ASCE 7-10 seismic importance factor I_e (Table 11.5-1) — 1.0 risk category II, 1.25 III, 1.5 IV",
        gt=0,
        le=2,
    )
    W: Optional[float] = Field(
        default=None,
        description="ASCE 7-10 effective seismic weight W (kN) — dead load plus the applicable portions of other loads (§12.7.2). In the unit given by force_unit (default kN); at most 1,000,000,000 kN in either unit",
        gt=0,
        le=1_000_000_000_000,
    )
    force_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit W is given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed. Applies to the ASCE 7 total W only — the storey loads stay in kN (ASCE 7) or tonnes (EC8), and the EC8 mass stays in tonnes",
    )
    hn: Optional[float] = Field(
        default=None,
        description="ASCE 7-10 structural height h_n (m) — for the approximate period when T is not supplied. In the unit given by length_unit (default m); at most 1000 m in either unit",
        gt=0,
        le=1_000_000,
    )
    length_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit hn, height and the storey heights are given in: 'm' (default) or 'mm' as the exam drawing states them. Converted explicitly in the steps, never silently assumed",
    )
    T: Optional[float] = Field(
        default=None,
        description="ASCE 7-10 fundamental period T (s) — supply from analysis, or leave blank to estimate T_a = C_t·h_n^x (Table 12.8-2)",
        gt=0,
        le=10,
    )
    TL: Optional[float] = Field(
        default=None,
        description="ASCE 7-10 long-period transition period T_L (s) — Ch. 22 maps (2–12 s); needed only when T exceeds it, for the long-period C_s branch",
        gt=0,
        le=20,
    )
    system: Literal["steel_moment", "concrete_moment", "steel_braced", "other"] = Field(
        default="other",
        description="Structural system for the approximate period: steel_moment (C_t = 0.0724, x = 0.8), concrete_moment (0.0466, 0.9), steel_braced — eccentrically braced frames (0.0731, 0.75), other (0.0488, 0.75) — ASCE 7-10 Table 12.8-2 (SI, h_n in m) / EN 1998-1 §4.3.3.2.2 (C_t = 0.085 / 0.075 / 0.05, exponent 3/4)",
    )

    # ── EN 1998-1 ───────────────────────────────────────────────────────────
    ag: Optional[float] = Field(
        default=None,
        description="EN 1998-1 design ground acceleration on type A ground a_g (g) — a_g = γ_I·a_gR, i.e. already including the importance factor",
        gt=0,
        le=5,
    )
    ground_type: Literal["A", "B", "C", "D", "E", "S1", "S2"] = Field(
        default="C",
        description="EN 1998-1 ground type (§3.1.2, Table 3.2): A–E by the stratigraphic profile; S1/S2 are special ground types needing a site-specific spectrum (refused)",
    )
    q: float = Field(
        default=4.0,
        description="EN 1998-1 behaviour factor q — depends on the structural system and ductility class (§5–§7); confirm for the system, do not guess it",
        gt=0,
        le=10,
    )
    mass: Optional[float] = Field(
        default=None,
        description="EN 1998-1 total mass of the building m (tonnes) — the mass in the seismic design situation (§3.2.4)",
        gt=0,
        le=1e9,
    )
    height: Optional[float] = Field(
        default=None,
        description="EN 1998-1 building height H (m) — for the approximate period T_1 = C_t·H^(3/4) when T1 is not supplied (buildings up to 40 m). In the unit given by length_unit (default m); at most 1000 m in either unit",
        gt=0,
        le=1_000_000,
    )
    T1: Optional[float] = Field(
        default=None,
        description="EN 1998-1 fundamental period T_1 (s) — supply from analysis, or leave blank to estimate C_t·H^(3/4)",
        gt=0,
        le=10,
    )
    n_storeys: int = Field(
        default=1,
        description="Number of storeys above the base — sets the EC8 correction factor λ (0.85 where T_1 ≤ 2·T_C and more than two storeys, else 1.0)",
        ge=1,
        le=200,
    )

    # ── Storey distribution (both codes, optional) ──────────────────────────
    storeys: Optional[list[Storey]] = Field(
        default=None,
        description="Storeys for the vertical distribution of the base shear: each with height above the base (m) and seismic weight (kN, ASCE 7) or mass (tonnes, EC8). The loads must sum to the total W / m within 1%, or the run is refused.",
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "SeismicBaseShearInput":
        if self.code == "ASCE7":
            # H10 — the seismic weight may be given directly or derived from
            # the storey loads (their sum).
            missing = [n for n, v in (("Ss", self.Ss), ("S1", self.S1)) if v is None]
            if self.W is None and self.storeys is None:
                missing.append("W (or storeys, from which W is derived)")
            if missing:
                raise ValueError(f"code='ASCE7' requires {', '.join(missing)}")
            if self.T is None and self.hn is None:
                raise ValueError("code='ASCE7' requires the period T or the height hn (to estimate T_a)")
            # H9 — one R path: a direct R or the Table 12.2-1 lookup.
            if self.ductility is not None:
                if self.system == "other":
                    raise ValueError("the R lookup needs a named system (steel_moment, concrete_moment or steel_braced) — 'other' has no Table 12.2-1 row")
                if "R" in self.model_fields_set:
                    raise ValueError("give the response modification factor R OR the ductility (with system) for the Table 12.2-1 lookup — not both")
                # Fail fast on a combination the table has no row for (there
                # is no intermediate concentrically-braced row).
                from omniciv_compute.core.derivations import seismic_r_lookup

                try:
                    seismic_r_lookup(self.system, self.ductility)
                except ValueError as exc:
                    raise ValueError(str(exc)) from exc
        else:  # EC8
            missing = [n for n, v in (("ag", self.ag), ("mass", self.mass)) if v is None]
            if missing:
                raise ValueError(f"code='EC8' requires {', '.join(missing)}")
            if self.T1 is None and self.height is None:
                raise ValueError("code='EC8' requires the period T1 or the height (to estimate T_1)")
        if self.storeys is not None and len(self.storeys) == 0:
            raise ValueError("storeys, when supplied, must not be empty")
        # H13 — the caps are on the canonical kN / m values.
        if self.W is not None and (self.W / 1000.0 if self.force_unit == "N" else self.W) > 1_000_000_000:
            raise ValueError("the effective seismic weight is at most 1,000,000,000 kN (1,000,000,000,000 N)")
        _heights = [h for h in (self.hn, self.height) if h is not None]
        if self.storeys is not None:
            _heights.extend(float(s.height) for s in self.storeys)
        if self.length_unit == "mm" and any(h / 1000.0 > 1000 for h in _heights):
            raise ValueError("a height is at most 1000 m (1,000,000 mm)")
        return self
