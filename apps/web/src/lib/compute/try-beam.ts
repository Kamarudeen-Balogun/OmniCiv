import type { ComputeBody } from "./run";
import { BEAM_EXAMPLE } from "./beam-example";

/**
 * Pure logic for the public Try It beam demo (/try): beam-type presets,
 * validation and the engine request body. Kept free of React so the smoke
 * test can exercise it directly. Mirrors the wizard's beam rules
 * (NewAnalysisWizard: BeamPreset, beamDeterminacy, the band editor) in a
 * smaller shape — the demo has no applied moments and only a rectangular
 * section — but the engine contract is identical: supports are pin / roller /
 * fixed, E + section are optional, and nothing is defaulted silently.
 */

export type TryBeamType = "simple" | "cantilever" | "custom";
export type TrySupportKind = "pin" | "roller" | "fixed";
/**
 * Numeric fields are `number | null` so a cleared field stays empty in the
 * form (NumberField) instead of collapsing to 0 — null is missing/invalid,
 * never a silent 0. validateTryBeam rejects nulls, and buildTryBeamBody
 * only runs after validation, so a null never reaches the engine (the
 * `?? 0` fallbacks there are dead-code guards for the type, not values).
 */
export type TrySupportRow = { position: number | null; kind: TrySupportKind };
export type TryPointRow = { magnitude: number | null; position: number | null };
export type TryBandRow = { start: number | null; end: number | null; wStart: number | null; wEnd: number | null };

export type TryBeamInput = {
  span: number | null;
  beamType: TryBeamType;
  /** Edited supports; only used when beamType is "custom". */
  supports: TrySupportRow[];
  points: TryPointRow[];
  bands: TryBandRow[];
  /** Raw text for the optional stiffness fields; "" means blank. */
  e: string;
  b: string;
  h: string;
};

/** The verified worked example, as the prefill — same numbers as BEAM_EXAMPLE. */
export const TRY_BEAM_PREFILL: TryBeamInput = {
  span: 8,
  beamType: "simple",
  supports: [
    { position: 0, kind: "pin" },
    { position: 8, kind: "roller" },
  ],
  points: [{ magnitude: 40, position: 4 }],
  bands: [{ start: 0, end: 8, wStart: 10, wEnd: null }],
  e: "200",
  b: "0.2",
  h: "0.4",
};

export const TRY_BEAM_TYPES: { value: TryBeamType; label: string; hint: string }[] = [
  { value: "simple", label: "Simply supported", hint: "Pin at 0, roller at the end." },
  { value: "cantilever", label: "Cantilever", hint: "Fixed at 0, free at the end." },
  { value: "custom", label: "Custom", hint: "Place your own supports." },
];

/** The supports the engine actually gets for the chosen beam type. */
export function tryBeamSupports(input: TryBeamInput): TrySupportRow[] {
  if (input.beamType === "simple") {
    return [
      { position: 0, kind: "pin" },
      { position: input.span, kind: "roller" },
    ];
  }
  if (input.beamType === "cantilever") return [{ position: 0, kind: "fixed" }];
  return input.supports;
}

/**
 * Restraint count: pin/roller 1, fixed 2. Same rule as the wizard.
 * TRANSVERSE count — the beam carries vertical loads only, so a fixed end
 * counts 2 (vertical reaction + fixing moment) against the 2 transverse
 * equilibrium equations (ΣF_y = 0, ΣM = 0). In full 2-D a fixed end has a
 * third, horizontal restraint; the determinacy readouts state the full count
 * alongside it (pin 2, roller 1, fixed 3 against the 3 equilibrium equations).
 * Do not "fix" this to 3 — the engine (beam.py step 2) and the
 * beam-statics course use the same transverse count.
 */
export function tryBeamDeterminacy(supports: TrySupportRow[]): {
  r: number;
  state: "determinate" | "indeterminate" | "mechanism";
} {
  const r = supports.reduce((sum, s) => sum + (s.kind === "fixed" ? 2 : 1), 0);
  return { r, state: r < 2 ? "mechanism" : r === 2 ? "determinate" : "indeterminate" };
}

/**
 * The same supports counted in full 2-D (pin 2, roller 1, fixed 3) with the
 * full degree of indeterminacy. Kept separate from tryBeamDeterminacy so its
 * return shape — and the smoke checks on it — never change. The full degree
 * is rFull − 3; never write r − 3 against the transverse r.
 */
export function tryBeamFullDeterminacy(supports: TrySupportRow[]): {
  rFull: number;
  degreeFull: number;
} {
  const rFull = supports.reduce(
    (sum, s) => sum + (s.kind === "fixed" ? 3 : s.kind === "pin" ? 2 : 1),
    0,
  );
  return { rFull, degreeFull: rFull - 3 };
}

export type TryStiffness = {
  /** How many of E, b, h are filled in. */
  filled: number;
  /** True when all three are filled with numbers greater than 0. */
  complete: boolean;
  /** Field names that were filled but are not numbers greater than 0. */
  bad: string[];
  e: number | null;
  b: number | null;
  h: number | null;
};

/**
 * Round a parsed number to 6 decimal places. Float32 artefacts (b
 * 0.20000000298023224, h 0.4000000059604645) were observed live in the
 * section fields although no float32/fround path exists anywhere in web or
 * engine — the same class of phantom as the α_cc 0.8500000238418579 case,
 * which is normalised at every boundary. Healing at parse time guarantees
 * the stored value is the clean decimal the user typed (0.2, 0.4, 200):
 * 6 dp is far finer than any E / section value needs, and every
 * normally-typed value passes through untouched.
 */
export function cleanDecimal(n: number): number {
  if (!Number.isFinite(n)) return n;
  return Math.round(n * 1e6) / 1e6;
}

function parsePositive(raw: string): number | null {
  const t = raw.trim();
  if (t === "") return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n <= 0) return null;
  const clean = cleanDecimal(n);
  return clean > 0 ? clean : null;
}

export function tryBeamStiffness(input: TryBeamInput): TryStiffness {
  const e = parsePositive(input.e);
  const b = parsePositive(input.b);
  const h = parsePositive(input.h);
  const bad: string[] = [];
  if (input.e.trim() !== "" && e == null) bad.push("E");
  if (input.b.trim() !== "" && b == null) bad.push("b");
  if (input.h.trim() !== "" && h == null) bad.push("h");
  const filled = [e, b, h].filter((v) => v != null).length;
  return { filled, complete: filled === 3 && bad.length === 0, bad, e, b, h };
}

/** First validation problem, in the same honest wording as the wizard, or null. */
export function validateTryBeam(input: TryBeamInput): string | null {
  if (input.span == null || !Number.isFinite(input.span) || input.span <= 0) {
    return "Span must be greater than 0.";
  }
  const supports = tryBeamSupports(input);
  for (const s of supports) {
    if (s.position == null || !Number.isFinite(s.position) || s.position < 0 || s.position > input.span) {
      return "Each support must sit on the span (0 to L).";
    }
  }
  for (let i = 0; i < supports.length; i++) {
    for (let j = i + 1; j < supports.length; j++) {
      const a = supports[i].position;
      const b = supports[j].position;
      if (a != null && b != null && Math.abs(a - b) < 1e-9) {
        return "Two supports cannot sit at the same position — move one or remove it.";
      }
    }
  }
  const det = tryBeamDeterminacy(supports);
  if (det.state === "mechanism") {
    return "This beam is a mechanism (r = 1 transverse) — it would collapse. Add a support: a pin + roller, a fixed end, or a second support.";
  }
  for (const p of input.points) {
    if (p.magnitude == null || p.position == null) {
      return "Give every point load a magnitude and a position.";
    }
    if (p.magnitude < 0) return "Loads cannot be negative — a downward load is positive.";
    if (p.position < 0 || p.position > input.span) {
      return "Each point load must sit on the span (0 to L).";
    }
  }
  for (const band of input.bands) {
    if (band.start == null || band.end == null || band.wStart == null) {
      return "Give every distributed load a start, an end and an intensity.";
    }
    if (band.start < 0 || band.end > input.span || band.start >= band.end) {
      return "Each distributed load needs a start before its end, both on the span.";
    }
    if (band.wStart < 0 || (band.wEnd != null && band.wEnd < 0)) {
      return "Loads cannot be negative — a downward load is positive.";
    }
  }
  const hasLoad =
    input.points.some((p) => (p.magnitude ?? 0) > 0) ||
    input.bands.some((b) => (b.wStart ?? 0) > 0 || (b.wEnd != null && b.wEnd > 0));
  if (!hasLoad) {
    return "Give the beam at least one load — a point load or a distributed load.";
  }
  const st = tryBeamStiffness(input);
  if (st.bad.length > 0) {
    return "E, b and h must each be a number greater than 0 when given.";
  }
  if (st.filled > 0 && st.filled < 3) {
    return "For deflection, give E, b and h together — or leave all three blank for reactions, shear and moment only.";
  }
  return null;
}

/**
 * The engine request body. Zero loads are dropped; E + section are sent only
 * when all three are given — otherwise the run is statics-only and the engine
 * returns reactions, shear and moment with no deflection. No defaults are
 * invented: a blank E or section simply means no deflection.
 */
export function buildTryBeamBody(input: TryBeamInput): ComputeBody {
  const st = tryBeamStiffness(input);
  // Only called after validateTryBeam passes, so every nullable field here
  // is filled; the `?? 0` fallbacks are type-level guards, never live values.
  return {
    module: "beam",
    span: input.span ?? 0,
    udl: null,
    pointLoads: input.points
      .filter((p) => (p.magnitude ?? 0) > 0)
      .map((p) => ({ magnitude: p.magnitude ?? 0, position: p.position ?? 0 })),
    supports: tryBeamSupports(input).map((s) => ({ position: s.position ?? 0, kind: s.kind })),
    distributedLoads: input.bands
      .filter((b) => (b.wStart ?? 0) > 0 || (b.wEnd != null && b.wEnd > 0))
      .map((b) => ({ start: b.start ?? 0, end: b.end ?? 0, wStart: b.wStart ?? 0, wEnd: b.wEnd })),
    appliedMoments: [],
    standard: BEAM_EXAMPLE.provenance.standard,
    ...(st.complete
      ? {
          beamE: st.e as number,
          beamSection: { shape: "rectangular" as const, b: st.b as number, h: st.h as number },
        }
      : {}),
  };
}
