"""Compute modules. Importing this package self-registers every module.

Add a new domain package here (and import it below) so its modules register
with the engine registry. See docs/COMPUTE_MODULES.md §4.
"""

from . import geotechnical  # noqa: F401
from . import structural  # noqa: F401
from . import hydraulics  # noqa: F401
from . import materials  # noqa: F401
from . import surveying  # noqa: F401
from . import transportation  # noqa: F401
from . import environmental  # noqa: F401
from . import general  # noqa: F401
from . import mathematics  # noqa: F401
