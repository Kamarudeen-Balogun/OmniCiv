"""Tests for POST /uncertainty/{module} — input-uncertainty propagation.

Analytic anchor: a simply-supported beam under a UDL only.
    M_max = w·L²/8,  V_max = w·L/2
With L = 8 m fixed and w ~ Normal(10, sigma=0.5):
    M_max = 8·w  →  mean 80, sd 4 (exactly, by linearity).
With w fixed and L ~ Normal(8, sigma=0.08):
    M_max ≈ 80·(1 + 2·dL/L)  →  sd ≈ 80 · 2 · 0.08/8 = 1.6.
Sensitivity: M_max ∝ w·L², so a 1% move in L moves M twice as much as
a 1% move in w — when both vary with the same relative spread, L must
out-rank w as a driver.

Samples are drawn here with a fixed seed (random.Random) — the endpoint
takes pre-drawn samples, so the test exercises the engine's statistics,
not the caller's sampler.
"""
from __future__ import annotations

import math
import random

import pytest
from fastapi import HTTPException

from omniciv_compute.main import uncertainty

BEAM = "struct.beam_simply_supported"
NOMINAL = {
    "span": {"value": 8, "unit": "m"},
    "udl": {"value": 10, "unit": "kN/m"},
    "point_loads": [],
    "distributed_loads": [],
    "applied_moments": [],
}


def _beam_payload(w: float, L: float) -> dict:
    return {
        "span": {"value": L, "unit": "m"},
        "udl": {"value": w, "unit": "kN/m"},
        "point_loads": [],
        "distributed_loads": [],
        "applied_moments": [],
    }


def _samples(n: int, seed: int, w_sd: float = 0.0, L_sd: float = 0.0) -> list[dict]:
    rng = random.Random(seed)
    return [
        _beam_payload(
            rng.gauss(10, w_sd) if w_sd else 10,
            rng.gauss(8, L_sd) if L_sd else 8,
        )
        for _ in range(n)
    ]


def _result(out: dict, key: str) -> dict:
    return next(r for r in out["results"] if r["key"] == key)


def test_mean_and_sd_match_linear_propagation():
    # M_max = 8·w with L fixed: mean 80, sd 4 — Monte Carlo must land close.
    out = uncertainty(BEAM, {"nominal": NOMINAL, "samples": _samples(2000, 20261201, w_sd=0.5), "seed": 20261201})
    assert out["status"] == "ok"
    m = _result(out, "M_max")
    assert m["nominal"] == 80.0
    assert math.isclose(m["mean"], 80.0, abs_tol=0.4)
    assert math.isclose(m["sd"], 4.0, abs_tol=0.3)
    assert m["p5"] < 80.0 < m["p95"]
    assert m["min"] < m["p5"] and m["max"] > m["p95"]
    assert math.isclose(m["relative_sd"], 4.0 / 80.0, abs_tol=0.01)
    v = _result(out, "V_max")
    assert math.isclose(v["mean"], 40.0, abs_tol=0.2)
    assert math.isclose(v["sd"], 2.0, abs_tol=0.2)


def test_span_uncertainty_propagates_quadratically():
    # L ±0.08 (1%): M_max sd ≈ 80 · 2 · 1% = 1.6.
    out = uncertainty(BEAM, {"nominal": NOMINAL, "samples": _samples(2000, 7, L_sd=0.08), "seed": 7})
    m = _result(out, "M_max")
    assert math.isclose(m["mean"], 80.0, abs_tol=0.3)
    assert math.isclose(m["sd"], 1.6, abs_tol=0.25)


def test_sensitivity_ranks_span_above_load():
    # Same 1% relative spread on both: L (exponent 2) must out-drive w.
    rng = random.Random(99)
    samples = [_beam_payload(rng.gauss(10, 0.1), rng.gauss(8, 0.08)) for _ in range(2000)]
    out = uncertainty(BEAM, {"nominal": NOMINAL, "samples": samples, "seed": 99})
    m_drivers = next(d for d in out["drivers"] if d["result"] == "M_max")
    assert m_drivers["top"][0]["input"] == "span"
    # Analytic: rho_span ≈ 0.89 (2·Var(log L) / (sd(log L)·sd(log M))), rho_w ≈ 0.45.
    assert m_drivers["top"][0]["rho"] > 0.85
    assert m_drivers["top"][1]["rho"] < 0.5
    assert m_drivers["top"][1]["input"] == "udl"
    assert out["overall_drivers"][0]["input"] == "span"
    # Perfect monotone link: w alone drives M_max with rho ~ 1.
    out_w = uncertainty(BEAM, {"nominal": NOMINAL, "samples": _samples(1000, 5, w_sd=0.5), "seed": 5})
    w_drivers = next(d for d in out_w["drivers"] if d["result"] == "M_max")
    assert w_drivers["top"][0] == {"input": "udl", "rho": 1.0}


def test_constant_inputs_have_no_driver():
    # Nothing varied: no drivers at all, sd 0, p5 == p95 == nominal.
    out = uncertainty(BEAM, {"nominal": NOMINAL, "samples": [NOMINAL] * 100, "seed": 1})
    m = _result(out, "M_max")
    assert m["sd"] == 0.0
    assert m["p5"] == 80.0 == m["p95"]
    assert out["drivers"] == [{"result": r["key"], "top": []} for r in out["results"]]
    assert out["overall_drivers"] == []


def test_reproducible():
    req = {"nominal": NOMINAL, "samples": _samples(500, 42, w_sd=0.5), "seed": 42}
    a = uncertainty(BEAM, req)
    b = uncertainty(BEAM, req)
    assert a["provenance"]["input_hash"] == b["provenance"]["input_hash"]
    assert a["results"] == b["results"]
    assert a["drivers"] == b["drivers"]


def test_provenance_and_counts():
    out = uncertainty(BEAM, {"nominal": NOMINAL, "samples": _samples(300, 3, w_sd=0.5), "seed": 3})
    assert out["samples_requested"] == 300
    assert out["samples_succeeded"] == 300
    assert out["samples_failed"] == 0
    assert out["seed"] == 3
    assert out["provenance"]["module_key"] == BEAM
    assert out["provenance"]["input_hash"].startswith("sha256:")


def test_unknown_module_is_404():
    with pytest.raises(HTTPException) as exc:
        uncertainty("no.such_module", {"nominal": NOMINAL, "samples": _samples(100, 1)})
    assert exc.value.status_code == 404


def test_sample_count_bounds():
    with pytest.raises(HTTPException) as exc:
        uncertainty(BEAM, {"nominal": NOMINAL, "samples": _samples(49, 1)})
    assert exc.value.status_code == 422
    with pytest.raises(HTTPException) as exc:
        uncertainty(BEAM, {"nominal": NOMINAL, "samples": [NOMINAL] * 5001})
    assert exc.value.status_code == 422


def test_nominal_failure_is_refused():
    bad = {**NOMINAL, "span": {"value": -8, "unit": "m"}}
    with pytest.raises(HTTPException) as exc:
        uncertainty(BEAM, {"nominal": bad, "samples": _samples(100, 1)})
    assert exc.value.status_code == 422


def test_mostly_failed_samples_are_refused():
    # Every sample has a negative span: >10% fail, so the run is refused
    # rather than summarised from the survivors.
    bad_samples = [_beam_payload(10, -8) for _ in range(100)]
    with pytest.raises(HTTPException) as exc:
        uncertainty(BEAM, {"nominal": NOMINAL, "samples": bad_samples})
    assert exc.value.status_code == 422
    assert "failed" in str(exc.value.detail)


def test_a_few_failed_samples_are_reported_not_hidden():
    samples = _samples(95, 11, w_sd=0.5) + [_beam_payload(10, -8) for _ in range(5)]
    out = uncertainty(BEAM, {"nominal": NOMINAL, "samples": samples, "seed": 11})
    assert out["samples_failed"] == 5
    assert out["samples_succeeded"] == 95
    m = _result(out, "M_max")
    # 95 samples, sd 4 → standard error ≈ 0.41; 1.2 is ~3 SE.
    assert math.isclose(m["mean"], 80.0, abs_tol=1.2)
