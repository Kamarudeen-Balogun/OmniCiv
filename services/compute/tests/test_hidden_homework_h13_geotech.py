"""H13 unit-mixing tests for the geotechnical modules (full rollout).

Every module touched here accepts the common exam units for its inputs and
converts them EXPLICITLY in the worked steps, never silently. Each test
proves the same: alternate-unit inputs give results IDENTICAL to the direct
run, the conversion step is present, and at least one headline value matches
a hand calculation stated in a comment.

Modules NOT covered here, with reasons:
  * geotech.atterberg / geotech.compaction — raw tin weighings in g only;
    masses are out of H13 scope (no mass converter).
  * geotech.phase_relationships — void ratio / water content / Gs are
    dimensionless; only gamma_w (kN/m3) has a unit and no converter exists
    for unit weight.
  * geotech.bearing_capacity / geotech.pile_capacity / geotech.settlement —
    already done in the H6-H13 batch.
"""
from __future__ import annotations

import math

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry


def _run(key, inputs, citation="BS 1377"):
    module = registry.get(key)
    assert module is not None, f"{key} should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _step_ids(out):
    return {s["formula_id"] for s in out["steps"]}


def _assert_identical(direct, alt):
    """Alternate-unit run must reproduce the direct run's results exactly."""
    assert alt["status"] == direct["status"]
    assert alt["results"] == direct["results"]


def _refused(key, inputs):
    """The schema must refuse the inputs (the registry surfaces this as a
    validation_error status; the schema itself raises ValidationError)."""
    module = registry.get(key)
    assert module is not None
    with pytest.raises(ValidationError):
        module.schema.model_validate(inputs)


# ── triaxial ──────────────────────────────────────────────────────────────────

# Raw readings: 50 mm x 100 mm specimens, proving-ring 2.5 N/div.
#   T1: sigma3=160 kPa, R=180 div, dL=5 mm, u=60 kPa
#   T2: sigma3=300 kPa, R=305 div, dL=8 mm, u=100 kPa
# Hand calc (A0 = pi*50^2/4 = 1963.50 mm2):
#   T1: eps=0.0500, Ac=2066.84, P=450.0 N, q=217.72, sigma1=377.72
#   T2: eps=0.0800, Ac=2134.23, P=762.5 N, q=357.27, sigma1=657.27
#   Effective fit: phi'=24.27 deg, c'=25.26 kPa
TRIAXIAL = {
    "initial_diameter": 50.0,
    "initial_length": 100.0,
    "proving_ring": 2.5,
    "specimens": [
        {"cell_pressure": 160, "ring_reading": 180, "axial_deformation": 5, "pore_pressure": 60},
        {"cell_pressure": 300, "ring_reading": 305, "axial_deformation": 8, "pore_pressure": 100},
    ],
}
TRIAXIAL_ALT = {
    "initial_diameter": 0.05,
    "initial_length": 0.1,
    "proving_ring": 2.5,
    "specimen_size_unit": "m",
    "stress_unit": "MPa",
    "specimens": [
        {"cell_pressure": 0.16, "ring_reading": 180, "axial_deformation": 0.005, "pore_pressure": 0.06},
        {"cell_pressure": 0.30, "ring_reading": 305, "axial_deformation": 0.008, "pore_pressure": 0.10},
    ],
}


def test_triaxial_alt_units_identical():
    direct = _run("geotech.triaxial", TRIAXIAL)
    alt = _run("geotech.triaxial", TRIAXIAL_ALT)
    _assert_identical(direct, alt)
    ids = _step_ids(alt)
    assert "unit-length-m-mm" in ids
    assert "unit-stress-mpa-kpa" in ids
    vals = _vals(alt)
    assert math.isclose(vals["phi_prime"], 24.27, abs_tol=0.1)
    assert math.isclose(vals["c_prime"], 25.26, abs_tol=0.2)
    # Converted givens are marked derived, not given.
    roles = {(p["symbol"], p["role"]) for p in alt["parameters"]}
    assert (r"D_0", "derived") in roles
    assert (r"\sigma_3", "derived") in roles


def test_triaxial_oversize_specimen_refused():
    _refused("geotech.triaxial", {**TRIAXIAL, "initial_diameter": 2.0, "specimen_size_unit": "m"})


# ── direct_shear ──────────────────────────────────────────────────────────────

# 60 mm box, 1.8 N/div ring, tau = 15 + 0.5*sigma_n by construction:
#   N=360/720/1080/1440 N, R=130/230/330/430 div
# Hand calc: A = 60^2 = 3600 mm2; sigma_n = 100/200/300/400 kPa;
#   tau = 65/115/165/215 kPa; fit slope 0.5 -> phi = arctan(0.5) = 26.57 deg,
#   intercept c = 15 kPa.
SHEAR = {
    "box_side": 60.0,
    "proving_ring": 1.8,
    "specimens": [
        {"normal_load": 360.0, "shear_ring_reading": 130.0},
        {"normal_load": 720.0, "shear_ring_reading": 230.0},
        {"normal_load": 1080.0, "shear_ring_reading": 330.0},
        {"normal_load": 1440.0, "shear_ring_reading": 430.0},
    ],
}
SHEAR_ALT = {
    "box_side": 0.06,
    "box_side_unit": "m",
    "proving_ring": 1.8,
    "normal_load_unit": "kN",
    "specimens": [
        {"normal_load": 0.36, "shear_ring_reading": 130.0},
        {"normal_load": 0.72, "shear_ring_reading": 230.0},
        {"normal_load": 1.08, "shear_ring_reading": 330.0},
        {"normal_load": 1.44, "shear_ring_reading": 430.0},
    ],
}


def test_direct_shear_alt_units_identical():
    direct = _run("geotech.direct_shear", SHEAR)
    alt = _run("geotech.direct_shear", SHEAR_ALT)
    _assert_identical(direct, alt)
    ids = _step_ids(alt)
    assert "unit-length-m-mm" in ids
    assert "unit-force-kn-n" in ids
    vals = _vals(alt)
    assert math.isclose(vals["phi"], 26.57, abs_tol=0.05)
    assert math.isclose(vals["c"], 15.0, abs_tol=0.01)


def test_direct_shear_oversize_box_refused():
    _refused("geotech.direct_shear", {**SHEAR, "box_side": 2.0, "box_side_unit": "m"})


# ── particle_size ─────────────────────────────────────────────────────────────

# Sieve stack, total mass 500 g; hand calc: D10 = 0.15 mm, D30 = 0.60 mm,
# D60 = 2.00 mm, Cu = 2.00/0.15 = 13.33, Cc = 0.60^2/(0.15*2.00) = 1.20.
PSD = {
    "sieves": [
        {"size_mm": 10.0, "mass_retained_g": 40.0},
        {"size_mm": 6.3, "mass_retained_g": 35.0},
        {"size_mm": 3.35, "mass_retained_g": 75.0},
        {"size_mm": 2.0, "mass_retained_g": 50.0},
        {"size_mm": 1.18, "mass_retained_g": 60.0},
        {"size_mm": 0.6, "mass_retained_g": 90.0},
        {"size_mm": 0.3, "mass_retained_g": 60.0},
        {"size_mm": 0.15, "mass_retained_g": 40.0},
        {"size_mm": 0.063, "mass_retained_g": 30.0},
    ],
    "pan_mass_g": 20.0,
}
PSD_ALT = {
    "aperture_unit": "m",
    "sieves": [
        {"size_mm": 0.01, "mass_retained_g": 40.0},
        {"size_mm": 0.0063, "mass_retained_g": 35.0},
        {"size_mm": 0.00335, "mass_retained_g": 75.0},
        {"size_mm": 0.002, "mass_retained_g": 50.0},
        {"size_mm": 0.00118, "mass_retained_g": 60.0},
        {"size_mm": 0.0006, "mass_retained_g": 90.0},
        {"size_mm": 0.0003, "mass_retained_g": 60.0},
        {"size_mm": 0.00015, "mass_retained_g": 40.0},
        {"size_mm": 0.000063, "mass_retained_g": 30.0},
    ],
    "pan_mass_g": 20.0,
    "fines_boundary_mm": 0.000063,
    "sand_gravel_boundary_mm": 0.002,
}


def test_particle_size_alt_units_identical():
    direct = _run("geotech.particle_size", PSD)
    alt = _run("geotech.particle_size", PSD_ALT)
    _assert_identical(direct, alt)
    assert "unit-length-m-mm" in _step_ids(alt)
    vals = _vals(alt)
    assert math.isclose(vals["D10"], 0.15, abs_tol=0.01)
    assert math.isclose(vals["D30"], 0.60, abs_tol=0.01)
    assert math.isclose(vals["D60"], 2.00, abs_tol=0.01)
    assert math.isclose(vals["Cu"], 13.33, abs_tol=0.05)
    assert math.isclose(vals["Cc"], 1.20, abs_tol=0.02)


# ── lateral_earth_pressure ────────────────────────────────────────────────────

# Rankine active, H=5 m, gamma=18, phi=30 deg:
#   Ka = tan^2(45-15) = 0.3333; P = 1/2*Ka*gamma*H^2 = 0.5*0.3333*18*25 = 75.0 kN/m;
#   y_bar = H/3 = 1.6667 m; M_ot = 75*1.6667 = 125.0 kN m/m.
LATERAL = {"method": "rankine", "condition": "active", "H": 5.0, "gamma": 18.0, "phi": 30.0}
LATERAL_ALT = {
    "method": "rankine", "condition": "active",
    "H": 5000.0, "length_unit": "mm", "gamma": 18.0, "phi": 30.0,
}


def test_lateral_alt_units_identical():
    direct = _run("geotech.lateral_earth_pressure", LATERAL, "Das — Ch. 13")
    alt = _run("geotech.lateral_earth_pressure", LATERAL_ALT, "Das — Ch. 13")
    _assert_identical(direct, alt)
    assert "unit-length-mm-m" in _step_ids(alt)
    vals = _vals(alt)
    assert math.isclose(vals["K"], 0.3333, abs_tol=0.001)
    assert math.isclose(vals["P"], 75.0, abs_tol=0.5)
    assert math.isclose(vals["y_bar"], 1.6667, abs_tol=0.01)


def test_lateral_stress_alt_units_identical():
    # Cohesive active with surcharge, stresses in MPa, lengths in mm:
    #   direct: H=5, c=10 kPa, q=20 kPa; alt: H=5000 mm, c=0.01 MPa, q=0.02 MPa.
    direct_in = {**LATERAL, "c": 10.0, "surcharge": 20.0}
    alt_in = {**LATERAL_ALT, "c": 0.01, "surcharge": 0.02, "stress_unit": "MPa"}
    direct = _run("geotech.lateral_earth_pressure", direct_in, "Das — Ch. 13")
    alt = _run("geotech.lateral_earth_pressure", alt_in, "Das — Ch. 13")
    _assert_identical(direct, alt)
    ids = _step_ids(alt)
    assert "unit-length-mm-m" in ids
    assert "unit-stress-mpa-kpa" in ids


def test_lateral_overdeep_wall_refused():
    _refused("geotech.lateral_earth_pressure", {**LATERAL, "H": 200_000.0, "length_unit": "mm"})


# ── slope_stability ───────────────────────────────────────────────────────────

# Infinite dry cohesionless: FS = tan phi'/tan beta = tan30/tan20 = 1.586.
# Infinite with cohesion (gamma=20, phi=25, c=10, beta=30, z=4):
#   FS = [10 + (20*4*cos^2 30)*tan25] / (20*4*sin30*cos30)
#      = [10 + 60*0.46631] / 34.641 = 37.978/34.641 = 1.096.
INF_DRY = {"method": "infinite", "gamma": 18.0, "phi": 30.0, "slope_angle_deg": 20.0, "z": 3.0}
INF_COH = {"method": "infinite", "gamma": 20.0, "phi": 25.0, "c": 10.0, "slope_angle_deg": 30.0, "z": 4.0}


def test_slope_alt_units_identical():
    direct = _run("geotech.slope_stability", INF_DRY, "Das — Ch. 15")
    alt = _run("geotech.slope_stability", {**INF_DRY, "z": 3000.0, "length_unit": "mm"}, "Das — Ch. 15")
    _assert_identical(direct, alt)
    assert "unit-length-mm-m" in _step_ids(alt)
    assert math.isclose(_vals(alt)["FS"], 1.586, abs_tol=0.005)


def test_slope_stress_alt_units_identical():
    direct = _run("geotech.slope_stability", INF_COH, "Das — Ch. 15")
    alt = _run("geotech.slope_stability",
               {**INF_COH, "c": 0.01, "stress_unit": "MPa", "z": 4000.0, "length_unit": "mm"},
               "Das — Ch. 15")
    _assert_identical(direct, alt)
    ids = _step_ids(alt)
    assert "unit-length-mm-m" in ids
    assert "unit-stress-mpa-kpa" in ids
    vals = _vals(alt)
    assert math.isclose(vals["FS"], 1.096, abs_tol=0.01)
    assert math.isclose(vals["tau_f"], 37.978, abs_tol=0.2)


def test_slope_circle_alt_units_identical():
    # Slices: toe circle centre (5,12), R=13 on a 45 deg H=10 slope,
    # phi=0, c'=30, gamma=18 -> FS = 30*23.55/715.4 = 0.987 (hand-integrated).
    base = {"method": "slices", "c": 30.0, "phi": 0.0, "circle_x": 5.0, "circle_y": 12.0,
            "circle_R": 13.0, "slope_angle_deg": 45.0, "H": 10.0, "gamma": 18.0}
    alt_in = {**base, "circle_x": 5000.0, "circle_y": 12000.0, "circle_R": 13000.0,
              "H": 10000.0, "length_unit": "mm", "c": 0.03, "stress_unit": "MPa"}
    direct = _run("geotech.slope_stability", base, "Das — Ch. 15")
    alt = _run("geotech.slope_stability", alt_in, "Das — Ch. 15")
    _assert_identical(direct, alt)
    assert math.isclose(_vals(alt)["FS_bishop"], 0.987, abs_tol=0.01)


# ── consolidation ─────────────────────────────────────────────────────────────

# Flagship NC settlement: H0=6 m, e0=0.90, Cc=0.30, sigma0=100 kPa,
# delta_sigma=120 kPa -> sigma_f=220 kPa;
#   Sc = 6/1.9 * 0.30 * log10(220/100) = 3.1579*0.30*0.34242 = 0.32440 m.
CONS = {"solve_for": "settlement", "method": "index",
        "H0": 6.0, "e0": 0.90, "Cc": 0.30, "sigma0": 100.0, "delta_sigma": 120.0}
CONS_ALT = {"solve_for": "settlement", "method": "index",
            "H0": 6000.0, "H0_unit": "mm", "e0": 0.90, "Cc": 0.30,
            "sigma0": 0.1, "delta_sigma": 0.12, "stress_unit": "MPa"}


def test_consolidation_alt_units_identical():
    direct = _run("geotech.consolidation", CONS, "Terzaghi")
    alt = _run("geotech.consolidation", CONS_ALT, "Terzaghi")
    _assert_identical(direct, alt)
    ids = _step_ids(alt)
    assert "unit-length-mm-m" in ids
    assert "unit-stress-mpa-kpa" in ids
    vals = _vals(alt)
    assert math.isclose(vals["Sc"], 0.32440, abs_tol=0.001)
    assert math.isclose(vals["sigma_f"], 220.0, abs_tol=1e-9)


def test_consolidation_mv_alt_units_identical():
    # mv method: Sc = mv*ds*H0/1000; mv=0.5 m2/MN, ds=120 kPa, H0=6 m
    #   -> Sc = 0.5*120*6/1000 = 0.36 m.
    direct_in = {"solve_for": "settlement", "method": "mv",
                 "H0": 6.0, "mv": 0.5, "sigma0": 100.0, "delta_sigma": 120.0}
    alt_in = {"solve_for": "settlement", "method": "mv",
              "H0": 6000.0, "H0_unit": "mm", "mv": 0.5,
              "sigma0": 0.1, "delta_sigma": 0.12, "stress_unit": "MPa"}
    direct = _run("geotech.consolidation", direct_in, "Terzaghi")
    alt = _run("geotech.consolidation", alt_in, "Terzaghi")
    _assert_identical(direct, alt)
    assert math.isclose(_vals(alt)["Sc"], 0.36, abs_tol=0.001)


def test_consolidation_cv_spec_alt_units_identical():
    # Oedometer: spec 19 mm double-drained, t90 = 9 min, Tv(90%) = 0.848:
    #   cv = 0.848*9.5^2/9 = 8.5036 mm2/min = 8.5036*0.5256 = 4.4695 m2/yr.
    direct_in = {"solve_for": "cv", "spec_height": 19.0, "spec_drainage": "double",
                 "fit_U": 90, "fit_time": 9.0}
    alt_in = {**direct_in, "spec_height": 0.019, "spec_height_unit": "m"}
    direct = _run("geotech.consolidation", direct_in, "Terzaghi")
    alt = _run("geotech.consolidation", alt_in, "Terzaghi")
    _assert_identical(direct, alt)
    assert "unit-length-m-mm" in _step_ids(alt)
    assert math.isclose(_vals(alt)["cv"], 4.4695, abs_tol=0.001)


# ── pile_group ────────────────────────────────────────────────────────────────

# 3x3 group, s=1.8 m, D=0.6 m, L=15 m, Qu=1391.1 kN, fs=42 kPa, qb=720 kPa:
#   Bx = 2*1.8+0.6 = 4.2 m; Qu,ind = 9*1391.1 = 12,519.9 kN;
#   Qs,block = (4*4.2)*15*42 = 10,584 kN; Qb,block = 4.2^2*720 = 12,700.8 kN;
#   Qu,block = 23,284.8 kN; Qu,group = min = 12,519.9 kN.
GROUP = {
    "rows": 3, "cols": 3, "spacing": 1.8, "diameter": 0.6, "length": 15.0,
    "single_capacity": 1391.1, "shaft_friction": 42.0, "base_pressure": 720.0,
}
GROUP_ALT = {
    "rows": 3, "cols": 3,
    "spacing": 1800.0, "diameter": 600.0, "length": 15000.0, "length_unit": "mm",
    "single_capacity": 1_391_100.0, "single_capacity_unit": "N",
    "shaft_friction": 0.042, "base_pressure": 0.72, "stress_unit": "MPa",
}


def test_pile_group_alt_units_identical():
    direct = _run("geotech.pile_group", GROUP, "Das")
    alt = _run("geotech.pile_group", GROUP_ALT, "Das")
    _assert_identical(direct, alt)
    ids = _step_ids(alt)
    assert "unit-length-mm-m" in ids
    assert "unit-force-n-kn" in ids
    assert "unit-stress-mpa-kpa" in ids
    vals = _vals(alt)
    assert vals["block_width"] == 4.2
    assert vals["Qu_ind"] == 12519.9
    assert vals["Qs_block"] == 10584.0
    assert vals["Qb_block"] == 12700.8
    assert vals["Qu_block"] == 23284.8
    assert vals["Qu_group"] == 12519.9


def test_pile_group_upstream_not_converted():
    # Carried-forward values are already kN/kPa: the unit fields must not
    # touch them — upstream Qu=1391.1 kN with single_capacity_unit='N' must
    # still give the same group capacity (the unit applies to direct only).
    carried = _run("geotech.pile_group",
                   {**GROUP, "single_capacity": None, "single_capacity_unit": "N",
                    "upstream": [{"module_key": "geotech.pile_capacity", "output_key": "Qult",
                                  "value": 1391.1, "unit": "kN", "label": "Qult"}]},
                   "Das")
    assert carried["status"] == "ok"
    assert _vals(carried)["Qu_group"] == 12519.9


# ── spt_cpt_correlation ───────────────────────────────────────────────────────

# SPT golden 1: N=20, sigma'v=100 kPa, ER=60, rod 12 m, liners, bore 100 mm:
#   CE=1, CR=1.00, CS=1.00, CB=1.00 -> N60 = 20; Cn = sqrt(100/100) = 1
#   -> (N1)60 = 20.
SPT = {
    "mode": "spt", "N": 20.0, "sigma_v_eff": 100.0, "energy_ratio": 60.0,
    "rod_length": 12.0, "sampler_liners": True, "borehole_diameter": 100.0,
}
SPT_ALT = {
    "mode": "spt", "N": 20.0, "sigma_v_eff": 0.1, "stress_unit": "MPa",
    "energy_ratio": 60.0, "rod_length": 12000.0, "rod_length_unit": "mm",
    "sampler_liners": True, "borehole_diameter": 0.1, "borehole_diameter_unit": "m",
}


def test_spt_alt_units_identical():
    direct = _run("geotech.spt_cpt_correlation", SPT, "BS EN ISO 22476-3")
    alt = _run("geotech.spt_cpt_correlation", SPT_ALT, "BS EN ISO 22476-3")
    _assert_identical(direct, alt)
    ids = _step_ids(alt)
    assert "unit-length-mm-m" in ids
    assert "unit-length-m-mm" in ids
    assert "unit-stress-mpa-kpa" in ids
    vals = _vals(alt)
    assert math.isclose(vals["N60"], 20.00, abs_tol=0.01)
    assert math.isclose(vals["N1_60"], 20.00, abs_tol=0.01)


def test_cpt_clay_alt_units_identical():
    # CPT clay: qc=1200 kPa, sigma_v=150 kPa -> su = (1200-150)/15 = 70 kPa.
    direct_in = {"mode": "cpt", "qc": 1200.0, "sigma_v": 150.0, "sigma_v_eff": 100.0,
                 "soil": "clay", "cone_factor": 15.0}
    alt_in = {"mode": "cpt", "qc": 1.2, "sigma_v": 0.15, "sigma_v_eff": 0.1,
              "soil": "clay", "cone_factor": 15.0, "stress_unit": "MPa"}
    direct = _run("geotech.spt_cpt_correlation", direct_in, "BS EN ISO 22476-1")
    alt = _run("geotech.spt_cpt_correlation", alt_in, "BS EN ISO 22476-1")
    _assert_identical(direct, alt)
    assert "unit-stress-mpa-kpa" in _step_ids(alt)
    assert math.isclose(_vals(alt)["su"], 70.0, abs_tol=0.1)


# ── permeability ──────────────────────────────────────────────────────────────

# Constant head: V=250 cm3, t=60 s, L=100 mm, A=1000 mm2, h=500 mm:
#   k = 250000*100/(1000*500*60) = 0.83333 mm/s = 8.333e-4 m/s.
CONST_HEAD = {
    "mode": "constant_head", "volume_cm3": 250.0, "time_s": 60.0,
    "length_mm": 100.0, "area_mm2": 1000.0, "head_mm": 500.0,
}
CONST_HEAD_ALT = {
    "mode": "constant_head", "volume_cm3": 250.0, "time_s": 60.0,
    "length_mm": 0.1, "area_mm2": 0.001, "head_mm": 0.5, "length_unit": "m",
}
# Falling head: a=100, L=100, A=1000, t=300, h1=800, h2=400:
#   k = (100*100/(1000*300))*ln(800/400) = 0.033333*0.6931 = 0.023105 mm/s
#     = 2.3105e-5 m/s.
FALL_HEAD = {
    "mode": "falling_head", "standpipe_area_mm2": 100.0, "area_mm2": 1000.0,
    "length_mm": 100.0, "time_s": 300.0, "h1_mm": 800.0, "h2_mm": 400.0,
}
FALL_HEAD_ALT = {
    "mode": "falling_head", "standpipe_area_mm2": 0.0001, "area_mm2": 0.001,
    "length_mm": 0.1, "time_s": 300.0, "h1_mm": 0.8, "h2_mm": 0.4, "length_unit": "m",
}
# Hazen: D10=0.2 mm, C=100 -> k = 100*(0.02 cm)^2 = 0.04 cm/s = 4.0e-4 m/s.
HAZEN = {"mode": "hazen", "d10_mm": 0.2, "hazen_c": 100.0}
HAZEN_ALT = {"mode": "hazen", "d10_mm": 0.0002, "hazen_c": 100.0, "length_unit": "m"}


def test_permeability_constant_head_alt_units_identical():
    direct = _run("geotech.permeability", CONST_HEAD, "BS 1377-5")
    alt = _run("geotech.permeability", CONST_HEAD_ALT, "BS 1377-5")
    _assert_identical(direct, alt)
    assert "unit-length-m-mm" in _step_ids(alt)
    assert math.isclose(_vals(alt)["k"], 8.333e-4, rel_tol=1e-3)


def test_permeability_falling_head_alt_units_identical():
    direct = _run("geotech.permeability", FALL_HEAD, "BS 1377-5")
    alt = _run("geotech.permeability", FALL_HEAD_ALT, "BS 1377-5")
    _assert_identical(direct, alt)
    assert "unit-length-m-mm" in _step_ids(alt)
    assert math.isclose(_vals(alt)["k"], 2.3105e-5, rel_tol=1e-3)


def test_permeability_hazen_alt_units_identical():
    direct = _run("geotech.permeability", HAZEN, "BS 1377-5")
    alt = _run("geotech.permeability", HAZEN_ALT, "BS 1377-5")
    _assert_identical(direct, alt)
    assert "unit-length-m-mm" in _step_ids(alt)
    assert math.isclose(_vals(alt)["k"], 4.0e-4, rel_tol=1e-6)


# ── cbr ───────────────────────────────────────────────────────────────────────

# BS standard loads 13.2 / 20.0 kN: CBR_2.5 = 1.0/13.2*100 = 7.58%,
# CBR_5.0 = 1.4/20.0*100 = 7.00%; governing 7.58%, Mr = 10*7.58 = 75.8 MPa.
CBR = {"load_2_5": 1.0, "load_5_0": 1.4}
CBR_ALT = {"load_2_5": 1000.0, "load_5_0": 1400.0, "load_unit": "N"}


def test_cbr_alt_units_identical():
    direct = _run("geotech.cbr", CBR, "BS 1377-4")
    alt = _run("geotech.cbr", CBR_ALT, "BS 1377-4")
    _assert_identical(direct, alt)
    assert "unit-force-n-kn" in _step_ids(alt)
    vals = _vals(alt)
    assert math.isclose(vals["CBR_2_5"], 7.58, abs_tol=0.01)
    assert math.isclose(vals["CBR_5_0"], 7.00, abs_tol=0.01)
    assert math.isclose(vals["CBR"], 7.58, abs_tol=0.01)
    assert math.isclose(vals["Mr"], 75.8, abs_tol=0.1)


def test_cbr_overload_refused():
    _refused("geotech.cbr", {"load_2_5": 200_000_000.0, "load_5_0": 1.4, "load_unit": "N"})
