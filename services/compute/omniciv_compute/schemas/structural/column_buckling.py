"""Input schema for `struct.column_buckling` — elastic critical (Euler) buckling
load of an axially loaded column (Euler theory; slenderness per BS EN 1993-1-1).

An ideal, initially-straight, axially-loaded column of length ``L`` and flexural
rigidity ``E·I`` buckles elastically at the Euler critical load. The engine derives,
showing every step,

    effective length     L_e = K·L              (K from the end conditions)
    radius of gyration   r   = √(I / A)
    slenderness ratio    λ   = L_e / r
    critical load        P_cr = π²·E·I / L_e²
    critical stress      σ_cr = P_cr / A = π²·E / λ²

The minor-axis second moment of area governs — enter ``I`` for the axis about which
the column is free to buckle. Supply the yield strength ``f_y`` to test whether the
column is slender enough for elastic (Euler) buckling to govern, or short enough
that it squashes/yields first (where Euler over-predicts the capacity).

Units: ``E`` in GPa, ``I`` in mm⁴, ``A`` in mm², ``L`` in mm. The engine reports
``P_cr`` in kN and ``σ_cr`` in MPa (E in GPa = kN/mm² gives P_cr directly in kN).
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class ColumnBucklingInput(BaseModel):
    E: float = Field(
        description="Modulus of elasticity E (GPa) — e.g. 200 steel, 70 aluminium, 30 concrete, 11 timber",
        gt=0,
        le=1_000,
    )
    I: float = Field(
        description="Second moment of area I about the buckling axis (mm⁴) — the minor axis governs",
        gt=0,
        le=1e12,
    )
    A: float = Field(description="Cross-sectional area A (mm²)", gt=0, le=1e7)
    L: float = Field(description="Unbraced column length L (mm)", gt=0, le=1e6)
    end_condition: Literal["pinned_pinned", "fixed_fixed", "fixed_pinned", "fixed_free"] = Field(
        default="pinned_pinned",
        description=(
            "End restraint, fixing the effective-length factor K (theoretical): "
            "pinned–pinned K=1.0, fixed–fixed K=0.5, fixed–pinned K=0.7, "
            "fixed–free (cantilever) K=2.0."
        ),
    )
    yield_strength: float | None = Field(
        default=None,
        description=(
            "Yield (or 0.2% proof) strength f_y (MPa) — supply to check whether the "
            "column is slender enough for elastic buckling to govern (σ_cr ≤ f_y) or "
            "squashes first; omit to skip the check"
        ),
        gt=0,
        le=2_000,
    )
