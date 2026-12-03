/**
 * Custom calculations — a user-defined formula the Python engine evaluates.
 *
 * A definition is named inputs (value + unit), a sequence of steps (each one
 * expression over the inputs and earlier steps, with a declared result unit)
 * and optional boolean checks. The engine evaluates it with a whitelisted
 * AST walker (never eval()) and pint dimensional checking — a formula whose
 * units don't work is refused, not answered wrong. The engine checks
 * arithmetic and dimensions only; whether the formula is the right
 * engineering stays with the author, and the result says so.
 *
 * Shape limits mirror the engine schema (services/compute/
 * omniciv_compute/schemas/general/custom_formula.py): 20 inputs, 30 steps,
 * 10 checks, expressions ≤ 500 chars, keys ^[A-Za-z][A-Za-z0-9_]*$.
 * validateDefinition below is the client-side shape check — the engine
 * re-validates everything before it runs.
 */

export type CustomInput = {
  key: string;
  label: string;
  /** `number | null` so a cleared value stays empty in the form (NumberField)
   *  instead of collapsing to 0 — null is missing/invalid, never a silent 0;
   *  validateDefinition rejects it ("give a number") and the DB layer
   *  re-validates, so null never reaches the engine. */
  value: number | null;
  unit: string;
};

export type CustomStep = {
  key: string;
  label: string;
  expression: string;
  unit: string;
};

export type CustomCheck = {
  name: string;
  expression: string;
  message: string;
};

export type CustomDefinition = {
  title: string;
  inputs: CustomInput[];
  steps: CustomStep[];
  checks: CustomCheck[];
};

export const MAX_CUSTOM_INPUTS = 20;
export const MAX_CUSTOM_STEPS = 30;
export const MAX_CUSTOM_CHECKS = 10;
export const MAX_EXPRESSION_LENGTH = 500;

const KEY_RE = /^[A-Za-z][A-Za-z0-9_]*$/;

/** The sample definition — a simply-supported beam moment from UDL only. */
export const SAMPLE_CUSTOM_DEFINITION: CustomDefinition = {
  title: "Beam moment — wL²/8",
  inputs: [
    { key: "w", label: "Uniform load", value: 10, unit: "kN/m" },
    { key: "L", label: "Span", value: 8, unit: "m" },
  ],
  steps: [
    { key: "M", label: "Maximum moment", expression: "w * L ** 2 / 8", unit: "kN*m" },
    { key: "V", label: "Maximum shear", expression: "w * L / 2", unit: "kN" },
  ],
  checks: [
    {
      name: "Moment within capacity",
      expression: "M <= 100",
      message: "M must not exceed 100 kN·m",
    },
  ],
};

/**
 * A blank definition — one empty input row and one empty step row, no
 * checks. New calculations start from this so "Save & run" can never save
 * the sample as the user's own; the sample is loaded only from the
 * builder's explicit "Load sample" action. Values use 0 (like the
 * builder's "Add input" rows) because validateDefinition requires a
 * finite number per input.
 */
export const EMPTY_CUSTOM_DEFINITION: CustomDefinition = {
  title: "",
  inputs: [{ key: "x1", label: "", value: 0, unit: "" }],
  steps: [{ key: "y1", label: "", expression: "", unit: "" }],
  checks: [],
};

/**
 * Client-side shape check for a definition. Returns the problems, empty
 * when the shape is sound. The engine re-checks everything (names, units,
 * dimensions) before it runs — this only catches typos early in the form.
 */
export function validateDefinition(def: unknown): string[] {
  const problems: string[] = [];
  if (!def || typeof def !== "object") return ["A definition is required."];
  const d = def as Partial<CustomDefinition>;
  if (!d.title || !String(d.title).trim()) problems.push("Give the calculation a title.");
  if (!Array.isArray(d.inputs) || d.inputs.length === 0) {
    problems.push("Add at least one input.");
  } else if (d.inputs.length > MAX_CUSTOM_INPUTS) {
    problems.push(`At most ${MAX_CUSTOM_INPUTS} inputs.`);
  }
  if (!Array.isArray(d.steps) || d.steps.length === 0) {
    problems.push("Add at least one step.");
  } else if (d.steps.length > MAX_CUSTOM_STEPS) {
    problems.push(`At most ${MAX_CUSTOM_STEPS} steps.`);
  }
  if (Array.isArray(d.checks) && d.checks.length > MAX_CUSTOM_CHECKS) {
    problems.push(`At most ${MAX_CUSTOM_CHECKS} checks.`);
  }
  const seen = new Map<string, string>();
  const claimKey = (key: string, where: string) => {
    if (!KEY_RE.test(key)) {
      problems.push(`${where}: key "${key}" must start with a letter and use only letters, digits and _.`);
      return;
    }
    if (seen.has(key)) {
      problems.push(`Key "${key}" is used by both ${seen.get(key)} and ${where}.`);
    } else {
      seen.set(key, where);
    }
  };
  (d.inputs ?? []).forEach((inp, i) => {
    const where = `input ${i + 1}`;
    if (!inp || typeof inp !== "object") {
      problems.push(`${where} is empty.`);
      return;
    }
    claimKey(String(inp.key ?? ""), where);
    if (!String(inp.label ?? "").trim()) problems.push(`${where}: add a label.`);
    if (typeof inp.value !== "number" || !Number.isFinite(inp.value)) {
      problems.push(`${where} (${inp.key || "?"}): give a number.`);
    }
    if (typeof inp.unit !== "string") problems.push(`${where} (${inp.key || "?"}): give a unit (or leave it blank for a plain number).`);
  });
  (d.steps ?? []).forEach((step, i) => {
    const where = `step ${i + 1}`;
    if (!step || typeof step !== "object") {
      problems.push(`${where} is empty.`);
      return;
    }
    claimKey(String(step.key ?? ""), where);
    if (!String(step.label ?? "").trim()) problems.push(`${where}: add a label.`);
    const expr = String(step.expression ?? "");
    if (!expr.trim()) problems.push(`${where} (${step.key || "?"}): add an expression.`);
    if (expr.length > MAX_EXPRESSION_LENGTH) {
      problems.push(`${where} (${step.key || "?"}): expression is over ${MAX_EXPRESSION_LENGTH} characters.`);
    }
    if (typeof step.unit !== "string") problems.push(`${where} (${step.key || "?"}): give a result unit (or leave it blank for a plain number).`);
  });
  (d.checks ?? []).forEach((check, i) => {
    const where = `check ${i + 1}`;
    if (!check || typeof check !== "object") {
      problems.push(`${where} is empty.`);
      return;
    }
    if (!String(check.name ?? "").trim()) problems.push(`${where}: add a name.`);
    const expr = String(check.expression ?? "");
    if (!expr.trim()) problems.push(`${where}: add a comparison, e.g. M <= 100.`);
    if (expr.length > MAX_EXPRESSION_LENGTH) {
      problems.push(`${where}: expression is over ${MAX_EXPRESSION_LENGTH} characters.`);
    }
  });
  return problems;
}
