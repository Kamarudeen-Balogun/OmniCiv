"""Phase 1 stated-conditions — final sweep, group B (remaining geotechnical).

Every conditional step in the remaining geotechnical modules states the
condition tested, the numbers compared, the branch taken and the clause —
phrased for the exact condition happening, whether it bites or not. Step
text only: the goldens below are the engine's own outputs, asserted so a
future edit that moves a value fails here.

Modules: slope_stability, spt_cpt_correlation, triaxial, direct_shear,
atterberg, cbr, compaction, particle_size, permeability,
phase_relationships. (pile_group was verified as fully stated in the
foundations pass and is not touched here.)

Audit number-level findings (S11 Culmann r_u, W5 CBR standard loads,
W7 permeability bands, C3 SPT phi' attribution, C6 phase_relationships
docstring) belong to a separate audit-fix batch and are NOT pinned here —
no test below asserts a value those findings dispute. In particular the
CBR absolute values and the permeability band names/ranges are asserted
only through their branch wording, never as pinned numbers.
"""

import math

from omniciv_compute.core import registry

_SLOPE = registry.get("geotech.slope_stability")
_SPT = registry.get("geotech.spt_cpt_correlation")
_TRI = registry.get("geotech.triaxial")
_DS = registry.get("geotech.direct_shear")
_ATT = registry.get("geotech.atterberg")
_CBR = registry.get("geotech.cbr")
_COMP = registry.get("geotech.compaction")
_PSD = registry.get("geotech.particle_size")
_PERM = registry.get("geotech.permeability")
_PHASE = registry.get("geotech.phase_relationships")


def _step(out, label):
    return next(s for s in out["steps"] if s["label"] == label)


def _text(out, label):
    return _step(out, label)["substituted"]


def _note(out, label):
    return _step(out, label).get("note") or ""


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _slope(**kw):
    base = {"method": "infinite", "gamma": 18.0, "phi": 30.0,
            "slope_angle_deg": 20.0, "z": 3.0}
    base.update(kw)
    return _SLOPE.run(base, standard_citation="test")


def _spt(**kw):
    base = {"mode": "spt", "N": 20, "sigma_v_eff": 100, "energy_ratio": 60,
            "rod_length": 12, "sampler_liners": True, "borehole_diameter": 100}
    base.update(kw)
    return _SPT.run(base, standard_citation="test")


def _cpt(**kw):
    base = {"mode": "cpt", "soil": "sand", "qc": 8000, "sigma_v": 150,
            "sigma_v_eff": 100}
    base.update(kw)
    return _SPT.run(base, standard_citation="test")


def _tri(specs):
    return _TRI.run({"initial_diameter": 50.0, "initial_length": 100.0,
                     "proving_ring": 2.5, "specimens": specs},
                    standard_citation="test")


_TRI_GOLDEN = [
    {"cell_pressure": 160, "ring_reading": 180, "axial_deformation": 5, "pore_pressure": 60},
    {"cell_pressure": 300, "ring_reading": 305, "axial_deformation": 8, "pore_pressure": 100},
]
_TRI_DILATANT = [
    {"cell_pressure": 100, "ring_reading": 180, "axial_deformation": 5, "pore_pressure": -20},
    {"cell_pressure": 200, "ring_reading": 280, "axial_deformation": 6, "pore_pressure": -60},
    {"cell_pressure": 300, "ring_reading": 380, "axial_deformation": 8, "pore_pressure": -120},
]
# Total-fit intercept goes negative: c_cu = -24.81 kPa.
_TRI_NEG_CCU_DILATANT = [
    {"cell_pressure": 100, "ring_reading": 66, "axial_deformation": 5, "pore_pressure": -20},
    {"cell_pressure": 300, "ring_reading": 341, "axial_deformation": 8, "pore_pressure": -60},
]
_TRI_NEG_CCU_POS_U = [
    {"cell_pressure": 100, "ring_reading": 66, "axial_deformation": 5, "pore_pressure": 60},
    {"cell_pressure": 300, "ring_reading": 341, "axial_deformation": 8, "pore_pressure": 100},
]
# Falling failure pore pressure (80, 60, 40) steepens the total envelope
# past the effective one even though every u is non-negative: the data-error
# branch of the phi_cu comparison.
_TRI_PHI_CU_ERROR = [
    {"cell_pressure": 100, "ring_reading": 180, "axial_deformation": 5, "pore_pressure": 80},
    {"cell_pressure": 200, "ring_reading": 280, "axial_deformation": 6, "pore_pressure": 60},
    {"cell_pressure": 300, "ring_reading": 380, "axial_deformation": 8, "pore_pressure": 40},
]


def _ds(specs):
    return _DS.run({"box_side": 60.0, "proving_ring": 1.8, "specimens": specs},
                   standard_citation="test")


_DS_GOLDEN = [
    {"normal_load": 360, "shear_ring_reading": 130},
    {"normal_load": 720, "shear_ring_reading": 230},
    {"normal_load": 1080, "shear_ring_reading": 330},
    {"normal_load": 1440, "shear_ring_reading": 430},
]
# Exact line tau = 0.6*sigma - 10 kPa: negative cohesion intercept.
_DS_NEG_C = [
    {"normal_load": 360, "shear_ring_reading": 100},
    {"normal_load": 720, "shear_ring_reading": 220},
    {"normal_load": 1080, "shear_ring_reading": 340},
    {"normal_load": 1440, "shear_ring_reading": 460},
]
# Scattered points: R^2 = 0.6018, below the 0.90 fit-quality bound.
_DS_NOISY = [
    {"normal_load": 360, "shear_ring_reading": 130},
    {"normal_load": 720, "shear_ring_reading": 180},
    {"normal_load": 1080, "shear_ring_reading": 400},
    {"normal_load": 1440, "shear_ring_reading": 300},
]


def _att_spec(w, blows=None):
    d = {"tin_mass": 12, "tin_wet_mass": 32 + w / 5.0, "tin_dry_mass": 32}
    if blows is not None:
        d["blows"] = blows
    return d


def _att(ll_waters, pl_waters, wn=None):
    inp = {"liquid_limit_trials": [_att_spec(w, b) for w, b in zip(ll_waters, [15, 20, 28, 33])],
           "plastic_limit_trials": [_att_spec(w) for w in pl_waters]}
    if wn is not None:
        inp["natural_water_specimen"] = _att_spec(wn)
    return _ATT.run(inp, standard_citation="test")


_ATT_GOLDEN = ([42, 39, 36, 34], [22, 23, 21], 30)
_ATT_CLML = ([28, 26.5, 25, 24], [21, 20, 20.5], None)      # I_P = 4.95, CL-ML
_ATT_ML_FLOOR = ([24, 23, 22, 21.5], [20, 20, 20], None)    # I_P = 2.35 < 4, ML
_ATT_RISING = ([30, 32, 34, 36], [22, 23, 21], None)        # flow line rises
_ATT_LI_WITHHELD = ([25, 25, 25, 25], [25, 25, 25], 30)     # I_P = 0 exactly


def _cbr(**kw):
    base = {"load_2_5": 1.0, "load_5_0": 1.4}
    base.update(kw)
    return _CBR.run(base, standard_citation="test")


_COMP_GOLDEN = {
    "mould_mass": 1875.0, "mould_volume": 1000.0,
    "trials": [
        {"mould_soil_mass": 3845.0, "tin_mass": 20.0, "tin_wet_mass": 74.0, "tin_dry_mass": 70.0},
        {"mould_soil_mass": 3961.0, "tin_mass": 20.0, "tin_wet_mass": 75.0, "tin_dry_mass": 70.0},
        {"mould_soil_mass": 4025.0, "tin_mass": 20.0, "tin_wet_mass": 76.0, "tin_dry_mass": 70.0},
        {"mould_soil_mass": 4036.0, "tin_mass": 20.0, "tin_wet_mass": 77.0, "tin_dry_mass": 70.0},
        {"mould_soil_mass": 3991.0, "tin_mass": 20.0, "tin_wet_mass": 78.0, "tin_dry_mass": 70.0},
    ],
    "specific_gravity": 2.65, "water_density": 1.0,
}


def _comp():
    return _COMP.run(_COMP_GOLDEN, standard_citation="test")


_PSD_GOLDEN = {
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


def _psd(**kw):
    inp = {"sieves": [dict(s) for s in _PSD_GOLDEN["sieves"]],
           "pan_mass_g": _PSD_GOLDEN["pan_mass_g"]}
    inp.update(kw)
    return _PSD.run(inp, standard_citation="test")


def _psd_fines():
    # 13.5% fines with a 0.02 mm sieve so D10 still resolves: SM / SC branch.
    inp = {"sieves": [dict(s) for s in _PSD_GOLDEN["sieves"]]
           + [{"size_mm": 0.02, "mass_retained_g": 20.0}],
           "pan_mass_g": 50.0}
    return _PSD.run(inp, standard_citation="test")


def _perm(**kw):
    base = {"mode": "constant_head", "volume_cm3": 250.0, "time_s": 60.0,
            "length_mm": 100.0, "area_mm2": 1000.0, "head_mm": 500.0}
    base.update(kw)
    return _PERM.run(base, standard_citation="test")


def _phase(**kw):
    base = {"void_ratio": 0.85, "water_content_pct": 30.0,
            "specific_gravity": 2.70, "gamma_w": 9.81}
    base.update(kw)
    return _PHASE.run(base, standard_citation="test")


# ── slope_stability ──────────────────────────────────────────────────────────

def test_slope_infinite_dry_states_u_zero_and_tan_ratio():
    out = _slope()
    note = _note(out, "Infinite-slope factor of safety")
    assert "dry slope (r_u = 0, no seepage), so u = 0" in note
    # Symbols audit 2026-12-06 (N2): engine note now uses Unicode prime φ′.
    assert "FS = tanφ′/tanβ" in note
    assert math.isclose(_vals(out)["FS"], 1.586, abs_tol=0.001)


def test_slope_infinite_ru_states_reduced_effective_stress():
    out = _slope(gamma=20.0, phi=28.0, slope_angle_deg=18.0, z=4.0, r_u=0.3)
    note = _note(out, "Infinite-slope factor of safety")
    # Symbols audit 2026-12-06 (N2): engine note now uses Unicode prime σ′.
    assert "u = 24.00 kPa lowers σ′ to 48.36 kPa" in note
    assert math.isclose(_vals(out)["FS"], 1.094, abs_tol=0.001)


def test_slope_infinite_seepage_states_ru_not_used():
    out = _slope(gamma=20.0, gamma_sat=20.0, phi=30.0, slope_angle_deg=15.0,
                 z=5.0, seepage_parallel=True, r_u=0.3)
    note = _note(out, "Pore pressure on the slip plane")
    assert "steady seepage parallel to the slope" in note
    assert "r_u = 0.3 is also supplied but seepage governs, so r_u is not used" in note


def test_slope_infinite_negative_effective_stress_clamps_friction():
    out = _slope(gamma=20.0, phi=25.0, c=10.0, slope_angle_deg=30.0, z=4.0, r_u=0.9)
    note = _note(out, "Infinite-slope factor of safety")
    # Symbols audit 2026-12-06 (N2): engine note now uses Unicode prime σ′.
    assert "σ′ = -12.00 kPa is negative (u exceeds σ_n)" in note
    assert "frictional term is clamped to zero — only cohesion resists" in note
    assert math.isclose(_vals(out)["FS"], 0.289, abs_tol=0.001)


def test_slope_planar_no_surcharge_but_ru_applies_to_wedge():
    """Audit S11: the Culmann wedge now carries r_u — the old wording ("the
    Culmann wedge applies no pore pressure — the FS is computed dry") was the
    bug. At the dry critical height with r_u = 0.3 the slope fails."""
    out = _slope(method="planar", gamma=18.0, phi=20.0, c=15.0,
                 slope_angle_deg=60.0, H=11.5948, r_u=0.3)
    note = _note(out, "Culmann wedge weight and forces on the trial plane")
    assert "no surcharge on the crest, so the wedge weight is the soil alone" in note
    assert "no pore pressure" not in note and "computed dry" not in note
    pore = _step(out, "Pore pressure on the trial plane (r_u)")
    assert "U = 0.3·18" in pore["substituted"]
    assert "N' = 596.00 − 299.87 = 296.13 kN/m" in pore["substituted"]
    assert math.isclose(_vals(out)["FS"], 0.778, abs_tol=0.02)
    assert math.isclose(_vals(out)["theta_crit"], 39.4, abs_tol=0.5)


def test_slope_planar_surcharge_adds_to_wedge():
    out = _slope(method="planar", gamma=18.0, phi=20.0, c=15.0,
                 slope_angle_deg=60.0, H=11.5948, surcharge=10.0)
    note = _note(out, "Culmann wedge weight and forces on the trial plane")
    assert "surcharge q = 10 kPa acts over the crest width 6.88 m" in note
    assert "adding 68.82 kN/m to the wedge weight" in note


def test_slope_planar_theta_against_rule_of_thumb():
    out = _slope(method="planar", gamma=18.0, phi=20.0, c=15.0,
                 slope_angle_deg=60.0, H=11.5948)
    note = _note(out, "Factor of safety on the critical plane (minimised over θ)")
    assert "the reported plane is the one giving the lowest FS" in note
    # Symbols audit 2026-12-06 (N2): engine note now uses Unicode prime φ′.
    assert "θ_cr = 40.0° against the (β+φ′)/2 ≈ 40.0° rule of thumb" in note


def test_slope_bishop_states_comparison_with_fellenius():
    out = _slope(method="slices", gamma=18.0, phi=0.0, c=30.0,
                 slope_angle_deg=45.0, H=10.0,
                 circle_x=5.0, circle_y=12.0, circle_R=13.0)
    note = _note(out, "Bishop simplified factor of safety (iterated)")
    assert "FS_Bishop = 0.978 sits at/above FS_Fellenius = 0.978, as usual" in note
    assert math.isclose(_vals(out)["FS_bishop"], 0.978, abs_tol=0.01)
    assert math.isclose(_vals(out)["FS_fellenius"], 0.978, abs_tol=0.01)


def test_slope_stability_step_states_fail_branch():
    out = _slope(method="planar", gamma=18.0, phi=20.0, c=15.0,
                 slope_angle_deg=60.0, H=11.5948, r_u=0.3)
    step = _step(out, "Stability check — factor of safety against 1.0")
    assert "FS = 0.778 vs 1.0" in step["substituted"]
    assert "FAILS" in step["substituted"]
    assert "cannot stand as configured" in step["note"]
    assert "flattening the slope" in step["note"]


def test_slope_stability_step_states_limiting_equilibrium():
    out = _slope(method="planar", gamma=18.0, phi=20.0, c=15.0,
                 slope_angle_deg=60.0, H=11.5948)
    step = _step(out, "Stability check — factor of safety against 1.0")
    assert "FS = 1.000 vs 1.0" in step["substituted"]
    assert "at limiting equilibrium" in step["substituted"]
    assert "limiting equilibrium" in step["note"]


def test_slope_stability_step_states_margin():
    out = _slope()
    step = _step(out, "Stability check — factor of safety against 1.0")
    assert "FS = 1.586 vs 1.0" in step["substituted"]
    assert "stable with margin 0.586" in step["substituted"]
    assert "design practice aims at 1.3–1.5" in step["note"]


def test_slope_design_target_step_states_below_target_but_stable():
    """FS = 1.184 is stable but below the 1.5 permanent target: the step says
    both things — stable, and below the target — and names the EC7 caveat."""
    out = _slope(gamma=20.0, phi=28.0, slope_angle_deg=18.0, z=4.0, r_u=0.25)
    step = _step(out, "Design-target check — factor of safety against 1.5 (permanent slope, BS 6031:2009)")
    assert "FS = 1.184 vs 1.5" in step["substituted"]
    assert "stable (FS ≥ 1) but below the design target" in step["substituted"]
    assert "passes the FS ≥ 1 stability check" in step["note"]
    assert "Eurocode 7 takes a different route" in step["note"]


def test_slope_design_target_step_states_meets_target():
    out = _slope()
    step = _step(out, "Design-target check — factor of safety against 1.5 (permanent slope, BS 6031:2009)")
    assert "FS = 1.586 vs 1.5" in step["substituted"]
    assert "meets the design target" in step["substituted"]


def test_slope_design_target_step_states_temporary_target():
    """The same slope at FS = 1.427 fails the permanent target but meets the
    1.3 temporary target — the step names the class it judged against."""
    out = _slope(method="planar", gamma=18.0, phi=20.0, c=15.0,
                 slope_angle_deg=60.0, H=6.5, slope_class="temporary")
    step = _step(out, "Design-target check — factor of safety against 1.3 (temporary works, BS 6031:2009)")
    assert "FS = 1.427 vs 1.3" in step["substituted"]
    assert "meets the design target" in step["substituted"]


def test_slope_critical_height_cohesive_states_peak_rule():
    out = _slope(gamma=20.0, phi=25.0, c=10.0, slope_angle_deg=30.0, z=4.0,
                 solve_for="critical_height", target_fs=1.0)
    note = _note(out, "Critical slip depth for FS = 1")
    assert "at H = 6.00 m the FS falls to the target 1" in note
    assert "below this height the slope is safer, above it less safe" in note
    assert math.isclose(_vals(out)["H_c"], 6.00, abs_tol=0.1)


def test_slope_critical_height_cohesionless_stable():
    out = _slope(solve_for="critical_height", target_fs=1.0)
    note = _note(out, "Critical slip depth for FS = 1")
    assert "FS = 1.586 at the given size and FS does not change with height" in note
    assert "unconditionally stable at this angle (FS > the target 1)" in note
    assert _vals(out)["H_c"] is None


def test_slope_critical_height_cohesionless_unsafe():
    out = _slope(slope_angle_deg=35.0, solve_for="critical_height", target_fs=1.0)
    note = _note(out, "Critical slip depth for FS = 1")
    assert "FS = 0.825 at the given size" in note
    assert "unconditionally unsafe at this angle (FS < the target 1)" in note


def test_slope_critical_height_still_safe_at_500m():
    out = _slope(gamma=20.0, phi=30.0, c=10.0, slope_angle_deg=10.0, z=4.0,
                 solve_for="critical_height", target_fs=1.0)
    note = _note(out, "Critical slip depth for FS = 1")
    assert "FS is still above the target at the largest size tried (500 m)" in note
    assert "no critical height exists within the search range" in note
    assert _vals(out)["H_c"] is None


# ── spt_cpt_correlation ──────────────────────────────────────────────────────

def test_spt_cn_cap_does_not_bite():
    out = _spt()
    note = _note(out, "Overburden correction (Liao & Whitman 1986)")
    assert "C_n,raw = 1.0000 ≤ 2.0, so the cap does not bite" in note
    assert math.isclose(_vals(out)["N60"], 20.0, abs_tol=0.01)
    assert math.isclose(_vals(out)["N1_60"], 20.0, abs_tol=0.01)
    assert math.isclose(_vals(out)["Dr"], 57.7, abs_tol=0.1)


def test_spt_cn_cap_bites():
    out = _spt(sigma_v_eff=10)
    note = _note(out, "Overburden correction (Liao & Whitman 1986)")
    assert "C_n,raw = 3.1623 > 2.0, so the 2.0 cap bites and C_n = 2.00 is used" in note
    assert math.isclose(_vals(out)["N1_60"], 40.0, abs_tol=0.01)


def test_spt_phi_and_dr_withheld_outside_range():
    out = _spt(N=70)
    assert out["status"] == "anomaly"
    txt = _text(out, "Friction angle — NOT computed (outside stated range)")
    assert "(N1)60 = 70.00 is outside the Wolff (1989) range of 4–50" in txt
    assert "the correlation was not extrapolated" in txt
    txt = _text(out, "Relative density — NOT computed (outside stated range)")
    assert "(N1)60 = 70.00 exceeds the Skempton (1986) range of (N1)60 ≤ 60" in txt
    assert "phi" not in _vals(out) and "Dr" not in _vals(out)


def test_cpt_sand_phi_and_ic_band():
    out = _cpt(fs=80)
    assert math.isclose(_vals(out)["phi"], 39.5, abs_tol=0.1)
    assert math.isclose(_vals(out)["Ic"], 2.00, abs_tol=0.02)
    note = _note(out, "Soil behaviour type index (Robertson 1990)")
    assert "Ic = 2.00 falls in the 1.31 < Ic ≤ 2.05 band" in note
    assert "Sand — clean sand to silty sand" in note


def test_cpt_phi_withheld_outside_range():
    out = _cpt(qc=800)
    assert out["status"] == "anomaly"
    txt = _text(out, "Friction angle — NOT computed (outside stated range)")
    assert "qt/σ′_v = 8.0 is outside the Robertson & Campanella (1983) range of 10–1000" in txt  # symbols audit 2026-12-06, batch 4: engine step primed
    assert "phi" not in _vals(out)


def test_cpt_su_withheld_when_qt_below_sigma_v():
    out = _cpt(soil="clay", qc=100, cone_factor=15)
    assert out["status"] == "anomaly"
    txt = _text(out, "Undrained shear strength — NOT computed (qt does not exceed σv)")
    assert "qt = 100.0 kPa does not exceed σv = 150 kPa" in txt
    assert "su" not in _vals(out)


def test_cpt_clay_su_golden():
    out = _cpt(soil="clay", qc=1200, cone_factor=15)
    assert math.isclose(_vals(out)["su"], 70.0, abs_tol=0.1)


# ── triaxial ─────────────────────────────────────────────────────────────────

def test_triaxial_phi_cu_at_or_below_phi_prime():
    out = _tri(_TRI_GOLDEN)
    note = _note(out, "Total (CU) friction angle")
    assert "φ_cu (19.43°) sits at or below φ′ (24.27°)" in note
    assert "positive failure pore pressure flattens the total envelope" in note
    assert math.isclose(_vals(out)["phi_prime"], 24.27, abs_tol=0.1)
    assert math.isclose(_vals(out)["c_prime"], 25.26, abs_tol=0.2)
    assert math.isclose(_vals(out)["phi_cu"], 19.43, abs_tol=0.1)
    assert math.isclose(_vals(out)["c_cu"], 20.61, abs_tol=0.2)


def test_triaxial_phi_cu_above_phi_prime_dilatant():
    out = _tri(_TRI_DILATANT)
    note = _note(out, "Total (CU) friction angle")
    assert "φ_cu (21.25°) exceeds φ′ (15.94°)" in note
    assert "consistent with negative failure pore pressure (dilatant behaviour)" in note


def test_triaxial_phi_cu_above_phi_prime_with_positive_u_is_data_error():
    out = _tri(_TRI_PHI_CU_ERROR)
    assert out["status"] == "anomaly"
    note = _note(out, "Total (CU) friction angle")
    assert "φ_cu (21.25°) exceeds φ′ (18.75°) with non-negative failure pore pressure" in note
    assert "check the data" in note


def test_triaxial_negative_c_cu_dilatant_reported_as_fitted():
    out = _tri(_TRI_NEG_CCU_DILATANT)
    note = _note(out, "Total (CU) cohesion")
    assert "c_cu = -24.81 kPa is negative" in note
    assert "consistent with negative failure pore pressure (dilatant behaviour)" in note
    assert "reported as fitted, not clamped to zero" in note
    assert math.isclose(_vals(out)["c_cu"], -24.81, abs_tol=0.1)


def test_triaxial_negative_c_cu_positive_u_says_check_data():
    out = _tri(_TRI_NEG_CCU_POS_U)
    note = _note(out, "Total (CU) cohesion")
    assert "c_cu = -24.81 kPa is negative" in note
    assert "check the data, since a negative cohesion intercept has no physical meaning" in note


# ── direct_shear ─────────────────────────────────────────────────────────────

def test_direct_shear_positive_cohesion_and_good_fit():
    out = _ds(_DS_GOLDEN)
    note = _note(out, "Cohesion intercept")
    # symbols audit 2026-12-06 (C1): the drained cohesion is c′, not c.
    assert "c′ = 15.000 kPa ≥ 0" in note
    assert "the soil carries a real cohesion intercept" in note
    note = _note(out, "Goodness of fit of the envelope")
    assert "R² = 1.0000 ≥ 0.90" in note
    assert "the straight envelope explains the data well" in note
    assert math.isclose(_vals(out)["phi"], 26.57, abs_tol=0.05)
    assert math.isclose(_vals(out)["c"], 15.0, abs_tol=0.05)


def test_direct_shear_negative_cohesion_is_not_physical():
    out = _ds(_DS_NEG_C)
    note = _note(out, "Cohesion intercept")
    # symbols audit 2026-12-06 (C1): the drained cohesion is c′, not c.
    assert "c′ = -10.000 kPa is negative" in note
    assert "treat the soil as cohesionless (c′ = 0) and check the data" in note
    assert math.isclose(_vals(out)["c"], -10.0, abs_tol=0.05)


def test_direct_shear_poor_fit_below_r2_bound():
    out = _ds(_DS_NOISY)
    note = _note(out, "Goodness of fit of the envelope")
    assert "R² = 0.6018 < 0.90" in note
    assert "the straight envelope fits poorly" in note
    assert math.isclose(_vals(out)["R2"], 0.6018, abs_tol=0.001)


# ── atterberg ────────────────────────────────────────────────────────────────

def test_atterberg_flow_line_falls_and_cl_states_reason():
    out = _att(*_ATT_GOLDEN)
    note = _note(out, "Flow line (least-squares fit)")
    assert "slope m = -22.8828 < 0" in note
    assert "water content falls as blows rise, as the test requires" in note
    note = _note(out, "Casagrande classification")
    assert "I_P = 14.90 % is above the A-line (12.34 %) and above 7 %, so lean clay" in note
    assert math.isclose(_vals(out)["LL"], 36.90, abs_tol=0.05)
    assert math.isclose(_vals(out)["PL"], 22.00, abs_tol=0.05)
    assert math.isclose(_vals(out)["PI"], 14.90, abs_tol=0.05)
    assert math.isclose(_vals(out)["LI"], 0.54, abs_tol=0.01)


def test_atterberg_clml_transition_band_named():
    out = _att(*_ATT_CLML)
    note = _note(out, "Casagrande classification")
    assert "I_P = 4.95 % lies in the 4–7 % band above the A-line" in note
    assert "the CL-ML transition" in note


def test_atterberg_ml_below_plasticity_floor():
    out = _att(*_ATT_ML_FLOOR)
    note = _note(out, "Casagrande classification")
    assert "I_P = 2.35 % < 4 % — below the plasticity floor, so ML whatever the A-line says" in note
    assert "I_P is above the A-line at 1.72 %" in note


def test_atterberg_rising_flow_line_contradicts_test():
    out = _att(*_ATT_RISING)
    assert out["status"] == "anomaly"
    note = _note(out, "Flow line (least-squares fit)")
    assert "slope m = 16.7577 ≥ 0" in note
    assert "the trials contradict the test, so check the weighings" in note


def test_atterberg_liquidity_index_withheld_when_pi_zero():
    out = _att(*_ATT_LI_WITHHELD)
    txt = _text(out, "Liquidity index — NOT computed (I_P ≈ 0)")
    assert "I_P = -0.00 % ≈ 0 (w_L ≈ w_P)" in txt
    assert "I_L = (w_n − w_P)/I_P is undefined" in txt
    assert "LI" not in _vals(out)


# ── cbr ──────────────────────────────────────────────────────────────────────

def test_cbr_governing_2_5mm_states_subgrade_band():
    out = _cbr()
    note = _note(out, "Governing CBR (repeat rule)")
    assert "falls in the CBR 5–8% band — fair subgrade" in note
    # Mr step present and labelled EMPIRICAL with its stated range; the
    # absolute Mr value is not pinned here (W5 disputes the standard loads).
    txt = _text(out, "Resilient modulus — EMPIRICAL (Heukelom & Klomp)")
    assert "stated for CBR ≤ 10" in txt


def test_cbr_governing_5mm_confirmed_states_band():
    out = _cbr(load_2_5=3.0, load_5_0=5.0, repeat_confirmed=True)
    note = _note(out, "Governing CBR (repeat rule)")
    assert "falls in the CBR > 20% band — excellent subgrade" in note


def test_cbr_unconfirmed_repeat_keeps_2_5mm():
    out = _cbr(load_2_5=3.0, load_5_0=5.0, repeat_confirmed=False)
    assert out["status"] == "anomaly"
    txt = _text(out, "Governing CBR (repeat rule)")
    assert "with no confirmed repeat" in txt
    assert "(2.5 mm value)" in txt
    note = _note(out, "Governing CBR (repeat rule)")
    assert "CBR > 20% band — excellent subgrade" in note


def test_cbr_mr_withheld_above_10():
    out = _cbr(load_2_5=2.0, load_5_0=2.5)
    txt = _text(out, "Resilient modulus — NOT computed (outside stated range)")
    assert "exceeds the Heukelom & Klomp range of CBR ≤ 10" in txt
    assert "the correlation was not extrapolated" in txt
    assert "Mr" not in _vals(out)


# ── compaction ───────────────────────────────────────────────────────────────

def test_compaction_parabola_peak_and_zav_and_saturation():
    out = _comp()
    note = _note(out, "Optimum moisture content (curve peak)")
    assert "a = -0.005979 < 0, so the parabola opens downward and the vertex is a true maximum" in note
    note = _note(out, "Zero-air-voids density at OMC")
    assert "MDD = 1.9198 < ρ_d,zav = 2.0107 Mg/m³" in note
    assert "the fitted peak lies below the zero-air-voids line, so some air remains" in note
    note = _note(out, "Degree of saturation at the optimum")
    assert "S = 83.6 % ≤ 100 % — the optimum is physically possible" in note
    assert math.isclose(_vals(out)["MDD"], 1.92, abs_tol=0.01)
    assert math.isclose(_vals(out)["OMC"], 12.0, abs_tol=0.05)
    assert math.isclose(_vals(out)["S_opt"], 83.6, abs_tol=0.1)


# ── particle_size ────────────────────────────────────────────────────────────

def test_psd_d_values_interpolated_and_verdict_states_fines():
    out = _psd()
    note = _note(out, "Characteristic sizes (log-linear interpolation of the grading curve)")
    assert "all three passing levels (10/30/60 %) fall inside the measured sieve range" in note
    assert "interpolated, not extrapolated" in note
    note = _note(out, "Grading verdict")
    assert "Well-graded sand with gravel." in note
    assert math.isclose(_vals(out)["D10"], 0.15, abs_tol=0.001)
    assert math.isclose(_vals(out)["D30"], 0.60, abs_tol=0.001)
    assert math.isclose(_vals(out)["D60"], 2.00, abs_tol=0.001)
    assert math.isclose(_vals(out)["Cu"], 13.33, abs_tol=0.01)
    assert math.isclose(_vals(out)["Cc"], 1.20, abs_tol=0.01)


def test_psd_fines_over_12_needs_atterberg():
    out = _psd_fines()
    note = _note(out, "Grading verdict")
    assert "Coarse soil (sand-dominant) with 13% fines" in note
    assert "the group symbol (SM silty vs SC clayey) needs the Atterberg limits to settle" in note
    assert math.isclose(_vals(out)["Cu"], 62.96, abs_tol=0.05)


def test_psd_d10_indeterminate_outside_sieve_range():
    out = _psd(pan_mass_g=60.0)
    txt = _text(out, "Characteristic sizes (log-linear interpolation of the grading curve)")
    assert "D10 = indeterminate" in txt
    note = _note(out, "Characteristic sizes (log-linear interpolation of the grading curve)")
    assert "the D10 passing level falls outside the measured sieve range" in note
    assert "extend the stack to finer/coarser sieves" in note
    assert _vals(out)["D10"] is None


# ── permeability ─────────────────────────────────────────────────────────────

def test_permeability_constant_head_k_and_band_range():
    out = _perm()
    assert math.isclose(_vals(out)["k"], 8.333e-4, rel_tol=1e-3)
    # The band step carries the k value; the band name/range itself is not
    # pinned here (W7 disputes the material bands).
    txt = _text(out, "Typical-material band (indicative guidance)")
    assert "k = 8.333e-04 m/s" in txt
    assert "Indicative textbook band, not a classification" in _note(out, "Typical-material band (indicative guidance)")


def test_permeability_falling_head_states_head_fell():
    out = _perm(mode="falling_head", standpipe_area_mm2=100.0, area_mm2=1000.0,
                length_mm=100.0, time_s=300.0, h1_mm=800.0, h2_mm=400.0)
    note = _note(out, "Hydraulic conductivity — falling head")
    assert "h1 = 800 mm > h2 = 400 mm, so the head fell and ln(h1/h2) > 0 — k is positive" in note
    assert math.isclose(_vals(out)["k"], 2.310e-5, rel_tol=1e-3)


def test_permeability_hazen_estimate_and_withheld():
    out = _perm(mode="hazen", d10_mm=0.2, hazen_c=100.0)
    assert math.isclose(_vals(out)["k"], 4.000e-4, rel_tol=1e-6)
    out = _perm(mode="hazen", d10_mm=5.0, hazen_c=100.0)
    assert out["status"] == "anomaly"
    txt = _text(out, "Hydraulic conductivity — Hazen estimate withheld")
    assert "D10 = 5 mm is outside the stated range of 0.1–3.0 mm for clean sands" in txt
    assert "the estimate was not extrapolated" in txt
    assert _vals(out) == {}


# ── phase_relationships ──────────────────────────────────────────────────────

def test_phase_golden_and_nearly_saturated_note():
    out = _phase()
    note = _note(out, "Degree of saturation")
    assert "95.3% of the voids hold water — nearly saturated, but not quite: 4.7% of the voids still hold air." in note
    note = _note(out, "Porosity")
    assert "Nearly half the soil's volume is voids — a loose, open structure." in note
    assert _vals(out)["porosity"] == 45.9
    assert _vals(out)["Sr"] == 95.3
    assert _vals(out)["gamma_d"] == 14.32
    assert _vals(out)["gamma"] == 18.61


def test_phase_dense_partly_saturated_notes():
    out = _phase(void_ratio=0.4, water_content_pct=10.0)
    note = _note(out, "Porosity")
    assert "28.6% of the soil's volume is voids — less than half, a denser packing." in note
    note = _note(out, "Degree of saturation")
    assert "67.5% of the voids hold water — 32.5% of the voids still hold air" in note
    assert "only partly saturated" in note


def test_phase_fully_saturated_states_no_air():
    out = _phase(water_content_pct=31.48)
    note = _note(out, "Degree of saturation")
    assert "fully saturated — every void is filled with water, none holds air" in note
    assert _vals(out)["Sr"] == 100.0


def test_phase_sr_over_100_is_impossible():
    out = _phase(water_content_pct=40.0)
    assert out["status"] == "anomaly"
    note = _note(out, "Degree of saturation")
    assert "S_r = 127.1% exceeds 100% — impossible" in note
    assert "the inputs are inconsistent" in note
