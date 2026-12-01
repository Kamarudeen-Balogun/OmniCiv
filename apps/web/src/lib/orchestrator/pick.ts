import "server-only";

import { photoMethodsForPick } from "@/lib/solve-from-photo/methods";

/**
 * Method picker, via the orchestrator service.
 *
 * The user describes a real-life problem in plain words; the orchestrator
 * picks the right method from the vocabulary, extracts any parameters the
 * description already states, and asks for the missing inputs one question
 * at a time. It never guesses a missing parameter — it asks — and a problem
 * that matches no method comes back as methodKey "unknown". The completed
 * inputs go to the normal engine run (the caller builds the ComputeBody and
 * solves it); the orchestrator never computes.
 *
 * The vocabulary is the same 6 flat-input methods as "Solve from a photo",
 * so the picker can hand completed inputs straight to the existing mappers.
 * A problem that needs a method outside those six is declined honestly, and
 * the user is pointed at the wizard.
 *
 * Honest failure, by design: when the orchestrator is not configured
 * (ORCHESTRATOR_URL unset) or cannot be reached, the caller gets a plain
 * message instead of a made-up pick.
 */

export type PickQuestion = { param: string; question: string };

export type PickResponse = {
  methodKey: string | null;
  known: Record<string, number | string>;
  nextQuestion: PickQuestion | null;
  complete: boolean;
  reason: string;
  unclear: string;
  blocked: boolean;
};

function orchestratorBaseUrl(): string | undefined {
  const raw = (process.env.ORCHESTRATOR_URL ?? "").trim().replace(/\/+$/, "");
  return raw || undefined;
}

export async function pickMethod(input: {
  problem: string;
  methodKey?: string | null;
  known?: Record<string, number | string>;
  questionParam?: string | null;
  answer?: string | null;
  asked?: string[];
}): Promise<PickResponse> {
  const base = orchestratorBaseUrl();
  if (!base) {
    throw new Error(
      "The method picker is not set up yet — the orchestrator service has no URL configured.",
    );
  }
  const res = await fetch(`${base}/pick-method`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      problem: input.problem,
      methods: photoMethodsForPick(),
      methodKey: input.methodKey ?? null,
      known: input.known ?? {},
      questionParam: input.questionParam ?? null,
      answer: input.answer ?? null,
      asked: input.asked ?? [],
    }),
    signal: AbortSignal.timeout(90_000),
  }).catch(() => {
    throw new Error(
      "The method picker couldn't be reached — it may be waking up after idle. Try again in a minute.",
    );
  });
  const body = (await res.json().catch(() => ({}))) as {
    methodKey?: unknown;
    known?: unknown;
    nextQuestion?: unknown;
    complete?: unknown;
    reason?: unknown;
    unclear?: unknown;
    blocked?: unknown;
    unavailable?: unknown;
  };
  if (!res.ok || typeof body.unavailable === "string") {
    throw new Error(
      typeof body.unavailable === "string" && body.unavailable
        ? body.unavailable
        : "The problem couldn't be read.",
    );
  }
  return {
    methodKey: typeof body.methodKey === "string" ? body.methodKey : null,
    known:
      body.known && typeof body.known === "object" && !Array.isArray(body.known)
        ? (body.known as Record<string, number | string>)
        : {},
    nextQuestion:
      body.nextQuestion && typeof body.nextQuestion === "object"
        ? (body.nextQuestion as PickQuestion)
        : null,
    complete: body.complete === true,
    reason: typeof body.reason === "string" ? body.reason : "",
    unclear: typeof body.unclear === "string" ? body.unclear : "",
    blocked: body.blocked === true,
  };
}
