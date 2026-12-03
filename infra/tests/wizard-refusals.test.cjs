// Wizard hard refusals: physically impossible combinations must be refused
// in the wizard (Continue/Review/Run disabled, engine never reached) with
// an error that teaches why — never computed and shown.
// Regression guard for the 2026-12-03 owner decision on phase
// relationships (oversaturated S_r > 100% hard-blocks like venturi and
// DDM, with an explanatory error), plus the two earlier refusals it
// patterns on. Source-parse assertions, like picker-coverage.test.cjs:
// inputsValid and the step-3 UI live in the component, not in an
// exportable module.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const wizardSrc = fs.readFileSync(
  path.resolve(__dirname, "../../apps/web/src/components/analyses/NewAnalysisWizard.tsx"),
  "utf8",
);

function branch(src, method) {
  const marker = `if (method === "${method}") {`;
  const start = src.indexOf(marker);
  assert.notEqual(start, -1, `no inputsValid branch for ${method}`);
  // The branch ends at the next "if (method ===" at the same depth, or
  // the memo close. Slice generously and match within it.
  const next = src.indexOf('if (method === "', start + marker.length);
  return src.slice(start, next === -1 ? start + 4000 : next);
}

function uiSection(src, method) {
  const marker = `{step === 3 && method === "${method}" && (`;
  const start = src.indexOf(marker);
  assert.notEqual(start, -1, `no step-3 UI for ${method}`);
  return src.slice(start, start + 6000);
}

// The refusal rule itself, in the engine's own rounding: S_r = w·G_s/e
// in %, rounded to 1 decimal; 100.0% (full saturation) passes, anything
// above refuses. Mirrors services/compute tests/test_phase_relationships.py.
function srPct(e, wPct, gs) {
  return Math.round(((wPct * gs) / e) * 10) / 10;
}

test("phase: golden defaults give S_r 95.3% (pass) and e 0.50 gives 162.0% (refuse)", () => {
  assert.equal(srPct(0.85, 30, 2.7), 95.3);
  assert.equal(srPct(0.5, 30, 2.7), 162.0);
  assert.equal(srPct(1.0, 50, 2.0), 100.0); // full saturation is allowed
  assert.equal(srPct(0.99, 50, 2.0), 101.0); // just over refuses
});

test("phase: inputsValid refuses S_r above 100% (wizard block, engine never reached)", () => {
  const b = branch(wizardSrc, "phase-relationships");
  assert.match(b, /phSrPct/, "phase branch must use the derived saturation");
  assert.match(b, /phSrPct.*<=\s*100|100.*phSrPct/, "phase branch must cap S_r at 100%");
  assert.match(b, /isPos\(phE\)/, "void ratio must still be positive");
  assert.match(b, /phW >= 0/, "water content may still be zero (dry soil)");
});

test("phase: the refusal error names the constraint and the offending numbers", () => {
  const ui = uiSection(wizardSrc, "phase-relationships");
  assert.match(ui, /phSrPct != null && phSrPct > 100/, "oversaturation gets its own message");
  assert.match(ui, /cannot exceed 100%/, "message names the 100% ceiling");
  assert.match(ui, /cannot hold more water than their own volume/, "message teaches why");
  assert.match(ui, /phSrPct\.toFixed\(1\)/, "message shows the computed S_r");
  assert.match(ui, /Check the water content/, "message points at the inputs to fix");
});

test("phase: the derived S_r is the engine's formula, 1-decimal rounded", () => {
  const m = wizardSrc.match(/const phSrPct = useMemo\(\(\) => \{[\s\S]*?\}, \[(.*?)\]\);/);
  assert.ok(m, "phSrPct useMemo must exist");
  assert.match(m[0], /phW \* phGs|\(phW \/ 100\) \* phGs/, "S_r = w·G_s/e");
  assert.match(m[0], /\/ phE/, "divided by the void ratio");
  assert.match(m[0], /Math\.round\(.*\* 10\) \/ 10/, "rounded to 1 decimal like the engine");
  assert.deepEqual(
    m[1].split(",").map((s) => s.trim()),
    ["phE", "phW", "phGs"],
    "phSrPct deps",
  );
  // inputsValid must re-run when the derived saturation changes.
  const memo = wizardSrc.slice(wizardSrc.indexOf("const inputsValid"));
  assert.match(memo, /phSrPct,/, "inputsValid deps must include phSrPct");
});

test("venturi: D2 < D1 refusal still present (throat strictly narrower)", () => {
  const b = branch(wizardSrc, "venturi-meter");
  assert.match(b, /numLt\(vnD2, vnD1\)/, "venturi refuses D2 >= D1");
});

test("ddm: L/D <= 2 refusal still present", () => {
  const b = branch(wizardSrc, "rc-slab-ddm");
  assert.match(b, /\(ddmL \?\? 0\) <= 2\.0 \* \(ddmD \?\? 0\)/, "DDM refuses L > 2D");
});
