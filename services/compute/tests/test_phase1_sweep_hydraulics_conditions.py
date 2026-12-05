"""Phase 1 stated-conditions — hydraulics final sweep (group C).

Every conditional step in the hydraulics calculations states the condition
tested, the numbers compared, the branch taken and the clause — phrased for
the exact condition happening, whether it bites or not. Step text only: the
goldens below are the engine's own outputs, asserted so a future edit that
moves a value fails here.

Modules: manning, hydraulic_jump, pipe_flow, pump_sizing, sewer_design,
flood_frequency, rational_runoff, water_demand, venturi_meter.

No-conditional-steps modules (verified by reading them — straight-line
formulas, no branches, caps, floors or governing terms): hydrostatic_pressure,
infiltration, unit_hydrograph. They carry golden pins only, as a guard that
this pass did not touch their numbers.

Audit number-level findings belong to a separate audit-fix batch and are NOT
pinned here: C2 (sewer v_min default 0.6 vs Sewers for Adoption 0.75 foul /
1.0 surface-water, checked at design flow not one-third flow) — the sewer
tests below pass v_min/v_max explicitly and assert only the step TEXT states
the comparison with the supplied limits, never that the 0.6 default is the
correct standard.
"""

import math

from omniciv_compute.core import registry

_MAN = registry.get("hyd.manning")
_JUMP = registry.get("hyd.hydraulic_jump")
_PIPE = registry.get("hyd.pipe_flow")
_PUMP = registry.get("hyd.pump_sizing")
_SEWER = registry.get("hyd.sewer_design")
_FLOOD = registry.get("hyd.flood_frequency")
_RAT = registry.get("hyd.rational_runoff")
_DEMAND = registry.get("hyd.water_demand")
_VENT = registry.get("hyd.venturi_meter")
_HYDRO = registry.get("hyd.hydrostatic_pressure")
_INF = registry.get("hyd.infiltration")
_UH = registry.get("hyd.unit_hydrograph")


def _step(out, label):
    return next(s for s in out["steps"] if s["label"] == label)


def _text(out, label):
    return _step(out, label)["substituted"]


def _note(out, label):
    return _step(out, label).get("note") or ""


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _man(**kw):
    base = {"b": 6.0, "y": 2.0, "side_slope": 2.0, "n": 0.025, "bed_slope": 0.001}
    base.update(kw)
    return _MAN.run(base, standard_citation="test")


def _jump(**kw):
    base = {"y1": 0.5, "q": 3.0, "g": 9.81}
    base.update(kw)
    return _JUMP.run(base, standard_citation="test")


def _pipe(**kw):
    base = {"method": "darcy", "solve_for": "head_loss", "L": 1000.0, "D": 0.3,
            "Q": 0.1, "roughness": 0.045, "nu": 1.004e-6}
    base.update(kw)
    if base.get("Q") is None:
        del base["Q"]  # velocity-given runs: Q must be absent, not None
    return _PIPE.run(base, standard_citation="test")


_PUMP_FLAG = {"method": "darcy", "Q": 0.05, "H_static": 20.0, "H_residual": 5.0,
              "L": 200.0, "D": 0.15, "roughness": 0.045, "nu": 1.004e-6,
              "minor_K": 5.0, "efficiency": 0.70,
              "NPSH_required": 4.0, "suction_static": -3.0, "h_f_suction": 0.5}


def _pump(**kw):
    base = dict(_PUMP_FLAG)
    base.update(kw)
    return _PUMP.run(base, standard_citation="test")


def _sewer(**kw):
    # v_min/v_max passed explicitly; audit C2 fixed the old 0.6 default —
    # the foul default is now 0.75 m/s (Sewerage Sector Guidance App. C),
    # so the explicit 0.75 here matches the default. The self-cleansing
    # comparison now lives on its own "Self-cleansing velocity" step (foul:
    # at one-third design flow), and the velocity step carries only the
    # 3 m/s scour comparison.
    base = {"solve_for": "check", "D": 0.3, "n": 0.013, "bed_slope": 0.005,
            "depth_ratio": 0.5, "v_min": 0.75, "v_max": 3.0}
    base.update(kw)
    return _SEWER.run(base, standard_citation="test")


def _flood(**kw):
    base = {"mean": 45.0, "std_dev": 12.0, "return_period": 100.0, "n_years": 20}
    base.update(kw)
    return _FLOOD.run(base, standard_citation="test")


def _rat(**kw):
    base = {"area_km2": 2.5, "runoff_coefficient": 0.45, "flow_path_m": 800.0,
            "slope": 0.02, "intensity_mm_hr": 80.0}
    base.update(kw)
    return _RAT.run(base, standard_citation="test")


def _demand(**kw):
    base = {"population": 10000, "per_capita": 150.0, "peak_day_factor": 1.5,
            "peak_hour_factor": 2.5, "losses_pct": 0.0, "storage_days": 0.5,
            "fire_storage": 100.0}
    base.update(kw)
    return _DEMAND.run(base, standard_citation="test")


def _vent(**kw):
    base = {"D1": 0.3, "D2": 0.15, "Q": 0.1}
    base.update(kw)
    return _VENT.run(base, standard_citation="test")


# ── manning: Froude regime ───────────────────────────────────────────────────

def test_manning_subcritical_states_the_comparison():
    out = _man()
    note = _note(out, "Froude number and flow regime")
    assert "Fr = 0.410 < 1, so the flow is subcritical" in note
    v = _vals(out)
    assert math.isclose(v["Q"], 30.723, abs_tol=0.01)
    assert math.isclose(v["Fr"], 0.410, abs_tol=0.01)


def test_manning_supercritical_states_the_comparison():
    out = _man(bed_slope=0.02)
    note = _note(out, "Froude number and flow regime")
    assert "Fr = 1.835 > 1, so the flow is supercritical" in note
    assert math.isclose(_vals(out)["Q"], 137.396, abs_tol=0.01)


def test_manning_unreachable_normal_depth_states_no_depth_exists():
    out = _MAN.run(
        {"shape": "circular", "diameter": 1.0, "n": 0.013, "bed_slope": 0.005,
         "solve_for": "normal_depth", "target_Q": 10.0},
        standard_citation="test")
    assert out["status"] == "anomaly"
    txt = _text(out, "Maximum available discharge")
    assert "< target 10 m³/s" in txt
    note = _note(out, "Maximum available discharge")
    assert "even the peak discharge cannot reach the target" in note
    assert "no normal depth exists" in note


def test_manning_reachable_normal_depth_golden():
    out = _MAN.run(
        {"shape": "circular", "diameter": 1.0, "n": 0.013, "bed_slope": 0.005,
         "solve_for": "normal_depth", "target_Q": 1.0},
        standard_citation="test")
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["y_n"], 0.552, abs_tol=0.001)
    assert math.isclose(_vals(out)["Q"], 1.0, abs_tol=0.001)


# ── hydraulic jump: approach regime, downstream regime, USBR/Chow band ──────

def test_jump_supercritical_approach_and_subcritical_exit():
    out = _jump()
    assert "Fr₁ = 2.709 > 1, so the approach is supercritical" in _note(out, "Upstream Froude number")
    assert "Fr₂ = 0.439 < 1, so the flow leaves subcritical" in _note(out, "Downstream velocity & Froude number")
    v = _vals(out)
    assert math.isclose(v["y2"], 1.682, abs_tol=0.001)
    assert math.isclose(v["energy_loss"], 0.491, abs_tol=0.001)


def test_jump_oscillating_band_stated():
    note = _note(_jump(), "Jump classification & height")
    assert "2.5 ≤ Fr₁ = 2.709 < 4.5, so an oscillating jump (USBR/Chow)" in note


def test_jump_undular_band_stated():
    note = _note(_jump(y1=0.9), "Jump classification & height")
    assert "1 < Fr₁ = 1.122 < 1.7, so an undular jump (USBR/Chow)" in note
    assert math.isclose(_vals(_jump(y1=0.9))["Fr1"], 1.122, abs_tol=0.001)


def test_jump_strong_band_stated():
    note = _note(_jump(y1=0.2), "Jump classification & height")
    assert "Fr₁ = 10.709 ≥ 9, so a strong jump (USBR/Chow)" in note


def test_jump_no_jump_both_regimes_stated():
    out = _jump(y1=1.0)
    assert out["status"] == "anomaly"
    assert "Fr₁ = 0.958 ≤ 1, so the approach is not supercritical" in _note(out, "Upstream Froude number")
    assert "Fr₂ = 1.044 ≥ 1, so the flow does not leave subcritical" in _note(out, "Downstream velocity & Froude number")
    assert "Fr₁ = 0.958 ≤ 1, so no jump forms at all" in _note(out, "Jump classification & height")


# ── pipe flow: Reynolds regime per friction relation ─────────────────────────

def test_pipe_turbulent_colebrook_states_the_regime():
    out = _pipe()
    note = _note(out, "Friction factor (Colebrook–White, implicit)")
    assert "Re = 422,722 ≥ 4000, so the flow is fully turbulent" in note
    assert "Colebrook–White relation applies" in note
    v = _vals(out)
    assert math.isclose(v["f"], 0.01522, abs_tol=0.0002)
    assert math.isclose(v["hf"], 5.1768, abs_tol=0.01)


def test_pipe_transitional_colebrook_states_the_range():
    out = _pipe(Q=None, L=100.0, D=0.05, V=0.06, nu=1.0e-6)
    note = _note(out, "Friction factor (Colebrook–White, implicit)")
    assert "Re = 3,000 lies in the transitional range (2300–4000)" in note
    assert "head loss is indicative" in note
    assert math.isclose(_vals(out)["Re"], 3000.0, abs_tol=1.0)


def test_pipe_transitional_swamee_jain_states_the_range():
    out = _pipe(Q=None, L=100.0, D=0.05, V=0.06, nu=1.0e-6, friction_model="swamee_jain")
    note = _note(out, "Friction factor (Swamee–Jain, explicit)")
    assert "Re = 3,000 lies in the transitional range (2300–4000)" in note
    assert "Swamee–Jain relation is used anyway" in note


def test_pipe_laminar_branch_already_states_the_comparison():
    out = _pipe(Q=None, L=100.0, D=0.05, V=0.04, nu=1.0e-6)
    txt = _text(out, "Friction factor (laminar, Hagen–Poiseuille)")
    assert "Re = 2,000 < 2300 ⇒ laminar" in txt
    assert math.isclose(_vals(out)["f"], 0.032, abs_tol=0.001)


def test_pipe_hazen_williams_states_no_reynolds_branch():
    out = _pipe(method="hazen_williams", hw_C=130.0)
    note = _note(out, "Head loss (Hazen–Williams)")
    assert "presumes fully turbulent water flow" in note
    assert "no Reynolds number is computed" in note
    assert math.isclose(_vals(out)["hf"], 6.4204, abs_tol=0.01)


def test_pipe_total_head_states_minor_losses_both_sides():
    assert "ΣK = 0, so there are no minor losses" in _note(_pipe(), "Total head loss")
    out = _pipe(minor_K=2.5)
    assert "ΣK = 2.5 > 0, so the minor losses add to the friction loss" in _note(out, "Total head loss")
    assert math.isclose(_vals(out)["h"], 5.4318, abs_tol=0.01)


def test_pipe_hw_diameter_unreachable_gets_a_step():
    out = _pipe(method="hazen_williams", solve_for="diameter", hw_C=130.0,
                hf_available=1e-8)
    assert out["status"] == "anomaly"
    txt = _text(out, "Target not reachable")
    assert "wider than the 10 m pipe cap" in txt


def test_pipe_darcy_diameter_unreachable_gets_a_step():
    out = _pipe(solve_for="diameter", hf_available=1e-7)
    assert out["status"] == "anomaly"
    txt = _text(out, "Target not reachable")
    assert "no pipe within the 10 m cap keeps the loss in budget" in txt


# ── pump sizing: regime, NPSH, velocity guide ───────────────────────────────

def test_pump_flagship_regime_and_goldens():
    out = _pump()
    note = _note(out, "Friction factor (Colebrook–White, implicit)")
    assert "Re = 422,722 ≥ 4000, so the flow is fully turbulent" in note
    v = _vals(out)
    assert math.isclose(v["H"], 36.005, abs_tol=0.01)
    assert math.isclose(v["P_shaft"], 25.229, abs_tol=0.01)
    assert math.isclose(v["NPSHa"], 6.59, abs_tol=0.01)
    assert math.isclose(v["NPSH_margin"], 2.59, abs_tol=0.01)


def test_pump_npsh_margin_states_all_three_outcomes():
    assert "ΔNPSH = 2.590 m ≥ 0.5 m, so the pump has comfortable head to spare" in _note(
        _pump(), "NPSH margin")
    assert "under the usual 0.5 m allowance, so the duty is marginal" in _note(
        _pump(NPSH_required=6.3), "NPSH margin")
    assert math.isclose(_vals(_pump(NPSH_required=6.3))["NPSH_margin"], 0.29, abs_tol=0.01)
    out = _pump(NPSH_required=8.0)
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert "ΔNPSH = -1.410 m < 0, so NPSHa falls short of NPSHr" in _note(out, "NPSH margin")
    assert "the pump cavitates and the duty is refused" in _note(out, "NPSH margin")


def test_pump_npsh_available_states_whether_the_check_happens():
    assert "NPSHr = 4 m was supplied, so the margin is checked in the next step" in _note(
        _pump(), "NPSH available")
    no_check = {k: v for k, v in _PUMP_FLAG.items() if k != "NPSH_required"}
    out = _PUMP.run(no_check, standard_citation="test")
    assert "no NPSHr was supplied, so the margin cannot be checked" in _note(out, "NPSH available")


def test_pump_velocity_guide_both_sides():
    assert "V = 2.8294 m/s ≤ 3 m/s, inside the usual guide" in _note(
        _pump(), "Mean velocity (continuity)")
    out = _pump(Q=0.06)
    assert "V = 3.3953 m/s is above the usual 3 m/s guide" in _note(out, "Mean velocity (continuity)")
    assert math.isclose(_vals(out)["V"], 3.3953, abs_tol=0.001)


def test_pump_transitional_and_hw_branches():
    out = _pump(Q=0.000355)
    note = _note(out, "Friction factor (Colebrook–White, implicit)")
    assert "Re = 3,001 lies in the transitional range (2300–4000)" in note
    out = _pump(method="hazen_williams", hw_C=130.0)
    assert "presumes fully turbulent water flow" in _note(out, "Friction head loss (Hazen–Williams)")
    assert math.isclose(_vals(out)["H"], 37.442, abs_tol=0.01)


def test_pump_tdh_states_minor_losses_both_sides():
    assert "ΣK = 5 > 0, so the minor losses are part of the head" in _note(
        _pump(), "Total dynamic head")
    out = _pump(minor_K=0.0)
    assert "ΣK = 0, so there are no minor losses" in _note(out, "Total dynamic head")
    assert math.isclose(_vals(out)["H"], 33.965, abs_tol=0.01)


# ── sewer: velocity limits (limits supplied explicitly — see C2 note above) ──

def test_sewer_velocity_limits_pass_both_stated():
    out = _sewer()
    note = _note(out, "Mean velocity (Manning)")
    assert "V = 0.967 m/s ≤ 3 m/s, so no scour risk" in note
    sc = _note(out, "Self-cleansing velocity")
    assert "V = 0.967 m/s ≥ 0.75 m/s at the stated depth (y/D = 0.5), so the flow is self-cleansing" in sc
    v = _vals(out)
    assert math.isclose(v["Q"], 0.0342, abs_tol=0.0005)
    assert math.isclose(v["V"], 0.967, abs_tol=0.005)


def test_sewer_too_slow_states_the_self_cleansing_fail():
    out = _sewer(bed_slope=0.0005)
    assert out["status"] == "anomaly"
    note = _note(out, "Self-cleansing velocity")
    assert "V = 0.306 m/s < 0.75 m/s at the stated depth (y/D = 0.5), so the flow is too slow to self-cleanse" in note
    assert "the design is refused" in note


def test_sewer_too_fast_states_the_scour_fail():
    out = _sewer(bed_slope=0.05)
    assert out["status"] == "anomaly"
    note = _note(out, "Mean velocity (Manning)")
    assert "V = 3.059 m/s > 3 m/s, so the flow would scour" in note
    assert "the design is refused" in note


def test_sewer_diameter_names_the_governing_size():
    out = _sewer(solve_for="diameter", Q_design=0.05, bed_slope=0.005)
    assert out["status"] == "ok"
    note = _note(out, "Smallest standard diameter carrying the design flow")
    assert "D = 0.3 m is the first standard size whose Q_full (0.0684 m³/s) reaches Q_design = 0.05 m³/s" in note
    assert "the next smaller size (0.225 m) carries only 0.0318 m³/s" in note
    assert "V = 1.056 m/s ≤ 3 m/s, so no scour risk" in _note(out, "Velocity at the design flow")
    assert "V = 0.798 m/s ≥ 0.75 m/s at one-third design flow (y/D = 0.336), so the flow is self-cleansing" in _note(out, "Self-cleansing velocity")
    assert math.isclose(_vals(out)["D"], 0.3, abs_tol=1e-9)
    assert math.isclose(_vals(out)["y_over_D"], 0.635, abs_tol=0.02)


def test_sewer_diameter_anomaly_states_no_size_carries_it():
    out = _sewer(solve_for="diameter", Q_design=3.0, bed_slope=0.005)
    assert out["status"] == "anomaly"
    note = _note(out, "Full-bore capacity scan")
    assert "no standard diameter carries Q_design = 3 m³/s" in note
    assert "even the largest (1.20 m) carries only 2.7568 m³/s" in note


def test_sewer_slope_self_cleansing_fails_at_one_third_flow():
    # Audit C2: the slope that recovers Q at y/D = 0.8 gives V = 0.825 m/s
    # at the design flow, but only V_sc = 0.647 m/s at one-third design
    # flow — below the foul 0.75 m/s minimum — so the design is honestly
    # refused even though the design-flow velocity passes.
    out = _sewer(solve_for="slope", Q_design=0.05, D=0.3, depth_ratio=0.8)
    assert out["status"] == "anomaly"
    assert "V = 0.825 m/s ≤ 3 m/s, so no scour risk" in _note(out, "Velocity at the design flow")
    assert "V = 0.647 m/s < 0.75 m/s at one-third design flow (y/D = 0.393), so the flow is too slow to self-cleanse" in _note(out, "Self-cleansing velocity")
    assert math.isclose(_vals(out)["S"], 0.002798, abs_tol=0.00005)


# ── flood frequency: record-length condition ─────────────────────────────────

def test_flood_short_record_states_the_extrapolation():
    out = _flood()
    note = _note(out, "100-year flood")
    assert "Only 20 years of record for a 100-year estimate" in note
    assert "the result is an extrapolation and its uncertainty is large" in note
    assert math.isclose(_vals(out)["Q_T"], 82.6, abs_tol=0.1)
    assert any("20 years of record is short" in a for a in out["assumptions"])


def test_flood_long_record_states_no_short_record_warning():
    out = _flood(n_years=40)
    note = _note(out, "100-year flood")
    assert "40 years of record, at or above the 30-year rule of thumb" in note
    assert "the short-record limitation does not apply" in note
    assert not any("years of record" in lim for lim in out["limitations"])
    assert any("does not apply" in a for a in out["assumptions"])


# ── rational runoff: catchment-size condition ────────────────────────────────

def test_rational_small_catchment_states_the_condition_holds():
    out = _rat()
    note = _note(out, "Peak discharge (rational method)")
    assert "A = 2.5 km² ≤ 5 km², so the rational method's small-catchment condition holds" in note
    assert math.isclose(_vals(out)["Qp"], 25.0, abs_tol=0.01)


def test_rational_large_catchment_states_the_range_is_exceeded():
    out = _rat(area_km2=8.0)
    note = _note(out, "Peak discharge (rational method)")
    assert "A = 8 km² > 5 km², so the rational method is stretched past its ~5 km² range" in note
    assert math.isclose(_vals(out)["Qp"], 80.0, abs_tol=0.01)


# ── water demand: per-capita range + losses branches ─────────────────────────

def test_demand_per_capita_range_both_sides():
    out = _demand()
    assert "q = 150 L/person/day sits inside the usual 20–500 design range" in _note(out, "Average daily demand")
    v = _vals(out)
    assert math.isclose(v["ADD_m3d"], 1500.0, abs_tol=0.01)
    assert math.isclose(v["storage_m3"], 1225.0, abs_tol=0.01)
    out = _demand(per_capita=10.0)
    assert "q = 10 L/person/day sits outside the usual 20–500 design range" in _note(out, "Average daily demand")
    assert math.isclose(_vals(out)["ADD_m3d"], 100.0, abs_tol=0.01)


def test_demand_losses_branches_already_stated():
    txt = _text(_demand(), "Grossed-up average demand (losses)")
    assert "no losses allowed for (losses = 0%)" in txt
    txt = _text(_demand(losses_pct=20.0), "Grossed-up average demand (losses)")
    assert "ADD_gross = 1500.0·(1 + 20/100) = 1800.0" in txt
    assert math.isclose(_vals(_demand(losses_pct=20.0))["ADD_gross_m3d"], 1800.0, abs_tol=0.01)


# ── venturi: throat ratio stated for the actual diameters ────────────────────

def test_venturi_halved_throat_states_the_ratio():
    out = _vent()
    assert "A₂/A₁ = (D₂/D₁)² = 0.25 — the throat is 0.25 of the upstream area — the diameter halved" in _note(out, "Throat area")
    assert "4× the upstream velocity" in _note(out, "Throat velocity (continuity)")
    v = _vals(out)
    assert math.isclose(v["V2"], 5.6588, abs_tol=0.001)
    assert math.isclose(v["dp"], 15.01, abs_tol=0.01)


def test_venturi_non_halved_throat_states_the_actual_ratio():
    out = _vent(D2=0.1)
    assert "A₂/A₁ = (D₂/D₁)² = 0.111 — the throat is 0.111 of the upstream area" in _note(out, "Throat area")
    assert "9× the upstream velocity" in _note(out, "Throat velocity (continuity)")
    v = _vals(out)
    assert math.isclose(v["V2"], 12.7324, abs_tol=0.001)
    assert math.isclose(v["dp"], 80.06, abs_tol=0.01)


# ── no-conditional-steps modules: golden pins only ───────────────────────────
# hydrostatic_pressure, infiltration and unit_hydrograph are straight-line
# formulas — no branches, caps, floors or governing terms to state. Verified
# by reading each module; these pins only guard that this pass did not move
# their numbers.

def test_hydrostatic_no_conditional_steps_golden_pin():
    out = _HYDRO.run(
        {"rho": 1000.0, "g": 9.81, "depth": 5.0, "top_depth": 2.0,
         "gate_height": 2.0, "gate_width": 1.0, "p_atm": 101.3},
        standard_citation="test")
    v = _vals(out)
    assert v["p_gauge"] == 49.05
    assert v["p_centroid"] == 29.43
    assert v["F"] == 58.86
    assert v["head"] == 5.0


def test_infiltration_no_conditional_steps_golden_pin():
    out = _INF.run({"rainfall_mm": 60.0, "runoff_mm": 24.0, "duration_hr": 3.0},
                   standard_citation="test")
    v = _vals(out)
    assert v["losses"] == 36
    assert v["phi_index"] == 12.0


def test_unit_hydrograph_no_conditional_steps_golden_pin():
    out = _UH.run({"rainfall_mm": 80.0, "losses_mm": 30.0, "area_km2": 2.5,
                   "base_time_hr": 6.0},
                  standard_citation="test")
    v = _vals(out)
    assert v["Pe"] == 50
    assert v["runoff_volume"] == 125000
    assert v["Qp"] == 11.57
    assert v["Qavg"] == 5.79
