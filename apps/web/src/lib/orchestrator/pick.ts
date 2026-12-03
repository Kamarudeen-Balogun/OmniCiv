import "server-only";

import {
  codeForPracticeCategory,
  photoFamiliesForPick,
  photoMethodsForPick,
  type DesignCode,
} from "@/lib/solve-from-photo/methods";

/**
 * Method picker, via the orchestrator service.
 *
 * The user describes a real-life problem in plain words; the orchestrator
 * picks the right method from the vocabulary, extracts any parameters the
 * description already states, and returns the full list of parameters
 * still missing — the caller shows them all at once in one bulk form,
 * with the known values pre-filled. A next question comes back only when
 * a submitted answer was unclear (re-ask that one field). The orchestrator
 * never guesses a missing parameter — it lists it — and a problem that
 * matches no method comes back as methodKey "unknown".
 *
 * When a scenario fits a family of methods and names no type (a foundation
 * that could be a pad, strip, raft, combined footing or pile), the response
 * carries a structured `choice` instead of a method: the question, the
 * options with their recommendations, and the choice-changing assumptions.
 * The completed inputs go to the normal engine run (the caller builds the
 * ComputeBody and solves it); the orchestrator never computes.
 *
 * The vocabulary is the same 16 flat-input methods as "Solve from a
 * photo", so the picker can hand completed inputs straight to the existing
 * mappers. A problem that needs a method outside those is declined
 * honestly, and the user is pointed at the wizard.
 *
 * Region: the caller's practice category maps to the design code
 * (Nigeria → BS 8110, Europe → EC2, US → ACI) and the code-standard
 * pre-fills (f_cu / f_y and the like) come from that code — listed in
 * `assumed` so the caller can label them as assumed and editable, never
 * as stated.
 *
 * Honest failure, by design: when the orchestrator is not configured
 * (ORCHESTRATOR_URL unset) or cannot be reached, the caller gets a plain
 * message instead of a made-up pick.
 */

export type PickQuestion = { param: string; question: string };

export type PickMissing = {
  param: string;
  label: string;
  unit: string;
  required: boolean;
  hint?: string;
  options?: string[];
  defaultValue?: number | string;
  kind: string;
  codeDefault?: boolean;
};

export type PickChoice = {
  family: string;
  question: string;
  options: {
    methodKey: string;
    name: string;
    blurb: string;
    fits: string;
    code: string;
    recommended: boolean;
    reason: string;
  }[];
  factors: { name: string; label: string; unit: string; param?: string; value?: number | string }[];
};

export type PickResponse = {
  methodKey: string | null;
  known: Record<string, number | string>;
  nextQuestion: PickQuestion | null;
  complete: boolean;
  reason: string;
  unclear: string;
  blocked: boolean;
  missing: PickMissing[];
  groups: string[][];
  assumed: Record<string, number | string>;
  choice: PickChoice | null;
  code: DesignCode;
  region: string | null;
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
  /** Practice category id from the profile ("nigeria" | "eurocode" | "us" | null). */
  practiceCategory?: string | null;
  /** Short region name for the assumed-values note ("Nigeria" | "Europe" | "US" | null). */
  regionName?: string | null;
}): Promise<PickResponse> {
  const base = orchestratorBaseUrl();
  if (!base) {
    throw new Error(
      "The method picker is not set up yet — the orchestrator service has no URL configured.",
    );
  }
  const code: DesignCode = codeForPracticeCategory(input.practiceCategory);
  const res = await fetch(`${base}/pick-method`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      problem: input.problem,
      methods: photoMethodsForPick(code),
      families: photoFamiliesForPick(),
      code,
      region: input.regionName ?? null,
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
    missing?: unknown;
    groups?: unknown;
    assumed?: unknown;
    choice?: unknown;
    code?: unknown;
    region?: unknown;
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
    missing: Array.isArray(body.missing) ? (body.missing as PickMissing[]) : [],
    groups: Array.isArray(body.groups) ? (body.groups as string[][]) : [],
    assumed:
      body.assumed && typeof body.assumed === "object" && !Array.isArray(body.assumed)
        ? (body.assumed as Record<string, number | string>)
        : {},
    choice:
      body.choice && typeof body.choice === "object"
        ? (body.choice as PickChoice)
        : null,
    code,
    region: input.regionName ?? null,
  };
}
