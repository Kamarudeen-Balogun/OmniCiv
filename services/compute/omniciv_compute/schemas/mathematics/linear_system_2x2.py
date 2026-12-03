"""Input schema for ``math.linear_system_2x2`` — solving two simultaneous
equations by elimination and matrices (Kreyszig, *Advanced Engineering
Mathematics*, Part B, Ch. 7).

Scope (v0.1.0)
--------------
* ``a1``, ``b1``, ``c1`` — the first equation a₁x + b₁y = c₁.
* ``a2``, ``b2``, ``c2`` — the second equation a₂x + b₂y = c₂.
* A unique solution exists exactly when det A = a₁b₂ − b₁a₂ ≠ 0. A zero
  determinant is refused: the equations are not independent (no solution,
  or infinitely many) — in a structure, usually a mechanism.

Inputs
------
* ``a1``, ``b1``, ``c1``, ``a2``, ``b2``, ``c2`` — the six coefficients
  of the two equations (dimensionless).
"""
from __future__ import annotations

from pydantic import BaseModel, Field, model_validator


class LinearSystem2x2Input(BaseModel):
    a1: float = Field(description="Coefficient of x in equation (1)", ge=-1_000_000, le=1_000_000)
    b1: float = Field(description="Coefficient of y in equation (1)", ge=-1_000_000, le=1_000_000)
    c1: float = Field(description="Right-hand side of equation (1)", ge=-1_000_000, le=1_000_000)
    a2: float = Field(description="Coefficient of x in equation (2)", ge=-1_000_000, le=1_000_000)
    b2: float = Field(description="Coefficient of y in equation (2)", ge=-1_000_000, le=1_000_000)
    c2: float = Field(description="Right-hand side of equation (2)", ge=-1_000_000, le=1_000_000)

    @model_validator(mode="after")
    def _nonsingular(self) -> "LinearSystem2x2Input":
        det = self.a1 * self.b2 - self.b1 * self.a2
        scale = max(abs(self.a1 * self.b2), abs(self.b1 * self.a2))
        if abs(det) <= 1e-12 * scale:
            raise ValueError(
                "determinant is zero — the equations are not independent: no unique solution "
                "(no solution, or infinitely many). In a structure that is usually a mechanism."
            )
        return self
