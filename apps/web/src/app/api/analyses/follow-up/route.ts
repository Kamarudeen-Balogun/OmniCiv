import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { fetchMyPracticeCategory } from "@/lib/db/profile";
import { askFollowUp } from "@/lib/orchestrator/followup";
import {
  codeForPracticeCategory,
  photoMethodsForFollowUp,
} from "@/lib/solve-from-photo/methods";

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
    current_method_key?: unknown;
    quoted_context?: unknown;
    quoted_result?: unknown;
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
  // The method key of the result being asked about, as the browser knows
  // it from the result turn — the stored analysis itself is not
  // re-derived here. Validated server-side against the methods list in
  // askFollowUp (absent, or not on the list, and the orchestrator falls
  // back to its old behaviour).
  const currentMethodKey =
    typeof body.current_method_key === "string" ? body.current_method_key : null;
  // Quoted message text, when the question was sent with a quote —
  // a separate field, never part of the question (see the chat route).
  const quotedContext =
    typeof body.quoted_context === "string" && body.quoted_context.trim()
      ? body.quoted_context
      : null;
  // True when the question was sent with a quote on a result turn (or
  // on a what-if variation of one) — see the chat route.
  const quotedResult = body.quoted_result === true;
  try {
    // Slim methods list, built server-side from the signed-in user's
    // practice category — same pattern as the method-picker route.
    const practiceCategory = await fetchMyPracticeCategory();
    const methods = photoMethodsForFollowUp(codeForPracticeCategory(practiceCategory));
    const answer = await askFollowUp(projectSlug, analysisSlug, question, {
      methods,
      currentMethodKey,
      ...(quotedContext ? { quotedContext } : {}),
      ...(quotedResult ? { quotedResult: true } : {}),
    });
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
