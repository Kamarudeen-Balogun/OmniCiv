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


# ── H6–H13 shared input models ──────────────────────────────────────────────
# Same rule as H1–H5: every field is optional and every module that accepts
# one also accepts the direct value — a direct σ_v / M_Ed / R / W18 runs
# exactly as before, with no extra questions asked.


class UpstreamResult(BaseModel):
    """H6 — a result carried forward from another calculation.

    The module checks ``output_key`` against the one it can consume and
    refuses a mismatch by name, so a footing never silently takes a beam's
    moment as its load.
    """

    module_key: str = Field(description="Engine module key of the source calculation, e.g. 'struct.rc_beam_flexure'", min_length=1, max_length=80)
    output_key: str = Field(description="Result key carried forward, e.g. 'R_A' or 'N_Ed'", min_length=1, max_length=60)
    value: float = Field(description="The carried value, in the unit stated")
    unit: str = Field(description="Unit of the carried value, e.g. 'kN' or 'kN·m'", min_length=1, max_length=20)
    label: str | None = Field(default=None, description="Human label for the source result, e.g. 'beam reaction R_A'", max_length=120)


class OverburdenLayer(BaseModel):
    """H7 — one soil layer for the overburden stress at a depth."""

    thickness_m: float = Field(description="Layer thickness, m", gt=0)
    gamma_kn_m3: float = Field(description="Moist unit weight γ, kN/m³ (used above the water table)", gt=0)
    gamma_sat_kn_m3: float | None = Field(default=None, description="Saturated unit weight γ_sat, kN/m³ (used below the water table); when absent the moist weight is used", gt=0)


class OverburdenInput(BaseModel):
    """H7 — derive σ_v, u and σ′_v at a depth from the soil layers."""

    layers: list[OverburdenLayer] = Field(description="Soil layers from the ground surface down — at least one, reaching the depth", min_length=1, max_length=10)
    depth_m: float = Field(description="Depth of interest, m", ge=0)
    water_table_m: float | None = Field(default=None, description="Water-table depth, m (None = dry profile)", ge=0)


class SpanLoadInput(BaseModel):
    """H8 — derive the design effect from a uniform line load on one span."""

    w_kn_m: float = Field(description="Uniform line load w, kN/m (must be positive — a zero load has no effect to calculate)", gt=0)
    span_m: float = Field(description="Span L, m", gt=0)
    support: Literal["simply_supported", "one_end_continuous", "both_ends_continuous", "cantilever"] = Field(default="simply_supported", description="Support condition for the single-span elastic conversion")
    effect: Literal["moment", "shear"] = Field(description="Effect to derive: 'moment' → M, 'shear' → V")


class SectionGeometry(BaseModel):
    """H12 — derive A, I and Z from the section dimensions."""

    shape: Literal["rectangle", "circle"] = Field(description="Section shape")
    b_mm: float | None = Field(default=None, description="Rectangle breadth b, mm", gt=0)
    h_mm: float | None = Field(default=None, description="Rectangle depth h, mm", gt=0)
    d_mm: float | None = Field(default=None, description="Circle diameter d, mm", gt=0)


class IdfCoefficients(BaseModel):
    """H9 — derive the design intensity from local IDF coefficients."""

    a: float = Field(description="IDF coefficient a (local curves, for the chosen return period)", gt=0)
    b: float = Field(description="IDF coefficient b, minutes", ge=0)
    c: float = Field(description="IDF coefficient c", gt=0)
    duration_min: float = Field(description="Storm duration t (= Tc), minutes", gt=0)


class AxleLoad(BaseModel):
    """H9 — one axle load for the 4th-power truck factor."""

    kind: Literal["single", "tandem", "tridem"] = Field(description="Axle configuration")
    load_kn: float = Field(description="Axle load, kN", gt=0)


class SeismicSystemLookup(BaseModel):
    """H9 — look R up from ASCE 7 Table 12.2-1 by system and ductility."""

    system: Literal["steel_moment", "concrete_moment", "steel_braced"] = Field(description="Seismic force-resisting system")
    ductility: Literal["special", "intermediate", "ordinary"] = Field(description="Detailing class (there is no intermediate concentrically-braced row — that combination is refused)")


class HcmGeometry(BaseModel):
    """H9 — derive the HCM free-flow-speed adjustments from the givens."""

    lane_width_ft: float = Field(description="Lane width, ft (table covers ≥ 10 ft)", gt=0)
    lateral_clearance_ft: float = Field(description="Lateral clearance, ft", ge=0)
    num_lanes: int = Field(description="Lanes in one direction (2 or more)", ge=2)
    interchange_density: float = Field(description="Interchange density, ramps per mile (table covers ≤ 2.0)", ge=0)


class TrussDistributedLoad(BaseModel):
    """H10 — a uniform line load along one chord, lumped to its joints."""

    chord: list[str] = Field(description="Joint names along the chord, in order — at least two", min_length=2, max_length=20)
    w_kn_m: float = Field(description="Uniform line load w, kN/m", ge=0)
    start_m: float | None = Field(default=None, description="Load start along the chord, m (default: first joint)")
    end_m: float | None = Field(default=None, description="Load end along the chord, m (default: last joint)")


class RaftColumnLoad(BaseModel):
    """H10 — one column load on a raft, with its plan position."""

    N_kN: float = Field(description="Column load N, kN", ge=0)
    x_mm: float = Field(description="Column x position, mm (from the stated datum)")
    y_mm: float = Field(description="Column y position, mm (from the stated datum)")


class TributaryColumnInput(BaseModel):
    """H10 — derive a column's design axial load from its tributary area."""

    area_m2: float = Field(description="Tributary floor area per storey, m²", gt=0)
    g_k: float = Field(description="Characteristic dead load (floor + finishes + self-weight as given), kN/m²", ge=0)
    q_k: float = Field(description="Characteristic imposed load, kN/m²", ge=0)
    storeys: int = Field(description="Number of storeys carried", ge=1)
    code: Literal["BS8110", "EC2", "ACI"] = Field(default="BS8110", description="Code for the load combination")
    imposed_category: Literal["A", "B", "C", "D", "E", "H"] = Field(default="C", description="EC0 only: EN 1990 Table A1.1 category of the imposed load")
