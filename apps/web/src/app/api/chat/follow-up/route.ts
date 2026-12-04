import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/supabase/server";
import { fetchMyPracticeCategory } from "@/lib/db/profile";
import { askFollowUpDirect } from "@/lib/orchestrator/followup";
import { routeMethods } from "@/lib/orchestrator/route-methods";
import { slimRoutedMethods } from "@/lib/orchestrator/routed-methods";
import type { ThreadMemory } from "@/lib/orchestrator/thread-memory";
import { buildEngineInputs, type ComputeBody } from "@/lib/compute/run";
import type { Json } from "@/lib/db/database.types";
import { applyVaryValue, extractVaryableInputs } from "@/lib/compute/what-if";
import type { WorkedExample } from "@/lib/compute/types";
import {
  codeForPracticeCategory,
  photoMethodsForFollowUp,
} from "@/lib/solve-from-photo/methods";

/**
 * Direct follow-up proxy for the orchestrator chat: a follow-up question
 * about a result the thread itself just solved and has not saved yet.
 *
 * The browser posts the engine's own result (as /api/compute returned
 * it, with provenance — the orchestrator refuses one without it) plus the
 * same ComputeBody it solved with. The route derives the canonical input
 * payload server-side from that body (the same mapping the save path
 * uses), then asks the orchestrator exactly as the saved-analysis route
 * does. The trust model is the same as narrate mode: the web tier echoes
 * the engine's output back, the orchestrator validates any proposed
 * change in code and re-runs the ENGINE for a what-if, and the number
 * guard checks every number in the answer. Nothing here is saved — saving
 * a variation goes through the existing vary action against the SAVED
 * analysis, which re-runs the engine server-side.
 *
 * Honest failure, by design: when the orchestrator is not configured or
 * cannot be reached, the route answers 503 with a plain message instead
 * of producing an answer from old or invented numbers.
 */
export const runtime = "nodejs";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "chat-follow-up", 30, 60_000);
  if (limited) return limited;
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to ask about a result." }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    compute_result?: unknown;
    body?: unknown;
    question?: unknown;
    current_method_key?: unknown;
    quoted_context?: unknown;
    quoted_result?: unknown;
    vary?: unknown;
    thread_memory?: unknown;
  };
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question) {
    return NextResponse.json({ error: "Ask a question about this result first." }, { status: 400 });
  }
  // The method key of the result on screen, as the browser knows it —
  // validated server-side against the methods list in askFollowUpDirect
  // (absent, or not on the list, and the orchestrator falls back to its
  // old behaviour: no new_calculation ever returned).
  const currentMethodKey =
    typeof body.current_method_key === "string" ? body.current_method_key : null;
  // Quoted message text, when the question was sent with a quote on a
  // plain message or a follow-up answer — a separate field, never part
  // of the question, so the orchestrator's code-first routing rules see
  // only the question itself.
  const quotedContext =
    typeof body.quoted_context === "string" && body.quoted_context.trim()
      ? body.quoted_context
      : null;
  // True when the question was sent with a quote on a result turn (or
  // on a what-if variation of one): the question is demonstrably about
  // the pinned result, so a why/how question that names no symbol
  // still claims the code-built explain path.
  const quotedResult = body.quoted_result === true;
  // The thread's structured memory (decided method, code, decisions,
  // summary) — the classifier reads decided facts, not raw history.
  const threadMemory = isRecord(body.thread_memory)
    ? (body.thread_memory as ThreadMemory)
    : null;
  // A what-if variation as the anchor: the question is about the
  // VARIED inputs, so the varied value travels with the question and
  // is written back into the derived payload below. It comes from the
  // orchestrator's own what-if answer (the stored change), never from
  // a fresh user value — and the key is validated against the derived
  // payload's own varyable inputs before anything is applied.
  const vary =
    isRecord(body.vary) &&
    typeof body.vary.key === "string" &&
    typeof body.vary.value === "number" &&
    Number.isFinite(body.vary.value)
      ? { key: body.vary.key as string, value: body.vary.value as number }
      : null;
  const example = isRecord(body.compute_result) ? body.compute_result : null;
  const provenance = example && isRecord(example.provenance) ? example.provenance : null;
  if (
    !example ||
    !provenance ||
    typeof provenance.moduleKey !== "string" ||
    !provenance.moduleKey ||
    typeof provenance.moduleVersion !== "string" ||
    !provenance.moduleVersion
  ) {
    return NextResponse.json(
      { error: "This result has no provenance, so it cannot be discussed. Solve it again." },
      { status: 400 },
    );
  }
  if (!isRecord(body.body)) {
    return NextResponse.json({ error: "Missing the inputs this result was solved with." }, { status: 400 });
  }
  const inputPayload = buildEngineInputs(body.body as ComputeBody);
  if (!inputPayload) {
    return NextResponse.json(
      { error: "Those inputs don't form a complete calculation — solve it again from the confirmed inputs." },
      { status: 400 },
    );
  }
  // The variation's inputs, when the anchor is a what-if variation:
  // the varied value is written back with the same machinery the vary
  // action uses — quantity shape kept, span dependents moved — so the
  // orchestrator's varyable list reflects the variation (d 500, not
  // the base d 450) and a second what-if chains from the varied value.
  let variedPayload = inputPayload;
  if (vary) {
    const varyable = extractVaryableInputs(inputPayload as unknown as Json);
    if (!varyable.some((v) => v.key === vary.key)) {
      return NextResponse.json(
        { error: "That input cannot be varied on this result." },
        { status: 400 },
      );
    }
    variedPayload = applyVaryValue({ ...inputPayload }, vary.key, vary.value);
  }
  try {
    // The slim methods list is built server-side from the live catalog
    // (routed top-k for this question, joined to the photo specs by
    // moduleKey) — the browser never supplies it, so the classifier can
    // only pick a key the web tier itself vouches for. When routing
    // cannot be reached, or routes nothing, the 16-spec list is the
    // fallback — logged, so a silent catalog outage shows up.
    let methods: ReturnType<typeof slimRoutedMethods>;
    try {
      const routed = await routeMethods(question);
      if (routed.methods.length === 0) {
        throw new Error("No live methods were routed.");
      }
      methods = slimRoutedMethods(routed.methods);
    } catch (e) {
      console.warn(
        "[chat-follow-up] /route-methods failed, falling back to the photo methods:",
        e instanceof Error ? e.message : e,
      );
      const practiceCategory = await fetchMyPracticeCategory();
      methods = photoMethodsForFollowUp(codeForPracticeCategory(practiceCategory));
    }
    const answer = await askFollowUpDirect(example as unknown as WorkedExample, variedPayload, question, {
      methods,
      currentMethodKey,
      ...(quotedContext ? { quotedContext } : {}),
      ...(quotedResult ? { quotedResult: true } : {}),
      ...(threadMemory ? { threadMemory } : {}),
    });
    return NextResponse.json(answer);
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
