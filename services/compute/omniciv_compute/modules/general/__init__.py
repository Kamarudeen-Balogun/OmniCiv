"""Cross-cutting compute modules (author-defined calculations)."""

from . import custom_formula  # noqa: F401  self-registers custom.formula
from . import bar_bending_schedule  # noqa: F401  self-registers general.bar_bending_schedule
from . import earthwork_volumes  # noqa: F401  self-registers general.earthwork_volumes
