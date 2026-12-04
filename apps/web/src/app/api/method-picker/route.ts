import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/supabase/server";
import { fetchMyPracticeCategory } from "@/lib/db/profile";
import { pickMethod } from "@/lib/orchestrator/pick";
import type { ThreadMemory } from "@/lib/orchestrator/thread-memory";

/**
 * Method picker proxy. Accepts a plain-words problem (turn 1) or an answer
 * to the current question (later turns) from a signed-in user, forwards it
 * to the orchestrator's /pick-method endpoint, and returns the pick — the
 * method, the parameters known so far, the full list of parameters still
 * missing (shown as one bulk form), a choice when the type is unstated, or
 * a completion.
 *
 * The region comes from the user's own practice category (Nigeria → BS
 * 8110, Europe → EC2, US → ACI) so the code-standard pre-fills follow
 * their region — and the response labels them as assumed.
 *
 * The orchestrator never guesses a missing parameter and never computes:
 * the completed inputs are solved by the engine on the normal path, after
 * the user reviews them.
 */
export const runtime = "nodejs";

/** Short region name for the assumed-values note. */
function regionNameFor(category: string | null): string | null {
  return category === "nigeria"
    ? "Nigeria"
    : category === "eurocode"
      ? "Europe"
      : category === "us"
        ? "US"
        : null;
}

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "method-picker", 60, 60_000);
  if (limited) return limited;
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to describe a problem." }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    problem?: unknown;
    methodKey?: unknown;
    known?: unknown;
    questionParam?: unknown;
    answer?: unknown;
    asked?: unknown;
    threadMemory?: unknown;
  };
  const problem = typeof body.problem === "string" ? body.problem : "";
  if (!problem.trim()) {
    return NextResponse.json({ error: "Describe the problem first." }, { status: 400 });
  }
  try {
    const practiceCategory = await fetchMyPracticeCategory();
    const result = await pickMethod({
      problem,
      methodKey: typeof body.methodKey === "string" ? body.methodKey : null,
      known:
        body.known && typeof body.known === "object" && !Array.isArray(body.known)
          ? (body.known as Record<string, number | string>)
          : {},
      questionParam: typeof body.questionParam === "string" ? body.questionParam : null,
      answer: typeof body.answer === "string" ? body.answer : null,
      asked: Array.isArray(body.asked)
        ? body.asked.filter((a): a is string => typeof a === "string")
        : [],
      practiceCategory,
      regionName: regionNameFor(practiceCategory),
      // The thread's structured memory (decided method, code, decisions,
      // summary) — the classifier reads decided facts, not raw history.
      threadMemory:
        body.threadMemory && typeof body.threadMemory === "object" && !Array.isArray(body.threadMemory)
          ? (body.threadMemory as ThreadMemory)
          : null,
    });
    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "The problem couldn't be read.";
    const status = msg.includes("not set up yet") || msg.includes("couldn't be reached")
      ? 503
      : 502;
    return NextResponse.json({ error: msg }, { status });
  }
}
