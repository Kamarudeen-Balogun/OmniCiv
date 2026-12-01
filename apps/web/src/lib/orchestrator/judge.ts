import "server-only";

import { orchestratorBaseUrl } from "@/lib/orchestrator/orchestrator-url";

/**
 * Theory marking for the track exam, via the orchestrator's /judge endpoint.
 *
 * The judge scores a written answer against the question's marking guide
 * only: the fraction is server-side arithmetic from the matched guide-point
 * indices, so the model never invents a number. The result page states the
 * written marks were judged against the guide, not engine-verified.
 *
 * Honest failure, by design: when the orchestrator is not configured
 * (ORCHESTRATOR_URL unset), unreachable, or returns no usable mark, this
 * throws JudgeUnavailable — the exam submit catches it, returns a retryable
 * error, and does NOT consume the attempt or record a score. A mark is
 * never faked, and a failed judge never loses an attempt.
 */

export type JudgeResult = {
  fraction: number;
  matched: number[];
  feedback: string;
  provider: string;
  model: string | null;
};

export class JudgeUnavailable extends Error {}

const JUDGE_TIMEOUT_MS = 90_000;

export async function judgeWrittenAnswer(
  question: string,
  guide: string[],
  answer: string,
): Promise<JudgeResult> {
  // A blank answer is a deterministic 0 — no model call needed.
  if (!answer.trim()) {
    return { fraction: 0, matched: [], feedback: "No answer was given.", provider: "none", model: null };
  }
  const base = orchestratorBaseUrl();
  if (!base) {
    throw new JudgeUnavailable("The marking service isn't configured — try again once it is.");
  }
  let res: Response;
  try {
    res = await fetch(`${base}/judge`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question, guide, answer }),
      signal: AbortSignal.timeout(JUDGE_TIMEOUT_MS),
    });
  } catch {
    throw new JudgeUnavailable("The marking service couldn't be reached — your attempt is safe, try submitting again.");
  }
  if (!res.ok) {
    throw new JudgeUnavailable("The marking service couldn't be reached — your attempt is safe, try submitting again.");
  }
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new JudgeUnavailable("The marking service returned an unreadable mark — try submitting again.");
  }
  const b = body as Record<string, unknown>;
  if (typeof b.unavailable === "string" && b.unavailable) {
    throw new JudgeUnavailable("The written answers couldn't be marked just now — your attempt is safe, try submitting again.");
  }
  const fraction = b.fraction;
  if (typeof fraction !== "number" || !Number.isFinite(fraction) || fraction < 0 || fraction > 1) {
    throw new JudgeUnavailable("The marking service returned an unusable mark — try submitting again.");
  }
  const matched = Array.isArray(b.matched)
    ? (b.matched as unknown[]).filter((n): n is number => typeof n === "number")
    : [];
  return {
    fraction,
    matched,
    feedback: typeof b.feedback === "string" ? b.feedback : "Marked against the question's marking guide.",
    provider: typeof (b.judged_by as Record<string, unknown> | undefined)?.provider === "string"
      ? ((b.judged_by as Record<string, unknown>).provider as string)
      : "unknown",
    model: typeof (b.judged_by as Record<string, unknown> | undefined)?.model === "string"
      ? ((b.judged_by as Record<string, unknown>).model as string)
      : null,
  };
}
