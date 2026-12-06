/**
 * Smoke: slope run title names the method actually run (polish P3, 2026-12-06).
 *
 * The live pass (section 3) caught a Culmann planar run headed
 * "Infinite-slope factor of safety with pore pressure (cohesionless, rᵤ)":
 * every live run was stamped with the fallback example's title, and the
 * fallback example is the infinite-slope case. `slopeRunTitle` derives the
 * heading from the canonical inputs' `method` + `solve_for`, following the
 * method labels the wizard itself uses — so a planar run is headed
 * "Culmann planar factor of safety", a slices run "Method of slices
 * factor of safety (Fellenius & Bishop)", and a critical-height run
 * names the height/depth it solved for. Unknown or missing inputs fall
 * back to the generic family title, never to a method not run.
 *
 * Run from apps/web:
 *   npx tsx --tsconfig ./scripts/smoke-tsconfig.json --import ~/workspace/omniciv-diagnosis/stub-react-register.mjs scripts/smoke-slope-run-title.mts
 * (--tsconfig BEFORE --import; the stub register covers `react` and
 * `server-only`, which plain node cannot load. Exit 1 on any failed case.)
 */
import { slopeRunTitle } from "../src/lib/compute/run";

let failures = 0;
function check(name: string, actual: unknown, expected: unknown): void {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
}

// The live S3 case: Culmann planar, solve for FS.
check(
  "planar fos",
  slopeRunTitle({ method: "planar", solve_for: "fos" }),
  "Culmann planar factor of safety",
);
check(
  "infinite fos",
  slopeRunTitle({ method: "infinite", solve_for: "fos" }),
  "Infinite-slope factor of safety",
);
check(
  "slices fos",
  slopeRunTitle({ method: "slices", solve_for: "fos" }),
  "Method of slices (Fellenius & Bishop) factor of safety",
);
check(
  "planar critical height",
  slopeRunTitle({ method: "planar", solve_for: "critical_height" }),
  "Culmann planar critical height",
);
check(
  "infinite critical slip depth",
  slopeRunTitle({ method: "infinite", solve_for: "critical_height" }),
  "Infinite-slope critical slip depth",
);
// Unknown / missing inputs never claim a method not run.
check("missing method defaults to infinite", slopeRunTitle({ solve_for: "fos" }), "Infinite-slope factor of safety");
check("unknown method defaults to infinite", slopeRunTitle({ method: "bishop", solve_for: "fos" }), "Infinite-slope factor of safety");
check("null inputs", slopeRunTitle(null), "Infinite-slope factor of safety");
check("missing solve_for defaults to fos", slopeRunTitle({ method: "planar" }), "Culmann planar factor of safety");

if (failures > 0) {
  console.error(`${failures} smoke check(s) failed`);
  process.exit(1);
}
console.log("slope-run-title smoke: all checks passed");
