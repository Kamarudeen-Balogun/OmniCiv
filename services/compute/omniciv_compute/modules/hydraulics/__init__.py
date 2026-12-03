"""Hydraulics compute modules."""

from . import manning  # noqa: F401  self-registers hyd.manning
from . import hydraulic_jump  # noqa: F401  self-registers hyd.hydraulic_jump
from . import pipe_flow  # noqa: F401  self-registers hyd.pipe_flow
from . import rational_runoff  # noqa: F401  self-registers hyd.rational_runoff
from . import unit_hydrograph  # noqa: F401  self-registers hyd.unit_hydrograph
from . import flood_frequency  # noqa: F401  self-registers hyd.flood_frequency
from . import infiltration  # noqa: F401  self-registers hyd.infiltration
from . import hydrostatic_pressure  # noqa: F401  self-registers hyd.hydrostatic_pressure
from . import venturi_meter  # noqa: F401  self-registers hyd.venturi_meter
from . import pump_sizing  # noqa: F401  self-registers hyd.pump_sizing
from . import water_demand  # noqa: F401  self-registers hyd.water_demand
from . import sewer_design  # noqa: F401  self-registers hyd.sewer_design
