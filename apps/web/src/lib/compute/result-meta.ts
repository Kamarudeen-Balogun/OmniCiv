/**
 * Display metadata for engine result keys — shared by the compute runner, the
 * persistence-summary helper, and any UI that shows a result by its raw key.
 *
 * Client-safe: pure data + formatters, no `server-only`, no DB or Node imports.
 * The engine supplies a symbol on each result and we prefer it; this table is
 * the human label (and a fallback symbol) so nothing renders as a bare key.
 */

export const RESULT_META: Record<string, { symbol?: string; label: string }> = {
  // geotech.triaxial (CU with pore pressure → effective + total envelopes)
  phi_prime: { symbol: "φ′", label: "Effective friction angle" },
  c_prime: { symbol: "c′", label: "Effective cohesion" },
  phi_cu: { symbol: "φ_cu", label: "Total (CU) friction angle" },
  c_cu: { symbol: "c_cu", label: "Total (CU) cohesion" },
  // struct.beam_simply_supported (any beam — determinate or indeterminate;
  // reactions, SFD, BMD, and the deflected shape when EI is given)
  R_A: { symbol: "R_A", label: "Left reaction" },
  R_B: { symbol: "R_B", label: "Right reaction" },
  R_C: { symbol: "R_C", label: "Reaction at C" },
  R_D: { symbol: "R_D", label: "Reaction at D" },
  R_E: { symbol: "R_E", label: "Reaction at E" },
  R_F: { symbol: "R_F", label: "Reaction at F" },
  M_fix: { symbol: "M_fix", label: "Fixing moment (at the wall)" },
  M_max: { symbol: "M_max", label: "Max bending moment" },
  M_hog: { symbol: "M_hog", label: "Max hogging moment" },
  M_sag: { symbol: "M_sag", label: "Max sagging moment" },
  V_max: { symbol: "V_max", label: "Max shear force" },
  delta_max: { symbol: "δ_max", label: "Maximum deflection" },
  // general.bar_bending_schedule (schedule totals)
  total_weight_kg: { symbol: "W_{tot}", label: "Total weight (net)" },
  total_weight_with_waste_kg: { symbol: "W_{waste}", label: "Total weight with wastage" },
  total_length_m: { symbol: "L_{tot}", label: "Total bar length" },
  total_bars: { symbol: "n_{tot}", label: "Total number of bars" },
  marks_count: { symbol: "n_{marks}", label: "Number of marks" },
  // mat.concrete_mix_design (proportions per m³)
  f_cr: { symbol: "f_{cr}", label: "Target mean strength" },
  cement_kg_m3: { symbol: "C", label: "Cement content" },
  water_kg_m3: { symbol: "W", label: "Mixing water" },
  fine_kg_m3: { symbol: "M_{fine}", label: "Fine aggregate" },
  coarse_kg_m3: { symbol: "M_{coarse}", label: "Coarse aggregate" },
  total_mass_kg_m3: { symbol: "M_{tot}", label: "Total mass per m³" },
  wc_ratio: { symbol: "w/c", label: "Water–cement ratio" },
  // general.earthwork_volumes (cut/fill by rule)
  cut_end_area_m3: { symbol: "V_{cut,EA}", label: "Cut volume, average end area" },
  fill_end_area_m3: { symbol: "V_{fill,EA}", label: "Fill volume, average end area" },
  net_end_area_m3: { symbol: "V_{net,EA}", label: "Net volume, average end area" },
  cut_prismoidal_m3: { symbol: "V_{cut,P}", label: "Cut volume, prismoidal" },
  fill_prismoidal_m3: { symbol: "V_{fill,P}", label: "Fill volume, prismoidal" },
  net_prismoidal_m3: { symbol: "V_{net,P}", label: "Net volume, prismoidal" },
  // struct.beam_deflection (closed-form deflection)
  delta_max_mm: { symbol: "\\delta_{max}", label: "Maximum downward deflection" },
  delta_at_load_mm: { symbol: "\\delta_{load}", label: "Deflection at the load" },
  x_max_m: { symbol: "x_{max}", label: "Position of maximum deflection" },
  span_deflection_ratio: { symbol: "L/\\delta", label: "Span/deflection ratio" },
  delta_allow_mm: { symbol: "\\delta_{allow}", label: "Allowable deflection" },
  // geotech.atterberg
  LL: { symbol: "w_L", label: "Liquid limit" },
  PL: { symbol: "w_P", label: "Plastic limit" },
  PI: { symbol: "I_P", label: "Plasticity index" },
  LI: { symbol: "I_L", label: "Liquidity index" },
  // geotech.compaction
  MDD: { symbol: "ρ_d,max", label: "Maximum dry density" },
  OMC: { symbol: "w_opt", label: "Optimum moisture content" },
  S_opt: { symbol: "S_opt", label: "Degree of saturation at OMC" },
  // geotech.particle_size
  D10: { symbol: "D₁₀", label: "Effective size" },
  D30: { symbol: "D₃₀", label: "Thirty-percent size" },
  D60: { symbol: "D₆₀", label: "Sixty-percent size" },
  Cu: { symbol: "Cᵤ", label: "Uniformity coefficient" },
  Cc: { symbol: "C𝒸", label: "Coefficient of curvature" },
  // geotech.direct_shear
  phi: { symbol: "φ", label: "Angle of shearing resistance" },
  c: { symbol: "c", label: "Cohesion intercept" },
  R2: { symbol: "R²", label: "Envelope goodness of fit" },
  // struct.rc_beam_flexure
  M_Rd: { symbol: "M_Rd", label: "Design moment of resistance" },
  x: { symbol: "x", label: "Neutral-axis depth" },
  z: { symbol: "z", label: "Lever arm" },
  x_over_d: { symbol: "x/d", label: "Neutral-axis depth ratio" },
  rho: { symbol: "ρ", label: "Tension reinforcement ratio" },
  // struct.rc_beam_flexure — solved unknown (design mode)
  A_s_req: { symbol: "A_s", label: "Required tension steel" },
  A_s_prime: { symbol: "A'_s", label: "Required compression steel" },
  // struct.pad_footing (concentric pad footing, BS 8110 / EC2 / ACI)
  B_prov: { symbol: "B", label: "Footing width B" },
  L_prov: { symbol: "L", label: "Footing length L" },
  q_applied: { symbol: "q", label: "Applied bearing pressure" },
  M_face: { symbol: "M", label: "Moment at the column face" },
  v_Ed_punch: { symbol: "v_{Ed}", label: "Punching shear stress" },
  v_Rd_punch: { symbol: "v_{Rd}", label: "Punching shear resistance" },
  governing_punching_perimeter: { symbol: "u_{gov}", label: "Governing punching perimeter (EC2 §6.4)" },
  utilisation: { symbol: "U", label: "Governing utilisation" },
  // struct.rc_slab (one-way solid slab, BS 8110 / EC2 / ACI)
  M_Ed: { symbol: "M_Ed", label: "Design moment (governing)" },
  A_s_dist: { symbol: "A_{s,trans}", label: "Transverse / distribution steel" },
  V_Ed: { symbol: "V_Ed", label: "Design shear" },
  d_req: { symbol: "d_{req}", label: "Required effective depth" },
  // struct.rc_slab_two_way (two-way solid slab, BS 8110 coefficient tables)
  M_sx_sup: { symbol: "m_{sx,sup}", label: "Design support moment, short span" },
  M_sx_span: { symbol: "m_{sx,span}", label: "Design span moment, short span" },
  M_sy_sup: { symbol: "m_{sy,sup}", label: "Design support moment, long span" },
  M_sy_span: { symbol: "m_{sy,span}", label: "Design span moment, long span" },
  A_sx_req: { symbol: "A_{sx}", label: "Required steel, short direction" },
  A_sy_req: { symbol: "A_{sy}", label: "Required steel, long direction" },
  // struct.rc_slab_ddm (two-way flat plate, ACI 318 Direct Design Method §8.10)
  M0: { symbol: "M_o", label: "Total factored static moment" },
  M_ext_neg: { symbol: "M_{ext,neg}", label: "Design-strip moment, exterior negative (end span)" },
  M_pos_end: { symbol: "M_{pos,end}", label: "Design-strip moment, positive (end span)" },
  M_int_neg: { symbol: "M_{int,neg}", label: "Design-strip moment, interior negative (end span)" },
  M_neg_int: { symbol: "M_{neg,int}", label: "Design-strip moment, negative (interior span)" },
  M_pos_int: { symbol: "M_{pos,int}", label: "Design-strip moment, positive (interior span)" },
  Vp_Ed: { symbol: "V_{u,p}", label: "Punching shear demand (interior column)" },
  Vp_Rd: { symbol: "\\phi V_{c,p}", label: "Punching shear resistance" },
  h_min: { symbol: "h_{min}", label: "Minimum thickness (Table 8.3.1.1)" },
  // struct.steel_beam (hot-rolled I-section, BS 5950-1 / EC3 / AISC 360)
  M_b_Rd: { symbol: "M_{b,Rd}", label: "Lateral-torsional buckling resistance" },
  S_req: { symbol: "S_{req}", label: "Required plastic section modulus" },
  I_req: { symbol: "I_{req}", label: "Required second moment of area" },
  delta: { symbol: "\\delta", label: "Deflection" },
  // struct.steel_tension (flat bar in tension, BS 5950-1 / EC3 / AISC 360)
  A_gross: { symbol: "A", label: "Gross cross-sectional area" },
  A_net: { symbol: "A_{net}", label: "Net cross-sectional area" },
  A_eff: { symbol: "A_e", label: "Effective cross-sectional area" },
  N_pl_Rd: { symbol: "N_{pl,Rd}", label: "Plastic resistance of the gross section" },
  N_u_Rd: { symbol: "N_{u,Rd}", label: "Ultimate resistance of the net section" },
  N_t_Rd: { symbol: "N_{t,Rd}", label: "Design tension resistance" },
  // struct.steel_bolted_connection (bolted joint, BS 5950-1 / EC3 / AISC 360)
  F_v_Rd: { symbol: "F_{v,Rd}", label: "Shear resistance per bolt" },
  F_b_Rd: { symbol: "F_{b,Rd}", label: "Bearing resistance per bolt" },
  F_Rd: { symbol: "F_{Rd}", label: "Connection resistance" },
  // struct.rc_column (N–M interaction — any section, EC2 / ACI; biaxial BS 8110 §3.8.4.5)
  N_Ed: { symbol: "N_Ed", label: "Factored axial load" },
  N_0: { symbol: "N_0", label: "Squash load (pure axial)" },
  N_bal: { symbol: "N_bal", label: "Balanced-point axial load" },
  M_bal: { symbol: "M_bal", label: "Balanced-point moment" },
  M_0: { symbol: "M_0", label: "Pure-bending moment capacity" },
  N_t: { symbol: "N_t", label: "Pure tension capacity" },
  e: { symbol: "e", label: "Load eccentricity (M/N)" },
  utilization: { symbol: "U", label: "Utilisation ratio (demand ÷ capacity)" },
  M_eq: { symbol: "M'_{eq}", label: "Equivalent uniaxial moment (BS 8110-1 §3.8.4.5)" },
  M_Rx: { symbol: "M_{Rx}", label: "Uniaxial moment capacity about the x-axis at N_Ed" },
  M_Ry: { symbol: "M_{Ry}", label: "Uniaxial moment capacity about the y-axis at N_Ed" },
  beta_biaxial: { symbol: "\\beta", label: "Biaxial coefficient (BS 8110-1 Table 3.22)" },
  c_y: { symbol: "c_y", label: "Neutral-axis depth, y-axis" },
  // struct.rc_beam_shear (EC2 variable-strut truss + ACI V_c + V_s)
  asw_s: { symbol: "A_sw/s", label: "Link intensity (area per unit length)" },
  V_Rd: { symbol: "V_Rd", label: "Shear resistance" },
  V_Rd_max: { symbol: "V_Rd,max", label: "Web-crushing (strut) limit" },
  theta: { symbol: "θ", label: "Strut inclination" },
  V_Rd_c: { symbol: "V_Rd,c", label: "Concrete-alone shear resistance" },
  V_c: { symbol: "V_c", label: "Concrete shear contribution" },
  V_s: { symbol: "V_s", label: "Stirrup shear contribution" },
  // hyd.manning
  Q: { symbol: "Q", label: "Discharge" },
  V: { symbol: "V", label: "Mean velocity" },
  R: { symbol: "R", label: "Hydraulic radius" },
  Fr: { symbol: "Fr", label: "Froude number" },
  A: { symbol: "A", label: "Flow area" },
  // hyd.manning — solved unknown (when solving for something other than Q)
  y_n: { symbol: "y_n", label: "Normal depth" },
  S: { symbol: "S", label: "Bed slope" },
  n: { symbol: "n", label: "Manning roughness" },
  // mat.concrete_strength
  f_cm: { symbol: "f_cm", label: "Mean compressive strength" },
  f_ck_est: { symbol: "f_ck", label: "Characteristic strength (est.)" },
  s: { symbol: "s", label: "Standard deviation" },
  f_ci_min: { symbol: "f_ci,min", label: "Minimum specimen strength" },
  // mat.flexural_strength (modulus of rupture)
  f_rm: { symbol: "f_rm", label: "Mean modulus of rupture" },
  f_rk_est: { symbol: "f_rk", label: "Characteristic modulus of rupture (est.)" },
  f_r_min: { symbol: "f_r,min", label: "Minimum specimen modulus of rupture" },
  // struct.column_buckling (Euler critical load + EC3/AISC design resistance)
  P_cr: { symbol: "P_cr", label: "Euler critical buckling load" },
  sigma_cr: { symbol: "σ_cr", label: "Critical (Euler) stress" },
  lambda: { symbol: "λ", label: "Slenderness ratio" },
  L_e: { symbol: "L_e", label: "Effective length" },
  r: { symbol: "r", label: "Radius of gyration" },
  N_b_Rd: { symbol: "N_b,Rd", label: "Design buckling resistance (EC3)" },
  chi: { symbol: "χ", label: "Buckling reduction factor" },
  lambda_bar: { symbol: "λ̄", label: "Non-dimensional slenderness" },
  phi_Pn: { symbol: "φc·Pn", label: "Design compressive strength (AISC LRFD)" },
  P_n: { symbol: "P_n", label: "Nominal compressive strength (AISC)" },
  F_cr: { symbol: "F_cr", label: "Critical stress (AISC)" },
  L_max: { symbol: "L_max", label: "Maximum column length" },
  // struct.load_combinations (EN 1990 / ASCE 7 design combinations)
  governing_uls: { symbol: "E_{d,ULS}", label: "Governing ULS design effect" },
  governing_sls_characteristic: { symbol: "E_{d,char}", label: "Governing SLS characteristic effect" },
  governing_sls_frequent: { symbol: "E_{d,freq}", label: "Governing SLS frequent effect" },
  sls_quasi_permanent: { symbol: "E_{d,qp}", label: "SLS quasi-permanent effect" },
  governing_lrfd: { symbol: "R_u", label: "Governing LRFD design effect" },
  governing_asd: { symbol: "R_a", label: "Governing ASD design effect" },
  // struct.rc_section (one section: flexure + shear + N–M, combined verdict)
  flex_M_Rd: { symbol: "M_Rd", label: "Flexural capacity" },
  flex_x: { symbol: "x", label: "Neutral-axis depth" },
  flex_x_d: { symbol: "x/d", label: "Neutral-axis depth ratio" },
  flex_rho: { symbol: "ρ", label: "Tension steel ratio" },
  shear_V_Rd: { symbol: "V_Rd", label: "Shear resistance" },
  shear_V_Rd_c: { symbol: "V_Rd,c", label: "Concrete shear term" },
  shear_theta: { symbol: "θ", label: "Strut angle" },
  col_M_Rd: { symbol: "M_Rd", label: "Moment capacity at N_Ed" },
  col_N_bal: { symbol: "N_bal", label: "Balanced axial load" },
  col_M_bal: { symbol: "M_bal", label: "Balanced moment" },
  util_M: { symbol: "U_M", label: "Moment utilisation" },
  util_V: { symbol: "U_V", label: "Shear utilisation" },
  util_NM: { symbol: "U_NM", label: "Axial–moment utilisation" },
  governing_utilisation: { symbol: "U", label: "Governing utilisation" },
  verdict: { symbol: "✓", label: "Section verdict" },
  // svy.traverse_bowditch
  misclosure: { symbol: "e", label: "Linear misclosure" },
  precision: { symbol: "1:x", label: "Relative precision (1 : x)" },
  area: { symbol: "A", label: "Enclosed area" },
  perimeter: { symbol: "P", label: "Perimeter (ΣL)" },
  sum_lat: { symbol: "e_N", label: "Closing error in latitude" },
  sum_dep: { symbol: "e_E", label: "Closing error in departure" },
  // svy.circular_curve (simple circular curve setting-out)
  tangent: { symbol: "T", label: "Tangent length" },
  curve_length: { symbol: "L", label: "Arc (curve) length" },
  long_chord: { symbol: "C", label: "Long chord" },
  external: { symbol: "E", label: "External distance" },
  mid_ordinate: { symbol: "M", label: "Mid-ordinate" },
  degree_of_curve: { symbol: "D", label: "Degree of curve" },
  pc_station: { symbol: "ch_PC", label: "PC chainage (point of curvature)" },
  pt_station: { symbol: "ch_PT", label: "PT chainage (point of tangency)" },
  // trn.vertical_curve
  grade_diff: { symbol: "A", label: "Algebraic grade difference" },
  K: { symbol: "K", label: "Rate of vertical curvature" },
  turning_station: { symbol: "sta_t", label: "Turning-point station" },
  turning_elevation: { symbol: "y_t", label: "Turning-point elevation" },
  bvc_elevation: { symbol: "y_BVC", label: "BVC elevation" },
  evc_elevation: { symbol: "y_EVC", label: "EVC elevation" },
  // transport.pavement_traffic (AASHTO 1993 ESAL method)
  ESAL_day: { symbol: "ESAL_{day}", label: "Daily ESALs (design lane)" },
  G: { symbol: "G", label: "Growth factor" },
  W18: { symbol: "W_{18}", label: "Design ESALs" },
  W18_millions: { symbol: "W_{18}", label: "Design ESALs (millions)" },
  // transport.pavement_flexible (AASHTO 1993 structural number)
  Mr: { symbol: "M_r", label: "Subgrade resilient modulus" },
  Mr_psi: { symbol: "M_r", label: "Subgrade resilient modulus (psi)" },
  SN_req: { symbol: "SN_{req}", label: "Required structural number" },
  SN_prov: { symbol: "SN", label: "Provided structural number" },
  margin: { symbol: "SN - SN_{req}", label: "Margin over required SN" },
  // transport.pavement_rigid (Westergaard load stresses, AASHTO 1993)
  l: { symbol: "l", label: "Radius of relative stiffness" },
  b: { symbol: "b", label: "Equivalent radius of resisting section" },
  sigma_i: { symbol: "\\sigma_i", label: "Interior load stress" },
  sigma_e: { symbol: "\\sigma_e", label: "Edge load stress" },
  sigma_c: { symbol: "\\sigma_c", label: "Corner load stress" },
  sigma_max: { symbol: "\\sigma_{max}", label: "Governing load stress" },
  SR_i: { symbol: "SR_i", label: "Interior stress ratio" },
  SR_e: { symbol: "SR_e", label: "Edge stress ratio" },
  SR_c: { symbol: "SR_c", label: "Corner stress ratio" },
  // env.do_sag
  do_min: { symbol: "DO_min", label: "Minimum dissolved oxygen" },
  critical_deficit: { symbol: "D_c", label: "Critical (maximum) deficit" },
  critical_time: { symbol: "t_c", label: "Critical time" },
  critical_distance: { symbol: "x_c", label: "Critical distance downstream" },
  initial_do: { symbol: "DO_0", label: "Initial dissolved oxygen" },
  // hyd.hydraulic_jump
  y2: { symbol: "y_2", label: "Sequent depth" },
  energy_loss: { symbol: "ΔE", label: "Energy dissipated" },
  Fr1: { symbol: "Fr_1", label: "Upstream Froude number" },
  V1: { symbol: "V_1", label: "Upstream velocity" },
  Fr2: { symbol: "Fr_2", label: "Downstream Froude number" },
  critical_depth: { symbol: "y_c", label: "Critical depth" },
  // geotech.bearing_capacity (shallow foundation — Terzaghi / Meyerhof / EC7)
  q_ult: { symbol: "q_ult", label: "Ultimate bearing capacity" },
  q_net_ult: { symbol: "q_net,ult", label: "Net ultimate bearing capacity" },
  q_allow: { symbol: "q_allow", label: "Allowable bearing pressure" },
  Q_allow: { symbol: "Q_allow", label: "Allowable load" },
  q_Rd: { symbol: "q_Rd", label: "Design bearing resistance (EC7)" },
  R_d: { symbol: "R_d", label: "Design resistance (EC7)" },
  FS_mob: { symbol: "FS_mob", label: "Mobilised factor of safety" },
  Nc: { symbol: "N_c", label: "Bearing factor (cohesion)" },
  Nq: { symbol: "N_q", label: "Bearing factor (surcharge)" },
  Ngamma: { symbol: "N_γ", label: "Bearing factor (self-weight)" },
  B: { symbol: "B", label: "Footing width / diameter" },
  L: { symbol: "L", label: "Footing length" },
  // geotech.pile_capacity (single pile — shaft + end bearing, BS 8004 / EC7 / ACI)
  Qs: { symbol: "Q_s", label: "Shaft resistance" },
  Qb: { symbol: "Q_b", label: "End-bearing resistance" },
  Qult: { symbol: "Q_u", label: "Ultimate pile capacity" },
  Qall: { symbol: "Q_a", label: "Allowable pile capacity" },
  L_req: { symbol: "L", label: "Required pile length" },
  fs: { symbol: "f_s", label: "Unit shaft friction" },
  qb: { symbol: "q_b", label: "End-bearing pressure" },
  cap_M_face: { symbol: "M", label: "Cap moment at the column face" },
  cap_As_req: { symbol: "A_s", label: "Cap required bottom steel" },
  cap_V_Ed: { symbol: "V_{Ed}", label: "Cap one-way shear demand" },
  cap_V_Rd: { symbol: "V_{Rd}", label: "Cap one-way shear resistance" },
  cap_v_Ed: { symbol: "v_{Ed}", label: "Cap punching shear stress" },
  cap_v_Rd: { symbol: "v_{Rd}", label: "Cap punching shear resistance" },
  cap_utilization: { symbol: "U_{cap}", label: "Governing cap utilisation" },
  // geotech.phase_relationships (porosity, saturation, unit weights from
  // the phase diagram) + geotech.pile_group (individual piles versus
  // block failure) — Das, Geotechnical Engineering. "porosity" is the
  // porosity ("n" is "Manning roughness", hyd.manning); "gamma_d" /
  // "gamma" are the dry / bulk unit weights ("gamma" is free — no other
  // module uses it as a result key); "block_width" / "block_length" are
  // the block sides ("B" is "Footing width / diameter", bearing
  // capacity). "Sr" is free; "Qu_ind" / "Qu_block" / "Qu_group" are
  // free ("Qult" is the single pile's ultimate capacity).
  porosity: { symbol: "n", label: "Porosity" },
  Sr: { symbol: "S_r", label: "Degree of saturation" },
  gamma_d: { symbol: "\\gamma_d", label: "Dry unit weight" },
  gamma: { symbol: "\\gamma", label: "Bulk unit weight" },
  block_width: { symbol: "B_x", label: "Block width" },
  block_length: { symbol: "B_y", label: "Block length" },
  Qu_ind: { symbol: "Q_{u,ind}", label: "Sum of individual capacities" },
  Qs_block: { symbol: "Q_{s,block}", label: "Block shaft resistance" },
  Qb_block: { symbol: "Q_{b,block}", label: "Block base resistance" },
  Qu_block: { symbol: "Q_{u,block}", label: "Block-failure capacity" },
  Qu_group: { symbol: "Q_{u,group}", label: "Group capacity" },
  // geotech.lateral_earth_pressure (retaining wall — Rankine / Coulomb; active /
  // passive / at-rest; thrust or gravity-wall stability). Keys "K" and "e"
  // collide with other modules, so the engine ships its own label for those two.
  P: { symbol: "P", label: "Resultant earth thrust" },
  P_h: { symbol: "P_h", label: "Horizontal thrust component" },
  P_v: { symbol: "P_v", label: "Vertical thrust component" },
  y_bar: { symbol: "ȳ", label: "Line of action above base" },
  M_overturn: { symbol: "M_o", label: "Overturning moment about base" },
  sigma_base: { symbol: "σ_h,base", label: "Lateral pressure at base" },
  z_crack: { symbol: "z_c", label: "Active tension-crack depth" },
  P_water: { symbol: "P_w", label: "Hydrostatic thrust (water)" },
  W: { symbol: "W", label: "Gravity-wall weight" },
  FS_overturning: { symbol: "FS_ot", label: "FoS against overturning" },
  FS_sliding: { symbol: "FS_sl", label: "FoS against sliding" },
  q_toe: { symbol: "q_toe", label: "Toe bearing pressure" },
  q_heel: { symbol: "q_heel", label: "Heel bearing pressure" },
  // geotech.slope_stability (infinite slope / Culmann planar wedge / Bishop &
  // Fellenius method of slices; factor of safety or critical height). The engine
  // ships its own per-method label + symbol on FS/theta_crit/sum_* — a slope's
  // "driving" term is a force T for the planar wedge but a moment ΣW·sinα for the
  // slices method — so these entries are the fallback label + the compact-summary
  // symbol (resultSummary reads RESULT_META, not the engine symbol).
  FS: { symbol: "FS", label: "Factor of safety" },
  FS_bishop: { symbol: "FS_Bishop", label: "Bishop factor of safety" },
  FS_fellenius: { symbol: "FS_Fell", label: "Fellenius factor of safety" },
  H_c: { symbol: "H_c", label: "Critical height / slip depth" },
  theta_crit: { symbol: "θ_cr", label: "Critical plane angle" },
  sigma_n: { symbol: "σ_n", label: "Normal stress on the slip plane" },
  tau: { symbol: "τ", label: "Shear stress on the slip plane" },
  tau_f: { symbol: "τ_f", label: "Available shear strength" },
  u: { symbol: "u", label: "Pore pressure on the slip plane" },
  sum_driving: { symbol: "ΣW·sinα", label: "Driving force / moment" },
  sum_resisting: { symbol: "R", label: "Resisting force / moment" },
  // trn.horizontal_curve (highway curve & superelevation — point-mass closure;
  // minimum radius, required superelevation, safe speed, or side-friction check).
  // "utilization" is shared with struct.rc_column (both mean demand ÷ capacity).
  R_min: { symbol: "R_min", label: "Minimum radius" },
  R_nc: { symbol: "R_nc", label: "No-superelevation radius" },
  e_required: { symbol: "e_req", label: "Required superelevation" },
  e_design: { symbol: "e", label: "Design superelevation" },
  f_required: { symbol: "f_req", label: "Required side friction (at e_max)" },
  ef_demand: { symbol: "e+f", label: "Superelevation + friction demand" },
  V_safe: { symbol: "V_safe", label: "Greatest safe speed" },
  f_demand: { symbol: "f", label: "Side-friction demand" },
  M_clearance: { symbol: "M", label: "Sight-line clearance (middle ordinate)" },
  L_runoff: { symbol: "L_r", label: "Superelevation runoff length" },
  // geotech.consolidation (1-D primary consolidation, Terzaghi — settlement
  // magnitude, time to a degree, degree at a time, or cv from an oedometer test)
  Sc: { symbol: "S_c", label: "Primary consolidation settlement" },
  strain: { symbol: "ε_v", label: "Vertical strain" },
  delta_e: { symbol: "Δe", label: "Void-ratio change" },
  sigma_f: { symbol: "σ'_f", label: "Final effective stress" },
  OCR: { symbol: "OCR", label: "Over-consolidation ratio" },
  t_years: { symbol: "t", label: "Time to reach U" },
  Tv: { symbol: "T_v", label: "Time factor" },
  H_dr: { symbol: "H_dr", label: "Drainage path" },
  U: { symbol: "U", label: "Degree of consolidation" },
  S_t: { symbol: "S(t)", label: "Settlement at time t" },
  cv: { symbol: "c_v", label: "Coefficient of consolidation" },
  cv_lab: { symbol: "c_v,lab", label: "cv (laboratory units)" },
  // hyd.pipe_flow (pressurised full-bore pipe — Darcy–Weisbach with Colebrook /
  // Swamee–Jain, or Hazen–Williams; head loss, discharge, or diameter). "Q" and
  // "V" are shared with hyd.manning (same meaning); "D" is the pipe diameter.
  hf: { symbol: "h_f", label: "Friction head loss" },
  h: { symbol: "h", label: "Total head loss" },
  h_minor: { symbol: "h_minor", label: "Minor (local) losses" },
  Re: { symbol: "Re", label: "Reynolds number" },
  f: { symbol: "f", label: "Darcy friction factor" },
  D: { symbol: "D", label: "Pipe diameter" },
  // hyd.pump_sizing (total dynamic head, power, NPSH). "P_water" is NOT
  // redefined in the flat table: it already means "Hydrostatic thrust (water)"
  // for geo.lateral_earth_pressure — the pump meaning lives in
  // RESULT_META_BY_MODULE["hyd.pump_sizing"] and is looked up first.
  H: { symbol: "H", label: "Total dynamic head" },
  P_shaft: { symbol: "P", label: "Shaft power" },
  NPSHa: { symbol: "NPSH_a", label: "NPSH available" },
  NPSH_margin: { symbol: "ΔNPSH", label: "NPSH margin" },
  // hyd.water_demand (average / peak demand + storage)
  ADD_m3d: { symbol: "ADD", label: "Average daily demand" },
  ADD_Ls: { symbol: "ADD", label: "Average daily demand" },
  ADD_gross_m3d: { symbol: "ADD_{gross}", label: "Grossed-up average daily demand" },
  peak_day_m3d: { symbol: "Q_{peak,day}", label: "Peak-day demand" },
  peak_day_Ls: { symbol: "Q_{peak,day}", label: "Peak-day demand" },
  peak_hour_m3d: { symbol: "Q_{peak,hour}", label: "Peak-hour demand" },
  peak_hour_Ls: { symbol: "Q_{peak,hour}", label: "Peak-hour demand" },
  storage_m3: { symbol: "V", label: "Service-reservoir storage" },
  // hyd.sewer_design (circular gravity sewer, Manning)
  Q_full: { symbol: "Q_{full}", label: "Full-bore capacity" },
  V_full: { symbol: "V_{full}", label: "Full-bore velocity" },
  y: { symbol: "y", label: "Flow depth" },
  y_over_D: { symbol: "y/D", label: "Depth ratio" },
  // env.sedimentation (discrete / Type I settling — Stokes / Newton drag, overflow
  // rate). The engine ships its own symbol on each result; these are the fallback
  // label + compact-summary symbol. "A" as a symbol is shared with hyd.manning /
  // bearing_capacity, but the key "surface_area" is unique to this module.
  removal: { symbol: "E", label: "Removal efficiency" },
  vs: { symbol: "v_s", label: "Settling velocity" },
  vs_m_d: { symbol: "v_s", label: "Settling velocity (m/d)" },
  vo: { symbol: "v_o", label: "Surface overflow rate" },
  Re_p: { symbol: "Re_p", label: "Particle Reynolds number" },
  Cd: { symbol: "C_D", label: "Drag coefficient" },
  surface_area: { symbol: "A", label: "Required surface area" },
  d_crit: { symbol: "d*", label: "Smallest fully-removed particle" },
  t_detention: { symbol: "t_d", label: "Detention (retention) time" },
  // env.water_filtration (rapid sand filtration — Ten States Standards
  // practice) + env.water_disinfection (chlorination — USEPA SWTR CT
  // tables). "utilisation" is shared with the pavement modules (same
  // meaning, same label); the rest of these keys are unique to this module.
  Q_m3_h: { symbol: "Q_h", label: "Design flow (hourly)" },
  filter_area: { symbol: "A", label: "Total filter area" },
  bed_area: { symbol: "A_f", label: "Area per filter" },
  area_provided: { symbol: "A_{prov}", label: "Area provided" },
  v_actual: { symbol: "v_{actual}", label: "Actual filtration rate" },
  v_one_out: { symbol: "v_{one\\ out}", label: "Rate with one bed out of service" },
  backwash_m3_day: { symbol: "V_{bw}", label: "Backwash water per day" },
  backwash_pct: { symbol: "%_{bw}", label: "Backwash share of production" },
  dose: { symbol: "D", label: "Chlorine dose" },
  CT: { symbol: "CT", label: "CT achieved" },
  ct_margin: { symbol: "CT - CT_{req}", label: "CT margin over the requirement" },
  daily_kg: { symbol: "M_{Cl}", label: "Daily chlorine use" },
  // hyd.rational_runoff (rational method + Kirpich Tc) + hyd.unit_hydrograph
  // (triangular hydrograph) + hyd.flood_frequency (Gumbel by moments) +
  // hyd.infiltration (Φ-index) — Chow, Applied Hydrology. "Qp" is shared
  // between the rational and hydrograph modules (same symbol, same label);
  // "runoff_volume" is the hydrograph's volume key ("V" is "Mean velocity",
  // hyd.manning), "gumbel_location" is the flood location ("u" is "Pore
  // pressure on the slip plane", slope stability), and "phi_index" is the
  // Φ-index ("phi" is "Angle of shearing resistance").
  Tc: { symbol: "T_c", label: "Time of concentration" },
  Qp: { symbol: "Q_p", label: "Peak discharge" },
  q: { symbol: "q", label: "Specific discharge" },
  Pe: { symbol: "P_e", label: "Rainfall excess" },
  runoff_volume: { symbol: "V", label: "Runoff volume" },
  Qavg: { symbol: "Q_{avg}", label: "Average flow" },
  beta: { symbol: "\\beta", label: "Gumbel scale parameter" },
  gumbel_location: { symbol: "u", label: "Gumbel location parameter" },
  y_T: { symbol: "y_T", label: "Reduced variate" },
  Q_T: { symbol: "Q_T", label: "T-year flood" },
  losses: { symbol: "L", label: "Total losses" },
  phi_index: { symbol: "\\Phi", label: "Φ-index" },
  // hyd.hydrostatic_pressure (hydrostatic pressure + the force on a
  // vertical gate) + hyd.venturi_meter (the Venturi meter — continuity
  // meets Bernoulli) — White, Fluid Mechanics. "V1" is shared with
  // hyd.hydraulic_jump (same symbol, same label — upstream velocity);
  // "F" is the total hydrostatic force ("Q" is discharge elsewhere,
  // and no other module uses "F" as a result key).
  p_gauge: { symbol: "p", label: "Gauge pressure at the reported depth" },
  p_centroid: { symbol: "p_c", label: "Pressure at the gate centroid" },
  F: { symbol: "F", label: "Total hydrostatic force on the gate" },
  p_abs: { symbol: "p_{abs}", label: "Absolute pressure" },
  head: { symbol: "h", label: "Pressure head" },
  V2: { symbol: "V_2", label: "Throat velocity" },
  dp: { symbol: "\\Delta p", label: "Pressure drop" },
  dh: { symbol: "\\Delta h", label: "Head difference" },
  // struct.axial_stress (axial load — stress, strain, extension) +
  // struct.bending_stress (flexure formula) + struct.shear_stress
  // (rectangular beam) + struct.torsion (solid circular shaft) — Gere &
  // Goodno, Mechanics of Materials. "extension" is the axial extension
  // ("delta" is "Deflection", beam); "sigma_max_bend" is the bending
  // maximum ("sigma_max" is "Governing load stress", pavement rigid);
  // "twist_angle" is the angle of twist ("phi" is "Angle of shearing
  // resistance", direct shear). "tau_max" is shared between the shear
  // and torsion modules (same symbol, same label).
  sigma: { symbol: "\\sigma", label: "Axial stress" },
  epsilon: { symbol: "\\epsilon", label: "Axial strain" },
  extension: { symbol: "\\delta", label: "Extension" },
  I: { symbol: "I", label: "Second moment of area" },
  Z: { symbol: "Z", label: "Section modulus" },
  sigma_max_bend: { symbol: "\\sigma_{max}", label: "Maximum bending stress" },
  tau_avg: { symbol: "\\tau_{avg}", label: "Average shear stress" },
  tau_max: { symbol: "\\tau_{max}", label: "Maximum shear stress" },
  J: { symbol: "J", label: "Polar second moment of area" },
  twist_angle: { symbol: "\\phi", label: "Angle of twist" },
  // math.beam_calculus (beam calculus — load to moment to area) +
  // math.linear_system_2x2 (two simultaneous equations) + math.beam_ode
  // (the beam equation) — Stewart, Calculus; Kreyszig, Advanced
  // Engineering Mathematics. "x_sol"/"y_sol" are the unknowns ("x" is
  // "Neutral-axis depth", RC beam); "R_A", "R_B" and "M_max" are shared
  // with the beam module (same symbol, same label).
  area_V: { symbol: "\\int V\\,dx", label: "Net area under the shear diagram" },
  area_M: { symbol: "\\int M\\,dx", label: "Area under the moment diagram (exact)" },
  area_trap: { symbol: "A_{trap}", label: "Trapezoidal estimate of the moment area" },
  area_simpson: { symbol: "A_{Simp}", label: "Simpson estimate of the moment area" },
  det: { symbol: "\\det A", label: "Determinant of the coefficient matrix" },
  x_sol: { symbol: "x", label: "First unknown" },
  y_sol: { symbol: "y", label: "Second unknown" },
  C1: { symbol: "C_1", label: "First integration constant" },
  delta_mid: { symbol: "\\delta_{mid}", label: "Midspan deflection" },
  slope_A: { symbol: "y'(0)", label: "Slope at the left support" },
  // svy.levelling (differential levelling reduction — rise-and-fall / height of
  // collimation). "misclosure" is shared with svy.traverse_bowditch; the engine
  // ships a levelling-specific label so both read correctly, and the compact
  // symbol "e" is right for either. These keys are unique to levelling.
  last_rl: { symbol: "RL_n", label: "Last reduced level" },
  adjusted_last_rl: { symbol: "RL_n'", label: "Adjusted last reduced level" },
  misclosure_mm: { symbol: "e", label: "Misclosure (mm)" },
  total_rise: { symbol: "Σrise", label: "Total rise" },
  total_fall: { symbol: "Σfall", label: "Total fall" },
  sum_bs: { symbol: "ΣBS", label: "Sum of backsights" },
  sum_fs: { symbol: "ΣFS", label: "Sum of foresights" },
  n_setups: { symbol: "S", label: "Instrument set-ups" },
  within_permissible: { symbol: "≤tol", label: "Within permissible misclosure" },
  // struct.truss (planar pin-jointed truss — method of joints & sections). The
  // per-member forces (F_AB…) and per-support reactions (R_Ax, R_C…) are named
  // dynamically from the geometry, so the engine ships their symbol and they read
  // correctly without a table entry; only the two extrema keys are fixed.
  F_max_tension: { symbol: "F_max,T", label: "Maximum member tension" },
  F_max_compression: { symbol: "F_max,C", label: "Maximum member compression" },
  // struct.frame_2d (planar rigid-jointed frame — direct stiffness method).
  // Per-member end forces (N_AB, V_AB_max, M_AB_max…) and per-support reactions
  // (R_Ax, M_A…) are named dynamically from the geometry, so the engine ships
  // their symbol and they read correctly without a table entry; only the two
  // frame extrema keys are fixed (M_max, V_max and δ_max already exist from the
  // beam module).
  N_max_tension: { symbol: "N_max,T", label: "Maximum member tension" },
  N_max_compression: { symbol: "N_max,C", label: "Maximum member compression" },
};

/**
 * Per-module label overrides for result keys that collide across modules.
 * Looked up BEFORE the flat RESULT_META: a key that means one thing in one
 * module and another elsewhere gets its meaning from the module that
 * produced it. First entry: "P_water" is "Hydrostatic thrust (water)" for
 * geo.lateral_earth_pressure but water power (kW) for hyd.pump_sizing.
 */
export const RESULT_META_BY_MODULE: Record<string, Record<string, { symbol?: string; label: string }>> = {
  "hyd.pump_sizing": {
    P_water: { symbol: "P_w", label: "Water power" },
  },
};

/**
 * Friendly names for engine module keys. `analyses` has no free-text title
 * column, so a saved analysis is named honestly from the module that produced
 * it rather than an invented label.
 */
export const MODULE_NAMES: Record<string, string> = {
  "geotech.triaxial": "Triaxial shear strength (CU)",
  "struct.beam_simply_supported": "Beam analysis — reactions, SFD & BMD",
  "geotech.atterberg": "Atterberg limits (LL, PL, PI)",
  "geotech.compaction": "Proctor compaction (OMC, MDD)",
  "geotech.particle_size": "Particle-size distribution (sieve analysis)",
  "geotech.direct_shear": "Direct shear box (φ, c envelope)",
  "geotech.bearing_capacity":
    "Bearing capacity (shallow foundation, Terzaghi / Meyerhof / EC7, capacity or footing size)",
  "geotech.pile_capacity":
    "Axial pile capacity (single pile, shaft + end bearing, BS 8004 / EC7 / ACI, capacity or pile length, optional pile-cap check)",
  "geotech.phase_relationships":
    "Phase relationships (porosity, degree of saturation, dry and bulk unit weights from the phase diagram)",
  "geotech.pile_group":
    "Pile group (individual piles versus block failure — the smaller of n × single-pile capacity and the block capacity)",
  "geotech.lateral_earth_pressure":
    "Lateral earth pressure (retaining wall, Rankine / Coulomb, active / passive / at-rest, thrust or wall stability)",
  "geotech.slope_stability":
    "Slope stability (infinite / Culmann planar / Bishop & Fellenius slices, FoS or critical height)",
  "geotech.consolidation":
    "Consolidation settlement (1-D Terzaghi, Cc/Cr or mv, settlement / time / degree / cv)",
  "struct.rc_beam_flexure": "RC beam flexure (any section, EC2 / ACI, analysis or design)",
  "struct.pad_footing": "Pad footing design (concentric square/rectangular pad, BS 8110 / EC2 / ACI, design or check)",
  "struct.rc_slab": "RC slab — one-way design & punching check (one-way solid slab, BS 8110 / EC2 / ACI, design or check)",
  "struct.rc_slab_two_way": "RC slab — two-way design (two-way solid slab, BS 8110 coefficient tables §3.5.3)",
  "struct.rc_slab_ddm": "RC slab — two-way design (two-way flat plate, ACI 318 Direct Design Method §8.10)",
  "struct.steel_beam": "Steel beam — bending, buckling & deflection (hot-rolled I-section, BS 5950-1 / EC3 / AISC 360, design or check)",
  "struct.steel_tension":
    "Steel tension member — gross vs net section (flat bar, BS 5950-1 / EC3 / AISC 360)",
  "struct.steel_bolted_connection":
    "Bolted connection — shear vs bearing (BS 5950-1 / EC3 / AISC 360)",
  "struct.rc_beam_shear": "RC beam shear (any section, EC2 / ACI, capacity or required links)",
  "struct.rc_column": "RC column N–M interaction (any section, EC2 / ACI, capacity or check; biaxial BS 8110 §3.8.4.5)",
  "hyd.manning": "Manning open-channel flow (any section, any unknown)",
  "hyd.pipe_flow":
    "Pipe flow head loss (pressurised, Darcy–Weisbach / Colebrook / Hazen–Williams, head loss / flow / diameter)",
  "mat.concrete_strength": "Concrete compressive strength",
  "mat.flexural_strength": "Concrete flexural strength (modulus of rupture)",
  "struct.column_buckling": "Column buckling (any section, Euler / EC3 / AISC, capacity or max length)",
  "struct.load_combinations":
    "Load combinations (EN 1990 Eq. 6.10 ULS + SLS, or ASCE 7 LRFD/ASD — load cases typed in or linked from saved analyses)",
  "struct.rc_section":
    "RC section analysis (one rectangular section: flexure + shear + N–M together, combined utilisation verdict)",
  "struct.truss":
    "Truss analysis (planar pin-jointed, method of joints & sections; reactions, member forces, zero-force members)",
  "struct.frame_2d":
    "Frame analysis (planar rigid-jointed, direct stiffness method; reactions, member forces, SFD/BMD/deflection)",
  "svy.traverse_bowditch": "Traverse adjustment (Bowditch rule)",
  "svy.circular_curve": "Circular curve setting-out (deflection angles)",
  "trn.vertical_curve": "Vertical curve (crest / sag)",
  "trn.horizontal_curve":
    "Horizontal curve & superelevation (min radius, superelevation, safe speed, or side-friction check; metric / US)",
  "transport.pavement_traffic":
    "Pavement design traffic (AASHTO 1993 ESAL method — daily ESALs, growth factor, design ESALs W18)",
  "transport.pavement_flexible":
    "Flexible pavement (AASHTO 1993 — required structural number solved from the design equation, provided SN from the layers)",
  "transport.pavement_rigid":
    "Rigid pavement (Westergaard load stresses, AASHTO 1993 — interior / edge / corner stresses and stress ratios)",
  "env.do_sag": "River DO sag (Streeter–Phelps)",
  "hyd.hydraulic_jump": "Hydraulic jump (sequent depth, energy loss)",
  "env.sedimentation":
    "Sedimentation / discrete settling (Stokes–Newton drag, overflow rate; efficiency / velocity / area / smallest-removed particle)",
  "env.water_filtration":
    "Rapid sand filtration (Ten States Standards — total filter area, area per bed, actual rate, backwash water)",
  "env.water_disinfection":
    "Chlorination (USEPA SWTR CT tables — dose, CT achieved from the residual against a required CT read from Table B-1, daily chlorine use)",
  "hyd.rational_runoff":
    "Peak runoff (rational method + Kirpich time of concentration — catchment area, runoff coefficient, design intensity given from the IDF curves)",
  "hyd.unit_hydrograph":
    "Unit hydrograph & runoff (triangular hydrograph — rainfall excess, runoff volume, peak and average flow)",
  "hyd.flood_frequency":
    "Flood frequency analysis (Gumbel by the method of moments — scale, location, reduced variate, T-year flood)",
  "hyd.infiltration":
    "Infiltration — Φ-index of a storm (storm water balance, total losses, steady loss rate)",
  "hyd.hydrostatic_pressure":
    "Hydrostatic pressure & gate force (p = ρgh, F = p_c·A, absolute pressure, pressure head)",
  "hyd.venturi_meter":
    "Venturi meter — continuity meets Bernoulli (upstream and throat velocities, pressure drop, head difference)",
  "struct.axial_stress":
    "Axial stress, strain & extension (σ = P/A, Hooke's law, δ = PL/AE, stress checked against the yield strength)",
  "struct.bending_stress":
    "Bending stress — the flexure formula (I = bd³/12, Z = bd²/6, σ_max = M/Z cross-checked by My/I)",
  "struct.shear_stress":
    "Shear stress in a rectangular beam (τ_avg = V/A, τ_max = 1.5× the average at the neutral axis, cross-checked by VQ/Ib)",
  "struct.torsion":
    "Torsion of a solid circular shaft (J = πd⁴/32, τ_max = Tr/J, angle of twist φ = TL/GJ)",
  "math.beam_calculus":
    "Beam calculus — load to moment to area (shear from moment, M_max where V = 0, the shear area closes, the moment area exact and by the trapezoidal and Simpson rules)",
  "math.linear_system_2x2":
    "Solving two simultaneous equations (determinant, x by Cramer's rule, y by substitution, checked by substitution into both equations)",
  "math.beam_ode":
    "The beam equation — integrating to the deflection (EI·y″ = M(x), constants from the supports, midspan deflection and support slope, checked against 5wL⁴/384EI)",
  "svy.levelling":
    "Levelling reduction (rise-and-fall & height of collimation, arithmetic checks, misclosure & adjustment)",
};

/** "deg" is stored canonically in the DB but shown as the degree sign. */
function displayUnit(unit?: string | null): string {
  if (!unit) return "";
  return unit === "deg" ? "°" : unit;
}

type ResultRow = {
  key: string;
  value: number | string | null;
  unit: string | null;
  display_order?: number | null;
};

/**
 * Compact one-line summary of an analysis's results, e.g.
 * "φ′ = 24.32°, c′ = 25.82 kPa" or "R_A = 60 kN, R_B = 60 kN, M_max = 160 kN·m".
 * Built from the stored `analysis_results` rows (ordered by display_order); the
 * known symbol is preferred over the raw key. The degree sign hugs its number;
 * every other unit gets a leading space.
 */
export function resultSummary(rows: ResultRow[]): string {
  return [...rows]
    .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
    .map((r) => {
      const sym = RESULT_META[r.key]?.symbol ?? r.key;
      const unit = displayUnit(r.unit);
      const value = r.value ?? "";
      const tail = unit ? (unit === "°" ? unit : ` ${unit}`) : "";
      return `${sym} = ${value}${tail}`;
    })
    .join(", ");
}
