import cases from "./geotech-case-inputs.json";
import type { ComputeBody } from "./run";

/** Authored inputs only. All calculations and checks come from Python. */
export const GEOTECH_CASES = cases;
export function geotechCaseBody(id: string): ComputeBody {
  const scenario = cases.find((item) => item.id === id);
  if (!scenario) throw new Error("Unknown geotech example.");
  return structuredClone(scenario.inputs) as ComputeBody;
}
