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
 *   4. A calculation request that cites its code is a calculation, not
 *      a standards question (live 2026-12-04 15:04: "Use the RC beam
 *      in flexure calculation (BS 8110)" was answered from the
 *      standards library although the router itself returned
 *      rc-beam-flexure 0.84): an action verb + a method phrase beats
 *      wantsStandards, unless the message asks what the standard
 *      says/requires ("Check what BS 8110 says about minimum steel"
 *      stays standards).
 *   5. With no result yet — only an open form — a message naming a
 *      different method than the session's is a topic change, not an
 *      answer for the pending question (live 2026-12-04 15:00:
 *      "retaining wall" and "now check this beam in shear" were both
 *      swallowed as the span answer and the thread stuck). A message
 *      carrying a number still answers.
 *
 *  6. A type choice open is not a trap (live 2026-12-04 18:30–18:35):
 *     while a choice is open, a message naming a different method, a
 *     question about the ranking, or a guidance question escapes the
 *     choice (fresh problem / local ranking answer / standards) instead
 *     of being concatenated onto the old problem. Only a genuine
 *     continuation re-classifies — see routeWhileChoiceOpen.
 *
 * The orchestrator's classifier decides the follow-up kind (explain /
 * what-if / new calculation) once the message reaches it; this module
 * only decides which door the message goes through. The phrase lists
 * mirror the orchestrator's followup.py (action verbs, explain-lead
 * pattern, method phrases) so the two tiers agree.
 */

export type RouteMethod = { key: string; name: string; keywords?: string[] };
export type RouteParam = { key: string; label: string };

/** One option of the open type choice, as the picker stored it — the
 *  ranking answer (explainRanking) is built from exactly these, so
 *  its positions always match what the user sees. */
export type ChoiceOptionInfo = {
  methodKey: string;
  name: string;
  recommended: boolean;
  reason: string;
  fits: string;
};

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
  /** The options of the open type choice, in display order (the
   *  picker sorts the recommended option first) — null when no choice
   *  is open, or when the caller does not know them. The "names a
   *  different method" escape can only fire when these are known. */
  choiceOptions: ChoiceOptionInfo[] | null;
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
  /** A local answer about the open choice (the ranking) or a
   *  dismissal of it — the text is composed here from the choice
   *  itself, never by a model. abandonChoice closes the choice in
   *  the session when the user rejected the list. */
  | { kind: "choice-note"; text: string; abandonQuestion: false; abandonChoice?: boolean }
  | { kind: "answer"; param: string; abandonQuestion: false }
  | { kind: "followup"; abandonQuestion: boolean }
  // "problem" usually keeps the question (false) — but the no-result
  // topic escape abandons it (true), so the old question is cleared
  // before the new calculation starts (ChatThread clears it for any
  // route with abandonQuestion true). abandonChoice closes the open
  // choice in the session when the message replaced the problem.
  | { kind: "problem"; abandonQuestion: boolean; abandonChoice?: boolean };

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
// the orchestrator's list, kept in step with it (followup.py's
// instruction verbs: "use", "open", "switch" were added there in the
// fix batch and were missing here, so "Use the RC beam in flexure
// calculation (BS 8110)" named no action verb and fell through to the
// standards route — live 2026-12-04 15:04).
const ACTION_VERBS = [
  "check", "design", "size", "run", "calculate", "verify",
  "analyse", "analyze", "solve", "work out", "carry out", "perform",
  "use", "open", "switch",
];

// A message that asks what a standard SAYS / requires / specifies —
// a question about the standard's content, not a request to run a
// calculation. "Check what BS 8110 says about minimum steel" cites a
// code AND carries the verb "check", so the calculation test alone
// would misroute it; the says-marker keeps genuine standards
// questions on the standards route.
const ASKS_STANDARD_CONTENT_RE =
  /\b(says?|requires?|specif(?:y|ies)|states?)\b/i;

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

/** True when the message names a method other than the current one
 *  by one of its phrases (keywords, or name words minus the current
 *  method's own name words). No action verb required — while a
 *  question is pending, ANY non-answer naming another method is a
 *  topic change ("retaining wall" has no verb, and was still swallowed
 *  as the span answer — live 2026-12-04 15:00). */
function namesMethodOtherThan(
  text: string,
  methods: RouteMethod[],
  currentMethodKey: string | null,
): boolean {
  const q = text.toLowerCase();
  const current = methods.find((m) => m.key === currentMethodKey);
  const currentWords = current ? nameWords(current.name) : new Set<string>();
  return methods.some((m) => {
    if (m.key === currentMethodKey) return false;
    return methodPhrases(m, currentWords).some(
      (p) => p && new RegExp(`\\b${escapeRegExp(p)}\\b`).test(q),
    );
  });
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
  return namesMethodOtherThan(text, methods, currentMethodKey);
}

/** True when the message asks for a calculation to be RUN naming any
 *  method (currentMethodKey null: every method counts, including the
 *  open session's own — a same-method request is still a calculation,
 *  never a standards question). A message that asks what a standard
 *  says/requires is NOT a calculation request even when it carries an
 *  action verb ("Check what BS 8110 says about minimum steel"). */
function asksCalculation(
  text: string,
  methods: RouteMethod[],
  currentMethodKey: string | null,
): boolean {
  if (ASKS_STANDARD_CONTENT_RE.test(text)) return false;
  return namesOtherMethodToRun(text, methods, currentMethodKey);
}

/** True when the message is a question ABOUT the stored result (a
 *  why/how question, or a what-if naming one of its inputs) — not a
 *  question about the standard itself. Such a message keeps its
 *  follow-up even when it cites a code ("Why is V_Rd 118 to BS
 *  8110?"), because the answer comes from the result on screen, not
 *  the standards library. */
function asksAboutResult(text: string, state: RouteTextState): boolean {
  if (!state.lastResultMethodKey) return false;
  if (EXPLAIN_LEAD_RE.test(text)) return true;
  if (WHAT_IF_RE.test(text) && namesLastResultParam(text, state.lastResultParams)) return true;
  return false;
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
 *  the open form, and the picker reads the number out of it. Needs a
 *  stored result: with no result yet the escape below handles the
 *  topic change instead (follow-up with no base silently does
 *  nothing — askAboutResult returns early — so it must never be the
 *  target there). */
function isFollowupStyle(text: string, state: RouteTextState): boolean {
  if (!state.lastResultMethodKey) return false;
  if (WHAT_IF_RE.test(text) && namesLastResultParam(text, state.lastResultParams)) return true;
  if (EXPLAIN_LEAD_RE.test(text)) return true;
  if (namesOtherMethodToRun(text, state.methods, state.lastResultMethodKey)) return true;
  return false;
}

/** True when the message is a NEW TOPIC while a question is pending
 *  and no result exists yet — it cannot be the answer the question
 *  asks for, so the thread must not swallow it as one (live
 *  2026-12-04 15:00: "retaining wall" and "now check this beam in
 *  shear" were both fed to the picker as the span answer and the
 *  thread stuck). The target is "problem": /pick-method routes a real
 *  topic to its wizard link, and a message it cannot route shows the
 *  choice UI — either way the thread does not stick, and the question
 *  is abandoned with it.
 *
 *  A message escapes when it names a different method than the
 *  session's ("now check this beam in shear") — or when it carries no
 *  digit at all ("retaining wall"): the pending question asks for a
 *  numeric value, so a digit-less message that is not a question
 *  cannot be its answer. The phrase list only covers the 16 photo
 *  methods, so a catalog method the list does not know (retaining
 *  wall is not a photo form) is caught by the shape alone. A digit
 *  ("the span is 6 m", "use 450 for d") still answers, and a pure
 *  why/how question with no action verb stays on the old path (the
 *  picker re-asks) — "How do I design a retaining wall?" carries the
 *  verb "design", so it escapes as the new calculation it is. */
function isNewTopicWhilePending(text: string, state: RouteTextState): boolean {
  if (state.lastResultMethodKey) return false;
  if (BARE_VALUE_RE.test(text)) return false;
  if (WHAT_IF_RE.test(text)) return false;
  if (
    EXPLAIN_LEAD_RE.test(text) &&
    !ACTION_VERBS.some((v) => new RegExp(`\\b${escapeRegExp(v)}\\b`).test(text.toLowerCase()))
  ) {
    return false;
  }
  if (namesMethodOtherThan(text, state.methods, state.openSessionMethodKey)) return true;
  return !/\d/.test(text);
}

/** The method keys the message names, by keyword or name word — no
 *  "current method" exclusion, unlike namesMethodOtherThan: this
 *  answers "which methods does this name", where the choice escape
 *  needs the full set. */
function matchedMethodKeys(text: string, methods: RouteMethod[]): string[] {
  const q = text.toLowerCase();
  return methods
    .filter((m) =>
      methodPhrases(m, new Set<string>()).some(
        (p) => p && new RegExp(`\\b${escapeRegExp(p)}\\b`).test(q),
      ),
    )
    .map((m) => m.key);
}

/** True when the message names a method the open choice does NOT
 *  offer. The option list must be known for this to fire — when it
 *  is not (an older caller), the message stays a re-classify, as
 *  before. */
function namesMethodOutsideChoice(
  text: string,
  methods: RouteMethod[],
  choiceOptions: ChoiceOptionInfo[] | null,
): boolean {
  if (!choiceOptions) return false;
  const optionKeys = new Set(choiceOptions.map((o) => o.methodKey));
  return matchedMethodKeys(text, methods).some((k) => !optionKeys.has(k));
}

/** A question, not a statement: a question lead, or a trailing "?".
 *  A bare value phrased as a question ("450 mm?") is not one — it is
 *  still a value for the open choice. */
const QUESTION_LEAD_RE =
  /^\s*(why|how|what|when|where|which|who|is|are|do|does|did|can|could|should|would|will)\b/i;

function isQuestionText(text: string): boolean {
  const t = text.trim();
  if (BARE_VALUE_RE.test(t.replace(/\?\s*$/, "").trim())) return false;
  return QUESTION_LEAD_RE.test(t) || /\?\s*$/.test(t);
}

// Words that mark a how-to-start question — guidance, not a
// calculation to run. "first" is deliberately NOT here: "What is the
// first step?" is guidance, but "why is beam first?" is a ranking
// question, and the two are told apart by the ranking check below.
const GUIDANCE_WORDS_RE =
  /\b(start|begin|beginning|guide|guidance|steps?|step[- ]by[- ]step|process|approach|go about|get started)\b/i;

/** True when the message asks how to start / go about something —
 *  "How do I start a full structural design?", "What is the first
 *  step in designing a beam?". Deliberately no method guard: a
 *  how-to-start question is guidance even when it names a method
 *  loosely ("How do I start a slab design?"), while a direct run
 *  request ("How do I design a beam in shear?", "How do I start the
 *  shear check?") carries an action verb and is caught by the
 *  calculation-request check first. */
function asksGuidance(text: string): boolean {
  return isQuestionText(text) && GUIDANCE_WORDS_RE.test(text);
}

const RANKING_WORDS_RE =
  /\b(recommend\w*|ranking|ranked|rank\b|first|top|best match|order|list\w*|choice|option|pick)\b/i;

/** True when the message names one of the open choice's options, by
 *  a word of its name ("shear" names "RC beam in shear"; "beam"
 *  names every beam option, so it never identifies just one). */
function optionNameMatches(text: string, option: ChoiceOptionInfo): boolean {
  const q = text.toLowerCase();
  return [...nameWords(option.name)].some(
    (w) => new RegExp(`\\b${escapeRegExp(w)}\\b`).test(q),
  );
}

/** True when the message asks about the ranking or which option to
 *  pick — "why is beam first?", "why did you recommend beam?",
 *  "which one should I pick?", "I asked about slab but your ranking
 *  is talking about beam first, why?". A question that names an
 *  option counts even without a ranking word ("which option is for a
 *  slab?"). */
function asksAboutChoice(text: string, choiceOptions: ChoiceOptionInfo[] | null): boolean {
  if (!choiceOptions || choiceOptions.length === 0) return false;
  if (!isQuestionText(text)) return false;
  return RANKING_WORDS_RE.test(text) || choiceOptions.some((o) => optionNameMatches(text, o));
}

const CHOICE_DISMISSAL_RE =
  /\bnone of (these|them|the options)\b|\bnot (any|either) of (these|them)\b|\bnone (of them )?(fit|fits|match|matches|work)\b|\bthese (don't|do not) fit\b/i;

/** True when the message rejects the offered list — "none of these". */
function isChoiceDismissal(text: string): boolean {
  return CHOICE_DISMISSAL_RE.test(text);
}

function stripTrailingPeriod(s: string): string {
  return s.trim().replace(/\.+$/, "");
}

function lowerFirst(s: string): string {
  return s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}

function ordinal(n: number): string {
  if (n === 1) return "1st";
  if (n === 2) return "2nd";
  if (n === 3) return "3rd";
  return `${n}th`;
}

/** The local answer to a ranking question, built only from the open
 *  choice — the top pick, the named option's position when exactly
 *  one option is named, and the order the list is in. No model call,
 *  no invented values: a position is stated only when the option
 *  really sits there, and the reason is the option's own reason (or
 *  the honest default when it has none). */
export function explainRanking(text: string, options: ChoiceOptionInfo[]): string {
  if (options.length === 0) {
    return "There's no list open right now — describe the calculation and I'll offer the closest matches.";
  }
  const top = options.find((o) => o.recommended) ?? options[0];
  const named = options.filter((o) => optionNameMatches(text, o));
  const parts: string[] = [];
  if (named.length === 1 && named[0] !== top) {
    const pos = options.indexOf(named[0]) + 1;
    const reason = named[0].reason
      ? ` — ${lowerFirst(stripTrailingPeriod(named[0].reason))}`
      : "";
    parts.push(`${named[0].name} is ${ordinal(pos)} in the list${reason}.`);
  }
  const topReason = top.reason
    ? lowerFirst(stripTrailingPeriod(top.reason))
    : "closest match to your description";
  parts.push(`${top.name} is at the top — ${topReason}.`);
  parts.push("The list is ranked best match first, so the last item isn't the recommendation.");
  parts.push("Tap any option to pick it, or describe a different calculation to start over.");
  return parts.join(" ");
}

/** The open choice's escape routes (live 2026-12-04 18:30–18:35):
 *  while a type choice was open, EVERY message was concatenated onto
 *  the old problem ("RC beam in bs 8110 — Slab" → beam first), so the
 *  user could not change topic, ask about the ranking, or ask for
 *  guidance until he tapped an option. The choice branch must never
 *  fire before these escapes — in this order:
 *
 *  1. Dismissal ("none of these") — the list is rejected; say so
 *     locally and close the choice, so the next message starts fresh.
 *  2. A request to RUN a calculation (action verb + a method) — a
 *     fresh problem, replacing the old one, never concatenated. It
 *     runs before the ranking check because a run request can name
 *     an option ("How do I design a beam in shear?") without being
 *     a question about the ranking.
 *  3. Guidance ("How do I start a full structural design?", "What
 *     is the first step in designing a beam?") — the standards path.
 *     It runs before the ranking check because "What is the first
 *     step?" carries "first" but is guidance, not a ranking question.
 *  4. A question about the ranking / which option — answered locally
 *     from the choice itself (explainRanking), never re-classified:
 *     the choice holds the only true ranking, and no other tier
 *     knows it.
 *  5. A follow-up about a stored result — the choice and a result
 *     rarely coexist (a solve closes the picker), but when they do
 *     the result question keeps its follow-up.
 *  6. A message naming a method the choice does NOT offer ("Slab"
 *     while the beam choice is open) — a fresh problem.
 *  7. Any other question — the standards path: a question is not a
 *     refinement of the choice.
 *  8. A digit-less statement naming no method at all ("foundation")
 *     — a new topic in plain words. A catalog method the 16-list
 *     does not know is caught here by shape ("retaining wall" is
 *     caught earlier, by the "wall" keyword). A refinement carrying
 *     a number ("the span is 6 m") never reaches this far.
 *
 *  Anything else is a genuine continuation of the open choice — a
 *  factor value, a support condition, a bare value — and keeps the
 *  old re-classify behaviour (concatenate and re-read). */
function routeWhileChoiceOpen(text: string, state: RouteTextState): ChatRoute {
  if (isChoiceDismissal(text)) {
    return {
      kind: "choice-note",
      text: "No problem — describe the calculation in your own words and I'll offer new matches. You can still tap any option above.",
      abandonQuestion: false,
      abandonChoice: true,
    };
  }
  if (namesOtherMethodToRun(text, state.methods, null)) {
    return { kind: "problem", abandonQuestion: false, abandonChoice: true };
  }
  if (asksGuidance(text)) {
    return { kind: "standards", abandonQuestion: false };
  }
  if (asksAboutChoice(text, state.choiceOptions)) {
    return {
      kind: "choice-note",
      text: explainRanking(text, state.choiceOptions ?? []),
      abandonQuestion: false,
    };
  }
  if (state.lastResultMethodKey && isFollowupStyle(text, state)) {
    return { kind: "followup", abandonQuestion: false };
  }
  if (namesMethodOutsideChoice(text, state.methods, state.choiceOptions)) {
    return { kind: "problem", abandonQuestion: false, abandonChoice: true };
  }
  if (isQuestionText(text)) {
    return { kind: "standards", abandonQuestion: false };
  }
  if (
    !/\d/.test(text) &&
    !BARE_VALUE_RE.test(text) &&
    matchedMethodKeys(text, state.methods).length === 0
  ) {
    return { kind: "problem", abandonQuestion: false, abandonChoice: true };
  }
  return { kind: "choice", abandonQuestion: false };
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
  // A calculation request that cites its code ("Use the RC beam in
  // flexure calculation (BS 8110)") is a calculation, not a standards
  // question — the standards route must not hijack it (live
  // 2026-12-04 15:04: the router itself returned rc-beam-flexure 0.84
  // for this text, but the chat answered from the standards library).
  // And a question ABOUT the stored result keeps its follow-up even
  // when it cites a code ("Why is V_Rd 118 to BS 8110?") — only a
  // genuine question about the standard itself takes this route.
  if (wantsStandards(text) && !pending && !asksCalculation(text, state.methods, null) && !asksAboutResult(text, state)) {
    return { kind: "standards", abandonQuestion: false };
  }
  if (
    state.quoteAttached &&
    state.lastResultMethodKey &&
    !BARE_VALUE_RE.test(text)
  ) {
    return { kind: "followup", abandonQuestion: Boolean(pending) };
  }
  if (state.choiceOpen) return routeWhileChoiceOpen(text, state);
  if (pending) {
    if (wantsNarration(text)) return { kind: "narration", abandonQuestion: true };
    // Same hijack guard as above, measured against the open session:
    // a calculation request while a question is pending abandons the
    // question (via isFollowupStyle below), it never becomes a
    // standards answer.
    if (wantsStandards(text) && !state.lastResultMethodKey && !asksCalculation(text, state.methods, null)) {
      return { kind: "standards", abandonQuestion: true };
    }
    // No result yet: a new topic is a new problem, not an answer for
    // the pending question — and never a follow-up, which with no base
    // result silently does nothing (askAboutResult returns early).
    if (!state.lastResultMethodKey && isNewTopicWhilePending(text, state)) {
      return { kind: "problem", abandonQuestion: true };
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
