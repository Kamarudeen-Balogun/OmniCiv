import cases from "./struct-case-inputs.json";
import type { ComputeBody } from "./run";

/** Authored inputs only. All calculations and checks come from Python. */
export const STRUCT_CASES = cases;
export function structCaseBody(id: string): ComputeBody {
  const scenario = cases.find((item) => item.id === id);
  if (!scenario) throw new Error("Unknown structural example.");
  return structuredClone(scenario.inputs) as ComputeBody;
}
