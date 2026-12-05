/**
 * Structured reference tables — Phase 2 clickable tables.
 *
 * Every page is our own structured data: the values the calculations
 * actually use, with the clause citation and a link out to the official
 * source for the full text. Copyrighted standard text is never reproduced
 * wholesale; a table page shows the numbers the engine uses plus the
 * conditions that govern them.
 *
 * Values come from two places:
 *  - ./tables-engine.ts (generated from the engine's own dicts/functions)
 *  - hand-written below, verified against published sources (see
 *    ~/workspace/omniciv-diagnosis/phase2-tables-evidence.md for the
 *    source list per table). Unverifiable = left out.
 */
import { referenceSourceLinks, type SourceGuide } from "./references";
import {
  BAR_AREAS,
  DDM_COL_SHARE_8_10_5_6,
  DDM_DIST_END_8_10_4_2,
  DDM_DIST_INT_8_10_4_2,
  DDM_THICK_DIV_8_3_1_1,
  DEFLECTION_ACI_DIVISOR_7_3_1_1,
  DEFLECTION_BS_BASIC_3_9,
  DEFLECTION_EC2_K_7_4N,
  TABLE_3_13_ALPHA_SX,
  TABLE_3_13_ALPHA_SY,
  TABLE_3_13_RATIOS,
  TABLE_3_14,
  TABLE_3_15,
  TABLE_3_22_POINTS,
  TABLE_3_8_FCUS,
  TABLE_3_8_RHOS,
  TABLE_3_8_VC,
} from "./tables-engine";
import { TABLES_CHARTS } from "./tables-charts";
import { TABLES_LOADS } from "./tables-loads";
import { TABLES_STEEL } from "./tables-steel";

export type TableCell = string | number | null; // null renders as "—"

export type TableGrid = {
  caption?: string;
  columns: string[];
  rows: TableCell[][];
};

export type TablePage = {
  slug: string;
  /** Code family as the engine cites it, e.g. "BS 8110-1", "ACI 318". */
  standard: string;
  /** Short key used by the table-link matcher: "bs8110" | "bs4449" | "ec2" | "aci318" | "bs5950" | "ec3" | "aisc" | "asce7" | "en1991" | "en1998" | "en1990" | "aashto" | "istructe" | "charts". */
  standardKey:
    | "bs8110"
    | "bs4449"
    | "ec2"
    | "aci318"
    | "bs5950"
    | "ec3"
    | "aisc"
    | "asce7"
    | "en1991"
    | "en1998"
    | "en1990"
    | "aashto"
    | "istructe"
    | "charts";
  /** "Table 3.25" / "Table 3.4 + Figure 3.2" — shown in the heading. */
  table: string;
  title: string;
  clause?: string;
  intro: string;
  grids: TableGrid[];
  /** Formula the table encodes, where the table is a formula in the engine. */
  formula?: string;
  notes: string[];
  /** Engine module keys that cite this table. */
  usedBy: string[];
  /** Official-source guide (publisher + WorldCat), from references.ts. */
  source: SourceGuide;
};

function bs8110Source() {
  return referenceSourceLinks({
    code: "BS 8110-1:1997",
    title: "Structural use of concrete — Part 1: Code of practice for design and construction",
    kind: "standard",
    publisher: "BSI",
  });
}

function ec2Source() {
  return referenceSourceLinks({
    code: "BS EN 1992-1-1:2004",
    title: "Eurocode 2: Design of concrete structures — Part 1-1: General rules and rules for buildings",
    kind: "standard",
    publisher: "CEN / BSI",
  });
}

function aciSource() {
  return referenceSourceLinks({
    code: "ACI 318-19",
    title: "Building Code Requirements for Structural Concrete",
    kind: "standard",
    publisher: "American Concrete Institute",
  });
}

function bs4449Source() {
  return referenceSourceLinks({
    code: "BS 4449:2005",
    title: "Steel for the reinforcement of concrete — Weldable reinforcing steel — Bar, coil and decoiled product — Specification",
    kind: "standard",
    publisher: "BSI",
  });
}

const SUPPORT_LABELS: Record<string, string> = {
  simply_supported: "Simply supported",
  one_end_continuous: "One end continuous",
  both_ends_continuous: "Both ends continuous",
  cantilever: "Cantilever",
};

function supportGrid(
  caption: string,
  firstColumn: string,
  values: Record<string, number>,
): TableGrid {
  return {
    caption,
    columns: ["Support condition", firstColumn],
    rows: Object.entries(values).map(([key, v]) => [
      SUPPORT_LABELS[key] ?? key,
      v,
    ]),
  };
}

const EDGE_LABELS: Record<string, string> = {
  interior: "Interior panel",
  one_short_edge_discontinuous: "One short edge discontinuous",
  one_long_edge_discontinuous: "One long edge discontinuous",
  two_adjacent_edges_discontinuous: "Two adjacent edges discontinuous",
  two_short_edges_discontinuous: "Two short edges discontinuous",
  two_long_edges_discontinuous: "Two long edges discontinuous",
  three_edges_discontinuous_one_long_continuous:
    "Three edges discontinuous, one long continuous",
  three_edges_discontinuous_one_short_continuous:
    "Three edges discontinuous, one short continuous",
  four_edges_discontinuous: "Four edges discontinuous",
};

const RATIO_HEADER = TABLE_3_13_RATIOS.map((r) => `ly/lx = ${r}`);

const RC_MODULES = [
  "struct.rc_beam_flexure",
  "struct.rc_slab",
  "struct.rc_slab_two_way",
  "struct.pad_footing",
  "struct.combined_footing",
  "struct.strip_footing",
  "struct.raft_foundation",
  "struct.rc_column",
  "geotech.pile_capacity",
];

export const TABLES: TablePage[] = [
  {
    slug: "bar-areas",
    standard: "BS 4449",
    standardKey: "bs4449",
    table: "Table 7",
    title: "Reinforcing bar areas and mass per metre",
    clause: "BS 4449:2005+A2:2009, Table 7 (§7.3)",
    intro:
      "Nominal cross-sectional area and mass per metre for the preferred reinforcing bar diameters. The platform's calculations take As as an input or solve for it — this table is what you look a solved As up against to pick real bars.",
    grids: [
      {
        caption: "Area of one bar and mass per metre",
        columns: ["Diameter (mm)", "Area of one bar (mm²)", "Mass (kg/m)"],
        rows: BAR_AREAS.map((b) => [b.d, b.area, b.mass]),
      },
      {
        caption: "Total area (mm²) for n bars of the same diameter",
        columns: ["Diameter (mm)", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
        rows: BAR_AREAS.map((b) => [
          b.d,
          ...Array.from({ length: 10 }, (_, i) => (i + 1) * b.area),
        ]),
      },
    ],
    notes: [
      "Preferred diameters are 8, 10, 12, 16, 20, 25, 32 and 40 mm. Use 6 mm when a bar smaller than 8 mm is needed, and 50 mm when one larger than 40 mm is needed (BS 4449 §7.3.1, notes 1–3). Diameters 7 and 9 mm are preferred only for welded fabric to BS 4483.",
      "Area = πd²/4; mass = area × 7,850 kg/m³. The engine's bar-bending schedule uses the same mass rule (w = d²/162 kg/m).",
      "Worked example: the exam beam needs As,req = 1,247.9 mm² — 4T20 gives 4 × 314 = 1,256 mm², which covers it.",
    ],
    usedBy: ["general.bar_bending_schedule", "struct.rc_beam_flexure", "struct.rc_column"],
    source: bs4449Source(),
  },
  {
    slug: "bs8110-table-3-25",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Table 3.25",
    title: "Minimum reinforcement",
    clause: "BS 8110-1:1997, Table 3.25",
    intro:
      "Minimum steel as a percentage of the gross concrete area. The engine checks every flexure, slab and footing calculation against this table — it is the most-cited table on the platform.",
    grids: [
      {
        caption: "Minimum steel (% of gross area Ac)",
        columns: ["Section", "f_y = 250 N/mm²", "f_y = 460 N/mm²"],
        rows: [
          ["Rectangular", "0.24%", "0.13%"],
          ["Flanged, b_w/b_f < 0.4", "0.32%", "0.18%"],
          ["Flanged, b_w/b_f ≥ 0.4", "0.24%", "0.13%"],
          ["Columns (compression steel)", "0.4%", "0.4%"],
        ],
      },
    ],
    notes: [
      "For beams and slabs the percentage is on Ac = b·h for rectangular sections, and on the web area b_w·h for flanged sections. For columns it is 0.4% of the gross area Ag.",
      "Table 3.25 tabulates only f_y = 250 and 460 N/mm². For any other grade the engine does not evaluate the minimum — it says so in the calculation.",
      "Maximum steel is 4% of the gross area for beams and slabs (§3.12.6.1); columns take 6% vertically cast or 8% horizontally cast, 10% at laps (§3.12.6.2).",
      "The 0.13% value is the one the platform quotes for f_y = 460 — it applies only at that grade.",
    ],
    usedBy: RC_MODULES,
    source: bs8110Source(),
  },
  {
    slug: "bs8110-table-3-8",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Table 3.8",
    title: "Design concrete shear stress v_c",
    clause: "BS 8110-1:1997, Table 3.8 (§3.4.5.4)",
    intro:
      "The concrete-alone shear stress. The published table is the formula below evaluated at (400/d)^(1/4) = 1, i.e. d = 400 mm — the grid shows those tabulated values, and the engine applies the depth factor for any other depth.",
    formula:
      "v_c = (0.79 / 1.25) · (100·A_s / (b_v·d))^(1/3) · (400 / d)^(1/4) · (f_cu / 25)^(1/3)",
    grids: [
      {
        caption: "v_c (N/mm²) at d = 400 mm, no shear reinforcement",
        columns: ["100·A_s/(b_v·d)", ...TABLE_3_8_FCUS.map((f) => `f_cu = ${f}`)],
        rows: TABLE_3_8_RHOS.map((rho, i) => [rho, ...TABLE_3_8_VC[i]]),
      },
    ],
    notes: [
      "100·A_s/(b_v·d) is capped at 3.0.",
      "The depth factor (400/d)^(1/4) is floored at 0.67 for members without links, and at 1.0 where the links provide at least 0.4 N/mm².",
      "The f_cu enhancement (f_cu/25)^(1/3) is capped at f_cu = 40 N/mm².",
      "v_c is the stress the concrete alone carries. What is left over (v − v_c) is what the links must carry — see Table 3.7.",
    ],
    usedBy: [
      "struct.rc_beam_shear",
      "struct.rc_slab",
      "struct.rc_slab_two_way",
      "struct.pad_footing",
      "struct.combined_footing",
      "struct.strip_footing",
      "struct.raft_foundation",
      "geotech.pile_capacity",
    ],
    source: bs8110Source(),
  },
  {
    slug: "bs8110-table-3-7",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Table 3.7",
    title: "Form and area of shear reinforcement in beams",
    clause: "BS 8110-1:1997, Table 3.7 (§3.4.5.3)",
    intro:
      "Which shear reinforcement a beam needs, from the design shear stress v against the concrete capacity v_c. The engine picks the band and states it in the calculation.",
    grids: [
      {
        caption: "Shear bands",
        columns: ["Condition", "Links required"],
        rows: [
          ["v ≤ 0.5·v_c", "Minimum links"],
          ["0.5·v_c < v ≤ v_c + 0.4", "Minimum links"],
          ["v > v_c + 0.4", "Designed links"],
        ],
      },
    ],
    formula: "A_sw/s = b_v·(v − v_c) / (0.87·f_yv)  or the Table 3.7 minimum, whichever is larger",
    notes: [
      "Minimum links provide 0.4 N/mm²: (A_sw/s)_min = 0.4·b_v / (0.87·f_yv).",
      "In the lowest band the links may be omitted only for members of minor structural importance (Table 3.7, note 1). The engine still provides minimum links there.",
      "The web must also satisfy v ≤ min(0.8·f_cu, 5) N/mm² (§3.4.5.2) — above that the web crushes and no amount of links helps.",
      "Designed links always provide at least 0.4 N/mm², so the Table 3.8 depth-factor floor is 1.0 wherever designed links are used.",
    ],
    usedBy: ["struct.rc_beam_shear"],
    source: bs8110Source(),
  },
  {
    slug: "bs8110-table-3-15",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Table 3.15",
    title: "Two-way slab shear force coefficients β_v",
    clause: "BS 8110-1:1997, Table 3.15 (§3.5.3.7)",
    intro:
      "Shear coefficients for restrained two-way slab panels. The shear force per unit width at an edge is β_v·n·l_x, where n is the design load per unit area and l_x the shorter span.",
    grids: [
      {
        caption: "β_vx at a continuous edge (x-direction)",
        columns: ["Edge condition", ...RATIO_HEADER],
        rows: Object.entries(TABLE_3_15).map(([edge, v]) => [
          EDGE_LABELS[edge] ?? edge,
          ...(v[0] ?? Array(8).fill(null)),
        ]),
      },
      {
        caption: "β_vx at a discontinuous edge (x-direction)",
        columns: ["Edge condition", ...RATIO_HEADER],
        rows: Object.entries(TABLE_3_15).map(([edge, v]) => [
          EDGE_LABELS[edge] ?? edge,
          ...(v[1] ?? Array(8).fill(null)),
        ]),
      },
      {
        caption: "β_vy (y-direction) — single value per panel",
        columns: ["Edge condition", "Continuous edge", "Discontinuous edge"],
        rows: Object.entries(TABLE_3_15).map(([edge, v]) => [
          EDGE_LABELS[edge] ?? edge,
          v[2],
          v[3],
        ]),
      },
    ],
    notes: [
      "“—” means that edge type does not exist in that direction for the panel.",
      "Table 3.15 covers restrained panels only. Simply-supported panels have no Table 3.15 row, so the engine does not evaluate their shear — it says so in the calculation.",
      "Ratios are l_y/l_x; values between tabulated ratios are linearly interpolated.",
    ],
    usedBy: ["struct.rc_slab_two_way"],
    source: bs8110Source(),
  },
  {
    slug: "bs8110-table-3-13",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Table 3.13",
    title: "Two-way slab moment coefficients — simply supported",
    clause: "BS 8110-1:1997, Table 3.13 (§3.5.3.5)",
    intro:
      "Moment coefficients α_sx / α_sy for a slab simply supported on four sides, corners free to lift, with no provision for torsion. Moment per unit width is α·n·l_x².",
    grids: [
      {
        caption: "α_sx and α_sy",
        columns: ["l_y/l_x", "α_sx", "α_sy"],
        rows: TABLE_3_13_RATIOS.map((r, i) => [r, TABLE_3_13_ALPHA_SX[i], TABLE_3_13_ALPHA_SY[i]]),
      },
    ],
    notes: [
      "Ratios are l_y/l_x; values between tabulated ratios are linearly interpolated.",
      "For restrained panels use Table 3.14 instead.",
    ],
    usedBy: ["struct.rc_slab_two_way"],
    source: bs8110Source(),
  },
  {
    slug: "bs8110-table-3-14",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Table 3.14",
    title: "Two-way slab moment coefficients — restrained panels",
    clause: "BS 8110-1:1997, Table 3.14 (§3.5.3.6)",
    intro:
      "Moment coefficients β for restrained two-way slab panels, by edge condition. Moments per unit width are β·n·l_x², and apply to the middle strips only; no redistribution is applied.",
    grids: [
      {
        caption: "β_sx — negative moment at continuous edges (x-direction)",
        columns: ["Edge condition", ...RATIO_HEADER],
        rows: Object.entries(TABLE_3_14).map(([edge, v]) => [
          EDGE_LABELS[edge] ?? edge,
          ...(v[0] ?? Array(8).fill(null)),
        ]),
      },
      {
        caption: "β_sx — positive moment at midspan (x-direction)",
        columns: ["Edge condition", ...RATIO_HEADER],
        rows: Object.entries(TABLE_3_14).map(([edge, v]) => [
          EDGE_LABELS[edge] ?? edge,
          ...(v[1] ?? Array(8).fill(null)),
        ]),
      },
      {
        caption: "β_sy — y-direction (single value per panel)",
        columns: ["Edge condition", "Negative", "Positive"],
        rows: Object.entries(TABLE_3_14).map(([edge, v]) => [
          EDGE_LABELS[edge] ?? edge,
          v[2],
          v[3],
        ]),
      },
    ],
    notes: [
      "“—” means that coefficient does not exist for that panel type.",
      "Ratios are l_y/l_x; values between tabulated ratios are linearly interpolated.",
      "The engine's values were checked cell-for-cell against the IStructE Manual reproduction of this table.",
    ],
    usedBy: ["struct.rc_slab_two_way"],
    source: bs8110Source(),
  },
  {
    slug: "bs8110-table-3-9",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Table 3.9",
    title: "Basic span / effective depth ratios",
    clause: "BS 8110-1:1997, Table 3.9 (§3.4.6)",
    intro:
      "Basic span-to-effective-depth ratios for a rectangular section. The allowable ratio is the basic ratio times the Table 3.10 modification factor.",
    grids: [
      supportGrid("Basic L/d ratio", "Basic L/d", DEFLECTION_BS_BASIC_3_9),
    ],
    notes: [
      "For flanged sections the basic ratio is adjusted for the flange (the engine applies the code's adjustment).",
      "If the actual L/d exceeds basic × MF, the depth must increase or the steel must be checked — the engine solves for the required depth.",
    ],
    usedBy: ["struct.rc_slab", "struct.rc_slab_two_way"],
    source: bs8110Source(),
  },
  {
    slug: "bs8110-table-3-10",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Table 3.10",
    title: "Deflection modification factor",
    clause: "BS 8110-1:1997, Table 3.10 (§3.4.6)",
    intro:
      "The factor that modifies the basic span/effective-depth ratio for the actual steel stress. Lightly stressed steel deflects less, so the allowable ratio goes up.",
    formula:
      "MF = 0.55 + (477 − f_s) / (120 · (0.9 + M/bd²))  ≤ 2.0,   f_s = (5/8)·f_y·(A_s,req / A_s,prov)",
    grids: [],
    notes: [
      "f_s is the service stress in the tension steel, in N/mm²; M/bd² is in N/mm².",
      "The factor is capped at 2.0.",
      "Worked example in the lessons: a basic ratio modified by the Table 3.10 factor to 30.72.",
    ],
    usedBy: ["struct.rc_slab", "struct.rc_slab_two_way"],
    source: bs8110Source(),
  },
  {
    slug: "bs8110-table-3-22",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Table 3.22",
    title: "Biaxial bending coefficient β",
    clause: "BS 8110-1:1997, Table 3.22 (§3.8.4.5)",
    intro:
      "Coefficient β for biaxial bending of a column, against the axial load ratio N/(b·h·f_cu). It weights the two directions in the biaxial check.",
    grids: [
      {
        caption: "β against axial load ratio",
        columns: ["N / (b·h·f_cu)", "β"],
        rows: TABLE_3_22_POINTS.map(([r, b]) => [r, b]),
      },
    ],
    notes: [
      "β = 1.00 at zero axial load and falls to 0.30 at a ratio of 0.6; at a ratio of 0.6 or more, β stays 0.30.",
      "Values between tabulated ratios are linearly interpolated.",
      "The tabulated values are the linear form β = 1 − 0.7·(ratio / 0.6) rounded to 2 decimal places.",
    ],
    usedBy: ["struct.rc_column"],
    source: bs8110Source(),
  },
  {
    slug: "bs8110-table-2-2",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Table 2.2",
    title: "Partial safety factors for materials γ_m",
    clause: "BS 8110-1:1997, Table 2.2 (§2.4.4)",
    intro:
      "Material partial safety factors. These are what turn a characteristic strength into a design strength — and the steel factor is the one the platform got wrong before the audit: the final amended code gives 1.15, not the superseded original 1.05.",
    grids: [
      {
        caption: "γ_m (ultimate limit state)",
        columns: ["Material", "γ_m", "Design strength"],
        rows: [
          ["Concrete", 1.5, "0.67·f_cu / 1.50"],
          ["Reinforcement", 1.15, "f_y / 1.15 = 0.87·f_y"],
        ],
      },
    ],
    notes: [
      "Design steel stress 0.87·f_y = 400.2 N/mm² for f_y = 460. The 1.05 value was the BS 8110-1:1997 original text; 1.15 is the final amended text (Amendment 3, 2005).",
      "Link steel uses the same factor: 0.87·f_yv.",
      "Service-stress factor for deflection (Table 3.10) is 5/8, the value consistent with γ_m = 1.15.",
    ],
    usedBy: RC_MODULES,
    source: bs8110Source(),
  },
  {
    slug: "bs8110-table-2-1",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Table 2.1",
    title: "Partial safety factors for loads γ_f",
    clause: "BS 8110-1:1997, Table 2.1 (§2.4.3.1)",
    intro:
      "Load partial safety factors for the ultimate limit state. The engine's governing combination is the largest of the three ULS cases.",
    grids: [
      {
        caption: "ULS combinations (dead G, imposed Q, wind W)",
        columns: ["Case", "Combination"],
        rows: [
          ["ULS 1", "1.4G + 1.6Q"],
          ["ULS 2", "1.4G + 1.4W"],
          ["ULS 3", "1.2G + 1.2Q + 1.2W"],
        ],
      },
    ],
    notes: [
      "Each case is also checked with the dead load at 1.0 (e.g. 1.0G + 1.6Q) where that is more onerous.",
      "Serviceability combinations are unfactored (1.0G + 1.0Q).",
      "Earth and water pressure use a 1.2 factor in Table 2.1 — the engine does not model earth/water load cases, and says so.",
    ],
    usedBy: ["struct.load_combinations"],
    source: bs8110Source(),
  },
  {
    slug: "bs8110-table-3-3",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Table 3.3",
    title: "Nominal cover for durability",
    clause: "BS 8110-1:1997, Table 3.3 (§3.3)",
    intro:
      "Nominal cover to all reinforcement (including links) to meet durability requirements, by exposure condition and concrete grade. Cover is an input to every calculation on the platform — this is the table to check it against.",
    grids: [
      {
        caption: "Nominal cover (mm)",
        columns: ["Exposure", "C30", "C35", "C40", "C45", "C50"],
        rows: [
          ["Mild", 25, 20, 20, 20, 20],
          ["Moderate", null, 35, 30, 25, 20],
          ["Severe", null, null, 40, 30, 25],
          ["Very severe", null, null, 50, 40, 30],
          ["Most severe", null, null, null, null, 50],
          ["Abrasive", null, null, "See note 3", "See note 3", "See note 3"],
        ],
      },
      {
        caption: "Concrete for each grade",
        columns: ["", "C30", "C35", "C40", "C45", "C50"],
        rows: [
          ["Maximum free water/cement ratio", 0.65, 0.6, 0.55, 0.5, 0.45],
          ["Minimum cement content (kg/m³)", 275, 300, 325, 350, 400],
        ],
      },
    ],
    notes: [
      "“—” means that grade cannot be used for that exposure.",
      "For normal-weight aggregate of 20 mm nominal size. The lowest grade for each exposure is C30 (mild), C35 (moderate), C40 (severe), C45 (very severe) and C50 (most severe).",
      "Durability cover is not the same as fire cover — check Table 3.4 as well and take the larger.",
      "This table was deleted in later amendments and replaced by BS 8500 durability guidance; it is reproduced here as the table the BS 8110-1:1997 calculations reference.",
    ],
    usedBy: [],
    source: bs8110Source(),
  },
  {
    slug: "bs8110-fire-resistance",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Table 3.4 + Figure 3.2",
    title: "Fire resistance — cover and minimum dimensions",
    clause: "BS 8110-1:1997, Table 3.4 and Figure 3.2 (§3.3.6)",
    intro:
      "Nominal cover and minimum member dimensions that satisfy a specified period of fire resistance. The two go together: the covers in Table 3.4 assume the dimensions in Figure 3.2 — a smaller member needs more cover (see BS 8110-2:1985, §4).",
    grids: [
      {
        caption: "Table 3.4 — Nominal cover (mm) to all reinforcement, including links",
        columns: [
          "Fire resistance (h)",
          "Beams, simply supported",
          "Beams, continuous",
          "Floors, simply supported",
          "Floors, continuous",
          "Ribs, simply supported",
          "Ribs, continuous",
          "Columns",
        ],
        rows: [
          ["0.5", 20, 20, 20, 20, 20, 20, 20],
          ["1", 20, 20, 20, 20, 20, 20, 20],
          ["1.5", 20, 20, 25, 20, 35, 20, 20],
          ["2", 40, 30, 35, 25, 45, 35, 25],
          ["3", 60, 40, 45, 35, 55, 45, 25],
          ["4", 70, 50, 55, 45, 65, 55, 25],
        ],
      },
      {
        caption: "Figure 3.2 — Minimum dimensions of members (mm)",
        columns: [
          "Fire resistance (h)",
          "Beam width (b)",
          "Rib width (b)",
          "Floor thickness (h)",
          "Column, fully exposed, p < 0.4%",
          "Column, fully exposed, 0.4% < p < 1%",
          "Column, fully exposed, p > 1%",
          "Wall, fully exposed",
          "Wall, 50% exposed",
          "Wall, one face exposed",
        ],
        rows: [
          ["0.5", 200, 125, 75, 150, 125, 100, 150, 100, 75],
          ["1", 200, 125, 95, 200, 160, 120, 150, 120, 75],
          ["1.5", 200, 125, 110, 250, 200, 140, 175, 140, 100],
          ["2", 200, 125, 125, 300, 200, 160, null, 160, 100],
          ["3", 240, 150, 150, 400, 300, 200, null, 200, 150],
          ["4", 280, 175, 170, 450, 350, 240, null, 240, 180],
        ],
      },
    ],
    notes: [
      "p is the steel area as a percentage of the concrete area in the column.",
      "“—” in the wall column means the code gives no fully-exposed wall thickness for that fire period.",
      "The code's footnote markers are omitted here; the footnotes (including the spalling measures for the higher fire periods) are in the full table.",
      "Take the larger of the durability cover (Table 3.3) and the fire cover for the member.",
    ],
    usedBy: [],
    source: bs8110Source(),
  },
  {
    slug: "ec2-table-4-4n",
    standard: "BS EN 1992-1-1",
    standardKey: "ec2",
    table: "Table 4.4N",
    title: "Minimum cover for durability, c_min,dur",
    clause: "BS EN 1992-1-1:2004, Table 4.4N (§4.4.1.2)",
    intro:
      "Minimum concrete cover for durability of reinforcing steel, by structural class and exposure class. The nominal cover is c_nom = c_min + Δc_dev (10 mm recommended).",
    grids: [
      {
        caption: "c_min,dur (mm) — reinforcing steel",
        columns: ["Structural class", "X0", "XC1", "XC2 / XC3", "XC4", "XD1 / XS1", "XD2 / XS2", "XD3 / XS3"],
        rows: [
          ["S1", 10, 10, 10, 15, 20, 25, 30],
          ["S2", 10, 10, 15, 20, 25, 30, 35],
          ["S3", 10, 10, 20, 25, 30, 35, 40],
          ["S4", 10, 15, 25, 30, 35, 40, 45],
          ["S5", 15, 20, 30, 35, 40, 45, 50],
          ["S6", 20, 25, 35, 40, 45, 50, 55],
        ],
      },
    ],
    notes: [
      "c_min = max(c_min,b, c_min,dur, 10 mm), where c_min,b is the minimum for bond (bar diameter).",
      "Concrete cast against prepared ground: at least 40 mm. Cast directly against soil: 75 mm.",
      "The recommended values in Table 4.4N may be replaced by a National Annex — the UK National Annex uses BS 8500 durability guidance instead.",
      "Prestressing steel has its own table (Table 4.5N).",
    ],
    usedBy: [],
    source: ec2Source(),
  },
  {
    slug: "ec2-table-7-4n",
    standard: "BS EN 1992-1-1",
    standardKey: "ec2",
    table: "Table 7.4N",
    title: "K factors for allowable span / depth",
    clause: "BS EN 1992-1-1:2004, Table 7.4N (§7.4.2)",
    intro:
      "K factors for the allowable span-to-effective-depth ratio. The allowable ratio is K × the basic ratio for the concrete grade and steel stress, and the engine caps the result at 40K.",
    grids: [
      supportGrid("K factor", "K", DEFLECTION_EC2_K_7_4N),
    ],
    notes: [
      "The allowable l/d is capped at 40K — the engine applies the cap and states it.",
      "EC2's basic ratios depend on the reinforcement ratio; K adjusts them for the support condition.",
    ],
    usedBy: ["struct.rc_slab"],
    source: ec2Source(),
  },
  {
    slug: "aci-table-22-5-5-1",
    standard: "ACI 318",
    standardKey: "aci318",
    table: "Table 22.5.5.1",
    title: "One-way shear strength V_c",
    clause: "ACI 318-19, Table 22.5.5.1 (§22.5.5.1)",
    intro:
      "Concrete shear strength for members without shear reinforcement. The engine uses expression (c) — the detailed expression with the reinforcement ratio — and caps it at the §22.5.5.1.1 upper limit.",
    formula:
      "V_c = 0.66 · λ_s · λ · ρ_w^(1/3) · √f'_c · b · d   ≤   0.42 · √f'_c · b · d",
    grids: [
      {
        caption: "V_c / (b·d) (MPa) from expression (c), λ_s = λ = 1",
        columns: ["ρ_w", "f'_c = 21 MPa", "f'_c = 28 MPa", "f'_c = 35 MPa", "f'_c = 42 MPa"],
        rows: [0.002, 0.005, 0.01, 0.015, 0.02].map((rho) => [
          rho,
          ...[21, 28, 35, 42].map((fc) =>
            Math.min(0.66 * Math.cbrt(rho) * Math.sqrt(fc), 0.42 * Math.sqrt(fc)).toFixed(2),
          ),
        ]),
      },
    ],
    notes: [
      "ρ_w = A_s/(b·d). λ is 1.0 for normalweight concrete; λ_s is the §22.5.5.1.3 size-effect factor, capped at 1.0 (λ_s = 1.0 for footings, §13.2.6.2).",
      "The engine now uses expression (c) of this table in every footing and DDM calculation — the detailed expression with the reinforcement ratio, capped at the §22.5.5.1.1 upper limit — and the table above shows the (c) values the calculations use.",
      "For members with shear reinforcement, V_s is added and φ·(V_c + V_s) is capped — see the calculation steps.",
    ],
    usedBy: [
      "struct.rc_slab",
      "struct.rc_slab_ddm",
      "struct.pad_footing",
      "struct.combined_footing",
      "struct.strip_footing",
      "struct.raft_foundation",
    ],
    source: aciSource(),
  },
  {
    slug: "aci-table-22-6-5-2",
    standard: "ACI 318",
    standardKey: "aci318",
    table: "Table 22.6.5.2",
    title: "Punching (two-way) shear strength v_c",
    clause: "ACI 318-19, Table 22.6.5.2 (§22.6.5.2)",
    intro:
      "Concrete punching-shear strength. The governing value is the smallest of the three expressions — the engine states which one governs in every calculation.",
    grids: [
      {
        caption: "v_c — smallest of the three governs",
        columns: ["Expression", "v_c"],
        rows: [
          ["(a)", "0.33·λ_s·λ·√f'_c"],
          ["(b)", "0.17·(1 + 2/β)·λ_s·λ·√f'_c"],
          ["(c)", "0.083·(2 + α_s·d/b_o)·λ_s·λ·√f'_c"],
        ],
      },
    ],
    notes: [
      "β is the ratio of the long to the short side of the column (or loaded area); α_s is 40 for interior columns, 30 for edge columns, 20 for corner columns; b_o is the critical-section perimeter.",
      "The critical section is at d/2 from the column face (§22.6.4.1).",
      "The engine now uses the smallest of all three expressions in every punching calculation, with the λ_s·λ factor in each one, and states which one governs.",
    ],
    usedBy: [
      "struct.rc_slab",
      "struct.rc_slab_ddm",
      "struct.pad_footing",
      "struct.combined_footing",
      "struct.strip_footing",
      "struct.raft_foundation",
      "geotech.pile_capacity",
    ],
    source: aciSource(),
  },
  {
    slug: "aci-table-24-4-3-2",
    standard: "ACI 318",
    standardKey: "aci318",
    table: "Table 24.4.3.2",
    title: "Shrinkage and temperature reinforcement",
    clause: "ACI 318-19, Table 24.4.3.2 (§24.4.3.2)",
    intro:
      "Minimum shrinkage and temperature steel for slabs. It is the ACI counterpart of the BS 8110 Table 3.25 minimum — the engine checks the ACI slab and footing calculations against it.",
    grids: [
      {
        caption: "Minimum ratio ρ_min = A_s / (b·h)",
        columns: ["Steel grade", "ρ_min"],
        rows: [
          ["Grade 60 (420 MPa)", "0.0018"],
          ["Other grades", "0.0018 · 420 / f_y, but not less than 0.0014"],
        ],
      },
    ],
    notes: [
      "The §7.6.1.1 minimum flexural steel is the same 0.0018·A_g and governs in the platform's worked slab (378.0 mm²/m).",
      "The engine applies max(0.0018·420/f_y, 0.0014) for f_y above 420 MPa (audit W2, corrected 2026-12-05) — at f_y = 500 MPa, ρ_min = 0.001512, so the worked slab minimum is 317.5 mm²/m, not 378.0.",
    ],
    usedBy: [
      "struct.pad_footing",
      "struct.combined_footing",
      "struct.strip_footing",
      "struct.raft_foundation",
      "struct.rc_slab",
      "geotech.pile_capacity",
    ],
    source: aciSource(),
  },
  {
    slug: "aci-table-7-3-1-1",
    standard: "ACI 318",
    standardKey: "aci318",
    table: "Table 7.3.1.1",
    title: "Minimum slab thickness for deflection",
    clause: "ACI 318-19, Table 7.3.1.1 (§7.3.1.1)",
    intro:
      "Minimum thickness h_min = span / divisor for one-way slabs not supporting partitions or finishes likely to be damaged by large deflections.",
    grids: [
      supportGrid("Minimum thickness", "h_min = span /", DEFLECTION_ACI_DIVISOR_7_3_1_1),
    ],
    notes: [
      "Worked example in the lessons: h_min = 200 mm against h = 210 mm.",
      "For slabs supporting partitions or finishes, the deflections must be calculated instead of using this table.",
    ],
    usedBy: ["struct.rc_slab"],
    source: aciSource(),
  },
  {
    slug: "aci-table-8-3-1-1",
    standard: "ACI 318",
    standardKey: "aci318",
    table: "Table 8.3.1.1",
    title: "DDM minimum thickness — no drop panels",
    clause: "ACI 318-19, Table 8.3.1.1 (§8.3.1.1)",
    intro:
      "Minimum slab thickness for two-way slabs designed by the direct design method, without drop panels. The divisor depends on the steel grade and on whether the panel is exterior or interior.",
    grids: [
      {
        caption: "h_min = longer clear span / divisor",
        columns: ["f_y (MPa)", "Exterior panel", "Interior panel"],
        rows: Object.entries(DDM_THICK_DIV_8_3_1_1).map(([fy, [ext, int]]) => [
          Number(fy),
          ext,
          int,
        ]),
      },
    ],
    notes: [
      "Other steel grades are not evaluated — the engine says so.",
      "Drop panels and edge beams change the divisors; this table is the no-drop-panel case only.",
    ],
    usedBy: ["struct.rc_slab_ddm"],
    source: aciSource(),
  },
  {
    slug: "aci-table-8-10-4-2",
    standard: "ACI 318",
    standardKey: "aci318",
    table: "Table 8.10.4.2",
    title: "DDM distribution of the total panel moment M_o",
    clause: "ACI 318-19, Table 8.10.4.2 (§8.10.4.2)",
    intro:
      "How the total static moment M_o of a panel is split between the negative and positive moments, for a flat plate without an edge beam. The column-strip shares are in §8.10.5/§8.10.6 (α_f1·l_2/l_1 = 0).",
    grids: [
      {
        caption: "Share of M_o",
        columns: ["Location", "End span", "Interior span"],
        rows: [
          ["Exterior negative", DDM_DIST_END_8_10_4_2.ext_neg, null],
          ["Positive", DDM_DIST_END_8_10_4_2.pos_end, DDM_DIST_INT_8_10_4_2.pos_int],
          ["Interior negative", DDM_DIST_END_8_10_4_2.int_neg, DDM_DIST_INT_8_10_4_2.neg_int],
        ],
      },
      {
        caption: "Column-strip share of each moment (§8.10.5/§8.10.6)",
        columns: ["Location", "Column-strip share"],
        rows: Object.entries(DDM_COL_SHARE_8_10_5_6).map(([key, v]) => [
          {
            ext_neg: "Exterior negative",
            pos_end: "Positive (end span)",
            int_neg: "Interior negative",
            neg_int: "Negative (interior span)",
            pos_int: "Positive (interior span)",
          }[key] ?? key,
          v,
        ]),
      },
    ],
    notes: [
      "End-span factors 0.26 / 0.52 / 0.70 are the flat-plate-without-edge-beam row of the table.",
      "The remainder of each moment goes to the middle strip.",
    ],
    usedBy: ["struct.rc_slab_ddm"],
    source: aciSource(),
  },
  // Phase 2, pass 2: steel (BS 5950 / EC3 / AISC), loads/seismic/wind
  // (ASCE 7 / EN 1991 / EN 1998 / EN 1990 / AASHTO), and geotech charts
  // plus remaining concrete (BS 8110 Table 3.12 and Figures, ACI 6.5.2,
  // IStructE 5.3). Each array lives in its own file; values verified
  // against the engine's dicts or three agreeing published sources —
  // see ~/workspace/omniciv-diagnosis/phase2-tables-pass2-evidence.md.
  ...TABLES_STEEL,
  ...TABLES_LOADS,
  ...TABLES_CHARTS,
];

export function getTable(slug: string): TablePage | undefined {
  return TABLES.find((t) => t.slug === slug);
}

export function tablesByStandard(standardKey: TablePage["standardKey"]) {
  return TABLES.filter((t) => t.standardKey === standardKey);
}

export function tableSlugs(): string[] {
  return TABLES.map((t) => t.slug);
}
