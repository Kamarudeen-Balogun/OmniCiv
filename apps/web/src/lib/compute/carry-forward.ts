/**
 * H6 carry-forward: which results can feed the next calculation.
 *
 * Server-safe (pure data + functions, no "use client", no DB or Node
 * imports) — VerifiablePanel is a SERVER component and calls `isCarryable`
 * during render, so this map MUST live here, not in CarryForwardButton.tsx:
 * a plain function exported from a "use client" module comes through as
 * `undefined` on the server (only component exports survive the client
 * reference), which broke the production build with
 * "TypeError: J is not a function" on every page rendering a
 * VerifiablePanel (home + all 25 guide pages). The button itself stays in
 * CarryForwardButton.tsx; it is the only writer of the carried value.
 */

const CARRYABLE: Record<string, string[]> = {
  "geotech.consolidation": ["Sc"],
  "hyd.pipe_flow": ["hf"],
  "hyd.rational_runoff": ["Qp"],
  "struct.rc_beam_flexure": ["A_s_req"],
  "struct.steel_tension": ["N_t_Rd"],
  "struct.pavement_traffic": ["W18"],
  "geotech.bearing_capacity": ["q_allow"],
  "geotech.pile_capacity": ["Qult", "fs", "qb"],
};

export function isCarryable(moduleKey: string, outputKey: string): boolean {
  return (CARRYABLE[moduleKey] ?? []).includes(outputKey);
}
