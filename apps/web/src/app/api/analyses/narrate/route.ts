import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { narrateAnalysis } from "@/lib/orchestrator/narrate";

/**
 * Narration proxy. Loads the saved analysis's stored engine result and
 * asks the orchestrator to narrate it. The numbers always come from the
 * engine's stored result — never from values posted by the browser, and
 * never from the language model (the orchestrator's number guard enforces
 * that server-side).
 *
 * Honest failure, by design: when the orchestrator is not configured or
 * cannot be reached, the route answers 503 with a plain message instead
 * of producing a summary from old or invented numbers.
 */
export const runtime = "nodejs";

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "analyses-narrate", 30, 60_000);
  if (limited) return limited;
  const body = (await req.json().catch(() => ({}))) as {
    projectSlug?: unknown;
    analysisSlug?: unknown;
  };
  const projectSlug = typeof body.projectSlug === "string" ? body.projectSlug : "";
  const analysisSlug = typeof body.analysisSlug === "string" ? body.analysisSlug : "";
  if (!projectSlug || !analysisSlug) {
    return NextResponse.json({ error: "Missing project or analysis." }, { status: 400 });
  }
  try {
    const narration = await narrateAnalysis(projectSlug, analysisSlug);
    return NextResponse.json(narration);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Could not narrate this analysis.";
    // The reason lets the card tell "orchestrator asleep" (wakeable) apart
    // from "not configured" (nothing to wake) and other failures.
    const reason = msg.includes("not set up yet")
      ? "not-configured"
      : msg.includes("couldn't be reached")
        ? "unreachable"
        : "other";
    const status =
      msg.includes("not found") || msg.includes("Analysis not found")
        ? 404
        : reason !== "other"
          ? 503
          : 502;
    return NextResponse.json({ error: msg, reason }, { status });
  }
}
