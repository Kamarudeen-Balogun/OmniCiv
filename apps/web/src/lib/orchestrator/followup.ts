import "server-only";

import { fetchAnalysisBySlug } from "@/lib/db/analyses";
import type { Json } from "@/lib/db/database.types";
import {
  extractVaryableInputs,
  summarizeInputs,
  type VaryableInput,
} from "@/lib/compute/what-if";
import { toEngineResult } from "@/lib/orchestrator/narrate";
import { attemptWithOneRetry } from "@/lib/orchestrator/followup-retry";
import {
  attachCitationHrefs,
  resolveCitationHrefs,
  type FollowUpCitation,
} from "@/lib/orchestrator/citation-links";
import { missingBeamDerivationParts } from "@/lib/orchestrator/on-screen-answer";
import type { ThreadMemory } from "@/lib/orchestrator/thread-memory";
import type { WorkedExample } from "@/lib/compute/types";

/**
 * Conversational follow-ups on a saved analysis, via the orchestrator.
 *
 * The user asks a plain-words question about a result they already have.
 * The orchestrator answers in one of three ways, and the web tier sends
 * everything it needs to decide — the stored engine result, the canonical
 * input payload, and the list of varyable inputs — so the browser never
 * supplies a number:
 *
 *   explain — narrated from the stored trace only.
 *   whatif — the orchestrator validates the proposed change, re-runs the
 *     ENGINE on the modified inputs, and narrates the comparison. The
 *     variant result comes back in the response (mapped here into a
 *     WorkedExample) so the card can show the comparison and offer to
 *     save it as a variation — via the existing vary action, which
 *     re-runs the engine server-side; the browser's numbers are never
 *     trusted for the save.
 *   simplify — a short summary built deterministically from the stored
 *     result only: plain-words meaning + headline numbers, no worked
 *     steps, no new computation, no LLM draft. A simplify request must
 *     never re-send the full answer.
 *   declined — the question needs something the engine cannot answer;
 *     the reason is the answer.
 *
 * Honest failure, by design: when the orchestrator is not configured
 * (ORCHESTRATOR_URL unset) or cannot be reached, the caller gets a plain
 * message instead of a made-up answer.
 */

export type FollowUpChange = {
  key: string;
  label: string;
  oldValue: number;
  newValue: number;
};

export type FollowUpAnswer = {
  kind: "explain" | "whatif" | "simplify" | "declined" | "new_calculation";
  answer: string;
  provider: string;
  model: string | null;
  guarded: boolean;
  /** Sources as links, not plain text: each citation carries the
   *  Knowledge href of the standard it names, or null when the code
   *  is not catalogued (renders as plain text, never a broken link). */
  citations: FollowUpCitation[];
  change: FollowUpChange | null;
  variant: WorkedExample | null;
  /** Key of the different calculation the question asks for — only on
   *  "new_calculation", null on every other kind. The caller opens that
   *  method's bulk form with the stored values carried over. */
  methodKey: string | null;
  /** The classifier's one-sentence reason, when the orchestrator gave one. */
  reason?: string;
};

/** Slim method list for the orchestrator's /follow-up: key, name, blurb
 *  and family only, no parameters — the classifier picks a key from
 *  this list, never one it invents. `keywords` are the words that name
 *  the method, for the classifier's code-first method switch (an
 *  explicit "check the beam in shear" routes in code even when the
 *  model would read it as a question about the stored result). */
export type FollowUpMethod = {
  key: string;
  name: string;
  blurb: string;
  family?: string;
  keywords?: string[];
};

export type FollowUpOptions = {
  /** Slim list of calculations the question may switch to. */
  methods?: FollowUpMethod[];
  /** Chat key of the stored result's own method (e.g. "beam") — a switch
   *  back to it is declined by the orchestrator in code. */
  currentMethodKey?: string | null;
  /** Text of a message the user quoted with this question (a plain
   *  message or a follow-up answer — a result quote needs none, the
   *  result itself is the context). Sent as a separate field so the
   *  orchestrator's code-first routing rules see only the question
   *  itself, never the quoted words. */
  quotedContext?: string | null;
  /** True when the question was sent with a quote on a result turn
   *  (or on a what-if variation of one): the question is demonstrably
   *  about the pinned result, so a why/how question that names no
   *  symbol still claims the code-built explain path. Sent as
   *  `quoted_result`; the orchestrator never infers it from the text. */
  quotedResult?: boolean;
  /** The thread's structured memory (decided method, code, decisions,
   *  summary) — the classifier reads decided facts, not raw history.
   *  Sent as `thread_memory`; omitted when the thread has none. */
  threadMemory?: ThreadMemory | null;
};

function orchestratorBaseUrl(): string | undefined {
  const raw = (process.env.ORCHESTRATOR_URL ?? "").trim().replace(/\/+$/, "");
  return raw || undefined;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function asNumber(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function asString(v: unknown): string {
  return typeof v === "string" ? v : "";
}

/** Map the orchestrator's normalised variant dict into a WorkedExample. */
function mapVariantToExample(
  raw: Record<string, unknown>,
  inputs: { label: string; value: string }[],
): WorkedExample | null {
  const resultsRaw = Array.isArray(raw.results) ? raw.results : [];
  const stepsRaw = Array.isArray(raw.steps) ? raw.steps : [];
  const checksRaw = Array.isArray(raw.checks) ? raw.checks : [];
  const prov = isRecord(raw.provenance) ? raw.provenance : {};
  const status = raw.status === "anomaly" ? "anomaly" : raw.status === "validation_error" ? "validation_error" : "ok";
  return {
    title: asString(raw.title) || "Variation",
    summary: asString(raw.summary),
    status,
    inputs,
    parameters: Array.isArray(raw.parameters)
      ? (raw.parameters as WorkedExample["parameters"])
      : undefined,
    results: resultsRaw.filter(isRecord).map((r) => ({
      key: asString(r.key) || "?",
      symbol: asString(r.symbol) || asString(r.key),
      label: asString(r.label) || asString(r.key),
      value: asNumber(r.value) ?? 0,
      unit: asString(r.unit),
      classification: r.classification === "intermediate" ? "intermediate" : "result",
    })),
    assumptions: Array.isArray(raw.assumptions)
      ? raw.assumptions.filter((a): a is string => typeof a === "string")
      : [],
    steps: stepsRaw.filter(isRecord).map((s) => ({
      label: asString(s.label),
      expression: asString(s.expression),
      substituted: typeof s.substituted === "string" ? s.substituted : undefined,
      value: asNumber(s.value),
      unit: typeof s.unit === "string" ? s.unit : null,
      citation: typeof s.citation === "string" ? s.citation : null,
      formulaId:
        typeof s.formulaId === "string"
          ? s.formulaId
          : typeof s.formula_id === "string"
            ? s.formula_id
            : null,
      note: typeof s.note === "string" ? s.note : null,
    })),
    plot: isRecord(raw.plot) ? (raw.plot as WorkedExample["plot"]) : null,
    checks: checksRaw.filter(isRecord).map((c) => ({
      name: asString(c.name),
      passed: c.passed === true,
      detail: typeof c.detail === "string" ? c.detail : "",
    })),
    provenance: {
      moduleKey: asString(prov.moduleKey),
      moduleVersion: asString(prov.moduleVersion),
      formulaId: asString(prov.formulaId),
      formulaLatex: "",
      standard: asString(prov.standard),
    },
  };
}

/**
 * Append the beam derivation to an "explain" follow-up answer.
 *
 * The orchestrator narrates the mid-span derivation (M(x) = R_A·x −
 * w·x²/2) and never includes the compact form M_max = wL²/8 — so the
 * bbdc6112 gate fix, which lived only in the on-screen fallback, never
 * showed on the live path: the fallback fires only when the
 * orchestrator throws, and the live follow-up does not throw. This
 * appends the missing pieces server-side on the live path, reusing the
 * exact gate the fallback uses — values from the engine's own
 * plot/result, closed form checked against the engine's M_max within
 * tolerance. Nothing is computed here, nothing is invented.
 *
 * Two pieces, each appended only when the orchestrator's answer lacks
 * it: the mid-span evaluation (M = R_A·x − w·x²/2 with the engine's
 * numbers, ending at the engine's M_max) and the compact form
 * (M_max = wL²/8). The mid-span piece exists because the orchestrator
 * caps every completion at 1200 output tokens and a saved beam's
 * verbose answer hits that cap mid-derivation — two live saved-path
 * samples (2026-12-02 12:32, 12:37 WAT) both stopped inside step 4,
 * so the literal alone left the answer without its working.
 *
 * Only "explain" answers: what-if answers compare a re-run variant and
 * declined answers refuse — the derivation belongs to neither.
 *
 * No double-up: each piece is appended at most once. The guard skips
 * a piece when the orchestrator's answer already carries it (the
 * compact form in either notation, wL²/8 or wL^2/8; the evaluation by
 * its numbers, "90 − 45 = 45" for the 6 m beam). And the on-screen
 * fallback cannot add a second copy — it fires only when postFollowUp
 * THROWS before returning, so the two paths are mutually exclusive:
 * a successful orchestrator answer is appended here and never reaches
 * the fallback; a thrown follow-up never reaches this append.
 */
export function withCompactBeamDerivation(
  answer: FollowUpAnswer,
  question: string,
  example: WorkedExample | null,
): FollowUpAnswer {
  if (answer.kind !== "explain" || !example) return answer;
  const missing = missingBeamDerivationParts(answer.answer, question, example);
  if (!missing) return answer;
  return { ...answer, answer: `${answer.answer} ${missing}` };
}

/** The shared POST to the orchestrator's /follow-up, used by both the
 * saved-analysis path and the chat's direct path (an unsaved result the
 * thread itself just solved). The numbers always come from the engine —
 * the stored result for an explanation, a fresh engine re-run for a
 * what-if — never from values posted by the browser, and never from the
 * language model (the orchestrator's number guard enforces that
 * server-side). */
async function postFollowUp(
  base: string,
  question: string,
  computeResult: ReturnType<typeof toEngineResult>,
  inputPayload: Record<string, unknown>,
  varyable: VaryableInput[],
  example: WorkedExample | null,
  options: FollowUpOptions = {},
): Promise<FollowUpAnswer> {
  const methods = options.methods ?? [];
  // The current method key is only meaningful when it names a method on
  // the list — otherwise the orchestrator falls back to its old behaviour
  // (no new_calculation ever returned), exactly as if it were absent.
  const currentMethodKey =
    typeof options.currentMethodKey === "string" &&
    methods.some((m) => m.key === options.currentMethodKey)
      ? options.currentMethodKey
      : null;
  const res = await attemptWithOneRetry(async () => {
    const attempt = await fetch(`${base}/follow-up`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        question,
        compute_result: computeResult,
        input_payload: inputPayload,
        varyable,
        methods,
        current_method_key: currentMethodKey,
        ...(options.quotedContext ? { quoted_context: options.quotedContext } : {}),
        ...(options.quotedResult ? { quoted_result: true } : {}),
        ...(options.threadMemory ? { thread_memory: options.threadMemory } : {}),
      }),
      signal: AbortSignal.timeout(90_000),
    }).catch(() => {
      throw new Error(
        "The follow-up service couldn't be reached — it may be waking up after idle. Try again in a minute.",
      );
    });
    const attemptBody = (await attempt.json().catch(() => ({}))) as {
      kind?: unknown;
      answer?: unknown;
      answered_by?: { provider?: unknown; model?: unknown };
      guarded?: unknown;
      citations?: unknown;
      change?: unknown;
      variant?: unknown;
      methodKey?: unknown;
      reason?: unknown;
      unavailable?: unknown;
    };
    if (typeof attemptBody.unavailable === "string" && attemptBody.unavailable) {
      // The orchestrator answered 200 but could not answer — engine
      // down, classifier failed, variant unusable. Throw so the caller
      // retries once (attemptWithOneRetry) and then shows an honest
      // error with a retry, instead of returning an empty answer that
      // renders as a silent empty bubble (live failure 2026-12-04).
      throw new Error(attemptBody.unavailable);
    }
    if (!attempt.ok || typeof attemptBody.answer !== "string") {
      throw new Error(
        typeof attemptBody.unavailable === "string" && attemptBody.unavailable
          ? attemptBody.unavailable
          : "The follow-up service could not answer this question.",
      );
    }
    return { res: attempt, body: attemptBody };
  });
  const body = res.body;
  // The attempt already proved the answer is a string (it throws
  // otherwise); this re-states it so the type narrows below — the
  // throw is unreachable, never a second failure mode.
  if (typeof body.answer !== "string") {
    throw new Error("The follow-up service could not answer this question.");
  }
  const kind =
    body.kind === "whatif" ||
    body.kind === "declined" ||
    body.kind === "simplify" ||
    body.kind === "new_calculation"
      ? body.kind
      : "explain";
  const methodKey =
    kind === "new_calculation" && typeof body.methodKey === "string" && body.methodKey
      ? body.methodKey
      : null;
  const changeRaw = isRecord(body.change) ? body.change : null;
  const change: FollowUpChange | null =
    changeRaw &&
    typeof changeRaw.key === "string" &&
    typeof changeRaw.oldValue === "number" &&
    typeof changeRaw.newValue === "number"
      ? {
          key: changeRaw.key,
          label: typeof changeRaw.label === "string" ? changeRaw.label : changeRaw.key,
          oldValue: changeRaw.oldValue,
          newValue: changeRaw.newValue,
        }
      : null;
  const variant =
    kind === "whatif" && change && isRecord(body.variant)
      ? mapVariantToExample(
          body.variant,
          summarizeInputs({ ...inputPayload, [change.key]: change.newValue }),
        )
      : null;
  // A what-if variant's step citations link the same way a solved
  // result's do (same resolver, best effort, never blocking).
  if (variant) await attachCitationHrefs(variant);
  return withCompactBeamDerivation(
    {
      kind,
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
      citations: await resolveCitationHrefs(
        Array.isArray(body.citations)
          ? body.citations.filter((c): c is string => typeof c === "string")
          : [],
      ),
      change,
      variant,
      methodKey,
      ...(typeof body.reason === "string" && body.reason
        ? { reason: body.reason }
        : {}),
    },
    question,
    example,
  );
}

export async function askFollowUp(
  projectSlug: string,
  analysisSlug: string,
  question: string,
  options: FollowUpOptions = {},
): Promise<FollowUpAnswer> {
  const base = orchestratorBaseUrl();
  if (!base) {
    throw new Error(
      "Follow-ups are not set up yet — the orchestrator service has no URL configured.",
    );
  }
  const detail = await fetchAnalysisBySlug(projectSlug, analysisSlug);
  if (!detail) {
    throw new Error("Analysis not found.");
  }
  const varyable: VaryableInput[] = extractVaryableInputs(detail.inputPayload);
  const payload =
    detail.inputPayload && typeof detail.inputPayload === "object" && !Array.isArray(detail.inputPayload)
      ? (detail.inputPayload as Record<string, unknown>)
      : {};
  return postFollowUp(
    base,
    question,
    toEngineResult(detail.example),
    payload,
    varyable,
    detail.example,
    options,
  );
}

/**
 * Follow-up on a result the chat thread itself just solved and has not
 * saved yet. The caller passes the engine's own result (with provenance —
 * the orchestrator refuses one without it) and the canonical input
 * payload the solve used. The trust model is the same as narrate mode:
 * the web tier echoes the engine's output back to the orchestrator, the
 * orchestrator validates the change in code and re-runs the ENGINE for a
 * what-if, and the number guard checks every number in the answer. The
 * variant is never saved from these numbers — saving a variation goes
 * through the existing vary action against the SAVED analysis, which
 * re-runs the engine server-side.
 */
export async function askFollowUpDirect(
  example: WorkedExample,
  inputPayload: Record<string, unknown>,
  question: string,
  options: FollowUpOptions = {},
): Promise<FollowUpAnswer> {
  const base = orchestratorBaseUrl();
  if (!base) {
    throw new Error(
      "Follow-ups are not set up yet — the orchestrator service has no URL configured.",
    );
  }
  const varyable: VaryableInput[] = extractVaryableInputs(inputPayload as Json);
  return postFollowUp(base, question, toEngineResult(example), inputPayload, varyable, example, options);
}
