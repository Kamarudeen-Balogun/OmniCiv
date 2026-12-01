import VERIFIED_TESTING_EXAMPLES from "@/lib/compute/verified-testing-examples.json";
import type { ResultValue } from "@/lib/compute/types";

/**
 * Published worked examples — the source of the public engine-verification
 * page (/verify) and its route (/api/verify). The entries are the same golden
 * examples the wizard shows as "worked examples": hand-verified, generated
 * from the live engine, and stored with their exact inputs, input hash and
 * expected headline results.
 *
 * A JSON key can carry a `:variant` suffix (the three svy.levelling field
 * examples share one engine module). `baseModuleKey()` strips it — the
 * variant's own `inputPayload` is what gets re-run, so each variant verifies
 * independently against its own published results.
 */

export type PublishedExampleEntry = {
  example: {
    title: string;
    summary: string;
    inputs: { label: string; value: string }[];
    results: ResultValue[];
    provenance: {
      moduleKey: string;
      moduleVersion: string;
      standard: string;
      formulaLatex: string;
    };
  };
  inputPayload: Record<string, unknown>;
  inputHash: string;
  engineVersion: string;
};

/** Display-only fields — what the /verify page ships to the browser. The
 *  input payload stays server-side; the route looks it up by key. */
export type PublishedExampleDisplay = {
  key: string;
  moduleKey: string;
  department: string;
  title: string;
  summary: string;
  inputs: { label: string; value: string }[];
  results: ResultValue[];
  inputHash: string;
  engineVersion: string;
  moduleVersion: string;
  standard: string;
};

/** Department labels — the same names the Methods catalog uses. */
const DEPARTMENT_BY_PREFIX: Record<string, string> = {
  geotech: "Geotechnical",
  struct: "Structural",
  hyd: "Water & Hydraulics",
  mat: "Materials",
  svy: "Surveying & Geomatics",
  trn: "Transportation",
  env: "Environmental",
};

const ENTRIES = VERIFIED_TESTING_EXAMPLES as unknown as Record<
  string,
  PublishedExampleEntry
>;

export function baseModuleKey(key: string): string {
  return key.split(":")[0];
}

export function getPublishedExampleEntry(
  key: string,
): PublishedExampleEntry | null {
  return ENTRIES[key] ?? null;
}

function toDisplay(key: string, entry: PublishedExampleEntry): PublishedExampleDisplay {
  const moduleKey = baseModuleKey(key);
  const prefix = moduleKey.split(".")[0];
  return {
    key,
    moduleKey,
    department: DEPARTMENT_BY_PREFIX[prefix] ?? "General",
    title: entry.example.title,
    summary: entry.example.summary,
    inputs: entry.example.inputs,
    results: entry.example.results,
    inputHash: entry.inputHash,
    engineVersion: entry.engineVersion,
    moduleVersion: entry.example.provenance.moduleVersion,
    standard: entry.example.provenance.standard,
  };
}

/** Every published example, in catalogue order, grouped by the client. */
export function listPublishedExamples(): PublishedExampleDisplay[] {
  return Object.entries(ENTRIES).map(([key, entry]) => toDisplay(key, entry));
}

/** Strip an optional "sha256:" prefix so an engine hash and a stored hash
 *  compare on the hex alone — the published entries carry the prefix, the
 *  engine's own hash may or may not. */
export function normaliseHash(hash: string): string {
  return hash.replace(/^sha256:/, "");
}
