/**
 * Thread memory — the chat's structured rolling summary.
 *
 * Pattern (LangChain `ConversationSummaryBufferMemory` /
 * `SummarizationMiddleware`, Mem0's structured-fact store, in spirit —
 * no framework, no new dependency, no paid service):
 *   - recent turns stay verbatim;
 *   - once the thread passes a threshold, older turns fold into a
 *     running summary that the next turn can read instead of the
 *     transcript — "summary + recent window", not the whole history.
 *
 * Two deliberate departures from those projects, because this chat is
 * not a generic LLM chat:
 *
 *   1. The summary is STRUCTURED, not prose, and DETERMINISTIC — it is
 *      built only from engine results already on screen (inputs, headline
 *      numbers, assumptions, variations, decisions). An LLM summary would
 *      spend free-tier calls to re-state numbers the engine already
 *      produced exactly, and could drift a digit; a structured record
 *      cannot. (Mem0's lesson taken structurally: extract salient facts
 *      — decisions, values, changes — with ADD/UPDATE conflict rules,
 *      here as "latest wins, baseline kept" instead of an LLM judge.)
 *   2. No LLM call in this product consumes the history at all — verified
 *      2026-12-04 by reading every fetch body in ChatThread.tsx and the
 *      follow-up/pick clients: /follow-up gets question + stored result +
 *      input payload + varyable, /pick-method gets problem + known +
 *      asked, narrate gets one result. Per-call LLM tokens are already
 *      FLAT. The growth that is real is localStorage (~5 MB cap): each
 *      result turn carries a full WorkedExample (steps, plots, checks).
 *      So compaction lives CLIENT-side, at the persistence boundary:
 *      the stored record shrinks, the live thread keeps working, and the
 *      memory is what makes the facts survive the shrink.
 *
 * Where it lives: on the thread record in localStorage (`memory`), kept
 * up to date by the web tier as turns arrive — NOT returned by the
 * orchestrator, which never sees the thread. Legacy threads without a
 * memory field get one derived from their turns on load
 * (rebuildMemoryFromTurns); the carry module falls back to turns when
 * no memory exists.
 *
 * Lossless-for-facts rule: compaction may drop display payload (worked
 * steps, plots, checks, old follow-up turns) but never a fact the memory
 * records — method, inputs, headline results, assumptions, the latest
 * variation and its baseline.
 */

import type { ComputeBody } from "@/lib/compute/run";
import type { WorkedExample } from "@/lib/compute/types";

/** Compaction starts once a thread passes this many turns. 12 is past a
 *  normal solve + a few follow-ups (solve ≈ 4–6 turns, a Q2/Q3/Q4 run ≈
 *  8–10), so ordinary short sessions never compact, while a long thread
 *  — the kind that reaches a few hundred KB of stored WorkedExamples —
 *  is bounded before it threatens the ~5 MB localStorage cap. The live
 *  thread is never compacted; only the stored copy shrinks. */
export const THREAD_COMPACTION_THRESHOLD = 12;

/** How many of the newest result turns the stored copy keeps verbatim
 *  (full WorkedExample). Older results are slimmed, never deleted. */
export const COMPACTED_RECENT_RESULTS = 2;

/** One headline number from an engine result — the result-classification
 *  rows only (V_max, M_max, …), never intermediates. */
export type MemoryHeadline = { key: string; value: number; unit: string };

/** One what-if variation, with the baseline it was measured against. */
export type MemoryVariation = {
  changedKey: string;
  label: string;
  oldValue: number;
  newValue: number;
  /** Headline numbers after the change. */
  headline: MemoryHeadline[];
  /** Headline numbers before the change (the result being varied). */
  baseHeadline: MemoryHeadline[];
};

/** One decision the thread made — a choice pick or a suitability /
 *  follow-up switch. Plain words, no numbers invented. */
export type MemoryDecision = {
  kind: "choice" | "switch";
  text: string;
};

/**
 * The thread's structured rolling summary. `inputs` are the LATEST
 * canonical form values (photo-method parameter names where the caller
 * has them); `baselineInputs` / `baselineHeadline` are the solved result
 * the variations vary, so the saved baseline is never lost to the latest
 * what-if. `summary` is the prose half (see below): a short LLM summary
 * of decisions and questions kept ALONGSIDE this record, never instead
 * of it — the record carries every number, so the summary can never
 * drift one. `summaryTurnCount` is the thread length the summary was
 * written at (0 when there is no summary); the chat re-summarises when
 * the thread has grown 6 turns past it.
 */
export type ThreadMemory = {
  methodKey: string | null;
  moduleKey: string | null;
  inputs: Record<string, number | string>;
  headline: MemoryHeadline[];
  assumed: Record<string, number | string>;
  code: string | null;
  region: string | null;
  assumptions: string[];
  decisions: MemoryDecision[];
  variations: MemoryVariation[];
  baselineInputs: Record<string, number | string>;
  baselineHeadline: MemoryHeadline[];
  summary: string | null;
  summaryTurnCount: number;
};

export function emptyThreadMemory(): ThreadMemory {
  return {
    methodKey: null,
    moduleKey: null,
    inputs: {},
    headline: [],
    assumed: {},
    code: null,
    region: null,
    assumptions: [],
    decisions: [],
    variations: [],
    baselineInputs: {},
    baselineHeadline: [],
    summary: null,
    summaryTurnCount: 0,
  };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function asFiniteNumber(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** Headline numbers of an engine result: result-classification rows. */
export function headlineFromExample(example: WorkedExample): MemoryHeadline[] {
  return (example.results ?? [])
    .filter((r) => r.classification === "result")
    .map((r) => ({ key: r.key, value: r.value, unit: r.unit ?? "" }));
}

function headlineValue(headline: MemoryHeadline[], key: string): number | null {
  const row = headline.find((h) => h.key === key);
  return row ? row.value : null;
}

export { headlineValue };

/**
 * Best-effort form values from a stored ComputeBody — the rebuild path
 * for legacy threads, which stored the body but not the form values.
 * Top-level finite numbers and strings pass through (span, udl, fck,
 * fyk, …); the beam's section object expands to b/h. Wizard-prefixed
 * keys (pdNEd, rsVEd, …) pass through as-is: usable as a record of what
 * was solved, even where they are not photo parameter names. The live
 * path always passes real form values instead, so this never has to be
 * exact — only honest.
 */
export function inputsFromBody(body: ComputeBody): Record<string, number | string> {
  const out: Record<string, number | string> = {};
  const raw = body as unknown as Record<string, unknown>;
  for (const [key, v] of Object.entries(raw)) {
    if (typeof v === "number" && Number.isFinite(v)) out[key] = v;
    else if (typeof v === "string" && v) out[key] = v;
  }
  const section = raw.beamSection;
  if (isRecord(section)) {
    const b = asFiniteNumber(section.b);
    const h = asFiniteNumber(section.h);
    if (b !== null) out.b = b;
    if (h !== null) out.h = h;
  }
  return out;
}

export type MemoryResultInput = {
  body: ComputeBody;
  example: WorkedExample;
  specKey: string;
  /** Form values (photo-method parameter names) when the caller has
   *  them — the live path. Omitted on the rebuild path, where the body
   *  is derived instead. */
  values?: Record<string, number | string>;
  code?: string | null;
  region?: string | null;
  /** Values assumed from the code's standards, when the caller knows
   *  them (the picker session). Omitted means "keep what is recorded". */
  assumed?: Record<string, number | string>;
};

/**
 * Fold a solved result into the memory. A fresh solve replaces the
 * inputs/headline and resets the variation chain — the variations
 * belonged to the previous result, and the new result is the new
 * baseline. Numbers come only from the engine's own example and the
 * caller's confirmed form values.
 */
export function updateMemoryFromResult(
  memory: ThreadMemory,
  input: MemoryResultInput,
): ThreadMemory {
  const inputs =
    input.values !== undefined ? { ...input.values } : inputsFromBody(input.body);
  const headline = headlineFromExample(input.example);
  return {
    ...memory,
    methodKey: input.specKey,
    moduleKey: input.example.provenance?.moduleKey ?? memory.moduleKey,
    inputs,
    headline,
    ...(input.assumed !== undefined ? { assumed: { ...input.assumed } } : {}),
    ...(input.code !== undefined ? { code: input.code } : {}),
    ...(input.region !== undefined ? { region: input.region } : {}),
    assumptions: [...(input.example.assumptions ?? [])],
    variations: [],
    baselineInputs: { ...inputs },
    baselineHeadline: [...headline],
  };
}

export type MemoryFollowupInput = {
  answer: {
    kind: string;
    change: {
      key: string;
      label: string;
      oldValue: number;
      newValue: number;
    } | null;
    variant: WorkedExample | null;
  };
};

/**
 * Fold a follow-up turn into the memory. Only a what-if with a change
 * and an engine variant changes anything: the changed input becomes the
 * latest value, the variant's headline becomes the latest headline, and
 * the variation is recorded against the pre-change baseline. Explain /
 * simplify / declined / new_calculation turns leave the memory as it
 * is — a new calculation records a decision instead, at the switch.
 */
export function updateMemoryFromFollowup(
  memory: ThreadMemory,
  input: MemoryFollowupInput,
): ThreadMemory {
  const { answer } = input;
  if (answer.kind !== "whatif" || !answer.change || !answer.variant) return memory;
  const change = answer.change;
  const headline = headlineFromExample(answer.variant);
  const isFirstVariation = memory.variations.length === 0;
  const variation: MemoryVariation = {
    changedKey: change.key,
    label: change.label,
    oldValue: change.oldValue,
    newValue: change.newValue,
    headline: [...headline],
    baseHeadline: [...memory.headline],
  };
  return {
    ...memory,
    inputs: { ...memory.inputs, [change.key]: change.newValue },
    headline,
    variations: [...memory.variations, variation],
    ...(isFirstVariation
      ? {
          baselineInputs: { ...memory.inputs },
          baselineHeadline: [...memory.headline],
        }
      : {}),
  };
}

/** Record a choice pick or a method switch, newest last, capped so the
 *  decision list itself stays small. */
export function recordMemoryDecision(
  memory: ThreadMemory,
  decision: MemoryDecision,
): ThreadMemory {
  return {
    ...memory,
    decisions: [...memory.decisions, decision].slice(-20),
  };
}

/**
 * Deterministic brief from the structured record — the web mirror of
 * the orchestrator's `brief_from_memory` (services/orchestrator/src/
 * summary.py): the fallback when no LLM summary exists, or when the
 * model's summary is rejected for carrying a digit. Built only from
 * the method, the code and the last 3 decisions — plain words, no
 * numbers invented. The method is the record's methodKey: the web
 * record carries no display name, and the orchestrator falls back to
 * the same key when no methodName is set, so the two briefs agree.
 * The code name may contain digits (BS 8110) — that is fine; it is a
 * name, not a value. The variation trail joins it by label only —
 * which inputs were varied, in order — so the brief never loses what
 * the thread tried; the values live in the record, never in the brief.
 */
export function briefFromMemory(memory: ThreadMemory | null | undefined): string {
  if (!memory) return "Nothing decided yet in this thread.";
  const parts: string[] = [];
  const method = typeof memory.methodKey === "string" ? memory.methodKey.trim() : "";
  if (method) parts.push(`Working on ${method}`);
  const code = typeof memory.code === "string" ? memory.code.trim() : "";
  if (code) parts.push(`under ${code}`);
  const texts = (memory.decisions ?? [])
    .map((d) => (d && typeof d.text === "string" ? d.text.trim() : ""))
    .filter((t) => t);
  if (texts.length > 0) parts.push(`Decided: ${texts.slice(-3).join("; ")}`);
  const labels = (memory.variations ?? [])
    .map((v) => (typeof v.label === "string" && v.label.trim() ? v.label.trim() : v.changedKey))
    .filter((t): t is string => typeof t === "string" && t.trim().length > 0);
  if (labels.length > 0) parts.push(`Varied: ${labels.join(", then ")}`);
  if (parts.length === 0) return "Nothing decided yet in this thread.";
  const out = parts.map((p) => p.replace(/\.+$/, "")).join(". ");
  return out ? `${out}.` : "Nothing decided yet in this thread.";
}

/**
 * Should this thread be summarised now? Past the compaction threshold,
 * when there is no summary or the thread has grown 6 turns past the one
 * the summary was written at. The ChatThread effect calls this before
 * firing the best-effort /api/chat/summarise-thread call — kept pure
 * here so the exact condition is provable in the smoke.
 */
export function shouldSummariseThread(
  turnCount: number,
  memory: ThreadMemory | null,
): boolean {
  if (turnCount <= THREAD_COMPACTION_THRESHOLD) return false;
  const summaryTurnCount = memory?.summaryTurnCount ?? 0;
  if (memory?.summary && summaryTurnCount >= turnCount - 6) return false;
  return true;
}

/**
 * Derive a memory from a thread's stored turns (legacy threads, which
 * predate the memory field, and any thread whose memory was lost).
 * Result turns fold in order; follow-up turns fold after their base.
 * Decisions are not recoverable from stored turns — the choice and
 * switch turns never recorded them as text — so a rebuilt memory has
 * an empty decision list; every fact needed for carry and for the next
 * follow-up is still recovered.
 */
export function rebuildMemoryFromTurns(turns: readonly unknown[]): ThreadMemory {
  let memory = emptyThreadMemory();
  for (const raw of turns) {
    if (!isRecord(raw) || typeof raw.kind !== "string") continue;
    if (raw.kind === "assistant-result" && isRecord(raw.example) && isRecord(raw.body)) {
      const example = raw.example as unknown as WorkedExample;
      if (!Array.isArray(example.results)) continue;
      memory = updateMemoryFromResult(memory, {
        body: raw.body as unknown as ComputeBody,
        example,
        specKey: typeof raw.specKey === "string" ? raw.specKey : "",
        code: typeof raw.code === "string" ? raw.code : undefined,
        region: typeof raw.region === "string" ? raw.region : undefined,
      });
      continue;
    }
    if (raw.kind === "assistant-followup" && isRecord(raw.answer)) {
      const answer = raw.answer as unknown as MemoryFollowupInput["answer"];
      if (typeof answer.kind !== "string") continue;
      memory = updateMemoryFromFollowup(memory, { answer });
    }
  }
  return memory;
}

/**
 * Slim a WorkedExample for storage: keep everything the result card
 * shows (title, summary, inputs, parameters, headline results,
 * assumptions, provenance) and drop the bulky display payload — worked
 * steps, plot data and checks. The memory keeps the facts; the slimmed
 * turn keeps its display text.
 */
export function slimExample(example: WorkedExample): WorkedExample {
  return {
    ...example,
    steps: [],
    plot: null,
    checks: [],
  };
}

/**
 * A stored turn, structurally — the compaction below only reads `kind`,
 * `example` and `baseTurnId`, so it works over the chat's Turn union
 * without importing the component.
 */
export type CompactableTurn = {
  id?: string;
  kind: string;
  example?: WorkedExample;
  baseTurnId?: string;
};

/**
 * Compact a thread for storage (localStorage). Below the threshold the
 * turns pass through untouched. Past it:
 *   - the newest COMPACTED_RECENT_RESULTS result turns stay verbatim;
 *   - older result turns are slimmed (steps/plots/checks dropped);
 *   - follow-up turns attached to anything but the latest result turn
 *     are dropped — their facts already live in the memory.
 * User turns, confirm turns, choice turns and follow-ups on the latest
 * result are kept. The live thread is never compacted — only the copy
 * written to storage. With no memory (legacy thread that has not been
 * rebuilt yet) nothing is dropped: compaction without the memory would
 * lose facts instead of moving them.
 */
export function compactTurnsForStorage<T extends CompactableTurn>(
  turns: readonly T[],
  memory: ThreadMemory | null,
): T[] {
  if (turns.length <= THREAD_COMPACTION_THRESHOLD || !memory) return [...turns];
  const resultIndices = turns
    .map((t, i) => (t.kind === "assistant-result" ? i : -1))
    .filter((i) => i >= 0);
  const latestResultIndex =
    resultIndices.length > 0 ? resultIndices[resultIndices.length - 1] : -1;
  const verbatim = new Set(resultIndices.slice(-COMPACTED_RECENT_RESULTS));
  const out: T[] = [];
  for (let i = 0; i < turns.length; i++) {
    const t = turns[i];
    if (t.kind === "assistant-result") {
      if (verbatim.has(i)) {
        out.push(t);
      } else if (t.example) {
        out.push({ ...t, example: slimExample(t.example) } as T);
      } else {
        out.push(t);
      }
      continue;
    }
    if (t.kind === "assistant-followup") {
      // Follow-ups on the latest result stay (they are the current
      // working set); older ones have already folded into the memory.
      if (latestResultIndex >= 0 && t.baseTurnId === turns[latestResultIndex].id) {
        out.push(t);
      }
      continue;
    }
    out.push(t);
  }
  return out;
}
