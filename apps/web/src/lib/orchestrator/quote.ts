/**
 * Quoting a message in the chat (user, 2026-12-04): a quote/reply action
 * on any message turn, so the next message is answered against the
 * QUOTED turn — not just the latest result.
 *
 * A quote is a small record describing the quoted turn:
 *   - result turns anchor the follow-up on THAT result (its engine
 *     example + body + method key): quoting an old shear result and
 *     asking "why is this what it is" explains THAT result's V_Rd.
 *   - follow-up turns anchor on their BASE result, and the quoted
 *     question + answer travel as context so the orchestrator knows
 *     what "this answer" refers to.
 *   - every other turn (plain messages, questions, choices, forms,
 *     narrations, errors) anchors on its TEXT: the quoted text travels
 *     as `quoted_context` to the orchestrator, and the follow-up still
 *     runs against the latest result — the machinery needs a result to
 *     answer from. With no result in the thread at all there is no
 *     follow-up to anchor, so the message routes as a fresh problem
 *     and the quote is display context only.
 *
 * The quote applies to ONE send only: the composer clears it the
 * moment the message leaves (the sent user turn keeps its own copy,
 * so the quote survives reload). The code-first routing rules
 * (followup.classify, route-text) never see the quoted text as part
 * of the question — it travels as a separate `quoted_context` field —
 * so a quoted "check the beam in shear" can never trip the method
 * switch by itself.
 *
 * Pure functions, no React: the node smoke proves them without a
 * browser. The component keeps the composer state; this module only
 * builds and resolves the record.
 */

import type { WorkedExample } from "@/lib/compute/types";
import type { ComputeBody } from "@/lib/compute/run";

/** A quoted message, as stored on the user-text turn that sent it. */
export type QuotedTurn = {
  turnId: string;
  kind: "result" | "followup" | "text";
  author: "you" | "assistant";
  /** Short line for the composer chip and the threaded display. */
  displayText: string;
  /** Fuller text sent to the orchestrator as quoted context
   *  (text/followup quotes only — a result quote needs none, the
   *  result itself is the context). */
  contextText: string;
  /** The base result a follow-up quote anchors on. */
  baseTurnId?: string;
  ts?: number;
};

/** The fields quote building reads off a turn — structural, so this
 *  module never imports the component's Turn union. */
export type QuotableTurn = {
  id: string;
  kind: string;
  text?: string;
  question?: string;
  name?: string;
  title?: string;
  message?: string;
  choice?: { question: string };
  example?: WorkedExample;
  specKey?: string;
  /** Display name of a route-only turn (a catalog method with no
   *  bulk-form spec) — its quote text. */
  methodName?: string;
  baseTurnId?: string;
  /** The ComputeBody the result turn was solved with (result turns). */
  body?: ComputeBody;
  /** The stored analysis ref, when the result turn was saved. */
  saved?: { projectSlug: string; analysisSlug: string } | null;
  answer?: {
    kind: string;
    answer: string;
    /** Present on follow-up answers; absent on a standards answer. */
    variant?: WorkedExample | null;
    /** Present on a what-if answer: the engine input key + new value. */
    change?: { key: string; label: string; oldValue: number; newValue: number } | null;
  };
  ts?: number;
};

const DISPLAY_MAX = 120;
const CONTEXT_MAX = 500;

function truncate(text: string, max: number): string {
  const t = text.trim().replace(/\s+/g, " ");
  return t.length > max ? `${t.slice(0, max).trimEnd()}…` : t;
}

function fmt(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return String(Math.round(n * 1000) / 1000);
}

/** The headline line of a result turn: title + first result row. */
function resultDisplayText(example: WorkedExample): string {
  const row = (example.results ?? []).find((r) => r.classification === "result");
  if (!row) return example.title || "Result";
  const symbol = row.symbol || row.key;
  const unit = row.unit ? ` ${row.unit}` : "";
  return `${example.title || "Result"} — ${symbol} ${fmt(row.value)}${unit}`;
}

/** The plain text a non-result turn carries, for the quote. */
function turnText(turn: QuotableTurn): string {
  switch (turn.kind) {
    case "user-text":
    case "assistant-text":
    case "assistant-declined":
      return turn.text ?? "";
    case "user-image":
      return turn.name ? `Photo: ${turn.name}` : "Photo attached earlier";
    case "assistant-question":
      return turn.question ?? "";
    case "assistant-choice":
      return turn.choice?.question ?? "";
    case "assistant-confirm":
      return turn.specKey ? `Check the inputs — ${turn.specKey}` : "Check the inputs";
    case "assistant-route-only":
      return turn.methodName ? `Open in the wizard — ${turn.methodName}` : "Open in the wizard";
    case "assistant-narration":
    case "assistant-result-narration":
      return turn.title ? `Explained in plain language — ${turn.title}` : "Explained in plain language";
    case "assistant-standards":
      return turn.question ?? "";
    case "assistant-error":
      return turn.message ?? "";
    case "assistant-report-picker":
      return "Which report should I explain?";
    default:
      return turn.text ?? turn.question ?? "";
  }
}

/**
 * Build the quote record for one turn. A result turn quotes its own
 * result; a follow-up turn quotes its question + answer and anchors on
 * its base result; everything else quotes its text.
 */
export function quoteFromTurn(turn: QuotableTurn): QuotedTurn {
  const author = turn.kind.startsWith("user-") ? "you" : "assistant";
  const base: Omit<QuotedTurn, "kind" | "displayText" | "contextText"> = {
    turnId: turn.id,
    author,
    ...(typeof turn.ts === "number" ? { ts: turn.ts } : {}),
  };
  if (turn.kind === "assistant-result" && turn.example) {
    return {
      ...base,
      kind: "result",
      displayText: truncate(resultDisplayText(turn.example), DISPLAY_MAX),
      contextText: "",
    };
  }
  if (turn.kind === "assistant-followup" && turn.answer) {
    const question = (turn.question ?? "").trim();
    const answer = (turn.answer.answer ?? "").trim();
    const context = question
      ? `Asked: ${question}\nAnswered: ${answer}`
      : answer;
    return {
      ...base,
      kind: "followup",
      displayText: truncate(
        question ? `Re: ${question}` : answer || "Follow-up answer",
        DISPLAY_MAX,
      ),
      contextText: truncate(context, CONTEXT_MAX),
      ...(turn.baseTurnId ? { baseTurnId: turn.baseTurnId } : {}),
    };
  }
  const text = turnText(turn);
  return {
    ...base,
    kind: "text",
    displayText: truncate(text || "Message", DISPLAY_MAX),
    contextText: truncate(text, CONTEXT_MAX),
  };
}

/** The result turn a quote anchors the follow-up on, or null when the
 *  quote has no result to anchor (a text quote in a thread with no
 *  result yet). A result quote anchors on itself; a follow-up quote on
 *  its base result; a text quote on the latest result in the thread.
 *  Generic over the caller's turn type so the result keeps its full
 *  shape (the chat's own Turn, with its saved ref and body). */
export function resolveQuoteBase<T extends QuotableTurn>(
  turns: readonly T[],
  quote: QuotedTurn,
): T | null {
  if (quote.kind === "result") {
    const found = turns.find((t) => t.id === quote.turnId && t.kind === "assistant-result");
    return found ?? null;
  }
  if (quote.kind === "followup") {
    if (!quote.baseTurnId) return null;
    const found = turns.find((t) => t.id === quote.baseTurnId && t.kind === "assistant-result");
    return found ?? null;
  }
  for (let i = turns.length - 1; i >= 0; i--) {
    if (turns[i].kind === "assistant-result") return turns[i];
  }
  return null;
}

/** The context string sent to the orchestrator with the question, or
 *  null when the quote needs none (a result quote — the result itself
 *  is the context). */
export function quoteContextForOrchestrator(quote: QuotedTurn | null): string | null {
  if (!quote || quote.kind === "result") return null;
  const text = quote.contextText.trim();
  return text ? text : null;
}

/** What a follow-up question anchors on: the result turn it belongs
 *  to (for the thread link, the switch and the saved route), the
 *  example to send as compute_result, and the body to send — plus,
 *  when the anchor is a what-if variation, the change that turns the
 *  base body into the variation's inputs (the caller sends it as
 *  `vary`, and the route writes it back into the derived payload, so
 *  the orchestrator's varyable list reflects the variation). */
export type FollowUpAnchor = {
  resultTurn: QuotableTurn;
  example: WorkedExample;
  body: ComputeBody;
  vary: { key: string; value: number } | null;
  /** True when the question was sent with a quote on the result (or
   *  on a variation of it): the orchestrator's code-built explain path
   *  claims a why/how question even when it names no symbol. */
  quotedResult: boolean;
  /** True when the anchor is a what-if variation: the caller must use
   *  the direct route — the saved route would re-fetch the stored
   *  analysis and answer about the base, not the variation. */
  isVariation: boolean;
};

/**
 * Resolve the anchor for a follow-up question: the numbers the
 * question is ABOUT. The anchor is the latest turn carrying numbers —
 * the newest what-if variation, else the newest result — unless a
 * quote or a retry names another one:
 *
 *   - a retry names its base result outright;
 *   - a result quote anchors on itself (quotedResult: true);
 *   - a follow-up quote anchors on the quoted variation when the
 *     quoted follow-up IS one (quotedResult: true), else on its base
 *     result, with the quoted Q&A travelling as context;
 *   - a text quote anchors on the latest result, as before.
 *
 * A variation BEFORE the latest result never anchors: scanning
 * backwards hits the result first. A follow-up without a variant
 * (explain / simplify / declined) carries no numbers and is skipped.
 * A variation whose base result is gone anchors on nothing — the
 * caller falls back to the problem path, never to a stale baseline.
 */
export function resolveFollowUpAnchor(
  turns: readonly QuotableTurn[],
  opts: { quote?: QuotedTurn | null; baseTurnId?: string } = {},
): FollowUpAnchor | null {
  const asResultAnchor = (
    t: QuotableTurn,
    extra: Partial<Pick<FollowUpAnchor, "quotedResult" | "isVariation" | "vary">> = {},
  ): FollowUpAnchor | null => {
    if (t.kind !== "assistant-result" || !t.example || !t.body) return null;
    return {
      resultTurn: t,
      example: t.example,
      body: t.body,
      vary: null,
      quotedResult: false,
      isVariation: false,
      ...extra,
    };
  };
  const asVariationAnchor = (followup: QuotableTurn): FollowUpAnchor | null => {
    const variant = followup.answer?.variant;
    const change = followup.answer?.change;
    if (!variant || !change || !followup.baseTurnId) return null;
    const base = turns.find(
      (t) => t.id === followup.baseTurnId && t.kind === "assistant-result",
    );
    if (!base || !base.example || !base.body) return null;
    return {
      resultTurn: base,
      example: variant,
      body: base.body,
      vary: { key: change.key, value: change.newValue },
      quotedResult: false,
      isVariation: true,
    };
  };

  // A retry names its base result outright — the anchor is that result.
  if (opts.baseTurnId) {
    const base = turns.find(
      (t) => t.id === opts.baseTurnId && t.kind === "assistant-result",
    );
    return base ? asResultAnchor(base) : null;
  }

  if (opts.quote) {
    const q = opts.quote;
    if (q.kind === "result") {
      const base = turns.find((t) => t.id === q.turnId && t.kind === "assistant-result");
      return base ? asResultAnchor(base, { quotedResult: true }) : null;
    }
    if (q.kind === "followup") {
      const quoted = turns.find(
        (t) => t.id === q.turnId && t.kind === "assistant-followup",
      );
      if (!quoted) return null;
      // A quoted variation anchors on the quoted variation itself.
      const variation = asVariationAnchor(quoted);
      if (variation) return { ...variation, quotedResult: true };
      // Otherwise on its base result, with the quoted Q&A as context.
      if (!q.baseTurnId) return null;
      const base = turns.find(
        (t) => t.id === q.baseTurnId && t.kind === "assistant-result",
      );
      return base ? asResultAnchor(base) : null;
    }
    // A text quote anchors on the latest result, as before.
    for (let i = turns.length - 1; i >= 0; i--) {
      const anchored = asResultAnchor(turns[i]);
      if (anchored) return anchored;
    }
    return null;
  }

  // No quote: the latest turn carrying numbers — the newest what-if
  // variation, else the newest result.
  for (let i = turns.length - 1; i >= 0; i--) {
    const t = turns[i];
    if (t.kind === "assistant-followup") {
      const variation = asVariationAnchor(t);
      if (variation) return variation;
      continue;
    }
    const anchored = asResultAnchor(t);
    if (anchored) return anchored;
  }
  return null;
}
