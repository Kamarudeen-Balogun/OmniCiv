import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/supabase/server";
import { askStandards } from "@/lib/orchestrator/ask-standards";
import { resolveStandardsCitationHrefs } from "@/lib/orchestrator/citation-links";

/**
 * "Ask the standards" proxy for the orchestrator chat: a question about
 * the standards, answered from OmniCiv's own reference library only.
 *
 * The orchestrator retrieves passages from knowledge_chunks (pgvector,
 * keyword fallback) and answers through the retrieve -> draft -> verify
 * chain, guarded against the retrieved passages. A question the library
 * does not cover comes back declined — the decline text IS the answer,
 * not an error. Only a missing or unreachable orchestrator is an error
 * here (503 with a plain message, as with the follow-up route).
 */
export const runtime = "nodejs";

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "ask-standards", 30, 60_000);
  if (limited) return limited;
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to ask about a standard." }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    question?: unknown;
    standard_code?: unknown;
    domain?: unknown;
  };
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question) {
    return NextResponse.json({ error: "Ask a question about the standards first." }, { status: 400 });
  }
  const standardCode =
    typeof body.standard_code === "string" && body.standard_code.trim()
      ? body.standard_code.trim()
      : undefined;
  const domain =
    typeof body.domain === "string" && body.domain.trim()
      ? body.domain.trim()
      : undefined;
  try {
    const answer = await askStandards(question, standardCode, domain);
    // A standards answer's Sources point at the reference — the
    // standard's Knowledge page — never at a run-analysis form. The
    // orchestrator resolves what it can at ingest; this rewrites
    // every citation through the live catalogue, so a stale stored
    // href can never surface a run link either.
    const citations = await resolveStandardsCitationHrefs(answer.citations);
    return NextResponse.json({ ...answer, citations });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Could not answer this question.";
    const reason = msg.includes("not set up yet")
      ? "not-configured"
      : msg.includes("couldn't be reached")
        ? "unreachable"
        : "other";
    const status = reason !== "other" ? 503 : 502;
    return NextResponse.json({ error: msg, reason }, { status });
  }
}
