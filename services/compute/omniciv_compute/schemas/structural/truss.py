"""Input schema for ``struct.truss`` — planar pin-jointed truss analysis for
**any statically-determinate truss**, by the method of joints (and, on request,
the method of sections).

A truss is given as:

* **joints** — the pin nodes, each with plan coordinates ``(x, y)`` (y up +) and an
  optional support: a **pin** (2 reaction components, x & y), a **roller** (1
  reaction along its surface normal — vertical by default, or set
  ``roller_normal_deg`` for an inclined roller), or **free** (no support).
* **members** — the two-force bars, each joining two named joints. Tension is +ve.
* **loads** — the joint loads, each an ``(fx, fy)`` acting at a named joint
  (``fx`` → +x, ``fy`` → +y; a downward load is a negative ``fy``).

The engine assembles the 2·j joint-equilibrium equations (ΣF_x = 0, ΣF_y = 0 at
every joint) in the m member forces + r reaction components and solves them, so it
handles **any** determinate planar truss whatever its shape — no reliance on a
particular member ordering or a hand-picked "starting joint".

Only **statically determinate** trusses are solved (that is what the method of
joints/sections is for): the count must satisfy m + r = 2j with r ≥ 3 external
reactions. A truss with too few members/reactions (m + r < 2j) is a **mechanism**;
one with too many (m + r > 2j) is **statically indeterminate** — its member forces
then depend on the members' axial stiffness EA and cannot be found from statics
alone. Both are rejected here with a clear explanation rather than guessed.
"""
from __future__ import annotations

import math
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator

from ...core.units import ureg
from ..shared_derivations import TrussDistributedLoad


class TrussJoint(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, allow_inf_nan=False)
    name: str = Field(
        description="Joint (node) label, e.g. 'A', 'B', 'C1' — referenced by members and loads",
        min_length=1,
        max_length=16,
    )
    x: float = Field(description="x-coordinate (horizontal), in length_unit", ge=-1e6, le=1e6)
    y: float = Field(description="y-coordinate (vertical, up +), in length_unit", ge=-1e6, le=1e6)
    support: Literal["free", "pin", "roller"] = Field(
        default="free",
        description="free = no support · pin = 2 reaction components (x & y) · roller = 1 reaction along its surface normal",
    )
    roller_normal_deg: float = Field(
        default=90.0,
        ge=0.0,
        le=360.0,
        description="Direction (degrees from +x axis) of a roller's reaction line; 90 = vertical (roller on a horizontal surface). Ignored unless support = 'roller'.",
    )


class TrussMember(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    start: str = Field(description="name of the joint at one end of the member", min_length=1, max_length=16)
    end: str = Field(description="name of the joint at the other end of the member", min_length=1, max_length=16)


class TrussLoad(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, allow_inf_nan=False)
    joint: str = Field(description="name of the joint the load is applied at", min_length=1, max_length=16)
    fx: float = Field(default=0.0, ge=-1e7, le=1e7, description="horizontal load component (+ = →), in force_unit")
    fy: float = Field(
        default=0.0,
        ge=-1e7,
        le=1e7,
        description="vertical load component (+ = ↑); a downward load is negative, in force_unit",
    )


class TrussInput(BaseModel):
    joints: list[TrussJoint] = Field(
        min_length=3,
        description="The pin joints (nodes). At least three, with supports summing to ≥ 3 reaction components.",
    )
    members: list[TrussMember] = Field(
        min_length=3,
        description="The two-force members (bars). Each joins two distinct, existing joints; no duplicates.",
    )
    loads: list[TrussLoad] = Field(
        default_factory=list,
        description="Joint loads. Loads may only be applied at joints (a truss carries load only at its pins).",
    )
    distributed: TrussDistributedLoad | None = Field(
        default=None,
        description="H10 — a uniform line load along one chord (top or bottom, horizontal): it is lumped onto the chord joints by tributary length (end joints take half a panel) and added to the joint loads, acting downward. The chord joints must exist and share one height.",
    )
    method: Literal["joints", "sections", "both"] = Field(
        default="joints",
        description="joints = full method-of-joints walkthrough · sections = also isolate one member by the method of sections · both = both",
    )
    section_member: Optional[tuple[str, str]] = Field(
        default=None,
        description="[start, end] of the member to isolate by the method of sections (method = 'sections'/'both'); auto-selected when omitted",
    )
    length_unit: str = Field(default="m", max_length=8, description="Common length unit for all coordinates")
    force_unit: str = Field(default="kN", max_length=8, description="Common force unit for all loads and results")

    @model_validator(mode="after")
    def _well_posed(self) -> "TrussInput":
        for value, target in ((self.length_unit, "m"), (self.force_unit, "N")):
            try:
                ureg.Quantity(1, value).to(target)
            except Exception as exc:
                raise ValueError(f"unit '{value}' must be compatible with {target}") from exc
        # --- joints: unique names -------------------------------------------
        names = [j.name for j in self.joints]
        if len(set(names)) != len(names):
            raise ValueError("joint names must be unique")
        nameset = set(names)
        pos = {j.name: (j.x, j.y) for j in self.joints}
        # Dynamic result keys must remain unique for multi-character joint names.
        keys = [f"F_{mem.start}{mem.end}" for mem in self.members]
        for jt in self.joints:
            keys.extend([f"R_{jt.name}x", f"R_{jt.name}y"] if jt.support == "pin" else
                        [f"R_{jt.name}"] if jt.support == "roller" else [])
        if len(keys) != len(set(keys)):
            raise ValueError("joint names produce ambiguous result labels; rename the joints so each member and reaction label is unique")

        # --- members: valid endpoints, non-zero length, no duplicates -------
        seen: set[frozenset[str]] = set()
        for mem in self.members:
            if mem.start not in nameset or mem.end not in nameset:
                raise ValueError(f"member ({mem.start}–{mem.end}) references a joint that does not exist")
            if mem.start == mem.end:
                raise ValueError(f"member ({mem.start}–{mem.end}) must connect two different joints")
            key = frozenset((mem.start, mem.end))
            if key in seen:
                raise ValueError(f"duplicate member between {mem.start} and {mem.end}")
            seen.add(key)
            (x1, y1), (x2, y2) = pos[mem.start], pos[mem.end]
            if math.hypot(x2 - x1, y2 - y1) < 1e-9:
                raise ValueError(f"member ({mem.start}–{mem.end}) has zero length (its joints coincide)")

        # --- loads: applied at existing joints ------------------------------
        for ld in self.loads:
            if ld.joint not in nameset:
                raise ValueError(f"load references a joint that does not exist: '{ld.joint}'")

        # --- distributed load: a real horizontal chord ----------------------
        if self.distributed is not None:
            chord = self.distributed.chord
            for name in chord:
                if name not in nameset:
                    raise ValueError(f"distributed load chord references a joint that does not exist: '{name}'")
            if len(set(chord)) != len(chord):
                raise ValueError("the distributed load chord must not repeat a joint")
            ys = {pos[name][1] for name in chord}
            if len(ys) != 1:
                raise ValueError("the distributed load chord must be horizontal — its joints must share one height (the lumping works on the along-chord distance)")
            xs = [pos[name][0] for name in chord]
            if xs != sorted(xs):
                raise ValueError("the distributed load chord must be listed in increasing x order along the chord")

        # --- no isolated joints ---------------------------------------------
        connected: set[str] = set()
        for mem in self.members:
            connected.add(mem.start)
            connected.add(mem.end)
        isolated = nameset - connected
        if isolated:
            raise ValueError(f"every joint must be attached to a member; isolated: {sorted(isolated)}")

        # --- section target is a real member --------------------------------
        if self.section_member is not None:
            a, b = self.section_member
            if frozenset((a, b)) not in seen:
                raise ValueError(f"section_member ({a}–{b}) is not one of the members")

        # --- determinacy gate: m + r = 2j, r ≥ 3 ----------------------------
        j = len(self.joints)
        m = len(self.members)
        r = sum(2 if jt.support == "pin" else (1 if jt.support == "roller" else 0) for jt in self.joints)
        if r < 3:
            raise ValueError(
                f"a planar truss needs at least 3 reaction components for external stability "
                f"(got r = {r}); add supports — a pin (2) plus a roller (1) is the usual minimum"
            )
        if m + r < 2 * j:
            raise ValueError(
                f"this truss is a mechanism (unstable): members + reactions m + r = {m} + {r} = {m + r} "
                f"is fewer than the 2j = {2 * j} joint-equilibrium equations; add members or supports"
            )
        if m + r > 2 * j:
            raise ValueError(
                f"this truss is statically indeterminate to degree {m + r - 2 * j} "
                f"(m + r = {m + r} > 2j = {2 * j}); its member forces depend on the members' axial "
                f"stiffness EA and cannot be found from statics alone — the method of joints/sections "
                f"solves only statically determinate trusses (m + r = 2j)"
            )
        return self
