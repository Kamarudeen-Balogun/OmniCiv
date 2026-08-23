import { NextResponse } from "next/server";
import { TRIAXIAL_EXAMPLE } from "@/lib/compute/triaxial-example";
import type { CalcStep, ComputeCheck, ResultValue, WorkedExample } from "@/lib/compute/types";

/**
 * Compute proxy. Forwards an analysis request to the deterministic Python
 * engine (services/compute, POST /compute/{module_key}) and maps its response
 * into the UI's WorkedExample shape. If the engine isn't reachable yet, it
 * falls back to the bundled, hand-verified golden example so the flow always
 * demonstrates real, cross-checkable output. The `source` field tells the
 * truth about which path produced the result.
 *
 * The web tier NEVER computes here — it only forwards inputs and renders what
 * the engine returns (docs/GUARDRAILS.md §4).
 */
export const runtime = "nodejs";

// Engine returns result keys only; the UI adds human symbols/labels.
const RESULT_META: Record<string, { symbol: string; label: string }> = {
  phi_prime: { symbol: "φ′", label: "Effective friction angle" },
  c_prime: { symbol: "c′", label: "Effective cohesion" },
};
const FORMULA_LATEX: Record<string, string> = {
  mohr_coulomb_shear: "\\tau_f = c' + \\sigma'\\,\\tan\\varphi'",
};

type EngineResponse = {
  status: string;
  results: { key: string; value: number; unit: string; classification: string }[];
  assumptions: string[];
  steps: {
    label: string;
    expression: string;
    substituted?: string;
    value?: number | null;
    unit?: string | null;
    formula_id?: string | null;
    citation?: string | null;
  }[];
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

function mapEngine(
  e: EngineResponse,
  title: string,
  summary: string,
  inputs: { label: string; value: string }[],
): WorkedExample {
  const results: ResultValue[] = e.results.map((r) => ({
    key: r.key,
    symbol: RESULT_META[r.key]?.symbol ?? r.key,
    label: RESULT_META[r.key]?.label ?? r.key,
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
    results,
    assumptions: e.assumptions,
    steps,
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

type Body = { module?: string; tests?: { s3: number; s1: number }[]; drained?: boolean; standard?: string };

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body;
  const tests = Array.isArray(body.tests) ? body.tests : [];
  const drained = body.drained ?? true;
  const standard = body.standard ?? TRIAXIAL_EXAMPLE.provenance.standard;

  const inputsSummary = [
    ...tests.flatMap((t, i) => [
      { label: `Test ${i + 1} — confining σ₃`, value: `${t.s3} kPa` },
      { label: `Test ${i + 1} — failure σ₁`, value: `${t.s1} kPa` },
    ]),
    { label: "Drainage", value: drained ? "Drained (effective stress)" : "Undrained" },
  ];

  const computeUrl = process.env.COMPUTE_URL ?? process.env.NEXT_PUBLIC_COMPUTE_URL;
  if (computeUrl && tests.length >= 2) {
    try {
      const enginePayload = {
        inputs: {
          tests: tests.map((t) => ({
            sigma3: { value: t.s3, unit: "kPa" },
            sigma1_failure: { value: t.s1, unit: "kPa" },
          })),
          drained,
        },
        standard_citation: standard,
      };
      const res = await fetch(`${computeUrl}/compute/geotech.triaxial`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(enginePayload),
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const data = (await res.json()) as EngineResponse;
        return NextResponse.json({
          source: "engine",
          example: mapEngine(data, TRIAXIAL_EXAMPLE.title, TRIAXIAL_EXAMPLE.summary, inputsSummary),
        });
      }
    } catch {
      /* engine unreachable — fall through to the bundled verified example */
    }
  }

  // Fallback: the bundled, hand-verified golden example (engine not booted yet).
  return NextResponse.json({ source: "verified-example", example: TRIAXIAL_EXAMPLE });
}
