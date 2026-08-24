/**
 * Shared shapes for compute-engine output as the UI consumes it. These mirror
 * the deterministic Python engine's response (services/compute) — the UI never
 * derives numbers, it only renders what the engine returns, including the
 * step-by-step Worked Calculation that makes every result cross-checkable.
 */

export type CalcStep = {
  label: string;
  expression: string; // symbolic form (LaTeX-ish source)
  substituted?: string; // same formula with actual values + units
  value?: number | null;
  unit?: string | null;
  citation?: string | null; // e.g. "BS 1377-8, cl. 4.2"
  formulaId?: string | null;
  note?: string | null; // rounding / assumption
};

export type ComputeCheck = {
  name: string;
  passed: boolean;
  detail: string;
};

export type ResultValue = {
  key: string; // engine key, e.g. "phi_prime"
  symbol: string; // display symbol, e.g. "φ′"
  label: string; // human label, e.g. "Effective friction angle"
  value: number;
  unit: string;
  classification: "result" | "intermediate";
};

/**
 * A declared quantity in the analysis — the nomenclature. Every symbol used in
 * the worked steps is defined here first (correct engineering notation, its
 * meaning, and its value), so the derivation reads like a proper hand
 * calculation: state the parameters, then compute.
 */
export type Parameter = {
  symbol: string; // LaTeX source, e.g. "\\sigma_3", "\\varphi'"
  name: string; // "Confining (cell) pressure"
  value?: string | number | null; // given or derived value (string allows "100, 200" across tests)
  unit?: string | null;
  role: "given" | "derived"; // measured/assumed input vs. computed quantity
  note?: string | null;
};

/**
 * Plot data emitted by the engine for a result. A discriminated union (on
 * `kind`) so the UI can render the right diagram; grows as modules add more.
 */
export type MohrPlot = {
  kind: "mohr_circles";
  unit: string; // stress unit, e.g. "kPa"
  circles: { sigma3: number; sigma1: number; label?: string }[];
  phi: number; // effective friction angle φ′, degrees
  cohesion: number; // effective cohesion c′, in `unit`
};

/** Shear-force & bending-moment diagram for a 1-D beam. */
export type BeamPlot = {
  kind: "beam_diagram";
  length: number; // span L
  lengthUnit: string; // "m"
  forceUnit: string; // "kN"
  momentUnit: string; // "kN·m"
  supports: { position: number; kind: "pin" | "roller" }[];
  pointLoads: { position: number; magnitude: number }[];
  udl?: { w: number; from: number; to: number } | null;
  reactions: { position: number; value: number; label: string }[];
  shear: { x: number; v: number }[]; // sampled V(x); duplicate x = a jump
  moment: { x: number; m: number }[]; // sampled M(x)
  maxMoment: { x: number; m: number };
};

export type PlotSpec = MohrPlot | BeamPlot;

export type Provenance = {
  moduleKey: string;
  moduleVersion: string;
  formulaId: string;
  formulaLatex: string;
  standard: string;
};

/** A complete, self-contained worked analysis result. */
export type WorkedExample = {
  title: string;
  summary: string;
  status: "ok" | "anomaly" | "validation_error";
  inputs: { label: string; value: string }[];
  parameters?: Parameter[];
  results: ResultValue[];
  assumptions: string[];
  steps: CalcStep[];
  plot?: PlotSpec | null;
  checks: ComputeCheck[];
  provenance: Provenance;
};
