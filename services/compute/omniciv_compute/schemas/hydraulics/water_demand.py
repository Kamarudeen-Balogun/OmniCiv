"""Input schema for `hyd.water_demand` — average and peak water demand from
population and per-capita use, plus service-reservoir (storage) sizing.

    average daily demand:  ADD = P · q                 (L/day → m³/day)
    grossed-up demand:     ADD_gross = ADD · (1 + losses/100)
    peak-day demand:       Q_peak_day = ADD_gross · f_day
    peak-hour demand:      Q_peak_hour = ADD_gross · f_hour
    service storage:       V = Q_peak_day · storage_days + V_fire

Per-capita use
--------------
The per-capita figure is an ASSUMPTION the user states, never a universal
constant: the default 150 L/person/day is a design assumption for a piped
urban supply, changeable to whatever the scheme's guideline says. For
reference, the WHO domestic water quantity guidance puts basic access at
about 20 L/person/day, intermediate access at about 50, and optimal access
at 100 and above — a scheme's design figure sits above those minima and
depends on the level of service, climate and fittings. The module reports
the figure it used, so the demand can be re-judged against any other one.

Peak factors
------------
The peak-day and peak-hour factors are user-settable multipliers on the
average demand (defaults 1.5 and 2.5 — stated design assumptions, not
measured values for the scheme). They are the factors a design guideline
supplies for the community's size and supply pattern; small communities
peak harder than large ones, so the factors should come from the scheme's
own guideline where one exists.

Storage
-------
Service storage is sized as a number of days of peak-day demand plus an
optional fire reserve (default 0.5 days of peak-day demand + 0 m³ fire
reserve — stated assumptions). This is balancing + emergency storage for a
service reservoir; it is not a source-yield or treatment-plant sizing, and
it does not check whether the source can refill the reservoir — that needs
the source yield, which this module does not take.

SI units throughout: population in persons, per-capita use in L/person/day,
demands in m³/day (and L/s where a flow rate reads better), storage in m³.
"""
from __future__ import annotations

from pydantic import BaseModel, Field


class WaterDemandInput(BaseModel):
    # ── Community ─────────────────────────────────────────────────────────────
    population: int = Field(
        description="Design population P (persons) served by the scheme",
        gt=0, le=100_000_000,
    )

    # ── Per-capita use (an assumption — see the module docstring) ─────────────
    per_capita: float = Field(
        default=150.0,
        description="Per-capita water use q (L/person/day). Default 150 is a DESIGN ASSUMPTION for a piped urban supply — change it to the scheme's guideline figure. WHO guidance: ~20 basic access, ~50 intermediate, 100+ optimal",
        gt=0, le=1000,
    )

    # ── Peak factors (design assumptions, changeable) ─────────────────────────
    peak_day_factor: float = Field(
        default=1.5,
        description="Peak-day factor f_day: maximum-day demand as a multiple of the average-day demand (default 1.5 — a stated design assumption)",
        ge=1, le=5,
    )
    peak_hour_factor: float = Field(
        default=2.5,
        description="Peak-hour factor f_hour: maximum-hour demand as a multiple of the average-day demand (default 2.5 — a stated design assumption)",
        ge=1, le=10,
    )

    # ── Losses / unaccounted-for water ────────────────────────────────────────
    losses_pct: float = Field(
        default=0.0,
        description="Losses and unaccounted-for water as a percentage of the average demand (default 0 — no losses assumed; set the scheme's figure where it is known)",
        ge=0, le=100,
    )

    # ── Storage ───────────────────────────────────────────────────────────────
    storage_days: float = Field(
        default=0.5,
        description="Service storage as days of peak-day demand (default 0.5 days — a stated design assumption)",
        ge=0, le=30,
    )
    fire_storage: float = Field(
        default=0.0,
        description="Fire reserve held in the service reservoir V_fire (m³); 0 = no fire reserve",
        ge=0, le=1_000_000,
    )
