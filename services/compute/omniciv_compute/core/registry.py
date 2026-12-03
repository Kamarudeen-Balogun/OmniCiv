"""Module registry.

Maps a module key (e.g. "geotech.triaxial") to its Pydantic input schema and
deterministic compute function. Registering a module here auto-exposes it to the
API, the analysis wizard, and the RAG formula mapping (docs/COMPUTE_MODULES.md §4).
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable

from pydantic import BaseModel, ValidationError

# A compute function takes validated inputs + an optional citation and returns
# the standard result dict (results, assumptions, steps, plots, checks, provenance).
ComputeFn = Callable[[BaseModel, str | None], dict[str, Any]]


@dataclass
class Module:
    key: str
    version: str
    domain: str
    schema: type[BaseModel]
    fn: ComputeFn
    output_keys: list[str]
    formula_ids: list[str]
    # Assumption-impact declarations owned by the module (see
    # core/assumption_impact.py): () means the module states its
    # assumptions without any computable relaxation.
    assumption_impacts: tuple = ()

    def describe(self) -> dict[str, Any]:
        return {
            "key": self.key,
            "version": self.version,
            "domain": self.domain,
            "input_schema": self.schema.model_json_schema(),
            "output_keys": self.output_keys,
            "formula_ids": self.formula_ids,
        }

    def validate(self, raw_inputs: dict) -> dict:
        try:
            self.schema.model_validate(raw_inputs)
            return {"valid": True, "errors": []}
        except ValidationError as e:
            # Validator context can contain ValueError objects; raw inputs may
            # contain NaN. Neither belongs in the JSON API error envelope.
            return {"valid": False, "errors": e.errors(include_context=False, include_input=False)}

    def run(self, raw_inputs: dict, standard_citation: str | None = None) -> dict:
        try:
            model = self.schema.model_validate(raw_inputs)
        except ValidationError as e:
            return {"status": "validation_error", "errors": e.errors(include_context=False, include_input=False)}
        return self.fn(model, standard_citation)


_REGISTRY: dict[str, Module] = {}


def register(module: Module) -> Module:
    _REGISTRY[module.key] = module
    return module


def get(key: str) -> Module | None:
    _ensure_loaded()
    return _REGISTRY.get(key)


def describe_all() -> list[dict]:
    _ensure_loaded()
    return [m.describe() for m in _REGISTRY.values()]


_loaded = False


def _ensure_loaded() -> None:
    """Import module packages so they self-register (lazy to avoid import cycles)."""
    global _loaded
    if _loaded:
        return
    _loaded = True
    from .. import modules  # noqa: F401  triggers per-module registration
