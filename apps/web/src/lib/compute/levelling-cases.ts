import cases from "./levelling-case-inputs.json";
import type { ComputeBody } from "./run";

/** Authored observations only. All reductions and tolerance decisions come from Python. */
export const LEVELLING_CASES = cases;
export function levellingCaseBody(id: string): ComputeBody {
  const scenario = cases.find((item) => item.id === id);
  if (!scenario) throw new Error("Unknown levelling example.");
  const input = scenario.inputs;
  return {
    module: "levelling",
    lvlMethod: input.method,
    lvlDatumRl: input.datum_rl,
    lvlStations: structuredClone(input.stations),
    lvlClosingRl: input.closing_rl ?? null,
    lvlAdjust: input.adjust,
    lvlPermissibleMm: input.permissible_mm ?? null,
    lvlLengthUnit: input.length_unit,
  };
}
