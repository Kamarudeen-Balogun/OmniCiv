"""Input schema for `hyd.manning` — uniform (normal) flow in a prismatic open
channel by the Manning equation (Chow, *Open-Channel Hydraulics*).

The module accepts **any common prismatic section** and solves for **whichever
quantity is unknown**:

* Section ``shape`` — ``trapezoidal`` (bottom width ``b`` and side slope
  ``side_slope`` as z H : 1 V), ``rectangular`` (z = 0), ``triangular`` (b = 0),
  or ``circular`` (a pipe / culvert of ``diameter`` D running part-full).
* ``solve_for`` — ``Q`` (discharge from a known depth, the default and the
  classic forward calculation), ``normal_depth`` (find the depth that carries a
  ``target_Q`` — an implicit, iterative solve), ``slope`` (the bed slope needed
  to carry ``target_Q``), or ``roughness`` (the Manning n implied by a gauged
  ``target_Q``).

The quantity being solved for is optional; the rest are required. SI units
throughout: lengths in metres, ``n`` in s·m^(-1/3), slope dimensionless (m/m),
discharge in m³/s. A degenerate section (no area) or an over-full pipe (y > D)
is rejected rather than silently returning a divide-by-zero or a wrong number.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class ManningChannelInput(BaseModel):
    # ── Section geometry ──────────────────────────────────────────────────────
    shape: Literal["trapezoidal", "rectangular", "triangular", "circular"] = Field(
        default="trapezoidal",
        description="Cross-section shape (rectangular = z 0, triangular = b 0)",
    )
    b: float = Field(
        default=0.0,
        description="Bottom width b (m) — trapezoidal/rectangular sections",
        ge=0,
        le=1000,
    )
    side_slope: float = Field(
        default=0.0,
        description="Side slope z as horizontal run per unit rise (z H : 1 V); 0 = vertical walls",
        ge=0,
        le=10,
    )
    diameter: Optional[float] = Field(
        default=None,
        description="Pipe diameter D (m) — circular sections only",
        gt=0,
        le=100,
    )

    # ── Flow parameters (the unknown one is optional, per solve_for) ───────────
    y: Optional[float] = Field(
        default=None, description="Flow (normal) depth y (m)", gt=0, le=100
    )
    n: Optional[float] = Field(
        default=None, description="Manning roughness coefficient n (s·m^(-1/3))", gt=0, le=0.2
    )
    bed_slope: Optional[float] = Field(
        default=None, description="Channel bed slope S (m/m)", gt=0, le=1
    )

    # ── What to solve for ─────────────────────────────────────────────────────
    solve_for: Literal["Q", "normal_depth", "slope", "roughness"] = Field(
        default="Q",
        description="Quantity to solve for; the others must be supplied",
    )
    target_Q: Optional[float] = Field(
        default=None,
        description="Target discharge Q (m³/s) — required when solving for normal_depth/slope/roughness",
        gt=0,
        le=100000,
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "ManningChannelInput":
        # 1) The section geometry must be well-posed for the chosen shape.
        if self.shape == "circular":
            if self.diameter is None or self.diameter <= 0:
                raise ValueError("circular section requires a positive diameter D")
            if self.y is not None and self.y > self.diameter:
                raise ValueError("flow depth y cannot exceed the pipe diameter D")
        elif self.shape == "triangular":
            if self.side_slope <= 0:
                raise ValueError("triangular section requires a positive side slope z")
        elif self.shape == "rectangular":
            if self.b <= 0:
                raise ValueError("rectangular section requires a positive bottom width b")
        else:  # trapezoidal
            if self.b <= 0 and self.side_slope <= 0:
                raise ValueError(
                    "degenerate section: set a positive bottom width b or a positive side slope z"
                )

        # 2) The inputs the chosen solve target depends on must be present.
        if self.solve_for == "Q":
            missing = [
                name
                for name, val in (("flow depth y", self.y), ("roughness n", self.n), ("bed slope S", self.bed_slope))
                if val is None
            ]
            if missing:
                raise ValueError("solving for Q requires " + ", ".join(missing))
        else:
            if self.target_Q is None:
                raise ValueError(f"solving for {self.solve_for} requires a target discharge target_Q")
            if self.solve_for == "normal_depth":
                if self.n is None or self.bed_slope is None:
                    raise ValueError("solving for normal depth requires roughness n and bed slope S")
            elif self.solve_for == "slope":
                if self.y is None or self.n is None:
                    raise ValueError("solving for slope requires the flow depth y and roughness n")
            elif self.solve_for == "roughness":
                if self.y is None or self.bed_slope is None:
                    raise ValueError("solving for roughness requires the flow depth y and bed slope S")
        return self
