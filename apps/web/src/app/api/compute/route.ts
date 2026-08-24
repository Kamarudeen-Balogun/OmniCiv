import { NextResponse } from "next/server";
import { TRIAXIAL_EXAMPLE } from "@/lib/compute/triaxial-example";
import { BEAM_EXAMPLE } from "@/lib/compute/beam-example";
import type {
  CalcStep,
  ComputeCheck,
  Parameter,
  PlotSpec,
  ResultValue,
  WorkedExample,
} from "@/lib/compute/types";

/**
 * Compute proxy. Forwards an analysis request to the deterministic Python
 * engine (services/compute, POST /compute/{module_key}) and maps its response
 * into the UI's WorkedExample shape. If the engine isn't reachable yet, it
 * falls back to the bundled, hand-verified golden example for that module so
 * the flow always demonstrates real, cross-checkable output. The `source`
 * field tells the truth about which path produced the result.
 *
 * The web tier NEVER computes here — it only forwards inputs and renders what
 * the engine returns (docs/GUARDRAILS.md §4). Adding a module is data, not
 * logic: give it an entry in MODULES below.
 */
export const runtime = "nodejs";

// Result keys → display symbol/label. The engine supplies a symbol on each
// result; we prefer that, and use this table for the human label (and as a
// fallback symbol). Units of "deg" are shown as "°".
const RESULT_META: Record<string, { symbol?: string; label: string }> = {
  // geotech.triaxial
  phi_prime: { symbol: "φ′", label: "Effective friction angle" },
  c_prime: { symbol: "c′", label: "Effective cohesion" },
  // struct.beam_simply_supported
  R_A: { label: "Left reaction" },
  R_B: { label: "Right reaction" },
  M_max: { label: "Max bending moment" },
  V_max: { label: "Max shear force" },
};

const FORMULA_LATEX: Record<string, string> = {
  mohr_coulomb_shear: "\\tau_f = c' + \\sigma'\\,\\tan\\varphi'",
  beam_statics: "M(x) = R_A x - \\tfrac{1}{2} w x^2 - \\sum P_i \\langle x - a_i\\rangle",
};

const deg = (u?: string | null) => (u === "deg" ? "°" : (u ?? null));

type EngineResult = { key: string; symbol?: string; value: number; unit: string; classification?: string };
type EngineParam = { symbol: string; name: string; value?: string | number | null; unit?: string | null; role?: string; note?: string | null };
type EnginePlot = Record<string, unknown> & { kind?: string };

type EngineResponse = {
  status: string;
  results: EngineResult[];
  parameters?: EngineParam[];
  assumptions: string[];
  steps: {
    label: string;
    expression: string;
    substituted?: string;
    value?: number | null;
    unit?: string | null;
    formula_id?: string | null;
    citation?: string | null;
    note?: string | null;
  }[];
  plots?: EnginePlot[];
  checks: { name: string; passed: boolean; detail: string }[];
  provenance: {
    input_hash: string;
    module_key: string;
    module_version: string;
    engine_version: string;
    formula_id: string | null;
    standard_citation: string | null;
  };
};

/** Engine parameters carry the nomenclature straight through (unit normalised). */
function mapParameters(e: EngineResponse): Parameter[] | undefined {
  if (!Array.isArray(e.parameters)) return undefined;
  return e.parameters.map((p) => ({
    symbol: p.symbol,
    name: p.name,
    value: p.value ?? null,
    unit: deg(p.unit),
    role: p.role === "given" ? "given" : "derived",
    note: p.note ?? null,
  }));
}

/** The engine emits plots[] (snake_case); the UI renders one plot (camelCase). */
function mapPlot(e: EngineResponse): PlotSpec | null {
  const p = Array.isArray(e.plots) ? e.plots[0] : null;
  if (!p) return null;
  if (p.kind === "mohr_circles") {
    return {
      kind: "mohr_circles",
      unit: p.unit as string,
      circles: p.circles as { sigma3: number; sigma1: number; label?: string }[],
      phi: p.phi as number,
      cohesion: p.cohesion as number,
    };
  }
  if (p.kind === "beam_diagram") {
    return {
      kind: "beam_diagram",
      length: p.length as number,
      lengthUnit: p.length_unit as string,
      forceUnit: p.force_unit as string,
      momentUnit: p.moment_unit as string,
      supports: p.supports as { position: number; kind: "pin" | "roller" }[],
      pointLoads: p.point_loads as { position: number; magnitude: number }[],
      udl: (p.udl as { w: number; from: number; to: number } | null) ?? null,
      reactions: p.reactions as { position: number; value: number; label: string }[],
      shear: p.shear as { x: number; v: number }[],
      moment: p.moment as { x: number; m: number }[],
      maxMoment: p.max_moment as { x: number; m: number },
    };
  }
  return null;
}

function mapEngine(
  e: EngineResponse,
  title: string,
  summary: string,
  inputs: { label: string; value: string }[],
): WorkedExample {
  const results: ResultValue[] = e.results.map((r) => ({
    key: r.key,
    symbol: r.symbol ?? RESULT_META[r.key]?.symbol ?? r.key,
    label: RESULT_META[r.key]?.label ?? r.symbol ?? r.key,
    value: r.value,
    unit: r.unit === "deg" ? "°" : r.unit,
    classification: (r.classification as ResultValue["classification"]) ?? "result",
  }));
  const steps: CalcStep[] = e.steps.map((s) => ({
    label: s.label,
    expression: s.expression,
    substituted: s.substituted ?? undefined,
    value: s.value ?? null,
    unit: s.unit ?? null,
    citation: s.citation ?? null,
    formulaId: s.formula_id ?? null,
    note: s.note ?? null,
  }));
  const checks: ComputeCheck[] = e.checks.map((c) => ({
    name: c.name,
    passed: c.passed,
    detail: c.detail,
  }));
  return {
    title,
    summary,
    status: (e.status as WorkedExample["status"]) ?? "ok",
    inputs,
    parameters: mapParameters(e),
    results,
    assumptions: e.assumptions,
    steps,
    plot: mapPlot(e),
    checks,
    provenance: {
      moduleKey: e.provenance.module_key,
      moduleVersion: e.provenance.module_version,
      formulaId: e.provenance.formula_id ?? "",
      formulaLatex: FORMULA_LATEX[e.provenance.formula_id ?? ""] ?? "",
      standard: e.provenance.standard_citation ?? "",
    },
  };
}

// ── Module registry (data, not logic) ───────────────────────────────────────

type BeamLoad = { magnitude: number; position: number };
type Body = {
  module?: string;
  // triaxial
  tests?: { s3: number; s1: number }[];
  drained?: boolean;
  // beam
  span?: number;
  udl?: number | null;
  pointLoads?: BeamLoad[];
  standard?: string;
};

type ModuleSpec = {
  engineKey: string;
  fallback: WorkedExample;
  defaultStandard: string;
  /** Build the engine `inputs` payload; return null if inputs are insufficient. */
  buildInputs: (b: Body) => Record<string, unknown> | null;
  /** Human-readable echo of the inputs for the result header. */
  inputsSummary: (b: Body) => { label: string; value: string }[];
};

const MODULES: Record<string, ModuleSpec> = {
  "geotech.triaxial": {
    engineKey: "geotech.triaxial",
    fallback: TRIAXIAL_EXAMPLE,
    defaultStandard: TRIAXIAL_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const tests = Array.isArray(b.tests) ? b.tests : [];
      if (tests.length < 2) return null; // need ≥2 points to fit an envelope
      return {
        tests: tests.map((t) => ({
          sigma3: { value: t.s3, unit: "kPa" },
          sigma1_failure: { value: t.s1, unit: "kPa" },
        })),
        drained: b.drained ?? true,
      };
    },
    inputsSummary: (b) => {
      const tests = Array.isArray(b.tests) ? b.tests : [];
      return [
        ...tests.flatMap((t, i) => [
          { label: `Test ${i + 1} — confining σ₃`, value: `${t.s3} kPa` },
          { label: `Test ${i + 1} — failure σ₁`, value: `${t.s1} kPa` },
        ]),
        { label: "Drainage", value: (b.drained ?? true) ? "Drained (effective stress)" : "Undrained" },
      ];
    },
  },
  "struct.beam_simply_supported": {
    engineKey: "struct.beam_simply_supported",
    fallback: BEAM_EXAMPLE,
    defaultStandard: BEAM_EXAMPLE.provenance.standard,
    buildInputs: (b) => {
      const span = Number(b.span);
      const loads = Array.isArray(b.pointLoads) ? b.pointLoads : [];
      const hasUdl = b.udl != null && Number(b.udl) > 0;
      if (!(span > 0)) return null;
      if (loads.length === 0 && !hasUdl) return null; // schema needs ≥1 load
      return {
        span: { value: span, unit: "m" },
        point_loads: loads.map((p) => ({
          magnitude: { value: p.magnitude, unit: "kN" },
          position: { value: p.position, unit: "m" },
        })),
        udl: hasUdl ? { value: Number(b.udl), unit: "kN/m" } : null,
      };
    },
    inputsSummary: (b) => {
      const loads = Array.isArray(b.pointLoads) ? b.pointLoads : [];
      const hasUdl = b.udl != null && Number(b.udl) > 0;
      return [
        { label: "Span L", value: `${b.span ?? "?"} m` },
        ...(hasUdl ? [{ label: "Uniform load w", value: `${b.udl} kN/m (full span)` }] : []),
        ...loads.map((p, i) => ({
          label: `Point load P${i + 1}`,
          value: `${p.magnitude} kN at x = ${p.position} m`,
        })),
        { label: "Supports", value: "Pin (A) + roller (B)" },
      ];
    },
  },
};

// Accept both the engine key and the wizard's short alias.
const ALIASES: Record<string, string> = {
  triaxial: "geotech.triaxial",
  beam: "struct.beam_simply_supported",
};

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body;
  const moduleKey = ALIASES[body.module ?? ""] ?? body.module ?? "geotech.triaxial";
  const spec = MODULES[moduleKey] ?? MODULES["geotech.triaxial"];

  const standard = body.standard ?? spec.defaultStandard;
  const inputsSummary = spec.inputsSummary(body);
  const engineInputs = spec.buildInputs(body);

  const computeUrl = process.env.COMPUTE_URL ?? process.env.NEXT_PUBLIC_COMPUTE_URL;
  if (computeUrl && engineInputs) {
    try {
      const res = await fetch(`${computeUrl}/compute/${spec.engineKey}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ inputs: engineInputs, standard_citation: standard }),
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const data = (await res.json()) as EngineResponse;
        return NextResponse.json({
          source: "engine",
          example: mapEngine(data, spec.fallback.title, spec.fallback.summary, inputsSummary),
        });
      }
    } catch {
      /* engine unreachable — fall through to the bundled verified example */
    }
  }

  // Fallback: the bundled, hand-verified golden example (engine not booted yet).
  return NextResponse.json({ source: "verified-example", example: spec.fallback });
}
