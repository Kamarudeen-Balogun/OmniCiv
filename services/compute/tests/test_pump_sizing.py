"""Golden tests for hyd.pump_sizing (total dynamic head, pump power, NPSH).

Verifies the module: (a) is registered, (b) reproduces a hand-calculated
TDH and shaft power by Darcy–Weisbach / Colebrook–White, (c) reuses the
hyd.pipe_flow friction kernel (its head loss agrees with hyd.pipe_flow for
the same pipe and flow), (d) computes NPSH available and its margin against
NPSHr, (e) refuses — status anomaly — a duty whose NPSHa falls below its
NPSHr, and (f) rejects ill-posed inputs and returns a worked trace and
reproducible results.

Hand calculations
-----------------
FLAGSHIP  Q=0.05 m³/s, D=0.15 m, L=200 m, ε=0.045 mm, ν=1.004e-6,
    H_static=20 m, ΣK=5, η=0.70, H_residual=5 m,
    NPSHr=4 m, suction lift 3 m (suction_static=−3), h_f,suction=0.5 m
    A = (π/4)·0.15² = 0.0176715 m² ; V = 0.05/0.0176715 = 2.8294 m/s
    Re = 2.8294·0.15/1.004e-6 = 422,722 ; ε/D = 3.0e-4
    Colebrook 1/√f = −2log₁₀(ε/3.7D + 2.51/Re√f) → f = 0.01648
      (Swamee–Jain seed: 0.25/[log₁₀(8.108e-5 + 4.966e-5)]² = 0.01657)
    V²/2g = 2.8294²/(2·9.81) = 0.40803 m
    hf = 0.01648·(200/0.15)·0.40803 = 0.01648·544.04 = 8.965 m
    h_minor = 5·0.40803 = 2.040 m
    TDH = 20 + 8.965 + 2.040 + 5 = 36.005 m
    P_w = 1000·9.81·0.05·36.005/1000 = 17.661 kW
    P = 17.661/0.70 = 25.229 kW
    NPSHa = 10.33 − 0.24 + (−3) − 0.5 = 6.59 m ; margin = 6.59 − 4 = 2.59 m

HAZEN–WILLIAMS  same duty, C=130
    hf = 10.67·200·0.05^1.852/(130^1.852·0.15^4.87)
       = 8.311/(8222.9·9.7216e-5) = 8.311/0.79941 = 10.40 m
    TDH = 20 + 10.40 + 2.040 + 5 = 37.44 m

CAVITATION  flagship with NPSHr=8 m: NPSHa = 6.59 m < 8 m → anomaly with
no results (hard refusal, like the signal-timing Y ≥ 1 case).

CAVITATION_LIVE  the live check's case: flagship with NPSHr=10 m:
NPSHa = 6.59 m, margin = −3.41 m → anomaly with no results.
"""
from __future__ import annotations

import math

import pytest

from omniciv_compute.core import registry
from omniciv_compute.modules.hydraulics import pump_sizing  # noqa: F401  self-registers hyd.pump_sizing

CITE = "Darcy–Weisbach / Colebrook–White; pump power P = ρgQH/η; NPSH available vs required"

FLAGSHIP = {"method": "darcy", "Q": 0.05, "H_static": 20.0, "H_residual": 5.0,
            "L": 200.0, "D": 0.15, "roughness": 0.045, "nu": 1.004e-6,
            "minor_K": 5.0, "efficiency": 0.70,
            "NPSH_required": 4.0, "suction_static": -3.0, "h_f_suction": 0.5}
HW = dict(FLAGSHIP, method="hazen_williams", hw_C=130.0)
CAVITATING = dict(FLAGSHIP, NPSH_required=8.0)
CAVITATING_LIVE = dict(FLAGSHIP, NPSH_required=10.0)
NO_NPSH_CHECK = {k: v for k, v in FLAGSHIP.items() if k != "NPSH_required"}


def _run(inputs):
    module = registry.get("hyd.pump_sizing")
    assert module is not None, "hyd.pump_sizing should be registered"
    return module.run(inputs, standard_citation=CITE)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── Registration & flagship (Darcy / Colebrook) ───────────────────────────────

def test_registered_and_ok():
    assert _run(FLAGSHIP)["status"] == "ok"


def test_flagship_velocity_reynolds_friction():
    v = _vals(_run(FLAGSHIP))
    assert math.isclose(v["V"], 2.8294, abs_tol=0.001)
    assert math.isclose(v["Re"], 422722.0, abs_tol=1000.0)
    assert math.isclose(v["f"], 0.01648, abs_tol=0.0002)


def test_flagship_head_loss_and_tdh_match_hand_calc():
    v = _vals(_run(FLAGSHIP))
    assert math.isclose(v["hf"], 8.965, abs_tol=0.05)
    assert math.isclose(v["h_minor"], 2.040, abs_tol=0.01)
    assert math.isclose(v["H"], 36.005, abs_tol=0.1)


def test_flagship_power_matches_hand_calc():
    v = _vals(_run(FLAGSHIP))
    assert math.isclose(v["P_water"], 17.661, abs_tol=0.1)
    assert math.isclose(v["P_shaft"], 25.229, abs_tol=0.15)


def test_flagship_npsh_and_margin():
    v = _vals(_run(FLAGSHIP))
    assert math.isclose(v["NPSHa"], 6.59, abs_tol=0.01)
    assert math.isclose(v["NPSH_margin"], 2.59, abs_tol=0.01)
    out = _run(FLAGSHIP)
    assert any(c["name"] == "npsh_adequate" and c["passed"] for c in out["checks"])


# ── Kernel reuse: same pipe and flow as hyd.pipe_flow ─────────────────────────

def test_head_loss_agrees_with_pipe_flow():
    from omniciv_compute.modules.hydraulics import pipe_flow  # noqa: F401
    pipe = registry.get("hyd.pipe_flow")
    assert pipe is not None, "hyd.pipe_flow should be registered"
    pipe_out = pipe.run({"method": "darcy", "solve_for": "head_loss",
                         "L": 200.0, "D": 0.15, "Q": 0.05,
                         "roughness": 0.045, "nu": 1.004e-6, "minor_K": 5.0},
                        standard_citation=CITE)
    pipe_vals = {r["key"]: r["value"] for r in pipe_out["results"]}
    v = _vals(_run(FLAGSHIP))
    assert math.isclose(v["hf"], pipe_vals["hf"], abs_tol=1e-9)
    assert math.isclose(v["h_minor"], pipe_vals["h_minor"], abs_tol=1e-9)
    assert math.isclose(v["V"], pipe_vals["V"], abs_tol=1e-9)


# ── Hazen–Williams branch ─────────────────────────────────────────────────────

def test_hazen_williams_head_loss_and_tdh():
    v = _vals(_run(HW))
    assert math.isclose(v["hf"], 10.40, abs_tol=0.05)
    assert math.isclose(v["H"], 37.44, abs_tol=0.1)
    assert _run(HW)["status"] == "ok"


# ── NPSH refusal ─────────────────────────────────────────────────────────────

def test_cavitating_duty_is_anomaly_not_silent_pass():
    out = _run(CAVITATING)
    assert out["status"] == "anomaly"
    assert any(c["name"] == "npsh_adequate" and not c["passed"] for c in out["checks"])
    # Hard refusal, like the signal-timing Y ≥ 1 case: no result at all —
    # the head and power the duty needs are NOT reported for a pump that
    # would cavitate on it (presenting them reads as a sizing that passed).
    assert out["results"] == []
    assert any("CAVITATES" in lim for lim in out["limitations"])
    # The derivation still shows how far short NPSHa falls, the failed
    # check teaches why, and the parameters carry the refusal quantities.
    labels = [s["label"] for s in out["steps"]]
    assert "NPSH margin" in labels
    params = {p["symbol"]: p["value"] for p in out["parameters"]}
    assert params["NPSH_a"] == "6.590"
    assert params["NPSH_r"] == "8"
    assert params["ΔNPSH"] == "-1.410"
    failed = next(c for c in out["checks"] if c["name"] == "npsh_adequate")
    assert "6.590" in failed["detail"] and "cavitates" in failed["detail"]


def test_live_cavitation_case_is_refused_with_no_results():
    # The live check's case: NPSHr raised 4 → 10 m (NPSHa 6.59 m, margin −3.41 m).
    out = _run(CAVITATING_LIVE)
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any(c["name"] == "npsh_adequate" and not c["passed"] for c in out["checks"])
    assert any("CAVITATES" in lim for lim in out["limitations"])
    params = {p["symbol"]: p["value"] for p in out["parameters"]}
    assert params["NPSH_a"] == "6.590"
    assert params["NPSH_r"] == "10"
    assert params["ΔNPSH"] == "-3.410"


def test_no_npshr_means_no_npsh_check():
    out = _run(NO_NPSH_CHECK)
    assert out["status"] == "ok"
    assert not any(c["name"] == "npsh_adequate" for c in out["checks"])
    assert any("NOT checked" in lim for lim in out["limitations"])


# ── Trace, reproducibility, validation ────────────────────────────────────────

def test_worked_trace_covers_head_and_power():
    out = _run(FLAGSHIP)
    labels = [s["label"] for s in out["steps"]]
    assert "Total dynamic head" in labels
    assert "Shaft power" in labels
    assert "NPSH available" in labels
    assert len(out["plots"]) == 1 and out["plots"][0]["kind"] == "pump_system"
    assert out["provenance"]["module_key"] == "hyd.pump_sizing"
    assert out["provenance"]["module_version"] == "0.1.0"


def test_reproducible():
    assert _run(FLAGSHIP) == _run(FLAGSHIP)


def test_rejects_ill_posed_inputs():
    module = registry.get("hyd.pump_sizing")
    assert module.run({"method": "darcy", "Q": -0.05, "H_static": 20.0,
                       "L": 200.0, "D": 0.15})["status"] == "validation_error"
    assert module.run({"method": "hazen_williams", "Q": 0.05, "H_static": 20.0,
                       "L": 200.0, "D": 0.15})["status"] == "validation_error"
    assert module.run(dict(FLAGSHIP, efficiency=1.5))["status"] == "validation_error"
    with pytest.raises(Exception):
        # Direct schema validation also refuses a zero discharge.
        from omniciv_compute.schemas.hydraulics.pump_sizing import PumpSizingInput
        PumpSizingInput(Q=0.0, H_static=20.0, L=200.0, D=0.15)


# ── Plot: pump system elevation + head stack ─────────────────────────────────

def test_plot_carries_pump_system():
    out = _run(FLAGSHIP)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "pump_system"
    assert p["H_static"] == 20.0 and p["H_residual"] == 5.0
    assert p["hf"] == 8.965 and p["h_minor"] == 2.0402
    assert p["H"] == 36.005
    assert p["suction_static"] == -3.0  # 3 m suction lift
    assert p["NPSHa"] == 6.59 and p["NPSHr"] == 4.0 and p["NPSH_margin"] == 2.59
    assert p["P_water"] == 17.661 and p["P_shaft"] == 25.229


def test_cavitating_duty_carries_no_plot():
    # The refusal reports no head and no power — and no diagram either.
    assert _run(CAVITATING)["plots"] == []
    assert _run(CAVITATING_LIVE)["plots"] == []
