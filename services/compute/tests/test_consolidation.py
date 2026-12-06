"""Golden tests for geotech.consolidation (1-D primary consolidation, Terzaghi).

Verifies the module: (a) is registered, (b) reproduces the textbook settlement
closures for normally-consolidated, over-consolidated and load-crosses-σ′p soils
and the mv form, (c) inverts the time–degree relation both ways (time→degree and
degree→time round-trip), (d) reads the standard oedometer fitting factors to
back-calculate cv with the mm²/min → m²/yr conversion, (e) couples rate to
magnitude (reports S(t) = U·Sc when the settlement inputs are present), (f)
returns a worked trace + figure and is reproducible, and (g) rejects ill-posed
inputs.

Governing relations
--------------------
SETTLEMENT   Sc = (H0/(1+e0))·Δe ,  coef = H0/(1+e0)
  NC          Δe = Cc·log10(σ′f/σ′0)
  OC (≤σ′p)   Δe = Cr·log10(σ′f/σ′0)
  OC crossing Δe = Cr·log10(σ′p/σ′0) + Cc·log10(σ′f/σ′p)
  mv          Sc = mv·Δσ·H0 / 1000   (mv m²/MN, Δσ kPa, H0 m)

RATE         Tv = cv·t/H_dr² ,  H_dr = H0/2 (double) | H0 (single)
  U≤60%  Tv = (π/4)U²          ⇔  U = 2√(Tv/π)
  U>60%  Tv = 1.781−0.933·log10(100−U%)

Hand calculations
-----------------
FLAGSHIP (NC)  H0=6, e0=0.90, Cc=0.30, σ′0=100, Δσ=120  (σ′f=220)
  coef = 6/1.9 = 3.157895 ;  Δe = 0.30·log10(2.2) = 0.30·0.342423 = 0.102727
  Sc   = 3.157895·0.102727 = 0.32440 m ;  ε = 0.32440/6 = 5.41%
OC recompression  σ′0=100, Δσ=40 (σ′f=140), σ′p=200, Cr=0.05
  Δe = 0.05·log10(1.4) = 0.05·0.146128 = 0.0073064 ; Sc = 3.157895·0.0073064 = 0.02307 m ; OCR=2
OC crossing  σ′0=100, Δσ=150 (σ′f=250), σ′p=200, Cr=0.05, Cc=0.30
  Δe = 0.05·log10(2.0) + 0.30·log10(1.25) = 0.0150515 + 0.0290730 = 0.0441245
  Sc = 3.157895·0.0441245 = 0.13934 m
mv  mv=0.25, Δσ=120, H0=6 : Sc = 0.25·120·6/1000 = 0.18 m ; ε = 3.0%
TIME to U=90%  cv=2.5, H0=6 double → H_dr=3 : Tv=0.848 ; t = 0.848·9/2.5 = 3.0528 yr
DEGREE at t=3.0 yr  cv=2.5, H_dr=3 : Tv = 2.5·3/9 = 0.83333 ;
  U% = 100 − 10^((1.781−0.83333)/0.933) = 100 − 10^1.01572 = 100 − 10.3686 = 89.63%
  with flagship soil: S(t) = 0.8963·0.32440 = 0.29079 m
cv  spec=19 mm double → H_dr=9.5 mm, t90=9 min : cv = 0.848·9.5²/9 = 8.5036 mm²/min
  = 8.5036·0.5256 = 4.4695 m²/yr
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

CITE = "Terzaghi & Peck / Das — Principles of Geotechnical Engineering"

FLAGSHIP = {"solve_for": "settlement", "method": "index",
            "H0": 6.0, "e0": 0.90, "Cc": 0.30, "sigma0": 100.0, "delta_sigma": 120.0}


def _run(inputs):
    module = registry.get("geotech.consolidation")
    assert module is not None, "geotech.consolidation should be registered"
    return module.run(inputs, standard_citation=CITE)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── Registration & settlement magnitude ───────────────────────────────────────

def test_registered_and_ok():
    assert _run(FLAGSHIP)["status"] == "ok"


def test_settlement_flagship_nc():
    v = _vals(_run(FLAGSHIP))
    assert math.isclose(v["Sc"], 0.32440, abs_tol=0.001)
    assert math.isclose(v["delta_e"], 0.102727, abs_tol=1e-4)
    assert math.isclose(v["strain"], 5.41, abs_tol=0.02)
    assert math.isclose(v["sigma_f"], 220.0, abs_tol=1e-9)


def test_settlement_accepts_final_stress_directly():
    v = _vals(_run({"solve_for": "settlement", "H0": 6.0, "e0": 0.90, "Cc": 0.30,
                    "sigma0": 100.0, "sigma_f": 220.0}))
    assert math.isclose(v["Sc"], 0.32440, abs_tol=0.001)    # same as the Δσ form


def test_settlement_oc_recompression_only():
    out = _run({"solve_for": "settlement", "H0": 6.0, "e0": 0.90, "Cc": 0.30, "Cr": 0.05,
                "sigma0": 100.0, "delta_sigma": 40.0, "sigma_p": 200.0})
    v = _vals(out)
    assert math.isclose(v["Sc"], 0.02307, abs_tol=0.0005)   # Cr branch only, σ′f<σ′p
    assert math.isclose(v["OCR"], 2.0, abs_tol=1e-9)


def test_settlement_oc_crosses_preconsolidation():
    out = _run({"solve_for": "settlement", "H0": 6.0, "e0": 0.90, "Cc": 0.30, "Cr": 0.05,
                "sigma0": 100.0, "delta_sigma": 150.0, "sigma_p": 200.0})
    v = _vals(out)
    assert math.isclose(v["Sc"], 0.13934, abs_tol=0.0005)   # Cr up to σ′p + Cc beyond
    assert math.isclose(v["delta_e"], 0.0441245, abs_tol=1e-4)
    # two void-ratio-change steps (recompression + virgin) plus the OCR step
    assert sum(1 for s in out["steps"] if "Void-ratio change" in s["label"]) == 2


def test_oc_settlement_is_smaller_than_nc():
    nc = _vals(_run(FLAGSHIP))["Sc"]
    oc = _vals(_run({**FLAGSHIP, "Cr": 0.05, "sigma_p": 180.0}))["Sc"]
    assert oc < nc     # stiff recompression below σ′p reduces settlement


def test_settlement_mv_method():
    v = _vals(_run({"solve_for": "settlement", "method": "mv",
                    "H0": 6.0, "mv": 0.25, "delta_sigma": 120.0, "sigma0": 100.0}))
    assert math.isclose(v["Sc"], 0.18, abs_tol=1e-6)        # 0.25·120·6/1000
    assert math.isclose(v["strain"], 3.0, abs_tol=1e-6)


# ── Time rate ──────────────────────────────────────────────────────────────

def test_time_to_reach_degree():
    v = _vals(_run({"solve_for": "time", "H0": 6.0, "cv": 2.5, "drainage": "double",
                    "target_U": 90.0}))
    assert math.isclose(v["Tv"], 0.848, abs_tol=0.001)
    assert math.isclose(v["H_dr"], 3.0, abs_tol=1e-9)
    assert math.isclose(v["t_years"], 3.0528, abs_tol=0.005)


def test_time_parabolic_branch_below_60pct():
    v = _vals(_run({"solve_for": "time", "H0": 6.0, "cv": 2.5, "target_U": 50.0}))
    assert math.isclose(v["Tv"], 0.19635, abs_tol=1e-4)     # (π/4)·0.25
    assert math.isclose(v["t_years"], 0.70686, abs_tol=0.002)


def test_degree_at_given_time():
    v = _vals(_run({"solve_for": "degree", "H0": 6.0, "cv": 2.5, "drainage": "double",
                    "time_t": 3.0}))
    assert math.isclose(v["Tv"], 0.83333, abs_tol=1e-4)
    assert math.isclose(v["U"], 89.63, abs_tol=0.05)


def test_degree_reports_settlement_when_soil_given():
    out = _run({"solve_for": "degree", "H0": 6.0, "cv": 2.5, "time_t": 3.0,
                "e0": 0.90, "Cc": 0.30, "sigma0": 100.0, "delta_sigma": 120.0})
    v = _vals(out)
    assert math.isclose(v["Sc"], 0.32440, abs_tol=0.001)    # ultimate
    assert math.isclose(v["S_t"], 0.29079, abs_tol=0.001)   # U·Sc so far


def test_time_degree_round_trip():
    # time→degree→time must return the same clock
    t = _vals(_run({"solve_for": "time", "H0": 6.0, "cv": 2.5, "target_U": 90.0}))["t_years"]
    u = _vals(_run({"solve_for": "degree", "H0": 6.0, "cv": 2.5, "time_t": t}))["U"]
    assert math.isclose(u, 90.0, abs_tol=0.05)


def test_single_drainage_takes_four_times_as_long():
    dbl = _vals(_run({"solve_for": "time", "H0": 6.0, "cv": 2.5, "drainage": "double", "target_U": 90.0}))["t_years"]
    sgl = _vals(_run({"solve_for": "time", "H0": 6.0, "cv": 2.5, "drainage": "single", "target_U": 90.0}))["t_years"]
    # t is reported rounded to 3 dp, so the exact ×4 relation only holds to
    # display precision (12.211 vs 4·3.053 = 12.212) — compare absolutely.
    assert math.isclose(sgl, 4.0 * dbl, abs_tol=0.01)          # H_dr doubles ⇒ t ×4


# ── cv from an oedometer test ─────────────────────────────────────────────────

def test_cv_backcalc_t90():
    v = _vals(_run({"solve_for": "cv", "spec_height": 19.0, "spec_drainage": "double",
                    "fit_U": 90, "fit_time": 9.0}))
    assert math.isclose(v["cv_lab"], 8.5036, abs_tol=0.001)     # 0.848·9.5²/9 mm²/min
    assert math.isclose(v["cv"], 4.4695, abs_tol=0.002)         # ×0.5256 m²/yr


def test_cv_backcalc_t50():
    v = _vals(_run({"solve_for": "cv", "spec_height": 20.0, "spec_drainage": "double",
                    "fit_U": 50, "fit_time": 10.0}))
    assert math.isclose(v["cv_lab"], 1.97, abs_tol=0.001)       # 0.197·10²/10
    assert math.isclose(v["cv"], 1.03543, abs_tol=0.002)


# ── Worked trace, plot, reproducibility ───────────────────────────────────────

def test_worked_calculation_and_plot_present():
    out = _run(FLAGSHIP)
    assert len(out["steps"]) >= 2
    assert all("expression" in s and "substituted" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "geotech.consolidation"
    plot = out["plots"][0]
    assert plot["kind"] == "consolidation"
    assert plot["mode"] == "settlement"
    assert len(plot["curve"]) >= 10
    assert any(m["label"] == "σ′₀" for m in plot["markers"])  # symbols audit 2026-12-06, batch 4: engine marker label primed


def test_time_mode_plot_is_u_tv():
    plot = _run({"solve_for": "time", "H0": 6.0, "cv": 2.5, "target_U": 90.0})["plots"][0]
    assert plot["mode"] == "time"
    assert math.isclose(plot["operating"]["U"], 90.0, abs_tol=1e-9)
    assert math.isclose(plot["operating"]["Tv"], 0.848, abs_tol=0.001)


def test_reproducible():
    assert _run(FLAGSHIP)["results"] == _run(FLAGSHIP)["results"]


# ── Input validation ──────────────────────────────────────────────────────────

def test_settlement_requires_loading():
    assert _run({"solve_for": "settlement", "H0": 6.0, "e0": 0.9, "Cc": 0.3, "sigma0": 100.0})["status"] == "validation_error"


def test_index_method_requires_indices():
    assert _run({"solve_for": "settlement", "H0": 6.0, "sigma0": 100.0, "delta_sigma": 120.0})["status"] == "validation_error"


def test_time_requires_cv_and_target():
    assert _run({"solve_for": "time", "H0": 6.0, "cv": 2.5})["status"] == "validation_error"
    assert _run({"solve_for": "time", "H0": 6.0, "target_U": 90.0})["status"] == "validation_error"


def test_degree_requires_time():
    assert _run({"solve_for": "degree", "H0": 6.0, "cv": 2.5})["status"] == "validation_error"


def test_cv_requires_specimen_and_time():
    assert _run({"solve_for": "cv", "spec_height": 20.0})["status"] == "validation_error"


def test_no_net_loading_is_flagged():
    out = _run({"solve_for": "settlement", "H0": 6.0, "e0": 0.9, "Cc": 0.3,
                "sigma0": 100.0, "sigma_f": 100.0})
    assert out["status"] in ("anomaly", "validation_error")
