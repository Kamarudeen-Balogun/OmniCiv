"""HTTP client for the deterministic compute engine.

The engine is the single source of every engineering number. The
orchestrator never computes anything itself; it asks the engine and
narrates what the engine returns.
"""
from __future__ import annotations

import os

import httpx

ENGINE_TIMEOUT_S = 120.0  # cold start on the free tier takes ~1 min


def engine_base_url() -> str:
    url = os.environ.get("COMPUTE_URL", "").strip()
    if not url:
        url = "http://localhost:8000"
    return url.rstrip("/")


class EngineError(Exception):
    """The engine could not run the requested module."""


class EngineUnreachable(EngineError):
    """The engine did not answer at all (asleep, down, or misconfigured)."""


def list_modules(client: httpx.Client | None = None) -> list[dict]:
    """Return the engine's registered modules (GET /modules)."""
    own = client is None
    # trust_env=False: the service calls its own backends directly and must
    # not inherit a stray proxy from the host environment (httpx parses
    # proxy env vars at client construction and a malformed entry fails
    # every request before it starts).
    client = client or httpx.Client(timeout=30.0, trust_env=False)
    try:
        res = client.get(f"{engine_base_url()}/modules")
        res.raise_for_status()
        data = res.json()
        return data if isinstance(data, list) else []
    except httpx.HTTPError as exc:
        raise EngineUnreachable(f"Compute engine did not answer: {exc}") from exc
    finally:
        if own:
            client.close()


def compute(
    module_key: str,
    inputs: dict,
    standard_citation: str | None = None,
    client: httpx.Client | None = None,
) -> dict:
    """Run a module on the engine (POST /compute/{module_key}).

    Returns the engine's full result dict — results, Worked Calculation
    steps[], checks and provenance — or raises EngineError.
    """
    own = client is None
    # trust_env=False: see list_modules — never inherit a host proxy.
    client = client or httpx.Client(timeout=ENGINE_TIMEOUT_S, trust_env=False)
    try:
        body: dict = {"inputs": inputs}
        if standard_citation:
            body["standard_citation"] = standard_citation
        res = client.post(
            f"{engine_base_url()}/compute/{module_key}",
            json=body,
        )
        if res.status_code == 404:
            raise EngineError(f"Unknown module: {module_key}")
        res.raise_for_status()
        return res.json()
    except httpx.HTTPError as exc:
        raise EngineUnreachable(f"Compute engine did not answer: {exc}") from exc
    finally:
        if own:
            client.close()
