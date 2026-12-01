import type { ComputeBody } from "@/lib/compute/run";
import { BEAM_EXAMPLE } from "@/lib/compute/beam-example";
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
