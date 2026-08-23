/**
 * OmniCiv shared contracts.
 *
 * These mirror the compute engine's output contract (docs/API_SPEC.md,
 * docs/COMPUTE_MODULES.md §1). Generated types will extend/replace these as
 * modules land; the core shapes below are stable.
 */

/** Every engineering quantity carries a unit — no bare numbers. */
export interface Quantity {
  value: number;
  unit: string;
}

/** One line of the viewable Worked Calculation (docs/GUARDRAILS.md §4). */
export interface CalcStep {
  label: string;
  expression: string; // symbolic formula (LaTeX)
  substituted?: string; // formula with actual values + units
  value?: number | null;
  unit?: string | null;
  formula_id?: string | null;
  citation?: string | null; // e.g. "BS 1377-8, cl. 4.2"
  note?: string | null;
}

export interface ResultValue {
  key: string;
  value: number;
  unit: string;
  classification: "result" | "assumption" | "limitation";
}

export interface SanityCheck {
  name: string;
  passed: boolean;
  detail: string;
}

export interface Provenance {
  input_hash: string;
  module_key: string;
  module_version: string;
  engine_version: string;
  formula_id?: string | null;
  standard_citation?: string | null;
}

export interface PlotSpec {
  kind: string;
  format: "svg" | "png";
  storage_path: string | null;
  spec: Record<string, unknown>;
}

/** The full result envelope returned by a compute module. */
export interface ComputeResult {
  status: "ok" | "anomaly" | "validation_error";
  results?: ResultValue[];
  assumptions?: string[];
  steps?: CalcStep[]; // the Worked Calculation — always present on success
  plots?: PlotSpec[];
  checks?: SanityCheck[];
  provenance?: Provenance;
  errors?: unknown[]; // present when status === "validation_error"
}

export type StandardFamily =
  | "eurocode"
  | "bs"
  | "aci"
  | "astm"
  | "aashto"
  | "is"
  | "local_africa"
  | "manuals";

export type Domain =
  | "geotechnical"
  | "structural"
  | "materials"
  | "hydraulics"
  | "transportation"
  | "surveying"
  | "quantities";
