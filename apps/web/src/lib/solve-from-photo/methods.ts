import type { ComputeBody } from "@/lib/compute/run";
import { BEAM_EXAMPLE } from "@/lib/compute/beam-example";
import { PAD_FOOTING_EXAMPLE } from "@/lib/compute/pad-footing-example";
import { PILE_CAPACITY_EXAMPLE } from "@/lib/compute/pile-capacity-example";
import { RC_SLAB_EXAMPLE } from "@/lib/compute/rc-slab-example";
import { RC_SLAB_TWO_WAY_EXAMPLE } from "@/lib/compute/rc-slab-two-way-example";
import { RC_SLAB_DDM_EXAMPLE } from "@/lib/compute/rc-slab-ddm-example";
import { STEEL_BEAM_EXAMPLE } from "@/lib/compute/steel-beam-example";
import { RC_BEAM_FLEXURE_EXAMPLE } from "@/lib/compute/rc-beam-flexure-example";
import { MANNING_EXAMPLE } from "@/lib/compute/manning-example";
import { CIRCULAR_CURVE_EXAMPLE } from "@/lib/compute/circular-curve-example";
import { HYDRAULIC_JUMP_EXAMPLE } from "@/lib/compute/hydraulic-jump-example";
import { DO_SAG_EXAMPLE } from "@/lib/compute/do-sag-example";

/**
 * "Solve from a photo" — the v1 method vocabulary.
 *
 * Each spec is three things at once:
 *   1. the vocabulary the vision model extracts into (sent to the
 *      orchestrator's /extract endpoint),
 *   2. the confirmation form the user reviews and edits before any solve,
 *   3. the mapper from confirmed parameters to the wizard's own ComputeBody
 *      (same field names, same standard, same engine run as the wizard).
 *
 * Only methods with flat numeric inputs are in v1 — a photo question
 * whose method is not here comes back as methodKey "unknown" and the user
 * is told plainly to run it in the wizard instead. Defaults that the
 * confirmation form shows (pin + roller supports, rectangular section,
 * 20 m peg interval) are USER-CONFIRMED choices in the form, never
 * silently invented values: they are visible, editable, and the solve
 * only runs after the user presses Solve.
 */
export type PhotoParamKind = "number" | "text";

export type PhotoParam = {
  name: string;
  label: string;
  unit: string;
  required: boolean;
  kind: PhotoParamKind;
  /** Text params only: the allowed words, shown as a select. */
  options?: string[];
  /** Shown in the form when the photo did not give a value. */
  defaultValue?: number | string;
  hint?: string;
};

export type PhotoMethodSpec = {
  /** Wizard method key — what the orchestrator returns and the wizard uses. */
  key: string;
  /** Engine module key. */
  moduleKey: string;
  name: string;
  blurb: string;
  params: PhotoParam[];
  buildBody: (values: Record<string, number | string>, standard: string) => ComputeBody | null;
  /** Extra validity rule beyond required params (e.g. "at least one load"). */
  extraCheck?: (values: Record<string, number | string>) => string | null;
  /** Groups where at least one parameter must be known (the method picker
   * asks them in order; answering "none" moves to the next, never loops). */
  needsOneOf?: string[][];
};

/** The standard each method's engine module cites — the wizard's default. */
export const PHOTO_STANDARDS: Record<string, string> = {
  beam: BEAM_EXAMPLE.provenance.standard,
  "rc-beam-flexure": RC_BEAM_FLEXURE_EXAMPLE.provenance.standard,
  "pad-footing": PAD_FOOTING_EXAMPLE.provenance.standard,
  "pile-capacity": PILE_CAPACITY_EXAMPLE.provenance.standard,
  "rc-slab": RC_SLAB_EXAMPLE.provenance.standard,
  "rc-slab-two-way": RC_SLAB_TWO_WAY_EXAMPLE.provenance.standard,
  "rc-slab-ddm": RC_SLAB_DDM_EXAMPLE.provenance.standard,
  "steel-beam": STEEL_BEAM_EXAMPLE.provenance.standard,
  manning: MANNING_EXAMPLE.provenance.standard,
  "circular-curve": CIRCULAR_CURVE_EXAMPLE.provenance.standard,
  "hydraulic-jump": HYDRAULIC_JUMP_EXAMPLE.provenance.standard,
  "do-sag": DO_SAG_EXAMPLE.provenance.standard,
};

/** The standard each method's engine module cites — the wizard's default. */
export function photoStandard(spec: PhotoMethodSpec): string {
  return PHOTO_STANDARDS[spec.key] ?? "";
}

function num(v: number | string | undefined): number {
  return typeof v === "number" ? v : Number(v);
}

export const PHOTO_METHODS: PhotoMethodSpec[] = [
  {
    key: "beam",
    moduleKey: "struct.beam_simply_supported",
    name: "Simply-supported beam",
    blurb: "Reactions, shear & moment diagrams, deflection.",
    params: [
      { name: "span", label: "Span L", unit: "m", required: true, kind: "number" },
      { name: "udl", label: "Uniform load w", unit: "kN/m", required: false, kind: "number", defaultValue: 0 },
      { name: "pointLoad", label: "Point load P", unit: "kN", required: false, kind: "number", defaultValue: 0 },
      { name: "pointAt", label: "Point load at x", unit: "m", required: false, kind: "number", hint: "Defaults to midspan." },
      { name: "e", label: "Elastic modulus E", unit: "GPa", required: false, kind: "number", hint: "Needed for deflection — leave blank to skip it." },
      { name: "b", label: "Section width b", unit: "m", required: false, kind: "number" },
      { name: "h", label: "Section depth h", unit: "m", required: false, kind: "number" },
    ],
    buildBody: (v, standard) => {
      const span = num(v.span);
      const udl = num(v.udl);
      const p = num(v.pointLoad);
      if (!(span > 0)) return null;
      if (!(udl > 0 || p > 0)) return null;
      const at = Number.isFinite(num(v.pointAt)) && num(v.pointAt) > 0 ? num(v.pointAt) : span / 2;
      const body: ComputeBody = {
        module: "beam",
        span,
        udl: udl > 0 ? udl : null,
        pointLoads: p > 0 ? [{ magnitude: p, position: Math.min(Math.max(at, 0), span) }] : [],
        supports: [
          { position: 0, kind: "pin" },
          { position: span, kind: "roller" },
        ],
        distributedLoads: [],
        appliedMoments: [],
        standard,
      };
      const e = num(v.e);
      const b = num(v.b);
      const h = num(v.h);
      if (e > 0) {
        body.beamE = e;
        if (b > 0 && h > 0) body.beamSection = { shape: "rectangular", b, h };
      }
      return body;
    },
    extraCheck: (v) =>
      num(v.udl) > 0 || num(v.pointLoad) > 0
        ? null
        : "The beam needs at least one load — a uniform load or a point load.",
    needsOneOf: [["udl", "pointLoad"]],
  },
  {
    key: "rc-beam-flexure",
    moduleKey: "struct.rc_beam_flexure",
    name: "RC beam in flexure",
    blurb: "Moment capacity of a singly-reinforced rectangular section (EC2).",
    params: [
      { name: "b", label: "Section width b", unit: "mm", required: true, kind: "number" },
      { name: "d", label: "Effective depth d", unit: "mm", required: true, kind: "number" },
      { name: "fck", label: "Concrete fck", unit: "MPa", required: true, kind: "number" },
      { name: "fyk", label: "Steel fyk", unit: "MPa", required: true, kind: "number" },
      { name: "As", label: "Tension steel As", unit: "mm²", required: true, kind: "number" },
    ],
    buildBody: (v, standard) => {
      const b = num(v.b);
      const d = num(v.d);
      const fck = num(v.fck);
      const fyk = num(v.fyk);
      const As = num(v.As);
      if (!(b > 0 && d > 0 && fck > 0 && fyk > 0 && As > 0)) return null;
      return {
        module: "rc-beam-flexure",
        rcCode: "EC2",
        rcShape: "rectangular",
        rcSolveFor: "moment",
        b,
        d,
        fck,
        fyk,
        As,
        standard,
      };
    },
  },
  {
    key: "pad-footing",
    moduleKey: "struct.pad_footing",
    name: "Pad footing design",
    blurb: "Square pad footing sized from the column load and bearing pressure, bottom steel at the column face (BS 8110).",
    params: [
      { name: "N_Ed", label: "Column load N_Ed", unit: "kN", required: true, kind: "number" },
      { name: "q_allow", label: "Allowable bearing pressure q_allow", unit: "kPa", required: true, kind: "number" },
      { name: "bc", label: "Column width b_c", unit: "mm", required: true, kind: "number" },
      { name: "d", label: "Effective depth d", unit: "mm", required: true, kind: "number" },
      { name: "h", label: "Overall depth h", unit: "mm", required: false, kind: "number", hint: "Enables the gross-area minimum steel; leave blank to skip it." },
      { name: "fck", label: "Concrete f_cu", unit: "MPa", required: true, kind: "number" },
      { name: "fyk", label: "Steel f_y", unit: "MPa", required: true, kind: "number" },
    ],
    buildBody: (v, standard) => {
      const nEd = num(v.N_Ed);
      const qAllow = num(v.q_allow);
      const bc = num(v.bc);
      const d = num(v.d);
      const fck = num(v.fck);
      const fyk = num(v.fyk);
      if (!(nEd > 0 && qAllow > 0 && bc > 0 && d > 0 && fck > 0 && fyk > 0)) return null;
      const body: ComputeBody = {
        module: "pad-footing",
        pdCode: "BS8110",
        pdSolveFor: "design",
        pdNEd: nEd,
        pdQAllow: qAllow,
        pdBc: bc,
        pdD: d,
        fck,
        fyk,
        standard,
      };
      const h = num(v.h);
      if (h > 0) body.pdH = h;
      return body;
    },
  },
  {
    key: "rc-slab",
    moduleKey: "struct.rc_slab",
    name: "RC slab — one-way design",
    blurb: "One-way solid slab as a 1 m strip: span moment, required steel and deflection check (BS 8110).",
    params: [
      { name: "L", label: "Effective span L", unit: "mm", required: true, kind: "number" },
      { name: "w_Ed", label: "Total design load w_Ed", unit: "kN/m²", required: true, kind: "number", hint: "Total load including self-weight." },
      { name: "d", label: "Effective depth d", unit: "mm", required: true, kind: "number" },
      { name: "h", label: "Overall depth h", unit: "mm", required: false, kind: "number", hint: "Enables the gross-area minimum steel; leave blank to skip it." },
      { name: "fck", label: "Concrete f_cu", unit: "MPa", required: true, kind: "number" },
      { name: "fyk", label: "Steel f_y", unit: "MPa", required: true, kind: "number" },
    ],
    buildBody: (v, standard) => {
      const span = num(v.L);
      const wEd = num(v.w_Ed);
      const d = num(v.d);
      const fck = num(v.fck);
      const fyk = num(v.fyk);
      if (!(span > 0 && wEd > 0 && d > 0 && fck > 0 && fyk > 0)) return null;
      const body: ComputeBody = {
        module: "rc-slab",
        slCode: "BS8110",
        slSolveFor: "design",
        slSupport: "simply_supported",
        slL: span,
        slWEd: wEd,
        slD: d,
        fck,
        fyk,
        standard,
      };
      const h = num(v.h);
      if (h > 0) body.slH = h;
      return body;
    },
  },
  {
    key: "rc-slab-two-way",
    moduleKey: "struct.rc_slab_two_way",
    name: "RC slab — two-way design (coefficient tables)",
    blurb: "Two-way solid slab by the BS 8110 coefficient tables: moments in both directions, steel per direction, shear and deflection (BS 8110 only).",
    params: [
      { name: "edge", label: "Edge condition", unit: "", required: true, kind: "text", options: ["interior", "simply_supported", "one_short_edge_discontinuous", "one_long_edge_discontinuous", "two_adjacent_edges_discontinuous", "two_short_edges_discontinuous", "two_long_edges_discontinuous", "three_edges_discontinuous_one_long_continuous", "three_edges_discontinuous_one_short_continuous", "four_edges_discontinuous"], defaultValue: "interior", hint: "Table 3.14 panel type (or simply supported, Table 3.13)." },
      { name: "lx", label: "Short span l_x", unit: "mm", required: true, kind: "number", hint: "The shorter span; ly/lx must not exceed 2.0." },
      { name: "ly", label: "Long span l_y", unit: "mm", required: true, kind: "number" },
      { name: "w_Ed", label: "Total design load w_Ed", unit: "kN/m²", required: true, kind: "number", hint: "Total load including self-weight." },
      { name: "d", label: "Effective depth d", unit: "mm", required: true, kind: "number" },
      { name: "h", label: "Overall depth h", unit: "mm", required: false, kind: "number", hint: "Enables the Table 3.25 minimum steel; leave blank to skip it." },
      { name: "fck", label: "Concrete f_cu", unit: "MPa", required: true, kind: "number" },
      { name: "fyk", label: "Steel f_y", unit: "MPa", required: true, kind: "number" },
    ],
    buildBody: (v, standard) => {
      const lx = num(v.lx);
      const ly = num(v.ly);
      const wEd = num(v.w_Ed);
      const d = num(v.d);
      const fck = num(v.fck);
      const fyk = num(v.fyk);
      if (!(lx > 0 && ly > 0 && wEd > 0 && d > 0 && fck > 0 && fyk > 0)) return null;
      const edge = String(v.edge ?? "interior");
      const body: ComputeBody = {
        module: "rc-slab-two-way",
        twEdge: edge,
        twLx: lx,
        twLy: ly,
        twWEd: wEd,
        twD: d,
        fck,
        fyk,
        standard,
      };
      const h = num(v.h);
      if (h > 0) body.twH = h;
      return body;
    },
  },
  {
    key: "rc-slab-ddm",
    moduleKey: "struct.rc_slab_ddm",
    name: "RC slab — two-way design (ACI Direct Design Method)",
    blurb: "Two-way flat plate by the ACI 318 Direct Design Method: total static moment, strip distribution, steel per strip, beam and punching shear, minimum thickness (ACI 318 only, one direction per run).",
    params: [
      { name: "l1", label: "Span l_1 (direction of the moments)", unit: "mm", required: true, kind: "number", hint: "Centre-to-centre of supports." },
      { name: "l2", label: "Span l_2 (design-strip width)", unit: "mm", required: true, kind: "number", hint: "Longer/shorter must not exceed 2.0." },
      { name: "c1", label: "Column dimension c_1", unit: "mm", required: true, kind: "number" },
      { name: "c2", label: "Column dimension c_2", unit: "mm", required: true, kind: "number" },
      { name: "qu", label: "Total factored load q_u", unit: "kN/m²", required: true, kind: "number", hint: "Total factored uniformly distributed load." },
      { name: "D", label: "Unfactored dead load D", unit: "kN/m²", required: true, kind: "number", hint: "For the L/D ≤ 2 limit." },
      { name: "L", label: "Unfactored live load L", unit: "kN/m²", required: true, kind: "number", hint: "For the L/D ≤ 2 limit." },
      { name: "h", label: "Overall thickness h", unit: "mm", required: true, kind: "number" },
      { name: "d", label: "Effective depth d", unit: "mm", required: true, kind: "number" },
      { name: "fck", label: "Concrete f′_c", unit: "MPa", required: true, kind: "number" },
      { name: "fyk", label: "Steel f_y", unit: "MPa", required: true, kind: "number" },
    ],
    buildBody: (v, standard) => {
      const l1 = num(v.l1);
      const l2 = num(v.l2);
      const c1 = num(v.c1);
      const c2 = num(v.c2);
      const qu = num(v.qu);
      const D = num(v.D);
      const L = num(v.L);
      const h = num(v.h);
      const d = num(v.d);
      const fck = num(v.fck);
      const fyk = num(v.fyk);
      if (!(l1 > 0 && l2 > 0 && c1 > 0 && c2 > 0 && qu > 0 && h > 0 && d > 0 && fck > 0 && fyk > 0)) return null;
      if (!(D >= 0 && L >= 0)) return null;
      const body: ComputeBody = {
        module: "rc-slab-ddm",
        ddmL1: l1,
        ddmL2: l2,
        ddmC1: c1,
        ddmC2: c2,
        ddmQu: qu,
        ddmD: D,
        ddmL: L,
        ddmH: h,
        ddmDepth: d,
        fck,
        fyk,
        standard,
      };
      return body;
    },
  },
  {
    key: "pile-capacity",
    moduleKey: "geotech.pile_capacity",
    name: "Axial pile capacity (single pile)",
    blurb: "Single pile in clay (α-method) or sand (β-method): shaft + end-bearing capacity and utilisation (BS 8004).",
    params: [
      { name: "soil", label: "Soil model", unit: "", required: true, kind: "text", options: ["clay", "sand"], defaultValue: "clay" },
      { name: "D", label: "Pile diameter D", unit: "m", required: true, kind: "number" },
      { name: "L", label: "Pile length L", unit: "m", required: true, kind: "number" },
      { name: "Q", label: "Applied axial load Q", unit: "kN", required: false, kind: "number", hint: "Leave blank to report the capacity only; give Q to report utilisation too." },
      { name: "cu", label: "Undrained strength c_u (clay)", unit: "kPa", required: false, kind: "number", hint: "Shaft average; required for clay." },
      { name: "phi", label: "Friction angle φ′ (sand)", unit: "°", required: false, kind: "number", hint: "Required for sand." },
      { name: "gamma_eff", label: "Effective unit weight γ′ (sand)", unit: "kN/m³", required: false, kind: "number", hint: "Required for sand." },
      { name: "alpha", label: "Adhesion factor α (clay)", unit: "", required: false, kind: "number", hint: "0.7 for a bored pile in stiff clay; leave blank for the default." },
    ],
    extraCheck: (v) => {
      const soil = String(v.soil ?? "clay");
      if (soil === "sand") {
        if (!(num(v.phi) > 0 && num(v.gamma_eff) > 0)) return "Sand needs a friction angle φ′ and an effective unit weight γ′.";
        return null;
      }
      if (!(num(v.cu) > 0)) return "Clay needs an undrained strength c_u.";
      return null;
    },
    buildBody: (v, standard) => {
      const soil = String(v.soil ?? "clay") === "sand" ? "sand" : "clay";
      const D = num(v.D);
      const L = num(v.L);
      if (!(D > 0 && L > 0)) return null;
      const body: ComputeBody = {
        module: "pile-capacity",
        pcCode: "BS8004",
        pcSolveFor: "capacity",
        pcSoil: soil,
        pcD: D,
        pcL: L,
        standard,
      };
      const Q = num(v.Q);
      if (Q > 0) body.pcQ = Q;
      if (soil === "clay") {
        const cu = num(v.cu);
        if (!(cu > 0)) return null;
        body.pcCu = cu;
        const alpha = num(v.alpha);
        if (alpha > 0) body.pcAlpha = alpha;
      } else {
        const phi = num(v.phi);
        const gammaEff = num(v.gamma_eff);
        if (!(phi > 0 && gammaEff > 0)) return null;
        body.pcPhi = phi;
        body.pcGammaEff = gammaEff;
      }
      return body;
    },
  },
  {
    key: "steel-beam",
    moduleKey: "struct.steel_beam",
    name: "Steel beam — bending, buckling & deflection",
    blurb: "Hot-rolled I-section beam under a UDL: bending, lateral-torsional buckling and deflection check (BS 5950-1).",
    params: [
      { name: "L", label: "Span L", unit: "mm", required: true, kind: "number" },
      { name: "Lb", label: "Unrestrained length L_b", unit: "mm", required: false, kind: "number", hint: "Defaults to the span — leave blank if unrestrained for the full span." },
      { name: "w_Ed", label: "Design load w_Ed", unit: "kN/m", required: true, kind: "number", hint: "Total load including self-weight." },
      { name: "w_SLS", label: "Service load w_SLS", unit: "kN/m", required: false, kind: "number", hint: "Leave blank to skip the deflection check." },
      { name: "D", label: "Section depth D", unit: "mm", required: true, kind: "number" },
      { name: "bf", label: "Flange width b_f", unit: "mm", required: true, kind: "number" },
      { name: "tf", label: "Flange thickness t_f", unit: "mm", required: true, kind: "number" },
      { name: "tw", label: "Web thickness t_w", unit: "mm", required: true, kind: "number" },
      { name: "r", label: "Root radius r", unit: "mm", required: false, kind: "number", hint: "Used for the web depth and warping constant; estimated when blank." },
      { name: "A", label: "Area A", unit: "mm²", required: true, kind: "number" },
      { name: "Ix", label: "Second moment I_x", unit: "mm⁴", required: true, kind: "number" },
      { name: "Iy", label: "Second moment I_y", unit: "mm⁴", required: true, kind: "number" },
      { name: "Zx", label: "Elastic modulus Z_x", unit: "mm³", required: true, kind: "number" },
      { name: "Sx", label: "Plastic modulus S_x", unit: "mm³", required: true, kind: "number" },
      { name: "ry", label: "Radius of gyration r_y", unit: "mm", required: true, kind: "number" },
      { name: "J", label: "Torsion constant J", unit: "mm⁴", required: false, kind: "number", hint: "Estimated as Σbt³/3 when blank." },
      { name: "Cw", label: "Warping constant C_w", unit: "mm⁶", required: false, kind: "number", hint: "Estimated as I_y·h_o²/4 when blank." },
      { name: "fy", label: "Steel grade p_y / f_y", unit: "MPa", required: true, kind: "number" },
    ],
    buildBody: (v, standard) => {
      const span = num(v.L);
      const wEd = num(v.w_Ed);
      const d = num(v.D);
      const bf = num(v.bf);
      const tf = num(v.tf);
      const tw = num(v.tw);
      const a = num(v.A);
      const ix = num(v.Ix);
      const iy = num(v.Iy);
      const zx = num(v.Zx);
      const sx = num(v.Sx);
      const ry = num(v.ry);
      const fy = num(v.fy);
      if (!(span > 0 && wEd > 0 && d > 0 && bf > 0 && tf > 0 && tw > 0 && a > 0 && ix > 0 && iy > 0 && zx > 0 && sx > 0 && ry > 0 && fy > 0)) return null;
      const body: ComputeBody = {
        module: "steel-beam",
        sbCode: "BS5950",
        sbSolveFor: "check",
        sbSupport: "simply_supported",
        sbL: span,
        sbWEd: wEd,
        sbD: d,
        sbBf: bf,
        sbTf: tf,
        sbTw: tw,
        sbA: a,
        sbIx: ix,
        sbIy: iy,
        sbZx: zx,
        sbSx: sx,
        sbRy: ry,
        sbFy: fy,
        standard,
      };
      const lb = num(v.Lb);
      if (lb > 0) body.sbLb = lb;
      const wSls = num(v.w_SLS);
      if (wSls > 0) body.sbWSLS = wSls;
      const r = num(v.r);
      if (r > 0) body.sbR = r;
      const j = num(v.J);
      if (j > 0) body.sbJ = j;
      const cw = num(v.Cw);
      if (cw > 0) body.sbCw = cw;
      return body;
    },
  },
  {
    key: "manning",
    moduleKey: "hyd.manning",
    name: "Manning open channel",
    blurb: "Discharge for a rectangular or trapezoidal channel.",
    params: [
      { name: "shape", label: "Section shape", unit: "", required: true, kind: "text", options: ["rectangular", "trapezoidal"], defaultValue: "rectangular" },
      { name: "width", label: "Bottom width b", unit: "m", required: true, kind: "number" },
      { name: "depth", label: "Flow depth y", unit: "m", required: true, kind: "number" },
      { name: "sideSlope", label: "Side slope z (H:V)", unit: "", required: false, kind: "number", defaultValue: 0, hint: "Trapezoidal only — 0 for rectangular." },
      { name: "n", label: "Manning roughness n", unit: "", required: true, kind: "number" },
      { name: "slope", label: "Bed slope S", unit: "m/m", required: true, kind: "number" },
    ],
    buildBody: (v, standard) => {
      const shape = v.shape === "trapezoidal" ? "trapezoidal" : "rectangular";
      const width = num(v.width);
      const depth = num(v.depth);
      const z = num(v.sideSlope);
      const n = num(v.n);
      const slope = num(v.slope);
      if (!(width > 0 && depth > 0 && n > 0 && slope > 0)) return null;
      if (shape === "trapezoidal" && !(z > 0)) return null;
      return {
        module: "manning",
        channelShape: shape,
        solveFor: "Q",
        channelWidth: width,
        flowDepth: depth,
        sideSlope: shape === "trapezoidal" ? z : 0,
        roughness: n,
        bedSlope: slope,
        channelDiameter: 0,
        targetQ: 0,
        standard,
      };
    },
  },
  {
    key: "circular-curve",
    moduleKey: "svy.circular_curve",
    name: "Circular curve",
    blurb: "Tangent length, curve length, setting-out pegs.",
    params: [
      { name: "deflectionAngle", label: "Deflection angle Δ", unit: "°", required: true, kind: "number" },
      { name: "radius", label: "Radius R", unit: "m", required: true, kind: "number" },
      { name: "piStation", label: "PI chainage", unit: "m", required: true, kind: "number" },
      { name: "pegInterval", label: "Peg interval", unit: "m", required: true, kind: "number", defaultValue: 20 },
    ],
    buildBody: (v, standard) => {
      const delta = num(v.deflectionAngle);
      const radius = num(v.radius);
      const piStation = num(v.piStation);
      const interval = num(v.pegInterval);
      if (!(delta > 0 && delta < 180)) return null;
      if (!(radius > 0 && interval > 0)) return null;
      if (!Number.isFinite(piStation)) return null;
      return {
        module: "circular-curve",
        deflectionAngle: delta,
        radius,
        piStation,
        pegInterval: interval,
        lengthUnit: "m",
        standard,
      };
    },
  },
  {
    key: "hydraulic-jump",
    moduleKey: "hyd.hydraulic_jump",
    name: "Hydraulic jump",
    blurb: "Sequent depth, jump length, energy loss.",
    params: [
      { name: "y1", label: "Upstream depth y₁", unit: "m", required: true, kind: "number" },
      { name: "q", label: "Unit discharge q", unit: "m²/s", required: true, kind: "number" },
    ],
    buildBody: (v, standard) => {
      const y1 = num(v.y1);
      const q = num(v.q);
      if (!(y1 > 0 && q > 0)) return null;
      return { module: "hydraulic-jump", y1, q, g: 9.81, standard };
    },
  },
  {
    key: "do-sag",
    moduleKey: "env.do_sag",
    name: "Dissolved-oxygen sag",
    blurb: "Streeter–Phelps sag curve, critical deficit and distance.",
    params: [
      { name: "l0", label: "Ultimate BOD L₀", unit: "mg/L", required: true, kind: "number" },
      { name: "kd", label: "Deoxygenation rate k_d", unit: "1/day", required: true, kind: "number" },
      { name: "kr", label: "Reaeration rate k_r", unit: "1/day", required: true, kind: "number" },
      { name: "doSat", label: "Saturation DO", unit: "mg/L", required: true, kind: "number" },
      { name: "d0", label: "Initial deficit D₀", unit: "mg/L", required: false, kind: "number", defaultValue: 0 },
    ],
    buildBody: (v, standard) => {
      const l0 = num(v.l0);
      const kd = num(v.kd);
      const kr = num(v.kr);
      const doSat = num(v.doSat);
      if (!(l0 > 0 && kd > 0 && kr > 0 && doSat > 0)) return null;
      return {
        module: "do-sag",
        l0,
        d0: num(v.d0) >= 0 ? num(v.d0) : 0,
        kd,
        kr,
        doSat,
        velocity: null,
        standard,
      };
    },
  },
];

export function photoMethod(key: string | null | undefined): PhotoMethodSpec | null {
  if (!key) return null;
  return PHOTO_METHODS.find((m) => m.key === key) ?? null;
}

/** The method list as the orchestrator's /pick-method endpoint expects it. */
export function photoMethodsForPick(): {
  key: string;
  name: string;
  blurb: string;
  parameters: { name: string; label: string; unit: string; required: boolean }[];
  needsOneOf?: string[][];
}[] {
  return PHOTO_METHODS.map((m) => ({
    key: m.key,
    name: m.name,
    blurb: m.blurb,
    parameters: m.params.map((p) => ({
      name: p.name,
      label: p.label,
      unit: p.unit,
      required: p.required,
    })),
    ...(m.needsOneOf ? { needsOneOf: m.needsOneOf } : {}),
  }));
}

/** The method list as the orchestrator's /extract endpoint expects it. */
export function photoMethodsForExtract(): {
  key: string;
  name: string;
  parameters: { name: string; unit: string }[];
}[] {
  return PHOTO_METHODS.map((m) => ({
    key: m.key,
    name: m.name,
    parameters: m.params.map((p) => ({ name: p.name, unit: p.unit })),
  }));
}

/** Fill a fresh confirmation form from an extraction: known values in, everything else empty. */
export function valuesFromExtraction(
  spec: PhotoMethodSpec,
  parameters: { name: string; value: number | string }[],
): Record<string, number | string> {
  const values: Record<string, number | string> = {};
  for (const p of spec.params) {
    const found = parameters.find((x) => x.name === p.name);
    if (found !== undefined) {
      values[p.name] = found.value;
    } else if (p.defaultValue !== undefined) {
      values[p.name] = p.defaultValue;
    } else {
      values[p.name] = "";
    }
  }
  return values;
}

/** Which required parameters are still empty — these block the solve. */
export function missingRequired(
  spec: PhotoMethodSpec,
  values: Record<string, number | string>,
): string[] {
  return spec.params
    .filter((p) => p.required)
    .filter((p) => {
      const v = values[p.name];
      if (p.kind === "text") return typeof v !== "string" || !v.trim();
      return !(typeof v === "number" && Number.isFinite(v) && v > 0);
    })
    .map((p) => p.label);
}
