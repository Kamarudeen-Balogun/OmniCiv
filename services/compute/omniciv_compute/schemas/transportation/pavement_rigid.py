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

from pydantic import BaseModel, Field


class PavementRigidInput(BaseModel):
    # ── Standard ────────────────────────────────────────────────────────────
    code: Literal["AASHTO"] = Field(
        default="AASHTO",
        description="Design standard: AASHTO 1993 Guide for Design of Pavement Structures (rigid design; Westergaard load-stress theory). No other closed-form path is implemented (see module docstring).",
    )

    # ── Slab and subgrade ───────────────────────────────────────────────────
    E: float = Field(default=30000.0, description="Concrete elastic modulus E (MPa)", gt=0, le=100000)
    h: float = Field(description="Slab thickness h (mm)", gt=0, le=1000)
    k: float = Field(description="Modulus of subgrade reaction k (MPa/mm) — textbook value ≈ 0.05 MPa/mm for a CBR 7.5% subgrade", gt=0, le=10)
    mu: float = Field(default=0.15, description="Poisson's ratio of the concrete μ", ge=0, lt=0.5)

    # ── Load and strength ───────────────────────────────────────────────────
    P: float = Field(description="Wheel load P (kN)", gt=0, le=10000)
    a: float = Field(default=150.0, description="Contact radius of the wheel load a (mm)", gt=0, le=1000)
    f_r: float = Field(description="Concrete flexural strength f_r, modulus of rupture (MPa)", gt=0, le=100)
