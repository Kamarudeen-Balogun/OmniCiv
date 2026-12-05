"""Input schema for ``trn.highway_capacity`` — capacity and level of service
(LOS) of a basic freeway or multilane highway segment (Highway Capacity
Manual, 6th edition, Chapter 12 for basic freeway and multilane highway
segments (multilane was Chapter 14 in the 5th/2010 edition).

Method (HCM, US customary — speeds in mph, flows in passenger cars per
hour per lane)
------------------------------------------------------------------------
* Heavy-vehicle factor, from the truck/RV shares and terrain when it is
  not supplied directly::

      f_HV = 1 / (1 + P_T·(E_T − 1) + P_R·(E_R − 1))

  with passenger-car equivalents E_T / E_R by terrain — level 1.5 / 1.2,
  rolling 2.5 / 2.0, mountainous 4.5 / 4.0 (HCM Chapter 12 equivalents).
  Supply ``heavy_vehicle_factor`` directly to use a measured value instead.
* Demand flow rate (passenger cars per hour per lane)::

      v_p = V / (PHF · N · f_HV · f_p)

  V is the hourly volume, PHF the peak-hour factor, N the number of lanes
  in the direction, f_p the driver-population factor (1.0 for familiar
  drivers, the default).
* Free-flow speed: supply ``free_flow_speed`` directly, or supply
  ``base_free_flow_speed`` with the adjustment values (lane width,
  lateral clearance, number of lanes, interchange density) — FFS is the
  base speed less the adjustments.
* Capacity per lane depends on the free-flow speed (HCM capacity table):
  basic freeway — FFS 75/70 mph → 2,400, 65 → 2,350, 60 → 2,300,
  55 → 2,250 pc/h/ln; multilane — 60 → 2,200, 55 → 2,100, 50 → 2,000,
  45 → 1,900 pc/h/ln. A free-flow speed below the table's floor is
  outside this method's scope (anomaly, not a guessed capacity).
* Volume-to-capacity ratio v/c = v_p / capacity. Density D = v_p / S,
  where the operating speed S is taken as the free-flow speed — see the
  limitation below. LOS follows the HCM density thresholds
  (pc/mi/ln): A ≤ 11, B ≤ 18, C ≤ 26, D ≤ 35, E ≤ 45, F > 45 or v/c > 1.

Limitation, stated plainly
---------------------------
The HCM speed–flow curve (speed falling as flow approaches capacity) is
**not** modelled: density is computed at the free-flow speed, so near
capacity the true density — and the true LOS — can be worse than
reported. Treat a LOS computed close to a threshold, or with v/c above
about 0.85, as indicative, not definitive. Weaving sections, ramps,
merge/diverge areas and intersections are outside this module entirely
(HCM Chapters 13–15 and 19–23) — do not use it for them.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from ..shared_derivations import HcmGeometry


class HighwayCapacityInput(BaseModel):
    facility_type: Literal["freeway", "multilane"] = Field(
        default="freeway",
        description="freeway = basic freeway segment (HCM Ch. 12); multilane = multilane highway segment (HCM Ch. 12). Weaving, ramps and intersections are out of scope.",
    )
    volume: float = Field(
        description="Hourly demand volume V in the direction of travel (veh/h)",
        gt=0, le=100_000,
    )
    phf: float = Field(
        default=0.92,
        description="Peak-hour factor PHF (default 0.92 — an assumption, supply the measured value when known)",
        gt=0, le=1,
    )
    num_lanes: int = Field(
        description="Number of lanes N in the direction of travel",
        ge=1, le=12,
    )
    driver_population_factor: float = Field(
        default=1.0,
        description="Driver-population factor f_p (1.0 for familiar/commuter drivers; lower for recreational traffic)",
        gt=0, le=1,
    )
    # ── Heavy vehicles ─────────────────────────────────────────────────────
    heavy_vehicle_factor: Optional[float] = Field(
        default=None,
        description="Heavy-vehicle factor f_HV directly (0 < f_HV ≤ 1). When supplied it wins over the truck/RV shares below.",
        gt=0, le=1,
    )
    pct_trucks: float = Field(
        default=0.0, description="Trucks as a percentage of the volume P_T (%)", ge=0, le=100,
    )
    pct_rvs: float = Field(
        default=0.0, description="Recreational vehicles as a percentage of the volume P_R (%)", ge=0, le=100,
    )
    terrain: Literal["level", "rolling", "mountainous"] = Field(
        default="level",
        description="Terrain for the passenger-car equivalents (level: E_T 1.5 / E_R 1.2; rolling: 2.5 / 2.0; mountainous: 4.5 / 4.0)",
    )
    # ── Free-flow speed ────────────────────────────────────────────────────
    free_flow_speed: Optional[float] = Field(
        default=None, description="Free-flow speed FFS (mph), measured or given directly", gt=0, le=100,
    )
    base_free_flow_speed: Optional[float] = Field(
        default=None, description="Base free-flow speed BFFS (mph) before adjustments; FFS = BFFS − adjustments", gt=0, le=100,
    )
    lane_width_adj: float = Field(
        default=0.0, description="Lane-width adjustment f_LW (mph) subtracted from BFFS", ge=0, le=20,
    )
    lateral_clearance_adj: float = Field(
        default=0.0, description="Lateral-clearance adjustment f_LC (mph) subtracted from BFFS", ge=0, le=20,
    )
    num_lanes_adj: float = Field(
        default=0.0, description="Number-of-lanes adjustment f_N (mph) subtracted from BFFS", ge=0, le=20,
    )
    interchange_density_adj: float = Field(
        default=0.0, description="Interchange-density adjustment f_ID (mph) subtracted from BFFS (freeway only)", ge=0, le=20,
    )
    geometry: HcmGeometry | None = Field(
        default=None,
        description="H9 — the segment geometry (lane width, lateral clearance, lanes, interchange density): the four HCM adjustments f_LW/f_LC/f_N/f_ID are looked up from the HCM 6th Ch. 12 tables instead of being given. Give this with base_free_flow_speed, and leave the four adjustments at 0",
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "HighwayCapacityInput":
        if (self.free_flow_speed is None) == (self.base_free_flow_speed is None):
            raise ValueError(
                "supply exactly one of free_flow_speed (direct) or "
                "base_free_flow_speed (with adjustments)"
            )
        if self.geometry is not None:
            if self.base_free_flow_speed is None:
                raise ValueError("the geometry lookup needs base_free_flow_speed (the adjustments are subtracted from it) — free_flow_speed leaves nothing to adjust")
            if self.geometry.num_lanes != self.num_lanes:
                raise ValueError("the geometry lanes must equal num_lanes — both are the lanes in one direction")
            if any(v != 0.0 for v in (self.lane_width_adj, self.lateral_clearance_adj, self.num_lanes_adj, self.interchange_density_adj)):
                raise ValueError("give the four adjustments EITHER from the geometry lookup OR directly — not both")
        if self.pct_trucks + self.pct_rvs > 100:
            raise ValueError("truck and RV shares together cannot exceed 100%")
        return self
