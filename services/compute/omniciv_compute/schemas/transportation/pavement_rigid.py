"""Input schema for ``transport.pavement_rigid`` — Westergaard load stresses
in a concrete pavement slab: slab modulus, thickness, subgrade modulus of
reaction and Poisson's ratio → radius of relative stiffness l (computed,
never taken as a given); wheel load and contact radius → interior, edge
and corner stresses and their ratios against the flexural strength.

Scope (v0.1.0)
--------------
* One method only — Westergaard's closed-form load-stress equations, as
  used in the AASHTO 1993 Guide for Design of Pavement Structures rigid
  design (Chapter 3 background). The PCA thickness-design method (fatigue
  and erosion charts) and the DMRB rigid method (HD 26/06, design charts)
  are chart methods with no verifiable closed form, so they are NOT
  implemented here — the ``code`` field accepts ``"AASHTO"`` only and the
  gap is recorded in the module docstring and in docs/HANDOVER.md.
* The radius of relative stiffness is computed from the slab and subgrade
  stiffness: l = [E·h³ / (12·(1−μ²)·k)]^¼. The equivalent contact radius
  b is computed from the contact radius a (Westergaard: b = √(1.6a²+h²) −
  0.675h when a < 1.724h, else b = a) and is used in the interior and edge
  equations; the corner equation uses the contact radius a itself.
* Interior loading (wheel mid-slab) is the lowest stress; edge and corner
  loads are higher and are always computed alongside it.
* A stress ratio above ~0.45 does NOT fail the slab — it means the
  concrete has a finite fatigue life at that load position, not that it is
  overstressed. The module fails only when a stress exceeds the flexural
  strength; fatigue implications above 0.45 are reported as limitations,
  not as failures.

Inputs
------
* ``E`` — concrete elastic modulus (MPa, default 30,000).
* ``h`` — slab thickness (mm).
* ``k`` — modulus of subgrade reaction (MPa/mm). For the worked road's
  CBR 7.5% subgrade the textbook value is k ≈ 0.05 MPa/mm.
* ``mu`` — Poisson's ratio of the concrete (default 0.15).
* ``P`` — wheel load (kN).
* ``a`` — contact radius of the wheel load (mm, default 150).
* ``f_r`` — concrete flexural strength (modulus of rupture, MPa).
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class PavementRigidInput(BaseModel):
    # ── Standard ────────────────────────────────────────────────────────────
    code: Literal["AASHTO"] = Field(
        default="AASHTO",
        description="Design standard: AASHTO 1993 Guide for Design of Pavement Structures (rigid design; Westergaard load-stress theory). No other closed-form path is implemented (see module docstring).",
    )

    # ── Slab and subgrade ───────────────────────────────────────────────────
    E: float = Field(default=30000.0, description="Concrete elastic modulus E — in the unit given by E_unit (default MPa)", gt=0, le=100_000_000)
    E_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit E is given in: 'MPa' (default) or 'kPa'. Converted explicitly in the steps, never silently assumed",
    )
    h: float = Field(description="Slab thickness h — in the unit given by h_unit (default mm)", gt=0, le=1_000_000)
    h_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit h is given in: 'mm' (default) or 'm'. Converted explicitly in the steps, never silently assumed",
    )
    k: float = Field(description="Modulus of subgrade reaction k (MPa/mm) — textbook value ≈ 0.05 MPa/mm for a CBR 7.5% subgrade", gt=0, le=10)
    mu: float = Field(default=0.15, description="Poisson's ratio of the concrete μ", ge=0, lt=0.5)

    # ── Load and strength ───────────────────────────────────────────────────
    P: float = Field(description="Wheel load P — in the unit given by P_unit (default kN)", gt=0, le=10_000_000)
    P_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit P is given in: 'kN' (default) or 'N'. Converted explicitly in the steps, never silently assumed",
    )
    a: float = Field(default=150.0, description="Contact radius of the wheel load a — in the unit given by a_unit (default mm)", gt=0, le=1_000_000)
    a_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit a is given in: 'mm' (default) or 'm'. Converted explicitly in the steps, never silently assumed",
    )
    f_r: float = Field(description="Concrete flexural strength f_r, modulus of rupture — in the unit given by f_r_unit (default MPa)", gt=0, le=100_000)
    f_r_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit f_r is given in: 'MPa' (default) or 'kPa'. Converted explicitly in the steps, never silently assumed",
    )

    @model_validator(mode="after")
    def _h13_caps(self) -> "PavementRigidInput":
        # H13 — caps are on the canonical values (MPa / mm / kN).
        if (self.E / 1000.0 if self.E_unit == "kPa" else self.E) > 100_000:
            raise ValueError("the elastic modulus is at most 100,000 MPa (100,000,000 kPa)")
        if (self.h * 1000.0 if self.h_unit == "m" else self.h) > 1000:
            raise ValueError("the slab thickness is at most 1000 mm (1 m)")
        if (self.P / 1000.0 if self.P_unit == "N" else self.P) > 10_000:
            raise ValueError("the wheel load is at most 10,000 kN (10,000,000 N)")
        if (self.a * 1000.0 if self.a_unit == "m" else self.a) > 1000:
            raise ValueError("the contact radius is at most 1000 mm (1 m)")
        if (self.f_r / 1000.0 if self.f_r_unit == "kPa" else self.f_r) > 100:
            raise ValueError("the flexural strength is at most 100 MPa (100,000 kPa)")
        return self
