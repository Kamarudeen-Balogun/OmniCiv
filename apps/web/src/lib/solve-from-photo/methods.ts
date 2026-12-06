import type { ComputeBody } from "@/lib/compute/run";
import { BEAM_EXAMPLE } from "@/lib/compute/beam-example";
import { PAD_FOOTING_EXAMPLE } from "@/lib/compute/pad-footing-example";
import { STRIP_FOOTING_EXAMPLE } from "@/lib/compute/strip-footing-example";
import { RAFT_FOUNDATION_EXAMPLE } from "@/lib/compute/raft-foundation-example";
import { COMBINED_FOOTING_EXAMPLE } from "@/lib/compute/combined-footing-example";
import { PILE_CAPACITY_EXAMPLE } from "@/lib/compute/pile-capacity-example";
import { RC_SLAB_EXAMPLE } from "@/lib/compute/rc-slab-example";
import { RC_SLAB_TWO_WAY_EXAMPLE } from "@/lib/compute/rc-slab-two-way-example";
import { RC_SLAB_DDM_EXAMPLE } from "@/lib/compute/rc-slab-ddm-example";
import { STEEL_BEAM_EXAMPLE } from "@/lib/compute/steel-beam-example";
import { RC_BEAM_FLEXURE_EXAMPLE } from "@/lib/compute/rc-beam-flexure-example";
import { RC_BEAM_SHEAR_EXAMPLE } from "@/lib/compute/rc-beam-shear-example";
import { MANNING_EXAMPLE } from "@/lib/compute/manning-example";
import { CIRCULAR_CURVE_EXAMPLE } from "@/lib/compute/circular-curve-example";
import { HYDRAULIC_JUMP_EXAMPLE } from "@/lib/compute/hydraulic-jump-example";
import { DO_SAG_EXAMPLE } from "@/lib/compute/do-sag-example";
import { SETTLEMENT_EXAMPLE } from "@/lib/compute/settlement-example";
import { BAR_BENDING_SCHEDULE_EXAMPLE } from "@/lib/compute/bar-bending-schedule-example";
import { CONCRETE_MIX_DESIGN_EXAMPLE } from "@/lib/compute/concrete-mix-design-example";
import { EARTHWORK_VOLUMES_EXAMPLE } from "@/lib/compute/earthwork-volumes-example";
import { BEAM_DEFLECTION_EXAMPLE } from "@/lib/compute/beam-deflection-example";
import { WIND_LOAD_EXAMPLE } from "@/lib/compute/wind-load-example";
import { SEISMIC_BASE_SHEAR_EXAMPLE } from "@/lib/compute/seismic-base-shear-example";
import { STEEL_COLUMN_EXAMPLE } from "@/lib/compute/steel-column-example";
import { PUMP_SIZING_EXAMPLE } from "@/lib/compute/pump-sizing-example";
import { WATER_DEMAND_EXAMPLE } from "@/lib/compute/water-demand-example";
import { SEWER_DESIGN_EXAMPLE } from "@/lib/compute/sewer-design-example";
import { SPT_CORRELATION_EXAMPLE } from "@/lib/compute/spt-cpt-correlation-example";
import { PERMEABILITY_CONSTANT_HEAD_EXAMPLE } from "@/lib/compute/permeability-example";
import { CBR_EXAMPLE } from "@/lib/compute/cbr-example";
import { SIGHT_DISTANCE_EXAMPLE } from "@/lib/compute/sight-distance-example";
import { HIGHWAY_CAPACITY_EXAMPLE } from "@/lib/compute/highway-capacity-example";
import { SIGNAL_TIMING_EXAMPLE } from "@/lib/compute/signal-timing-example";
import { AGGREGATE_GRADING_EXAMPLE } from "@/lib/compute/aggregate-grading-example";
import { STEEL_TENSILE_EXAMPLE } from "@/lib/compute/steel-tensile-example";
import { SLUMP_EXAMPLE } from "@/lib/compute/slump-example";

/**
 * "Solve from a photo" — the FORM-SPEC registry for the 37 bulk-form
 * methods. This is NOT the chat's vocabulary any more: routing comes
 * from the live catalog via the orchestrator's /route-methods, joined
 * to these specs by engine moduleKey (see
 * lib/orchestrator/routed-methods.ts) — a method the catalog knows but
 * has no spec here is routable but not formable (routeOnly), and the
 * caller offers its wizard link instead of a form. What these specs
 * still own, for the 37 methods that have them:
 *   1. the vocabulary the vision model extracts into (sent to the
 *      orchestrator's /extract endpoint),
 *   2. the confirmation form the user reviews and edits before any solve,
 *   3. the mapper from confirmed parameters to the wizard's own ComputeBody
 *      (same field names, same standard, same engine run as the wizard).
 *
 * Only methods with flat numeric inputs are in v1 — a photo question
 * whose method is not here comes back as methodKey "unknown" and the user
 * is told plainly to run it in the wizard instead. The 19 methods added
 * 2026-12-06 (settlement, bar bending schedule, concrete mix design,
 * earthwork volumes, beam deflection, wind load, seismic base shear,
 * steel column, pump sizing, water demand, sewer design, SPT/CPT
 * correlation, permeability, CBR, sight distance, highway capacity,
 * signal timing, aggregate grading, steel tensile, slump) stretch that
 * "flat" rule to fixed numbered slots for their short lists (bar marks,
 * earthwork segments, signal phases, sieves) — the slots assemble into
 * the wizard's own row arrays in buildBody, so the engine run is still
 * the wizard's. Defaults that the confirmation form shows (pin + roller
 * supports, rectangular section, 20 m peg interval) are USER-CONFIRMED
 * choices in the form, never silently invented values: they are visible,
 * editable, and the solve only runs after the user presses Solve.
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
  /** Other names the extraction may return for this parameter (the
   *  photo's own wording — "M" for the design moment M_Ed). The
   *  vocabulary lists the canonical name, so this is a safety net, not
   *  the primary match. */
  aliases?: string[];
  /** Shown in the form when the photo did not give a value. */
  defaultValue?: number | string;
  hint?: string;
  /** Shown in place of the input when this parameter is the unfilled
   *  side of a satisfied needsOneOf group — i.e. the question already
   *  decided the direction, so this value is the outcome of the solve
   *  (or not needed at all), never something the user must fill in.
   *  Params without one stay editable inputs: a beam can carry both a
   *  uniform load and a point load, so neither side of that group is
   *  ever "settled". */
  settledNote?: string;
  /** This parameter takes the code-standard value when the user does not
   *  state it (e.g. f_cu / f_y) — the caller pre-fills it from the user's
   *  code and labels it as assumed, never as stated. */
  codeDefault?: boolean;
};

/** The design codes the chat can run a method under. */
export type DesignCode = "EC2" | "ACI" | "BS8110";

/** The code-standard strengths (the wizard's `standardStrengths`, same
 *  owner-confirmed numbers): BS 8110 f_cu 25 / f_y 460; EC2 f_ck 30 /
 *  f_yk 500; ACI f′_c 28 / f_y 420. The wizard keeps its own copy (it is
 *  not refactored here — the wizard file belongs to another worker); the
 *  numbers are stable and owner-confirmed, and any change must land in
 *  both places. */
export const CODE_STRENGTHS: Record<DesignCode, { fck: number; fyk: number }> = {
  BS8110: { fck: 25, fyk: 460 },
  EC2: { fck: 30, fyk: 500 },
  ACI: { fck: 28, fyk: 420 },
};

/** The wizard's region → code mapping: Nigeria → BS 8110, US → ACI 318,
 *  everything else (including an unset category) → EC2. */
export function codeForPracticeCategory(category: string | null | undefined): DesignCode {
  return category === "nigeria" ? "BS8110" : category === "us" ? "ACI" : "EC2";
}

export function codeLabel(code: DesignCode | string): string {
  return code === "BS8110" ? "BS 8110" : code === "ACI" ? "ACI 318" : code === "BS5950" ? "BS 5950" : code === "BS8004" ? "BS 8004" : "EC2";
}

/** The code's own word for the strength parameters — f_cu under BS 8110,
 *  f_ck under EC2, f′_c under ACI; f_y under BS 8110 / ACI, f_yk under EC2.
 *  Every other parameter keeps its static label. */
export function paramLabelForCode(name: string, label: string, code: DesignCode | string): string {
  if (name === "fck") {
    return code === "BS8110" ? "Concrete f_cu" : code === "ACI" ? "Concrete f′_c" : "Concrete f_ck";
  }
  if (name === "fyk") {
    return code === "BS8110" ? "Steel f_y" : code === "EC2" ? "Steel f_yk" : "Steel f_y";
  }
  return label;
}

/** The note shown with the bulk form when values were assumed from the
 *  user's code — plain words, naming the code and the region, and saying
 *  the values can be changed. `regionName` null means the practice
 *  category is not set: the code is stated explicitly instead of silently
 *  defaulting. */
export function buildAssumedNote(
  code: DesignCode | string,
  regionName: string | null,
  assumed: Record<string, number | string>,
  specs: PhotoMethodSpec[],
  methodKey: string,
): string {
  const spec = specs.find((m) => m.key === methodKey);
  const parts = Object.entries(assumed).map(([name, value]) => {
    const param = spec?.params.find((p) => p.name === name);
    const label = param ? paramLabelForCode(name, param.label, code) : name;
    const unit = param?.unit ? ` ${param.unit}` : "";
    return `${label} ${value}${unit}`;
  });
  const label = codeLabel(code);
  if (parts.length === 0) return "";
  if (regionName) {
    return `Assumed per ${label} for ${regionName} — ${parts.join(", ")}. Change any value that differs on your site.`;
  }
  return `Assumed per ${label} — your practice category isn't set, so these are the ${label} standard values. Change any value that differs on your site.`;
}

export type PhotoMethodSpec = {
  /** Wizard method key — what the orchestrator returns and the wizard uses. */
  key: string;
  /** Engine module key. */
  moduleKey: string;
  name: string;
  blurb: string;
  params: PhotoParam[];
  /** Choice family this method belongs to ("foundation" | "slab" | "beam") —
   *  set when a scenario can fit more than one method in the family and the
   *  type must be asked first. */
  family?: string;
  /** The code this method runs under in chat, for single-code methods
   *  ("BS8110" two-way slab, "ACI" DDM, "BS5950" steel beam, "BS8004"
   *  pile). Multi-code methods leave this unset and take the user's code. */
  code?: string;
  buildBody: (values: Record<string, number | string>, standard: string, code?: DesignCode) => ComputeBody | null;
  /** Extra validity rule beyond required params (e.g. "at least one load"). */
  extraCheck?: (values: Record<string, number | string>) => string | null;
  /** Groups where at least one parameter must be known (the method picker
   * asks them in order; answering "none" moves to the next, never loops). */
  needsOneOf?: string[][];
  /** One-line note naming which direction this solve takes (design vs
   *  analysis), shown on the confirm form when the inputs decide it —
   *  set only on methods with two solve-for directions. */
  modeNote?: (values: Record<string, number | string>) => string | null;
};

/** The standard each method's engine module cites — the wizard's default. */
export const PHOTO_STANDARDS: Record<string, string> = {
  beam: BEAM_EXAMPLE.provenance.standard,
  "rc-beam-flexure": RC_BEAM_FLEXURE_EXAMPLE.provenance.standard,
  "rc-beam-shear": RC_BEAM_SHEAR_EXAMPLE.provenance.standard,
  "pad-footing": PAD_FOOTING_EXAMPLE.provenance.standard,
  "strip-footing": STRIP_FOOTING_EXAMPLE.provenance.standard,
  "raft-foundation": RAFT_FOUNDATION_EXAMPLE.provenance.standard,
  "combined-footing": COMBINED_FOOTING_EXAMPLE.provenance.standard,
  "pile-capacity": PILE_CAPACITY_EXAMPLE.provenance.standard,
  "rc-slab": RC_SLAB_EXAMPLE.provenance.standard,
  "rc-slab-two-way": RC_SLAB_TWO_WAY_EXAMPLE.provenance.standard,
  "rc-slab-ddm": RC_SLAB_DDM_EXAMPLE.provenance.standard,
  "steel-beam": STEEL_BEAM_EXAMPLE.provenance.standard,
  manning: MANNING_EXAMPLE.provenance.standard,
  "circular-curve": CIRCULAR_CURVE_EXAMPLE.provenance.standard,
  "hydraulic-jump": HYDRAULIC_JUMP_EXAMPLE.provenance.standard,
  "do-sag": DO_SAG_EXAMPLE.provenance.standard,
  settlement: SETTLEMENT_EXAMPLE.provenance.standard,
  "bar-bending-schedule": BAR_BENDING_SCHEDULE_EXAMPLE.provenance.standard,
  "concrete-mix-design": CONCRETE_MIX_DESIGN_EXAMPLE.provenance.standard,
  "earthwork-volumes": EARTHWORK_VOLUMES_EXAMPLE.provenance.standard,
  "beam-deflection": BEAM_DEFLECTION_EXAMPLE.provenance.standard,
  "wind-load": WIND_LOAD_EXAMPLE.provenance.standard,
  "seismic-base-shear": SEISMIC_BASE_SHEAR_EXAMPLE.provenance.standard,
  "steel-column-bs5950": STEEL_COLUMN_EXAMPLE.provenance.standard,
  "pump-sizing": PUMP_SIZING_EXAMPLE.provenance.standard,
  "water-demand": WATER_DEMAND_EXAMPLE.provenance.standard,
  "sewer-design": SEWER_DESIGN_EXAMPLE.provenance.standard,
  "spt-cpt-correlation": SPT_CORRELATION_EXAMPLE.provenance.standard,
  permeability: PERMEABILITY_CONSTANT_HEAD_EXAMPLE.provenance.standard,
  cbr: CBR_EXAMPLE.provenance.standard,
  "sight-distance": SIGHT_DISTANCE_EXAMPLE.provenance.standard,
  "highway-capacity": HIGHWAY_CAPACITY_EXAMPLE.provenance.standard,
  "signal-timing": SIGNAL_TIMING_EXAMPLE.provenance.standard,
  "aggregate-grading": AGGREGATE_GRADING_EXAMPLE.provenance.standard,
  "steel-tensile": STEEL_TENSILE_EXAMPLE.provenance.standard,
  "slump-workability": SLUMP_EXAMPLE.provenance.standard,
};

/**
 * Choice families — groups of methods where a real engineer first asks
 * "which type?". When a scenario fits a family and does not name the type,
 * the orchestrator answers with the family's question instead of silently
 * picking one method. `fits` is the plain-words guidance for each option;
 * `keywords` are the words in a problem that count as naming the type
 * (the family word alone — "foundation", "slab", "beam" — never does);
 * `factors` are the choice-changing assumptions to ask about, with the
 * method parameter they map to when one exists (bearing capacity is
 * q_allow on every footing method). Only methods the engine can solve are
 * listed — a type with no method yet goes on the coverage audit, never in
 * the choice.
 */
export type FamilyFactor = { name: string; label: string; unit: string; param?: string };
export type FamilyOption = { methodKey: string; fits: string; keywords: string[] };
export type FamilyDescriptor = {
  id: string;
  question: string;
  factors: FamilyFactor[];
  options: FamilyOption[];
};

export const PHOTO_FAMILIES: FamilyDescriptor[] = [
  {
    id: "foundation",
    question: "What type of footing are you working on?",
    factors: [
      { name: "q_allow", label: "Soil bearing capacity", unit: "kPa", param: "q_allow" },
      { name: "soil_type", label: "Soil type", unit: "" },
      { name: "water_table", label: "Water table", unit: "" },
      { name: "loads", label: "Loads", unit: "" },
      { name: "settlement", label: "Settlement concerns", unit: "" },
      { name: "space", label: "Space constraints", unit: "" },
    ],
    options: [
      {
        methodKey: "pad-footing",
        fits: "A single column on firm soil with light to moderate loads — the usual choice for a small building.",
        keywords: ["pad", "isolated", "single column", "square footing", "pad footing"],
      },
      {
        methodKey: "strip-footing",
        fits: "A wall, or a row of close columns, carrying a line load.",
        keywords: ["strip", "wall footing", "continuous footing", "wall"],
      },
      {
        methodKey: "raft-foundation",
        fits: "Weak soil, heavy loads, or columns so close their pads would overlap — one slab under the whole building.",
        keywords: ["raft", "mat foundation", "mat footing", "raft foundation"],
      },
      {
        methodKey: "combined-footing",
        fits: "Two columns close together that need one footing between them.",
        keywords: ["combined", "two columns", "two close columns", "combined footing"],
      },
      {
        methodKey: "pile-capacity",
        fits: "A deep foundation — only when the soil cannot carry a footing at all.",
        keywords: ["pile", "piled", "deep foundation", "bored pile"],
      },
    ],
  },
  {
    id: "slab",
    question: "What type of slab is it?",
    factors: [
      { name: "spans", label: "Spans (short and long)", unit: "mm" },
      { name: "edge", label: "Edge / support condition", unit: "", param: "edge" },
      { name: "code", label: "Design code", unit: "" },
    ],
    options: [
      {
        methodKey: "rc-slab",
        fits: "One-way — the slab spans one way, on two opposite supports.",
        keywords: ["one-way", "one way", "one-way slab"],
      },
      {
        methodKey: "rc-slab-two-way",
        fits: "Two-way on beams, by the BS 8110 coefficient tables.",
        keywords: ["two-way", "two way", "two-way slab", "coefficient"],
      },
      {
        methodKey: "rc-slab-ddm",
        fits: "Two-way flat plate, by the ACI 318 Direct Design Method.",
        keywords: ["direct design", "ddm", "flat plate"],
      },
    ],
  },
  {
    id: "beam",
    question: "Analyse the beam, design its reinforcement, or check it in shear?",
    factors: [
      { name: "span", label: "Span", unit: "m", param: "span" },
      { name: "loads", label: "Loads", unit: "" },
    ],
    options: [
      {
        methodKey: "beam",
        fits: "Analyse — reactions, shear and moment diagrams, deflection.",
        keywords: ["simply supported", "simply-supported", "reactions", "shear force", "bending moment diagram", "deflection", "analyse", "analyze"],
      },
      {
        methodKey: "rc-beam-flexure",
        fits: "Design — moment capacity of the reinforced section.",
        keywords: ["moment capacity", "reinforcement", "flexure", "sagging", "design the beam", "size the reinforcement"],
      },
      {
        methodKey: "rc-beam-shear",
        fits: "Check shear — the links/stirrups this section needs for the design shear.",
        keywords: ["shear", "shear links", "stirrups", "links", "shear capacity", "check in shear", "check the beam in shear"],
      },
    ],
  },
];

/** The standard each method's engine module cites — the wizard's default. */
export function photoStandard(spec: PhotoMethodSpec): string {
  return PHOTO_STANDARDS[spec.key] ?? "";
}

function num(v: number | string | undefined): number {
  return typeof v === "number" ? v : Number(v);
}

/**
 * H1–H5 derivations for photo specs. Exam photos give component loads
 * (dead + imposed), h + cover + bar diameter, bars ("4T20"), or a section
 * designation — the same derivations the wizard offers. Each helper reads
 * the flat photo values and returns the shared ComputeBody fields, or
 * nothing when the photo did not give that derivation.
 *
 * - buildUpFields: dead + imposed component loads (the photo gives them as
 *   two totals; the engine splits them into the two components). spanMm /
 *   support / effect come from the spec (slab/steel-beam: "none" + the
 *   spec's own span/support; flexure: "moment"; shear: "shear").
 * - dFromFields: h + cover + bar diameter → d = h − cover − Ø/2 (one layer).
 * - barsField: a bar notation string → { text }.
 */
function buildUpFields(
  v: Record<string, number | string>,
  opts: { spanMm: number; support: string; effect: "none" | "moment" | "shear"; unit: string },
): Partial<ComputeBody> {
  const dead = num(v.dead_load);
  const imposed = num(v.imposed_load);
  if (!(dead > 0 || imposed > 0)) return {};
  const components: { label: string; kind: "dead" | "imposed"; value: number }[] = [];
  if (dead > 0) components.push({ label: "Dead load", kind: "dead", value: dead });
  if (imposed > 0) components.push({ label: "Imposed load", kind: "imposed", value: imposed });
  if (components.length === 0 || !(opts.spanMm > 0)) return {};
  return {
    lbComponents: components,
    lbSpanMm: opts.spanMm,
    lbSupport: opts.support,
    lbEffect: opts.effect,
  };
}

function dFromFields(v: Record<string, number | string>): Partial<ComputeBody> {
  const h = num(v.h);
  const cover = num(v.cover);
  const barDia = num(v.bar_dia);
  if (!(h > 0 && cover >= 0 && barDia > 0)) return {};
  return { dfH: h, dfCover: cover, dfBarDia: barDia, dfLayers: 1 };
}

function barsField(v: Record<string, number | string>): Partial<ComputeBody> {
  const text = String(v.bars ?? "").trim();
  return text ? { barsText: text } : {};
}

/**
 * H6–H13 derivations for photo specs. Exam photos give a single total UDL
 * + span, a design moment directly, or a section as dimensions — the same
 * derivations the wizard offers (run.ts maps the shared fields below into
 * the engine's span_load / section / direct-moment inputs).
 *
 * - spanLoadFields: a total uniform load w (kN/m) + span (mm on the photo)
 *   → { spW, spSpanM, spSupport }. Unlike buildUpFields, which splits dead
 *   + imposed components and factors them, span_load takes the UDL as given
 *   and converts it to the effect (wL²/8 moment, wL/2 shear). The effect
 *   itself is NOT a body field — the run.ts spec passes it to
 *   buildSpanLoad(b, effect) — so `effect` is accepted here only to name
 *   the conversion the caller wants.
 * - directMomentFields: a design moment given directly — steel_beam M_Ed
 *   → sbMEd, or the rc_slab pair M_span + M_sup → slMSpan/slMSup (both,
 *   0 allowed — a simply supported slab has no support moment). Only the
 *   keys the photo actually gave are emitted.
 * - sectionFields: section dimensions → { secShape, secB/secH } for a
 *   rectangle, { secShape: "circle", secD } for a circle — the fields
 *   run.ts buildSection reads. Used by beam-deflection; axial_stress
 *   still has no spec.
 */
function spanLoadFields(
  v: Record<string, number | string>,
  opts: { support: string; effect: "moment" | "shear" },
): Partial<ComputeBody> {
  const w = num(v.w);
  const spanMm = num(v.span);
  if (!(w > 0 && spanMm > 0)) return {};
  return { spW: w, spSpanM: spanMm / 1000, spSupport: opts.support };
}

function directMomentFields(v: Record<string, number | string>): Partial<ComputeBody> {
  const out: Partial<ComputeBody> = {};
  const mEd = num(v.M_Ed);
  if (mEd > 0) out.sbMEd = mEd;
  const hasMoment = (k: string) =>
    v[k] !== undefined && v[k] !== "" && Number.isFinite(num(v[k])) && num(v[k]) >= 0;
  if (hasMoment("M_span") && hasMoment("M_sup")) {
    out.slMSpan = num(v.M_span);
    out.slMSup = num(v.M_sup);
  }
  return out;
}

function sectionFields(v: Record<string, number | string>): Partial<ComputeBody> {
  const shape = v.section_shape === "circle" ? "circle" : "rectangle";
  if (shape === "circle") {
    const d = num(v.section_d);
    if (!(d > 0)) return {};
    return { secShape: shape, secD: d };
  }
  const b = num(v.section_b);
  const h = num(v.section_h);
  if (!(b > 0 && h > 0)) return {};
  return { secShape: shape, secB: b, secH: h };
}

export const PHOTO_METHODS: PhotoMethodSpec[] = [
  {
    key: "beam",
    moduleKey: "struct.beam_simply_supported",
    name: "Simply-supported beam",
    blurb: "Reactions, shear & moment diagrams, deflection.",
    family: "beam",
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
    blurb: "Moment capacity from given steel, or the steel required for a given design moment.",
    family: "beam",
    params: [
      { name: "b", label: "Section width b", unit: "mm", required: true, kind: "number" },
      { name: "b_unit", label: "Section width b unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "d", label: "Effective depth d", unit: "mm", required: false, kind: "number", hint: "Leave blank when the question gives h, cover and the bar size — d is derived." },
      { name: "d_unit", label: "Effective depth d unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "h", label: "Overall depth h", unit: "mm", required: false, kind: "number", hint: "With cover + bar size, d is derived as h − cover − Ø/2." },
      { name: "h_unit", label: "Overall depth h unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "cover", label: "Concrete cover", unit: "mm", required: false, kind: "number", hint: "With h + bar size, d is derived." },
      { name: "bar_dia", label: "Bar diameter Ø", unit: "mm", required: false, kind: "number", hint: "With h + cover, d is derived." },
      { name: "span", label: "Span L", unit: "mm", required: false, kind: "number", hint: "Needed only when the question gives component loads instead of a design moment." },
      { name: "dead_load", label: "Dead load (components)", unit: "kN/m", required: false, kind: "number", hint: "Self-weight + finishes + partitions as one dead total — combined with the imposed load instead of a direct M_Ed." },
      { name: "imposed_load", label: "Imposed load", unit: "kN/m", required: false, kind: "number", hint: "Combined with the dead load instead of a direct M_Ed." },
      { name: "w", label: "Total uniform load w", unit: "kN/m", required: false, kind: "number", aliases: ["udl"], hint: "The whole UDL as one total — converted to the design moment (wL²/8) instead of a direct M_Ed or component loads." },
      { name: "fck", label: "Concrete fck", unit: "MPa", required: true, kind: "number", codeDefault: true, aliases: ["f_cu"] },
      { name: "fck_unit", label: "Concrete fck unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
      { name: "fyk", label: "Steel fyk", unit: "MPa", required: true, kind: "number", codeDefault: true, aliases: ["f_y"] },
      { name: "fyk_unit", label: "Steel fyk unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
      // Either the steel or the moment — never both demanded, never either
      // invented. Steel given → analysis (moment capacity); moment given
      // → design (steel required). The needsOneOf group is what enforces
      // "at least one": the orchestrator's pick flow and missingRequired
      // both honour it, so neither side asks for the answer as an input.
      {
        name: "As",
        label: "Tension steel As",
        unit: "mm²",
        required: false,
        kind: "number",
        hint: "Leave blank when the question gives a design moment — the steel is then the answer.",
        settledNote:
          "The answer — calculated from the design moment. Clear the moment to enter steel instead.",
      },
      {
        name: "bars",
        label: "Tension steel as bars",
        unit: "",
        required: false,
        kind: "text",
        hint: "e.g. 4T20 — the question's own wording, converted to mm². Use this or A_s, not both.",
        settledNote:
          "The answer — calculated from the design moment. Clear the moment to enter bars instead.",
      },
      {
        name: "M_Ed",
        label: "Design moment M_Ed",
        unit: "kN·m",
        required: false,
        kind: "number",
        aliases: ["M"],
        hint: "Fill this instead of A_s when the question gives a moment and asks for the steel required.",
        settledNote:
          "Not needed — the steel given decides the solve. Clear the steel to design from a moment instead.",
      },
      { name: "M_Ed_unit", label: "Design moment M_Ed unit", unit: "", required: false, kind: "text", options: ["kN·m", "N·m"], defaultValue: "kN·m" },
    ],
    needsOneOf: [["As", "bars", "M_Ed", "dead_load", "w"]],
    buildBody: (v, standard, code) => {
      const b = num(v.b);
      const fck = num(v.fck);
      const fyk = num(v.fyk);
      const dFrom = dFromFields(v);
      const d = num(v.d);
      if (!(b > 0 && fck > 0 && fyk > 0)) return null;
      if (!(Object.keys(dFrom).length > 0 || d > 0)) return null;
      const As = num(v.As);
      const bars = barsField(v);
      const mEd = num(v.M_Ed);
      const buildup = buildUpFields(v, { spanMm: num(v.span), support: "simply_supported", effect: "moment", unit: "kN/m" });
      const spanLoad = spanLoadFields(v, { support: "simply_supported", effect: "moment" });
      // Steel given → analysis (the steel is known, the capacity is the
      // question). Moment given without steel → design (the steel is the
      // question). Both given: analysis — discarding given steel to
      // design would throw away what the question states.
      if (As > 0 || Object.keys(bars).length > 0) {
        return {
          module: "rc-beam-flexure",
          rcCode: code ?? "EC2",
          rcShape: "rectangular",
          rcSolveFor: "moment",
          b,
          ...(Object.keys(dFrom).length > 0 ? dFrom : { d }),
          fck,
          fyk,
          ...(As > 0 ? { As } : bars),
          ...(v.M_Ed_unit === "N·m" ? { rcMEdUnit: "N·m" } : {}),
          ...(v.b_unit === "m" ? { rcBUnit: "m" } : {}),
          ...(v.d_unit === "m" ? { rcDUnit: "m" } : {}),
          ...(v.fck_unit === "kPa" ? { rcFckUnit: "kPa" } : {}),
          ...(v.fyk_unit === "kPa" ? { rcFykUnit: "kPa" } : {}),
          ...(v.h_unit === "m" ? { rcHUnit: "m" } : {}),
          standard,
        };
      }
      if (mEd > 0 || Object.keys(buildup).length > 0 || Object.keys(spanLoad).length > 0) {
        return {
          module: "rc-beam-flexure",
          rcCode: code ?? "EC2",
          rcShape: "rectangular",
          rcSolveFor: "steel",
          ...(mEd > 0 ? { rcMEd: mEd } : {}),
          ...buildup,
          // A direct M_Ed wins over the span-load derivation — the engine
          // takes exactly one demand path, never both.
          ...(mEd > 0 ? {} : spanLoad),
          b,
          ...(Object.keys(dFrom).length > 0 ? dFrom : { d }),
          fck,
          fyk,
          ...(v.M_Ed_unit === "N·m" ? { rcMEdUnit: "N·m" } : {}),
          ...(v.b_unit === "m" ? { rcBUnit: "m" } : {}),
          ...(v.d_unit === "m" ? { rcDUnit: "m" } : {}),
          ...(v.fck_unit === "kPa" ? { rcFckUnit: "kPa" } : {}),
          ...(v.fyk_unit === "kPa" ? { rcFykUnit: "kPa" } : {}),
          ...(v.h_unit === "m" ? { rcHUnit: "m" } : {}),
          standard,
        };
      }
      return null;
    },
    modeNote: (v) => {
      const As = num(v.As);
      const mEd = num(v.M_Ed);
      if (As > 0 && mEd > 0) {
        return "Steel given — solving for the moment capacity M_Rd (analysis). Clear A_s to design for the steel instead.";
      }
      if (mEd > 0) {
        return `Design mode — solving for the tension steel A_s required for M_Ed ${mEd} kN·m.`;
      }
      if (As > 0) {
        return "Analysis — solving for the moment capacity M_Rd from the steel given.";
      }
      return null;
    },
  },
  {
    key: "rc-beam-shear",
    moduleKey: "struct.rc_beam_shear",
    name: "RC beam in shear",
    blurb: "Shear links of a reinforced section for a design shear.",
    family: "beam",
    params: [
      { name: "b", label: "Section width b", unit: "mm", required: true, kind: "number" },
      { name: "b_unit", label: "Section width b unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "d", label: "Effective depth d", unit: "mm", required: false, kind: "number", hint: "Leave blank when the question gives h, cover and the bar size — d is derived." },
      { name: "d_unit", label: "Effective depth d unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "h", label: "Overall depth h", unit: "mm", required: false, kind: "number", hint: "With cover + bar size, d is derived as h − cover − Ø/2." },
      { name: "cover", label: "Concrete cover", unit: "mm", required: false, kind: "number", hint: "With h + bar size, d is derived." },
      { name: "bar_dia", label: "Bar diameter Ø", unit: "mm", required: false, kind: "number", hint: "With h + cover, d is derived." },
      { name: "span", label: "Span L", unit: "mm", required: false, kind: "number", hint: "Needed only when the question gives component loads instead of a design shear." },
      { name: "dead_load", label: "Dead load (components)", unit: "kN/m", required: false, kind: "number", hint: "Self-weight + finishes + partitions as one dead total — combined with the imposed load instead of a direct V_Ed." },
      { name: "imposed_load", label: "Imposed load", unit: "kN/m", required: false, kind: "number", hint: "Combined with the dead load instead of a direct V_Ed." },
      { name: "w", label: "Total uniform load w", unit: "kN/m", required: false, kind: "number", aliases: ["udl"], hint: "The whole UDL as one total — converted to the design shear (wL/2) instead of a direct V_Ed or component loads." },
      { name: "V_Ed", label: "Design shear V_Ed", unit: "kN", required: false, kind: "number", hint: "Leave blank when the question gives component loads + a span — V_Ed is derived." },
      { name: "V_Ed_unit", label: "Design shear V_Ed unit", unit: "", required: false, kind: "text", options: ["kN", "N"], defaultValue: "kN" },
      { name: "fck", label: "Concrete fck", unit: "MPa", required: true, kind: "number", codeDefault: true, aliases: ["f_cu"] },
      { name: "fck_unit", label: "Concrete fck unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
      { name: "fyk", label: "Steel fyk", unit: "MPa", required: true, kind: "number", codeDefault: true, aliases: ["f_y"] },
      { name: "fyk_unit", label: "Steel fyk unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
      {
        name: "Asl",
        label: "Longitudinal steel Asl",
        unit: "mm²",
        required: false,
        kind: "number",
        hint: "Needed for the BS 8110 concrete shear stress; for EC2 it sets the concrete-alone resistance. Give bars instead when the question states them.",
      },
      {
        name: "bars",
        label: "Longitudinal steel as bars",
        unit: "",
        required: false,
        kind: "text",
        hint: "e.g. 4T20 — the question's own wording, converted to mm². Use this or A_sl, not both.",
      },
    ],
    needsOneOf: [["V_Ed", "dead_load", "w"], ["Asl", "bars"]],
    buildBody: (v, standard, code) => {
      const b = num(v.b);
      const fck = num(v.fck);
      const fyk = num(v.fyk);
      const dFrom = dFromFields(v);
      const d = num(v.d);
      if (!(b > 0 && fck > 0 && fyk > 0)) return null;
      if (!(Object.keys(dFrom).length > 0 || d > 0)) return null;
      const vEd = num(v.V_Ed);
      const buildup = buildUpFields(v, { spanMm: num(v.span), support: "simply_supported", effect: "shear", unit: "kN/m" });
      const spanLoad = spanLoadFields(v, { support: "simply_supported", effect: "shear" });
      if (!(vEd > 0 || Object.keys(buildup).length > 0 || Object.keys(spanLoad).length > 0)) return null;
      const asl = num(v.Asl);
      const bars = String(v.bars ?? "").trim();
      if (!(asl > 0 || bars)) return null;
      const body: ComputeBody = {
        module: "rc-beam-shear",
        rsCode: code ?? "EC2",
        rsShape: "rectangular",
        rsSolveFor: "links",
        b,
        ...(Object.keys(dFrom).length > 0 ? dFrom : { rsD: d }),
        ...(vEd > 0 ? { rsVEd: vEd } : {}),
        ...buildup,
        // A direct V_Ed wins over the span-load derivation — the engine
        // takes exactly one demand path, never both.
        ...(vEd > 0 ? {} : spanLoad),
        fck,
        fyk,
        standard,
      };
      if (asl > 0) body.rsAsl = asl;
      else body.barsTextAsl = bars;
            // H13 units
      if (v.V_Ed_unit === "N") body.rsVEdUnit = "N";
      if (v.b_unit === "m") body.rsBUnit = "m";
      if (v.d_unit === "m") body.rsDUnit = "m";
      if (v.fck_unit === "kPa") body.rsFckUnit = "kPa";
      if (v.fyk_unit === "kPa") body.rsFykUnit = "kPa";
return body;
    },
  },
  {
    key: "pad-footing",
    moduleKey: "struct.pad_footing",
    name: "Pad footing design",
    blurb: "Square pad footing sized from the column load and bearing pressure, bottom steel at the column face.",
    family: "foundation",
    params: [
      { name: "N_Ed", label: "Column load N_Ed", unit: "kN", required: false, kind: "number", hint: "Leave blank when the question gives the dead + imposed column loads — they are combined instead." },
      { name: "N_Ed_unit", label: "Column load N_Ed unit", unit: "", required: false, kind: "text", options: ["kN", "N"], defaultValue: "kN" },
      { name: "dead_load", label: "Dead column load", unit: "kN", required: false, kind: "number", hint: "Combined with the imposed load instead of a direct N_Ed." },
      { name: "imposed_load", label: "Imposed column load", unit: "kN", required: false, kind: "number", hint: "Combined with the dead load instead of a direct N_Ed." },
      { name: "q_allow", label: "Allowable bearing pressure q_allow", unit: "kPa", required: true, kind: "number" },
      { name: "q_allow_unit", label: "Allowable bearing pressure q_allow unit", unit: "", required: false, kind: "text", options: ["kPa", "MPa"], defaultValue: "kPa" },
      { name: "bc", label: "Column width b_c", unit: "mm", required: true, kind: "number" },
      { name: "bc_unit", label: "Column width b_c unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "d", label: "Effective depth d", unit: "mm", required: false, kind: "number", hint: "Leave blank when the question gives h, cover and the bar size — d is derived." },
      { name: "d_unit", label: "Effective depth d unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "h", label: "Overall depth h", unit: "mm", required: false, kind: "number", hint: "Enables the gross-area minimum steel; with cover + bar size, d is derived as h − cover − Ø/2." },
      { name: "h_unit", label: "Overall depth h unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "cover", label: "Concrete cover", unit: "mm", required: false, kind: "number", hint: "With h + bar size, d is derived." },
      { name: "bar_dia", label: "Bar diameter Ø", unit: "mm", required: false, kind: "number", hint: "With h + cover, d is derived." },
      { name: "fck", label: "Concrete f_cu", unit: "MPa", required: true, kind: "number", codeDefault: true },
      { name: "fck_unit", label: "Concrete f_cu unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
      { name: "fyk", label: "Steel f_y", unit: "MPa", required: true, kind: "number", codeDefault: true },
      { name: "fyk_unit", label: "Steel f_y unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
    ],
    needsOneOf: [["N_Ed", "dead_load"]],
    buildBody: (v, standard, code) => {
      const qAllow = num(v.q_allow);
      const bc = num(v.bc);
      const fck = num(v.fck);
      const fyk = num(v.fyk);
      const dFrom = dFromFields(v);
      const d = num(v.d);
      if (!(qAllow > 0 && bc > 0 && fck > 0 && fyk > 0)) return null;
      if (!(Object.keys(dFrom).length > 0 || d > 0)) return null;
      const nEd = num(v.N_Ed);
      // A pad's build-up has no span: the column loads are already effects
      // (kN), so the components combine without a span.
      const dead = num(v.dead_load);
      const imposed = num(v.imposed_load);
      const buildup =
        dead > 0 || imposed > 0
          ? {
              lbComponents: [
                ...(dead > 0 ? [{ label: "Dead load", kind: "dead" as const, value: dead }] : []),
                ...(imposed > 0 ? [{ label: "Imposed load", kind: "imposed" as const, value: imposed }] : []),
              ],
              lbEffect: "none" as const,
            }
          : {};
      if (!(nEd > 0 || Object.keys(buildup).length > 0)) return null;
      const body: ComputeBody = {
        module: "pad-footing",
        pdCode: code ?? "BS8110",
        pdSolveFor: "design",
        ...(nEd > 0 ? { pdNEd: nEd } : {}),
        ...buildup,
        pdQAllow: qAllow,
        pdBc: bc,
        ...(Object.keys(dFrom).length > 0 ? dFrom : { pdD: d }),
        fck,
        fyk,
        standard,
      };
      const h = num(v.h);
      if (h > 0) body.pdH = h;
            // H13 units
      if (v.N_Ed_unit === "N") body.pdNEdUnit = "N";
      if (v.bc_unit === "m") body.pdBcUnit = "m";
      if (v.d_unit === "m") body.pdDUnit = "m";
      if (v.fck_unit === "kPa") body.pdFckUnit = "kPa";
      if (v.fyk_unit === "kPa") body.pdFykUnit = "kPa";
      if (v.h_unit === "m") body.pdHUnit = "m";
      if (v.q_allow_unit === "MPa") body.pdQAllowUnit = "MPa";
return body;
    },
  },
  {
    key: "strip-footing",
    moduleKey: "struct.strip_footing",
    name: "Strip footing design",
    blurb: "Continuous wall footing per 1 m run, sized from the wall line load and bearing pressure, bottom steel at the wall face.",
    family: "foundation",
    params: [
      { name: "N_Ed", label: "Wall line load N_Ed", unit: "kN/m", required: true, kind: "number" },
      { name: "N_Ed_unit", label: "Wall line load N_Ed unit", unit: "", required: false, kind: "text", options: ["kN/m", "N/m"], defaultValue: "kN/m" },
      { name: "q_allow", label: "Allowable bearing pressure q_allow", unit: "kPa", required: true, kind: "number" },
      { name: "q_allow_unit", label: "Allowable bearing pressure q_allow unit", unit: "", required: false, kind: "text", options: ["kPa", "MPa"], defaultValue: "kPa" },
      { name: "t", label: "Wall thickness t", unit: "mm", required: true, kind: "number" },
      { name: "t_unit", label: "Wall thickness t unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "d", label: "Effective depth d", unit: "mm", required: true, kind: "number" },
      { name: "d_unit", label: "Effective depth d unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "h", label: "Overall depth h", unit: "mm", required: false, kind: "number", hint: "Enables the gross-area minimum steel; leave blank to skip it." },
      { name: "h_unit", label: "Overall depth h unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "fck", label: "Concrete f_cu", unit: "MPa", required: true, kind: "number", codeDefault: true },
      { name: "fck_unit", label: "Concrete f_cu unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
      { name: "fyk", label: "Steel f_y", unit: "MPa", required: true, kind: "number", codeDefault: true },
      { name: "fyk_unit", label: "Steel f_y unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
    ],
    buildBody: (v, standard, code) => {
      const nEd = num(v.N_Ed);
      const qAllow = num(v.q_allow);
      const t = num(v.t);
      const d = num(v.d);
      const fck = num(v.fck);
      const fyk = num(v.fyk);
      if (!(nEd > 0 && qAllow > 0 && t > 0 && d > 0 && fck > 0 && fyk > 0)) return null;
      const body: ComputeBody = {
        module: "strip-footing",
        stCode: code ?? "BS8110",
        stSolveFor: "design",
        stNEd: nEd,
        stQAllow: qAllow,
        stT: t,
        stD: d,
        fck,
        fyk,
        standard,
      };
      const h = num(v.h);
      if (h > 0) body.stH = h;
            // H13 units
      if (v.N_Ed_unit === "N/m") body.stNEdUnit = "N/m";
      if (v.d_unit === "m") body.stDUnit = "m";
      if (v.fck_unit === "kPa") body.stFckUnit = "kPa";
      if (v.fyk_unit === "kPa") body.stFykUnit = "kPa";
      if (v.h_unit === "m") body.stHUnit = "m";
      if (v.q_allow_unit === "MPa") body.stQAllowUnit = "MPa";
      if (v.t_unit === "m") body.stTUnit = "m";
return body;
    },
  },
  {
    key: "raft-foundation",
    moduleKey: "struct.raft_foundation",
    name: "Raft foundation design",
    blurb: "Rigid raft under the whole building, sized from the total load and bearing pressure, bottom steel at the governing column face.",
    family: "foundation",
    params: [
      { name: "N_total", label: "Total load N_total", unit: "kN", required: true, kind: "number", hint: "The sum of all column loads — not one column." },
      { name: "N_total_unit", label: "Total load N_total unit", unit: "", required: false, kind: "text", options: ["kN", "N"], defaultValue: "kN" },
      { name: "q_allow", label: "Allowable bearing pressure q_allow", unit: "kPa", required: true, kind: "number" },
      { name: "q_allow_unit", label: "Allowable bearing pressure q_allow unit", unit: "", required: false, kind: "text", options: ["kPa", "MPa"], defaultValue: "kPa" },
      { name: "N_col", label: "Governing column load N_col", unit: "kN", required: true, kind: "number", hint: "The largest single column load." },
      { name: "N_col_unit", label: "Governing column load N_col unit", unit: "", required: false, kind: "text", options: ["kN", "N"], defaultValue: "kN" },
      { name: "bc", label: "Governing column width b_c", unit: "mm", required: true, kind: "number" },
      { name: "bc_unit", label: "Governing column width b_c unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "edge_B", label: "Edge distance e_B", unit: "mm", required: true, kind: "number", hint: "Column face to raft edge, B-direction." },
      { name: "edge_B_unit", label: "Edge distance e_B unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "edge_L", label: "Edge distance e_L", unit: "mm", required: true, kind: "number", hint: "Column face to raft edge, L-direction." },
      { name: "edge_L_unit", label: "Edge distance e_L unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "d", label: "Effective depth d", unit: "mm", required: true, kind: "number" },
      { name: "d_unit", label: "Effective depth d unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "h", label: "Overall depth h", unit: "mm", required: false, kind: "number", hint: "Enables the gross-area minimum steel; leave blank to skip it." },
      { name: "h_unit", label: "Overall depth h unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "aspect_ratio", label: "Plan aspect ratio L/B", unit: "", required: false, kind: "number", defaultValue: 1, hint: "1.0 is a square plan." },
      { name: "fck", label: "Concrete f_cu", unit: "MPa", required: true, kind: "number", codeDefault: true },
      { name: "fck_unit", label: "Concrete f_cu unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
      { name: "fyk", label: "Steel f_y", unit: "MPa", required: true, kind: "number", codeDefault: true },
      { name: "fyk_unit", label: "Steel f_y unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
    ],
    buildBody: (v, standard, code) => {
      const nTotal = num(v.N_total);
      const qAllow = num(v.q_allow);
      const nCol = num(v.N_col);
      const bc = num(v.bc);
      const edgeB = num(v.edge_B);
      const edgeL = num(v.edge_L);
      const d = num(v.d);
      const fck = num(v.fck);
      const fyk = num(v.fyk);
      if (!(nTotal > 0 && qAllow > 0 && nCol > 0 && bc > 0 && edgeB > 0 && edgeL > 0 && d > 0 && fck > 0 && fyk > 0)) return null;
      if (!(nCol <= nTotal)) return null;
      const body: ComputeBody = {
        module: "raft-foundation",
        rfCode: code ?? "BS8110",
        rfSolveFor: "design",
        rfNTotal: nTotal,
        rfQAllow: qAllow,
        rfNCol: nCol,
        rfBc: bc,
        rfEdgeB: edgeB,
        rfEdgeL: edgeL,
        rfD: d,
        fck,
        fyk,
        standard,
      };
      const h = num(v.h);
      if (h > 0) body.rfH = h;
      const ar = num(v.aspect_ratio);
      if (ar > 0) body.rfAspectRatio = ar;
            // H13 units
      if (v.N_col_unit === "N") body.rfNColUnit = "N";
      if (v.N_total_unit === "N") body.rfNTotalUnit = "N";
      if (v.bc_unit === "m") body.rfBcUnit = "m";
      if (v.d_unit === "m") body.rfDUnit = "m";
      if (v.edge_B_unit === "m") body.rfEdgeBUnit = "m";
      if (v.edge_L_unit === "m") body.rfEdgeLUnit = "m";
      if (v.fck_unit === "kPa") body.rfFckUnit = "kPa";
      if (v.fyk_unit === "kPa") body.rfFykUnit = "kPa";
      if (v.h_unit === "m") body.rfHUnit = "m";
      if (v.q_allow_unit === "MPa") body.rfQAllowUnit = "MPa";
return body;
    },
  },
  {
    key: "combined-footing",
    moduleKey: "struct.combined_footing",
    name: "Combined footing design",
    blurb: "One rectangular footing for two close columns, sized from both loads and the bearing pressure.",
    family: "foundation",
    params: [
      { name: "shape", label: "Footing shape", unit: "", required: true, kind: "text", options: ["rectangular", "trapezoidal"], defaultValue: "rectangular" },
      { name: "N1", label: "Column 1 load N_1", unit: "kN", required: true, kind: "number", hint: "The left-hand column." },
      { name: "N1_unit", label: "Column 1 load N_1 unit", unit: "", required: false, kind: "text", options: ["kN", "N"], defaultValue: "kN" },
      { name: "N2", label: "Column 2 load N_2", unit: "kN", required: true, kind: "number", hint: "The right-hand column." },
      { name: "N2_unit", label: "Column 2 load N_2 unit", unit: "", required: false, kind: "text", options: ["kN", "N"], defaultValue: "kN" },
      { name: "s", label: "Column spacing s", unit: "mm", required: true, kind: "number", hint: "Centre to centre." },
      { name: "s_unit", label: "Column spacing s unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "q_allow", label: "Allowable bearing pressure q_allow", unit: "kPa", required: true, kind: "number" },
      { name: "q_allow_unit", label: "Allowable bearing pressure q_allow unit", unit: "", required: false, kind: "text", options: ["kPa", "MPa"], defaultValue: "kPa" },
      { name: "bc1", label: "Column 1 width b_c1", unit: "mm", required: true, kind: "number" },
      { name: "bc1_unit", label: "Column 1 width b_c1 unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "bc2", label: "Column 2 width b_c2", unit: "mm", required: false, kind: "number", hint: "Defaults to column 1." },
      { name: "bc2_unit", label: "Column 2 width b_c2 unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "d", label: "Effective depth d", unit: "mm", required: true, kind: "number" },
      { name: "d_unit", label: "Effective depth d unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "h", label: "Overall depth h", unit: "mm", required: false, kind: "number", hint: "Enables the gross-area minimum steel; leave blank to skip it." },
      { name: "h_unit", label: "Overall depth h unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "fck", label: "Concrete f_cu", unit: "MPa", required: true, kind: "number", codeDefault: true },
      { name: "fck_unit", label: "Concrete f_cu unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
      { name: "fyk", label: "Steel f_y", unit: "MPa", required: true, kind: "number", codeDefault: true },
      { name: "fyk_unit", label: "Steel f_y unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
    ],
    buildBody: (v, standard, code) => {
      const shape = v.shape === "trapezoidal" ? "trapezoidal" : "rectangular";
      const n1 = num(v.N1);
      const n2 = num(v.N2);
      const s = num(v.s);
      const qAllow = num(v.q_allow);
      const bc1 = num(v.bc1);
      const d = num(v.d);
      const fck = num(v.fck);
      const fyk = num(v.fyk);
      if (!(n1 > 0 && n2 > 0 && s > 0 && qAllow > 0 && bc1 > 0 && d > 0 && fck > 0 && fyk > 0)) return null;
      const body: ComputeBody = {
        module: "combined-footing",
        cbCode: code ?? "BS8110",
        cbSolveFor: "design",
        cbShape: shape,
        cbN1: n1,
        cbN2: n2,
        cbS: s,
        cbQAllow: qAllow,
        cbBc1: bc1,
        cbD: d,
        fck,
        fyk,
        standard,
      };
      const bc2 = num(v.bc2);
      if (bc2 > 0) body.cbBc2 = bc2;
      const h = num(v.h);
      if (h > 0) body.cbH = h;
            // H13 units
      if (v.N1_unit === "N") body.cbN1Unit = "N";
      if (v.N2_unit === "N") body.cbN2Unit = "N";
      if (v.bc1_unit === "m") body.cbBc1Unit = "m";
      if (v.bc2_unit === "m") body.cbBc2Unit = "m";
      if (v.d_unit === "m") body.cbDUnit = "m";
      if (v.fck_unit === "kPa") body.cbFckUnit = "kPa";
      if (v.fyk_unit === "kPa") body.cbFykUnit = "kPa";
      if (v.h_unit === "m") body.cbHUnit = "m";
      if (v.q_allow_unit === "MPa") body.cbQAllowUnit = "MPa";
      if (v.s_unit === "m") body.cbSUnit = "m";
return body;
    },
  },
  {
    key: "rc-slab",
    moduleKey: "struct.rc_slab",
    name: "RC slab — one-way design",
    blurb: "One-way solid slab as a 1 m strip: span moment, required steel and deflection check.",
    family: "slab",
    params: [
      { name: "L", label: "Effective span L", unit: "mm", required: true, kind: "number" },
      { name: "L_unit", label: "Effective span L unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "w_Ed", label: "Total design load w_Ed", unit: "kN/m²", required: false, kind: "number", hint: "Total load including self-weight. Leave blank when the question gives the component loads — they are combined instead." },
      { name: "w_Ed_unit", label: "Total design load w_Ed unit", unit: "", required: false, kind: "text", options: ["kN/m²", "N/m²"], defaultValue: "kN/m²" },
      { name: "dead_load", label: "Dead load (components)", unit: "kN/m²", required: false, kind: "number", hint: "Self-weight + finishes + partitions as one dead total — combined with the imposed load instead of a direct w_Ed." },
      { name: "imposed_load", label: "Imposed load", unit: "kN/m²", required: false, kind: "number", hint: "Combined with the dead load instead of a direct w_Ed." },
      { name: "M_span", label: "Design span moment M_span", unit: "kN·m/m", required: false, kind: "number", hint: "Given directly with M_sup — the steel is sized for these moments instead of deriving them from the load." },
      { name: "M_span_unit", label: "Design span moment M_span unit", unit: "", required: false, kind: "text", options: ["kN·m/m", "N·m/m"], defaultValue: "kN·m/m" },
      { name: "M_sup", label: "Design support moment M_sup", unit: "kN·m/m", required: false, kind: "number", hint: "Given directly with M_span (0 is allowed — a simply supported slab has no support moment)." },
      { name: "M_sup_unit", label: "Design support moment M_sup unit", unit: "", required: false, kind: "text", options: ["kN·m/m", "N·m/m"], defaultValue: "kN·m/m" },
      { name: "d", label: "Effective depth d", unit: "mm", required: false, kind: "number", hint: "Leave blank when the question gives h, cover and the bar size — d is derived." },
      { name: "d_unit", label: "Effective depth d unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "h", label: "Overall depth h", unit: "mm", required: false, kind: "number", hint: "Enables the gross-area minimum steel; with cover + bar size, d is derived as h − cover − Ø/2." },
      { name: "h_unit", label: "Overall depth h unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "cover", label: "Concrete cover", unit: "mm", required: false, kind: "number", hint: "With h + bar size, d is derived." },
      { name: "bar_dia", label: "Bar diameter Ø", unit: "mm", required: false, kind: "number", hint: "With h + cover, d is derived." },
      { name: "fck", label: "Concrete f_cu", unit: "MPa", required: true, kind: "number", codeDefault: true },
      { name: "fck_unit", label: "Concrete f_cu unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
      { name: "fyk", label: "Steel f_y", unit: "MPa", required: true, kind: "number", codeDefault: true },
      { name: "fyk_unit", label: "Steel f_y unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
    ],
    needsOneOf: [["w_Ed", "dead_load", "M_span"]],
    buildBody: (v, standard, code) => {
      const span = num(v.L);
      const fck = num(v.fck);
      const fyk = num(v.fyk);
      const dFrom = dFromFields(v);
      const d = num(v.d);
      if (!(span > 0 && fck > 0 && fyk > 0)) return null;
      if (!(Object.keys(dFrom).length > 0 || d > 0)) return null;
      const wEd = num(v.w_Ed);
      const buildup = buildUpFields(v, { spanMm: span, support: "simply_supported", effect: "none", unit: "kN/m²" });
      const moments = directMomentFields(v);
      if (!(wEd > 0 || Object.keys(buildup).length > 0 || Object.keys(moments).length > 0)) return null;
      const body: ComputeBody = {
        module: "rc-slab",
        slCode: code ?? "BS8110",
        slSolveFor: "design",
        slSupport: "simply_supported",
        slL: span,
        ...(wEd > 0 ? { slWEd: wEd } : {}),
        ...buildup,
        // A direct w_Ed / build-up wins over the given moments — the
        // engine takes exactly one demand path, never both.
        ...(wEd > 0 || Object.keys(buildup).length > 0 ? {} : moments),
        ...(Object.keys(dFrom).length > 0 ? dFrom : { slD: d }),
        fck,
        fyk,
        standard,
      };
      const h = num(v.h);
      if (h > 0) body.slH = h;
            // H13 units
      if (v.L_unit === "m") body.slLUnit = "m";
      if (v.M_span_unit === "N·m/m") body.slMSpanUnit = "N·m/m";
      if (v.M_sup_unit === "N·m/m") body.slMSupUnit = "N·m/m";
      if (v.d_unit === "m") body.slDUnit = "m";
      if (v.fck_unit === "kPa") body.slFckUnit = "kPa";
      if (v.fyk_unit === "kPa") body.slFykUnit = "kPa";
      if (v.h_unit === "m") body.slHUnit = "m";
      if (v.w_Ed_unit === "N/m²") body.slWEdUnit = "N/m²";
return body;
    },
  },
  {
    key: "rc-slab-two-way",
    moduleKey: "struct.rc_slab_two_way",
    name: "RC slab — two-way design (coefficient tables)",
    blurb: "Two-way solid slab by the BS 8110 coefficient tables: moments in both directions, steel per direction, shear and deflection (BS 8110 only).",
    family: "slab",
    code: "BS8110",
    params: [
      { name: "edge", label: "Edge condition", unit: "", required: true, kind: "text", options: ["interior", "simply_supported", "one_short_edge_discontinuous", "one_long_edge_discontinuous", "two_adjacent_edges_discontinuous", "two_short_edges_discontinuous", "two_long_edges_discontinuous", "three_edges_discontinuous_one_long_continuous", "three_edges_discontinuous_one_short_continuous", "four_edges_discontinuous"], defaultValue: "interior", hint: "Table 3.14 panel type (or simply supported, Table 3.13)." },
      { name: "lx", label: "Short span l_x", unit: "mm", required: true, kind: "number", hint: "The shorter span; ly/lx must not exceed 2.0." },
      { name: "lx_unit", label: "Short span l_x unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "ly", label: "Long span l_y", unit: "mm", required: true, kind: "number" },
      { name: "ly_unit", label: "Long span l_y unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "w_Ed", label: "Total design load w_Ed", unit: "kN/m²", required: true, kind: "number", hint: "Total load including self-weight." },
      { name: "w_Ed_unit", label: "Total design load w_Ed unit", unit: "", required: false, kind: "text", options: ["kN/m²", "N/m²"], defaultValue: "kN/m²" },
      { name: "d", label: "Effective depth d", unit: "mm", required: true, kind: "number" },
      { name: "d_unit", label: "Effective depth d unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "h", label: "Overall depth h", unit: "mm", required: false, kind: "number", hint: "Enables the Table 3.25 minimum steel; leave blank to skip it." },
      { name: "h_unit", label: "Overall depth h unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "fck", label: "Concrete f_cu", unit: "MPa", required: true, kind: "number" },
      { name: "fcu_unit", label: "Concrete f_cu unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
      { name: "fyk", label: "Steel f_y", unit: "MPa", required: true, kind: "number" },
      { name: "fy_unit", label: "Steel f_y unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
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
            // H13 units
      if (v.d_unit === "m") body.twDUnit = "m";
      if (v.fcu_unit === "kPa") body.twFcuUnit = "kPa";
      if (v.fy_unit === "kPa") body.twFyUnit = "kPa";
      if (v.h_unit === "m") body.twHUnit = "m";
      if (v.lx_unit === "m") body.twLxUnit = "m";
      if (v.ly_unit === "m") body.twLyUnit = "m";
      if (v.w_Ed_unit === "N/m²") body.twWEdUnit = "N/m²";
return body;
    },
  },
  {
    key: "rc-slab-ddm",
    moduleKey: "struct.rc_slab_ddm",
    name: "RC slab — two-way design (ACI Direct Design Method)",
    blurb: "Two-way flat plate by the ACI 318 Direct Design Method: total static moment, strip distribution, steel per strip, beam and punching shear, minimum thickness (ACI 318 only, one direction per run).",
    family: "slab",
    code: "ACI",
    params: [
      { name: "l1", label: "Span l_1 (direction of the moments)", unit: "mm", required: true, kind: "number", hint: "Centre-to-centre of supports." },
      { name: "l1_unit", label: "Span l_1 unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "l2", label: "Span l_2 (design-strip width)", unit: "mm", required: true, kind: "number", hint: "Longer/shorter must not exceed 2.0." },
      { name: "l2_unit", label: "Span l_2 unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "c1", label: "Column dimension c_1", unit: "mm", required: true, kind: "number" },
      { name: "c1_unit", label: "Column dimension c_1 unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "c2", label: "Column dimension c_2", unit: "mm", required: true, kind: "number" },
      { name: "c2_unit", label: "Column dimension c_2 unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "qu", label: "Total factored load q_u", unit: "kN/m²", required: true, kind: "number", hint: "Total factored uniformly distributed load." },
      { name: "qu_unit", label: "Total factored load q_u unit", unit: "", required: false, kind: "text", options: ["kN/m²", "N/m²"], defaultValue: "kN/m²" },
      { name: "D", label: "Unfactored dead load D", unit: "kN/m²", required: true, kind: "number", hint: "For the L/D ≤ 2 limit." },
      { name: "D_unit", label: "Unfactored dead load D unit", unit: "", required: false, kind: "text", options: ["kN/m²", "N/m²"], defaultValue: "kN/m²" },
      { name: "L", label: "Unfactored live load L", unit: "kN/m²", required: true, kind: "number", hint: "For the L/D ≤ 2 limit." },
      { name: "L_unit", label: "Unfactored live load L unit", unit: "", required: false, kind: "text", options: ["kN/m²", "N/m²"], defaultValue: "kN/m²" },
      { name: "h", label: "Overall thickness h", unit: "mm", required: true, kind: "number" },
      { name: "h_unit", label: "Overall thickness h unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "d", label: "Effective depth d", unit: "mm", required: true, kind: "number" },
      { name: "d_unit", label: "Effective depth d unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "fck", label: "Concrete f′_c", unit: "MPa", required: true, kind: "number" },
      { name: "fc_unit", label: "Concrete f′_c unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
      { name: "fyk", label: "Steel f_y", unit: "MPa", required: true, kind: "number" },
      { name: "fy_unit", label: "Steel f_y unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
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
            // H13 units
      if (v.D_unit === "N/m²") body.ddmDeadUnit = "N/m²";
      if (v.L_unit === "N/m²") body.ddmLiveUnit = "N/m²";
      if (v.c1_unit === "m") body.ddmC1Unit = "m";
      if (v.c2_unit === "m") body.ddmC2Unit = "m";
      if (v.d_unit === "m") body.ddmDUnit = "m";
      if (v.fc_unit === "kPa") body.ddmFcUnit = "kPa";
      if (v.fy_unit === "kPa") body.ddmFyUnit = "kPa";
      if (v.h_unit === "m") body.ddmHUnit = "m";
      if (v.l1_unit === "m") body.ddmL1Unit = "m";
      if (v.l2_unit === "m") body.ddmL2Unit = "m";
      if (v.qu_unit === "N/m²") body.ddmQuUnit = "N/m²";
return body;
    },
  },
  {
    key: "pile-capacity",
    moduleKey: "geotech.pile_capacity",
    name: "Axial pile capacity (single pile)",
    blurb: "Single pile in clay (α-method) or sand (β-method): shaft + end-bearing capacity and utilisation.",
    family: "foundation",
    code: "BS8004",
    params: [
      { name: "soil", label: "Soil model", unit: "", required: true, kind: "text", options: ["clay", "sand"], defaultValue: "clay" },
      { name: "D", label: "Pile diameter D", unit: "m", required: true, kind: "number" },
      { name: "D_unit", label: "Pile diameter D unit", unit: "", required: false, kind: "text", options: ["m", "mm"], defaultValue: "m" },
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
            // H13 units
      if (v.D_unit === "mm") body.pcDUnit = "mm";
return body;
    },
  },
  {
    key: "steel-beam",
    moduleKey: "struct.steel_beam",
    name: "Steel beam — bending, buckling & deflection",
    blurb: "Hot-rolled I-section beam under a UDL: bending, lateral-torsional buckling and deflection check.",
    code: "BS5950",
    params: [
      { name: "L", label: "Span L", unit: "mm", required: true, kind: "number" },
      { name: "length_unit", label: "Span L unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "Lb", label: "Unrestrained length L_b", unit: "mm", required: false, kind: "number", hint: "Defaults to the span — leave blank if unrestrained for the full span." },
      { name: "w_Ed", label: "Design load w_Ed", unit: "kN/m", required: false, kind: "number", hint: "Total load including self-weight. Leave blank when the question gives the component loads — they are combined instead." },
      { name: "udl_unit", label: "Design load w_Ed unit", unit: "", required: false, kind: "text", options: ["kN/m", "N/m"], defaultValue: "kN/m" },
      { name: "dead_load", label: "Dead load (components)", unit: "kN/m", required: false, kind: "number", hint: "Self-weight + finishes + partitions as one dead total — combined with the imposed load instead of a direct w_Ed." },
      { name: "imposed_load", label: "Imposed load", unit: "kN/m", required: false, kind: "number", hint: "Combined with the dead load instead of a direct w_Ed." },
      { name: "M_Ed", label: "Design moment M_Ed", unit: "kN·m", required: false, kind: "number", aliases: ["M"], hint: "Given directly (design mode) — the required section modulus is sized from it, with no section needed and no shear or deflection demand." },
      { name: "moment_unit", label: "Design moment M_Ed unit", unit: "", required: false, kind: "text", options: ["kN·m", "N·m"], defaultValue: "kN·m" },
      { name: "w_SLS", label: "Service load w_SLS", unit: "kN/m", required: false, kind: "number", hint: "Leave blank to skip the deflection check." },
      { name: "section", label: "Section designation", unit: "", required: false, kind: "text", hint: "e.g. UB 457×191×67 — the properties are looked up from the published tables. Use this or the hand-typed properties, not both." },
      { name: "D", label: "Section depth D", unit: "mm", required: false, kind: "number", hint: "Leave blank when the designation is given — the properties are looked up." },
      { name: "bf", label: "Flange width b_f", unit: "mm", required: false, kind: "number", hint: "Leave blank when the designation is given." },
      { name: "tf", label: "Flange thickness t_f", unit: "mm", required: false, kind: "number", hint: "Leave blank when the designation is given." },
      { name: "tw", label: "Web thickness t_w", unit: "mm", required: false, kind: "number", hint: "Leave blank when the designation is given." },
      { name: "r", label: "Root radius r", unit: "mm", required: false, kind: "number", hint: "Used for the web depth and warping constant; estimated when blank." },
      { name: "A", label: "Area A", unit: "mm²", required: false, kind: "number", hint: "Leave blank when the designation is given." },
      { name: "Ix", label: "Second moment I_x", unit: "mm⁴", required: false, kind: "number", hint: "Leave blank when the designation is given." },
      { name: "Iy", label: "Second moment I_y", unit: "mm⁴", required: false, kind: "number", hint: "Leave blank when the designation is given." },
      { name: "Zx", label: "Elastic modulus Z_x", unit: "mm³", required: false, kind: "number", hint: "Leave blank when the designation is given." },
      { name: "Sx", label: "Plastic modulus S_x", unit: "mm³", required: false, kind: "number", hint: "Leave blank when the designation is given." },
      { name: "ry", label: "Radius of gyration r_y", unit: "mm", required: false, kind: "number", hint: "Leave blank when the designation is given." },
      { name: "J", label: "Torsion constant J", unit: "mm⁴", required: false, kind: "number", hint: "Estimated as Σbt³/3 when blank." },
      { name: "Cw", label: "Warping constant C_w", unit: "mm⁶", required: false, kind: "number", hint: "Estimated as I_y·h_o²/4 when blank." },
      { name: "fy", label: "Steel grade p_y / f_y", unit: "MPa", required: true, kind: "number" },
      { name: "stress_unit", label: "Steel grade p_y / f_y unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
    ],
    needsOneOf: [["w_Ed", "dead_load", "M_Ed"]],
    // Check mode needs a section (designation or hand-typed properties);
    // design-from-M_Ed needs none. A needsOneOf group cannot express that
    // conditional, so the section requirement lives here instead of in the
    // group — a derivation-only (M_Ed) photo must never be blocked asking
    // for a section it does not need.
    extraCheck: (v) => {
      if (num(v.M_Ed) > 0) return null;
      if (String(v.section ?? "").trim()) return null;
      if (num(v.D) > 0) return null;
      return "A check needs a section designation or the hand-typed section properties — or give M_Ed to design from the moment instead.";
    },
    buildBody: (v, standard) => {
      const span = num(v.L);
      const fy = num(v.fy);
      const section = String(v.section ?? "").trim();
      if (!(span > 0 && fy > 0)) return null;
      const moments = directMomentFields(v);
      // A direct M_Ed is design mode only: the required section modulus is
      // sized from it, so no section (designation or properties) is needed
      // and no shear or deflection demand is carried.
      if (Object.keys(moments).length > 0 && num(v.M_Ed) > 0) {
        return {
          module: "steel-beam",
          sbCode: "BS5950",
          sbSolveFor: "design",
          sbSupport: "simply_supported",
          sbL: span,
          ...moments,
          sbFy: fy,
          ...(v.length_unit === "m" ? { sbLengthUnit: "m" } : {}),
          ...(v.moment_unit === "N·m" ? { sbMomentUnit: "N·m" } : {}),
          ...(v.stress_unit === "kPa" ? { sbStressUnit: "kPa" } : {}),
          ...(v.udl_unit === "N/m" ? { sbUdlUnit: "N/m" } : {}),
          standard,
        };
      }
      const wEd = num(v.w_Ed);
      const buildup = buildUpFields(v, { spanMm: span, support: "simply_supported", effect: "none", unit: "kN/m" });
      if (!(wEd > 0 || Object.keys(buildup).length > 0)) return null;
      const body: ComputeBody = {
        module: "steel-beam",
        sbCode: "BS5950",
        sbSolveFor: "check",
        sbSupport: "simply_supported",
        sbL: span,
        ...(wEd > 0 ? { sbWEd: wEd } : {}),
        ...buildup,
        sbFy: fy,
        standard,
      };
      const lb = num(v.Lb);
      if (lb > 0) body.sbLb = lb;
      const wSls = num(v.w_SLS);
      if (wSls > 0) body.sbWSLS = wSls;
      if (section) {
        body.sectionDesignation = section;
      } else {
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
        if (!(d > 0 && bf > 0 && tf > 0 && tw > 0 && a > 0 && ix > 0 && iy > 0 && zx > 0 && sx > 0 && ry > 0)) return null;
        body.sbD = d;
        body.sbBf = bf;
        body.sbTf = tf;
        body.sbTw = tw;
        body.sbA = a;
        body.sbIx = ix;
        body.sbIy = iy;
        body.sbZx = zx;
        body.sbSx = sx;
        body.sbRy = ry;
      }
      const r = num(v.r);
      if (r > 0) body.sbR = r;
      const j = num(v.J);
      if (j > 0) body.sbJ = j;
      const cw = num(v.Cw);
      if (cw > 0) body.sbCw = cw;
            // H13 units
      if (v.length_unit === "m") body.sbLengthUnit = "m";
      if (v.moment_unit === "N·m") body.sbMomentUnit = "N·m";
      if (v.stress_unit === "kPa") body.sbStressUnit = "kPa";
      if (v.udl_unit === "N/m") body.sbUdlUnit = "N/m";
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
      { name: "b_unit", label: "Bottom width b unit", unit: "", required: false, kind: "text", options: ["m", "mm"], defaultValue: "m" },
      { name: "depth", label: "Flow depth y", unit: "m", required: true, kind: "number" },
      { name: "y_unit", label: "Flow depth y unit", unit: "", required: false, kind: "text", options: ["m", "mm"], defaultValue: "m" },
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
        ...(v.b_unit === "mm" ? { mnBUnit: "mm" } : {}),
        ...(v.y_unit === "mm" ? { mnYUnit: "mm" } : {}),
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
      { name: "lengths_unit", label: "Length unit", unit: "", required: false, kind: "text", options: ["m", "mm"], defaultValue: "m" },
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
        ...(v.lengths_unit === "mm" ? { lengthsUnit: "mm" } : {}),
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
      { name: "y1_unit", label: "Upstream depth y₁ unit", unit: "", required: false, kind: "text", options: ["m", "mm"], defaultValue: "m" },
      { name: "q", label: "Unit discharge q", unit: "m²/s", required: true, kind: "number" },
    ],
    buildBody: (v, standard) => {
      const y1 = num(v.y1);
      const q = num(v.q);
      if (!(y1 > 0 && q > 0)) return null;
      return { module: "hydraulic-jump", y1, q, g: 9.81, ...(v.y1_unit === "mm" ? { hjY1Unit: "mm" } : {}), standard };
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
  {
    key: "load-combinations",
    moduleKey: "struct.load_combinations",
    name: "Load combinations — governing design effect",
    blurb: "Combine the load cases into the governing factored effect (EN 1990, BS 8110 Table 2.1, ASCE 7 LRFD/ASD).",
    family: "structural",
    params: [
      { name: "effect_label", label: "Design effect", unit: "", required: true, kind: "text", defaultValue: "Design effect", hint: "What is being combined — e.g. midspan moment, support shear." },
      { name: "effect_unit", label: "Effect unit", unit: "", required: true, kind: "text", defaultValue: "kN·m", hint: "kN·m for a moment, kN for a force." },
      { name: "category", label: "Imposed-load category", unit: "", required: false, kind: "text", options: ["A", "B", "C", "D", "E", "H"], defaultValue: "A", hint: "EN 1990 imposed category (A domestic); BS 8110 has no categories." },
      { name: "case1_name", label: "Case 1 name", unit: "", required: true, kind: "text", defaultValue: "Dead", hint: "e.g. Dead, Imposed, Wind." },
      { name: "case1_type", label: "Case 1 type", unit: "", required: true, kind: "text", options: ["dead", "imposed", "wind", "snow", "rain", "seismic"], defaultValue: "dead" },
      { name: "case1_value", label: "Case 1 effect", unit: "", required: true, kind: "number", hint: "The unfactored effect of this case, in the effect unit." },
      { name: "case2_name", label: "Case 2 name", unit: "", required: false, kind: "text", hint: "A second case — e.g. Imposed." },
      { name: "case2_type", label: "Case 2 type", unit: "", required: false, kind: "text", options: ["dead", "imposed", "wind", "snow", "rain", "seismic"], defaultValue: "imposed" },
      { name: "case2_value", label: "Case 2 effect", unit: "", required: false, kind: "number" },
      { name: "case3_name", label: "Case 3 name", unit: "", required: false, kind: "text", hint: "A third case — e.g. Wind." },
      { name: "case3_type", label: "Case 3 type", unit: "", required: false, kind: "text", options: ["dead", "imposed", "wind", "snow", "rain", "seismic"], defaultValue: "wind" },
      { name: "case3_value", label: "Case 3 effect", unit: "", required: false, kind: "number" },
      { name: "case4_name", label: "Case 4 name", unit: "", required: false, kind: "text", hint: "A fourth case, when the question gives one." },
      { name: "case4_type", label: "Case 4 type", unit: "", required: false, kind: "text", options: ["dead", "imposed", "wind", "snow", "rain", "seismic"], defaultValue: "snow" },
      { name: "case4_value", label: "Case 4 effect", unit: "", required: false, kind: "number" },
    ],
    buildBody: (v, standard, code) => {
      const effectLabel = String(v.effect_label ?? "").trim() || "Design effect";
      const effectUnit = String(v.effect_unit ?? "").trim() || "kN·m";
      const category = String(v.category ?? "A");
      const cases: { name: string; type: string; value: number }[] = [];
      for (let i = 1; i <= 4; i++) {
        const name = String(v[`case${i}_name`] ?? "").trim();
        const type = String(v[`case${i}_type`] ?? "dead");
        const value = num(v[`case${i}_value`]);
        if (name && Number.isFinite(value)) cases.push({ name, type, value });
      }
      if (cases.length < 1) return null;
      const lcCode = code === "BS8110" ? "BS8110" : code === "ACI" ? "ASCE7" : "EC0";
      return {
        module: "load-combinations",
        lcCode,
        lcEffectLabel: effectLabel,
        lcEffectUnit: effectUnit,
        lcCategory: category,
        lcCases: cases,
        standard,
      };
    },
  },
  {
    key: "water-demand",
    moduleKey: "hyd.water_demand",
    name: "Water demand & storage",
    blurb: "Design population demand, peak factors and storage.",
    params: [
      { name: "population", label: "Design population P", unit: "persons", required: true, kind: "number" },
      { name: "perCapita", label: "Per-capita use q", unit: "L/person/day", required: false, kind: "number", defaultValue: 150 },
      { name: "peakDay", label: "Peak-day factor", unit: "", required: false, kind: "number", defaultValue: 1.5 },
      { name: "peakHour", label: "Peak-hour factor", unit: "", required: false, kind: "number", defaultValue: 2.5 },
      { name: "losses", label: "Losses / unaccounted-for water", unit: "%", required: false, kind: "number", defaultValue: 0 },
      { name: "storageDays", label: "Service storage", unit: "days of peak-day demand", required: false, kind: "number", defaultValue: 0.5 },
      { name: "fireStorage", label: "Fire reserve", unit: "m³", required: false, kind: "number", defaultValue: 0 },
    ],
    buildBody: (v, standard) => {
      const population = num(v.population);
      const perCapita = num(v.perCapita);
      const fDay = num(v.peakDay);
      const fHour = num(v.peakHour);
      const losses = num(v.losses);
      const storageDays = num(v.storageDays);
      const fire = num(v.fireStorage);
      if (!(population > 0) || !(perCapita > 0)) return null;
      if (!(fDay >= 1) || !(fHour >= 1) || !(losses >= 0) || !(storageDays >= 0) || !(fire >= 0)) return null;
      return {
        module: "water-demand",
        dmPopulation: population,
        dmPerCapita: perCapita,
        dmPeakDay: fDay,
        dmPeakHour: fHour,
        dmLosses: losses,
        dmStorageDays: storageDays,
        dmFireStorage: fire,
        standard,
      };
    },
  },
  {
    key: "slump-workability",
    moduleKey: "mat.slump",
    name: "Slump & workability class",
    blurb: "Slump to the nearest 10 mm, mapped to the BS EN 206 consistence class.",
    params: [
      { name: "slump", label: "Measured slump", unit: "mm", required: true, kind: "number" },
      { name: "type", label: "Slump type", unit: "", required: false, kind: "text", options: ["true", "shear", "collapse"], defaultValue: "true" },
      { name: "specifiedClass", label: "Specified class", unit: "", required: false, kind: "text", options: ["S1", "S2", "S3", "S4", "S5"], hint: "The class the mix was specified to — leave blank for no check." },
    ],
    buildBody: (v, standard) => {
      const slump = num(v.slump);
      if (!Number.isFinite(slump) || slump < 0) return null;
      return {
        module: "slump-workability",
        smSlump: slump,
        smType: v.type === "shear" || v.type === "collapse" ? String(v.type) : "true",
        ...(String(v.specifiedClass ?? "").trim()
          ? { smSpecifiedClass: String(v.specifiedClass).trim() }
          : {}),
        standard,
      };
    },
  },
  {
    key: "cbr",
    moduleKey: "geotech.cbr",
    name: "California Bearing Ratio",
    blurb: "CBR from the 2.5 mm and 5.0 mm plunger loads.",
    params: [
      { name: "load25", label: "Plunger load at 2.5 mm", unit: "kN", required: true, kind: "number" },
      { name: "load50", label: "Plunger load at 5.0 mm", unit: "kN", required: true, kind: "number" },
      { name: "standard", label: "Standard", unit: "", required: false, kind: "text", options: ["BS", "ASTM"], defaultValue: "BS" },
      { name: "loadUnit", label: "Load unit", unit: "", required: false, kind: "text", options: ["kN", "N"], defaultValue: "kN" },
      { name: "repeat", label: "Repeat test confirms the result", unit: "", required: false, kind: "text", options: ["no", "yes"], defaultValue: "no", hint: "A repeat within the BS 1377-4 tolerance lets the higher CBR stand." },
      { name: "dryDensity", label: "Dry density", unit: "Mg/m³", required: false, kind: "number", hint: "Recorded with the test, for the report." },
      { name: "moisture", label: "Moisture content", unit: "%", required: false, kind: "number", hint: "Recorded with the test, for the report." },
    ],
    buildBody: (v, standard) => {
      const load25 = num(v.load25);
      const load50 = num(v.load50);
      if (!(load25 > 0 && load50 > 0)) return null;
      return {
        module: "cbr",
        cbrLoad25: load25,
        cbrLoad50: load50,
        cbrStandard: v.standard === "ASTM" ? "ASTM" : "BS",
        cbrRepeat: v.repeat === "yes",
        ...(v.loadUnit === "N" ? { cbrLoadUnit: "N" } : {}),
        ...(num(v.dryDensity) > 0 ? { cbrDryDensity: num(v.dryDensity) } : {}),
        ...(num(v.moisture) > 0 ? { cbrMoisture: num(v.moisture) } : {}),
        standard,
      };
    },
  },
  {
    key: "sight-distance",
    moduleKey: "trn.sight_distance",
    name: "Stopping sight distance",
    blurb: "Stopping, decision and passing sight distance (AASHTO).",
    params: [
      { name: "unitSystem", label: "Unit system", unit: "", required: false, kind: "text", options: ["metric", "us_customary"], defaultValue: "metric", hint: "Metric (km/h, m) unless the question gives mph and feet." },
      { name: "designSpeed", label: "Design speed V", unit: "km/h", required: true, kind: "number", hint: "mph under US customary." },
      { name: "reactionTime", label: "Perception–reaction time t", unit: "s", required: false, kind: "number", defaultValue: 2.5 },
      { name: "friction", label: "Braking friction f", unit: "", required: false, kind: "number", defaultValue: 0.35, hint: "Wet pavement unless stated." },
      { name: "grade", label: "Grade", unit: "%", required: false, kind: "number", defaultValue: 0, hint: "Negative downhill." },
      { name: "provided", label: "Sight distance available", unit: "m", required: false, kind: "number", hint: "When checking a built alignment — feet under US customary." },
      { name: "decisionTime", label: "Decision time t_dec", unit: "s", required: false, kind: "number", hint: "For decision sight distance, when the question gives one." },
      { name: "passT1", label: "Passing t₁", unit: "s", required: false, kind: "number", hint: "Passing sight distance needs all six passing values." },
      { name: "passDiff", label: "Passing speed differential", unit: "km/h", required: false, kind: "number" },
      { name: "passAccel", label: "Passing acceleration", unit: "km/h/s", required: false, kind: "number" },
      { name: "passT2", label: "Passing t₂", unit: "s", required: false, kind: "number" },
      { name: "passOpp", label: "Opposing speed", unit: "km/h", required: false, kind: "number" },
      { name: "passClear", label: "Passing clearance", unit: "m", required: false, kind: "number" },
    ],
    buildBody: (v, standard) => {
      const speed = num(v.designSpeed);
      if (!(speed > 0)) return null;
      const body: ComputeBody = {
        module: "sight-distance",
        sdDesignSpeed: speed,
        sdUnitSystem: v.unitSystem === "us_customary" ? "us_customary" : "metric",
        sdReactionTime: num(v.reactionTime) > 0 ? num(v.reactionTime) : 2.5,
        sdFriction: num(v.friction) > 0 ? num(v.friction) : 0.35,
        sdGradePercent: Number.isFinite(num(v.grade)) ? num(v.grade) : 0,
        standard,
      };
      if (num(v.provided) > 0) body.sdProvided = num(v.provided);
      if (num(v.decisionTime) > 0) body.sdDecisionTime = num(v.decisionTime);
      const psd = [num(v.passT1), num(v.passDiff), num(v.passAccel), num(v.passT2), num(v.passOpp), num(v.passClear)];
      if (psd.every((x) => x > 0)) {
        body.sdPassT1 = psd[0];
        body.sdPassDiff = psd[1];
        body.sdPassAccel = psd[2];
        body.sdPassT2 = psd[3];
        body.sdPassOpp = psd[4];
        body.sdPassClear = psd[5];
      }
      return body;
    },
  },
  {
    key: "highway-capacity",
    moduleKey: "trn.highway_capacity",
    name: "Highway capacity & level of service",
    blurb: "Freeway or multilane capacity and level of service (HCM).",
    params: [
      { name: "facility", label: "Facility", unit: "", required: false, kind: "text", options: ["freeway", "multilane"], defaultValue: "freeway" },
      { name: "volume", label: "Hourly demand volume V", unit: "veh/h", required: true, kind: "number" },
      { name: "numLanes", label: "Lanes in the direction N", unit: "", required: true, kind: "number" },
      { name: "phf", label: "Peak-hour factor PHF", unit: "", required: false, kind: "number", defaultValue: 0.92 },
      { name: "fp", label: "Driver-population factor f_p", unit: "", required: false, kind: "number", defaultValue: 1.0 },
      { name: "pctTrucks", label: "Trucks", unit: "%", required: false, kind: "number", defaultValue: 0 },
      { name: "pctRvs", label: "Recreational vehicles", unit: "%", required: false, kind: "number", defaultValue: 0 },
      { name: "terrain", label: "Terrain", unit: "", required: false, kind: "text", options: ["level", "rolling", "mountainous"], defaultValue: "level" },
      { name: "freeFlowSpeed", label: "Free-flow speed FFS", unit: "mph", required: false, kind: "number", hint: "Measured, or the base speed adjusted for the segment." },
      { name: "baseFreeFlowSpeed", label: "Base free-flow speed BFFS", unit: "mph", required: false, kind: "number", hint: "When no measured FFS is given — the HCM adjustments default to zero." },
    ],
    needsOneOf: [["freeFlowSpeed", "baseFreeFlowSpeed"]],
    buildBody: (v, standard) => {
      const volume = num(v.volume);
      const lanes = num(v.numLanes);
      if (!(volume > 0 && lanes >= 1)) return null;
      const ffs = num(v.freeFlowSpeed);
      const bffs = num(v.baseFreeFlowSpeed);
      if (!(ffs > 0 || bffs > 0)) return null;
      return {
        module: "highway-capacity",
        capFacility: v.facility === "multilane" ? "multilane" : "freeway",
        capVolume: volume,
        capNumLanes: lanes,
        capPhf: num(v.phf) > 0 ? num(v.phf) : 0.92,
        capFp: num(v.fp) > 0 ? num(v.fp) : 1.0,
        capPctTrucks: num(v.pctTrucks) >= 0 ? num(v.pctTrucks) : 0,
        capPctRvs: num(v.pctRvs) >= 0 ? num(v.pctRvs) : 0,
        capTerrain: v.terrain === "rolling" || v.terrain === "mountainous" ? String(v.terrain) : "level",
        ...(ffs > 0 ? { capFFS: ffs } : { capBFFS: bffs }),
        standard,
      };
    },
  },
  {
    key: "pump-sizing",
    moduleKey: "hyd.pump_sizing",
    name: "Pump sizing — head, power & NPSH",
    blurb: "Total dynamic head, shaft power and NPSH margin for a stated duty flow.",
    params: [
      { name: "discharge", label: "Duty discharge Q", unit: "m³/s", required: true, kind: "number" },
      { name: "staticLift", label: "Static lift H_static", unit: "m", required: true, kind: "number" },
      { name: "length", label: "Delivery-pipe length L", unit: "m", required: true, kind: "number" },
      { name: "diameter", label: "Delivery-pipe diameter D", unit: "m", required: true, kind: "number" },
      { name: "method", label: "Friction method", unit: "", required: false, kind: "text", options: ["darcy", "hazen_williams"], defaultValue: "darcy" },
      { name: "frictionModel", label: "Friction model", unit: "", required: false, kind: "text", options: ["colebrook", "swamee_jain"], defaultValue: "colebrook", hint: "Darcy–Weisbach only." },
      { name: "roughness", label: "Absolute roughness ε", unit: "mm", required: false, kind: "number", defaultValue: 0.045, hint: "Commercial steel unless stated." },
      { name: "nu", label: "Kinematic viscosity ν", unit: "m²/s", required: false, kind: "number", hint: "Leave blank for water at 20 °C." },
      { name: "hwC", label: "Hazen–Williams coefficient C", unit: "", required: false, kind: "number", hint: "Hazen–Williams only." },
      { name: "minorK", label: "Minor-loss coefficient ΣK", unit: "", required: false, kind: "number", defaultValue: 0 },
      { name: "efficiency", label: "Pump efficiency η", unit: "", required: false, kind: "number", defaultValue: 0.7, hint: "As a fraction — 0.70 unless the manufacturer gives one." },
      { name: "residualHead", label: "Residual head at delivery", unit: "m", required: false, kind: "number", defaultValue: 0 },
      { name: "npshRequired", label: "NPSH required NPSHr", unit: "m", required: false, kind: "number", hint: "Leave blank for no NPSH check." },
      { name: "suctionStatic", label: "Static suction head", unit: "m", required: false, kind: "number", hint: "Positive when flooded, negative for a suction lift." },
      { name: "hfSuction", label: "Suction-line loss h_f,suction", unit: "m", required: false, kind: "number", hint: "From a pipe-flow run on the suction pipe, when known." },
      { name: "qUnit", label: "Discharge unit", unit: "", required: false, kind: "text", options: ["m3/s", "L/s"], defaultValue: "m3/s" },
      { name: "lUnit", label: "Pipe length unit", unit: "", required: false, kind: "text", options: ["m", "mm"], defaultValue: "m" },
      { name: "dUnit", label: "Pipe diameter unit", unit: "", required: false, kind: "text", options: ["m", "mm"], defaultValue: "m" },
    ],
    extraCheck: (v) =>
      v.method === "hazen_williams" && !(num(v.hwC) > 0)
        ? "Hazen–Williams needs its roughness coefficient C."
        : null,
    buildBody: (v, standard) => {
      const Q = num(v.discharge);
      const HStatic = num(v.staticLift);
      const L = num(v.length);
      const D = num(v.diameter);
      const eta = num(v.efficiency);
      if (!(Q > 0) || !(L > 0) || !(D > 0)) return null;
      if (!(HStatic >= 0) || !(eta > 0 && eta <= 1)) return null;
      const hw = v.method === "hazen_williams";
      if (hw && !(num(v.hwC) > 0)) return null;
      return {
        module: "pump-sizing",
        puMethod: hw ? "hazen_williams" : "darcy",
        puFrictionModel: v.frictionModel === "swamee_jain" ? "swamee_jain" : "colebrook",
        puDischarge: Q,
        puStaticLift: HStatic,
        puLength: L,
        puDiameter: D,
        puRoughness: num(v.roughness) >= 0 ? num(v.roughness) : 0.045,
        ...(num(v.nu) > 0 ? { puNu: num(v.nu) } : {}),
        ...(hw ? { puHwC: num(v.hwC) } : {}),
        ...(num(v.minorK) > 0 ? { puMinorK: num(v.minorK) } : {}),
        puEfficiency: eta,
        ...(num(v.residualHead) > 0 ? { puResidualHead: num(v.residualHead) } : {}),
        ...(num(v.npshRequired) > 0 ? { puNpshRequired: num(v.npshRequired) } : {}),
        ...(num(v.suctionStatic) !== 0 ? { puSuctionStatic: num(v.suctionStatic) } : {}),
        ...(num(v.hfSuction) > 0 ? { puHfSuction: num(v.hfSuction) } : {}),
        ...(v.qUnit === "L/s" ? { puQUnit: "L/s" } : {}),
        ...(v.lUnit === "mm" ? { puLUnit: "mm" } : {}),
        ...(v.dUnit === "mm" ? { puDUnit: "mm" } : {}),
        standard,
      };
    },
  },
  {
    key: "concrete-mix-design",
    moduleKey: "mat.concrete_mix_design",
    name: "Concrete mix design",
    blurb: "ACI 211.1 absolute-volumes mix for a specified strength.",
    code: "ACI",
    params: [
      { name: "fc", label: "Specified strength f′_c", unit: "MPa", required: true, kind: "number" },
      { name: "stdDev", label: "Standard deviation s", unit: "MPa", required: true, kind: "number" },
      { name: "wcRatio", label: "Water–cement ratio w/c", unit: "", required: true, kind: "number" },
      { name: "water", label: "Mixing water", unit: "kg/m³", required: true, kind: "number" },
      { name: "airPct", label: "Air content", unit: "%", required: true, kind: "number" },
      { name: "sgFine", label: "Specific gravity — fine aggregate", unit: "", required: true, kind: "number" },
      { name: "sgCoarse", label: "Specific gravity — coarse aggregate", unit: "", required: true, kind: "number" },
      { name: "fineFraction", label: "Fine fraction of aggregate volume", unit: "", required: true, kind: "number", hint: "Between 0 and 1." },
      { name: "sgCement", label: "Specific gravity — cement", unit: "", required: false, kind: "number", defaultValue: 3.15 },
    ],
    buildBody: (v, standard) => {
      const fck = num(v.fc);
      const s = num(v.stdDev);
      const wc = num(v.wcRatio);
      const water = num(v.water);
      const air = num(v.airPct);
      const sgFine = num(v.sgFine);
      const sgCoarse = num(v.sgCoarse);
      const fineFrac = num(v.fineFraction);
      if (!(fck > 0 && s > 0 && wc > 0 && water > 0 && air >= 0 && sgFine > 0 && sgCoarse > 0 && fineFrac > 0 && fineFrac < 1)) return null;
      return {
        module: "concrete-mix-design",
        cmFck: fck,
        cmStdDev: s,
        cmWcRatio: wc,
        cmWater: water,
        cmAirPct: air,
        cmSgFine: sgFine,
        cmSgCoarse: sgCoarse,
        cmFineFraction: fineFrac,
        ...(num(v.sgCement) > 0 ? { cmSgCement: num(v.sgCement) } : {}),
        standard,
      };
    },
  },
  {
    key: "sewer-design",
    moduleKey: "hyd.sewer_design",
    name: "Sewer design (self-cleansing)",
    blurb: "Circular gravity sewer — check a built pipe, or design its diameter or slope.",
    params: [
      { name: "solveFor", label: "Solve for", unit: "", required: false, kind: "text", options: ["check", "diameter", "slope"], defaultValue: "check" },
      { name: "qDesign", label: "Design flow Q", unit: "m³/s", required: false, kind: "number", hint: "Needed when designing a diameter or a slope." },
      { name: "diameter", label: "Pipe diameter D", unit: "m", required: false, kind: "number", hint: "Needed when checking a pipe or designing its slope." },
      { name: "slope", label: "Bed slope S", unit: "m/m", required: false, kind: "number", hint: "Needed when checking a pipe or designing its diameter." },
      { name: "n", label: "Manning roughness n", unit: "", required: false, kind: "number", defaultValue: 0.013, hint: "Concrete unless stated." },
      { name: "sewerType", label: "Sewer type", unit: "", required: false, kind: "text", options: ["foul", "surface_water"], defaultValue: "foul" },
      { name: "vMin", label: "Self-cleansing minimum velocity", unit: "m/s", required: false, kind: "number", hint: "Leave blank for the type default (foul 0.75, surface water 1.0)." },
      { name: "vMax", label: "Maximum velocity", unit: "m/s", required: false, kind: "number", defaultValue: 3.0 },
      { name: "depthRatio", label: "Depth ratio y/D", unit: "", required: false, kind: "number", hint: "Design fill, between 0 and 1." },
      { name: "qUnit", label: "Design flow unit", unit: "", required: false, kind: "text", options: ["m3/s", "L/s", "m3/day"], defaultValue: "m3/s" },
    ],
    modeNote: (v) =>
      v.solveFor === "diameter"
        ? "Designing the diameter for the given flow and slope."
        : v.solveFor === "slope"
          ? "Designing the slope for the given flow and diameter."
          : null,
    extraCheck: (v) => {
      const solveFor = v.solveFor === "diameter" ? "diameter" : v.solveFor === "slope" ? "slope" : "check";
      if (solveFor === "check") {
        if (!(num(v.diameter) > 0 && num(v.slope) > 0)) return "Checking a pipe needs its diameter and its bed slope.";
        return null;
      }
      if (solveFor === "diameter") {
        if (!(num(v.qDesign) > 0 && num(v.slope) > 0)) return "Designing a diameter needs the design flow and the bed slope.";
        return null;
      }
      if (!(num(v.qDesign) > 0 && num(v.diameter) > 0)) return "Designing a slope needs the design flow and the pipe diameter.";
      return null;
    },
    buildBody: (v, standard) => {
      const solveFor = v.solveFor === "diameter" ? "diameter" : v.solveFor === "slope" ? "slope" : "check";
      const Q = num(v.qDesign);
      const D = num(v.diameter);
      const S = num(v.slope);
      const n = num(v.n);
      const vMax = num(v.vMax);
      if (!(n > 0) || !(vMax > 0)) return null;
      if (v.vMin !== undefined && v.vMin !== "" && !(num(v.vMin) > 0)) return null;
      if (solveFor === "check" && !(D > 0 && S > 0)) return null;
      if (solveFor === "diameter" && !(Q > 0 && S > 0)) return null;
      if (solveFor === "slope" && !(Q > 0 && D > 0)) return null;
      const body: ComputeBody = {
        module: "sewer-design",
        swSolveFor: solveFor,
        swN: n,
        swSewerType: v.sewerType === "surface_water" ? "surface_water" : "foul",
        swVMax: vMax,
        standard,
      };
      if (v.vMin !== undefined && v.vMin !== "" && num(v.vMin) > 0) body.swVMin = num(v.vMin);
      if (Q > 0) {
        body.swQDesign = Q;
        if (v.qUnit === "L/s" || v.qUnit === "m3/day") body.swQUnit = String(v.qUnit);
      }
      if (solveFor !== "diameter") body.swDiameter = D;
      if (solveFor !== "slope") body.swSlope = S;
      if (solveFor !== "diameter" && num(v.depthRatio) > 0 && num(v.depthRatio) <= 1) body.swDepthRatio = num(v.depthRatio);
      return body;
    },
  },
  {
    key: "wind-load",
    moduleKey: "struct.wind_load",
    name: "Wind load on structures",
    blurb: "Wind pressure and force on a building face (ASCE 7-16 or BS EN 1991-1-4).",
    params: [
      { name: "code", label: "Design code", unit: "", required: false, kind: "text", options: ["ASCE7", "EC1"], defaultValue: "ASCE7" },
      { name: "windSpeed", label: "Basic wind speed", unit: "m/s", required: true, kind: "number" },
      { name: "height", label: "Building height H", unit: "m", required: true, kind: "number" },
      { name: "width", label: "Face width B", unit: "m", required: true, kind: "number" },
      { name: "exposure", label: "Exposure category", unit: "", required: false, kind: "text", options: ["B", "C", "D"], defaultValue: "C", hint: "ASCE 7 only." },
      { name: "kzt", label: "Topographic factor K_zt", unit: "", required: false, kind: "number", hint: "ASCE 7 only — 1.0 on flat ground." },
      { name: "ke", label: "Ground elevation factor K_e", unit: "", required: false, kind: "number", hint: "ASCE 7 only — 1.0 at sea level." },
      { name: "kd", label: "Directionality factor K_d", unit: "", required: false, kind: "number", hint: "ASCE 7 only — 0.85 for buildings." },
      { name: "g", label: "Gust-effect factor G", unit: "", required: false, kind: "number", hint: "ASCE 7 only — 0.85 for a rigid building." },
      { name: "cpW", label: "Pressure coefficient, windward C_p", unit: "", required: false, kind: "number", hint: "ASCE 7 only." },
      { name: "cpL", label: "Pressure coefficient, leeward C_p", unit: "", required: false, kind: "number", hint: "ASCE 7 only." },
      { name: "gcpi", label: "Internal pressure |GC_pi|", unit: "", required: false, kind: "number", hint: "ASCE 7 only — 0.18 enclosed." },
      { name: "terrain", label: "Terrain category", unit: "", required: false, kind: "text", options: ["0", "I", "II", "III", "IV"], defaultValue: "II", hint: "BS EN 1991-1-4 only." },
      { name: "c0", label: "Orography factor c_o", unit: "", required: false, kind: "number", hint: "BS EN 1991-1-4 only — 1.0 on flat ground." },
      { name: "hOverD", label: "Slenderness h/d", unit: "", required: false, kind: "number", hint: "BS EN 1991-1-4 only." },
      { name: "lengthUnit", label: "Length unit", unit: "", required: false, kind: "text", options: ["m", "mm"], defaultValue: "m" },
    ],
    buildBody: (v, standard) => {
      const speed = num(v.windSpeed);
      const h = num(v.height);
      const w = num(v.width);
      if (!(speed > 0 && h > 0 && w > 0)) return null;
      const code = v.code === "EC1" ? "EC1" : "ASCE7";
      const body: ComputeBody = {
        module: "wind-load",
        wlCode: code,
        wlWindSpeed: speed,
        wlHeight: h,
        wlWidth: w,
        standard,
      };
      if (v.lengthUnit === "mm") body.wlLengthUnit = "mm";
      if (code === "ASCE7") {
        body.wlExposure = v.exposure === "B" || v.exposure === "D" ? String(v.exposure) : "C";
        if (num(v.kzt) > 0) body.wlKzt = num(v.kzt);
        if (num(v.ke) > 0) body.wlKe = num(v.ke);
        if (num(v.kd) > 0) body.wlKd = num(v.kd);
        if (num(v.g) > 0) body.wlG = num(v.g);
        if (v.cpW !== undefined && v.cpW !== "" && Number.isFinite(num(v.cpW))) body.wlCpW = num(v.cpW);
        if (v.cpL !== undefined && v.cpL !== "" && Number.isFinite(num(v.cpL))) body.wlCpL = num(v.cpL);
        if (num(v.gcpi) >= 0 && v.gcpi !== undefined && v.gcpi !== "") body.wlGCpi = num(v.gcpi);
      } else {
        const terr = String(v.terrain ?? "II");
        body.wlTerrain = terr === "0" || terr === "I" || terr === "III" || terr === "IV" ? terr : "II";
        if (num(v.c0) > 0) body.wlC0 = num(v.c0);
        if (num(v.hOverD) > 0) body.wlHOverD = num(v.hOverD);
      }
      return body;
    },
  },
  {
    key: "seismic-base-shear",
    moduleKey: "struct.seismic_base_shear",
    name: "Seismic base shear",
    blurb: "Design base shear and storey distribution (ASCE 7-10 or BS EN 1998-1).",
    params: [
      { name: "code", label: "Design code", unit: "", required: false, kind: "text", options: ["ASCE7", "EC8"], defaultValue: "ASCE7" },
      { name: "regular", label: "Regular in elevation", unit: "", required: false, kind: "text", options: ["yes", "no"], defaultValue: "yes" },
      { name: "ss", label: "Mapped acceleration S_s", unit: "g", required: false, kind: "number", hint: "ASCE 7 only." },
      { name: "s1", label: "Mapped acceleration S_1", unit: "g", required: false, kind: "number", hint: "ASCE 7 only." },
      { name: "r", label: "Response modification factor R", unit: "", required: false, kind: "number", hint: "ASCE 7 only — give R, or a ductility level with the system, not both." },
      { name: "ductility", label: "Ductility class", unit: "", required: false, kind: "text", options: ["special", "intermediate", "ordinary"], hint: "ASCE 7 only — R is looked up from Table 12.2-1 for the system." },
      { name: "system", label: "Structural system", unit: "", required: false, kind: "text", options: ["steel_moment", "concrete_moment", "steel_braced", "other"], defaultValue: "steel_moment", hint: "ASCE 7 only — the approximate period and the R lookup." },
      { name: "siteClass", label: "Site class", unit: "", required: false, kind: "text", options: ["A", "B", "C", "D", "E", "F"], defaultValue: "D", hint: "ASCE 7 only." },
      { name: "ie", label: "Importance factor I_e", unit: "", required: false, kind: "number", hint: "ASCE 7 only." },
      { name: "w", label: "Effective seismic weight W", unit: "kN", required: false, kind: "number", hint: "ASCE 7 only." },
      { name: "hn", label: "Structural height h_n", unit: "m", required: false, kind: "number", hint: "ASCE 7 only." },
      { name: "t", label: "Fundamental period T", unit: "s", required: false, kind: "number", hint: "ASCE 7 only — leave blank for the code estimate." },
      { name: "tl", label: "Long-period transition T_L", unit: "s", required: false, kind: "number", hint: "ASCE 7 only." },
      { name: "ag", label: "Design ground acceleration a_g", unit: "g", required: false, kind: "number", hint: "BS EN 1998-1 only." },
      { name: "groundType", label: "Ground type", unit: "", required: false, kind: "text", options: ["A", "B", "C", "D", "E"], defaultValue: "C", hint: "BS EN 1998-1 only." },
      { name: "q", label: "Behaviour factor q", unit: "", required: false, kind: "number", hint: "BS EN 1998-1 only." },
      { name: "mass", label: "Total mass m", unit: "t", required: false, kind: "number", hint: "BS EN 1998-1 only." },
      { name: "height", label: "Building height H", unit: "m", required: false, kind: "number", hint: "BS EN 1998-1 only." },
      { name: "nStoreys", label: "Number of storeys", unit: "", required: false, kind: "number", hint: "BS EN 1998-1 only." },
      { name: "t1", label: "Fundamental period T_1", unit: "s", required: false, kind: "number", hint: "BS EN 1998-1 only — leave blank for the code estimate." },
      { name: "forceUnit", label: "Force unit", unit: "", required: false, kind: "text", options: ["kN", "N"], defaultValue: "kN" },
      { name: "lengthUnit", label: "Length unit", unit: "", required: false, kind: "text", options: ["m", "mm"], defaultValue: "m" },
    ],
    extraCheck: (v) => {
      if (v.code === "EC8") {
        if (!(num(v.ag) > 0 && num(v.q) > 0 && num(v.mass) > 0 && num(v.height) > 0 && num(v.nStoreys) >= 1)) {
          return "Eurocode 8 needs a_g, the ground type, the behaviour factor q, the total mass, the height and the number of storeys.";
        }
        return null;
      }
      if (!(num(v.ss) > 0 && num(v.s1) > 0 && num(v.ie) > 0 && num(v.hn) > 0 && num(v.w) > 0)) {
        return "ASCE 7 needs S_s, S_1, I_e, the seismic weight W and the height h_n.";
      }
      if (!(num(v.r) > 0 || String(v.ductility ?? "").trim())) {
        return "ASCE 7 needs the response modification factor R, or a ductility class with the structural system.";
      }
      if (num(v.r) > 0 && String(v.ductility ?? "").trim()) {
        return "Give R or a ductility class — not both.";
      }
      return null;
    },
    buildBody: (v, standard) => {
      const code = v.code === "EC8" ? "EC8" : "ASCE7";
      const body: ComputeBody = {
        module: "seismic-base-shear",
        eqCode: code,
        eqRegular: v.regular !== "no",
        standard,
      };
      if (v.forceUnit === "N") body.eqForceUnit = "N";
      if (v.lengthUnit === "mm") body.eqLengthUnit = "mm";
      if (code === "EC8") {
        const ag = num(v.ag);
        const q = num(v.q);
        const mass = num(v.mass);
        const height = num(v.height);
        const n = num(v.nStoreys);
        if (!(ag > 0 && q > 0 && mass > 0 && height > 0 && n >= 1)) return null;
        body.eqAg = ag;
        body.eqGroundType = String(v.groundType ?? "C");
        body.eqQ = q;
        body.eqMass = mass;
        body.eqHeight = height;
        body.eqNStoreys = Math.round(n);
        if (num(v.t1) > 0) body.eqT1 = num(v.t1);
        return body;
      }
      const ss = num(v.ss);
      const s1 = num(v.s1);
      const ie = num(v.ie);
      const w = num(v.w);
      const hn = num(v.hn);
      const ductility = String(v.ductility ?? "").trim();
      if (!(ss > 0 && s1 > 0 && ie > 0 && hn > 0 && w > 0)) return null;
      if (ductility) {
        if (v.system === "other" || !v.system) return null;
        if (num(v.r) > 0) return null;
        body.eqDuctility = ductility as "special" | "intermediate" | "ordinary";
      } else if (!(num(v.r) > 0)) {
        return null;
      } else {
        body.eqR = num(v.r);
      }
      body.eqSs = ss;
      body.eqS1 = s1;
      body.eqSiteClass = String(v.siteClass ?? "D");
      body.eqIe = ie;
      body.eqW = w;
      body.eqHn = hn;
      body.eqSystem = String(v.system ?? "steel_moment");
      if (num(v.t) > 0) body.eqT = num(v.t);
      if (num(v.tl) > 0) body.eqTL = num(v.tl);
      return body;
    },
  },
  {
    key: "steel-column-bs5950",
    moduleKey: "struct.steel_column",
    name: "Steel column — axial compression (BS 5950)",
    blurb: "Compression resistance of a steel strut (BS 5950-1 §4.7).",
    code: "BS5950",
    params: [
      { name: "lex", label: "Effective length L_ex", unit: "mm", required: true, kind: "number" },
      { name: "ley", label: "Effective length L_ey", unit: "mm", required: true, kind: "number" },
      { name: "designation", label: "Section designation", unit: "", required: false, kind: "text", hint: "e.g. UC 254×254×73 — the properties are looked up from the section tables." },
      { name: "ag", label: "Gross area A_g", unit: "mm²", required: false, kind: "number", hint: "Hand-typed properties — use these or the designation, not both." },
      { name: "rx", label: "Radius of gyration r_x", unit: "mm", required: false, kind: "number" },
      { name: "ry", label: "Radius of gyration r_y", unit: "mm", required: false, kind: "number" },
      { name: "py", label: "Design strength p_y", unit: "N/mm²", required: false, kind: "number", defaultValue: 275, hint: "S275 unless stated." },
      { name: "axialLoad", label: "Applied axial load F_c", unit: "kN", required: false, kind: "number", hint: "For the utilisation check — leave blank for the capacity alone." },
      { name: "lengthUnit", label: "Length unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "stressUnit", label: "Stress unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
      { name: "forceUnit", label: "Force unit", unit: "", required: false, kind: "text", options: ["kN", "N"], defaultValue: "kN" },
    ],
    needsOneOf: [["designation", "ag"]],
    extraCheck: (v) => {
      if (String(v.designation ?? "").trim()) return null;
      if (!(num(v.ag) > 0 && num(v.rx) > 0 && num(v.ry) > 0)) {
        return "Give the section designation, or all three of A_g, r_x and r_y.";
      }
      return null;
    },
    buildBody: (v, standard) => {
      const lex = num(v.lex);
      const ley = num(v.ley);
      if (!(lex > 0 && ley > 0)) return null;
      const designation = String(v.designation ?? "").trim();
      const body: ComputeBody = {
        module: "steel-column-bs5950",
        scLex: lex,
        scLey: ley,
        standard,
      };
      if (v.lengthUnit === "m") body.scLengthUnit = "m";
      if (v.stressUnit === "kPa") body.scStressUnit = "kPa";
      if (v.forceUnit === "N") body.scForceUnit = "N";
      if (designation) {
        body.sectionDesignation = designation;
      } else {
        const ag = num(v.ag);
        const rx = num(v.rx);
        const ry = num(v.ry);
        if (!(ag > 0 && rx > 0 && ry > 0)) return null;
        body.scAg = ag;
        body.scRx = rx;
        body.scRy = ry;
      }
      if (num(v.py) > 0) body.scPy = num(v.py);
      if (num(v.axialLoad) > 0) body.scAxialLoad = num(v.axialLoad);
      return body;
    },
  },
  {
    key: "spt-cpt-correlation",
    moduleKey: "geotech.spt_cpt_correlation",
    name: "SPT corrections & CPT interpretation",
    blurb: "Energy- and overburden-corrected SPT blow counts, or a CPT sounding reduced to strength and soil type.",
    params: [
      { name: "mode", label: "Test type", unit: "", required: false, kind: "text", options: ["spt", "cpt"], defaultValue: "spt" },
      { name: "standard", label: "Standard", unit: "", required: false, kind: "text", options: ["BS", "ASTM"], defaultValue: "BS" },
      { name: "sigmaEff", label: "Effective vertical stress σ′_v", unit: "kPa", required: true, kind: "number" },
      { name: "n", label: "Raw blow count N", unit: "blows/300 mm", required: false, kind: "number", hint: "SPT only." },
      { name: "er", label: "Hammer energy ratio ER", unit: "%", required: false, kind: "number", defaultValue: 60, hint: "SPT only." },
      { name: "rod", label: "Rod length", unit: "m", required: false, kind: "number", defaultValue: 10, hint: "SPT only." },
      { name: "liners", label: "Sampler liners", unit: "", required: false, kind: "text", options: ["yes", "no"], defaultValue: "yes", hint: "SPT only." },
      { name: "borehole", label: "Borehole diameter", unit: "mm", required: false, kind: "number", defaultValue: 100, hint: "SPT only." },
      { name: "qc", label: "Cone resistance q_c", unit: "kPa", required: false, kind: "number", hint: "CPT only." },
      { name: "sigmaV", label: "Total vertical stress σ_v", unit: "kPa", required: false, kind: "number", hint: "CPT only." },
      { name: "soil", label: "Soil", unit: "", required: false, kind: "text", options: ["sand", "clay"], defaultValue: "sand", hint: "CPT only." },
      { name: "nk", label: "Cone factor N_k", unit: "", required: false, kind: "number", defaultValue: 15, hint: "CPT in clay only." },
      { name: "fs", label: "Sleeve friction f_s", unit: "kPa", required: false, kind: "number", hint: "CPT only, when recorded." },
      { name: "u2", label: "Pore pressure u₂", unit: "kPa", required: false, kind: "number", hint: "CPTu only, when recorded." },
      { name: "areaRatio", label: "Cone area ratio a", unit: "", required: false, kind: "number", defaultValue: 0.8, hint: "CPTu only." },
      { name: "rodLengthUnit", label: "Rod length unit", unit: "", required: false, kind: "text", options: ["m", "mm"], defaultValue: "m" },
      { name: "boreholeDiameterUnit", label: "Borehole diameter unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "stressUnit", label: "Stress unit", unit: "", required: false, kind: "text", options: ["kPa", "MPa"], defaultValue: "kPa" },
    ],
    modeNote: (v) => (v.mode === "cpt" ? "Interpreting a CPT sounding." : null),
    extraCheck: (v) => {
      if (v.mode === "cpt") {
        if (!(num(v.qc) > 0 && num(v.sigmaV) > 0)) return "CPT needs the cone resistance q_c and the total stress σ_v.";
        if (!(num(v.sigmaEff) <= num(v.sigmaV))) return "The effective stress σ′_v cannot exceed the total stress σ_v.";
        return null;
      }
      if (!(num(v.n) > 0)) return "SPT needs the raw blow count N.";
      return null;
    },
    buildBody: (v, standard) => {
      const sigmaEff = num(v.sigmaEff);
      if (!(sigmaEff > 0)) return null;
      const mode = v.mode === "cpt" ? "cpt" : "spt";
      const body: ComputeBody = {
        module: "spt-cpt-correlation",
        spMode: mode,
        spStandard: v.standard === "ASTM" ? "ASTM" : "BS",
        spSigmaEff: sigmaEff,
        standard,
      };
      if (v.rodLengthUnit === "mm") body.spRodLengthUnit = "mm";
      if (v.boreholeDiameterUnit === "m") body.spBoreholeDiameterUnit = "m";
      if (v.stressUnit === "MPa") body.spStressUnit = "MPa";
      if (mode === "spt") {
        const n = num(v.n);
        if (!(n > 0)) return null;
        body.spN = n;
        body.spER = num(v.er) > 0 ? num(v.er) : 60;
        body.spRod = num(v.rod) > 0 ? num(v.rod) : 10;
        body.spLiners = v.liners !== "no";
        body.spBorehole = num(v.borehole) > 0 ? num(v.borehole) : 100;
        return body;
      }
      const qc = num(v.qc);
      const sigmaV = num(v.sigmaV);
      if (!(qc > 0 && sigmaV > 0 && sigmaEff <= sigmaV)) return null;
      body.spQc = qc;
      body.spSigmaV = sigmaV;
      body.spSoil = v.soil === "clay" ? "clay" : "sand";
      if (body.spSoil === "clay") body.spNk = num(v.nk) > 0 ? num(v.nk) : 15;
      if (num(v.fs) > 0) body.spFs = num(v.fs);
      if (num(v.u2) > 0) {
        body.spU2 = num(v.u2);
        body.spAreaRatio = num(v.areaRatio) > 0 ? num(v.areaRatio) : 0.8;
      }
      return body;
    },
  },
  {
    key: "permeability",
    moduleKey: "geotech.permeability",
    name: "Permeability (head tests)",
    blurb: "Constant-head, falling-head or Hazen permeability.",
    params: [
      { name: "mode", label: "Test type", unit: "", required: false, kind: "text", options: ["constant_head", "falling_head", "hazen"], defaultValue: "constant_head" },
      { name: "standard", label: "Standard", unit: "", required: false, kind: "text", options: ["BS", "ASTM"], defaultValue: "BS" },
      { name: "length", label: "Specimen length L", unit: "mm", required: false, kind: "number", hint: "Head tests only." },
      { name: "area", label: "Specimen area A", unit: "mm²", required: false, kind: "number", hint: "Head tests only." },
      { name: "time", label: "Elapsed time t", unit: "s", required: false, kind: "number", hint: "Head tests only." },
      { name: "volume", label: "Volume collected V", unit: "cm³", required: false, kind: "number", hint: "Constant-head only." },
      { name: "head", label: "Head difference h", unit: "mm", required: false, kind: "number", hint: "Constant-head only." },
      { name: "standpipeArea", label: "Standpipe area a", unit: "mm²", required: false, kind: "number", hint: "Falling-head only." },
      { name: "h1", label: "Head at start h₁", unit: "mm", required: false, kind: "number", hint: "Falling-head only." },
      { name: "h2", label: "Head at end h₂", unit: "mm", required: false, kind: "number", hint: "Falling-head only — below h₁." },
      { name: "d10", label: "Effective grain size D₁₀", unit: "mm", required: false, kind: "number", hint: "Hazen only." },
      { name: "hazenC", label: "Hazen coefficient C", unit: "", required: false, kind: "number", defaultValue: 100, hint: "Hazen only." },
      { name: "lengthUnit", label: "Length unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
    ],
    extraCheck: (v) => {
      if (v.mode === "hazen") {
        if (!(num(v.d10) > 0)) return "Hazen's estimate needs the effective grain size D₁₀.";
        return null;
      }
      if (!(num(v.length) > 0 && num(v.area) > 0 && num(v.time) > 0)) {
        return "A head test needs the specimen length and area and the elapsed time.";
      }
      if (v.mode === "falling_head") {
        if (!(num(v.standpipeArea) > 0 && num(v.h1) > 0 && num(v.h2) > 0 && num(v.h2) < num(v.h1))) {
          return "A falling-head test needs the standpipe area and the heads h₁ and h₂, with h₂ below h₁.";
        }
        return null;
      }
      if (!(num(v.volume) > 0 && num(v.head) > 0)) {
        return "A constant-head test needs the volume collected and the head difference.";
      }
      return null;
    },
    buildBody: (v, standard) => {
      const mode = v.mode === "falling_head" ? "falling_head" : v.mode === "hazen" ? "hazen" : "constant_head";
      const body: ComputeBody = {
        module: "permeability",
        pmMode: mode,
        pmStandard: v.standard === "ASTM" ? "ASTM" : "BS",
        standard,
      };
      if (v.lengthUnit === "m") body.pmLengthUnit = "m";
      if (mode === "hazen") {
        const d10 = num(v.d10);
        if (!(d10 > 0)) return null;
        body.pmD10 = d10;
        body.pmHazenC = num(v.hazenC) > 0 ? num(v.hazenC) : 100;
        return body;
      }
      const length = num(v.length);
      const area = num(v.area);
      const time = num(v.time);
      if (!(length > 0 && area > 0 && time > 0)) return null;
      body.pmLength = length;
      body.pmArea = area;
      body.pmTime = time;
      if (mode === "constant_head") {
        const volume = num(v.volume);
        const head = num(v.head);
        if (!(volume > 0 && head > 0)) return null;
        body.pmVolume = volume;
        body.pmHead = head;
      } else {
        const a = num(v.standpipeArea);
        const h1 = num(v.h1);
        const h2 = num(v.h2);
        if (!(a > 0 && h1 > 0 && h2 > 0 && h2 < h1)) return null;
        body.pmStandpipeArea = a;
        body.pmH1 = h1;
        body.pmH2 = h2;
      }
      return body;
    },
  },
  {
    key: "settlement",
    moduleKey: "geotech.settlement",
    name: "Foundation settlement",
    blurb: "Immediate settlement of a shallow footing — elastic or Schmertmann — plus the total with consolidation.",
    code: "BS8004",
    params: [
      { name: "method", label: "Method", unit: "", required: false, kind: "text", options: ["elastic", "schmertmann"], defaultValue: "elastic" },
      { name: "shape", label: "Footing shape", unit: "", required: false, kind: "text", options: ["square", "rectangular", "strip", "circular"], defaultValue: "square" },
      { name: "position", label: "Settlement position", unit: "", required: false, kind: "text", options: ["centre", "corner", "average", "rigid"], defaultValue: "centre" },
      { name: "q", label: "Net applied pressure Δp", unit: "kPa", required: false, kind: "number", hint: "Or the gross pressure — one of the two." },
      { name: "qGross", label: "Gross pressure q_gross", unit: "kPa", required: false, kind: "number", hint: "Or the net pressure — one of the two. The overburden γ·D_f is deducted." },
      { name: "b", label: "Footing width B", unit: "m", required: true, kind: "number" },
      { name: "l", label: "Footing length L", unit: "m", required: false, kind: "number", hint: "Rectangular footings — at least the width." },
      { name: "df", label: "Founding depth D_f", unit: "m", required: false, kind: "number", defaultValue: 0 },
      { name: "dfUnit", label: "Founding depth unit", unit: "", required: false, kind: "text", options: ["m", "mm"], defaultValue: "m" },
      { name: "es", label: "Soil modulus E_s", unit: "MPa", required: true, kind: "number" },
      { name: "nu", label: "Poisson's ratio ν", unit: "", required: false, kind: "number", defaultValue: 0.3, hint: "Elastic method only." },
      { name: "gamma", label: "Unit weight γ", unit: "kN/m³", required: false, kind: "number", hint: "Schmertmann only — and with a gross pressure at depth." },
      { name: "tYears", label: "Time since loading t", unit: "yr", required: false, kind: "number", hint: "Schmertmann only — for the creep factor." },
      { name: "scMm", label: "Primary consolidation settlement S_c", unit: "mm", required: false, kind: "number", hint: "When a consolidation settlement is already known — added to the total." },
      { name: "sAllow", label: "Allowable settlement S_allow", unit: "mm", required: false, kind: "number", defaultValue: 25 },
    ],
    needsOneOf: [["q", "qGross"]],
    extraCheck: (v) => {
      if (v.shape === "rectangular" && !(num(v.l) >= num(v.b) && num(v.l) > 0)) {
        return "A rectangular footing needs its length L, at least the width B.";
      }
      if (v.method === "schmertmann" && !(num(v.gamma) > 0)) {
        return "Schmertmann needs the soil unit weight γ.";
      }
      if (num(v.qGross) > 0 && num(v.df) > 0 && !(num(v.gamma) > 0)) {
        return "A gross pressure with a founding depth needs the soil unit weight γ to deduct the overburden.";
      }
      return null;
    },
    buildBody: (v, standard) => {
      const q = num(v.q);
      const qGross = num(v.qGross);
      if (!((q > 0) || (qGross > 0))) return null;
      const B = num(v.b);
      if (!(B > 0)) return null;
      const method = v.method === "schmertmann" ? "schmertmann" : "elastic";
      const shape =
        v.shape === "strip" || v.shape === "circular" || v.shape === "rectangular" ? String(v.shape) : "square";
      const position =
        v.position === "corner" || v.position === "average" || v.position === "rigid" ? String(v.position) : "centre";
      const L = num(v.l);
      if (shape === "rectangular" && !(L >= B)) return null;
      const dfVal = num(v.df);
      if (qGross > 0 && dfVal > 0 && !(num(v.gamma) > 0)) return null;
      const body: ComputeBody = {
        module: "settlement",
        seMethod: method,
        seShape: shape,
        sePosition: position,
        seB: B,
        seDf: Number.isFinite(dfVal) && dfVal >= 0 ? dfVal : 0,
        standard,
      };
      if (q > 0) body.seQ = q;
      else body.seQGross = qGross;
      if (num(v.l) > 0) body.seL = num(v.l);
      if (v.dfUnit === "mm") body.seDfUnit = "mm";
      if (method === "elastic") {
        const Es = num(v.es);
        if (!(Es > 0)) return null;
        body.seEs = Es;
        body.seNu = num(v.nu) >= 0 && num(v.nu) < 0.5 ? num(v.nu) : 0.3;
      } else {
        const gamma = num(v.gamma);
        if (!(gamma > 0)) return null;
        body.seGamma = gamma;
        const Es = num(v.es);
        if (!(Es > 0)) return null;
        body.seEs = Es;
        if (num(v.tYears) > 0) body.seTYears = num(v.tYears);
      }
      if (num(v.scMm) >= 0 && v.scMm !== undefined && v.scMm !== "") body.seScMm = num(v.scMm);
      if (num(v.sAllow) > 0) body.seSAllowMm = num(v.sAllow);
      return body;
    },
  },
  {
    key: "beam-deflection",
    moduleKey: "struct.beam_deflection",
    name: "Beam deflection (closed form)",
    blurb: "Closed-form deflection for a beam case, checked against the span limit.",
    params: [
      { name: "case", label: "Load case", unit: "", required: false, kind: "text", options: ["ss_udl", "cant_udl", "fixed_udl", "ss_point_mid", "ss_point", "cant_point_end", "cant_point", "fixed_point_mid"], defaultValue: "ss_udl", hint: "ss = simply supported, cant = cantilever, fixed = fixed–fixed; udl or point load." },
      { name: "span", label: "Span L", unit: "m", required: true, kind: "number" },
      { name: "e", label: "Young's modulus E", unit: "MPa", required: true, kind: "number" },
      { name: "section_shape", label: "Section shape", unit: "", required: false, kind: "text", options: ["rectangle", "circle"], defaultValue: "rectangle", hint: "Or give the second moment I directly." },
      { name: "section_b", label: "Section width b", unit: "mm", required: false, kind: "number" },
      { name: "section_h", label: "Section depth h", unit: "mm", required: false, kind: "number" },
      { name: "section_d", label: "Section diameter d", unit: "mm", required: false, kind: "number", hint: "Circular sections only." },
      { name: "I", label: "Second moment of area I", unit: "mm⁴", required: false, kind: "number", hint: "Directly, when the section is not given." },
      { name: "w", label: "Uniform load w", unit: "kN/m", required: false, kind: "number", hint: "UDL cases only." },
      { name: "p", label: "Point load P", unit: "kN", required: false, kind: "number", hint: "Point-load cases only." },
      { name: "a", label: "Load position a", unit: "m", required: false, kind: "number", hint: "Off-centre point loads only — from the left support." },
      { name: "spanUnit", label: "Span unit", unit: "", required: false, kind: "text", options: ["m", "mm"], defaultValue: "m" },
      { name: "iUnit", label: "Second moment unit", unit: "", required: false, kind: "text", options: ["mm4", "cm4"], defaultValue: "mm4" },
      { name: "limitRatio", label: "Deflection limit ratio", unit: "", required: false, kind: "number", defaultValue: 250, hint: "The span-over-deflection limit, e.g. 250." },
    ],
    needsOneOf: [["section_b", "section_d", "I"]],
    extraCheck: (v) => {
      const kase = String(v.case ?? "ss_udl");
      const udlCases = ["ss_udl", "cant_udl", "fixed_udl"];
      const pointCases = ["ss_point_mid", "ss_point", "cant_point_end", "cant_point", "fixed_point_mid"];
      if (udlCases.includes(kase)) {
        if (!(num(v.w) > 0)) return "A UDL case needs the uniform load w.";
      } else if (pointCases.includes(kase)) {
        if (!(num(v.p) > 0)) return "A point-load case needs the point load P.";
        if ((kase === "ss_point" || kase === "cant_point") && !(num(v.a) > 0 && num(v.a) < num(v.span))) {
          return "An off-centre point load needs its position a from the left support, inside the span.";
        }
      }
      if (v.section_shape === "circle") {
        if (!(num(v.section_d) > 0)) return "A circular section needs its diameter d.";
      } else if (num(v.section_b) > 0 || num(v.section_h) > 0) {
        if (!(num(v.section_b) > 0 && num(v.section_h) > 0)) {
          return "A rectangular section needs both its width b and its depth h — or give I directly.";
        }
      }
      return null;
    },
    buildBody: (v, standard) => {
      const span = num(v.span);
      const E = num(v.e);
      if (!(span > 0 && E > 0)) return null;
      const section = sectionFields(v);
      // sectionFields returns {} (truthy!) when no dimensions are given —
      // a section only counts when it actually carries dimensions.
      const hasSection = Object.keys(section).length > 0;
      const I = num(v.I);
      if (!(hasSection || I > 0)) return null;
      const kase = String(v.case ?? "ss_udl");
      const udlCases = ["ss_udl", "cant_udl", "fixed_udl"];
      const pointCases = ["ss_point_mid", "ss_point", "cant_point_end", "cant_point", "fixed_point_mid"];
      if (![...udlCases, ...pointCases].includes(kase)) return null;
      const body: ComputeBody = {
        module: "beam-deflection",
        dfCase: kase,
        dfSpan: span,
        dfE: E,
        standard,
      };
      if (v.spanUnit === "mm") body.dfSpanUnit = "mm";
      if (hasSection) {
        body.secShape = section.secShape;
        if (section.secB !== undefined) body.secB = section.secB;
        if (section.secH !== undefined) body.secH = section.secH;
        if (section.secD !== undefined) body.secD = section.secD;
      } else {
        body.dfI = I;
        if (v.iUnit === "cm4") body.dfIUnit = "cm4";
      }
      if (udlCases.includes(kase)) {
        const w = num(v.w);
        if (!(w > 0)) return null;
        body.dfW = w;
      } else {
        const P = num(v.p);
        if (!(P > 0)) return null;
        body.dfP = P;
        if (kase === "ss_point" || kase === "cant_point") {
          const a = num(v.a);
          if (!(a > 0) || !(a < span)) return null;
          body.dfA = a;
        }
      }
      if (num(v.limitRatio) > 0) body.dfLimitRatio = num(v.limitRatio);
      return body;
    },
  },
  {
    key: "steel-tensile",
    moduleKey: "mat.steel_tensile",
    name: "Steel tensile test",
    blurb: "Yield, ultimate strength and ductility from a tensile coupon.",
    params: [
      { name: "shape", label: "Coupon shape", unit: "", required: false, kind: "text", options: ["round", "rectangular"], defaultValue: "round" },
      { name: "diameter", label: "Bar diameter d", unit: "mm", required: false, kind: "number", hint: "Round bars only." },
      { name: "width", label: "Coupon width", unit: "mm", required: false, kind: "number", hint: "Rectangular coupons only." },
      { name: "thickness", label: "Coupon thickness", unit: "mm", required: false, kind: "number", hint: "Rectangular coupons only." },
      { name: "gaugeLength", label: "Gauge length L₀", unit: "mm", required: true, kind: "number" },
      { name: "yieldLoad", label: "Yield load P_y", unit: "kN", required: true, kind: "number" },
      { name: "maxLoad", label: "Maximum load P_max", unit: "kN", required: true, kind: "number" },
      { name: "finalLength", label: "Gauge length after fracture L_u", unit: "mm", required: true, kind: "number" },
      { name: "minYield", label: "Specified minimum yield f_y", unit: "MPa", required: false, kind: "number", hint: "When the grade states one." },
      { name: "minUltimate", label: "Specified minimum ultimate f_u", unit: "MPa", required: false, kind: "number", hint: "When the grade states one." },
      { name: "minElongation", label: "Specified minimum elongation A", unit: "%", required: false, kind: "number", hint: "When the grade states one." },
      { name: "diameterUnit", label: "Diameter unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "widthUnit", label: "Width unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "thicknessUnit", label: "Thickness unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "gaugeLengthUnit", label: "Gauge length unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "yieldLoadUnit", label: "Yield load unit", unit: "", required: false, kind: "text", options: ["kN", "N"], defaultValue: "kN" },
      { name: "maxLoadUnit", label: "Maximum load unit", unit: "", required: false, kind: "text", options: ["kN", "N"], defaultValue: "kN" },
      { name: "finalLengthUnit", label: "Final length unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "minYieldUnit", label: "Minimum yield unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
      { name: "minUltimateUnit", label: "Minimum ultimate unit", unit: "", required: false, kind: "text", options: ["MPa", "kPa"], defaultValue: "MPa" },
    ],
    extraCheck: (v) => {
      if (v.shape === "rectangular") {
        if (!(num(v.width) > 0 && num(v.thickness) > 0)) return "A rectangular coupon needs its width and thickness.";
        return null;
      }
      if (!(num(v.diameter) > 0)) return "A round bar needs its diameter d.";
      return null;
    },
    buildBody: (v, standard) => {
      const gauge = num(v.gaugeLength);
      const py = num(v.yieldLoad);
      const pmax = num(v.maxLoad);
      const lu = num(v.finalLength);
      if (!(gauge > 0 && py > 0 && pmax > 0 && lu > 0)) return null;
      const shape = v.shape === "rectangular" ? "rectangular" : "round";
      const body: ComputeBody = {
        module: "steel-tensile",
        tsShape: shape,
        tsGaugeLength: gauge,
        tsYieldLoad: py,
        tsMaxLoad: pmax,
        tsFinalLength: lu,
        standard,
      };
      if (v.diameterUnit === "m") body.tsDiameterUnit = "m";
      if (v.widthUnit === "m") body.tsWidthUnit = "m";
      if (v.thicknessUnit === "m") body.tsThicknessUnit = "m";
      if (v.gaugeLengthUnit === "m") body.tsGaugeLengthUnit = "m";
      if (v.yieldLoadUnit === "N") body.tsYieldLoadUnit = "N";
      if (v.maxLoadUnit === "N") body.tsMaxLoadUnit = "N";
      if (v.finalLengthUnit === "m") body.tsFinalLengthUnit = "m";
      if (v.minYieldUnit === "kPa") body.tsMinYieldUnit = "kPa";
      if (v.minUltimateUnit === "kPa") body.tsMinUltimateUnit = "kPa";
      if (shape === "round") {
        if (!(num(v.diameter) > 0)) return null;
        body.tsDiameter = num(v.diameter);
      } else {
        if (!(num(v.width) > 0 && num(v.thickness) > 0)) return null;
        body.tsWidth = num(v.width);
        body.tsThickness = num(v.thickness);
      }
      if (num(v.minYield) > 0) body.tsMinYield = num(v.minYield);
      if (num(v.minUltimate) > 0) body.tsMinUltimate = num(v.minUltimate);
      if (num(v.minElongation) > 0) body.tsMinElongation = num(v.minElongation);
      return body;
    },
  },
  {
    key: "signal-timing",
    moduleKey: "trn.signal_timing",
    name: "Signal timing (Webster)",
    blurb: "Webster optimum cycle and green splits for the phases.",
    params: [
      { name: "lostTime", label: "Total lost time L", unit: "s", required: true, kind: "number" },
      { name: "phase1Name", label: "Phase 1 name", unit: "", required: true, kind: "text", hint: "e.g. North-South." },
      { name: "phase1Demand", label: "Phase 1 demand flow q", unit: "veh/h", required: true, kind: "number" },
      { name: "phase1Sat", label: "Phase 1 saturation flow s", unit: "veh/h", required: true, kind: "number" },
      { name: "phase2Name", label: "Phase 2 name", unit: "", required: true, kind: "text", hint: "e.g. East-West." },
      { name: "phase2Demand", label: "Phase 2 demand flow q", unit: "veh/h", required: true, kind: "number" },
      { name: "phase2Sat", label: "Phase 2 saturation flow s", unit: "veh/h", required: true, kind: "number" },
      { name: "phase3Name", label: "Phase 3 name", unit: "", required: false, kind: "text" },
      { name: "phase3Demand", label: "Phase 3 demand flow q", unit: "veh/h", required: false, kind: "number" },
      { name: "phase3Sat", label: "Phase 3 saturation flow s", unit: "veh/h", required: false, kind: "number" },
      { name: "phase4Name", label: "Phase 4 name", unit: "", required: false, kind: "text" },
      { name: "phase4Demand", label: "Phase 4 demand flow q", unit: "veh/h", required: false, kind: "number" },
      { name: "phase4Sat", label: "Phase 4 saturation flow s", unit: "veh/h", required: false, kind: "number" },
      { name: "pedPhase", label: "Pedestrian phase", unit: "", required: false, kind: "text", hint: "The phase the crossing runs with, when one is given." },
      { name: "pedCrossing", label: "Pedestrian crossing distance", unit: "m", required: false, kind: "number" },
      { name: "pedWalkSpeed", label: "Pedestrian walk speed", unit: "m/s", required: false, kind: "number", hint: "1.2 m/s unless stated." },
      { name: "crossingUnit", label: "Crossing distance unit", unit: "", required: false, kind: "text", options: ["m", "mm"], defaultValue: "m" },
    ],
    buildBody: (v, standard) => {
      const phases: { name: string; demandFlow: number; saturationFlow: number }[] = [];
      for (let i = 1; i <= 4; i++) {
        const name = String(v[`phase${i}Name`] ?? "").trim();
        const demand = num(v[`phase${i}Demand`]);
        const sat = num(v[`phase${i}Sat`]);
        if (name && demand > 0 && sat > 0) phases.push({ name, demandFlow: demand, saturationFlow: sat });
      }
      const lost = num(v.lostTime);
      if (phases.length < 2 || !(lost > 0)) return null;
      return {
        module: "signal-timing",
        sigPhases: phases,
        sigLostTime: lost,
        ...(String(v.pedPhase ?? "").trim() ? { sigPedPhase: String(v.pedPhase).trim() } : {}),
        ...(num(v.pedCrossing) > 0 ? { sigPedCrossing: num(v.pedCrossing) } : {}),
        ...(num(v.pedWalkSpeed) > 0 ? { sigPedWalkSpeed: num(v.pedWalkSpeed) } : {}),
        ...(v.crossingUnit === "mm" ? { sigCrossingUnit: "mm" } : {}),
        standard,
      };
    },
  },
  {
    key: "bar-bending-schedule",
    moduleKey: "general.bar_bending_schedule",
    name: "Bar bending schedule",
    blurb: "Cutting lengths and total steel weight per mark, with wastage.",
    params: [
      { name: "mark1", label: "Mark 1", unit: "", required: true, kind: "text", hint: "e.g. B1." },
      { name: "diameter1", label: "Mark 1 bar diameter", unit: "mm", required: true, kind: "number" },
      { name: "segments1", label: "Mark 1 segments", unit: "mm", required: true, kind: "text", hint: "Comma-separated lengths, e.g. 300,500,300,500." },
      { name: "count1", label: "Mark 1 count", unit: "", required: true, kind: "number" },
      { name: "shapeCode1", label: "Mark 1 shape code", unit: "", required: false, kind: "text", hint: "BS 8666 shape, e.g. 99 — label only." },
      { name: "hook1", label: "Mark 1 hook allowance", unit: "mm", required: false, kind: "number" },
      { name: "mark2", label: "Mark 2", unit: "", required: false, kind: "text" },
      { name: "diameter2", label: "Mark 2 bar diameter", unit: "mm", required: false, kind: "number" },
      { name: "segments2", label: "Mark 2 segments", unit: "mm", required: false, kind: "text", hint: "Comma-separated lengths." },
      { name: "count2", label: "Mark 2 count", unit: "", required: false, kind: "number" },
      { name: "shapeCode2", label: "Mark 2 shape code", unit: "", required: false, kind: "text" },
      { name: "hook2", label: "Mark 2 hook allowance", unit: "mm", required: false, kind: "number" },
      { name: "mark3", label: "Mark 3", unit: "", required: false, kind: "text" },
      { name: "diameter3", label: "Mark 3 bar diameter", unit: "mm", required: false, kind: "number" },
      { name: "segments3", label: "Mark 3 segments", unit: "mm", required: false, kind: "text", hint: "Comma-separated lengths." },
      { name: "count3", label: "Mark 3 count", unit: "", required: false, kind: "number" },
      { name: "shapeCode3", label: "Mark 3 shape code", unit: "", required: false, kind: "text" },
      { name: "hook3", label: "Mark 3 hook allowance", unit: "mm", required: false, kind: "number" },
      { name: "segmentUnit", label: "Segment unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "wastePct", label: "Wastage / laps allowance", unit: "%", required: false, kind: "number", defaultValue: 0 },
    ],
    buildBody: (v, standard) => {
      const bars: { mark: string; diameterMm: number; segmentsMm: string; count: number; shapeCode?: string; hookAllowanceMm?: number }[] = [];
      for (let i = 1; i <= 3; i++) {
        const mark = String(v[`mark${i}`] ?? "").trim();
        const diameter = num(v[`diameter${i}`]);
        const segments = String(v[`segments${i}`] ?? "").trim();
        const count = num(v[`count${i}`]);
        const segList = segments
          .split(",")
          .map((s) => Number(s.trim()))
          .filter((n) => Number.isFinite(n) && n > 0);
        if (!mark || !(diameter > 0) || segList.length === 0 || !(count > 0)) continue;
        const bar: { mark: string; diameterMm: number; segmentsMm: string; count: number; shapeCode?: string; hookAllowanceMm?: number } = {
          mark,
          diameterMm: diameter,
          segmentsMm: segments,
          count,
        };
        const shapeCode = String(v[`shapeCode${i}`] ?? "").trim();
        if (shapeCode) bar.shapeCode = shapeCode;
        if (num(v[`hook${i}`]) > 0) bar.hookAllowanceMm = num(v[`hook${i}`]);
        bars.push(bar);
      }
      if (bars.length === 0) return null;
      return {
        module: "bar-bending-schedule",
        bbBars: bars,
        ...(v.segmentUnit === "m" ? { bbSegmentUnit: "m" } : {}),
        ...(num(v.wastePct) >= 0 ? { bbWastePct: num(v.wastePct) } : {}),
        standard,
      };
    },
  },
  {
    key: "earthwork-volumes",
    moduleKey: "general.earthwork_volumes",
    name: "Earthwork volumes",
    blurb: "Cut and fill volumes by the end-area or prismoidal rule.",
    params: [
      { name: "length1", label: "Segment 1 length L", unit: "m", required: true, kind: "number" },
      { name: "area1Cut1", label: "Segment 1 cut area, start", unit: "m²", required: true, kind: "number" },
      { name: "area2Cut1", label: "Segment 1 cut area, end", unit: "m²", required: true, kind: "number" },
      { name: "areaMidCut1", label: "Segment 1 cut area, middle", unit: "m²", required: false, kind: "number", hint: "For the prismoidal rule." },
      { name: "area1Fill1", label: "Segment 1 fill area, start", unit: "m²", required: false, kind: "number" },
      { name: "area2Fill1", label: "Segment 1 fill area, end", unit: "m²", required: false, kind: "number" },
      { name: "areaMidFill1", label: "Segment 1 fill area, middle", unit: "m²", required: false, kind: "number", hint: "For the prismoidal rule." },
      { name: "length2", label: "Segment 2 length L", unit: "m", required: false, kind: "number" },
      { name: "area1Cut2", label: "Segment 2 cut area, start", unit: "m²", required: false, kind: "number" },
      { name: "area2Cut2", label: "Segment 2 cut area, end", unit: "m²", required: false, kind: "number" },
      { name: "areaMidCut2", label: "Segment 2 cut area, middle", unit: "m²", required: false, kind: "number" },
      { name: "area1Fill2", label: "Segment 2 fill area, start", unit: "m²", required: false, kind: "number" },
      { name: "area2Fill2", label: "Segment 2 fill area, end", unit: "m²", required: false, kind: "number" },
      { name: "areaMidFill2", label: "Segment 2 fill area, middle", unit: "m²", required: false, kind: "number" },
      { name: "length3", label: "Segment 3 length L", unit: "m", required: false, kind: "number" },
      { name: "area1Cut3", label: "Segment 3 cut area, start", unit: "m²", required: false, kind: "number" },
      { name: "area2Cut3", label: "Segment 3 cut area, end", unit: "m²", required: false, kind: "number" },
      { name: "areaMidCut3", label: "Segment 3 cut area, middle", unit: "m²", required: false, kind: "number" },
      { name: "area1Fill3", label: "Segment 3 fill area, start", unit: "m²", required: false, kind: "number" },
      { name: "area2Fill3", label: "Segment 3 fill area, end", unit: "m²", required: false, kind: "number" },
      { name: "areaMidFill3", label: "Segment 3 fill area, middle", unit: "m²", required: false, kind: "number" },
      { name: "lengthUnit", label: "Length unit", unit: "", required: false, kind: "text", options: ["m", "mm"], defaultValue: "m" },
    ],
    buildBody: (v, standard) => {
      const segments: { lengthM: number; area1Cut: number; area2Cut: number; areaMidCut?: number | null; area1Fill?: number; area2Fill?: number; areaMidFill?: number | null }[] = [];
      for (let i = 1; i <= 3; i++) {
        const L = num(v[`length${i}`]);
        const a1c = num(v[`area1Cut${i}`]);
        const a2c = num(v[`area2Cut${i}`]);
        if (!(L > 0) || !(a1c >= 0) || !(a2c >= 0)) continue;
        // A row counts only when at least one of its fields was actually
        // given — a blank optional slot reads as 0s and must not become
        // a phantom segment.
        const anyGiven =
          v[`length${i}`] !== undefined && v[`length${i}`] !== "" && v[`length${i}`] !== null;
        if (!anyGiven) continue;
        const seg: { lengthM: number; area1Cut: number; area2Cut: number; areaMidCut?: number | null; area1Fill?: number; area2Fill?: number; areaMidFill?: number | null } = {
          lengthM: L,
          area1Cut: a1c,
          area2Cut: a2c,
          area1Fill: num(v[`area1Fill${i}`]) >= 0 ? num(v[`area1Fill${i}`]) : 0,
          area2Fill: num(v[`area2Fill${i}`]) >= 0 ? num(v[`area2Fill${i}`]) : 0,
        };
        if (v[`areaMidCut${i}`] !== undefined && v[`areaMidCut${i}`] !== "" && num(v[`areaMidCut${i}`]) >= 0) seg.areaMidCut = num(v[`areaMidCut${i}`]);
        if (v[`areaMidFill${i}`] !== undefined && v[`areaMidFill${i}`] !== "" && num(v[`areaMidFill${i}`]) >= 0) seg.areaMidFill = num(v[`areaMidFill${i}`]);
        segments.push(seg);
      }
      if (segments.length === 0) return null;
      return {
        module: "earthwork-volumes",
        ewSegments: segments,
        ...(v.lengthUnit === "mm" ? { ewLengthUnit: "mm" } : {}),
        standard,
      };
    },
  },
  {
    key: "aggregate-grading",
    moduleKey: "mat.aggregate_grading",
    name: "Aggregate grading & properties",
    blurb: "Sieve analysis — fineness modulus and the grading envelope check.",
    params: [
      { name: "type", label: "Aggregate type", unit: "", required: false, kind: "text", options: ["fine", "coarse"], defaultValue: "fine" },
      { name: "sieve1Size", label: "Sieve 1 aperture", unit: "mm", required: true, kind: "number" },
      { name: "sieve1Retained", label: "Sieve 1 retained", unit: "g", required: true, kind: "number" },
      { name: "sieve2Size", label: "Sieve 2 aperture", unit: "mm", required: true, kind: "number" },
      { name: "sieve2Retained", label: "Sieve 2 retained", unit: "g", required: true, kind: "number" },
      { name: "sieve3Size", label: "Sieve 3 aperture", unit: "mm", required: false, kind: "number" },
      { name: "sieve3Retained", label: "Sieve 3 retained", unit: "g", required: false, kind: "number" },
      { name: "sieve4Size", label: "Sieve 4 aperture", unit: "mm", required: false, kind: "number" },
      { name: "sieve4Retained", label: "Sieve 4 retained", unit: "g", required: false, kind: "number" },
      { name: "sieve5Size", label: "Sieve 5 aperture", unit: "mm", required: false, kind: "number" },
      { name: "sieve5Retained", label: "Sieve 5 retained", unit: "g", required: false, kind: "number" },
      { name: "sieve6Size", label: "Sieve 6 aperture", unit: "mm", required: false, kind: "number" },
      { name: "sieve6Retained", label: "Sieve 6 retained", unit: "g", required: false, kind: "number" },
      { name: "pan", label: "Pan mass", unit: "g", required: false, kind: "number" },
      { name: "sieveUnit", label: "Sieve unit", unit: "", required: false, kind: "text", options: ["mm", "m"], defaultValue: "mm" },
      { name: "fmMin", label: "Fineness modulus, minimum", unit: "", required: false, kind: "number", hint: "The job's FM window, when one is specified." },
      { name: "fmMax", label: "Fineness modulus, maximum", unit: "", required: false, kind: "number", hint: "The job's FM window, when one is specified." },
    ],
    buildBody: (v, standard) => {
      const sieves: { size: number; retained: number }[] = [];
      for (let i = 1; i <= 6; i++) {
        const size = num(v[`sieve${i}Size`]);
        const retained = num(v[`sieve${i}Retained`]);
        if (size > 0 && retained >= 0 && v[`sieve${i}Size`] !== "" && v[`sieve${i}Size`] !== undefined) {
          sieves.push({ size, retained });
        }
      }
      if (sieves.length < 2) return null;
      const total = sieves.reduce((acc, s) => acc + s.retained, 0) + num(v.pan);
      if (!(total > 0)) return null;
      return {
        module: "aggregate-grading",
        agType: v.type === "coarse" ? "coarse" : "fine",
        agSieves: sieves,
        agPan: num(v.pan) >= 0 ? num(v.pan) : 0,
        ...(v.sieveUnit === "m" ? { agSieveUnit: "m" } : {}),
        ...(num(v.fmMin) >= 0 && v.fmMin !== undefined && v.fmMin !== "" ? { agFmMin: num(v.fmMin) } : {}),
        ...(num(v.fmMax) >= 0 && v.fmMax !== undefined && v.fmMax !== "" ? { agFmMax: num(v.fmMax) } : {}),
        standard,
      };
    },
  },
];

export function photoMethod(key: string | null | undefined): PhotoMethodSpec | null {
  if (!key) return null;
  return PHOTO_METHODS.find((m) => m.key === key) ?? null;
}

/** The form specs for the 37 bulk-form methods, as the orchestrator's
 *  /pick-method endpoint expects them — the registry the routed top-k
 *  is joined to (see lib/orchestrator/routed-methods.ts), NOT the pick
 *  vocabulary itself: that is the live catalog via /route-methods.
 *  `code` is the user's design code (from their practice category):
 *  strength labels follow it (f_cu under BS 8110, f_ck under EC2, f′_c
 *  under ACI), and code-standard parameters carry their code default so
 *  the orchestrator can list them as assumed values — labelled as assumed,
 *  never as stated. Single-code methods carry their own fixed code. */
export function photoMethodsForPick(code: DesignCode = "EC2"): {
  key: string;
  name: string;
  blurb: string;
  family?: string;
  code: string;
  parameters: {
    name: string;
    label: string;
    unit: string;
    required: boolean;
    hint?: string;
    options?: string[];
    defaultValue?: number | string;
    kind: PhotoParamKind;
    codeDefault?: boolean;
  }[];
  needsOneOf?: string[][];
}[] {
  const strengths = CODE_STRENGTHS[code];
  return PHOTO_METHODS.map((m) => ({
    key: m.key,
    name: m.name,
    blurb: m.blurb,
    ...(m.family ? { family: m.family } : {}),
    code: m.code ?? code,
    parameters: m.params.map((p) => ({
      name: p.name,
      label: paramLabelForCode(p.name, p.label, m.code ?? code),
      unit: p.unit,
      required: p.required,
      ...(p.hint ? { hint: p.hint } : {}),
      ...(p.options ? { options: p.options } : {}),
      ...(p.defaultValue !== undefined ? { defaultValue: p.defaultValue } : {}),
      kind: p.kind,
      ...(p.codeDefault
        ? {
            codeDefault: true,
            defaultValue:
              p.name === "fck" ? strengths.fck : p.name === "fyk" ? strengths.fyk : p.defaultValue,
          }
        : {}),
    })),
    ...(m.needsOneOf ? { needsOneOf: m.needsOneOf } : {}),
  }));
}

/** Words that name each method, for the follow-up classifier's code-first
 *  method switch: the choice-family keywords where a method has them,
 *  else the distinctive words of its name. The classifier matches these
 *  in code before asking the model, so an explicit "check the beam in
 *  shear" routes even when the model would read it as a question about
 *  the shear force the result already reports (live failure 2026-12-04).
 *  Exported for the routed slim list (lib/orchestrator/routed-methods):
 *  a routed method's keywords come from its photo key, so the code-first
 *  switch sees the same words whether the list came from the catalog or
 *  the 16-spec fallback. */
function methodKeywords(key: string, name: string): string[] {
  for (const family of PHOTO_FAMILIES) {
    const option = family.options.find((o) => o.methodKey === key);
    if (option) return option.keywords;
  }
  return name
    .split(/[^a-z0-9]+/i)
    .map((w) => w.toLowerCase())
    .filter((w) => w.length >= 3);
}

export function keywordsForMethod(key: string, name: string): string[] {
  return methodKeywords(key, name);
}

/** The slim list for the 37 bulk-form methods, as the orchestrator's
 *  /follow-up endpoint expects it: key, name, blurb, family and
 *  keywords only, no parameters — so a follow-up asking for a different
 *  calculation can be routed to one of them. This is the FALLBACK
 *  vocabulary (used when /route-methods cannot be reached); the live
 *  vocabulary is the routed top-k (see
 *  lib/orchestrator/routed-methods.slimRoutedMethods). Built from the
 *  pick payload (same 16 specs, same code) and slimmed down, so the
 *  two lists can never drift apart. */
export function photoMethodsForFollowUp(code: DesignCode = "EC2"): {
  key: string;
  name: string;
  blurb: string;
  family?: string;
  keywords: string[];
}[] {
  return photoMethodsForPick(code).map((m) => ({
    key: m.key,
    name: m.name,
    blurb: m.blurb,
    ...(m.family ? { family: m.family } : {}),
    keywords: methodKeywords(m.key, m.name),
  }));
}

/** The choice families as the orchestrator's /pick-method expects them. */
export function photoFamiliesForPick(): FamilyDescriptor[] {
  return PHOTO_FAMILIES;
}

/** The method list as the orchestrator's /extract endpoint expects it. */
export function photoMethodsForExtract(): {
  key: string;
  name: string;
  /** Engine module key — the orchestrator joins the routed live-catalog
   *  methods to these specs by moduleKey (the catalog slug and the photo
   *  key name the same method differently). */
  moduleKey: string;
  parameters: { name: string; unit: string }[];
}[] {
  return PHOTO_METHODS.map((m) => ({
    key: m.key,
    name: m.name,
    moduleKey: m.moduleKey,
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
    // The canonical name first, then the photo's own wording ("M" for
    // M_Ed) — the extraction lists the canonical name, so the alias is
    // a safety net for a model that answers in the question's words.
    const found = parameters.find((x) => x.name === p.name || (p.aliases ?? []).includes(x.name));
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

function hasPhotoValue(values: Record<string, number | string>, p: PhotoParam): boolean {
  const v = values[p.name];
  if (p.kind === "text") return typeof v === "string" && !!v.trim();
  return typeof v === "number" && Number.isFinite(v) && v > 0;
}

/** The parameters the form still needs, in spec order — the web mirror
 *  of the orchestrator pick flow's `_missing_list`: required parameters
 *  with no value, plus every member of a needsOneOf group when no option
 *  in the group has a value (a beam needs a uniform load OR a point
 *  load; a flexure section needs steel OR a design moment — neither
 *  alone is "required", but a solve with neither cannot run). */
export function missingParams(
  spec: PhotoMethodSpec,
  values: Record<string, number | string>,
): PhotoParam[] {
  const out: PhotoParam[] = [];
  const seen = new Set<string>();
  for (const p of spec.params) {
    if (!p.required) continue;
    if (hasPhotoValue(values, p)) continue;
    out.push(p);
    seen.add(p.name);
  }
  for (const group of spec.needsOneOf ?? []) {
    if (group.some((name) => {
      const p = spec.params.find((pp) => pp.name === name);
      return p !== undefined && hasPhotoValue(values, p);
    })) {
      continue;
    }
    for (const name of group) {
      if (seen.has(name)) continue;
      const p = spec.params.find((pp) => pp.name === name);
      if (p !== undefined) {
        out.push(p);
        seen.add(name);
      }
    }
  }
  return out;
}

/** Which required parameters are still empty — these block the solve. */
export function missingRequired(
  spec: PhotoMethodSpec,
  values: Record<string, number | string>,
): string[] {
  return missingParams(spec, values).map((p) => p.label);
}

/** The first parameter the form still needs — what the picker's question
 *  points at. Same order as missingRequired, so the two never disagree. */
export function firstMissingParam(
  spec: PhotoMethodSpec,
  values: Record<string, number | string>,
): string | null {
  return missingParams(spec, values)[0]?.name ?? null;
}

/** The note to show in place of the input for a parameter whose
 *  needsOneOf group is already satisfied by another member — the
 *  question decided the direction, so this side is settled and must
 *  not be presented as a field asking to be filled. Returns null when
 *  the parameter is still an editable input: its group is unsatisfied
 *  (both sides empty), it already has a value, or it carries no
 *  settledNote (a beam can carry both a uniform load and a point
 *  load, so neither side of that group is ever settled). The given
 *  side stays editable, so clearing it re-opens the other side. */
export function settledNoteFor(
  spec: PhotoMethodSpec,
  values: Record<string, number | string>,
  param: PhotoParam,
): string | null {
  if (!param.settledNote) return null;
  if (hasPhotoValue(values, param)) return null;
  for (const group of spec.needsOneOf ?? []) {
    if (!group.includes(param.name)) continue;
    const given = group.some((name) => {
      if (name === param.name) return false;
      const p = spec.params.find((pp) => pp.name === name);
      return p !== undefined && hasPhotoValue(values, p);
    });
    if (given) return param.settledNote;
  }
  return null;
}

function joinOr(labels: string[]): string {
  if (labels.length === 2) return `${labels[0]} or ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")}, or ${labels[labels.length - 1]}`;
}

/** The "Still needed before solving" line, phrased so a needsOneOf
 *  group reads as a choice, never as several requirements: an
 *  unsatisfied group renders as "one of A or B", required params as
 *  a plain list, in spec order. Returns null when nothing is missing. */
export function missingText(
  spec: PhotoMethodSpec,
  values: Record<string, number | string>,
): string | null {
  const missing = missingParams(spec, values);
  if (missing.length === 0) return null;
  const missingNames = new Set(missing.map((p) => p.name));
  const used = new Set<string>();
  const parts: string[] = [];
  for (const p of missing) {
    if (used.has(p.name)) continue;
    const group = (spec.needsOneOf ?? []).find(
      (g) => g.includes(p.name) && g.length > 1 && g.every((n) => missingNames.has(n)),
    );
    if (group) {
      const labels = group.map((n) => spec.params.find((pp) => pp.name === n)?.label ?? n);
      parts.push(`one of ${joinOr(labels)}`);
      group.forEach((n) => used.add(n));
    } else {
      parts.push(p.label);
      used.add(p.name);
    }
  }
  return parts.join(", ");
}
