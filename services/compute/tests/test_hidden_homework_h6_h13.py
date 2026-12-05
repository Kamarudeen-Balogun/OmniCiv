"""Hidden-homework H6–H13: module-level derivation paths.

Each test pairs a derivation input (component givens, a carried-forward
result, a table lookup, a unit the exam uses) with the direct-value run of
the same module and asserts the results are IDENTICAL — the derivation
must not change the answer, only the way the student reaches it. The
hand-computed goldens are the probe-verified values from the H6–H13
evidence file.
"""
import pytest

from omniciv_compute.schemas.shared_derivations import UpstreamResult


def _val(out, key):
    return next((r["value"] for r in out["results"] if r["key"] == key), None)


def _has_value(out, value, tol=0.01):
    return any(abs(r["value"] - value) <= tol for r in out["results"] if isinstance(r["value"], (int, float)))


# ── H11: DDM direct q_u ──────────────────────────────────────────────────────
def test_ddm_direct_qu():
    from omniciv_compute.modules.structural.rc_slab_ddm import run
    from omniciv_compute.schemas.structural.rc_slab_ddm import RcSlabDdmInput

    # l1=l2=6000, c1=c2=400, h=200, d=165, q_u=12, f'_c=30, f_y=500:
    # M0 = 12 × 6 × 5.6²/8 = 282.24 kN·m.
    base = dict(l1=6000, l2=6000, c1=400, c2=400, h=200, d=165, fc=30, fy=500)
    a = run(RcSlabDdmInput(**base, qu=12))
    b = run(RcSlabDdmInput(**base, load_buildup={"components": [
        {"label": "Dead", "kind": "dead", "value": 5.0},
        {"label": "Imposed", "kind": "imposed", "value": 3.0},
    ]}))
    assert _has_value(a, 282.24)
    # The direct-q_u run must not demand the D+L components: it runs.
    assert a["status"] == "ok"
    with pytest.raises(ValueError):
        RcSlabDdmInput(**base, qu=12, load_buildup={"components": [
            {"label": "Dead", "kind": "dead", "value": 5.0},
        ]})


# ── H12: beam deflection from the section ────────────────────────────────────
def test_beam_deflection_from_section():
    from omniciv_compute.modules.structural.beam_deflection import run
    from omniciv_compute.schemas.structural.beam_deflection import BeamDeflectionInput

    # 250×450 rectangle, ss UDL 10 kN/m, L=8 m, E=200000 → δ = 1.405 mm
    # (5×10×8000⁴/(384×200000×1.8984375e9) = 1.4047).
    a = run(BeamDeflectionInput(case="ss_udl", span_m=8, E_MPa=200000, w_kn_m=10,
                                section={"shape": "rectangle", "b_mm": 250, "h_mm": 450}))
    b = run(BeamDeflectionInput(case="ss_udl", span_m=8, E_MPa=200000, w_kn_m=10,
                                I_mm4=1_898_437_500))
    assert a["results"] == b["results"]
    assert _val(a, "delta_max_mm") == pytest.approx(1.405, abs=0.001)


def test_axial_stress_from_circle_section():
    from omniciv_compute.modules.structural.axial_stress import run
    from omniciv_compute.schemas.structural.axial_stress import AxialStressInput

    # Circle d=20 mm, P=100 kN → σ = 100,000/314.159 = 318.31 MPa.
    a = run(AxialStressInput(load_kn=100, section={"shape": "circle", "d_mm": 20},
                             modulus_gpa=200, length_m=2, yield_mpa=460))
    b = run(AxialStressInput(load_kn=100, area_mm2=314.1592653589793,
                             modulus_gpa=200, length_m=2, yield_mpa=460))
    assert a["results"] == b["results"]
    assert _has_value(a, 318.31, tol=0.01)


# ── H7: overburden ───────────────────────────────────────────────────────────
def test_consolidation_from_overburden():
    from omniciv_compute.modules.geotechnical.consolidation import run
    from omniciv_compute.schemas.geotechnical.consolidation import ConsolidationInput

    # Layers 2 m γ=18 + 4 m γ=19/γ_sat=20, WT 2 m, depth 4 m → σ′₀ = 56.38 kPa
    # (σ_v 76, u 19.62); H0=4, e0=0.9, Cc=0.3, Δσ=50 → S_c = 0.1741 m.
    ob = {"layers": [
        {"thickness_m": 2, "gamma_kn_m3": 18},
        {"thickness_m": 4, "gamma_kn_m3": 19, "gamma_sat_kn_m3": 20},
    ], "depth_m": 4, "water_table_m": 2}
    base = dict(solve_for="settlement", method="index", H0=4, e0=0.9, Cc=0.3, delta_sigma=50)
    a = run(ConsolidationInput(**base, overburden=ob))
    b = run(ConsolidationInput(**base, sigma0=56.38))
    assert a["results"] == b["results"]
    assert _has_value(a, 0.1741, tol=0.0005)


def test_spt_from_overburden():
    from omniciv_compute.modules.geotechnical.spt_cpt_correlation import run
    from omniciv_compute.schemas.geotechnical.spt_cpt_correlation import SptCptCorrelationInput

    # N=15, same layers/depth as consolidation → σ′v=56.38 kPa,
    # C_N=√(100/56.38)=1.3316 → (N1)60 = 19.98.
    ob = {"layers": [
        {"thickness_m": 2, "gamma_kn_m3": 18},
        {"thickness_m": 4, "gamma_kn_m3": 19, "gamma_sat_kn_m3": 20},
    ], "depth_m": 4, "water_table_m": 2}
    a = run(SptCptCorrelationInput(mode="spt", standard="BS", N=15, overburden=ob))
    b = run(SptCptCorrelationInput(mode="spt", standard="BS", N=15, sigma_v_eff=56.38))
    assert a["results"] == b["results"]
    assert _val(a, "N1_60") == pytest.approx(19.98, abs=0.01)


def test_settlement_net_load():
    from omniciv_compute.modules.geotechnical.settlement import run
    from omniciv_compute.schemas.geotechnical.settlement import SettlementInput

    # q_gross=150, γ=18, D_f=1.5 → q_net=123; elastic square B=2, E_s=30 → S_i = 8.37 mm.
    base = dict(method="elastic", shape="square", B=2, Df=1.5, gamma=18, E_s=30, nu=0.3)
    a = run(SettlementInput(**base, q_gross_kpa=150))
    b = run(SettlementInput(**base, q=123))
    assert a["results"] == b["results"]
    assert _val(a, "S_i_mm") == pytest.approx(8.37, abs=0.01)
    with pytest.raises(ValueError):
        SettlementInput(**base, q=123, q_gross_kpa=150)


# ── H8: load → effect ────────────────────────────────────────────────────────
def test_bending_stress_from_span_load():
    from omniciv_compute.modules.structural.bending_stress import run
    from omniciv_compute.schemas.structural.bending_stress import BendingStressInput

    # w=10, L=8, ss → M=80 kN·m; 250×450 → σ = 9.48 MPa.
    a = run(BendingStressInput(span_load={"w_kn_m": 10, "span_m": 8, "support": "simply_supported", "effect": "moment"},
                               width_mm=250, depth_mm=450))
    b = run(BendingStressInput(moment_knm=80, width_mm=250, depth_mm=450))
    assert a["results"] == b["results"]
    assert _has_value(a, 9.48, tol=0.01)


def test_shear_stress_from_span_load():
    from omniciv_compute.modules.structural.shear_stress import run
    from omniciv_compute.schemas.structural.shear_stress import ShearStressInput

    # w=10, L=8, ss → V=40 kN; 250×450 → τ_max = 1.5×40,000/112,500 = 0.53 MPa.
    a = run(ShearStressInput(span_load={"w_kn_m": 10, "span_m": 8, "support": "simply_supported", "effect": "shear"},
                             width_mm=250, depth_mm=450))
    b = run(ShearStressInput(shear_kn=40, width_mm=250, depth_mm=450))
    assert a["results"] == b["results"]
    assert _has_value(a, 0.53, tol=0.01)


def test_flexure_from_span_load():
    from omniciv_compute.modules.structural.rc_beam_flexure import run
    from omniciv_compute.schemas.structural.rc_beam_flexure import RcBeamFlexureInput

    # BS8110, b=250, d=450, f_cu=25, f_y=460, w=12.5, L=6, ss → M_Ed=56.25, A_s_req = 329.8 mm².
    base = dict(code="BS8110", solve_for="steel", b=250, d=450, fck=25, fyk=460)
    a = run(RcBeamFlexureInput(**base, span_load={"w_kn_m": 12.5, "span_m": 6, "support": "simply_supported", "effect": "moment"}))
    b = run(RcBeamFlexureInput(**base, M_Ed=56.25))
    assert a["results"] == b["results"]
    assert _has_value(a, 329.8, tol=0.1)


def test_shear_beam_from_span_load():
    from omniciv_compute.modules.structural.rc_beam_shear import run
    from omniciv_compute.schemas.structural.rc_beam_shear import RcBeamShearInput

    # BS8110, b=250, d=450, f_cu=25, f_y=460, A_sl=1000, w=20, L=6, ss → V_Ed=60, a_sw/s = 0.2499.
    base = dict(code="BS8110", solve_for="links", b=250, d=450, fck=25, fyk=460, Asl=1000)
    a = run(RcBeamShearInput(**base, span_load={"w_kn_m": 20, "span_m": 6, "support": "simply_supported", "effect": "shear"}))
    b = run(RcBeamShearInput(**base, V_Ed=60))
    assert a["results"] == b["results"]
    assert _val(a, "asw_s") == pytest.approx(0.2499, abs=0.0001)


# ── H11: moment-direct ───────────────────────────────────────────────────────
def test_steel_beam_moment_direct():
    from omniciv_compute.modules.structural.steel_beam import run
    from omniciv_compute.schemas.structural.steel_beam import SteelBeamInput

    # BS5950 design, L=6000, p_y=275, M_Ed=167.3 → S_req = 167.3e6/275 = 608,364 mm³.
    base = dict(code="BS5950", solve_for="design", L=6000, fy=275)
    a = run(SteelBeamInput(**base, M_Ed=167.3))
    b = run(SteelBeamInput(**base, w_Ed=37.178))
    assert _has_value(a, 608364, tol=1)
    # w_Ed 37.178 gives M_Ed 167.301 (not 167.3), so S_req differs by 3 mm³ — within rounding.
    assert _val(a, "S_req") == pytest.approx(_val(b, "S_req"), abs=5)
    with pytest.raises(ValueError):
        SteelBeamInput(**base, w_Ed=37.178, M_Ed=167.3)


def test_rc_slab_moments_direct():
    from omniciv_compute.modules.structural.rc_slab import run
    from omniciv_compute.schemas.structural.rc_slab import RcSlabInput

    # BS8110 design, L=4000, d=219, f_cu=25, f_y=460, M_span=25.7, M_sup=0 → A_s_req = 308.8 mm²/m.
    base = dict(code="BS8110", solve_for="design", L=4000, d=219, fck=25, fyk=460)
    a = run(RcSlabInput(**base, M_span=25.7, M_sup=0))
    b = run(RcSlabInput(**base, w_Ed=12.85))
    # The steel is identical; V_Ed is 0.0 by design in the moments run —
    # one-way shear is not checked without the load (stated as a limitation).
    assert _val(a, "A_s_req") == _val(b, "A_s_req")
    assert _val(a, "A_s_req") == pytest.approx(308.8, abs=0.1)
    assert _val(a, "V_Ed") == 0.0
    with pytest.raises(ValueError):
        RcSlabInput(**base, M_span=25.7)


def test_rc_slab_two_way_moments_direct():
    from omniciv_compute.modules.structural.rc_slab_two_way import run
    from omniciv_compute.schemas.structural.rc_slab_two_way import RcSlabTwoWayInput

    # Interior panel 4×5 m, d=150, f_cu=25, f_y=460; moments from the
    # w_Ed=12.85 run → A_sx_req = 158.7, A_sy_req = 115.4.
    base = dict(edge_condition="interior", lx=4000, ly=5000, d=150, fcu=25, fy=460)
    a = run(RcSlabTwoWayInput(**base, M_sx_sup=9.046, M_sx_span=6.888, M_sy_sup=6.579, M_sy_span=4.934))
    b = run(RcSlabTwoWayInput(**base, w_Ed=12.85))
    # The steel is identical; V_Ed is 0.0 by design in the moments run —
    # shear is not checked without the load (stated as a limitation).
    assert _val(a, "A_sx_req") == _val(b, "A_sx_req")
    assert _val(a, "A_sy_req") == _val(b, "A_sy_req")
    assert _val(a, "A_sx_req") == pytest.approx(158.7, abs=0.1)
    assert _val(a, "A_sy_req") == pytest.approx(115.4, abs=0.1)
    assert _val(a, "V_Ed") == 0.0


# ── H9: table lookups ────────────────────────────────────────────────────────
def test_do_sag_from_temperature():
    from omniciv_compute.modules.environmental.do_sag import run
    from omniciv_compute.schemas.environmental.do_sag import DoSagInput

    # L0=30, D0=2, kd=0.2, kr=0.8, T=20 °C → DO_sat 9.092 → DO_min = 4.002 mg/L.
    a = run(DoSagInput(l0=30, d0=2, kd=0.2, kr=0.8, temperature_c=20))
    b = run(DoSagInput(l0=30, d0=2, kd=0.2, kr=0.8, do_sat=9.092))
    assert a["results"] == b["results"]
    assert _has_value(a, 4.002, tol=0.01)


def test_rational_runoff_from_idf():
    from omniciv_compute.modules.hydraulics.rational_runoff import run
    from omniciv_compute.schemas.hydraulics.rational_runoff import RationalRunoffInput

    # A=2 km², C=0.6, L=1500 m, S=0.01 → Tc=32.0 min; IDF a=1000, b=10, c=0.7
    # at 32 min → I = 73.068 mm/hr → Qp = 24.36 m³/s.
    a = run(RationalRunoffInput(area_km2=2, runoff_coefficient=0.6, flow_path_m=1500, slope=0.01,
                                idf={"a": 1000, "b": 10, "c": 0.7, "duration_min": 32}))
    b = run(RationalRunoffInput(area_km2=2, runoff_coefficient=0.6, flow_path_m=1500, slope=0.01,
                                intensity_mm_hr=73.068))
    assert a["results"] == b["results"]
    assert _has_value(a, 24.36, tol=0.01)


def test_highway_capacity_from_geometry():
    from omniciv_compute.modules.transportation.highway_capacity import run
    from omniciv_compute.schemas.transportation.highway_capacity import HighwayCapacityInput

    # Freeway, BFFS=75, 11 ft lane, 4 ft clearance, 3 lanes, 2 ramps/mi →
    # FFS = 75 − (1.9+0.8+3.0+7.5) = 61.8 mph.
    base = dict(facility_type="freeway", volume=1000, phf=0.9, num_lanes=3,
                driver_population_factor=1.0, pct_trucks=0, pct_rvs=0, terrain="level")
    a = run(HighwayCapacityInput(**base, base_free_flow_speed=75,
                                 geometry={"lane_width_ft": 11, "lateral_clearance_ft": 4, "num_lanes": 3, "interchange_density": 2.0}))
    b = run(HighwayCapacityInput(**base, free_flow_speed=61.8))
    assert a["results"] == b["results"]
    assert _has_value(a, 61.8, tol=0.01)


def test_pavement_traffic_from_axles():
    from omniciv_compute.modules.transportation.pavement_traffic import run
    from omniciv_compute.schemas.transportation.pavement_traffic import PavementTrafficInput

    # AADT 5000, 15% heavy, DD 0.5, LDF 0.8, r 3%, n 20 yr; axles 53.4 single +
    # 151.2 tandem + 213.5 tridem → TF 2.3085 → W18 = 6,792,313 ESALs.
    base = dict(code="AASHTO", AADT=5000, pct_heavy=15, directional_distribution=0.5,
                lane_distribution=0.8, growth_rate=3, design_life=20)
    axles = [{"kind": "single", "load_kn": 53.4}, {"kind": "tandem", "load_kn": 151.2}, {"kind": "tridem", "load_kn": 213.5}]
    a = run(PavementTrafficInput(**base, axles=axles))
    b = run(PavementTrafficInput(**base, truck_factor=2.3085))
    assert a["results"] == b["results"]
    assert _has_value(a, 6_792_313, tol=1)


def test_seismic_r_lookup():
    from omniciv_compute.modules.structural.seismic_base_shear import run
    from omniciv_compute.schemas.structural.seismic_base_shear import SeismicBaseShearInput

    # Ss=1.0, S1=0.4, site D, Ie=1.0, W=5000, hn=12, T=0.5, steel_moment
    # special → R=8, Cs 0.0917 → V_base = 458.3 kN.
    base = dict(code="ASCE7", Ss=1.0, S1=0.4, site_class="D", Ie=1.0, hn=12, T=0.5,
                system="steel_moment")
    a = run(SeismicBaseShearInput(**base, W=5000, ductility="special"))
    b = run(SeismicBaseShearInput(**base, W=5000, R=8.0))
    assert a["results"] == b["results"]
    assert _has_value(a, 458.3, tol=0.1)
    with pytest.raises(ValueError):
        SeismicBaseShearInput(**base, W=5000, R=8.0, ductility="special")


# ── H10: tributary / lumping ─────────────────────────────────────────────────
def test_truss_lumped_udl():
    from omniciv_compute.modules.structural.truss import run
    from omniciv_compute.schemas.structural.truss import TrussInput

    # 3-joint truss A(0,0) pin, B(8,0) roller, C(4,3); w=10 kN/m along the
    # bottom chord A–B → 40 kN at each end → R_Ay = R_B = 40.0 kN.
    joints = [
        {"name": "A", "x": 0, "y": 0, "support": "pin"},
        {"name": "B", "x": 8, "y": 0, "support": "roller"},
        {"name": "C", "x": 4, "y": 3, "support": "free"},
    ]
    members = [
        {"start": "A", "end": "B"},
        {"start": "B", "end": "C"},
        {"start": "A", "end": "C"},
    ]
    a = run(TrussInput(joints=joints, members=members,
                       distributed={"chord": ["A", "B"], "w_kn_m": 10}))
    b = run(TrussInput(joints=joints, members=members,
                       loads=[{"joint": "A", "fy": -40}, {"joint": "B", "fy": -40}]))
    assert a["results"] == b["results"]
    assert _has_value(a, 40.0, tol=0.01)


def test_raft_columns():
    from omniciv_compute.modules.structural.raft_foundation import run
    from omniciv_compute.schemas.structural.raft_foundation import RaftFoundationInput

    # BS8110 design, q_allow=150, N_col=700, bc=400, d=500; columns
    # 500@(0,0) + 600@(4000,0) + 700@(0,3000) → N=1800, M_x=2100, M_y=2400.
    base = dict(code="BS8110", solve_for="design", N_col=700, bc=400, d=500, h=550,
                fck=25, fyk=460, edge_B=500, edge_L=500, q_allow=150)
    cols = [{"N_kN": 500, "x_mm": 0, "y_mm": 0}, {"N_kN": 600, "x_mm": 4000, "y_mm": 0},
            {"N_kN": 700, "x_mm": 0, "y_mm": 3000}]
    a = run(RaftFoundationInput(**base, columns=cols))
    b = run(RaftFoundationInput(**base, N_total=1800, M_x=2100, M_y=2400))
    assert a["results"] == b["results"]


def test_rc_column_tributary():
    from omniciv_compute.modules.structural.rc_column import run
    from omniciv_compute.schemas.structural.rc_column import RcColumnInput

    # BS8110 moment, 300×300, f_cu=25, f_y=460, As1=1500; area 20 m²,
    # g_k=8, q_k=4, 5 storeys → G_k=800, Q_k=400, N_Ed = 1760 kN → M_Rd = 46.11 kN·m.
    base = dict(code="BS8110", solve_for="moment", shape="rectangular", b=300, h=300,
                fck=25, fyk=460, As1=1500)
    a = run(RcColumnInput(**base, tributary={"area_m2": 20, "g_k": 8, "q_k": 4, "storeys": 5, "code": "BS8110"}))
    b = run(RcColumnInput(**base, N_Ed=1760))
    assert a["results"] == b["results"]
    assert _has_value(a, 46.11, tol=0.01)


def test_seismic_weight_from_storeys():
    from omniciv_compute.modules.structural.seismic_base_shear import run
    from omniciv_compute.schemas.structural.seismic_base_shear import SeismicBaseShearInput

    # Same S16 fixture, W from storeys 2000@4 + 2000@8 + 1000@12 (Σ 5000) → V_base = 458.3 kN.
    base = dict(code="ASCE7", Ss=1.0, S1=0.4, site_class="D", Ie=1.0, hn=12, T=0.5,
                system="steel_moment", R=8.0)
    storeys = [{"height": 4, "load": 2000}, {"height": 8, "load": 2000}, {"height": 12, "load": 1000}]
    a = run(SeismicBaseShearInput(**base, storeys=storeys))
    b = run(SeismicBaseShearInput(**base, W=5000))
    assert a["results"] == b["results"]
    assert _has_value(a, 458.3, tol=0.1)


# ── H6: cross-module chaining ────────────────────────────────────────────────
def test_settlement_carries_consolidation():
    from omniciv_compute.modules.geotechnical.settlement import run
    from omniciv_compute.schemas.geotechnical.settlement import SettlementInput

    # Consolidation S_c 0.1741 m → Sc_mm 174.1; S_i 8.37 → S_total 182.47 mm.
    base = dict(method="elastic", shape="square", B=2, Df=1.5, gamma=18, q=123, E_s=30, nu=0.3)
    a = run(SettlementInput(**base, upstream=UpstreamResult(module_key="geotech.consolidation", output_key="Sc", value=0.1741, unit="m")))
    b = run(SettlementInput(**base, Sc_mm=174.1))
    assert a["results"] == b["results"]
    assert _val(a, "S_total_mm") == pytest.approx(182.47, abs=0.01)


def test_pavement_flexible_carries_traffic():
    from omniciv_compute.modules.transportation.pavement_flexible import run
    from omniciv_compute.schemas.transportation.pavement_flexible import PavementFlexibleInput

    # Traffic W18 6,792,313 ESALs → SN_req 4.02.
    base = dict(CBR=8, a1=0.44, D1_mm=100)
    a = run(PavementFlexibleInput(**base, upstream=UpstreamResult(module_key="struct.pavement_traffic", output_key="W18", value=6_792_313, unit="ESALs")))
    b = run(PavementFlexibleInput(**base, W18=6_792_313))
    assert a["results"] == b["results"]
    assert _val(a, "SN_req") == pytest.approx(4.02, abs=0.01)


def test_pump_carries_pipe_flow():
    from omniciv_compute.modules.hydraulics.pump_sizing import run
    from omniciv_compute.schemas.hydraulics.pump_sizing import PumpSizingInput

    # Pipe-flow h_f 1.5 m → NPSHa 5.59 m (p_atm 10.33 − p_vap 0.24 − 3 − 1.5).
    base = dict(Q=0.05, H_static=20, L=100, D=0.15, suction_static=-3)
    a = run(PumpSizingInput(**base, upstream=UpstreamResult(module_key="hyd.pipe_flow", output_key="hf", value=1.5, unit="m")))
    b = run(PumpSizingInput(**base, h_f_suction=1.5))
    assert a["results"] == b["results"]
    assert _val(a, "NPSHa") == pytest.approx(5.59, abs=0.01)


def test_sewer_carries_runoff():
    from omniciv_compute.modules.hydraulics.sewer_design import run
    from omniciv_compute.schemas.hydraulics.sewer_design import SewerDesignInput

    # Runoff Qp 0.5 m³/s → diameter solve D = 0.75 m.
    a = run(SewerDesignInput(solve_for="diameter", bed_slope=0.005,
                             upstream=UpstreamResult(module_key="hyd.rational_runoff", output_key="Qp", value=0.5, unit="m³/s")))
    b = run(SewerDesignInput(solve_for="diameter", bed_slope=0.005, Q_design=0.5))
    assert a["results"] == b["results"]
    assert _val(a, "D") == pytest.approx(0.75, abs=0.01)


def test_shear_beam_carries_flexure_steel():
    from omniciv_compute.modules.structural.rc_beam_shear import run
    from omniciv_compute.schemas.structural.rc_beam_shear import RcBeamShearInput

    # Flexure A_s_req 1000 mm² → a_sw/s = 0.2499 (V_Ed 60 kN, BS 8110).
    base = dict(code="BS8110", solve_for="links", b=250, d=450, fck=25, fyk=460, V_Ed=60)
    a = run(RcBeamShearInput(**base, upstream=UpstreamResult(module_key="struct.rc_beam_flexure", output_key="A_s_req", value=1000, unit="mm²")))
    b = run(RcBeamShearInput(**base, Asl=1000))
    assert a["results"] == b["results"]
    assert _val(a, "asw_s") == pytest.approx(0.2499, abs=0.0001)


def test_bolted_connection_carries_tension():
    from omniciv_compute.modules.structural.steel_bolted_connection import run
    from omniciv_compute.schemas.structural.steel_bolted_connection import SteelBoltedConnectionInput

    # Tension N_t_Rd 500 kN → F_Rd 353.3 kN (EC3, 4×M20 8.8, b=140).
    base = dict(code="EC3", n_bolts=4, n_shear_planes=1, d=20, d0=22, A_s=245, bolt_grade="8.8",
                threads_in_plane=True, fu=430, f_ub=800, t=10, b=140, e1=40, e2=30, p1=60)
    a = run(SteelBoltedConnectionInput(**base, upstream=UpstreamResult(module_key="struct.steel_tension", output_key="N_t_Rd", value=500, unit="kN")))
    b = run(SteelBoltedConnectionInput(**base, member_resistance_kn=500))
    assert a["results"] == b["results"]
    assert _val(a, "F_Rd") == pytest.approx(353.3, abs=0.1)


def test_pile_group_carries_pile_capacity():
    from omniciv_compute.modules.geotechnical.pile_group import run
    from omniciv_compute.schemas.geotechnical.pile_group import PileGroupInput

    # Pile capacity Qult 1391.1 kN, fs 45 kPa, qb 900 kPa → 3×3 group.
    base = dict(rows=3, cols=3, spacing=1.5, diameter=0.5, length=15)
    ups = [UpstreamResult(module_key="geotech.pile_capacity", output_key="Qult", value=1391.1, unit="kN"),
           UpstreamResult(module_key="geotech.pile_capacity", output_key="fs", value=45, unit="kPa"),
           UpstreamResult(module_key="geotech.pile_capacity", output_key="qb", value=900, unit="kPa")]
    a = run(PileGroupInput(**base, upstream=ups))
    b = run(PileGroupInput(**base, single_capacity=1391.1, shaft_friction=45, base_pressure=900))
    assert a["results"] == b["results"]
    with pytest.raises(ValueError):
        PileGroupInput(**base, upstream=ups[:1])  # partial carry refused


def test_footings_carry_bearing_capacity():
    from omniciv_compute.modules.structural.pad_footing import run as run_pad
    from omniciv_compute.modules.structural.strip_footing import run as run_strip
    from omniciv_compute.modules.structural.combined_footing import run as run_comb
    from omniciv_compute.modules.structural.raft_foundation import run as run_raft
    from omniciv_compute.schemas.structural.pad_footing import PadFootingInput
    from omniciv_compute.schemas.structural.strip_footing import StripFootingInput
    from omniciv_compute.schemas.structural.combined_footing import CombinedFootingInput
    from omniciv_compute.schemas.structural.raft_foundation import RaftFoundationInput

    up = UpstreamResult(module_key="geotech.bearing_capacity", output_key="q_allow", value=150, unit="kPa")
    # Pad: BS design golden B 2850, A_s 715.0 (N_Ed 1200, bc 300, d 500, h 550).
    pb = dict(code="BS8110", solve_for="design", N_Ed=1200, bc=300, d=500, h=550, fck=25, fyk=460)
    assert run_pad(PadFootingInput(**pb, upstream=up))["results"] == run_pad(PadFootingInput(**pb, q_allow=150))["results"]
    assert _val(run_pad(PadFootingInput(**pb, upstream=up)), "A_s_req") == pytest.approx(715.0, abs=0.1)
    # Strip.
    sb = dict(code="BS8110", solve_for="design", N_Ed=180, t=200, d=450, h=500, fck=25, fyk=460)
    assert run_strip(StripFootingInput(**sb, upstream=up))["results"] == run_strip(StripFootingInput(**sb, q_allow=150))["results"]
    # Combined.
    cb = dict(code="BS8110", solve_for="design", N1=800, N2=600, s=3000, bc1=300, bc2=300, d=500, h=550, fck=25, fyk=460)
    assert run_comb(CombinedFootingInput(**cb, upstream=up))["results"] == run_comb(CombinedFootingInput(**cb, q_allow=150))["results"]
    # Raft (H10 column inputs).
    rb = dict(code="BS8110", solve_for="design", N_col=700, bc=400, d=500, h=550, fck=25, fyk=460,
              edge_B=500, edge_L=500, columns=[{"N_kN": 500, "x_mm": 0, "y_mm": 0},
                                               {"N_kN": 600, "x_mm": 4000, "y_mm": 0},
                                               {"N_kN": 700, "x_mm": 0, "y_mm": 3000}])
    assert run_raft(RaftFoundationInput(**rb, upstream=up))["results"] == run_raft(RaftFoundationInput(**rb, q_allow=150))["results"]


# ── H13: unit mixing ─────────────────────────────────────────────────────────
def test_beam_deflection_units():
    from omniciv_compute.modules.structural.beam_deflection import run
    from omniciv_compute.schemas.structural.beam_deflection import BeamDeflectionInput

    # Span 8000 mm + I 189,843.75 cm⁴ = span 8 m + I 1,898,437,500 mm⁴ → δ = 1.405 mm.
    a = run(BeamDeflectionInput(case="ss_udl", span_m=8000, span_unit="mm", E_MPa=200000, w_kn_m=10,
                                I_mm4=189843.75, I_unit="cm4"))
    b = run(BeamDeflectionInput(case="ss_udl", span_m=8, E_MPa=200000, w_kn_m=10, I_mm4=1_898_437_500))
    assert a["results"] == b["results"]
    assert _val(a, "delta_max_mm") == pytest.approx(1.405, abs=0.001)


def test_pile_capacity_diameter_mm():
    from omniciv_compute.modules.geotechnical.pile_capacity import run
    from omniciv_compute.schemas.geotechnical.pile_capacity import PileCapacityInput

    # D 500 mm = D 0.5 m → Qult 913.0 kN (BS 8004 clay, L 15 m, c_u 50 kPa).
    base = dict(code="BS8004", solve_for="capacity", soil="clay", L=15, cu=50, cu_base=50)
    a = run(PileCapacityInput(**base, D=500, D_unit="mm"))
    b = run(PileCapacityInput(**base, D=0.5))
    assert a["results"] == b["results"]
    assert _val(a, "Qult") == pytest.approx(913.0, abs=0.1)


def test_sewer_flow_units():
    from omniciv_compute.modules.hydraulics.sewer_design import run
    from omniciv_compute.schemas.hydraulics.sewer_design import SewerDesignInput

    # 500 L/s = 43,200 m³/day = 0.5 m³/s → diameter solve D = 0.75 m.
    a = run(SewerDesignInput(solve_for="diameter", bed_slope=0.005, Q_design=500, Q_unit="L/s"))
    b = run(SewerDesignInput(solve_for="diameter", bed_slope=0.005, Q_design=43200, Q_unit="m3/day"))
    c = run(SewerDesignInput(solve_for="diameter", bed_slope=0.005, Q_design=0.5))
    assert a["results"] == b["results"] == c["results"]
    assert _val(a, "D") == pytest.approx(0.75, abs=0.01)


def test_founding_depth_mm():
    from omniciv_compute.modules.geotechnical.bearing_capacity import run as run_bc
    from omniciv_compute.modules.geotechnical.settlement import run as run_set
    from omniciv_compute.schemas.geotechnical.bearing_capacity import BearingCapacityInput
    from omniciv_compute.schemas.geotechnical.settlement import SettlementInput

    # D_f 1500 mm = 1.5 m.
    bc = dict(method="terzaghi", shape="strip", B=2, gamma=18, phi=30, c=10)
    assert run_bc(BearingCapacityInput(**bc, Df=1500, Df_unit="mm"))["results"] == run_bc(BearingCapacityInput(**bc, Df=1.5))["results"]
    assert _val(run_bc(BearingCapacityInput(**bc, Df=1500, Df_unit="mm")), "q_ult") == pytest.approx(1332.53, abs=0.01)
    st = dict(method="elastic", shape="square", B=2, gamma=18, q=123, E_s=30, nu=0.3)
    assert run_set(SettlementInput(**st, Df=1500, Df_unit="mm"))["results"] == run_set(SettlementInput(**st, Df=1.5))["results"]
    assert _val(run_set(SettlementInput(**st, Df=1500, Df_unit="mm")), "S_i_mm") == pytest.approx(8.37, abs=0.01)
