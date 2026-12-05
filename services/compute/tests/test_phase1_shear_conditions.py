"""Phase 1 stated-conditions, shear second pass.

Every shear/punching condition the engine applies must be stated in the step
text with the numbers compared and the branch taken — whether the condition
bites or not. These tests assert the wording on both sides of each branch,
and that the numbers themselves did not move (goldens live in the module
tests; here the headline values are re-asserted only where the branch is
exercised).

Text only: no test here asserts a new number, only that the step says what
the engine did.

Deliberately NOT covered here: rc_slab_ddm — its ACI shear/punching steps
label Table 22.5.5.1(c) / "the most conservative of Table 22.6.5.2" while
implementing different rows (audit S4/S5). Those numbers belong to the audit
fix batch; the step text was left untouched so the audit findings are not
papered over.
"""
from __future__ import annotations

from omniciv_compute.core import registry


def _run(key, inputs, citation="BS 8110-1:1997, §3.4.5"):
    module = registry.get(key)
    assert module is not None, f"{key} should be registered"
    return module.run(inputs, standard_citation=citation)


def _step(out, label_start):
    return next(s for s in out["steps"] if s["label"].startswith(label_start))


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


BEAM_EC2 = {"code": "EC2", "b": 300.0, "d": 450.0, "fck": 30.0, "fyk": 500.0}
BEAM_BS = {"code": "BS8110", "b": 300.0, "d": 450.0, "fck": 30.0, "fyk": 460.0}
BEAM_ACI = {"code": "ACI", "b": 300.0, "d": 450.0, "fck": 25.0, "fyk": 420.0}
SLAB = {"support": "simply_supported", "L": 4000.0, "w_Ed": 12.0, "d": 185.0, "h": 210.0}
PAD = {"N_Ed": 1200.0, "q_allow": 150.0, "bc": 400.0, "d": 550.0, "h": 650.0}


# ── rc_beam_shear, EC2 capacity ─────────────────────────────────────────────

def test_ec2_capacity_links_govern_says_so():
    out = _run("struct.rc_beam_shear",
               {**BEAM_EC2, "solve_for": "capacity", "Asw": 157.0, "s": 200.0, "Asl": 1470.0})
    assert out["status"] == "ok"
    assert _vals(out)["V_Rd"] == 345.60
    s = _step(out, "Shear resistance")
    assert "links (V_Rd,s) governs" in s["substituted"]
    assert "the links govern, and the concrete strut has spare capacity" in s["substituted"]


def test_ec2_capacity_crushing_governs_says_so():
    # Links provided beyond what the strut can carry — the engine still
    # reports V_Rd = V_Rd,max and flags web_not_crushed as failed.
    out = _run("struct.rc_beam_shear",
               {**BEAM_EC2, "solve_for": "capacity", "Asw": 314.0, "s": 200.0, "Asl": 1470.0})
    assert out["status"] == "anomaly"
    assert _vals(out)["V_Rd"] == 376.04
    s = _step(out, "Shear resistance")
    assert "web crushing (V_Rd,max) governs" in s["substituted"]
    assert "the links could carry more, but the concrete strut cannot" in s["substituted"]


# ── rc_beam_shear, EC2 V_Rd,c ───────────────────────────────────────────────

def test_ec2_vrdc_calculated_stands_says_so():
    out = _run("struct.rc_beam_shear",
               {**BEAM_EC2, "solve_for": "capacity", "Asw": 157.0, "s": 200.0, "Asl": 1470.0})
    s = _step(out, "Concrete-alone shear resistance")
    assert "k = 1.667 — below the cap of 2.0, so the cap does not bite" in s["substituted"]
    assert "ρ_l = 0.0109 — below the cap of 0.02, so the cap does not bite" in s["substituted"]
    assert "no axial load, so σ_cp = 0" in s["substituted"]
    assert "calculated v_Rd,c = 0.6393 MPa ≥ v_min + 0.15σ_cp = 0.4125 MPa" in s["substituted"]
    assert "the calculated value stands — the minimum does not govern" in s["substituted"]


def test_ec2_vrdc_minimum_governs_says_so():
    out = _run("struct.rc_beam_shear",
               {**BEAM_EC2, "solve_for": "capacity", "Asw": 157.0, "s": 200.0, "Asl": 200.0})
    s = _step(out, "Concrete-alone shear resistance")
    assert "calculated v_Rd,c = 0.3288 MPa < v_min + 0.15σ_cp = 0.4125 MPa" in s["substituted"]
    assert "so the minimum governs" in s["substituted"]


def test_ec2_vrdc_k_cap_bites_says_so():
    out = _run("struct.rc_beam_shear",
               {**BEAM_EC2, "solve_for": "capacity", "b": 300.0, "d": 100.0,
                "Asw": 157.0, "s": 200.0, "Asl": 400.0})
    s = _step(out, "Concrete-alone shear resistance")
    assert "k = 1+√(200/100) = 2.414 — above the cap of 2.0, so 2.000 is used" in s["substituted"]


def test_ec2_vrdc_not_evaluated_without_asl_says_so():
    out = _run("struct.rc_beam_shear",
               {**BEAM_EC2, "solve_for": "capacity", "Asw": 157.0, "s": 200.0})
    s = _step(out, "Concrete-alone shear resistance — not evaluated")
    assert "the longitudinal steel A_sl was not supplied" in s["substituted"]
    assert s["value"] == 0.0


# ── rc_beam_shear, EC2 design ───────────────────────────────────────────────

def test_ec2_design_flattest_strut_says_so():
    out = _run("struct.rc_beam_shear", {**BEAM_EC2, "solve_for": "links", "V_Ed": 100.0})
    s = _step(out, "Strut angle")
    assert "V_Ed = 100 ≤ 376.1 kN → use the flattest strut θ = 21.8°" in s["substituted"]
    assert "no steepening is needed" in s["substituted"]


def test_ec2_design_steepened_strut_says_so():
    out = _run("struct.rc_beam_shear", {**BEAM_EC2, "solve_for": "links", "V_Ed": 500.0})
    assert _vals(out)["theta"] == 33.24
    s = _step(out, "Strut angle (steepened")
    assert "V_Ed = 500 kN > V_Rd,max = 376.1 kN at the flattest strut, so θ steepens" in s["substituted"]


def test_ec2_design_minimum_governs_says_so():
    out = _run("struct.rc_beam_shear", {**BEAM_EC2, "solve_for": "links", "V_Ed": 50.0})
    s = _step(out, "Required link intensity")
    assert "→ 0.2629 (minimum ρ_w,min governs)" in s["substituted"]


def test_ec2_design_designed_governs_says_so():
    out = _run("struct.rc_beam_shear", {**BEAM_EC2, "solve_for": "links", "V_Ed": 500.0})
    s = _step(out, "Required link intensity")
    assert "1.8611 > (A_sw/s)_min = 0.2629 mm²/mm, so the designed links govern" in s["substituted"]
    assert "the minimum does not bite" in s["substituted"]


# ── rc_beam_shear, BS 8110 ──────────────────────────────────────────────────

def test_bs_fyv_cap_bites_and_does_not_say_so():
    capped = _run("struct.rc_beam_shear",
                  {**BEAM_BS, "solve_for": "links", "V_Ed": 100.0, "fyk": 500.0, "Asl": 1470.0})
    s = _step(capped, "Design link strength")
    assert "f_yv = 460 MPa  (capped from f_y = 500 MPa — §3.4.5.1)" in s["substituted"]
    uncapped = _run("struct.rc_beam_shear",
                    {**BEAM_BS, "solve_for": "links", "V_Ed": 100.0, "fck": 6.0,
                     "fyk": 460.0, "Asl": 1470.0})
    s = _step(uncapped, "Design link strength")
    assert "f_y = 460 MPa ≤ 460, so the cap does not bite — f_yv = f_y stands" in s["substituted"]


def test_bs_vmax_which_term_governs_says_so():
    ceiling = _run("struct.rc_beam_shear",
                   {**BEAM_BS, "solve_for": "links", "V_Ed": 100.0, "Asl": 1470.0})
    s = _step(ceiling, "Design link strength")
    assert "v_max = min(0.8·30, 5) = 5.00 N/mm² — 0.8·f_cu = 24.00 > 5, so the 5 N/mm² ceiling governs" in s["substituted"]
    concrete = _run("struct.rc_beam_shear",
                    {**BEAM_BS, "solve_for": "links", "V_Ed": 100.0, "fck": 6.0, "Asl": 1470.0})
    s = _step(concrete, "Design link strength")
    assert "v_max = min(0.8·6, 5) = 4.80 N/mm² — 0.8·f_cu = 4.80 ≤ 5, so the concrete term governs" in s["substituted"]


def test_bs_vc_conditions_say_so():
    # rho cap bites, depth floor bites, f_cu taken as 40.
    out = _run("struct.rc_beam_shear",
               {**BEAM_BS, "solve_for": "capacity", "Asw": 157.0, "s": 200.0,
                "fck": 45.0, "Asl": 5000.0})
    s = _step(out, "Design concrete shear stress")
    assert "100A_s/(b_v d) = 3.704 — above the Table 3.8 cap of 3, so 3.000 is used" in s["substituted"]
    assert "(400/d)^(1/4) = 0.971 — below the floor of 1 (the links provide ≥ 0.4 N/mm²), so 1 is used" in s["substituted"]
    assert "f_cu = 45 — above 40, so 40 is used for Table 3.8" in s["substituted"]
    # no cap, no floor bite, no enhancement.
    out = _run("struct.rc_beam_shear",
               {**BEAM_BS, "solve_for": "capacity", "Asw": 50.0, "s": 500.0,
                "fck": 25.0, "Asl": 1470.0})
    s = _step(out, "Design concrete shear stress")
    assert "100A_s/(b_v d) = 1.089 — below the cap of 3, so the cap does not bite" in s["substituted"]
    assert "(400/d)^(1/4) = 0.971 — above the floor of 0.67, so the floor does not bite" in s["substituted"]
    assert "f_cu = 25 ≤ 25, so no enhancement — the factor is 1.0" in s["substituted"]


def test_bs_capacity_which_branch_governs_says_so():
    links = _run("struct.rc_beam_shear",
                 {**BEAM_BS, "solve_for": "capacity", "Asw": 50.0, "s": 500.0,
                  "fck": 25.0, "Asl": 1470.0})
    s = _step(links, "Shear resistance")
    assert "the concrete + links govern — the web-crushing limit does not bite" in s["substituted"]
    crush = _run("struct.rc_beam_shear",
                 {**BEAM_BS, "solve_for": "capacity", "b": 250.0, "d": 400.0,
                  "Asw": 314.0, "s": 100.0, "fck": 30.0, "Asl": 2500.0})
    assert _vals(crush)["V_Rd"] == 500.0
    s = _step(crush, "Shear resistance")
    assert "web-crushing limit governs" in s["substituted"]


# ── rc_beam_shear, ACI ──────────────────────────────────────────────────────

def test_aci_vs_cap_both_sides_say_so():
    capped = _run("struct.rc_beam_shear",
                  {**BEAM_ACI, "solve_for": "capacity", "Asw": 400.0, "s": 100.0})
    s = _step(capped, "Stirrup shear contribution")
    assert "V_s = (400·420·450)/100 = 756.00 kN → capped at 445.50 kN" in s["substituted"]
    free = _run("struct.rc_beam_shear",
                {**BEAM_ACI, "solve_for": "capacity", "Asw": 157.0, "s": 200.0})
    s = _step(free, "Stirrup shear contribution")
    assert "V_s = 148.37 ≤ 0.66√f'_c·b_w·d = 445.50 kN, so the cap does not bite" in s["substituted"]


def test_aci_minimum_stirrups_which_term_governs_says_so():
    first = _run("struct.rc_beam_shear", {**BEAM_ACI, "solve_for": "links", "V_Ed": 300.0, "fck": 50.0})
    s = _step(first, "Minimum stirrups")
    assert "0.062√f'_c/f_yt·b_w = 0.3131 vs 0.35/f_yt·b_w = 0.2500 mm²/mm — the first term governs" in s["substituted"]
    second = _run("struct.rc_beam_shear", {**BEAM_ACI, "solve_for": "links", "V_Ed": 300.0})
    s = _step(second, "Minimum stirrups")
    assert "0.062√f'_c/f_yt·b_w = 0.2214 vs 0.35/f_yt·b_w = 0.2500 mm²/mm — the second term governs" in s["substituted"]


def test_aci_design_minimum_vs_designed_says_so():
    minimum = _run("struct.rc_beam_shear", {**BEAM_ACI, "solve_for": "links", "V_Ed": 50.0})
    s = _step(minimum, "Required stirrup intensity")
    assert "→ 0.2500 (minimum governs)" in s["substituted"]
    designed = _run("struct.rc_beam_shear", {**BEAM_ACI, "solve_for": "links", "V_Ed": 300.0})
    s = _step(designed, "Required stirrup intensity")
    assert "1.5093 > (A_v/s)_min = 0.2500 mm²/mm, so the designed stirrups govern" in s["substituted"]
    assert "the minimum does not bite" in s["substituted"]


def test_aci_design_vs_upper_limit_says_so():
    within = _run("struct.rc_beam_shear",
                  {**BEAM_ACI, "solve_for": "links", "V_Ed": 400.0, "fck": 30.0, "fyk": 500.0})
    s = _step(within, "Required nominal and stirrup shear")
    assert "V_s = 407.63 ≤ 0.66√f'_c·b_w·d = 488.02 kN, so the upper limit does not bite" in s["substituted"]
    too_small = _run("struct.rc_beam_shear",
                     {**BEAM_ACI, "solve_for": "links", "V_Ed": 800.0, "fck": 30.0, "fyk": 500.0})
    assert too_small["status"] == "anomaly"
    assert any("exceeds 0.66√f'_c·b_w·d" in lim for lim in too_small["limitations"])


# ── rc_slab, one-way shear ──────────────────────────────────────────────────

def test_slab_ec2_oneway_both_vmin_sides_say_so():
    minimum = _run("struct.rc_slab", {**SLAB, "code": "EC2", "fck": 30.0, "fyk": 500.0})
    s = _step(minimum, "One-way (beam) shear")
    assert "k = 1+√(200/185) = 2.040 — above the cap of 2.0, so 2.000 is used" in s["substituted"]
    assert "calculated v_Rd,c = 0.4129 MPa < v_min = 0.5422 MPa, so the minimum governs" in s["substituted"]
    stands = _run("struct.rc_slab",
                  {**SLAB, "code": "EC2", "solve_for": "check", "fck": 30.0, "fyk": 500.0,
                   "d": 500.0, "h": 550.0, "As_prov": 5000.0})
    s = _step(stands, "One-way (beam) shear")
    assert "calculated v_Rd,c = 0.6087 MPa ≥ v_min = 0.3998 MPa, so the calculated value stands" in s["substituted"]
    assert "the minimum does not govern" in s["substituted"]


def test_slab_bs_oneway_vc_conditions_say_so():
    out = _run("struct.rc_slab", {**SLAB, "fck": 30.0, "fyk": 460.0})
    assert _vals(out)["V_Rd"] == 85.8
    s = _step(out, "One-way (beam) shear")
    assert "100A_s/(b_v d) = 0.185 — below the cap of 3, so the cap does not bite" in s["substituted"]
    assert "(400/d)^(1/4) = 1.213 — above the floor of 0.67, so the floor does not bite" in s["substituted"]
    assert "(f_cu/25)^(1/3) = 1.063 — f_cu above 25, so the enhancement applies" in s["substituted"]


def test_slab_aci_oneway_lambda_s_and_cap_say_so():
    capped = _run("struct.rc_slab", {**SLAB, "code": "ACI", "fck": 30.0, "fyk": 420.0})
    s = _step(capped, "One-way (beam) shear")
    assert "λ_s = 1.000 — at its 1.0 cap, so the size effect does not reduce v_c" in s["substituted"]
    assert "v_c = 0.66λ_sλρ_w^(1/3)√f'_c = 0.4587 MPa — below the 0.42√f'_c cap of 2.3004 MPa" in s["substituted"]
    low = _run("struct.rc_slab",
               {**SLAB, "code": "ACI", "fck": 30.0, "fyk": 420.0, "d": 500.0, "h": 550.0})
    s = _step(low, "One-way (beam) shear")
    assert "λ_s = 0.821 — below 1.0, so the size effect reduces v_c" in s["substituted"]


# ── rc_slab, punching ───────────────────────────────────────────────────────

def test_slab_aci_punching_which_expression_governs_says_so():
    first = _run("struct.rc_slab",
                 {**SLAB, "code": "ACI", "fck": 30.0, "fyk": 420.0,
                  "N_Ed": 800.0, "bc": 400.0, "hc": 400.0})
    s = _step(first, "Punching shear (ACI")
    assert "v_c = min(1.807, 2.793, 2.347)·1.000 = 1.8075 MPa (the 0.33√f'_c expression governs)" in s["substituted"]
    second = _run("struct.rc_slab",
                  {**SLAB, "code": "ACI", "fck": 30.0, "fyk": 420.0,
                   "N_Ed": 800.0, "bc": 300.0, "hc": 900.0})
    s = _step(second, "Punching shear (ACI")
    assert "v_c = min(1.807, 1.552, 1.981)·1.000 = 1.5519 MPa (the 0.17(1+2/β) expression governs)" in s["substituted"]
    third = _run("struct.rc_slab",
                 {**SLAB, "code": "ACI", "fck": 30.0, "fyk": 420.0, "d": 150.0, "h": 180.0,
                  "N_Ed": 800.0, "bc": 800.0, "hc": 800.0})
    s = _step(third, "Punching shear (ACI")
    assert "v_c = min(1.807, 2.793, 1.627)·1.000 = 1.6270 MPa (the 0.083(2+α_s d/b_o) expression governs)" in s["substituted"]


def test_slab_ec2_punching_k_cap_and_vmin_say_so():
    out = _run("struct.rc_slab",
               {**SLAB, "code": "EC2", "fck": 30.0, "fyk": 500.0,
                "N_Ed": 800.0, "bc": 400.0, "hc": 400.0})
    s = _step(out, "Punching shear (EC2")
    assert "k = 1+√(200/185) = 2.040 — above the cap of 2.0, so 2.000 is used" in s["substituted"]
    assert "ρ_l = √(ρ_main·ρ_trans) = 0.0008 — below the 0.02 cap in both directions" in s["substituted"]
    assert "calculated v_Rd,c = 0.3158 MPa < v_min = 0.5422 MPa, so the minimum governs" in s["substituted"]


def test_slab_face_outcome_both_sides_say_so():
    ok_ec2 = _run("struct.rc_slab",
                  {**SLAB, "code": "EC2", "fck": 30.0, "fyk": 500.0,
                   "N_Ed": 800.0, "bc": 400.0, "hc": 400.0})
    s = _step(ok_ec2, "Shear at the column face (EC2")
    assert "3.108 MPa vs v_Rd,max = 0.5·0.528·17.00 = 4.488 MPa" in s["substituted"]
    assert "v_Ed,0 ≤ v_Rd,max, so the column face is adequate" in s["substituted"]
    fail_ec2 = _run("struct.rc_slab",
                    {**SLAB, "code": "EC2", "fck": 30.0, "fyk": 500.0,
                     "N_Ed": 3000.0, "bc": 300.0, "hc": 300.0})
    s = _step(fail_ec2, "Shear at the column face (EC2")
    assert "15.541 MPa vs v_Rd,max = 0.5·0.528·17.00 = 4.488 MPa" in s["substituted"]
    assert "v_Ed,0 exceeds v_Rd,max, so the face check fails" in s["substituted"]
    ok_bs = _run("struct.rc_slab",
                 {**SLAB, "fck": 30.0, "fyk": 460.0, "N_Ed": 800.0, "bc": 400.0, "hc": 400.0})
    s = _step(ok_bs, "Shear at the column face (BS")
    assert "2.703 MPa vs min(0.8√30, 5) = 4.382 MPa — 0.8√f_cu = 4.382 ≤ 5, so the concrete term governs" in s["substituted"]
    assert "v₀ ≤ the limit, so the column face is adequate" in s["substituted"]
    fail_bs = _run("struct.rc_slab",
                   {**SLAB, "fck": 30.0, "fyk": 460.0, "N_Ed": 3000.0, "bc": 300.0, "hc": 300.0})
    s = _step(fail_bs, "Shear at the column face (BS")
    assert "v₀ exceeds the limit, so the face check fails" in s["substituted"]


# ── rc_slab_two_way ─────────────────────────────────────────────────────────

def test_twoway_beta_v_governing_source_says_so():
    cont = _run("struct.rc_slab_two_way",
                {"edge_condition": "interior", "lx": 4000.0, "ly": 5000.0,
                 "w_Ed": 12.0, "d": 185.0, "h": 210.0, "fcu": 30.0, "fy": 460.0})
    s = _step(cont, "Shear (BS 8110-1 Table 3.15")
    assert "β_vx = 0.40 (the continuous edge value governs)" in s["substituted"]
    assert "β_vy = 0.33 (the continuous edge value governs)" in s["substituted"]
    assert "governing: x (short span)" in s["substituted"]
    disc = _run("struct.rc_slab_two_way",
                {"edge_condition": "four_edges_discontinuous", "lx": 4000.0, "ly": 5000.0,
                 "w_Ed": 12.0, "d": 185.0, "h": 210.0, "fcu": 30.0, "fy": 460.0})
    s = _step(disc, "Shear (BS 8110-1 Table 3.15")
    assert "β_vx = 0.40 (the discontinuous edge value governs)" in s["substituted"]
    assert "β_vy = 0.33 (the discontinuous edge value governs)" in s["substituted"]
    mixed = _run("struct.rc_slab_two_way",
                 {"edge_condition": "two_long_edges_discontinuous", "lx": 4000.0, "ly": 5000.0,
                  "w_Ed": 12.0, "d": 185.0, "h": 210.0, "fcu": 30.0, "fy": 460.0})
    s = _step(mixed, "Shear (BS 8110-1 Table 3.15")
    assert "β_vx = 0.34 (the discontinuous edge value governs)" in s["substituted"]
    assert "β_vy = 0.40 (the continuous edge value governs)" in s["substituted"]


def test_twoway_vc_conditions_say_so():
    out = _run("struct.rc_slab_two_way",
               {"edge_condition": "interior", "lx": 4000.0, "ly": 5000.0,
                "w_Ed": 12.0, "d": 185.0, "h": 210.0, "fcu": 30.0, "fy": 460.0})
    s = _step(out, "Shear (BS 8110-1 Table 3.15")
    assert "x-direction: 100A_s/(b_v d) = 0.148 — below the cap of 3, so the cap does not bite" in s["substituted"]
    assert "(400/d)^(1/4) = 1.213 — above the floor of 0.67, so the floor does not bite" in s["substituted"]


# ── pad_footing ─────────────────────────────────────────────────────────────

def test_pad_oneway_governing_and_conditions_say_so():
    out = _run("struct.pad_footing", {**PAD, "fck": 30.0, "fyk": 460.0})
    assert _vals(out)["B_prov"] == 2850.0
    s = _step(out, "One-way (beam) shear")
    assert "governing: B-direction (highest utilisation)" in s["substituted"]
    assert "100A_s/(b_v d) = 0.154 — below the cap of 3, so the cap does not bite" in s["substituted"]
    ec2 = _run("struct.pad_footing", {**PAD, "code": "EC2", "fck": 30.0, "fyk": 500.0})
    s = _step(ec2, "One-way (beam) shear")
    assert "calculated v_Rd,c = 0.3180 MPa < v_min = 0.3891 MPa, so the minimum governs" in s["substituted"]
    stands = _run("struct.pad_footing",
                  {"code": "EC2", "solve_for": "check", "N_Ed": 1200.0, "q_allow": 150.0,
                   "B": 2850.0, "L": 2850.0, "bc": 400.0, "d": 550.0, "h": 650.0,
                   "fck": 30.0, "fyk": 500.0, "As_prov": 20000.0, "As_prov_L": 20000.0})
    s = _step(stands, "One-way (beam) shear")
    assert "calculated v_Rd,c = 0.6483 MPa ≥ v_min = 0.3891 MPa, so the calculated value stands" in s["substituted"]


def test_pad_aci_punching_governs_says_so():
    out = _run("struct.pad_footing",
               {"code": "ACI", "N_Ed": 1200.0, "q_allow": 150.0, "bc": 300.0, "hc": 900.0,
                "d": 550.0, "h": 650.0, "fck": 30.0, "fyk": 420.0})
    s = _step(out, "Punching shear (ACI")
    assert "v_c = min(1.807, 1.552, 3.083) = 1.5519 MPa (the 0.17(1+2/β) expression governs)" in s["substituted"]


def test_footing_aci_oneway_lambda_s_is_one_by_rule_says_so():
    # ACI §13.2.6.2: λ_s = 1.0 for footings — the one-way step states the rule,
    # not just the number.
    out = _run("struct.pad_footing",
               {"code": "ACI", "N_Ed": 1200.0, "q_allow": 150.0, "bc": 400.0,
                "d": 550.0, "h": 650.0, "fck": 30.0, "fyk": 420.0})
    s = _step(out, "One-way (beam) shear")
    assert "λ_s = 1.0 for footings, ACI §13.2.6.2, so the size effect does not reduce v_c" in s["substituted"]


def test_pad_bs_face_fail_says_so():
    out = _run("struct.pad_footing",
               {"solve_for": "check", "N_Ed": 4000.0, "q_allow": 150.0,
                "B": 2850.0, "L": 2850.0, "bc": 300.0, "d": 550.0, "h": 650.0,
                "fck": 30.0, "fyk": 460.0, "As_prov": 20000.0})
    assert out["status"] == "anomaly"
    s = _step(out, "Shear at the column face (BS")
    assert "6.061 MPa vs min(0.8√30, 5) = 4.382 MPa" in s["substituted"]
    assert "v₀ exceeds the limit, so the face check fails" in s["substituted"]


# ── strip_footing / raft_foundation / combined_footing ──────────────────────

def test_strip_oneway_conditions_say_so():
    ec2 = _run("struct.strip_footing",
               {"code": "EC2", "N_Ed": 180.0, "q_allow": 150.0, "t": 300.0,
                "d": 350.0, "h": 450.0, "fck": 30.0, "fyk": 500.0})
    s = _step(ec2, "One-way (beam) shear")
    assert "k = 1.756 — below the cap of 2.0, so the cap does not bite" in s["substituted"]
    assert "calculated v_Rd,c = 0.3484 MPa < v_min = 0.4461 MPa, so the minimum governs" in s["substituted"]
    bs = _run("struct.strip_footing",
              {"N_Ed": 180.0, "q_allow": 150.0, "t": 300.0,
               "d": 350.0, "h": 450.0, "fck": 30.0, "fyk": 460.0})
    s = _step(bs, "One-way (beam) shear")
    assert "100A_s/(b_v d) = 0.167 — below the cap of 3, so the cap does not bite" in s["substituted"]
    assert "(400/d)^(1/4) = 1.034 — above the floor of 0.67, so the floor does not bite" in s["substituted"]


def test_raft_oneway_and_face_say_so():
    out = _run("struct.raft_foundation",
               {"code": "EC2", "N_total": 6000.0, "q_allow": 150.0, "N_col": 1200.0,
                "bc": 400.0, "edge_B": 1500.0, "edge_L": 1500.0,
                "d": 600.0, "h": 700.0, "fck": 30.0, "fyk": 500.0})
    s = _step(out, "One-way (beam) shear")
    assert "governing: B-direction (highest utilisation)" in s["substituted"]
    assert "calculated v_Rd,c = 0.3129 MPa < v_min = 0.3798 MPa, so the minimum governs" in s["substituted"]
    s = _step(out, "Shear at the column face (EC2")
    assert "1.438 MPa vs v_Rd,max = 0.5·0.528·17.00 = 4.488 MPa" in s["substituted"]
    assert "v_Ed,0 ≤ v_Rd,max, so the column face is adequate" in s["substituted"]
    aci = _run("struct.raft_foundation",
               {"code": "ACI", "N_total": 6000.0, "q_allow": 150.0, "N_col": 1200.0,
                "bc": 300.0, "hc": 900.0, "edge_B": 1500.0, "edge_L": 1500.0,
                "d": 600.0, "h": 700.0, "fck": 30.0, "fyk": 420.0})
    s = _step(aci, "Punching shear (ACI")
    assert "v_c = min(1.807, 1.552, 3.182) = 1.5519 MPa (the 0.17(1+2/β) expression governs)" in s["substituted"]


def test_combined_oneway_governing_section_and_face_say_so():
    out = _run("struct.combined_footing",
               {"N1": 900.0, "N2": 1200.0, "s": 3000.0, "bc1": 400.0,
                "q_allow": 150.0, "d": 550.0, "h": 650.0, "fck": 30.0, "fyk": 460.0})
    s = _step(out, "One-way (beam) shear")
    assert "governing: x = 2611 mm (highest utilisation)" in s["substituted"]
    assert "100A_s/(b_v d) = 0.154 — below the cap of 3, so the cap does not bite" in s["substituted"]
    s = _step(out, "Shear at the column face (BS")
    assert "governing: column 2 — v₀ = 1.364 ≤ the limit, so the column face is adequate" in s["substituted"]
    ec2 = _run("struct.combined_footing",
               {"code": "EC2", "N1": 900.0, "N2": 1200.0, "s": 3000.0, "bc1": 400.0,
                "q_allow": 150.0, "d": 550.0, "h": 650.0, "fck": 30.0, "fyk": 500.0})
    s = _step(ec2, "Shear at the column face (EC2")
    assert "governing: column 2 — v_Ed,0 = 1.568 ≤ v_Rd,max, so the column face is adequate" in s["substituted"]
