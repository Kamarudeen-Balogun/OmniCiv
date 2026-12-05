"""Input schema for `struct.column_buckling` — buckling of an axially loaded
compression member: the elastic critical (Euler) load and, on top of it, the real
code design resistance (BS EN 1993-1-1 §6.3.1 and AISC 360 §E3).

An ideal, initially-straight, axially-loaded column of length ``L`` and flexural
rigidity ``E·I`` buckles elastically at the Euler critical load. The engine derives,
showing every step,

    effective length     L_e = K·L              (K from the end conditions)
    radius of gyration   r   = √(I / A)
    slenderness ratio    λ   = L_e / r
    critical load        P_cr = π²·E·I / L_e²
    critical stress      σ_cr = P_cr / A = π²·E / λ²

Three orthogonal choices generalise the module (each defaulting to the original
Euler / direct-section / capacity path):

* **method** — ``euler`` (ideal elastic), ``ec3`` (Eurocode reduction curve →
  χ, N_b,Rd) or ``aisc`` (AISC 360 → F_cr, φP_n). Codes need a yield strength.
* **shape** — ``custom`` (type I and A directly) or a real cross-section entered by
  its dimensions: ``rectangular`` (b, h), ``solid_circular`` (D) or
  ``hollow_circular`` (D, t). The minor-axis I governs buckling.
* **solve_for** — ``capacity`` (the buckling load/resistance at a given length) or
  ``max_length`` (the design inverse: the longest column that still carries a
  target load — closed-form for Euler, iterative for the code curves).

Units: ``E`` in GPa, ``I`` in mm⁴, ``A``/dimensions in mm²/mm, ``L`` in mm, loads in
kN, strengths in MPa. The engine reports ``P_cr``/``N_b,Rd``/``φP_n`` in kN and
stresses in MPa (E in GPa = kN/mm² gives loads directly in kN).
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class ColumnBucklingInput(BaseModel):
    E: float = Field(
        description="Modulus of elasticity E (GPa) — e.g. 200 steel, 70 aluminium, 30 concrete, 11 timber",
        gt=0,
        le=1_000,
    )

    # --- Cross-section -------------------------------------------------------
    shape: Literal["custom", "rectangular", "solid_circular", "hollow_circular"] = Field(
        default="custom",
        description=(
            "How the section is entered. 'custom' takes I and A directly (default); "
            "the others derive them from real dimensions: 'rectangular' (b, h), "
            "'solid_circular' (D), 'hollow_circular' (D, t). The minor-axis I governs."
        ),
    )
    I: Optional[float] = Field(
        default=None,
        description="Second moment of area I about the buckling (minor) axis (mm⁴) — required for shape='custom'",
        gt=0,
        le=1e12,
    )
    A: Optional[float] = Field(
        default=None,
        description="Cross-sectional area A (mm²) — required for shape='custom'",
        gt=0,
        le=1e7,
    )
    length_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit width_b, height_h, D, t and L are given in: 'mm' (default) or 'm' as the exam drawing states them. Converted explicitly in the steps, never silently assumed. I and A stay in mm⁴/mm² — they come from the section tables",
    )
    width_b: Optional[float] = Field(
        default=None, description="Rectangle width b (mm) — required for shape='rectangular'; in the unit given by length_unit", gt=0, le=1e4
    )
    height_h: Optional[float] = Field(
        default=None, description="Rectangle depth h (mm) — required for shape='rectangular'; in the unit given by length_unit", gt=0, le=1e4
    )
    D: Optional[float] = Field(
        default=None, description="Outer diameter D (mm) — required for circular shapes; in the unit given by length_unit", gt=0, le=1e4
    )
    t: Optional[float] = Field(
        default=None, description="Wall thickness t (mm) — required for shape='hollow_circular' (t < D/2); in the unit given by length_unit", gt=0, le=1e4
    )

    # --- Length & restraint --------------------------------------------------
    L: Optional[float] = Field(
        default=None,
        description="Unbraced column length L (mm) — required except when solve_for='max_length' (then it is the unknown); in the unit given by length_unit",
        gt=0,
        le=1e6,
    )
    end_condition: Literal["pinned_pinned", "fixed_fixed", "fixed_pinned", "fixed_free"] = Field(
        default="pinned_pinned",
        description=(
            "End restraint, fixing the effective-length factor K (theoretical): "
            "pinned–pinned K=1.0, fixed–fixed K=0.5, fixed–pinned K=0.7, "
            "fixed–free (cantilever) K=2.0."
        ),
    )

    # --- Method / code -------------------------------------------------------
    method: Literal["euler", "ec3", "aisc"] = Field(
        default="euler",
        description=(
            "Which buckling model: 'euler' (ideal elastic P_cr — default), 'ec3' "
            "(BS EN 1993-1-1 §6.3.1 reduction curve → χ, N_b,Rd) or 'aisc' "
            "(AISC 360 §E3 → F_cr, φP_n). 'ec3'/'aisc' require a yield strength."
        ),
    )
    yield_strength: Optional[float] = Field(
        default=None,
        description=(
            "Yield (or 0.2% proof) strength f_y / F_y (MPa). Required for method "
            "'ec3'/'aisc'. For 'euler' it is optional and drives the short-column "
            "check (whether σ_cr ≤ f_y so elastic buckling governs). "
            "In the unit given by stress_unit (default MPa); at most 2000 MPa in either unit."
        ),
        gt=0,
        le=2_000_000,
    )
    stress_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit yield_strength is given in: 'MPa' (default) or 'kPa' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    buckling_curve: Literal["a0", "a", "b", "c", "d"] = Field(
        default="c",
        description=(
            "EC3 buckling curve fixing the imperfection factor α "
            "(a0=0.13, a=0.21, b=0.34, c=0.49, d=0.76). Used only for method='ec3'. "
            "The curve is chosen from EN 1993-1-1 Table 6.2 by section type/axis."
        ),
    )
    gamma_m1: float = Field(
        default=1.0,
        description="EC3 partial factor γ_M1 for member buckling (default 1.0). Used only for method='ec3'.",
        gt=0,
        le=2.0,
    )

    # --- What to solve for ---------------------------------------------------
    solve_for: Literal["capacity", "max_length"] = Field(
        default="capacity",
        description=(
            "'capacity' (default): the buckling load/resistance at the given length. "
            "'max_length': the longest column that still carries target_load."
        ),
    )
    axial_load: Optional[float] = Field(
        default=None,
        description="Applied design axial load N_Ed / P_u (kN) — optional; when given in capacity mode a utilisation check is reported. In the unit given by force_unit (default kN); at most 1,000,000 kN in either unit",
        gt=0,
        le=1_000_000_000,
    )
    target_load: Optional[float] = Field(
        default=None,
        description="Target axial load the column must carry (kN) — required when solve_for='max_length'. In the unit given by force_unit (default kN); at most 1,000,000 kN in either unit",
        gt=0,
        le=1_000_000_000,
    )
    force_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit axial_load and target_load are given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    @model_validator(mode="after")
    def _check_mode_inputs(self) -> "ColumnBucklingInput":
        # H13 — the strength/load caps are on the canonical MPa / kN values.
        if self.yield_strength is not None and (
            self.yield_strength / 1000.0 if self.stress_unit == "kPa" else self.yield_strength
        ) > 2000:
            raise ValueError("the yield strength is at most 2000 MPa (2,000,000 kPa)")
        for _load in (self.axial_load, self.target_load):
            if _load is not None and (
                _load / 1000.0 if self.force_unit == "N" else _load
            ) > 1_000_000:
                raise ValueError("the axial load is at most 1,000,000 kN (1,000,000,000 N)")
        # Section inputs must match the chosen shape.
        if self.shape == "custom":
            if self.I is None or self.A is None:
                raise ValueError("shape='custom' requires both I and A")
        elif self.shape == "rectangular":
            if self.width_b is None or self.height_h is None:
                raise ValueError("shape='rectangular' requires width_b and height_h")
        elif self.shape == "solid_circular":
            if self.D is None:
                raise ValueError("shape='solid_circular' requires the diameter D")
        elif self.shape == "hollow_circular":
            if self.D is None or self.t is None:
                raise ValueError("shape='hollow_circular' requires the diameter D and wall thickness t")
            if self.t >= self.D / 2.0:
                raise ValueError("wall thickness t must be less than D/2 (a positive bore is required)")

        # Code methods need a yield strength.
        if self.method in ("ec3", "aisc") and self.yield_strength is None:
            raise ValueError(f"method='{self.method}' requires a yield strength (yield_strength)")

        # The unknown depends on solve_for.
        if self.solve_for == "capacity":
            if self.L is None:
                raise ValueError("solve_for='capacity' requires the column length L")
        else:  # max_length
            if self.target_load is None:
                raise ValueError("solve_for='max_length' requires target_load")
        return self
