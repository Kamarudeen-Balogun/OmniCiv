import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { narrateExample } from "@/lib/orchestrator/narrate";
import type { WorkedExample } from "@/lib/compute/types";

/**
 * Narration proxy for a chat result. The chat thread holds the solved
 * result the server produced in the solve step; the chip under it asks
 * the orchestrator to explain that result in plain language, in the
 * thread — the same narration the analysis page's "Explain this result"
 * button gives a saved analysis, without forcing the user to save first.
 *
 * The posted example is validated as a complete WorkedExample (title,
 * results, and provenance with a module key — the orchestrator refuses
 * results without provenance) and capped at 256 KB, so a tampered or
 * oversized body is rejected before it reaches the orchestrator. The
 * numbers still come only from the engine result supplied, never from
 * the language model, and the narration is never stored.
 *
 * Honest failure, by design: when the orchestrator is not configured or
 * cannot be reached, the route answers 503 with a plain message instead
 * of producing a summary from old or invented numbers.
 */
export const runtime = "nodejs";

const MAX_BODY_BYTES = 256_000;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isWorkedExample(v: unknown): v is WorkedExample {
  if (!isRecord(v)) return false;
  if (typeof v.title !== "string" || !v.title.trim()) return false;
  if (!Array.isArray(v.inputs) || !Array.isArray(v.results)) return false;
  if (!Array.isArray(v.assumptions) || !Array.isArray(v.steps)) return false;
  if (!Array.isArray(v.checks)) return false;
  if (!isRecord(v.provenance)) return false;
  const p = v.provenance;
  return (
    typeof p.moduleKey === "string" &&
    p.moduleKey.trim() !== "" &&
    typeof p.moduleVersion === "string" &&
    p.moduleVersion.trim() !== "" &&
    typeof p.formulaId === "string" &&
    p.formulaId.trim() !== "" &&
    typeof p.standard === "string"
  );
}

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "chat-narrate-result", 30, 60_000);
  if (limited) return limited;
  const body = (await req.json().catch(() => ({}))) as { example?: unknown };
  if (Buffer.byteLength(JSON.stringify(body), "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "That result is too large to explain." }, { status: 413 });
  }
  if (!isWorkedExample(body.example)) {
    return NextResponse.json(
      { error: "That result is incomplete — it has no engine provenance to explain from." },
      { status: 400 },
    );
  }
  try {
    const narration = await narrateExample(body.example);
    return NextResponse.json(narration);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Could not narrate this result.";
    const reason = msg.includes("not set up yet")
      ? "not-configured"
      : msg.includes("couldn't be reached")
        ? "unreachable"
        : "other";
    const status = reason !== "other" ? 503 : 502;
    return NextResponse.json({ error: msg, reason }, { status });
  }
}
