/**
 * Pure routing for one line of chat input — the decision half of
 * ChatThread.routeText, extracted so the exact live cases can be
 * proved in a node smoke instead of only in the browser.
 *
 * Why this exists (live failure 2026-12-04 00:59–01:06 WAT): after the
 * shear result was solved, "Why is V_Rd what it is?" was fed to the
 * method-picker as an answer for the pending "effective depth d"
 * question — the picker re-asked d, the thread got stuck in
 * answer-mode, and the next message ("What if d was 500 mm instead?")
 * was swallowed as another answer. The cause was routing, not the
 * classifier: the picker session (with its pending question) is never
 * cleared when a calculation is solved, and routeText checked the
 * pending question before the last result. Two fixes, both decided
 * here in code, never by a model:
 *
 *   1. A message that is NOT an answer to the pending question — a
 *      what-if naming an input of the last result, a why/how question,
 *      or a request for a different calculation — is diverted to the
 *      follow-up path (ask about the last result) and the pending
 *      question is abandoned. A bare value ("450", "450 mm", "none")
 *      is still an answer.
 *   2. A bare value typed with no question pending but a form still
 *      open answers the form's first missing parameter — so abandoning
 *      a question never strands the form: the user can still type a
 *      value into the composer after asking something else.
 *   3. A quoted send is about the quoted turn: with a quote attached,
 *      a message that is not a bare value goes to the follow-up path
 *      (anchored on the quoted/latest result) and abandons any pending
 *      question — it is never swallowed as a form answer.
 *
 * The orchestrator's classifier decides the follow-up kind (explain /
 * what-if / new calculation) once the message reaches it; this module
 * only decides which door the message goes through. The phrase lists
 * mirror the orchestrator's followup.py (action verbs, explain-lead
 * pattern, method phrases) so the two tiers agree.
 */

export type RouteMethod = { key: string; name: string; keywords?: string[] };
export type RouteParam = { key: string; label: string };

export type RouteTextState = {
  /** A type choice is open (free text re-classifies the problem). */
  choiceOpen: boolean;
  /** Param the pending question asks for, or null when no question is open. */
  pendingParam: string | null;
  /** Method key of the latest result on screen, or null when none. */
  lastResultMethodKey: string | null;
  /** Params of the latest result's method (name + label), for what-if matching. */
  lastResultParams: RouteParam[];
  /** Slim follow-up methods list (key, name, keywords). */
  methods: RouteMethod[];
  standardsMode: boolean;
  /** Method key of the picker session still open, if any. */
  openSessionMethodKey: string | null;
  /** First missing param of the open session, if any. */
  openSessionFirstMissing: string | null;
  /** A message is quoted in the composer — the send is about the
   *  quoted turn, not an answer for the open form (see the quote
   *  check in routeChatText). */
  quoteAttached: boolean;
};

export type ChatRoute =
  | { kind: "narration"; abandonQuestion: boolean }
  | { kind: "standards"; abandonQuestion: boolean }
  | { kind: "choice"; abandonQuestion: false }
  | { kind: "answer"; param: string; abandonQuestion: false }
  | { kind: "followup"; abandonQuestion: boolean }
  | { kind: "problem"; abandonQuestion: false };

/** "Explain the report in plain language" — a compiled report, not a
 *  single result. Takes precedence over a follow-up when the user names
 *  a report; "explain this result" has no "report" in it, so it still
 *  routes to the follow-up. */
export const wantsNarration = (text: string): boolean =>
  /\breport\b/i.test(text) && /\b(narrat|explain|plain language|summar)/i.test(text);

/** A standards question names a code (BS/EN/ACI/ASTM/AASHTO/IS/NIS/SON
 *  + a number, or Eurocode N) or says so outright. The code pattern is
 *  case-SENSITIVE on purpose: a case-insensitive "IS" would match the
 *  English word "is" in prose ("what is 30 mm cover?"). Narrow, too:
 *  "what does the standard say about this moment?" names no code and
 *  stays a follow-up about the result. */
export const wantsStandards = (text: string): boolean =>
  /\bask (?:about )?a standard\b/i.test(text) ||
  /\b(?:BS(?:\s+EN)?|ACI|ASTM|AASHTO|IS|NIS|SON)\s*\d/.test(text) ||
  /\bEurocode\s*\d/.test(text);

// Action words that ask for a calculation to be RUN, not explained —
// the orchestrator's list, kept in step with it.
const ACTION_VERBS = [
  "check", "design", "size", "run", "calculate", "verify",
  "analyse", "analyze", "solve", "work out", "carry out", "perform",
];

// A why/how question about the stored result — the orchestrator's
// pattern, kept in step with it.
const EXPLAIN_LEAD_RE =
  /^\s*(why|how)\b|\bwhat does\b.{0,40}\bmean\b|\bexplain (why|how)\b|\bwhat makes\b/i;

const WHAT_IF_RE = /\bwhat if\b/i;

// A bare value typed into the composer: a number with an optional
// unit ("450", "450 mm", "8 m") or "none" (skip this parameter). A
// bare value is an answer; anything with words in it is not.
const BARE_VALUE_RE = /^\s*(?:none|\d+(?:\.\d+)?\s*[a-zA-Z²/%°]{0,6})\s*$/i;

const GENERIC_NAME_WORDS = new Set(["the", "and", "for", "of", "a", "an", "rc", "ec2", "aci"]);
// Label words too generic to name a parameter ("Section width b" is
// named by "width" and "b", not by "section").
const PARAM_STOP_WORDS = new Set(["the", "and", "for", "of", "a", "an", "with", "design", "section"]);

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function nameWords(name: string): Set<string> {
  return new Set(
    name
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3 && !GENERIC_NAME_WORDS.has(w)),
  );
}

function methodPhrases(method: RouteMethod, currentNameWords: Set<string>): string[] {
  if (Array.isArray(method.keywords)) {
    const phrases = method.keywords
      .filter((k) => typeof k === "string" && k.trim())
      .map((k) => k.trim().toLowerCase());
    if (phrases.length > 0) return phrases;
  }
  return [...nameWords(method.name)].filter((w) => !currentNameWords.has(w)).sort();
}

/** True when the message asks for another calculation to be run: an
 *  action verb plus a phrase naming a method other than the current
 *  one. A why/how phrasing that also asks to run a check ("How do I
 *  design a beam in shear?") counts here, not as a plain why-question. */
function namesOtherMethodToRun(
  text: string,
  methods: RouteMethod[],
  currentMethodKey: string | null,
): boolean {
  const q = text.toLowerCase();
  if (!ACTION_VERBS.some((v) => new RegExp(`\\b${escapeRegExp(v)}\\b`).test(q))) return false;
  const current = methods.find((m) => m.key === currentMethodKey);
  const currentWords = current ? nameWords(current.name) : new Set<string>();
  return methods.some((m) => {
    if (m.key === currentMethodKey) return false;
    return methodPhrases(m, currentWords).some(
      (p) => p && new RegExp(`\\b${escapeRegExp(p)}\\b`).test(q),
    );
  });
}

function paramWords(p: RouteParam): string[] {
  return p.label
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !PARAM_STOP_WORDS.has(w));
}

/** True when the message names one of the last result's parameters, by
 *  its key ("d", "V_Ed", "Asl") or by a word of its label ("depth").
 *  A single-letter key only matches as a standalone word — the "d" in
 *  "I'd" is not the depth. */
function namesLastResultParam(text: string, params: RouteParam[]): boolean {
  return params.some((p) => {
    const key = p.key.toLowerCase();
    const keyRe =
      key.length === 1
        ? new RegExp(`(?:^|[\\s(])${escapeRegExp(key)}(?:[\\s).,?]|$)`, "i")
        : new RegExp(`\\b${escapeRegExp(key)}\\b`, "i");
    if (keyRe.test(text)) return true;
    const q = text.toLowerCase();
    return paramWords(p).some((w) => new RegExp(`\\b${escapeRegExp(w)}\\b`).test(q));
  });
}

/** True when the message is a follow-up about the last result rather
 *  than an answer to the pending question: a what-if naming one of the
 *  last result's inputs, a why/how question, or a request for a
 *  different calculation. A what-if that names nothing in the last
 *  result ("What if d was 500?" while the beam result has no d) is
 *  NOT a follow-up — with no value to vary from, it is an answer for
 *  the open form, and the picker reads the number out of it. */
function isFollowupStyle(text: string, state: RouteTextState): boolean {
  if (!state.lastResultMethodKey) return false;
  if (WHAT_IF_RE.test(text) && namesLastResultParam(text, state.lastResultParams)) return true;
  if (EXPLAIN_LEAD_RE.test(text)) return true;
  if (namesOtherMethodToRun(text, state.methods, state.lastResultMethodKey)) return true;
  return false;
}

/** One input, four kinds of turn — the ChatThread.routeText decision.
 *  The order is the old order, with two insertions: while a question is
 *  pending, a message that is not an answer to it is diverted to the
 *  follow-up path and the question is abandoned, instead of being fed
 *  to the method-picker as an answer. And a QUOTED send is about the
 *  quoted turn, not an answer for the open form: with a quote attached,
 *  a message that is not a bare value goes to the follow-up path
 *  (anchored on the quoted/latest result) and abandons any pending
 *  question — "what about the links?" quoted to a result must not be
 *  swallowed as the answer for the form's next input. A bare value
 *  still answers: it is a number, presumably for the form. */
export function routeChatText(text: string, state: RouteTextState): ChatRoute {
  const pending = state.pendingParam;
  if (wantsNarration(text) && !pending) return { kind: "narration", abandonQuestion: false };
  if (state.standardsMode) return { kind: "standards", abandonQuestion: false };
  if (wantsStandards(text) && !pending && !state.lastResultMethodKey) {
    return { kind: "standards", abandonQuestion: false };
  }
  if (
    state.quoteAttached &&
    state.lastResultMethodKey &&
    !BARE_VALUE_RE.test(text)
  ) {
    return { kind: "followup", abandonQuestion: Boolean(pending) };
  }
  if (state.choiceOpen) return { kind: "choice", abandonQuestion: false };
  if (pending) {
    if (wantsNarration(text)) return { kind: "narration", abandonQuestion: true };
    if (wantsStandards(text) && !state.lastResultMethodKey) {
      return { kind: "standards", abandonQuestion: true };
    }
    if (isFollowupStyle(text, state)) return { kind: "followup", abandonQuestion: true };
    return { kind: "answer", param: pending, abandonQuestion: false };
  }
  if (
    state.openSessionMethodKey &&
    state.openSessionFirstMissing &&
    BARE_VALUE_RE.test(text)
  ) {
    return { kind: "answer", param: state.openSessionFirstMissing, abandonQuestion: false };
  }
  if (state.lastResultMethodKey) return { kind: "followup", abandonQuestion: false };
  return { kind: "problem", abandonQuestion: false };
}
