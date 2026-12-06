"""Phase 1 stated-conditions — foundations pass.

Every conditional step in the foundation calculations not covered by the
flexure/shear passes states the condition tested, the numbers compared, the
branch taken and the clause — phrased for the exact condition happening,
whether it bites or not. Step text only: the goldens are pinned in the
module test files and in the golden tests at the end of this file; the
numbers below are the engine's own outputs, asserted so a future edit that
moves a value fails here.

Modules: pad_footing / strip_footing / raft_foundation / combined_footing
(sizing, bearing, overturning, sliding — anything not flexure or shear),
bearing_capacity, settlement, pile_capacity (incl. the pile-cap kernel),
lateral_earth_pressure, consolidation, pile_group.

Audit number-level findings (S6 EC7 pile divisor, S8 pile-cap punching
square test, S9 Terzaghi Nγ, S10 Schmertmann I_z, S11 Culmann r_u, G1
retaining-wall bearing check) belong to a separate audit-fix batch and are
NOT pinned here — no test below asserts a value those findings dispute.
"""

from omniciv_compute.core import registry

_PAD = registry.get("struct.pad_footing")
_STRIP = registry.get("struct.strip_footing")
_RAFT = registry.get("struct.raft_foundation")
_COMB = registry.get("struct.combined_footing")
_BEAR = registry.get("geotech.bearing_capacity")
_SETT = registry.get("geotech.settlement")
_PILE = registry.get("geotech.pile_capacity")
_GROUP = registry.get("geotech.pile_group")
_LAT = registry.get("geotech.lateral_earth_pressure")
_CONS = registry.get("geotech.consolidation")


def _step(out, label):
    return next(s for s in out["steps"] if s["label"] == label)


def _text(out, label):
    return _step(out, label)["substituted"]


def _note(out, label):
    return _step(out, label).get("note") or ""


def _check(out, key):
    return next(c for c in out["checks"] if c.get("name") == key)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _pad(code="BS8110", **kw):
    base = {"code": code, "N_Ed": 1200.0, "q_allow": 150.0, "bc": 400.0,
            "d": 550.0, "h": 650.0, "fck": 25.0, "fyk": 460.0}
    base.update(kw)
    return _PAD.run(base, standard_citation="test")


def _strip(code="BS8110", **kw):
    base = {"code": code, "N_Ed": 180.0, "q_allow": 150.0, "t": 300.0,
            "d": 350.0, "h": 450.0, "fck": 25.0, "fyk": 460.0}
    base.update(kw)
    return _STRIP.run(base, standard_citation="test")


def _raft(code="BS8110", **kw):
    base = {"code": code, "N_total": 6000.0, "q_allow": 150.0, "N_col": 1200.0,
            "bc": 400.0, "edge_B": 1500.0, "edge_L": 1500.0,
            "d": 600.0, "h": 700.0, "fck": 30.0, "fyk": 460.0}
    base.update(kw)
    return _RAFT.run(base, standard_citation="test")


def _comb(code="BS8110", **kw):
    base = {"code": code, "N1": 900.0, "N2": 1200.0, "s": 3000.0, "bc1": 400.0,
            "q_allow": 150.0, "d": 550.0, "h": 650.0, "fck": 30.0, "fyk": 460.0}
    base.update(kw)
    return _COMB.run(base, standard_citation="test")


def _bear(**kw):
    base = {"method": "meyerhof", "shape": "strip", "drainage": "drained",
            "B": 2.0, "Df": 1.0, "gamma": 18.0, "c": 0.0, "phi": 30.0}
    base.update(kw)
    return _BEAR.run(base, standard_citation="test")


def _pile_cap(code="BS8004", **kw):
    base = {"code": code, "solve_for": "capacity", "soil": "clay",
            "D": 0.6, "L": 40.0, "cu": 60.0, "cu_base": 80.0, "alpha": 0.7,
            "Nc": 9.0, "FS": 2.5, "Q": 1200.0,
            "cap_B": 3000.0, "cap_L": 3000.0, "cap_bc": 400.0, "cap_hc": 400.0,
            "cap_d": 600.0, "cap_h": 700.0, "cap_fck": 30.0, "cap_fyk": 460.0,
            "cap_As_prov": 4000.0, "cap_n_piles": 4, "cap_spacing": 2400.0}
    base.update(kw)
    return _PILE.run(base, standard_citation="test")


# ── pad footing ──────────────────────────────────────────────────────────────

def test_pad_ec2_stress_block_constant_below_c50():
    txt = _text(_pad("EC2", fck=30.0, fyk=500.0),
                "Rectangular stress-block factors (EC2 §3.1.7)")
    assert "f_ck = 30 MPa → λ = 0.8000, η = 1.0000, ε_cu = 0.0035" in txt
    assert "f_ck ≤ 50 MPa, so λ, η stay at their constant values" in txt


def test_pad_ec2_stress_block_reduces_above_c50():
    txt = _text(_pad("EC2", fck=60.0, fyk=500.0),
                "Rectangular stress-block factors (EC2 §3.1.7)")
    assert "f_ck = 60 MPa → λ = 0.7750, η = 0.9500" in txt
    assert "f_ck > 50 MPa, so λ and η reduce" in txt


def test_pad_plan_size_required_area_governs():
    txt = _text(_pad(), "Required plan area and square plan size")
    assert "B_req = 2828 mm ≥ the 500 mm minimum, so the required area governs" in txt


def test_pad_plan_size_column_minimum_governs():
    txt = _text(_pad(N_Ed=30.0), "Required plan area and square plan size")
    assert "B_req = 447 mm < the 500 mm minimum, so the column minimum governs" in txt


def test_pad_bearing_adequate():
    txt = _text(_pad(), "Applied bearing pressure")
    assert "q ≤ q_allow, so the bearing is adequate" in txt


def test_pad_bearing_fails():
    out = _pad(solve_for="check", B=1500.0, L=1500.0, As_prov=1500.0)
    txt = _text(out, "Applied bearing pressure")
    assert "q exceeds q_allow, so the footing is too small" in txt


def test_pad_face_moment_names_governing_direction():
    note = _note(_pad(), "Bending moment at the column face")
    assert "governing: B-direction" in note


def test_pad_bar_concentration_states_limit():
    txt = _text(_pad(), "Bar concentration (BS 8110-1 §3.11.3.2)")
    assert "limit = 3·400/4 + 9·550/4 = 1538 mm" in txt


def test_pad_bar_concentration_fails():
    out = _pad(d=300.0, h=350.0)
    txt = _text(out, "Bar concentration (BS 8110-1 §3.11.3.2)")
    assert "concentrate two-thirds of the bars within 1.5d of the face" in txt


# ── strip footing ────────────────────────────────────────────────────────────

def test_strip_ec2_stress_block_present():
    txt = _text(_strip("EC2", fck=30.0, fyk=500.0),
                "Rectangular stress-block factors (EC2 §3.1.7)")
    assert "f_ck ≤ 50 MPa, so λ, η stay at their constant values" in txt


def test_strip_required_width_governs():
    txt = _text(_strip(), "Required strip width")
    assert "B_req = 1200 mm ≥ the 400 mm minimum, so the required width governs" in txt


def test_strip_bearing_adequate():
    txt = _text(_strip(), "Applied bearing pressure")
    assert "q ≤ q_allow, so the bearing is adequate" in txt


# ── raft ─────────────────────────────────────────────────────────────────────

def test_raft_ec2_stress_block_present():
    txt = _text(_raft("EC2", fck=30.0, fyk=500.0),
                "Rectangular stress-block factors (EC2 §3.1.7)")
    assert "f_ck ≤ 50 MPa, so λ, η stay at their constant values" in txt


def test_raft_plan_size_names_governing_direction():
    txt = _text(_raft(), "Required plan area and rectangular plan size")
    assert "B: the required area governs" in txt
    assert "L: the required area governs" in txt


def test_raft_bearing_adequate_and_no_uplift():
    out = _raft(solve_for="check", B=20000.0, L=15000.0, As_prov=1500.0)
    txt = _text(out, "Bearing-pressure distribution (rigid raft, linear pressure)")
    assert "q_max ≤ q_allow, so the bearing is adequate" in txt
    assert "q_min ≥ 0, so no uplift" in txt


def test_raft_bearing_uplift_branch():
    out = _raft(solve_for="check", B=20000.0, L=15000.0, As_prov=1500.0,
                M_x=20000.0, M_y=30000.0)
    txt = _text(out, "Bearing-pressure distribution (rigid raft, linear pressure)")
    assert "q_min < 0, so the raft would lift off at one edge" in txt


def test_raft_face_moment_names_governing_direction():
    note = _note(_raft(), "Bending moment of the edge strip at the column face")
    assert "Governing: B-direction" in note


# ── combined footing ─────────────────────────────────────────────────────────

def test_combined_ec2_stress_block_present():
    txt = _text(_comb("EC2", fck=30.0, fyk=500.0),
                "Rectangular stress-block factors (EC2 §3.1.7)")
    assert "f_ck ≤ 50 MPa, so λ, η stay at their constant values" in txt


def test_combined_plan_size_names_governing_sides():
    txt = _text(_comb(), "Plan size — resultant at mid-length, 150 mm past each column face")
    assert "L: the column-1 side needs the longer half-length" in txt
    assert "B: the bearing width governs" in txt


def test_combined_bearing_adequate():
    txt = _text(_comb(), "Applied bearing pressure")
    assert "q ≤ q_allow, so the bearing is adequate" in txt


def test_combined_transverse_moment_names_governing_column():
    txt = _text(_comb(), "Transverse bending moment under each column")
    assert "governing: column 1" in txt


# ── bearing capacity ─────────────────────────────────────────────────────────

def test_bearing_drained_branch_stated():
    note = _note(_bear(), "Bearing-capacity factors (Meyerhof (1963))")
    # symbols audit 2026-12-06 (C2): the drained angle is φ′, not φ.
    assert "drained: φ′ > 0, so the general N_c/N_q/N_γ formulas apply" in note


def test_bearing_undrained_branch_stated():
    note = _note(_bear(drainage="undrained", c=75.0, phi=0.0),
                 "Bearing-capacity factors (Meyerhof (1963))")
    assert "undrained: φ = 0 ⇒ N_c = 5.7 (Terzaghi) / 5.14 (π+2)" in note


def test_bearing_shape_strip_no_correction():
    txt = _text(_bear(), "Correction factors (shape, depth, inclination)")
    assert "strip footing, so no shape correction — all shape factors are 1.0" in txt


def test_bearing_shape_meyerhof_phi_below_10():
    txt = _text(_bear(shape="square", phi=5.0), "Correction factors (shape, depth, inclination)")
    # symbols audit 2026-12-06 (C2): the drained angle is φ′, not φ.
    assert "φ′ = 5° < 10°, so s_q = s_γ = 1.0" in txt


def test_bearing_shape_ec7_undrained():
    txt = _text(_bear(method="ec7", shape="square", drainage="undrained",
                      c=75.0, phi=0.0), "Correction factors (shape, depth, inclination)")
    assert "EC7 Annex D, undrained: s_c = 1 + 0.2(B/L)" in txt


def test_bearing_depth_meyerhof_zero():
    txt = _text(_bear(Df=0.0), "Correction factors (shape, depth, inclination)")
    assert "no depth correction (D_f = 0, so d = 1.0)" in txt


def test_bearing_depth_terzaghi_none():
    txt = _text(_bear(method="terzaghi", c=10.0), "Correction factors (shape, depth, inclination)")
    assert "Terzaghi carries no depth factors, so d = 1.0" in txt


def test_bearing_depth_ec7_none():
    txt = _text(_bear(method="ec7"), "Correction factors (shape, depth, inclination)")
    assert "EC7 Annex D omits depth factors, so d = 1.0" in txt


def test_bearing_inclination_vertical():
    txt = _text(_bear(), "Correction factors (shape, depth, inclination)")
    assert "vertical load (α = 0°), so no inclination reduction — all i = 1.0" in txt


def test_bearing_inclination_steeper_than_phi():
    txt = _text(_bear(load_inclination_deg=35.0), "Correction factors (shape, depth, inclination)")
    # symbols audit 2026-12-06 (C2): the drained angle is φ′, not φ.
    assert "α = 35° ≥ φ′ = 30.00°, so i_γ = 0" in txt


def test_bearing_sizing_is_least_width():
    txt = _text(_bear(solve_for="footing_size", shape="square", Q=800.0),
                "Required footing size for the load")
    assert "least width B whose allowable capacity carries Q = 800" in txt


# ── settlement ───────────────────────────────────────────────────────────────

def _schmert(**kw):
    base = {"method": "schmertmann", "shape": "square", "q": 100.0, "B": 2.0,
            "Df": 1.0, "gamma": 18.0,
            "layers": [{"thickness_m": 2.0, "E_MPa": 10.0},
                       {"thickness_m": 2.0, "E_MPa": 20.0}]}
    base.update(kw)
    return _SETT.run(base, standard_citation="test")


def test_settlement_c1_floor_bites():
    txt = _text(_schmert(q=20.0, Df=3.0), "Embedment correction C1 (Schmertmann)")
    assert "Schmertmann floor of 0.5" in txt


def test_settlement_c1_floor_does_not_bite():
    txt = _text(_schmert(), "Embedment correction C1 (Schmertmann)")
    assert "above the 0.5 floor, so the calculated value stands" in txt


def test_settlement_c2_no_creep_below_01yr():
    txt = _text(_schmert(t_years=0.05), "Creep factor C2 (Schmertmann, modified 1978)")
    assert "t ≤ 0.1 yr: no creep allowance" in txt


def test_settlement_c2_log_creep_above_01yr():
    txt = _text(_schmert(t_years=10.0), "Creep factor C2 (Schmertmann, modified 1978)")
    assert "t > 0.1 yr, so the log creep formula applies" in txt


# ── pile capacity: EC7 factors + pile cap ────────────────────────────────────

def test_pile_ec7_xi_and_gamma_t_are_uk_na_da1_c2():
    # S6 settled the defaults: DA1-C2 (UK National Annex), ξ = 1.55
    # (Table A.NA.10, one ground-test profile, n = 1) and γ_t = 2.0
    # (Table A.NA.7, bored pile, R4 without explicit SLS verification).
    # The γ_Rd batch adds the model factor γ_Rd = 1.4 (UK NA A.3.3.2,
    # for design by calculation) — lumped divisor 4.34. The steps state
    # the approach and the tables, so a reader can trace all three
    # numbers to the standard.
    out = _PILE.run({"code": "EC7", "solve_for": "capacity", "soil": "clay",
                     "Q": 500.0, "D": 0.6, "L": 15.0, "cu": 60.0,
                     "cu_base": 80.0, "alpha": 0.7, "Nc": 9.0},
                    standard_citation="test")
    xi = _text(out, "Characteristic resistance (correlation factor ξ)")
    assert "DA1-C2" in xi
    assert "ξ = 1.55" in xi
    assert "Table A.NA.10" in xi
    gt = _text(out, "Design resistance (total resistance factor γ_t and model factor γ_Rd)")
    assert "DA1-C2" in gt
    assert "γ_t = 2" in gt
    assert "Table A.NA.7" in gt
    assert "γ_Rd = 1.4" in gt
    assert "A.3.3.2" in gt
    assert "4.34" in gt


def test_pile_cap_moment_names_governing_direction():
    note = _note(_pile_cap(), "Bending moment at the column face (pile reactions outside the face)")
    assert "governing: B-direction" in note


def test_pile_cap_flexure_states_cap_and_k():
    txt = _text(_pile_cap(), "Required bottom steel (flexure, BS 8110-1 §3.4.4.4)")
    assert "0.95d cap governs: z uncapped = 587.3 mm > 0.95d = 570.0 mm" in txt
    assert "K = 0.0185 ≤ K′ = 0.1558" in txt
    assert "singly reinforced — no compression steel needed" in txt
    assert "so ductile" in txt


def test_pile_cap_governing_steel_step_exists():
    out = _pile_cap()
    labels = [s["label"] for s in out["steps"]]
    assert "Required steel — flexure or minimum governs" in labels
    txt = _text(out, "Required steel — flexure or minimum governs")
    assert "flexure governs" in txt or "minimum governs" in txt


def test_pile_cap_oneway_ec2_vmin_governs():
    out = _pile_cap("EC7", cap_fck=30.0, cap_fyk=500.0)
    txt = _text(out, "One-way (beam) shear — critical section at d from the face")
    assert "so the minimum governs" in txt
    assert "one-way shear is adequate" in txt


def test_pile_cap_oneway_bs_detail():
    txt = _text(_pile_cap(), "One-way (beam) shear — critical section at d from the face")
    assert "100A_s/(b_v d)" in txt
    assert "below the cap of 3, so the cap does not bite" in txt
    assert "V ≤ V_Rd in both directions, so one-way shear is adequate" in txt


def test_pile_cap_punching_ec2_vmin_and_adequate():
    out = _pile_cap("EC7", cap_fck=30.0, cap_fyk=500.0)
    txt = _text(out, "Punching shear (EC2 §6.4, control perimeter at 2d)")
    assert "so the minimum governs" in txt
    assert "v_Ed ≤ v_Rd,c, so punching is adequate" in txt


def test_pile_cap_punching_bs_detail():
    txt = _text(_pile_cap(), "Punching shear (BS 8110-1 §3.7.7, first perimeter at 1.5d)")
    assert "100A_s/(b_v d)" in txt
    assert "v ≤ v_c, so punching is adequate" in txt


def test_pile_cap_punching_aci_governing_expression():
    out = _pile_cap("ACI", cap_fck=28.0, cap_fyk=420.0)
    txt = _text(out, "Punching shear (ACI 318 §22.6, critical perimeter at d/2)")
    assert "expression governs" in txt
    assert "v_u ≤ φv_c, so punching is adequate" in txt


def test_pile_cap_face_bs_which_term_governs():
    txt = _text(_pile_cap(), "Shear at the column face (BS 8110-1 §3.7.7.2)")
    assert "governs" in txt
    assert "the column face is adequate" in txt


def test_pile_cap_bar_concentration_states_limit():
    txt = _text(_pile_cap(), "Bar concentration (BS 8110-1 §3.11.3.2)")
    assert "limit 3c/4 + 9d/4 = 3·400/4 + 9·600/4 = 1650 mm" in txt


# ── pile group ───────────────────────────────────────────────────────────────

def test_pile_group_block_governs_stated():
    out = _GROUP.run({"rows": 2, "cols": 2, "spacing": 0.9, "diameter": 0.6,
                      "length": 15.0, "single_capacity": 1391.1,
                      "shaft_friction": 42.0, "base_pressure": 720.0},
                     standard_citation="test")
    txt = _text(out, "Group capacity")
    assert "min(5,564.4, 5,400.0) = 5,400.0 kN — the block governs" in txt
    vals = _vals(out)
    assert vals["Qu_group"] == 5400.0
    assert vals["Qu_group"] < vals["Qu_ind"]


# ── lateral earth pressure ───────────────────────────────────────────────────

def _lat(**kw):
    base = {"method": "rankine", "condition": "active", "H": 5.0,
            "gamma": 18.0, "phi": 30.0}
    base.update(kw)
    return _LAT.run(base, standard_citation="test")


def test_lateral_thrust_horizontal_when_no_inclination():
    txt = _text(_lat(), "Horizontal & vertical components of the thrust")
    assert "ψ = 0° — the thrust acts horizontally, so P_h = P" in txt


def test_lateral_pressure_dry_branch():
    txt = _text(_lat(), "Vertical effective stress and lateral pressure at the base")
    assert "no water table within the retained height, so u = 0 throughout" in txt


def test_lateral_tension_crack_whole_wall():
    out = _lat(H=2.0, c=50.0)
    txt = _text(out, "Active tension-crack depth (whole wall in tension)")
    assert "z_c reaches the full height H = 2 m" in txt
    assert "the soil contributes no thrust" in txt


def test_lateral_line_of_action_defaults_when_no_thrust():
    out = _lat(H=2.0, c=50.0)
    txt = _text(out, "Line of action above the base and overturning moment")
    assert "P ≈ 0, so there is no real line of action — ȳ defaults to H/3" in txt


def test_lateral_fs_ot_states_outcome():
    out = _lat(solve_for="wall_stability", base_width=2.5, wall_unit_weight=24.0)
    txt = _text(out, "Factor of safety against overturning about the toe")
    assert "FS_ot ≥ 2.0, so the wall is safe against overturning" in txt


def test_lateral_fs_sl_states_outcome():
    out = _lat(solve_for="wall_stability", base_width=2.5, wall_unit_weight=24.0)
    txt = _text(out, "Factor of safety against sliding on the base")
    assert "FS_sl ≥ 1.5, so the wall is safe against sliding" in txt


def test_lateral_eccentricity_outside_middle_third_states_reduced_width():
    out = _lat(solve_for="wall_stability", base_width=1.5, wall_unit_weight=24.0)
    note = _note(out, "Resultant eccentricity and base bearing pressures")
    assert "resultant OUTSIDE the middle third" in note
    assert "reduced contact width 3·x̄ = 0.167 m" in note


def test_lateral_eccentricity_overturned_states_no_contact_width():
    out = _lat(solve_for="wall_stability", base_width=1.0, wall_unit_weight=24.0)
    note = _note(out, "Resultant eccentricity and base bearing pressures")
    assert "resultant OUTSIDE the base itself (x̄ ≤ 0)" in note
    assert "no contact width left" in note


# ── consolidation ────────────────────────────────────────────────────────────

def test_consolidation_time_factor_parabolic_branch():
    out = _CONS.run({"solve_for": "time", "H0": 6.0, "cv": 2.5,
                     "drainage": "double", "target_U": 50.0},
                    standard_citation="test")
    txt = _text(out, "Time factor for the target degree of consolidation")
    assert "U ≤ 60%, so the parabolic branch Tv = πU²/4 applies" in txt


def test_consolidation_time_factor_log_branch():
    out = _CONS.run({"solve_for": "time", "H0": 6.0, "cv": 2.5,
                     "drainage": "double", "target_U": 90.0},
                    standard_citation="test")
    txt = _text(out, "Time factor for the target degree of consolidation")
    assert "U > 60%, so the log branch" in txt


def test_consolidation_degree_parabolic_branch():
    out = _CONS.run({"solve_for": "degree", "H0": 6.0, "cv": 2.5,
                     "drainage": "double", "time_t": 0.2},
                    standard_citation="test")
    txt = _text(out, "Average degree of consolidation")
    assert "Tv ≤ 0.283, so the parabolic branch U = 2√(Tv/π) applies" in txt


def test_consolidation_settlement_reached_states_remaining():
    out = _CONS.run({"solve_for": "time", "H0": 6.0, "cv": 2.5,
                     "drainage": "double", "target_U": 90.0,
                     "method": "mv", "mv": 0.0002, "sigma0": 100.0, "delta_sigma": 120.0},
                    standard_citation="test")
    note = _note(out, "Settlement reached at this degree")
    assert "remaining primary settlement =" in note


def test_consolidation_strain_check_pass_detail_is_honest():
    out = _CONS.run({"solve_for": "settlement", "method": "mv", "H0": 6.0,
                     "mv": 0.0002, "sigma0": 100.0, "delta_sigma": 120.0},
                    standard_citation="test")
    c = _check(out, "strain_reasonable")
    assert c["passed"] is True
    assert "within the 50% sanity bound" in c["detail"]


# ── goldens (numbers must not move) ──────────────────────────────────────────

def test_golden_pad_bs_design():
    vals = _vals(_pad())
    assert vals["B_prov"] == 2850.0
    assert vals["A_s_req"] == 845.0
    assert vals["utilisation"] == 0.985


def test_golden_pile_bs_clay():
    out = _PILE.run({"D": 0.6, "L": 15.0, "cu": 60.0, "cu_base": 80.0,
                     "alpha": 0.7, "Nc": 9.0}, standard_citation="test")
    assert _vals(out)["Qult"] == 1391.1


def test_golden_raft_uplift_qmin():
    out = _raft(solve_for="check", B=20000.0, L=15000.0, As_prov=1500.0,
                M_x=20000.0, M_y=30000.0)
    assert _vals(out)["q_min"] == -36.67
    assert out["status"] == "anomaly"
