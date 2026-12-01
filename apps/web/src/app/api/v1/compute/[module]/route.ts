import { NextResponse } from "next/server";
import { getComputeModules, runComputeInputs } from "@/lib/compute/run";
import {
  authenticateV1Request,
  hasScope,
  scopeError,
  v1Error,
  withRateLimitHeaders,
} from "@/lib/api/auth";
import { corsPreflight } from "@/lib/api/cors";

/**
 * POST /api/v1/compute/:module — run one live module with canonical
 * engine inputs and get the worked result back: headline results, worked
 * steps, checks and provenance (input hash, module + engine versions).
 * Scope: compute:run.
 *
 * Inputs are the engine's canonical form. Beam-family modules take every
 * quantity as a `{ value, unit }` pair, exactly as the wizard sends them;
 * every other module takes plain numbers in the stated unit. Example
 * (struct.beam_simply_supported — 8 m span, 10 kN/m UDL, 40 kN at 4 m):
 *   { "span": {"value": 8, "unit": "m"},
 *     "udl": {"value": 10, "unit": "kN/m"},
 *     "point_loads": [{"magnitude": {"value": 40, "unit": "kN"},
 *                      "position": {"value": 4, "unit": "m"}}],
 *     "distributed_loads": [], "applied_moments": [] }
 * → R_A 60 kN, R_B 60 kN, M_max 160 kN·m, V_max 60 kN.
 *
 * The engine never substitutes a bundled example here: when it cannot
 * compute (asleep, unreachable, invalid inputs) the route answers 503
 * with the honest reason — a computed result is the only success shape.
 * A malformed body (no `inputs` object at all) answers 422.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** CORS preflight — unconditional (browsers send no key on a preflight). */
export function OPTIONS() {
  return corsPreflight();
}

export async function POST(
  req: Request,
  { params }: { params: { module: string } },
) {
  const authed = await authenticateV1Request(req);
  if ("response" in authed) return authed.response;
  if (!hasScope(authed.auth, "compute:run")) return scopeError("compute:run");

  const moduleKey = params.module;
  const known = getComputeModules().some((m) => m.key === moduleKey);
  if (!known) {
    return withRateLimitHeaders(
      v1Error(404, "unknown_module", `No live module named "${moduleKey}". See GET /api/v1/modules.`),
      authed.rateLimit,
    );
  }

  const body = (await req.json().catch(() => null)) as {
    inputs?: unknown;
    standard?: unknown;
  } | null;
  const inputs = body?.inputs;
  if (!inputs || typeof inputs !== "object" || Array.isArray(inputs)) {
    return withRateLimitHeaders(
      v1Error(422, "validation_error", "Provide the engine inputs as an object under \"inputs\".", {
        path: "inputs",
      }),
      authed.rateLimit,
    );
  }
  const standard =
    typeof body?.standard === "string" ? body.standard : undefined;

  const outcome = await runComputeInputs({
    moduleKey,
    inputs: inputs as Record<string, unknown>,
    standard,
  });
  if (outcome.source !== "engine") {
    const status = outcome.unavailable?.status ?? 503;
    const code = status === 422 ? "validation_error" : "compute_unavailable";
    return withRateLimitHeaders(
      v1Error(
        status,
        code,
        outcome.unavailable?.message ??
          "The compute engine couldn't be reached. Try again in a minute.",
        outcome.unavailable?.detail,
      ),
      authed.rateLimit,
    );
  }

  const ex = outcome.example;
  return withRateLimitHeaders(
    NextResponse.json({
      status: "ok",
      module_key: outcome.moduleKey,
      module_version: ex.provenance.moduleVersion,
      engine_version: outcome.engineVersion,
      input_hash: outcome.inputHash,
      results: ex.results,
      steps: ex.steps,
      checks: ex.checks,
      assumptions: ex.assumptions,
      provenance: ex.provenance,
    }),
    authed.rateLimit,
  );
}
