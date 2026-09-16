"""Golden tests for hyd.pipe_flow (head loss in a pressurised full-bore pipe).

Verifies the module: (a) is registered, (b) reproduces hand-calculated head loss
by Darcy–Weisbach (laminar 64/Re and turbulent Colebrook–White / Swamee–Jain)
and by Hazen–Williams, (c) classifies the flow regime from the Reynolds number,
(d) adds minor losses, (e) inverts to the discharge and to the diameter and
round-trips its own head loss, (f) returns a worked trace + Moody / system plot
and is reproducible, and (g) rejects ill-posed inputs and reports an unreachable
target honestly.

Hand calculations
-----------------
LAMINAR   D=0.05, L=100, V=0.04, ν=1e-6
    Re = 0.04·0.05/1e-6 = 2000 (<2300 ⇒ laminar) ; f = 64/2000 = 0.032
    hf = 0.032·(100/0.05)·0.04²/(2·9.81) = 0.032·2000·8.15494e-5 = 0.0052192 m
    (Hagen–Poiseuille cross-check 32νLV/(gD²) = 0.0052191 m)

TURBULENT (flagship)  D=0.3, L=1000, Q=0.1, ε=0.045 mm, ν=1.004e-6
    A = (π/4)0.3² = 0.0706858 ; V = 0.1/0.0706858 = 1.41472 m/s
    Re = 1.41472·0.3/1.004e-6 = 422,724 ; ε/D = 1.5e-4
    Colebrook 1/√f = −2log₁₀(ε/3.7D + 2.51/Re√f) → f = 0.015218
    hf = 0.015218·(1000/0.3)·1.41472²/(2·9.81) = 0.015218·340.03 = 5.175 m

HAZEN–WILLIAMS  D=0.3, L=1000, Q=0.1, C=130
    hf = 10.67·1000·0.1^1.852 / (130^1.852·0.3^4.87)
       = 150.026 / (8223.0·0.00284170) = 6.420 m

MINOR LOSSES  flagship + ΣK=2.5 : h_minor = 2.5·1.41472²/(2·9.81) = 0.2550 m
    h = 5.175 + 0.255 = 5.430 m
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

CITE = "Darcy–Weisbach / Colebrook–White; Hazen–Williams (Chadwick & Morfett, Hydraulics in Civil and Environmental Engineering)"

FLAGSHIP = {"method": "darcy", "solve_for": "head_loss",
            "L": 1000.0, "D": 0.3, "Q": 0.1, "roughness": 0.045, "nu": 1.004e-6}
LAMINAR = {"method": "darcy", "solve_for": "head_loss",
           "L": 100.0, "D": 0.05, "V": 0.04, "nu": 1.0e-6}
HW = {"method": "hazen_williams", "solve_for": "head_loss",
      "L": 1000.0, "D": 0.3, "Q": 0.1, "hw_C": 130.0}


def _run(inputs):
    module = registry.get("hyd.pipe_flow")
    assert module is not None, "hyd.pipe_flow should be registered"
    return module.run(inputs, standard_citation=CITE)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── Registration & Darcy turbulent (flagship) ─────────────────────────────────

def test_registered_and_ok():
    assert _run(FLAGSHIP)["status"] == "ok"


def test_flagship_turbulent_matches_hand_calc():
    v = _vals(_run(FLAGSHIP))
    assert math.isclose(v["V"], 1.4147, abs_tol=0.001)
    assert math.isclose(v["Re"], 422724.0, abs_tol=1000.0)
    assert math.isclose(v["f"], 0.015218, abs_tol=0.0002)
    assert math.isclose(v["hf"], 5.175, abs_tol=0.06)


def test_flagship_regime_is_turbulent():
    plot = _run(FLAGSHIP)["plots"][0]
    assert plot["regime"] == "turbulent"


# ── Laminar branch (exact) ────────────────────────────────────────────────────

def test_laminar_friction_factor_and_head_loss():
    v = _vals(_run(LAMINAR))
    assert math.isclose(v["Re"], 2000.0, abs_tol=1.0)
    assert math.isclose(v["f"], 0.032, abs_tol=1e-6)       # 64/Re exactly
    # Hagen–Poiseuille hf = 0.00521916 m; the engine reports hf to 4 dp (0.0052),
    # so the tolerance must clear 4-dp rounding (max 5e-5) — the tight check is on f.
    assert math.isclose(v["hf"], 0.0052192, abs_tol=1e-4)


def test_laminar_regime_label():
    assert _run(LAMINAR)["plots"][0]["regime"] == "laminar"


def test_velocity_and_discharge_inputs_agree():
    # LAMINAR is posed with V; the same case posed with the equivalent Q must match
    A = math.pi / 4.0 * 0.05 ** 2
    by_v = _vals(_run(LAMINAR))["hf"]
    by_q = _vals(_run({**LAMINAR, "V": None, "Q": 0.04 * A}))["hf"]
    assert math.isclose(by_v, by_q, abs_tol=1e-6)


# ── Hazen–Williams ────────────────────────────────────────────────────────────

def test_hazen_williams_matches_hand_calc():
    v = _vals(_run(HW))
    assert math.isclose(v["hf"], 6.420, abs_tol=0.05)
    assert math.isclose(v["V"], 1.4147, abs_tol=0.001)
    assert "f" not in v and "Re" not in v      # HW has no friction factor / Re result


def test_hazen_williams_plot_is_system_curve():
    plot = _run(HW)["plots"][0]
    assert plot["kind"] == "pipe_flow"
    assert plot["mode"] == "system"
    assert len(plot["curve"]) >= 10
    assert math.isclose(plot["operating"]["Q"], 0.1, abs_tol=1e-6)


# ── Swamee–Jain ≈ Colebrook ───────────────────────────────────────────────────

def test_swamee_jain_close_to_colebrook():
    cb = _vals(_run(FLAGSHIP))["f"]
    sj = _vals(_run({**FLAGSHIP, "friction_model": "swamee_jain"}))["f"]
    assert math.isclose(cb, sj, rel_tol=0.02)   # explicit approximation within ~2 %


# ── Regime classification ─────────────────────────────────────────────────────

def test_transitional_regime_flagged():
    # Re = 0.03·0.1/1e-6 = 3000 → transitional (2300–4000)
    out = _run({"method": "darcy", "solve_for": "head_loss",
                "L": 50.0, "D": 0.1, "V": 0.03, "roughness": 0.05, "nu": 1.0e-6})
    assert out["plots"][0]["regime"] == "transitional"
    assert any("transitional" in lim.lower() for lim in out["limitations"])


# ── Minor (local) losses ──────────────────────────────────────────────────────

def test_minor_losses_add_to_friction_loss():
    v = _vals(_run({**FLAGSHIP, "minor_K": 2.5}))
    assert math.isclose(v["h_minor"], 0.2550, abs_tol=0.003)
    assert math.isclose(v["h"], v["hf"] + v["h_minor"], abs_tol=1e-6)
    assert math.isclose(v["h"], 5.430, abs_tol=0.06)


# ── Inverse solves round-trip the forward head loss ───────────────────────────

def test_solve_flow_recovers_discharge():
    hf = _vals(_run(FLAGSHIP))["hf"]                       # head loss for Q=0.1
    v = _vals(_run({"method": "darcy", "solve_for": "flow",
                    "L": 1000.0, "D": 0.3, "roughness": 0.045, "nu": 1.004e-6,
                    "hf_available": hf}))
    assert math.isclose(v["Q"], 0.1, abs_tol=0.002)


def test_solve_diameter_recovers_size():
    hf = _vals(_run(FLAGSHIP))["hf"]
    v = _vals(_run({"method": "darcy", "solve_for": "diameter",
                    "L": 1000.0, "Q": 0.1, "roughness": 0.045, "nu": 1.004e-6,
                    "hf_available": hf}))
    assert math.isclose(v["D"], 0.3, abs_tol=0.005)


def test_hazen_williams_flow_closed_form():
    hf = _vals(_run(HW))["hf"]
    v = _vals(_run({"method": "hazen_williams", "solve_for": "flow",
                    "L": 1000.0, "D": 0.3, "hw_C": 130.0, "hf_available": hf}))
    assert math.isclose(v["Q"], 0.1, abs_tol=0.001)


def test_hazen_williams_diameter_closed_form():
    hf = _vals(_run(HW))["hf"]
    v = _vals(_run({"method": "hazen_williams", "solve_for": "diameter",
                    "L": 1000.0, "Q": 0.1, "hw_C": 130.0, "hf_available": hf}))
    assert math.isclose(v["D"], 0.3, abs_tol=0.002)


def test_solve_flow_with_minor_losses_round_trips():
    base = {"method": "darcy", "L": 1000.0, "D": 0.3, "roughness": 0.045,
            "nu": 1.004e-6, "minor_K": 2.5}
    h = _vals(_run({**base, "solve_for": "head_loss", "Q": 0.1}))["h"]
    v = _vals(_run({**base, "solve_for": "flow", "hf_available": h}))
    assert math.isclose(v["Q"], 0.1, abs_tol=0.002)   # bisection path (not closed form)


# ── Physical trends ────────────────────────────────────────────────────────────

def test_head_loss_grows_with_flow():
    lo = _vals(_run({**FLAGSHIP, "Q": 0.05}))["hf"]
    hi = _vals(_run({**FLAGSHIP, "Q": 0.20}))["hf"]
    assert hi > lo


def test_rougher_pipe_loses_more_head():
    smooth = _vals(_run({**FLAGSHIP, "roughness": 0.0015}))["hf"]
    rough = _vals(_run({**FLAGSHIP, "roughness": 0.5}))["hf"]
    assert rough > smooth


# ── Worked trace, Moody plot, reproducibility ─────────────────────────────────

def test_worked_calculation_and_moody_plot_present():
    out = _run(FLAGSHIP)
    assert len(out["steps"]) >= 5
    assert all("expression" in s and "substituted" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "hyd.pipe_flow"
    plot = out["plots"][0]
    assert plot["kind"] == "pipe_flow"
    assert plot["mode"] == "moody"
    assert len(plot["laminar"]) >= 8 and len(plot["turbulent"]) >= 20
    assert math.isclose(plot["operating"]["f"], _vals(out)["f"], abs_tol=1e-5)
    assert math.isclose(plot["rel_rough"], 1.5e-4, abs_tol=1e-6)


def test_colebrook_iterations_shown():
    steps = _run(FLAGSHIP)["steps"]
    assert any("Colebrook iteration" in s["label"] for s in steps)
    assert any("converged" in s["label"].lower() for s in steps)


def test_reproducible():
    assert _run(FLAGSHIP)["results"] == _run(FLAGSHIP)["results"]


# ── Honest failure on an unreachable target ───────────────────────────────────

def test_diameter_impossible_budget_is_flagged():
    # 50 m³/s held to a 1 mm head loss over 1 km would need a pipe wider than 10 m
    out = _run({"method": "hazen_williams", "solve_for": "diameter",
                "L": 1000.0, "Q": 50.0, "hw_C": 130.0, "hf_available": 0.001})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("wider than" in lim.lower() for lim in out["limitations"])


# ── Input validation ──────────────────────────────────────────────────────────

def test_head_loss_requires_diameter():
    assert _run({"method": "darcy", "solve_for": "head_loss", "L": 100.0, "Q": 0.1})["status"] == "validation_error"


def test_head_loss_requires_flow_or_velocity():
    assert _run({"method": "darcy", "solve_for": "head_loss", "L": 100.0, "D": 0.3})["status"] == "validation_error"


def test_flow_requires_available_head():
    assert _run({"method": "darcy", "solve_for": "flow", "L": 100.0, "D": 0.3})["status"] == "validation_error"


def test_diameter_requires_discharge():
    assert _run({"method": "darcy", "solve_for": "diameter", "L": 100.0, "hf_available": 5.0})["status"] == "validation_error"


def test_hazen_williams_requires_coefficient():
    assert _run({"method": "hazen_williams", "solve_for": "head_loss", "L": 100.0, "D": 0.3, "Q": 0.1})["status"] == "validation_error"
