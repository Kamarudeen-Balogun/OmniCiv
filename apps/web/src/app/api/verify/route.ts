import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { compareResultSets } from "@/lib/compute/verify";
import { runComputeInputs } from "@/lib/compute/run";
import {
  baseModuleKey,
  getPublishedExampleEntry,
  normaliseHash,
} from "@/lib/compute/verify-examples";

/**
 * POST /api/verify — re-run one published worked example through the live
 * engine and compare every headline result against the published values.
 *
 * Public (no auth — the middleware lists it), because the whole point is
 * that anyone can check the engine without an account. Abuse-proof by
 * construction: the request names only a module key; the inputs come from
 * the server-side golden examples, never from the request body, so the
 * endpoint can only run the 31 canned examples — no arbitrary compute.
 *
 * 200 — a completed comparison: { verdict: "pass" | "fail", checks, ... }
 * 400 — unknown module key.
 * 503 — the engine couldn't be reached (free tier asleep / offline). The
 *   message is the honest one from the compute path, not a substitute
 *   result: a failed run never returns the bundled example as if it were
 *   a fresh verification.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "verify", 30, 60_000);
  if (limited) return limited;
  const body = (await req.json().catch(() => null)) as {
    moduleKey?: unknown;
  } | null;
  const key = typeof body?.moduleKey === "string" ? body.moduleKey : "";
  const entry = getPublishedExampleEntry(key);
  if (!entry) {
    return NextResponse.json(
      { error: "Unknown worked example." },
      { status: 400 },
    );
  }

  const outcome = await runComputeInputs({
    moduleKey: baseModuleKey(key),
    inputs: entry.inputPayload,
  });
  if (outcome.source !== "engine") {
    return NextResponse.json(
      {
        error:
          outcome.unavailable?.message ??
          "The compute engine couldn't be reached. Try again in a minute.",
      },
      { status: 503 },
    );
  }

  const checks = compareResultSets(
    entry.example.results,
    outcome.example.results,
  );
  const allMatch = checks.every((c) => c.match);
  return NextResponse.json({
    moduleKey: key,
    title: entry.example.title,
    verdict: allMatch ? "pass" : "fail",
    checks,
    publishedInputHash: entry.inputHash,
    freshInputHash: outcome.inputHash,
    inputHashMatch:
      normaliseHash(outcome.inputHash) === normaliseHash(entry.inputHash),
    moduleVersion: entry.example.provenance.moduleVersion,
    engineVersion: outcome.engineVersion ?? entry.engineVersion,
    example: outcome.example,
  });
}
