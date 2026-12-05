"""Phase 1 stated-conditions — FINAL SWEEP, group A: remaining STRUCTURAL modules.

Every conditional step in these modules states the condition tested, the
numbers compared, the branch taken and the clause — phrased for the exact
condition happening, whether it bites or not. Step text only: the goldens
are pinned in the module test files and in the golden tests at the end of
this file; the numbers below are the engine's own outputs, asserted so a
future edit that moves a value fails here.

Modules: steel_beam, seismic_base_shear, wind_load, torsion,
steel_bolted_connection, steel_tension, axial_stress, bending_stress,
shear_stress, rc_section, load_combinations, frame_2d, truss.

Audit number-level findings (S14 BS 5950 shear-buckling 70ε, S15 AISC K
— already stated in column_buckling, S16 ASCE 7 period cap C_u·T_a, S17
bolt geometry minima, W3 BS 8110 SLS 0.8 factors, W6 EC3 tension
net_below_gross false refusal, C4 BS 5950 LE-factor description, G3 EC8
T_1 40 m scope): S14/S16/S17 were fixed in the steel audit batch
(2026-12-05) and their step wording IS pinned here — the cap-applied /
cap-uncheckable period notes, the Table 3.3 geometry step and the maxima
limitation. W3/W6 were fixed in the W audit batch (2026-12-05): W3's
verdict (no 0.8 combination exists) is pinned in test_load_combinations,
and W6's gross-governs outcome IS pinned here (status ok +
governing_limit_state). C4/G3 belong to a later audit-fix batch and are
NOT pinned here — no test below asserts a value those findings dispute.
Where a step states a finding in words (W3/G3), the test asserts the
wording only.
"""

from omniciv_compute.core import registry
from omniciv_compute.schemas.structural.frame import FrameInput

_SB = registry.get("struct.steel_beam")
_SE = registry.get("struct.seismic_base_shear")
_W = registry.get("struct.wind_load")
_TOR = registry.get("struct.torsion")
_BOLT = registry.get("struct.steel_bolted_connection")
_TEN = registry.get("struct.steel_tension")
_AX = registry.get("struct.axial_stress")
_BEND = registry.get("struct.bending_stress")
_SHEAR = registry.get("struct.shear_stress")
_RCSEC = registry.get("struct.rc_section")
_LC = registry.get("struct.load_combinations")
_FR = registry.get("struct.frame_2d")
_TR = registry.get("struct.truss")


def _step(out, label):
    return next(s for s in out["steps"] if s["label"] == label)


def _text(out, label):
    return _step(out, label)["substituted"]


def _note(out, label):
    return _step(out, label).get("note") or ""


def _check(out, key):
    return next(c for c in out["checks"] if c["name"] == key)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── steel_beam ───────────────────────────────────────────────────────────────

# UB 457×191×67, published properties (BS 4-1 / Blue Book).
_SECTION = {
    "D": 453.4, "bf": 189.9, "tf": 12.7, "tw": 8.5, "r": 10.2,
    "A": 8550.0, "Ix": 29380e4, "Iy": 1452e4, "Zx": 1296e3,
    "Sx": 1471e3, "ry": 41.2, "J": 37.1e4, "Cw": 0.705e12,
}
_SB_BASE = {"solve_for": "check", "support": "simply_supported",
            "L": 6000.0, "w_Ed": 30.0, "w_SLS": 20.0, **_SECTION}


def _sb(code="BS5950", fy=275.0, **kw):
    base = {**_SB_BASE, "code": code, "fy": fy}
    base.update(kw)
    return _SB.run(base, standard_citation="test")


_MOMENTS = "Design moment and shear (elastic analysis, single span)"


def test_steel_beam_moments_span_governs():
    note = _note(_sb(), _MOMENTS)
    assert "the span moment governs (M_span = 135.000 ≥ M_sup = 0.000 kN·m)" in note


def test_steel_beam_moments_support_governs():
    note = _note(_sb(support="cantilever"), _MOMENTS)
    assert "the support moment governs (M_sup = 540.000 > M_span = 0.000 kN·m)" in note


def test_steel_beam_bs_class_neither_governs():
    note = _note(_sb(), "Section classification (BS 5950-1 Table 11)")
    assert "flange and web are both class 1, so neither governs alone" in note


def test_steel_beam_bs_class_web_governs():
    note = _note(_sb(tw=4.0), "Section classification (BS 5950-1 Table 11)")
    assert "the web governs the section class (class 3 > flange class 1)" in note


def test_steel_beam_bs_shear_adequate():
    note = _note(_sb(), "Shear capacity (BS 5950-1 §4.2.3)")
    assert "P_v = 635.9 kN ≥ V_Ed = 90.0 kN, so shear is adequate" in note


def test_steel_beam_bs_moment_cap_does_not_bite():
    note = _note(_sb(), "Moment capacity (BS 5950-1 §4.2.5)")
    assert "the cap does not bite: M_c = 404.5 ≤ cap 427.7 kN·m" in note


def test_steel_beam_bs_moment_cap_governs():
    note = _note(_sb(Sx=1800e3), "Moment capacity (BS 5950-1 §4.2.5)")
    assert "the 1.2·p_y·Z cap governs: M_c uncapped = 495.0 > cap 427.7 kN·m" in note


def test_steel_beam_bs_ltb_perry_reduction_applies():
    txt = _text(_sb(), "Lateral-torsional buckling (BS 5950-1 §4.3.6, Annex B.2.1)")
    assert "λ_LT = 112.7 > λ_L0 = 34.3, so the Perry–Robertson reduction applies" in txt
    assert "≥ 0.44, so the 0.44 floor does not bite — m_LT = 0.925" in txt


def test_steel_beam_bs_ltb_stocky_no_reduction():
    txt = _text(_sb(L=1000.0, L_b=1000.0),
                "Lateral-torsional buckling (BS 5950-1 §4.3.6, Annex B.2.1)")
    assert "λ_LT = 21.7 ≤ λ_L0 = 34.3 → p_b = p_y = 275 MPa (no Perry–Robertson reduction" in txt


def test_steel_beam_ec3_class_neither_governs():
    note = _note(_sb("EC3"), "Section classification (EC3 Table 5.2)")
    assert "flange and web are both class 1, so neither governs alone" in note


def test_steel_beam_ec3_shear_floor_and_buckling_do_not_bite():
    note = _note(_sb("EC3"), "Shear resistance (EC3 §6.2.6)")
    assert "A_v from the formula (4094 mm²) is above the η·h_w·t_w floor (3638 mm²), so the floor does not bite" in note
    assert "h_w/t_w = 50.4 ≤ 72ε/η = 66.6, so no shear-buckling check to EN 1993-1-5 is needed" in note
    assert "V_pl,Rd = 649.9 kN ≥ V_Ed = 90.0 kN, so shear is adequate" in note


def test_steel_beam_ec3_shear_av_floor_governs():
    note = _note(_sb("EC3", A=4000.0, ry=60.2), "Shear resistance (EC3 §6.2.6)")
    assert "the floor governs and A_v = 3638 mm²" in note


def test_steel_beam_ec3_low_shear_no_reduction():
    txt = _text(_sb("EC3"), "Moment–shear interaction (EC3 §6.2.8)")
    assert "low shear (V_Ed = 90.0 ≤ 0.5·V_pl,Rd = 325.0 kN): no reduction — M_c,Rd stands at 404.5 kN·m" in txt


def test_steel_beam_ec3_high_shear_reduces():
    txt = _text(_sb("EC3", w_Ed=120.0), "Moment–shear interaction (EC3 §6.2.8)")
    assert "high shear (V_Ed = 360.0 > 0.5·V_pl,Rd = 325.0 kN)" in txt


def test_steel_beam_ec3_ltb_chi_mod_governing_term():
    note = _note(_sb("EC3"),
                 "Lateral-torsional buckling (EC3 §6.3.2.3, UK NA; M_cr by NCCI SN003a)")
    assert "χ_LT = 0.48500 is below the 1.0 cap, so the cap does not bite" in note
    assert "f = 0.99474 is below 1.0, so the f cap does not bite" in note
    assert "χ_LT,mod = min(χ_LT/f = 0.48756, 1.0, 1/λ_LT² = 0.48079) — 1/λ_LT² governs" in note


def test_steel_beam_ec3_ltb_chi_cap_bites_short_span():
    note = _note(_sb("EC3", L=1000.0, L_b=1000.0),
                 "Lateral-torsional buckling (EC3 §6.3.2.3, UK NA; M_cr by NCCI SN003a)")
    assert "χ_LT = 1.09045 exceeds 1.0, so the 1.0 cap bites and χ_LT = 1.0" in note
    assert "χ_LT,mod = min(χ_LT/f = 1.01451, 1.0, 1/λ_LT² = 12.00837) — 1.0 governs" in note


def test_steel_beam_ec3_ltb_f_cap_bites_long_span():
    note = _note(_sb("EC3", L=7000.0, L_b=7000.0),
                 "Lateral-torsional buckling (EC3 §6.3.2.3, UK NA; M_cr by NCCI SN003a)")
    assert "f = 1.00889 exceeds 1.0, so the f cap bites and f = 1.0" in note


def test_steel_beam_aisc_class_both_compact():
    note = _note(_sb("AISC", 345.0), "Section classification (AISC 360 Table B4.1b)")
    assert "flange and web are both compact, so the section is class 1 (compact)" in note


def test_steel_beam_aisc_cb_cap_and_ltb_governs():
    out = _sb("AISC", 345.0)
    txt = _text(out, "Flexural strength (AISC 360 Ch. F — F2 LTB, F3 flange local buckling)")
    assert "C_b = 1.136 (below the 3.0 cap, so the cap does not bite)" in txt
    assert "M_n = 202.8·1296000/10⁶ = 262.9 kN·m ≤ M_p = 507.5 kN·m, so the M_p cap does not bite" in txt
    note = _note(out, "Flexural strength (AISC 360 Ch. F — F2 LTB, F3 flange local buckling)")
    assert "lateral-torsional buckling governs: M_n,LTB = 262.9 ≤ M_n,FLB = 507.5 kN·m" in note


def test_steel_beam_aisc_shear_g21a_adequate():
    note = _note(_sb("AISC", 345.0), "Shear resistance (AISC 360 §G2.1)")
    assert "φ_v·V_n = 718.0 kN ≥ V_Ed = 90.0 kN, so shear is adequate" in note


def test_steel_beam_aisc_shear_g21b_cap_does_not_bite():
    txt = _text(_sb("AISC", 345.0, tw=6.0), "Shear resistance (AISC 360 §G2.1)")
    assert "C_v1 = 1.10·√(5.34·E/F_y)/(h/t_w) = 0.9009 ≤ 1.0, so the 1.0 cap does not bite" in txt


def test_steel_beam_deflection_adequate():
    note = _note(_sb(), "Deflection")
    assert "δ = 5.604 mm ≤ L/360 = 16.67 mm, so deflection is adequate" in note


def test_steel_beam_deflection_fails():
    note = _note(_sb(w_SLS=200.0), "Deflection")
    assert "δ = 56.036 mm > L/360 = 16.67 mm, so deflection FAILS" in note


# ── seismic_base_shear ───────────────────────────────────────────────────────

_STOREYS = [{"height": 3.0, "load": 1250.0}, {"height": 6.0, "load": 1250.0},
            {"height": 9.0, "load": 1250.0}, {"height": 12.0, "load": 1250.0}]
_ASCE = {"code": "ASCE7", "Ss": 1.0, "S1": 0.4, "site_class": "D", "R": 8.0,
         "Ie": 1.0, "W": 5000.0, "hn": 12.0, "system": "steel_moment",
         "storeys": _STOREYS}
_EC8 = {"code": "EC8", "ag": 0.2, "ground_type": "C", "q": 4.0, "mass": 500.0,
        "height": 12.0, "system": "concrete_moment", "n_storeys": 4,
        "storeys": [{"height": 3.0, "load": 125.0}, {"height": 6.0, "load": 125.0},
                    {"height": 9.0, "load": 125.0}, {"height": 12.0, "load": 125.0}]}


def _se(**kw):
    base = dict(_ASCE)
    base.update(kw)
    return _SE.run(base, standard_citation="test")


def _se8(**kw):
    base = dict(_EC8)
    base.update(kw)
    return _SE.run(base, standard_citation="test")


def test_seismic_asce_period_estimated_cap_satisfied():
    note = _note(_se(), "Fundamental period")
    assert "estimated from Table 12.8-2 (T = T_a), so the §12.8.2 cap T ≤ C_u·T_a is satisfied by construction" in note


def test_seismic_asce_period_supplied_cap_applied():
    # S16 (audit): a supplied T is capped at C_u·T_a when h_n is given —
    # T = 1.0 s exceeds the 0.7400 s cap, so the capped value governs.
    note = _note(_se(T=1.0), "Fundamental period")
    assert "the supplied T = 1.0000 s exceeds the cap 0.7400 s, so the capped value governs C_s and V" in note


def test_seismic_asce_period_supplied_cap_uncheckable_without_hn():
    # S16: a supplied T with no h_n cannot be checked against the cap —
    # the step says so and the run carries a limitation.
    out = _se(T=1.0, hn=None, storeys=None)
    note = _note(out, "Fundamental period")
    assert "could NOT be checked" in note
    assert any("cap was not checked" in lim for lim in out["limitations"])


def test_seismic_asce_cs_long_period_bound_applies():
    note = _note(_se(TL=0.4), "Seismic response coefficient (Eqs. 12.8-2…12.8-6)")
    assert "T = 0.5285 s > T_L = 0.4 s, so the long-period upper bound S_D1·T_L/(T²·(R/I_e)) applies" in note


def test_seismic_asce_cs_ordinary_bound_applies():
    note = _note(_se(TL=1.0), "Seismic response coefficient (Eqs. 12.8-2…12.8-6)")
    assert "T = 0.5285 s ≤ T_L = 1 s, so the ordinary upper bound S_D1/(T·(R/I_e)) applies — the long-period form does not bite" in note


def test_seismic_asce_cs_s1_floor_branches():
    assert "S_1 = 0.4 < 0.6, so the 0.5·S_1/(R/I_e) floor does not apply" in _note(
        _se(), "Seismic response coefficient (Eqs. 12.8-2…12.8-6)")
    assert "S_1 = 0.7 ≥ 0.6, so the 0.5·S_1/(R/I_e) floor is checked" in _note(
        _se(S1=0.7), "Seismic response coefficient (Eqs. 12.8-2…12.8-6)")


def test_seismic_asce_distribution_k_branches():
    note = _note(_se(), "Vertical distribution of the base shear (§12.8.3)")
    assert "T = 0.5285 s is between 0.5 s and 2.5 s, so k interpolates: k = 1 + (T − 0.5)/2 = 1.014" in note
    out = _se(hn=2.0, storeys=[{"height": 2.0, "load": 5000.0}])
    assert "T = 0.1261 s ≤ 0.5 s, so k = 1.0 (the short-period end of §12.8.3)" in _note(
        out, "Vertical distribution of the base shear (§12.8.3)")


def test_seismic_ec8_period_within_40m_scope():
    note = _note(_se8(), "Fundamental period")
    assert "estimated by the §4.3.3.2.2 formula, whose scope is buildings up to 40 m — H = 12 m is within scope" in note


def test_seismic_ec8_period_supplied_no_scope():
    note = _note(_se8(T1=0.5), "Fundamental period")
    assert "supplied T_1 is used as given — the §4.3.3.2.2 estimate (and its 40 m scope) does not apply" in note


def test_seismic_ec8_period_beyond_40m_scope():
    note = _note(_se8(height=45.0), "Fundamental period")
    assert "H = 45 m EXCEEDS that scope, so confirm T_1 with a modal analysis (see audit finding G3)" in note


def test_seismic_ec8_sd_floor_branches():
    assert "the spectrum value 0.1437 g is above the β·a_g floor of 0.0400 g, so the floor does not bite" in _note(
        _se8(), "Design spectral acceleration S_d(T_1) (§3.2.2.5)")
    assert "the spectrum value 0.0333 g is below the β·a_g floor of 0.0400 g, so the floor governs" in _note(
        _se8(ground_type="A", T1=1.5), "Design spectral acceleration S_d(T_1) (§3.2.2.5)")


def test_seismic_ec8_lambda_branches():
    assert "both conditions hold (T_1 ≤ 2·T_C and 4 storeys > 2), so λ = 0.85" in _note(
        _se8(), "Correction factor λ (§4.3.3.2.2(1)P)")
    assert "λ = 0.85 needs BOTH conditions — here only 2 storeys (≤ 2) fails, so λ = 1.0" in _note(
        _se8(n_storeys=2), "Correction factor λ (§4.3.3.2.2(1)P)")


# ── wind_load ────────────────────────────────────────────────────────────────

def test_wind_asce_kz_floor_branches():
    assert "H = 10 m ≥ z_min = 4.57 m, so the height itself sets z — the z_min floor does not bite" in _note(
        _W.run({"code": "ASCE7", "wind_speed": 40.0, "height": 10.0, "width": 20.0, "exposure": "C"},
               standard_citation="test"),
        "Velocity pressure exposure coefficient")
    assert "H = 3 m < z_min = 4.57 m, so z is floored at z_min = 4.57 m (Table 26.10-1)" in _note(
        _W.run({"code": "ASCE7", "wind_speed": 40.0, "height": 3.0, "width": 20.0, "exposure": "C"},
               standard_citation="test"),
        "Velocity pressure exposure coefficient")


def test_wind_ec_roughness_floor_branches():
    base = {"code": "EC1", "wind_speed": 25.0, "width": 20.0, "terrain": "II", "h_over_d": 1.0}
    assert "H = 10 m ≥ z_min = 2 m, so the height itself sets z — the z_min floor does not bite" in _note(
        _W.run({**base, "height": 10.0}, standard_citation="test"), "Terrain and roughness factors")
    assert "H = 1 m < z_min = 2 m, so z is floored at z_min = 2 m (§4.3.2)" in _note(
        _W.run({**base, "height": 1.0}, standard_citation="test"), "Terrain and roughness factors")


def test_wind_ec_cpe_interpolated_and_clamped():
    base = {"code": "EC1", "wind_speed": 25.0, "height": 10.0, "width": 20.0, "terrain": "II"}
    assert "h/d = 1 is between the tabulated 0.25 and 5.0, so c_pe is interpolated in h/d" in _note(
        _W.run({**base, "h_over_d": 1.0}, standard_citation="test"),
        "External pressures (Table 7.1, c_pe,10)")
    assert "h/d = 0.1 is below the tabulated 0.25, so the 0.25 value is used (clamped" in _note(
        _W.run({**base, "h_over_d": 0.1}, standard_citation="test"),
        "External pressures (Table 7.1, c_pe,10)")
    assert "h/d = 8 is above the tabulated 5.0, so the 5.0 value is used (clamped" in _note(
        _W.run({**base, "h_over_d": 8.0}, standard_citation="test"),
        "External pressures (Table 7.1, c_pe,10)")


# ── steel_bolted_connection ──────────────────────────────────────────────────

_BOLT_BASE = {
    "n_bolts": 4, "n_shear_planes": 1, "d": 20.0, "d0": 22.0, "A_s": 245.0,
    "bolt_grade": "8.8", "f_ub": 800.0, "threads_in_plane": True, "fu": 430.0,
    "plate_fy": 275.0, "t": 12.0, "b": 200.0, "e1": 70.0, "e2": 40.0,
    "p1": 90.0, "bolt_type": "A325",
}


def _bolt(code, **kw):
    base = {**_BOLT_BASE, "code": code}
    base.update(kw)
    return _BOLT.run(base, standard_citation="test")


def test_bolted_ec3_bearing_caps_govern():
    note = _note(_bolt("EC3", member_resistance_kn=579.6), "Bearing resistance per bolt")
    assert "k₁: 2.5 cap = 2.5 governs" in note
    assert "α_b: 1.0 cap = 1 governs" in note


def test_bolted_ec3_bearing_edge_distance_governs_k1():
    # e2 = 30 mm passes the Table 3.3 minimum (1.2·22 = 26.4 mm) and the
    # edge-distance term still governs k1: 2.8·30/22 − 1.7 = 2.118, below
    # the gauge term (1.4·140/22 − 1.7 = 7.209) and the 2.5 cap.
    note = _note(_bolt("EC3", e2=30.0), "Bearing resistance per bolt")
    assert "k₁: edge-distance term 2.8·e₂/d₀ − 1.7 = 2.118 governs" in note


def test_bolted_bs_bearing_term_governs():
    note = _note(_bolt("BS5950", member_resistance_kn=617.8),
                 "Bearing capacity per bolt (BS 5950-1 §6.3.3.3)")
    assert "the bearing term governs: d·t·p_bs = 110.4 kN < 0.5·e·t·p_bs = 193.2 kN" in note


def test_bolted_bs_end_distance_governs():
    note = _note(_bolt("BS5950", e1=20.0), "Bearing capacity per bolt (BS 5950-1 §6.3.3.3)")
    assert "the end-distance (tear-out) term governs: 0.5·e·t·p_bs = 55.2 kN < d·t·p_bs = 110.4 kN" in note


def test_bolted_aisc_bearing_governs():
    note = _note(_bolt("AISC", member_resistance_kn=594.0),
                 "Bearing / tearout strength per bolt (AISC 360 §J3.10)")
    assert "L_c comes from the end distance (e₁ − d₀/2 = 59.0 mm < p₁ − d₀ = 68.0 mm)" in note
    assert "bearing governs: 2.4·d·t·F_u = 247.68 kN < 1.2·L_c·t·F_u = 365.33 kN" in note


def test_bolted_aisc_tearout_governs():
    note = _note(_bolt("AISC", e1=30.0), "Bearing / tearout strength per bolt (AISC 360 §J3.10)")
    assert "tearout governs: 1.2·L_c·t·F_u = 117.65 kN < 2.4·d·t·F_u = 247.68 kN" in note


def test_bolted_ec3_maxima_not_validated_limitation():
    # S17: the Table 3.3 MINIMA are now validated (a joint below them is
    # refused), but the MAXIMA still are not — the limitation says so.
    out = _bolt("EC3")
    assert any("Table 3.3" in lim and "NOT validated" in lim for lim in out["limitations"])
    assert any("maxima" in lim for lim in out["limitations"])


# ── steel_tension ────────────────────────────────────────────────────────────

_TEN_BASE = {"b": 200.0, "t": 12.0, "n_holes": 2, "d0": 22.0, "fy": 275.0, "fu": 430.0}


def _ten(code, **kw):
    base = {**_TEN_BASE, "code": code}
    base.update(kw)
    return _TEN.run(base, standard_citation="test")


def test_tension_ec3_holes_govern():
    note = _note(_ten("EC3"), "Design tension resistance")
    assert note.startswith("The holes govern.")


def test_tension_ec3_gross_governs():
    # One small hole: N_u,Rd exceeds N_pl,Rd, so the gross section governs.
    # (Fixed by audit W6: the old `net_below_gross` check flagged this
    # valid input as an anomaly; the `governing_limit_state` check passes
    # it and the run is ok.)
    out = _ten("EC3", n_holes=1, d0=13.0)
    note = _note(out, "Design tension resistance")
    assert note.startswith("The gross section governs")
    assert out["status"] == "ok"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["governing_limit_state"] is True


def test_tension_bs_ke_cap_branches():
    txt = _text(_ten("BS5950"), "Effective net area (BS 5950-1 cl 3.4.3)")
    assert "K_e·A_n = 2246.4 mm² is below the gross area A = 2400 mm², so the cap does not bite" in txt
    txt = _text(_ten("BS5950", n_holes=1, d0=13.0), "Effective net area (BS 5950-1 cl 3.4.3)")
    assert "capped at the gross area — K_e·A_n = 2692.8 mm² exceeds A = 2400 mm²" in txt


# ── axial_stress / bending_stress / shear_stress / torsion ──────────────────

_AX_BASE = {"load_kn": 120.0, "area_mm2": 600.0, "modulus_gpa": 200.0,
            "length_m": 2.0, "yield_mpa": 275.0}


def test_axial_tension_and_below_yield_stated():
    out = _AX.run(_AX_BASE, standard_citation="test")
    assert "The bar gets 2.0 mm longer under the 120 kN pull." in _note(out, "Extension")
    assert "σ = 200.0 MPa is below the yield strength f_y = 275 MPa, so Hooke's law applies." in _check(
        out, "below_yield")["detail"]


def test_axial_compression_and_over_yield_stated():
    out = _AX.run({**_AX_BASE, "load_kn": -120.0}, standard_citation="test")
    assert "The bar shortens by 2.0 mm under the 120 kN push." in _note(out, "Extension")
    out = _AX.run({**_AX_BASE, "load_kn": 200.0}, standard_citation="test")
    assert "σ = 333.33 MPa reaches or passes the yield strength f_y = 275 MPa — Hooke's law no longer applies." in _check(
        out, "below_yield")["detail"]


def test_bending_sagging_and_hogging_stated():
    base = {"width_mm": 100.0, "depth_mm": 200.0}
    out = _BEND.run({**base, "moment_knm": 20.0}, standard_citation="test")
    assert "Sagging (M ≥ 0): tension at the bottom fibre, compression at the top" in _note(
        out, "Maximum fibre stress")
    out = _BEND.run({**base, "moment_knm": -20.0}, standard_citation="test")
    assert "Hogging (M = -20 kN·m < 0): the fibres reverse — tension at the top, compression at the bottom" in _note(
        out, "Maximum fibre stress")


def test_shear_stress_no_conditional_steps():
    # No branches, caps, floors or min/max terms anywhere in this module:
    # four straight formula steps, verified here so the verdict is pinned.
    out = _SHEAR.run({"shear_kn": 30.0, "width_mm": 100.0, "depth_mm": 200.0},
                     standard_citation="test")
    assert [s["label"] for s in out["steps"]] == [
        "Average shear stress", "Maximum shear stress (rectangle)",
        "Shear stress at the outer fibres", "Check — VQ/Ib at the neutral axis"]
    assert _vals(out)["tau_max"] == 2.25


def test_torsion_no_conditional_steps():
    # No branches, caps, floors or min/max terms anywhere in this module:
    # four straight formula steps, and the elastic-range condition is
    # carried as a statement check (not a branch), verified here.
    out = _TOR.run({"torque_knm": 1.0, "diameter_mm": 50.0, "shear_modulus_gpa": 79.0,
                    "length_m": 1.5}, standard_citation="test")
    assert [s["label"] for s in out["steps"]] == [
        "Polar second moment of area", "Maximum shear stress",
        "Shear stress halfway out", "Angle of twist"]
    assert "τ_max = 40.7 MPa — the elastic torsion formulas apply only while" in _check(
        out, "elastic_range")["detail"]


# ── rc_section ───────────────────────────────────────────────────────────────

_RC_BASE = {"b": 300.0, "h": 500.0, "d": 450.0, "cover": 50.0, "As": 1470.0,
            "As2": 0.0, "Asw": 163.56, "s": 200.0, "fck": 30.0, "fyk": 500.0,
            "N_Ed": 0.0, "M_Ed": 0.0, "V_Ed": 0.0}


def _rcsec(**kw):
    base = {**_RC_BASE, "code": "EC2"}
    base.update(kw)
    return _RCSEC.run(base, standard_citation="test")


def test_rc_section_verdict_branches_stated_in_check():
    # The module adds no steps of its own — its conditional verdict lives
    # in the combined check detail (and summary), and all three branches
    # are stated there.
    assert _check(_rcsec(M_Ed=50.0, V_Ed=50.0), "demands_within_capacity")["detail"] == \
        "governing utilisation 0.202 (moment) ≤ 1"
    assert _check(_rcsec(M_Ed=500.0, V_Ed=50.0), "demands_within_capacity")["detail"] == \
        "governing utilisation 2.020 (moment) > 1 — moment demand exceeds capacity"
    assert _check(_rcsec(), "demands_within_capacity")["detail"] == \
        "no demands given — no utilisation to check against capacity"


# ── load_combinations ────────────────────────────────────────────────────────

_EC0 = {"code": "EC0", "effect_label": "Bending moment at midspan",
        "effect_unit": "kN·m", "imposed_category": "A",
        "cases": [{"name": "Dead load", "type": "dead", "value": 100.0},
                  {"name": "Imposed load", "type": "imposed", "value": 60.0},
                  {"name": "Wind load", "type": "wind", "value": 40.0}]}
_ASCE_LC = {**_EC0, "code": "ASCE7",
            "cases": _EC0["cases"] + [{"name": "Snow load", "type": "snow", "value": 30.0},
                                      {"name": "Seismic load", "type": "seismic", "value": 50.0}]}


def test_load_combinations_asce_max_terms_named():
    out = _LC.run(_ASCE_LC)
    notes = {s["label"]: s.get("note") for s in out["steps"]}
    assert notes["LRFD 2 — 1.2D + 1.6L + 0.5·max(Lr, S, R)"] == "max(Lr, S, R): snow S = 30 governs"
    assert notes["LRFD 3 — 1.2D + 1.6·max(Lr, S, R) + max(L, 0.5W)"] == \
        "max(Lr, S, R): snow S = 30 governs; max(L, 0.5W): imposed L = 60 governs"
    assert notes["ASD 5 — D + max(0.6W, 0.7E)"] == "max(0.6W, 0.7E): 0.7E = 35 governs"


def test_load_combinations_bs_sls_flagged_unverified():
    # Audit W3 — VERDICT (2026-12-05): the 1.0G+0.8Q+0.8W combination is
    # NOT a BS 8110 provision (BS 8110-2 §3.3.1–3.3.3: limit-state SLS
    # uses characteristic values). The note now states the verification
    # instead of the old "confirm §2.4.4/§2.4.5" hedge.
    out = _LC.run({**_EC0, "code": "BS8110"})
    assert "no 1.0G+0.8Q+0.8W combination exists in BS 8110" in _note(
        out, "SLS characteristic — unfactored (BS 8110-1 §2.4.5)")
    assert "the all-1.0 combination stands" in _note(
        out, "SLS characteristic — unfactored (BS 8110-1 §2.4.5)")


def test_load_combinations_ec0_governing_named():
    out = _LC.run(_EC0)
    gov = next(r for r in out["results"] if r["key"] == "governing_uls")
    assert gov["value"] == 261.0
    assert "imposed leading, γG = 1.35 — largest value among the evaluated combinations" in gov["label"]


# ── frame_2d ─────────────────────────────────────────────────────────────────

_RECT = {"E": 200.0, "A": 0.08, "I": 0.0010667}


def _frame(members, joints, udls):
    return _FR.run(FrameInput.model_validate(
        {"joints": joints, "members": members, "member_udls": udls}))


def _ssb(**member_kw):
    joints = [{"name": "A", "x": 0, "y": 0, "support": "pin"},
              {"name": "B", "x": 6, "y": 0, "support": "roller"}]
    members = [{"start": "A", "end": "B", **_RECT, **member_kw}]
    return _frame(members, joints, [{"member": ["A", "B"], "w_start": -10, "direction": "Fy"}])


def test_frame_determinate_branch_stated():
    note = _note(_ssb(), "Frame idealisation")
    assert "3m + r − 3j = 0, so the frame is statically determinate" in note


def test_frame_indeterminate_branch_stated():
    joints = [{"name": "A", "x": 0, "y": 0, "support": "fixed"},
              {"name": "B", "x": 0, "y": 3, "support": "free"},
              {"name": "C", "x": 6, "y": 3, "support": "free"},
              {"name": "D", "x": 6, "y": 0, "support": "fixed"}]
    sec = {"E": 200.0, "A": 0.08, "I": 1e-3}
    members = [{"start": "A", "end": "B", **sec}, {"start": "B", "end": "C", **sec},
               {"start": "C", "end": "D", **sec}]
    out = _frame(members, joints, [{"member": ["B", "C"], "w_start": -10, "direction": "Fy"}])
    assert "3m + r − 3j = 3 > 0, so the frame is indeterminate to the 3rd degree" in _note(
        out, "Frame idealisation")


def test_frame_shear_modulus_default_vs_supplied():
    assert "G = 76.9231 GPa is the default G = E/2(1+ν) with ν = 0.3, not a supplied value." in _note(
        _ssb(), "Section A–B")
    assert "G = 79 GPa was supplied." in _note(_ssb(G=79.0), "Section A–B")


# ── truss ────────────────────────────────────────────────────────────────────

_TRUSS = {
    "method": "both", "section_member": ["D", "E"],
    "joints": [{"name": "A", "x": 0.0, "y": 0.0, "support": "pin"},
               {"name": "B", "x": 4.0, "y": 0.0},
               {"name": "C", "x": 8.0, "y": 0.0, "support": "roller"},
               {"name": "D", "x": 0.0, "y": 3.0},
               {"name": "E", "x": 4.0, "y": 3.0}],
    "members": [{"start": "A", "end": "B"}, {"start": "B", "end": "C"},
                {"start": "A", "end": "D"}, {"start": "D", "end": "E"},
                {"start": "B", "end": "E"}, {"start": "D", "end": "B"},
                {"start": "E", "end": "C"}],
    "loads": [{"joint": "E", "fx": 0.0, "fy": -9.0}],
    "length_unit": "m", "force_unit": "kN",
}


def test_truss_zero_force_member_named():
    out = _TR.run(_TRUSS, standard_citation="test")
    assert "F ≈ 0 in: AB." in _text(out, "Zero-force members")


def test_truss_no_zero_force_members_stated():
    tri = {"method": "joints",
           "joints": [{"name": "A", "x": 0.0, "y": 0.0, "support": "pin"},
                      {"name": "B", "x": 4.0, "y": 0.0, "support": "roller"},
                      {"name": "C", "x": 2.0, "y": 3.0}],
           "members": [{"start": "A", "end": "B"}, {"start": "A", "end": "C"},
                       {"start": "B", "end": "C"}],
           "loads": [{"joint": "C", "fx": 0.0, "fy": -10.0}],
           "length_unit": "m", "force_unit": "kN"}
    out = _TR.run(tri, standard_citation="test")
    assert out["status"] == "ok"
    assert "No zero-force members in this load case — every member carries axial force." in _text(
        out, "Zero-force members")


# ── goldens (numbers must not move) ──────────────────────────────────────────

def test_golden_steel_beam_bs():
    vals = _vals(_sb())
    assert vals["M_Rd"] == 404.5
    assert vals["M_b_Rd"] == 167.3
    assert vals["V_Rd"] == 635.9
    assert vals["utilisation"] == 0.807


def test_golden_seismic_asce_and_ec8():
    assert _vals(_se())["V_base"] == 458.3
    assert _vals(_se8())["F_b"] == 599.3


def test_golden_wind_asce_and_ec():
    out = _W.run({"code": "ASCE7", "wind_speed": 40.0, "height": 10.0, "width": 20.0,
                  "exposure": "C"}, standard_citation="test")
    assert _vals(out)["F_wind"] == 244.5
    out = _W.run({"code": "EC1", "wind_speed": 25.0, "height": 10.0, "width": 20.0,
                  "terrain": "II", "h_over_d": 1.0}, standard_citation="test")
    assert _vals(out)["F_wind"] == 330.79


def test_golden_bolted_ec3_and_tension_ec3():
    assert _vals(_bolt("EC3", member_resistance_kn=579.6))["F_Rd"] == 376.3
    assert _vals(_ten("EC3"))["N_t_Rd"] == 579.6


def test_golden_truss_and_frame():
    vals = _vals(_TR.run(_TRUSS, standard_citation="test"))
    assert vals["F_AB"] == 0.0
    assert vals["F_BC"] == 6.0
    out = _ssb()
    assert next(r["value"] for r in out["results"] if r["key"] == "M_max") == 45.0


def test_golden_load_combinations_ec0():
    assert _vals(_LC.run(_EC0))["governing_uls"] == 261.0


def test_golden_rc_section_flexure():
    assert _vals(_rcsec(M_Ed=50.0, V_Ed=50.0))["flex_M_Rd"] == 247.561


def test_golden_axial_bending_torsion():
    assert _vals(_AX.run(_AX_BASE, standard_citation="test"))["sigma"] == 200.0
    assert _vals(_BEND.run({"moment_knm": 20.0, "width_mm": 100.0, "depth_mm": 200.0},
                            standard_citation="test"))["sigma_max_bend"] == 30.0
    assert _vals(_TOR.run({"torque_knm": 1.0, "diameter_mm": 50.0, "shear_modulus_gpa": 79.0,
                           "length_m": 1.5}, standard_citation="test"))["tau_max"] == 40.7
