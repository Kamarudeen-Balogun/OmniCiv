"""Input schema for `hyd.pipe_flow` — head loss in a pressurised (full-bore) pipe,
for **any pipe / fluid configuration** and solving for **whichever quantity is
unknown**.

Two head-loss laws, both in routine engineering use:

* **Darcy–Weisbach** (``method = "darcy"``) — the physically general law
  ``hf = f·(L/D)·V²/2g`` for any Newtonian fluid. The friction factor ``f`` is
  ``64/Re`` in laminar flow and, in turbulent flow, the Colebrook–White implicit
  relation (solved iteratively) or its explicit Swamee–Jain approximation. Needs
  the absolute roughness ``roughness`` (ε) and the kinematic viscosity ``nu``.
* **Hazen–Williams** (``method = "hazen_williams"``) — the empirical water-only
  law ``hf = 10.67·L·Q^1.852 / (C^1.852·D^4.87)`` (SI). Needs the roughness
  coefficient ``hw_C``; valid for water near 15–20 °C in turbulent flow.

Solve-for
---------
* ``head_loss`` — the head loss down the pipe from a known discharge / velocity
  and diameter (the default, closed-form; Darcy still iterates for f).
* ``flow``      — the discharge a known available head can drive through a known
  pipe (implicit — solved by bisection on the monotone hf(V); Hazen–Williams has
  a closed form used as the bracket, then refined).
* ``diameter``  — the smallest pipe that keeps the head loss within a budget for
  a known discharge (implicit — bisection on the monotone hf(D)).

Minor (local) losses from fittings are added as ``ΣK·V²/2g`` via ``minor_K``.

SI units throughout: lengths L, D in m; discharge Q in m³/s; velocity V in m/s;
absolute roughness ε in **mm** (converted internally); kinematic viscosity ν in
m²/s (water at 20 °C ≈ 1.004e-6); head loss in m. Inputs that cannot pose the
chosen question, or a non-physical pipe, are rejected rather than guessed.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class PipeFlowInput(BaseModel):
    # ── Law & question ─────────────────────────────────────────────────────────
    method: Literal["darcy", "hazen_williams"] = Field(
        default="darcy",
        description="darcy = Darcy–Weisbach with Colebrook–White/Swamee–Jain f (any fluid) · hazen_williams = empirical water-only law",
    )
    solve_for: Literal["head_loss", "flow", "diameter"] = Field(
        default="head_loss",
        description="head_loss = hf from a known Q/V and D · flow = Q from an available head · diameter = the pipe size for a head budget",
    )
    friction_model: Literal["colebrook", "swamee_jain"] = Field(
        default="colebrook",
        description="Turbulent friction factor for the Darcy method: Colebrook–White (iterated) or the explicit Swamee–Jain approximation",
    )

    # ── Geometry ───────────────────────────────────────────────────────────────
    L: float = Field(
        description="Pipe length L — in the unit given by L_unit (default m); at most 1,000,000 m in either unit",
        gt=0, le=1_000_000_000,
    )
    L_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit L is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )
    D: Optional[float] = Field(
        default=None,
        description="Internal diameter D — the unknown when solving for diameter. In the unit given by D_unit (default m); at most 10 m in either unit",
        gt=0, le=10_000,
    )
    D_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit D is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed. Only applies to a given D; a solved diameter is in m",
    )

    # ── Flow (give discharge Q or mean velocity V for head_loss) ───────────────
    Q: Optional[float] = Field(
        default=None,
        description="Discharge Q — in the unit given by Q_unit (default m³/s); at most 1,000,000 m³/s in either unit",
        gt=0, le=1_000_000_000,
    )
    Q_unit: Literal["m3/s", "L/s"] = Field(
        default="m3/s",
        description="H13 — the unit Q is given in: 'm3/s' (default) or 'L/s' as the exam states it. Converted explicitly in the steps, never silently assumed. Only applies to a given Q; a solved flow is in m³/s",
    )
    V: Optional[float] = Field(
        default=None, description="Mean velocity V (m/s) — an alternative to Q for the head_loss solve", gt=0, le=100,
    )

    # ── Darcy: roughness & fluid ───────────────────────────────────────────────
    roughness: float = Field(
        default=0.0,
        description="Absolute wall roughness ε (mm); 0 = hydraulically smooth. Typical: PVC/drawn 0.0015, commercial steel 0.045, galvanised 0.15, cast iron 0.26, concrete 0.3–3",
        ge=0, le=100,
    )
    nu: float = Field(
        default=1.004e-6,
        description="Kinematic viscosity ν (m²/s); water ≈ 1.31e-6 at 10 °C, 1.004e-6 at 20 °C, 0.658e-6 at 40 °C",
        gt=0, le=1e-2,
    )

    # ── Hazen–Williams ─────────────────────────────────────────────────────────
    hw_C: Optional[float] = Field(
        default=None,
        description="Hazen–Williams roughness coefficient C (higher = smoother). Typical: PVC 150, new steel 120–140, cast iron 100–130, old/tuberculated 60–100",
        gt=0, le=200,
    )

    # ── Minor (local) losses ───────────────────────────────────────────────────
    minor_K: float = Field(
        default=0.0,
        description="Sum of minor-loss coefficients ΣK for fittings, entries, bends and valves; added as ΣK·V²/2g",
        ge=0, le=1000,
    )

    # ── Available head for the flow / diameter solves ──────────────────────────
    hf_available: Optional[float] = Field(
        default=None,
        description="Available (target) total head loss — required when solving for flow or diameter. In the unit given by hf_available_unit (default m); at most 1,000,000 m in either unit",
        gt=0, le=1_000_000_000,
    )
    hf_available_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit hf_available is given in: 'm' (default) or 'mm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "PipeFlowInput":
        # H13 — the length / flow caps are in the canonical units.
        l_m = self.L / 1000.0 if self.L_unit == "mm" else self.L
        if l_m > 1_000_000:
            raise ValueError("the pipe length is at most 1,000,000 m (1,000,000,000 mm)")
        if self.D is not None:
            d_m = self.D / 1000.0 if self.D_unit == "mm" else self.D
            if d_m > 10:
                raise ValueError("the pipe diameter is at most 10 m (10,000 mm)")
        if self.Q is not None:
            q_si = self.Q / 1000.0 if self.Q_unit == "L/s" else self.Q
            if q_si > 1_000_000:
                raise ValueError("the discharge is at most 1,000,000 m³/s")
        if self.hf_available is not None:
            h_m = self.hf_available / 1000.0 if self.hf_available_unit == "mm" else self.hf_available
            if h_m > 1_000_000:
                raise ValueError("the available head is at most 1,000,000 m (1,000,000,000 mm)")
        hw = self.method == "hazen_williams"
        if hw and self.hw_C is None:
            raise ValueError("the Hazen–Williams method requires the roughness coefficient hw_C")

        if self.solve_for == "head_loss":
            if self.D is None:
                raise ValueError("solving for head loss requires the diameter D")
            if self.Q is None and self.V is None:
                raise ValueError("solving for head loss requires the discharge Q or the mean velocity V")
        elif self.solve_for == "flow":
            if self.D is None:
                raise ValueError("solving for flow requires the diameter D")
            if self.hf_available is None:
                raise ValueError("solving for flow requires the available head loss hf_available")
        elif self.solve_for == "diameter":
            if self.Q is None:
                raise ValueError("solving for the diameter requires the discharge Q")
            if self.hf_available is None:
                raise ValueError("solving for the diameter requires the available head loss hf_available")
        return self
