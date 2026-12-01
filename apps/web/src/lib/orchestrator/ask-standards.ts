import "server-only";

import { orchestratorBaseUrl } from "@/lib/orchestrator/orchestrator-url";

/**
 * "Ask the standards", via the orchestrator service.
 *
 * The orchestrator answers a question about the standards from OmniCiv's
 * own reference library only — standards, formulas, lessons and methods
 * chunked into knowledge_chunks and retrieved over pgvector (keyword
 * fallback when embeddings are unavailable). The answer is guarded
 * against the retrieved passages: a number no passage states, or a
 * citation naming a source outside the retrieved set, is replaced by a
 * template answer quoted from the passages. A question the library does
 * not cover is declined, never answered from general knowledge — the
 * decline text IS the answer, returned with kind "declined".
 */

export type StandardsCitation = {
  code: string;
  title: string;
  href: string | null;
};

export type StandardsAnswer = {
  kind: "answered" | "declined";
  answer: string;
  provider: string;
  model: string | null;
  guarded: boolean;
  citations: StandardsCitation[];
  retrieved: number;
  retrieval: "vector" | "keyword" | "none";
};

export async function askStandards(
  question: string,
  standardCode?: string,
  domain?: string,
): Promise<StandardsAnswer> {
  const base = orchestratorBaseUrl();
  if (!base) {
    throw new Error(
      "Standards search is not set up yet — the orchestrator service has no URL configured.",
    );
  }
  const res = await fetch(`${base}/ask-standards`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      question,
      standard_code: standardCode ?? null,
      domain: domain ?? null,
    }),
    signal: AbortSignal.timeout(90_000),
  }).catch(() => {
    throw new Error(
      "The standards service couldn't be reached — it may be waking up after idle. Try again in a minute.",
    );
  });
  const body = (await res.json().catch(() => ({}))) as {
    kind?: unknown;
    answer?: unknown;
    answered_by?: { provider?: unknown; model?: unknown };
    guarded?: unknown;
    citations?: unknown;
    retrieved?: unknown;
    retrieval?: unknown;
    unavailable?: unknown;
  };
  if (!res.ok || typeof body.answer !== "string" || !body.answer) {
    throw new Error(
      typeof body.unavailable === "string" && body.unavailable
        ? body.unavailable
        : "The standards service could not answer this question.",
    );
  }
  return {
    kind: body.kind === "answered" ? "answered" : "declined",
    answer: body.answer,
    provider:
      typeof body.answered_by?.provider === "string"
        ? body.answered_by.provider
        : "template",
    model:
      typeof body.answered_by?.model === "string"
        ? body.answered_by.model
        : null,
    guarded: body.guarded === true,
    citations: Array.isArray(body.citations)
      ? body.citations.filter(
          (c): c is StandardsCitation =>
            typeof c === "object" &&
            c !== null &&
            typeof (c as { code?: unknown }).code === "string" &&
            typeof (c as { title?: unknown }).title === "string",
        )
      : [],
    retrieved: typeof body.retrieved === "number" ? body.retrieved : 0,
    retrieval:
      body.retrieval === "vector" || body.retrieval === "keyword"
        ? body.retrieval
        : "none",
  };
}
