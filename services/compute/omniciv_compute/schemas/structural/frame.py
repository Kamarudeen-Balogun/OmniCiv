"""Input schema for ``struct.frame_2d`` — planar frame analysis by the
stiffness (direct finite-element) method, solved with PyNite (MIT).

A frame is given as:

* **joints** — the nodes, each with plan coordinates ``(x, y)`` (y up +) and an
  optional support: **pin** (restrains x & y), **roller** (one in-plane reaction
  along its surface normal — vertical by default), **fixed** (restrains x, y and
  rotation), or **free**. Every joint also has its out-of-plane degrees of
  freedom restrained — this is a planar model, so torsion and out-of-plane
  bending never enter the solution.
* **members** — the rigid-jointed bars, each joining two named joints, with a
  Young's modulus ``E`` (GPa) and a cross-section given **either** explicitly
  (``A`` in m², ``I`` in m⁴ — the in-plane, strong-axis second moment) **or** by
  a steel profile (``profile_family`` + ``profile_name``, e.g. IPE 300), whose
  area and inertias come from the Blueprints steel profile database (EN 1993).
  Members are rigidly jointed — no internal hinges in this version — and
  self-weight is not included unless entered as loads.
* **loads** — joint loads (``fx``, ``fy``, ``mz`` at a named joint), member
  uniformly-distributed loads (uniform or trapezoidal, full or partial length,
  transverse ``Fy`` or axial ``Fx``) and member point loads.

Unlike the truss module, a frame need not be statically determinate: the
stiffness method solves indeterminate frames too (that is the point of it).
The degree of indeterminacy is reported, never used as a gate. What is
refused — with an explanation, never guessed — is a mechanism (fewer than
three in-plane restraints, or a singular stiffness system), an unconnected
joint, or a member with no stiffness.

Units (v0.1): coordinates in **metres** (or mm, converted internally —
``length_unit``); loads in **kN** (or N, converted internally); ``E`` in GPa, ``A`` in m², ``I`` in m⁴. The solver runs in a
consistent (m, kN) system and reports deflections in mm.
"""
from __future__ import annotations

import math
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator

PROFILE_FAMILIES = ("IPE", "HEA", "HEB", "HEM", "CHS", "RHS", "SHS")


class FrameJoint(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, allow_inf_nan=False)
    name: str = Field(
        description="Joint (node) label, e.g. 'A', 'B', 'C1' — referenced by members and loads",
        min_length=1,
        max_length=16,
    )
    x: float = Field(description="x-coordinate (horizontal), in length_unit", ge=-1e6, le=1e6)
    y: float = Field(description="y-coordinate (vertical, up +), in length_unit", ge=-1e6, le=1e6)
    support: Literal["free", "pin", "roller", "fixed"] = Field(
        default="free",
        description="free = no support · pin = restrains x & y · roller = 1 in-plane reaction along its normal · fixed = restrains x, y & rotation",
    )
    roller_normal_deg: float = Field(
        default=90.0,
        ge=0.0,
        le=360.0,
        description="Direction (degrees from +x axis) of a roller's reaction line; 90 = vertical (roller on a horizontal surface). Ignored unless support = 'roller'.",
    )


class FrameMember(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, allow_inf_nan=False)
    start: str = Field(description="name of the joint at one end of the member", min_length=1, max_length=16)
    end: str = Field(description="name of the joint at the other end of the member", min_length=1, max_length=16)
    E: Optional[float] = Field(
        default=None,
        gt=0,
        le=1e6,
        description="Young's modulus in GPa (200 for steel, ~30 for concrete). Required unless a steel profile is given (then 200 GPa is assumed).",
    )
    A: Optional[float] = Field(
        default=None,
        gt=0,
        le=1e6,
        description="Cross-sectional area in m². Give this with I, or give a steel profile instead — not both.",
    )
    I: Optional[float] = Field(
        default=None,
        gt=0,
        le=1e6,
        description="Second moment of area about the in-plane (strong) axis in m⁴. Give this with A, or give a steel profile instead — not both.",
    )
    G: Optional[float] = Field(
        default=None,
        gt=0,
        le=1e6,
        description="Shear modulus in GPa. Defaults to E / 2.6 (Poisson's ratio 0.3).",
    )
    profile_family: Optional[str] = Field(
        default=None,
        description="Steel profile family from the Blueprints database: IPE, HEA, HEB, HEM, CHS, RHS or SHS.",
    )
    profile_name: Optional[str] = Field(
        default=None,
        description="Steel profile size, e.g. 'IPE 300', 'HEA 200', 'CHS 114.3x3.6'. Area and inertias come from the Blueprints database.",
    )


class FrameJointLoad(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, allow_inf_nan=False)
    joint: str = Field(description="name of the joint the load is applied at", min_length=1, max_length=16)
    fx: float = Field(default=0.0, ge=-1e7, le=1e7, description="horizontal load component (+ = →), in force_unit")
    fy: float = Field(
        default=0.0,
        ge=-1e7,
        le=1e7,
        description="vertical load component (+ = ↑); a downward load is negative, in force_unit",
    )
    mz: float = Field(
        default=0.0,
        ge=-1e8,
        le=1e8,
        description="applied couple at the joint (+ = counter-clockwise), in force_unit·length_unit",
    )


class FrameMemberUDL(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, allow_inf_nan=False)
    member: list[str] = Field(
        min_length=2,
        max_length=2,
        description="[start, end] joint names of the member the distributed load acts on",
    )
    w_start: float = Field(ge=-1e7, le=1e7, description="intensity at the start of the loaded length, in force_unit/length_unit")
    w_end: Optional[float] = Field(
        default=None,
        ge=-1e7,
        le=1e7,
        description="intensity at the end of the loaded length (uniform when omitted or equal to w_start), in force_unit/length_unit",
    )
    direction: Literal["Fy", "Fx"] = Field(
        default="Fy",
        description="Fy = transverse (vertical in the frame plane) · Fx = axial (along the member)",
    )
    x_start: Optional[float] = Field(
        default=None,
        ge=0,
        description="distance from the member start where the load begins (in length_unit); 0 when omitted",
    )
    x_end: Optional[float] = Field(
        default=None,
        ge=0,
        description="distance from the member start where the load ends (in length_unit); the member end when omitted",
    )


class FrameMemberPointLoad(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, allow_inf_nan=False)
    member: list[str] = Field(
        min_length=2,
        max_length=2,
        description="[start, end] joint names of the member the point load acts on",
    )
    magnitude: float = Field(ge=-1e7, le=1e7, description="load magnitude (+ = in the +direction), in force_unit")
    position: float = Field(ge=0, description="distance from the member start (in length_unit)")
    direction: Literal["Fy", "Fx"] = Field(
        default="Fy",
        description="Fy = transverse (vertical in the frame plane) · Fx = axial (along the member)",
    )


class FrameInput(BaseModel):
    joints: list[FrameJoint] = Field(
        min_length=2,
        description="The frame nodes. At least two, with supports summing to ≥ 3 in-plane restraints.",
    )
    members: list[FrameMember] = Field(
        min_length=1,
        description="The rigid-jointed members. Each joins two distinct, existing joints; no duplicates.",
    )
    joint_loads: list[FrameJointLoad] = Field(
        default_factory=list,
        description="Joint loads (forces and applied couples).",
    )
    member_udls: list[FrameMemberUDL] = Field(
        default_factory=list,
        description="Uniformly-distributed loads on members (uniform or trapezoidal, full or partial length).",
    )
    member_point_loads: list[FrameMemberPointLoad] = Field(
        default_factory=list,
        description="Concentrated loads on members.",
    )
    length_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit all coordinates and member-load positions are given in: 'm' (default) or 'mm' as the exam drawing states them. Converted explicitly in the steps, never silently assumed. Joint couples are in force_unit·length_unit and UDL intensities in force_unit/length_unit, so they convert with it. Member A (m²), I (m⁴) and E (GPa) stay as stated",
    )
    force_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="Loads and results in kN (or N, converted internally).",
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "FrameInput":
        # --- joints: unique names -------------------------------------------
        names = [j.name for j in self.joints]
        if len(set(names)) != len(names):
            raise ValueError("joint names must be unique")
        nameset = set(names)
        pos = {j.name: (j.x, j.y) for j in self.joints}
        # Dynamic result keys must remain unique for multi-character joint names.
        keys: list[str] = []
        for mem in self.members:
            keys.extend([f"N_{mem.start}{mem.end}", f"V_{mem.start}{mem.end}_max",
                         f"M_{mem.start}{mem.end}_max", f"M_{mem.start}{mem.end}_min",
                         f"delta_{mem.start}{mem.end}_max"])
        for jt in self.joints:
            if jt.support == "pin":
                keys.extend([f"R_{jt.name}x", f"R_{jt.name}y"])
            elif jt.support == "roller":
                keys.append(f"R_{jt.name}")
            elif jt.support == "fixed":
                keys.extend([f"R_{jt.name}x", f"R_{jt.name}y", f"M_{jt.name}"])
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
            # --- section: explicit A/I xor a steel profile ------------------
            has_profile = mem.profile_family is not None or mem.profile_name is not None
            has_explicit = mem.A is not None or mem.I is not None
            if has_profile and has_explicit:
                raise ValueError(
                    f"member ({mem.start}–{mem.end}): give either an explicit area and second moment "
                    "or a steel profile, not both"
                )
            if has_profile:
                if mem.profile_family is None or mem.profile_name is None:
                    raise ValueError(
                        f"member ({mem.start}–{mem.end}): a steel profile needs both a family and a size"
                    )
                if mem.profile_family not in PROFILE_FAMILIES:
                    raise ValueError(
                        f"member ({mem.start}–{mem.end}): unknown profile family '{mem.profile_family}' "
                        f"(IPE, HEA, HEB, HEM, CHS, RHS, SHS)"
                    )
            elif not has_explicit:
                raise ValueError(
                    f"member ({mem.start}–{mem.end}): give an explicit area and second moment, "
                    "or a steel profile"
                )
            elif mem.A is None or mem.I is None:
                raise ValueError(
                    f"member ({mem.start}–{mem.end}): an explicit section needs both A and I"
                )

        # --- loads reference real joints/members ----------------------------
        member_pairs = {(m.start, m.end) for m in self.members} | {(m.end, m.start) for m in self.members}
        for ld in self.joint_loads:
            if ld.joint not in nameset:
                raise ValueError(f"joint load references a joint that does not exist: '{ld.joint}'")
        for udl in self.member_udls:
            if tuple(udl.member) not in member_pairs:
                raise ValueError(f"distributed load references a member that does not exist: {udl.member}")
        for pl in self.member_point_loads:
            if tuple(pl.member) not in member_pairs:
                raise ValueError(f"point load references a member that does not exist: {pl.member}")
        # --- at least one load of any kind ----------------------------------
        n_loads = (
            len(self.joint_loads)
            + len(self.member_udls)
            + len(self.member_point_loads)
        )
        if n_loads == 0:
            raise ValueError("a frame analysis needs at least one load (joint, distributed or point)")

        # --- no isolated joints ---------------------------------------------
        connected: set[str] = set()
        for mem in self.members:
            connected.add(mem.start)
            connected.add(mem.end)
        isolated = nameset - connected
        if isolated:
            raise ValueError(f"every joint must be attached to a member; isolated: {sorted(isolated)}")

        # --- in-plane restraints: at least 3 --------------------------------
        r = sum(
            2 if jt.support == "pin" else (1 if jt.support == "roller" else (3 if jt.support == "fixed" else 0))
            for jt in self.joints
        )
        if r < 3:
            raise ValueError(
                f"a planar frame needs at least 3 in-plane restraints for external stability "
                f"(got r = {r}); a pin (2) plus a roller (1), or one fixed support (3), is the usual minimum"
            )
        return self
