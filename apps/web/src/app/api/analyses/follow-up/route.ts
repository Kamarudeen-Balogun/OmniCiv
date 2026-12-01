import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { askFollowUp } from "@/lib/orchestrator/followup";

/**
 * Follow-up proxy. Loads the saved analysis's stored engine result and
 * canonical inputs and asks the orchestrator to answer a plain-words
 * question about it. The numbers always come from the engine — the
 * stored result for an explanation, a fresh engine re-run for a what-if
 * — never from values posted by the browser, and never from the language
 * model (the orchestrator's number guard enforces that server-side).
 *
 * Honest failure, by design: when the orchestrator is not configured or
 * cannot be reached, the route answers 503 with a plain message instead
 * of producing an answer from old or invented numbers.
 */
export const runtime = "nodejs";

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "analyses-follow-up", 30, 60_000);
  if (limited) return limited;
  const body = (await req.json().catch(() => ({}))) as {
    projectSlug?: unknown;
    analysisSlug?: unknown;
    question?: unknown;
  };
  const projectSlug = typeof body.projectSlug === "string" ? body.projectSlug : "";
  const analysisSlug = typeof body.analysisSlug === "string" ? body.analysisSlug : "";
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!projectSlug || !analysisSlug) {
    return NextResponse.json({ error: "Missing project or analysis." }, { status: 400 });
  }
  if (!question) {
    return NextResponse.json({ error: "Ask a question about this result first." }, { status: 400 });
  }
  try {
    const answer = await askFollowUp(projectSlug, analysisSlug, question);
    return NextResponse.json(answer);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Could not answer this question.";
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
