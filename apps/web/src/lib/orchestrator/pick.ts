import "server-only";

import {
  codeForPracticeCategory,
  photoFamiliesForPick,
  photoMethod,
  photoMethodsForPick,
  type DesignCode,
} from "@/lib/solve-from-photo/methods";
import { routeMethods, type RouteMethodsResult } from "@/lib/orchestrator/route-methods";
import {
  familiesForRoutedKeys,
  joinRoutedMethods,
  type RoutedPickMethod,
} from "@/lib/orchestrator/routed-methods";
import type { ThreadMemory } from "@/lib/orchestrator/thread-memory";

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
 * The vocabulary is the LIVE CATALOG via /route-methods (142 methods,
 * 84 live): the question is routed to the top-k first, and only those
 * reach /pick-method. The 16 flat-input methods in
 * lib/solve-from-photo/methods are the ones WITH bulk-form specs — a
 * routed method with no spec gets parameters: [] and comes back
 * routeOnly, with its wizard href attached, instead of a form the chat
 * cannot build. When the route is not confident, the caller asks the
 * user to choose among the routed candidates instead of routing
 * silently. When routing cannot be reached at all, the picker falls
 * back to the 16-spec vocabulary it always used. A problem that needs
 * a method outside those 16 is declined honestly when unrouted, and
 * routed to the wizard when the catalog knows it.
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
    /** Wizard link, when the option is a catalog method with no
     *  bulk-form spec — the caller opens it instead of a form. */
    href?: string | null;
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
  /** True when the picked method is routable but has no bulk-form spec:
   *  methodKey + reason are set, complete is false, missing is [] — a
   *  picked method with no parameters, never a fake complete. */
  routeOnly: boolean;
  /** Wizard link for a routeOnly pick, from the routed methods list. */
  href?: string | null;
  /** Display name for a routeOnly pick, from the routed methods list. */
  methodName?: string | null;
};

function orchestratorBaseUrl(): string | undefined {
  const raw = (process.env.ORCHESTRATOR_URL ?? "").trim().replace(/\/+$/, "");
  return raw || undefined;
}

/** The choice list is ranked: the recommended option first, the rest
 *  in their given order (live 2026-12-04 18:30: a family choice kept
 *  family order, so the recommendation sat 2nd and the owner read the
 *  LAST item as the recommendation). The render numbers the options
 *  in this order and the ranking answer counts positions in it, so
 *  stored order must be display order. A choice with no recommendation
 *  keeps its given order — the sort is a no-op there. */
export function sortChoiceRecommendedFirst(choice: PickChoice): PickChoice {
  return {
    ...choice,
    options: [...choice.options].sort((a, b) => Number(b.recommended) - Number(a.recommended)),
  };
}

/** The low-confidence choice: the routed candidates, best match first,
 *  for the existing choice UI — no /pick-method call is made. */
function lowConfidenceChoice(
  methods: RoutedPickMethod[],
  code: DesignCode,
  region: string | null,
): PickResponse {
  return {
    methodKey: null,
    known: {},
    nextQuestion: null,
    complete: false,
    reason: "",
    unclear: "",
    blocked: false,
    missing: [],
    groups: [],
    assumed: {},
    choice: sortChoiceRecommendedFirst({
      family: "route",
      question: "Which calculation did you mean?",
      options: methods.map((m, i) => ({
        methodKey: m.key,
        name: m.name,
        blurb: m.blurb,
        fits: m.blurb,
        code: m.code,
        recommended: i === 0,
        reason:
          i === 0
            ? "Closest match to your description."
            : "Also matches your description.",
        href: m.href,
      })),
      factors: [],
    }),
    code,
    region,
    routeOnly: false,
  };
}

async function callPickMethod(
  base: string,
  payload: Record<string, unknown>,
  code: DesignCode,
  region: string | null,
): Promise<PickResponse> {
  const res = await fetch(`${base}/pick-method`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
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
    routeOnly?: unknown;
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
  const out: PickResponse = {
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
    region,
    routeOnly: body.routeOnly === true,
  };
  // A family choice arrives in family order, with the recommendation
  // possibly 2nd or 3rd — rank it first, so the stored order is the
  // order the user sees and the ranking answer counts in.
  if (out.choice) out.choice = sortChoiceRecommendedFirst(out.choice);
  return out;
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
  /** The thread's structured memory (decided method, code, decisions,
   *  summary) — the classifier reads decided facts, not raw history. */
  threadMemory?: ThreadMemory | null;
}): Promise<PickResponse> {
  const base = orchestratorBaseUrl();
  if (!base) {
    throw new Error(
      "The method picker is not set up yet — the orchestrator service has no URL configured.",
    );
  }
  const code: DesignCode = codeForPracticeCategory(input.practiceCategory);
  const region = input.regionName ?? null;
  const threadMemory = input.threadMemory ?? null;

  // Turn 1 and turn N alike: route the problem against the live catalog
  // first, then build the pick vocabulary from the routed top-k joined
  // to the photo specs by moduleKey. A routing failure falls back to
  // the 16-spec vocabulary — the picker still works, just without the
  // catalog's reach.
  let routed: RouteMethodsResult | null = null;
  let methods: RoutedPickMethod[] | null = null;
  try {
    routed = await routeMethods(input.problem);
    if (routed.methods.length > 0) {
      methods = joinRoutedMethods(routed.methods, code);
    }
  } catch {
    routed = null;
    methods = null;
  }

  // Turn 1, route not confident: ask the user to choose among the
  // routed candidates instead of routing silently. No /pick-method
  // call — the choice UI renders the candidates as-is.
  if (!input.methodKey && routed && methods && !routed.confident) {
    return lowConfidenceChoice(methods, code, region);
  }

  let families: ReturnType<typeof photoFamiliesForPick>;
  if (methods) {
    // Turn N: the already-chosen method must stay in the vocabulary
    // even when the re-route drops it — /pick-method raises "Unknown
    // method." for a methodKey outside the list it was sent. The
    // re-route is deterministic for the same problem, so this append
    // is a backstop, not the normal path.
    if (input.methodKey && !methods.some((m) => m.key === input.methodKey)) {
      const spec = photoMethod(input.methodKey);
      if (spec) {
        const fallback = photoMethodsForPick(code).find((s) => s.key === spec.key);
        if (fallback) {
          methods = [
            ...methods,
            {
              key: fallback.key,
              name: fallback.name,
              blurb: fallback.blurb,
              ...(fallback.family ? { family: fallback.family } : {}),
              code: fallback.code,
              parameters: fallback.parameters,
              ...(fallback.needsOneOf ? { needsOneOf: fallback.needsOneOf } : {}),
              href: null,
              moduleKey: spec.moduleKey,
            },
          ];
        }
      }
    }
    families = familiesForRoutedKeys(methods.map((m) => m.key));
  } else {
    methods = photoMethodsForPick(code).map((m) => ({
      ...m,
      href: null as string | null,
      moduleKey: null as string | null,
    }));
    families = photoFamiliesForPick();
  }

  const response = await callPickMethod(
    base,
    {
      problem: input.problem,
      methods,
      families,
      code,
      region,
      methodKey: input.methodKey ?? null,
      known: input.known ?? {},
      questionParam: input.questionParam ?? null,
      answer: input.answer ?? null,
      asked: input.asked ?? [],
      ...(threadMemory ? { thread_memory: threadMemory } : {}),
    },
    code,
    region,
  );

  // A routeOnly pick carries no form — attach the wizard link and the
  // display name from the routed list, so the UI can offer the method's
  // own page instead of a form it cannot build.
  if (response.routeOnly && response.methodKey) {
    const picked = methods.find((m) => m.key === response.methodKey);
    return {
      ...response,
      href: picked?.href ?? null,
      methodName: picked?.name ?? null,
    };
  }
  return response;
}
