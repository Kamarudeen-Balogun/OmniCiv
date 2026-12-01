/**
 * Client-side standards fetch, shared by the orchestrator chat. Posts the
 * question to the chat's ask-standards route and normalises the response
 * into a StandardsAnswer. A failure throws an Error carrying a `reason`
 * so the thread can tell "orchestrator asleep" (wakeable, with retry)
 * apart from "not configured" and other failures.
 */

import type { StandardsAnswer } from "./ask-standards";

export type StandardsReason = "unreachable" | "not-configured" | "other";

export type StandardsClientError = Error & { reason: StandardsReason };

export async function postStandardsQuestion(
  question: string,
): Promise<StandardsAnswer> {
  let res: Response;
  try {
    res = await fetch("/api/chat/ask-standards", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question }),
    });
  } catch {
    const err = new Error(
      "The standards service couldn't be reached — it may be waking up after idle. Try again in a minute.",
    ) as StandardsClientError;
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
    retrieved?: unknown;
    retrieval?: unknown;
    error?: unknown;
    reason?: unknown;
  };
  if (!res.ok || typeof data.answer !== "string") {
    const reason: StandardsReason =
      data.reason === "unreachable" || data.reason === "not-configured"
        ? data.reason
        : "other";
    const err = new Error(
      typeof data.error === "string" && data.error
        ? data.error
        : "The standards service could not answer this question.",
    ) as StandardsClientError;
    err.reason = reason;
    throw err;
  }
  return {
    kind: data.kind === "answered" ? "answered" : "declined",
    answer: data.answer,
    provider: typeof data.provider === "string" ? data.provider : "template",
    model: typeof data.model === "string" ? data.model : null,
    guarded: data.guarded === true,
    citations: Array.isArray(data.citations)
      ? data.citations.filter(
          (c): c is StandardsAnswer["citations"][number] =>
            typeof c === "object" &&
            c !== null &&
            typeof (c as { code?: unknown }).code === "string" &&
            typeof (c as { title?: unknown }).title === "string",
        )
      : [],
    retrieved: typeof data.retrieved === "number" ? data.retrieved : 0,
    retrieval:
      data.retrieval === "vector" || data.retrieval === "keyword"
        ? data.retrieval
        : "none",
  };
}
