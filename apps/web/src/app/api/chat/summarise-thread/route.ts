import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/supabase/server";
import { summariseThread } from "@/lib/orchestrator/summarise";
import { briefFromMemory, type ThreadMemory } from "@/lib/orchestrator/thread-memory";

/**
 * Thread-summary proxy for the orchestrator chat (per-user, not admin).
 *
 * The browser calls this lazily, when its thread crosses the compaction
 * threshold and its stored summary is stale. The orchestrator returns a
 * short prose summary of decisions and questions only — never a number
 * (a model sentence containing a digit is rejected server-side and the
 * deterministic brief is used instead). The summary is stored
 * ALONGSIDE the thread's structured memory, never instead of it.
 *
 * Best-effort by design: when the orchestrator cannot be reached, the
 * route answers with the deterministic brief from the memory itself
 * instead of failing — the thread works fine either way.
 */
export const runtime = "nodejs";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "chat-summarise-thread", 10, 60_000);
  if (limited) return limited;
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to summarise a thread." }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    memory?: unknown;
    recentQuestions?: unknown;
  };
  const memory = isRecord(body.memory) ? (body.memory as ThreadMemory) : null;
  const recentQuestions = Array.isArray(body.recentQuestions)
    ? body.recentQuestions.filter((q): q is string => typeof q === "string")
    : [];
  const summary = await summariseThread(memory, recentQuestions);
  return NextResponse.json({
    summary: summary ?? briefFromMemory(memory),
  });
}
