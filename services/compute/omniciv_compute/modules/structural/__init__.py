"""Structural compute modules."""

from . import beam  # noqa: F401  self-registers struct.beam_simply_supported
from . import axial_stress  # noqa: F401  self-registers struct.axial_stress
from . import bending_stress  # noqa: F401  self-registers struct.bending_stress
from . import shear_stress  # noqa: F401  self-registers struct.shear_stress
from . import torsion  # noqa: F401  self-registers struct.torsion
from . import rc_beam_flexure  # noqa: F401  self-registers struct.rc_beam_flexure
from . import rc_beam_shear  # noqa: F401  self-registers struct.rc_beam_shear
from . import rc_column  # noqa: F401  self-registers struct.rc_column
from . import rc_section  # noqa: F401  self-registers struct.rc_section
from . import column_buckling  # noqa: F401  self-registers struct.column_buckling
from . import load_combinations  # noqa: F401  self-registers struct.load_combinations
from . import pad_footing  # noqa: F401  self-registers struct.pad_footing
from . import strip_footing  # noqa: F401  self-registers struct.strip_footing
from . import raft_foundation  # noqa: F401  self-registers struct.raft_foundation
from . import combined_footing  # noqa: F401  self-registers struct.combined_footing
from . import rc_slab  # noqa: F401  self-registers struct.rc_slab
from . import rc_slab_two_way  # noqa: F401  self-registers struct.rc_slab_two_way
from . import rc_slab_ddm  # noqa: F401  self-registers struct.rc_slab_ddm
from . import steel_beam  # noqa: F401  self-registers struct.steel_beam
from . import steel_tension  # noqa: F401  self-registers struct.steel_tension
from . import steel_bolted_connection  # noqa: F401  self-registers struct.steel_bolted_connection
from . import truss  # noqa: F401  self-registers struct.truss
from . import frame  # noqa: F401  self-registers struct.frame_2d
