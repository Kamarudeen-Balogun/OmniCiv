"""Input schema for ``svy.levelling`` — differential (spirit) levelling reduction
for **any level-book run**, by **either standard method**, with the arithmetic
checks and optional misclosure adjustment done for you.

A level run is a sequence of staff **stations** (points). Each carries at most one
kind of staff reading in the usual level-book columns:

* **BS** (backsight)  — the first reading from a new instrument set-up; taken on a
  point of known reduced level (the start) or on a change point.
* **IS** (intermediate sight) — any sight between the BS and the FS of a set-up.
* **FS** (foresight)  — the last reading from a set-up. At a **change point** the
  same station carries an FS (closing the old set-up) *and* a BS (opening the new
  one); the run ends on an FS.

From the known reduced level of the first station (``datum_rl``) the engine derives
every other reduced level, by whichever method is asked:

    rise-and-fall           rise/fall_i = reading_{i−1} − reading_i (same set-up);
                            RL_i = RL_{i−1} + rise_i − fall_i
    height of collimation   HPC = RL + BS (per set-up);  RL_i = HPC − (IS or FS)_i

Both give identical reduced levels; they differ in their arithmetic check:

    both methods            ΣBS − ΣFS = ΣRise − ΣFall = last RL − first RL
    collimation (extra)     Σ(RL except the first) = Σ(HPC·nᵢ) − Σ(IS + FS)

The second collimation identity is the check that catches a mis-reduced *inter­mediate*
sight — the well-known blind spot of the ΣBS−ΣFS check.

If the run closes on a benchmark of known reduced level (``closing_rl``) the
**misclosure** is the computed minus the known closing level; with ``adjust`` the
closing error is distributed (proportional to chainage when ``distance`` is given
for every station, otherwise per instrument set-up) so the last adjusted level
equals the known benchmark.

Reduced levels, readings, chainages and the misclosure share ONE length unit
(m by default). Inputs that do not form a valid level book are rejected, not guessed.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator
from ...core.units import Q_


class LevelStation(BaseModel):
    station: str = Field(
        description="Point label as written in the level book (e.g. 'BM1', 'A', 'CP1', 'TBM')",
        min_length=1,
        max_length=32,
    )
    bs: Optional[float] = Field(
        default=None,
        description="Backsight staff reading — first station and each change point only",
        ge=0, le=20,
    )
    intermediate: Optional[float] = Field(
        default=None,
        description="Intermediate sight (IS) staff reading — interior points between a BS and an FS",
        ge=0, le=20,
    )
    fs: Optional[float] = Field(
        default=None,
        description="Foresight staff reading — each change point and the final station",
        ge=0, le=20,
    )
    distance: Optional[float] = Field(
        default=None,
        description="Cumulative chainage of this station from the start (optional; used for the profile x-axis and distance-weighted adjustment)",
        ge=0, le=1e7,
    )


class LevellingInput(BaseModel):
    method: Literal["rise_fall", "collimation", "both"] = Field(
        default="rise_fall",
        description="rise_fall = rise-and-fall reduction · collimation = height-of-plane-of-collimation (HPC) reduction · both = show both reductions and every check",
    )
    datum_rl: float = Field(
        description="Known reduced level (RL) of the first station — the benchmark the first backsight is taken on",
        ge=-1000, le=1e5,
    )
    stations: list[LevelStation] = Field(
        min_length=2,
        description="Stations in observation order: first = BS on the datum, last = FS, interior = IS or (FS+BS) change points",
    )
    closing_rl: Optional[float] = Field(
        default=None,
        description="Known RL of the final station (a closing benchmark); when given the misclosure is computed",
        ge=-1000, le=1e5,
    )
    adjust: bool = Field(
        default=False,
        description="Distribute the closing error so the last adjusted RL matches closing_rl (requires closing_rl)",
    )
    permissible_mm: Optional[float] = Field(
        default=None,
        description="Allowable misclosure in millimetres for a pass/fail check (e.g. 12·√K mm); optional",
        gt=0, le=1e4,
    )
    length_unit: str = Field(
        default="m",
        max_length=8,
        description="Length unit for reduced levels, readings and chainages; converted to mm for the closure check",
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "LevellingInput":
        try:
            Q_(1, self.length_unit).to("mm")
        except Exception as exc:
            raise ValueError("length_unit must be a supported length unit") from exc
        n = len(self.stations)
        for idx, st in enumerate(self.stations):
            has_bs = st.bs is not None
            has_is = st.intermediate is not None
            has_fs = st.fs is not None
            if idx == 0:
                if not has_bs or has_is or has_fs:
                    raise ValueError(
                        f"the first station ('{st.station}') must carry a backsight (BS) only — it is the point of known RL"
                    )
            elif idx == n - 1:
                if not has_fs or has_bs or has_is:
                    raise ValueError(
                        f"the last station ('{st.station}') must carry a foresight (FS) only — a level run ends on an FS"
                    )
            else:
                is_change_point = has_fs and has_bs and not has_is
                is_intermediate = has_is and not has_bs and not has_fs
                if not (is_change_point or is_intermediate):
                    raise ValueError(
                        f"interior station '{st.station}' must be either an intermediate sight (IS only) "
                        f"or a change point (FS + BS)"
                    )

        if self.adjust and self.closing_rl is None:
            raise ValueError("adjusting the run needs the known closing RL (closing_rl)")
        if self.permissible_mm is not None and self.closing_rl is None:
            raise ValueError("a closure tolerance needs the known closing RL (closing_rl)")

        dists = [st.distance for st in self.stations]
        if any(d is not None for d in dists):
            if any(d is None for d in dists):
                raise ValueError("give the chainage (distance) for every station, or for none")
            for a, b in zip(dists, dists[1:]):
                if b < a:  # type: ignore[operator]
                    raise ValueError("chainages (distance) must be non-decreasing along the run")
            if self.adjust and dists[-1] == dists[0]:
                raise ValueError("distance-weighted adjustment needs a positive run length")
        return self
