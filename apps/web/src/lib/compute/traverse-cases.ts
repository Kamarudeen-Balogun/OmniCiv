import cases from "./traverse-case-inputs.json";
import type { ComputeBody } from "./run";

/** Authored observations only. All reductions and tolerance decisions come from Python. */
export const TRAVERSE_CASES = cases;
export function traverseCaseBody(id: string): ComputeBody {
  const scenario = cases.find((item) => item.id === id);
  if (!scenario) throw new Error("Unknown traverse example.");
  const input = scenario.inputs;
  return {
    module: "traverse-bowditch",
    legs: structuredClone(input.legs),
    startEasting: input.start_e,
    startNorthing: input.start_n,
    lengthUnit: input.length_unit,
    travMinPrecision: input.min_precision ?? null,
  };
}
