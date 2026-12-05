/**
 * Client-side follow-up fetch, shared by the orchestrator chat. Posts the
 * question to one of the two follow-up routes — the saved-analysis route
 * (slugs) or the chat's direct route (the thread's own unsaved result) —
 * and normalises the response into a FollowUpAnswer. A failure throws an
 * Error carrying a `reason` so the thread can tell "orchestrator asleep"
 * (wakeable, with retry) apart from "not configured" and other failures.
 */

import type { FollowUpAnswer } from "./followup";
import type { FollowUpCitation } from "./citation-links";

export type FollowUpReason = "unreachable" | "not-configured" | "other";

export type FollowUpClientError = Error & { reason: FollowUpReason };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export async function postFollowUpQuestion(
  url: string,
  body: Record<string, unknown>,
): Promise<FollowUpAnswer> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    const err = new Error(
      "The follow-up service couldn't be reached — it may be waking up after idle. Try again in a minute.",
    ) as FollowUpClientError;
    err.reason = "unreachable";
    throw err;
  }
  const data = (await res.json().catch(() => ({}))) as {
    kind?: unknown;
    answer?: unknown;
    provider?: unknown;
    model?: unknown;
    guarded?: unknown;
    citations?: unknown;
    change?: unknown;
    variant?: unknown;
    methodKey?: unknown;
    reason?: unknown;
    error?: unknown;
    unavailable?: unknown;
  };
  if (typeof data.unavailable === "string" && data.unavailable) {
    // The route answered 200 but the orchestrator could not answer —
    // engine down, classifier failed, variant unusable. Throw so the
    // thread shows an honest error with a retry, never an empty bubble
    // (live failure 2026-12-04).
    const err = new Error(data.unavailable) as FollowUpClientError;
    err.reason = data.unavailable.includes("couldn't be reached") ? "unreachable" : "other";
    throw err;
  }
  if (!res.ok || typeof data.answer !== "string") {
    const reason: FollowUpReason =
      data.reason === "unreachable" || data.reason === "not-configured"
        ? data.reason
        : "other";
    const err = new Error(
      typeof data.error === "string" && data.error
        ? data.error
        : "The follow-up service could not answer this question.",
    ) as FollowUpClientError;
    err.reason = reason;
    throw err;
  }
  return {
    kind:
      data.kind === "whatif" ||
      data.kind === "declined" ||
      data.kind === "simplify" ||
      data.kind === "new_calculation"
        ? data.kind
        : "explain",
    answer: data.answer,
    provider: typeof data.provider === "string" ? data.provider : "template",
    model: typeof data.model === "string" ? data.model : null,
    guarded: data.guarded === true,
    citations: Array.isArray(data.citations)
      ? data.citations
          .map((c): FollowUpCitation | null => {
            if (typeof c === "string") return { text: c, href: null };
            if (isRecord(c) && typeof c.text === "string") {
              return {
                text: c.text,
                href: typeof c.href === "string" ? c.href : null,
              };
            }
            return null;
          })
          .filter((c): c is FollowUpCitation => c !== null)
      : [],
    change: isRecord(data.change)
      ? (data.change as FollowUpAnswer["change"])
      : null,
    variant: isRecord(data.variant)
      ? (data.variant as FollowUpAnswer["variant"])
      : null,
    methodKey:
      data.kind === "new_calculation" && typeof data.methodKey === "string" && data.methodKey
        ? data.methodKey
        : null,
    ...(typeof data.reason === "string" && data.reason
      ? { reason: data.reason }
      : {}),
  };
}
