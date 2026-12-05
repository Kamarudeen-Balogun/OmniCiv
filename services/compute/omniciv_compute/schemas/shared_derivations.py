"""Shared input models for the classroom derivations (H1–H5).

These are the wire shapes the web wizard and the photo path send when a
student gives the givens instead of the finished number. Every field is
optional and every module that accepts one also accepts the direct value —
a direct w_Ed / d / A_s / property set runs exactly as before.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class LoadComponent(BaseModel):
    """One component load, in the design load's unit (kN/m², kN/m or kN)."""

    label: str = Field(
        description="Component name, e.g. 'finishes', 'partitions', 'imposed'",
        min_length=1,
        max_length=60,
    )
    kind: Literal["dead", "imposed", "wind", "snow", "roof_live"] = Field(
        description="Load type — dead sums into G_k, imposed into Q_k, wind into W_k",
    )
    value: float = Field(description="Characteristic component load, in the design load's unit")


class LoadBuildup(BaseModel):
    """H1 — component loads to be combined into the design load (and effect).

    The module turns these into G_k/Q_k, the governing code combination
    (w_Ed / w_SLS) and, when a span + support are given, the design effect
    (M_Ed / V_Ed) — as the FIRST worked steps, in classroom order.
    """

    components: list[LoadComponent] = Field(
        description="Component loads — at least one",
        min_length=1,
        max_length=12,
    )
    self_weight: float | None = Field(
        default=None,
        description="Self-weight in the design load's unit, when the module "
        "derives it (slab 25 kN/m³ × h, beam section mass × g) — shown as "
        "its own dead line and added to G_k",
        gt=0,
    )
    self_weight_label: str | None = Field(
        default=None,
        description="Label for the self-weight line, e.g. 'self-weight (25 kN/m³ × 150 mm)'",
        max_length=80,
    )
    span_mm: float | None = Field(
        default=None,
        description="Span in mm — needed when effect is 'moment' or 'shear'",
        gt=0,
    )
    support: Literal[
        "simply_supported", "one_end_continuous", "both_ends_continuous", "cantilever"
    ] = Field(
        default="simply_supported",
        description="Support condition for the single-span elastic effect conversion",
    )
    effect: Literal["none", "moment", "shear"] = Field(
        default="none",
        description="Effect to derive from the design load: 'moment' → M_Ed, 'shear' → V_Ed",
    )
    imposed_category: Literal["A", "B", "C", "D", "E", "H"] = Field(
        default="C",
        description="EC0 only: EN 1990 Table A1.1 category of the imposed load, fixing its ψ₀",
    )


class EffectiveDepthInput(BaseModel):
    """H2 — derive the effective depth d from the stated section."""

    h: float = Field(description="Overall depth h, mm", gt=0)
    cover: float = Field(description="Nominal cover to the bar surface, mm", ge=0)
    bar_dia: int = Field(description="Main bar diameter Ø, mm (standard BS 4449 size)")
    layers: Literal[1, 2] = Field(
        default=1,
        description="Reinforcement layers — 1: d = h − cover − Ø/2; 2 (inner layer governs): d = h − cover − 3Ø/2",
    )


class BarSpec(BaseModel):
    """H3 — steel as bars, in the form the question gives it.

    Either a count form ("4T20" → A_s = 1,256 mm²) or a spacing form
    ("T12 @ 150" → A_s = 753 mm² per metre of strip).
    """

    text: str = Field(
        description="Bar specification, e.g. '4T20' or 'T12 @ 150'",
        min_length=1,
        max_length=40,
    )
