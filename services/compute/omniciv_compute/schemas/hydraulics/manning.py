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
        description="Bottom width b — trapezoidal/rectangular sections. In the unit given by b_unit (default m); at most 1000 m in either unit",
        ge=0,
        le=1_000_000,
    )
    b_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit b is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )
    side_slope: float = Field(
        default=0.0,
        description="Side slope z as horizontal run per unit rise (z H : 1 V); 0 = vertical walls",
        ge=0,
        le=10,
    )
    diameter: Optional[float] = Field(
        default=None,
        description="Pipe diameter D — circular sections only. In the unit given by diameter_unit (default m); at most 100 m in either unit",
        gt=0,
        le=100_000,
    )
    diameter_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit diameter is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Flow parameters (the unknown one is optional, per solve_for) ───────────
    y: Optional[float] = Field(
        default=None,
        description="Flow (normal) depth y — in the unit given by y_unit (default m); at most 100 m in either unit",
        gt=0, le=100_000,
    )
    y_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit y is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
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
        description="Target discharge Q — required when solving for normal_depth/slope/roughness. In the unit given by target_Q_unit (default m³/s); at most 100,000 m³/s in either unit",
        gt=0,
        le=100_000_000,
    )
    target_Q_unit: Literal["m3/s", "L/s"] = Field(
        default="m3/s",
        description="H13 — the unit target_Q is given in: 'm3/s' (default) or 'L/s' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "ManningChannelInput":
        # H13 — the length / flow caps are in the canonical units.
        b_m = self.b / 1000.0 if self.b_unit == "mm" else self.b
        if b_m > 1000:
            raise ValueError("the bottom width is at most 1000 m (1,000,000 mm)")
        if self.diameter is not None:
            d_m = self.diameter / 1000.0 if self.diameter_unit == "mm" else self.diameter
            if d_m > 100:
                raise ValueError("the pipe diameter is at most 100 m (100,000 mm)")
        if self.y is not None:
            y_m = self.y / 1000.0 if self.y_unit == "mm" else self.y
            if y_m > 100:
                raise ValueError("the flow depth is at most 100 m (100,000 mm)")
        if self.target_Q is not None:
            q_si = self.target_Q / 1000.0 if self.target_Q_unit == "L/s" else self.target_Q
            if q_si > 100_000:
                raise ValueError("the target discharge is at most 100,000 m³/s")
        # 1) The section geometry must be well-posed for the chosen shape.
        if self.shape == "circular":
            if self.diameter is None or self.diameter <= 0:
                raise ValueError("circular section requires a positive diameter D")
            if self.y is not None and y_m > d_m:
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
