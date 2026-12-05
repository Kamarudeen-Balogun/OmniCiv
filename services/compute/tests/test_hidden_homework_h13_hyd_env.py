"""H13 unit-mixing tests — hydraulics + environmental (hyd.manning,
hyd.hydraulic_jump, hyd.pipe_flow, hyd.flood_frequency,
hyd.hydrostatic_pressure, hyd.venturi_meter, hyd.pump_sizing,
env.sedimentation, env.water_disinfection, env.water_filtration).

Rule under test: an exam may state a length in mm, a discharge in L/s (or
m³/s / m³/day where the module works in another flow unit), a particle
diameter in m, or an atmospheric pressure in MPa. The module must accept
the alternate unit, convert EXPLICITLY in the worked steps, and return
results identical to the direct run in the canonical units. With the
default unit there is no conversion step and no change at all.

Each test below states its hand calculation in a comment.
"""
from __future__ import annotations

import math

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

CITATION = "H13 unit-mixing probe"


def _run(key, inputs):
    module = registry.get(key)
    assert module is not None, f"{key} should be registered"
    return module.run(inputs, standard_citation=CITATION)


def _validate(key, inputs):
    """Schema-level validation (registry.run swallows ValidationError into
    a validation_error output, so caps are probed here, as the existing
    module tests do)."""
    module = registry.get(key)
    assert module is not None, f"{key} should be registered"
    return module.schema.model_validate(inputs)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _formula_ids(out):
    return [s["formula_id"] for s in out["steps"]]


def _assert_identical(direct, alternate):
    """The converted run must reproduce the direct run's results exactly
    (same status, same results list) — only the steps / parameters may
    carry the extra conversion trace."""
    assert alternate["status"] == direct["status"]
    assert alternate["results"] == direct["results"]


def _param_role(out, symbol):
    for p in out["parameters"]:
        if p["symbol"] == symbol:
            return p["role"]
    raise AssertionError(f"parameter {symbol!r} not in {out['parameters']}")


# ══ hyd.manning ══════════════════════════════════════════════════════════════
# Hand golden (Chow): b = 6 m, z = 2, y = 2 m, n = 0.025, S = 0.001
#   A = (6 + 2·2)·2 = 20.000 m² ;  P = 6 + 2·2·√5 = 14.944 m ;  R = 1.338 m
#   V = (1/0.025)·1.338^(2/3)·√0.001 = 1.536 m/s ;  Q = 30.723 m³/s
MANNING_TRAP = {"b": 6.0, "y": 2.0, "side_slope": 2.0, "n": 0.025, "bed_slope": 0.001}


def test_manning_mm_width_and_depth_identical():
    direct = _run("hyd.manning", MANNING_TRAP)
    alt = _run("hyd.manning", {**MANNING_TRAP, "b": 6000.0, "b_unit": "mm",
                                "y": 2000.0, "y_unit": "mm"})
    _assert_identical(direct, alt)
    assert math.isclose(_vals(alt)["Q"], 30.723, abs_tol=0.01)
    assert "unit-width-mm-m" in _formula_ids(alt)
    assert "unit-depth-mm-m" in _formula_ids(alt)
    assert _param_role(alt, "b") == "derived"
    assert _param_role(alt, "y") == "derived"


def test_manning_circular_mm_diameter_identical():
    # Hand golden (part-full pipe): D = 1.0 m, y = 0.6 m, n = 0.013, S = 0.005
    #   θ = 2·arccos(1 − 2·0.6/1) = 3.5443 rad ;  A = 0.492 m² ;  P = 1.772 m
    #   R = 0.278 m ;  V = 2.315 m/s ;  Q = 1.139 m³/s
    direct = _run("hyd.manning", {"shape": "circular", "diameter": 1.0, "y": 0.6,
                                   "n": 0.013, "bed_slope": 0.005})
    alt = _run("hyd.manning", {"shape": "circular", "diameter": 1000.0, "diameter_unit": "mm",
                                "y": 600.0, "y_unit": "mm", "n": 0.013, "bed_slope": 0.005})
    _assert_identical(direct, alt)
    assert math.isclose(_vals(alt)["Q"], 1.139, abs_tol=0.01)
    assert "unit-diameter-mm-m" in _formula_ids(alt)
    assert _param_role(alt, "D") == "derived"


def test_manning_target_Q_in_lps_identical():
    # The normal depth that carries Q = 30.723 m³/s in the trapezoid above
    # is y_n = 2.000 m (the forward golden at y = 2 m gives exactly Q).
    direct = _run("hyd.manning", {"b": 6.0, "side_slope": 2.0, "n": 0.025, "bed_slope": 0.001,
                                "solve_for": "normal_depth", "target_Q": 30.723})
    alt = _run("hyd.manning", {"b": 6.0, "side_slope": 2.0, "n": 0.025, "bed_slope": 0.001,
                                "solve_for": "normal_depth", "target_Q": 30723.0,
                                "target_Q_unit": "L/s"})
    _assert_identical(direct, alt)
    assert math.isclose(_vals(alt)["y_n"], 2.0, abs_tol=0.01)
    assert "unit-flow-to-m3s" in _formula_ids(alt)
    assert _param_role(alt, "Q*") == "derived"


def test_manning_overlong_width_refused():
    # The validator cap (not the raised le) fires: 1001 m passes le=1,000,000
    # but exceeds the 1000 m canonical cap.
    with pytest.raises(ValidationError, match="at most 1000 m"):
        _validate("hyd.manning", {**MANNING_TRAP, "b": 1001.0})
    # The mm path is refused by the raised le bound as well.
    with pytest.raises(ValidationError):
        _validate("hyd.manning", {**MANNING_TRAP, "b": 1_000_001.0, "b_unit": "mm"})


def test_manning_default_unit_is_unchanged():
    # No conversion step and a byte-identical trace when the default unit
    # is stated explicitly.
    plain = _run("hyd.manning", MANNING_TRAP)
    explicit = _run("hyd.manning", {**MANNING_TRAP, "b_unit": "m", "y_unit": "m"})
    assert explicit["results"] == plain["results"]
    assert explicit["steps"] == plain["steps"]
    assert explicit["parameters"] == plain["parameters"]
    assert not [f for f in _formula_ids(explicit) if f.startswith("unit-")]


# ══ hyd.hydraulic_jump ═══════════════════════════════════════════════════════
# Hand golden: y1 = 0.5 m, q = 3 m²/s, g = 9.81
#   V1 = 3/0.5 = 6.000 m/s ;  Fr1 = 6/√(9.81·0.5) = 2.709 (supercritical)
#   y2 = (0.5/2)·(√(1 + 8·2.709²) − 1) = 1.682 m
#   ΔE = (1.682 − 0.5)³/(4·0.5·1.682) = 0.491 m
JUMP = {"y1": 0.5, "q": 3.0, "g": 9.81}


def test_hydraulic_jump_mm_depth_identical():
    direct = _run("hyd.hydraulic_jump", JUMP)
    alt = _run("hyd.hydraulic_jump", {"y1": 500.0, "y1_unit": "mm", "q": 3.0, "g": 9.81})
    _assert_identical(direct, alt)
    assert math.isclose(_vals(alt)["y2"], 1.682, abs_tol=1e-3)
    assert math.isclose(_vals(alt)["energy_loss"], 0.491, abs_tol=1e-3)
    assert "unit-depth-mm-m" in _formula_ids(alt)
    assert _param_role(alt, "y_1") == "derived"


def test_hydraulic_jump_overdeep_refused():
    with pytest.raises(ValidationError, match="at most 100 m"):
        _validate("hyd.hydraulic_jump", {"y1": 101.0, "q": 3.0})
    with pytest.raises(ValidationError):
        _validate("hyd.hydraulic_jump", {"y1": 100_001.0, "y1_unit": "mm", "q": 3.0})


# ══ hyd.pipe_flow ════════════════════════════════════════════════════════════
# Hand golden (flagship, Darcy turbulent): L = 1000 m, D = 0.3 m, Q = 0.1 m³/s,
# ε = 0.045 mm, ν = 1.004e-6 → V = 1.4147 m/s, Re = 422,722, f = 0.01522,
# hf = f·(L/D)·V²/2g = 5.1768 m.
PIPE_FLAGSHIP = {"method": "darcy", "solve_for": "head_loss",
                 "L": 1000.0, "D": 0.3, "Q": 0.1, "roughness": 0.045, "nu": 1.004e-6}


def test_pipe_flow_mm_lengths_and_lps_identical():
    direct = _run("hyd.pipe_flow", PIPE_FLAGSHIP)
    alt = _run("hyd.pipe_flow", {"method": "darcy", "solve_for": "head_loss",
                                  "L": 1_000_000.0, "L_unit": "mm",
                                  "D": 300.0, "D_unit": "mm",
                                  "Q": 100.0, "Q_unit": "L/s",
                                  "roughness": 0.045, "nu": 1.004e-6})
    _assert_identical(direct, alt)
    assert math.isclose(_vals(alt)["hf"], 5.1768, abs_tol=1e-4)
    assert "unit-length-mm-m" in _formula_ids(alt)
    assert "unit-diameter-mm-m" in _formula_ids(alt)
    assert "unit-flow-to-m3s" in _formula_ids(alt)
    assert _param_role(alt, "L") == "derived"
    assert _param_role(alt, "D") == "derived"
    assert _param_role(alt, "Q") == "derived"


def test_pipe_flow_available_head_in_mm_identical():
    # The flow that hf = 5.1768 m drives through the flagship pipe is
    # Q = 0.1 m³/s (round-trip of the head-loss golden above).
    direct = _run("hyd.pipe_flow", {"method": "darcy", "solve_for": "flow",
                                     "L": 1000.0, "D": 0.3, "roughness": 0.045,
                                     "nu": 1.004e-6, "hf_available": 5.1768})
    alt = _run("hyd.pipe_flow", {"method": "darcy", "solve_for": "flow",
                                  "L": 1000.0, "D": 0.3, "roughness": 0.045,
                                  "nu": 1.004e-6, "hf_available": 5176.8,
                                  "hf_available_unit": "mm"})
    _assert_identical(direct, alt)
    assert math.isclose(_vals(alt)["Q"], 0.1, abs_tol=1e-3)
    assert "unit-head-mm-m" in _formula_ids(alt)


def test_pipe_flow_overlarge_diameter_refused():
    with pytest.raises(ValidationError, match="at most 10 m"):
        _validate("hyd.pipe_flow", {**PIPE_FLAGSHIP, "D": 11.0})
    with pytest.raises(ValidationError):
        _validate("hyd.pipe_flow", {**PIPE_FLAGSHIP, "D": 10_001.0, "D_unit": "mm"})


# ══ hyd.flood_frequency ══════════════════════════════════════════════════════
# Hand golden (Gumbel, method of moments): mean 45, sd 12 m³/s, T = 100 yr
#   β = 12·√6/π = 9.356 ;  u = 45 − 0.5772·9.356 = 39.599
#   y_T = −ln(−ln(1 − 1/100)) = 4.600 ;  Q_T = 39.599 + 9.356·4.600 = 82.6 m³/s
FLOOD = {"mean": 45.0, "std_dev": 12.0, "return_period": 100.0, "n_years": 20}


def test_flood_frequency_lps_identical():
    direct = _run("hyd.flood_frequency", FLOOD)
    alt = _run("hyd.flood_frequency", {"mean": 45_000.0, "mean_unit": "L/s",
                                        "std_dev": 12_000.0, "std_dev_unit": "L/s",
                                        "return_period": 100.0, "n_years": 20})
    _assert_identical(direct, alt)
    assert math.isclose(_vals(alt)["Q_T"], 82.6, abs_tol=0.05)
    assert math.isclose(_vals(alt)["beta"], 9.36, abs_tol=0.01)
    assert _formula_ids(alt).count("unit-flow-to-m3s") == 2
    assert _param_role(alt, "\\bar{Q}") == "derived"
    assert _param_role(alt, "s") == "derived"


def test_flood_frequency_over_cap_refused():
    with pytest.raises(ValidationError, match="at most 1,000,000 m³/s"):
        _validate("hyd.flood_frequency", {**FLOOD, "mean": 1_000_001.0})
    with pytest.raises(ValidationError):
        _validate("hyd.flood_frequency", {**FLOOD, "mean": 1_000_001_000.0, "mean_unit": "L/s"})


# ══ hyd.hydrostatic_pressure ════════════════════════════════════════════════
# Hand golden: ρ = 1000 kg/m³, g = 9.81, h = 5 m, gate top 2 m, height 2 m,
# width 1 m, p_atm = 101.3 kPa
#   p = ρgh = 49.05 kPa ;  centroid at 2 + 2/2 = 3 m, p_c = 29.43 kPa
#   F = 29.43 × (2 × 1) = 58.86 kN ;  p_abs = 49.05 + 101.3 = 150.35 kPa
#   head = p/ρg = 5.00 m
HYDRO = {"rho": 1000.0, "g": 9.81, "depth": 5.0, "top_depth": 2.0,
         "gate_height": 2.0, "gate_width": 1.0, "p_atm": 101.3}


def test_hydrostatic_mm_dimensions_and_mpa_identical():
    direct = _run("hyd.hydrostatic_pressure", HYDRO)
    alt = _run("hyd.hydrostatic_pressure", {"rho": 1000.0, "g": 9.81,
                                             "depth": 5000.0, "depth_unit": "mm",
                                             "top_depth": 2000.0, "top_depth_unit": "mm",
                                             "gate_height": 2000.0, "gate_height_unit": "mm",
                                             "gate_width": 1000.0, "gate_width_unit": "mm",
                                             "p_atm": 0.1013, "p_atm_unit": "MPa"})
    _assert_identical(direct, alt)
    assert math.isclose(_vals(alt)["p_gauge"], 49.05, abs_tol=0.01)
    assert math.isclose(_vals(alt)["F"], 58.86, abs_tol=0.01)
    assert math.isclose(_vals(alt)["p_abs"], 150.35, abs_tol=0.01)
    for fid in ("unit-depth-mm-m", "unit-top-depth-mm-m", "unit-gate-height-mm-m",
                "unit-gate-width-mm-m", "unit-pressure-mpa-kpa"):
        assert fid in _formula_ids(alt), fid
    assert _param_role(alt, "h") == "derived"
    assert _param_role(alt, "p_{atm}") == "derived"


def test_hydrostatic_overdeep_refused():
    with pytest.raises(ValidationError, match="at most 10,000 m"):
        _validate("hyd.hydrostatic_pressure", {**HYDRO, "depth": 10_001.0})
    with pytest.raises(ValidationError):
        _validate("hyd.hydrostatic_pressure", {**HYDRO, "depth": 10_000_001.0, "depth_unit": "mm"})


# ══ hyd.venturi_meter ════════════════════════════════════════════════════════
# Hand golden: D1 = 0.3 m, D2 = 0.15 m, Q = 0.1 m³/s, ρ = 1000, g = 9.81
#   A1 = (π/4)·0.09 = 0.070686 m² ;  V1 = 0.1/0.070686 = 1.4147 m/s
#   A2 = (π/4)·0.0225 = 0.017671 m² ;  V2 = 5.6588 m/s
#   Δp = ½·1000·(5.6588² − 1.4147²)/1000 = 15.01 kPa
#   Δh = 15,010/(1000·9.81) = 1.53 m
VENTURI = {"D1": 0.3, "D2": 0.15, "Q": 0.1, "rho": 1000.0, "g": 9.81}


def test_venturi_mm_diameters_and_lps_identical():
    direct = _run("hyd.venturi_meter", VENTURI)
    alt = _run("hyd.venturi_meter", {"D1": 300.0, "D1_unit": "mm",
                                      "D2": 150.0, "D2_unit": "mm",
                                      "Q": 100.0, "Q_unit": "L/s",
                                      "rho": 1000.0, "g": 9.81})
    _assert_identical(direct, alt)
    assert math.isclose(_vals(alt)["dp"], 15.01, abs_tol=0.01)
    assert math.isclose(_vals(alt)["dh"], 1.53, abs_tol=0.01)
    assert "unit-diameter1-mm-m" in _formula_ids(alt)
    assert "unit-diameter2-mm-m" in _formula_ids(alt)
    assert "unit-flow-to-m3s" in _formula_ids(alt)
    assert _param_role(alt, "D_1") == "derived"
    assert _param_role(alt, "D_2") == "derived"
    assert _param_role(alt, "Q") == "derived"


def test_venturi_throat_check_uses_canonical_diameters():
    # D2 = 300 mm vs D1 = 150 mm is still "no Venturi" after conversion.
    with pytest.raises(ValidationError, match="smaller than the upstream"):
        _validate("hyd.venturi_meter", {"D1": 150.0, "D1_unit": "mm",
                                       "D2": 300.0, "D2_unit": "mm", "Q": 0.1})


# ══ hyd.pump_sizing ══════════════════════════════════════════════════════════
# Hand golden (flagship, Darcy): Q = 0.05 m³/s, H_static = 20 m,
# H_residual = 5 m, L = 200 m, D = 0.15 m, ΣK = 5, η = 0.70
#   V = 2.8294 m/s ;  hf = 8.965 m ;  h_minor = 2.0402 m
#   H = 20 + 5 + 8.965 + 2.0402 = 36.005 m
#   P_w = ρgQH = 1000·9.81·0.05·36.005/1000 = 17.661 kW
#   P = 17.661/0.70 = 25.229 kW
#   NPSHa = 10.33 − 0.24 + (−3) − 0.5 = 6.59 m (NPSHr 4.0 → margin 2.59 m)
PUMP = {"method": "darcy", "Q": 0.05, "H_static": 20.0, "H_residual": 5.0,
        "L": 200.0, "D": 0.15, "roughness": 0.045, "nu": 1.004e-6,
        "minor_K": 5.0, "efficiency": 0.70,
        "NPSH_required": 4.0, "suction_static": -3.0, "h_f_suction": 0.5}


def test_pump_sizing_lps_and_mm_identical():
    direct = _run("hyd.pump_sizing", PUMP)
    alt = _run("hyd.pump_sizing", {**PUMP, "Q": 50.0, "Q_unit": "L/s",
                                    "L": 200_000.0, "L_unit": "mm",
                                    "D": 150.0, "D_unit": "mm"})
    _assert_identical(direct, alt)
    assert math.isclose(_vals(alt)["H"], 36.005, abs_tol=1e-3)
    assert math.isclose(_vals(alt)["P_shaft"], 25.229, abs_tol=1e-3)
    assert math.isclose(_vals(alt)["NPSHa"], 6.59, abs_tol=0.01)
    assert "unit-flow-to-m3s" in _formula_ids(alt)
    assert "unit-length-mm-m" in _formula_ids(alt)
    assert "unit-diameter-mm-m" in _formula_ids(alt)
    assert _param_role(alt, "Q") == "derived"
    assert _param_role(alt, "L") == "derived"
    assert _param_role(alt, "D") == "derived"


def test_pump_sizing_overlarge_pipe_refused():
    with pytest.raises(ValidationError, match="at most 10 m"):
        _validate("hyd.pump_sizing", {**PUMP, "D": 11.0})
    with pytest.raises(ValidationError):
        _validate("hyd.pump_sizing", {**PUMP, "D": 10_001.0, "D_unit": "mm"})


# ══ env.sedimentation ════════════════════════════════════════════════════════
# Hand golden (flagship, Stokes): d = 0.02 mm, ρp = 2650 kg/m³, water 20 °C
# (ρ = 998.2 kg/m³, μ = 1.002e-3 Pa·s), Q = 8000 m³/d, A = 200 m²
#   vs = g(ρp − ρ)d²/(18μ) = 9.81·1651.8·(2e-5)²/(18·1.002e-3) = 0.3595 mm/s
#   vo = Q/A = 40 m/d ;  vs = 0.3595·86.4 = 31.06 m/d
#   E = min(vs/vo, 1) = 31.06/40 = 77.64% ;  t_d = A·H/Q = 200·3/8000·24 = 1.8 h
SED = {"solve_for": "efficiency", "diameter": 0.02, "particle_density": 2650.0,
       "temperature": 20.0, "flow": 8000.0, "surface_area": 200.0, "depth": 3.0}


def test_sedimentation_m_diameter_and_lps_flow_identical():
    direct = _run("env.sedimentation", SED)
    alt = _run("env.sedimentation", {**SED, "diameter": 0.00002, "diameter_unit": "m",
                                      "flow": 8000 / 86.4, "flow_unit": "L/s"})
    _assert_identical(direct, alt)
    assert math.isclose(_vals(alt)["removal"], 77.64, abs_tol=0.01)
    assert math.isclose(_vals(alt)["vs"], 0.3595, abs_tol=1e-4)
    assert math.isclose(_vals(alt)["t_detention"], 1.8, abs_tol=0.01)
    assert "unit-diameter-m-mm" in _formula_ids(alt)
    assert "unit-flow-to-m3day" in _formula_ids(alt)
    assert _param_role(alt, "d") == "derived"
    assert _param_role(alt, "Q") == "derived"


def test_sedimentation_velocity_with_m_diameter():
    # Velocity-only solve: no basin flow, so only the diameter converts.
    # Stokes hand calc as above: vs = 0.3595 mm/s.
    direct = _run("env.sedimentation", {"solve_for": "velocity", "diameter": 0.02,
                                          "particle_density": 2650.0, "temperature": 20.0})
    alt = _run("env.sedimentation", {"solve_for": "velocity", "diameter": 0.00002,
                                       "diameter_unit": "m", "particle_density": 2650.0,
                                       "temperature": 20.0})
    _assert_identical(direct, alt)
    assert math.isclose(_vals(alt)["vs"], 0.3595, abs_tol=1e-4)
    assert "unit-diameter-m-mm" in _formula_ids(alt)


def test_sedimentation_overlarge_diameter_refused():
    with pytest.raises(ValidationError, match="at most 100 mm"):
        _validate("env.sedimentation", {**SED, "diameter": 101.0})
    with pytest.raises(ValidationError):
        _validate("env.sedimentation", {**SED, "diameter": 0.101, "diameter_unit": "m"})


# ══ env.water_disinfection ═══════════════════════════════════════════════════
# Hand golden: Q = 10,000 m³/d, demand 1.0 mg/L, residual 0.5 mg/L, t = 30 min
#   dose = 1.0 + 0.5 = 1.5 mg/L ;  CT = 0.5 × 30 = 15 mg·min/L
#   daily chlorine M = Q × D = 10,000 × 1.5 g/m³ = 15 kg/day
#   (CT_req from Table B-1 at 10 °C, pH 7.0 is 106 — the worked plant FAILS,
#   margin −91, so the run is an anomaly by design; both runs must agree.)
DISINF = {"flow_m3_day": 10000.0, "chlorine_demand": 1.0, "residual_required": 0.5,
          "contact_time_min": 30.0, "temperature_c": 10.0, "ph": 7.0}


def test_disinfection_lps_and_m3s_flow_identical():
    direct = _run("env.water_disinfection", DISINF)
    assert direct["status"] == "anomaly"  # the worked plant fails its CT — by design
    alt_lps = _run("env.water_disinfection", {**DISINF, "flow_m3_day": 10000 / 86.4,
                                               "flow_unit": "L/s"})
    _assert_identical(direct, alt_lps)
    alt_m3s = _run("env.water_disinfection", {**DISINF, "flow_m3_day": 10000 / 86400.0,
                                               "flow_unit": "m3/s"})
    _assert_identical(direct, alt_m3s)
    assert math.isclose(_vals(alt_lps)["dose"], 1.5, abs_tol=1e-9)
    assert math.isclose(_vals(alt_lps)["CT"], 15.0, abs_tol=1e-9)
    assert math.isclose(_vals(alt_lps)["daily_kg"], 15.0, abs_tol=1e-9)
    assert "unit-flow-to-m3day" in _formula_ids(alt_lps)
    assert _param_role(alt_lps, "Q") == "derived"


def test_disinfection_over_cap_flow_refused():
    with pytest.raises(ValidationError, match="at most 1,000,000 m³/day"):
        _validate("env.water_disinfection", {**DISINF, "flow_m3_day": 20_000.0, "flow_unit": "L/s"})


# ══ env.water_filtration ═════════════════════════════════════════════════════
# Hand golden: Q = 10,000 m³/d, v = 5 m/h, n = 4 beds
#   Q_h = 10,000/24 = 416.67 m³/h ;  A = 416.67/5 = 83.33 m²
#   A_f = 83.33/4 = 20.83 → rounded UP to 21 m² each (84 m² provided)
#   v_actual = 416.67/84 = 4.96 m/h
#   backwash = 30 m/h × (10/60) h × 21 m² × 4 beds × 1/day = 420 m³/day (4.2%)
FILT = {"solve_for": "design", "flow_m3_day": 10000.0, "filtration_rate": 5.0,
        "n_beds": 4, "backwash_rate": 30.0, "backwash_duration_min": 10.0,
        "backwashes_per_day": 1.0}


def test_filtration_lps_flow_identical():
    direct = _run("env.water_filtration", FILT)
    alt = _run("env.water_filtration", {**FILT, "flow_m3_day": 10000 / 86.4,
                                         "flow_unit": "L/s"})
    _assert_identical(direct, alt)
    assert math.isclose(_vals(alt)["Q_m3_h"], 416.67, abs_tol=0.01)
    assert math.isclose(_vals(alt)["filter_area"], 83.33, abs_tol=0.01)
    assert _vals(alt)["bed_area"] == 21
    assert math.isclose(_vals(alt)["v_actual"], 4.96, abs_tol=0.01)
    assert math.isclose(_vals(alt)["backwash_m3_day"], 420.0, abs_tol=0.01)
    assert "unit-flow-to-m3day" in _formula_ids(alt)
    assert _param_role(alt, "Q") == "derived"


def test_filtration_default_unit_is_unchanged():
    plain = _run("env.water_filtration", FILT)
    explicit = _run("env.water_filtration", {**FILT, "flow_unit": "m3/day"})
    assert explicit["results"] == plain["results"]
    assert explicit["steps"] == plain["steps"]
    assert explicit["parameters"] == plain["parameters"]
    assert not [f for f in _formula_ids(explicit) if f.startswith("unit-")]
