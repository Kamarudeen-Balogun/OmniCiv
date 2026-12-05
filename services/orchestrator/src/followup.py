"""Conversational follow-ups on a saved analysis.

The user asks a plain-words question about a result they already have
("why is the moment so high?", "what if the span were 8 m?"). The
orchestrator answers in exactly one of five ways:

  * explain — a why/how/what-does-this-mean question about the STORED
    result: narrate from the stored trace only (same guard as the
    /orchestrate narrate mode).
  * whatif — the question proposes changing ONE varyable input: the change
    is validated in code (the key must be varyable, the value a finite
    number, different from the current value), the ENGINE re-runs the
    modified inputs, and the answer narrates the baseline-vs-variant
    comparison. The draft is checked against the UNION of both runs'
    numbers.
  * simplify — the question asks for the answer in simpler terms, a short
    summary, or the plain-words version: a deterministic short summary
    built from the stored result only (plain-words meaning + headline
    numbers, no worked steps, no new computation, no LLM draft).
  * new_calculation — the question asks for a DIFFERENT calculation than
    the stored result (e.g. "check the same beam in shear" after a beam
    analysis): the classifier returns the key of the calculation asked
    for, from the list the caller supplied. The key is validated in code
    (in the list, and different from the stored result's own method);
    anything unusable is declined, never guessed. The endpoint returns
    the routing only — no engine call, no numbers invented — and the
    caller opens the picked calculation with the stored inputs carried
    over.
  * declined — the question needs a different method, a value the engine
    cannot vary, a cost, an opinion, or data the result does not have:
    say so plainly with the reason, and never guess.

The orchestrator never computes, never answers from memory, and never
invents a number. A question the engine cannot answer is declined.
"""
from __future__ import annotations

import math
import re

from pydantic import BaseModel

from . import structured

CLASSIFY_PROMPT = (
    "You help a user ask follow-up questions about an engineering result "
    "already computed by a deterministic engine. You are a classifier, not "
    "a calculator.\n\n"
    "RULES — never break these:\n"
    "1. Classify the question as exactly one of: \"explain\" (why, how, or "
    "what does this mean, about the stored result), \"whatif\" (proposes "
    "changing ONE input to a new value), \"simplify\" (asks for the answer "
    "in simpler terms, a short summary, or the plain-words version of "
    "what was already computed — no new numbers, no new calculation), "
    "\"new_calculation\" (asks for a DIFFERENT calculation than the stored "
    "result — only when the user message lists other calculations to "
    "switch to; return the key of the calculation asked for), or "
    "\"declined\" (anything else).\n"
    "2. A \"whatif\" names exactly ONE input from the varyable list and a "
    "single new number for it. If the question changes two inputs, asks "
    "for a cost, or needs data the result does not have, it is "
    "\"declined\". Asking about a different calculation is "
    "\"new_calculation\" when the user message lists other calculations, "
    "and \"declined\" when it does not.\n"
    "3. Never invent a value. If the new value is not stated as a number, "
    "the question is \"declined\" — do not guess it.\n"
    "4. Answer with JSON only — no prose outside the JSON object.\n"
    "5. A \"new_calculation\" returns the key of the calculation asked "
    "for, from the list in the user message — never guess which one. If "
    "the question asks for a different calculation but does not say "
    "which one clearly enough to pick one key, it is \"declined\". The "
    "key must differ from the stored result's own method.\n"
    "6. A quantity the stored result already reports is NOT the design "
    "check for it: \"check the same beam in shear\" asks for the shear "
    "DESIGN (links/stirrups), a different calculation, even though the "
    "result already reports a shear force — and \"design the beam\" asks "
    "for the flexure design even though the result already reports a "
    "moment. A reported force is not the design resistance for it.\n"
    "7. When a \"Decided in this thread\" block is present below, it states "
    "what the thread already decided (method, code, choices). Do not switch "
    "methods on the strength of the conversation — a follow-up about the "
    "decided result is explain or whatif, not new_calculation — unless the "
    "question explicitly asks for a different calculation."
)


# A simplify/summarise request, recognised in code before the classifier
# is even called — the answer is a deterministic short summary, so the
# classification must not depend on a model's wording. Word-boundary
# match, so "simply" in another sense does not trip it.
_SIMPLIFY_RE = re.compile(
    r"\b(simpler|simple terms|simplify|explained simply|in simple words"
    r"|summarise|summarize|summary|in short|short version|plain words"
    r"|plain english|plain language|explain simply|briefly|layman'?s? terms"
    r"|dumb it down|eli5)\b",
    re.IGNORECASE,
)


def is_simplify_request(question: str) -> bool:
    """True when the question asks for a simpler/shorter version of the
    answer already given — not a new explanation, not a what-if."""
    return bool(_SIMPLIFY_RE.search(question or ""))


# Action words that ask for a calculation to be RUN, not explained:
# "check the beam in shear", "design the footing", "size the links".
# Deliberately narrow — "do" and "get" are questions as often as
# requests, so they fall through to the model. "use", "open" and
# "switch" ARE instruction verbs here: "Use the RC beam in flexure
# calculation" is an explicit module instruction, not a question about
# the stored result (live 2026-12-04: that exact wording has no verb
# above, so the code-first switch never ran and the model routed it to
# steel beam — twice).
_ACTION_VERBS = (
    "check", "design", "size", "run", "calculate", "verify",
    "analyse", "analyze", "solve", "work out", "carry out", "perform",
    "use", "open", "switch",
)

# A question asking ABOUT the stored result ("why is the shear 60 kN?")
# is never a method switch, even when it names a quantity another
# calculation would compute. The pre-check below skips these entirely
# for the method switch; classify() decides them in code (see the
# code-first explain rule there) so the model can never route a
# why/how question to new_calculation by reading a symbol ("V_Rd") as
# the shear method.
_EXPLAIN_LEAD_RE = re.compile(
    r"^\s*(why|how)\b|\bwhat does\b.{0,40}\bmean\b|\bexplain (why|how)\b|\bwhat makes\b",
    re.IGNORECASE,
)

_GENERIC_NAME_WORDS = {"the", "and", "for", "of", "a", "an", "rc", "ec2", "aci"}


def _name_words(name: str) -> set[str]:
    """Lowercase words of a method name, minus generics."""
    return {
        w for w in re.split(r"[^a-z0-9]+", (name or "").lower())
        if len(w) >= 3 and w not in _GENERIC_NAME_WORDS
    }


def _method_phrases(method: dict, methods: list[dict], current_method_key: str | None) -> list[str]:
    """Phrases that name this method and no other: the caller's keywords
    when supplied, else the distinctive words of its name (its name
    words minus the stored result's own method's name words).

    A phrase that also appears in ANOTHER method's name names no method
    at all — it is a family word, not a distinguishing one. The steel
    beam has no family keywords, so the web tier sends its name words
    (["steel", "beam"]) as its keywords, and "beam" sits in four method
    names: "check this beam in flexure" matched steel through it as
    well as flexure through "flexure", so the switch declined on two
    matches and the model picked steel (live 2026-12-04, twice).
    Dropping shared phrases keeps the code-first switch exact: a bare
    "beam" never names the steel beam, and "steel" still does.
    """
    current = next(
        (m for m in methods if isinstance(m, dict) and m.get("key") == current_method_key),
        None,
    )
    current_words = _name_words((current or {}).get("name") or "") if current else set()
    other_names = [
        (m.get("name") or "")
        for m in methods
        if isinstance(m, dict) and m is not method
    ]

    def discriminates(phrase: str) -> bool:
        return not any(
            re.search(rf"\b{re.escape(phrase)}\b", name.lower()) for name in other_names
        )

    keywords = method.get("keywords")
    if isinstance(keywords, list):
        phrases = [k.strip().lower() for k in keywords if isinstance(k, str) and k.strip()]
        if phrases:
            return [p for p in phrases if discriminates(p)]
    return sorted(
        w for w in _name_words(method.get("name") or "") - current_words if discriminates(w)
    )


def _detect_new_calculation(
    question: str, methods: list[dict], current_method_key: str | None
) -> str | None:
    """Code-first method switch. Returns the method key, or None.

    Fires only when the question both asks for a calculation to be run
    (an action verb) and names exactly one other calculation by its own
    words. A why/how question never fires; two methods matching never
    fires — both fall through to the model classifier below. This exists
    because the model, left to itself, reads "check the same beam in
    shear" as asking about the shear force the result already reports
    (live failure 2026-12-04: three identical probes of the deployed
    service all classified the exact Q4 question "explain"). The
    routing decision for an explicit switch is deterministic and must
    not depend on a model's wording.
    """
    q = (question or "").lower()
    if _EXPLAIN_LEAD_RE.search(q):
        return None
    if not any(re.search(rf"\b{re.escape(v)}\b", q) for v in _ACTION_VERBS):
        return None
    matched: list[str] = []
    for m in methods:
        if not isinstance(m, dict):
            continue
        key = m.get("key")
        if not isinstance(key, str) or key == current_method_key:
            continue
        phrases = _method_phrases(m, methods, current_method_key)
        if any(p and re.search(rf"\b{re.escape(p)}\b", q) for p in phrases):
            matched.append(key)
    if len(matched) == 1:
        return matched[0]
    return None


def _names_other_method_to_run(
    question: str, methods: list[dict], current_method_key: str | None
) -> bool:
    """True when the question asks for another calculation to be RUN:
    an action verb plus a phrase naming some other method.

    This is the guard for the code-first explain rule below: a why/how
    phrasing that also asks to run a different check ("How do I design
    a beam in shear?") is not a plain why-question, so the model still
    decides it. A plain why-question ("Why is V_Rd what it is?") has
    no action verb, so it never trips this — even when it names a
    quantity another calculation would compute.
    """
    q = (question or "").lower()
    if not any(re.search(rf"\b{re.escape(v)}\b", q) for v in _ACTION_VERBS):
        return False
    for m in methods:
        if not isinstance(m, dict):
            continue
        key = m.get("key")
        if not isinstance(key, str) or key == current_method_key:
            continue
        phrases = _method_phrases(m, methods, current_method_key)
        if any(p and re.search(rf"\b{re.escape(p)}\b", q) for p in phrases):
            return True
    return False


def _about_stored_result(question: str, headline: list[str], varyable: list[dict]) -> bool:
    """True when the question names a quantity of the stored result: a
    subscripted symbol (V_Rd, M_max) or a word of a headline / varyable
    label ("moment", "deflection", "span").

    A why/how question that names nothing in the result ("How many
    links do I need?") is not demonstrably about it, so the model
    still decides that one — the code-first explain rule only claims
    questions that are visibly about a value already on screen.
    """
    if _SUBSCRIPT_SYMBOL_RE.search(question or ""):
        return True
    words: set[str] = set()
    for h in headline or []:
        words |= {w for w in re.split(r"[^a-z0-9]+", h.lower()) if len(w) >= 3}
    for v in varyable or []:
        label = v.get("label") if isinstance(v, dict) else None
        if isinstance(label, str):
            words |= {w for w in re.split(r"[^a-z0-9]+", label.lower()) if len(w) >= 3}
    q = (question or "").lower()
    return any(re.search(rf"\b{re.escape(w)}\b", q) for w in words)


# Subscripted engineering quantities: V_Rd, M_Ed, A_sw, f_cu, V_max, R_A.
_SUBSCRIPT_SYMBOL_RE = re.compile(r"\b([A-Za-z]{1,3})_([A-Za-z][A-Za-z0-9]{0,3})\b")

# What to offer when a question names a quantity no calculation has
# produced: the check that would produce it, as (noun, ask-phrase).
# Keyed by the symbol with separators stripped, lowercase.
_SYMBOL_CHECKS: dict[str, tuple[str, str]] = {
    "vrd": ("shear design", "check the beam in shear"),
    "ved": ("shear design", "check the beam in shear"),
    "asw": ("shear design", "check the beam in shear"),
    "mrd": ("flexure design", "design the beam in flexure"),
    "med": ("flexure design", "design the beam in flexure"),
    "as": ("flexure design", "design the beam in flexure"),
}


def _normalise_symbol(token: str) -> str:
    return re.sub(r"[^a-z0-9]", "", token.lower())


def uncomputed_symbols(question: str, baseline: dict) -> list[str]:
    """Subscripted quantities the question names that the stored result
    never produced — V_Rd on a beam analysis that only computed V_max.

    The explain path must never assert a value for one of these. The
    number guard cannot catch the invention, because the invented value
    is usually borrowed from a different quantity the result DID
    produce (live failure 2026-12-04: "V_Rd = 60 kN", equating design
    shear resistance with the beam's max shear force — 60 is in the
    trace, so the guard passed it). A symbol counts as produced when it
    appears, word-bounded, in the result's symbols, labels, assumptions,
    worked steps or checks.
    """
    found: list[str] = []
    for m in _SUBSCRIPT_SYMBOL_RE.finditer(question or ""):
        token = m.group(0)
        if token not in found:
            found.append(token)
    if not found:
        return []
    texts: list[str] = []
    for r in baseline.get("results", []) or []:
        if isinstance(r, dict):
            texts += [str(r.get("symbol") or ""), str(r.get("key") or ""), str(r.get("label") or "")]
    for inp in baseline.get("inputs", []) or []:
        if isinstance(inp, dict):
            texts.append(str(inp.get("label") or ""))
    for a in baseline.get("assumptions", []) or []:
        texts.append(str(a))
    for s in baseline.get("steps", []) or []:
        if isinstance(s, dict):
            texts += [
                str(s.get("label") or ""),
                str(s.get("expression") or ""),
                str(s.get("substituted") or ""),
            ]
    for c in baseline.get("checks", []) or []:
        if isinstance(c, dict):
            texts += [str(c.get("name") or ""), str(c.get("detail") or "")]
    out: list[str] = []
    for token in found:
        pattern = re.compile(rf"\b{re.escape(token)}\b", re.IGNORECASE)
        if not any(pattern.search(t) for t in texts):
            out.append(token)
    return out


def check_for_symbol(symbol: str) -> tuple[str, str] | None:
    """The check that would produce this symbol, or None when unknown."""
    return _SYMBOL_CHECKS.get(_normalise_symbol(symbol))


def _fmt_num(value: float) -> str:
    return f"{value:g}"


def _display_symbol(symbol: str) -> str:
    """A symbol as the chat shows it: the engine returns LaTeX braces
    ("V_{Rd}"), the chat renders plain text, so the braces come off."""
    return (symbol or "").replace("{", "").replace("}", "")


def _find_composition(target_value: float, rows: list[dict], target: dict) -> tuple[dict, dict] | None:
    """Two other numeric rows that sum to the target, within the
    guard's own tolerance — the composition, verified, not asserted."""
    others = [r for r in rows if r is not target]
    for i, a in enumerate(others):
        for b in others[i + 1 :]:
            total = float(a["value"]) + float(b["value"])
            if abs(total - target_value) <= max(abs(target_value) * 0.01, 0.01):
                return (a, b)
    return None


def explain_from_trace(question: str, baseline: dict, quoted_result: bool = False) -> str | None:
    """A why/how answer built in code from the stored trace — no LLM.

    When the question asks why a COMPUTED headline value is what it is,
    and the stored result's other headline values compose it (two of
    them sum to it), the explanation is the composition itself, quoted
    from the engine's own numbers: the value, its parts, the worked
    step behind each part, and the check that uses it. Nothing is
    re-derived: the sum is verified in code before it is stated, and
    every number comes from a result row, a step, or a check detail of
    this run.

    `quoted_result` is True when the question was sent with a quote on
    a result turn (or on a what-if variation of one): the question's
    "this" is the pinned result, so when it names no symbol at all
    ("why is this what it is") the target is the first headline row
    that HAS a verified composition, in result order — for the live
    shear result that is V_Rd (V_c + V_s), not the first row A_sw/s,
    which no two values compose. Without the pin, a symbol-less
    question still returns None — "this" could be anything in the
    thread, so no value is guessed.

    Returns None when the question names no computed symbol (and no
    quote pins it), or when no two headline values compose the asked
    one — the caller then falls through to the LLM narration (guarded,
    with the citation carve-out). This exists because the LLM, left to
    itself, re-derives the numbers instead of quoting them (live
    failure 2026-12-04: "Why is V_Rd what it is?" got a draft computing
    V_s as 47.36 — A_sw/s × f_yv × d without the 0.95 factor — and V_Rd
    as 121.14, so the guard rejected it and the user got the generic
    template with no breakdown at all).
    """
    tokens: list[str] = []
    for m in _SUBSCRIPT_SYMBOL_RE.finditer(question or ""):
        if m.group(0) not in tokens:
            tokens.append(m.group(0))
    # Every numeric result row is a candidate value — the engine marks
    # the parts of a composition "intermediate" (live shear: V_c and V_s
    # are intermediate, only V_Rd is "result"), and the composition is
    # exactly those parts. The TARGET is a headline row when one matches
    # (the value on screen the question asks about); any numeric row
    # matches as a fallback.
    rows = [
        r for r in baseline.get("results", []) or []
        if isinstance(r, dict) and isinstance(r.get("value"), (int, float))
    ]
    headline = [r for r in rows if r.get("classification") == "result"]
    target = None
    pair = None
    if tokens:
        for token in tokens:
            norm = _normalise_symbol(token)
            for r in headline or rows:
                if _normalise_symbol(str(r.get("symbol") or "")) == norm or (
                    _normalise_symbol(str(r.get("key") or "")) == norm
                ):
                    target = r
                    break
            if target is not None:
                break
        if target is None:
            return None
        pair = _find_composition(float(target["value"]), rows, target)
        if pair is None:
            return None
    elif quoted_result:
        # No symbol named, but the quote pins the result: the value the
        # question asks about is the first headline row with a verified
        # composition, in result order. A row no two values compose
        # (A_sw/s on the live shear result) is skipped, not explained
        # with invented parts.
        for r in headline:
            found = _find_composition(float(r["value"]), rows, r)
            if found is not None:
                target, pair = r, found
                break
        if target is None:
            return None
    else:
        return None
    target_value = float(target["value"])
    target_unit = target.get("unit") or ""
    symbol = _display_symbol(str(target.get("symbol") or target.get("key") or ""))
    # The live engine rows carry no human label (labels live in the
    # web's RESULT_META) — when there is none, say nothing rather than
    # "the v_rd": the symbol alone is the name.
    raw_label = str(target.get("label") or "")
    label = raw_label if raw_label and raw_label != symbol else ""
    parts: list[str] = []
    for r in pair:
        sym = _display_symbol(str(r.get("symbol") or r.get("key") or ""))
        lab = str(r.get("label") or "")
        # Same rule: no label means just the symbol, never "V_c V_c".
        parts.append(
            f"{lab} {sym} = {_fmt_num(float(r['value']))} {r.get('unit') or ''}".strip()
            if lab and lab != sym
            else f"{sym} = {_fmt_num(float(r['value']))} {r.get('unit') or ''}".strip()
        )
    lines = [
        f"{symbol} is {_fmt_num(target_value)}{(' ' + target_unit) if target_unit else ''}"
        + (f" — the {label.lower()}." if label else ".")
        + f" It is made up of {parts[0]} and {parts[1]}: "
        f"{_fmt_num(float(pair[0]['value']))} + {_fmt_num(float(pair[1]['value']))} "
        f"= {_fmt_num(target_value)}."
    ]
    # The worked step behind each part, quoted verbatim from the trace:
    # a step whose substituted formula names the part's symbol, or whose
    # value is the part's value. A part with no step in the trace is
    # stated from its result row only — never with an invented formula.
    steps = [s for s in baseline.get("steps", []) or [] if isinstance(s, dict)]
    for r in pair:
        # Search with the display symbol (braces off): the trace's
        # substituted formulas spell it "V_c", the result row "V_{c}".
        sym = _display_symbol(str(r.get("symbol") or r.get("key") or ""))
        step = None
        for s in steps:
            sub = str(s.get("substituted") or "")
            if sym and re.search(rf"\b{re.escape(sym)}\b", sub):
                step = s
                break
        if step is None:
            for s in steps:
                v = s.get("value")
                if isinstance(v, (int, float)) and abs(float(v) - float(r["value"])) <= max(
                    abs(float(r["value"])) * 0.01, 0.01
                ):
                    step = s
                    break
        if step is not None:
            sub = str(step.get("substituted") or step.get("expression") or "")
            citation = step.get("citation") or ""
            # The substituted formula already carries its numbers — quote
            # it verbatim and stop there. Appending the step's own value
            # would read as a false equation when the step's value is an
            # intermediate (v_c = 0.6558) and the substituted line already
            # ends with the part's value (→ V_c = 73.78 kN).
            line = f"How {sym} is worked out — {step.get('label') or sym}: {sub}"
            if citation:
                line += f" [{citation}]"
            lines.append(line + ".")
    # The check that uses the asked value, stated as the engine states
    # it. The symbol may live in the check's name ("V_Ed ≤ V_Rd") or in
    # its detail ("designed V_Rd = 118.78 kN ≥ demand V_Ed = 80 kN") —
    # engine check names are snake_case keys, so they read with spaces.
    for c in baseline.get("checks", []) or []:
        if not isinstance(c, dict):
            continue
        name = str(c.get("name") or "")
        detail = str(c.get("detail") or "")
        if symbol and (
            re.search(rf"\b{re.escape(symbol)}\b", name)
            or re.search(rf"\b{re.escape(symbol)}\b", detail)
        ):
            verdict = "passes" if c.get("passed") else "does not pass"
            # Engine check names are snake_case keys ("resists_design_
            # shear") — those read with spaces. A name that already reads
            # ("V_Ed ≤ V_Rd") is left alone.
            shown = name.replace("_", " ") if " " not in name and "_" in name else name
            line = f"The check {shown} {verdict}" + (f": {detail}" if detail else "")
            lines.append(line if line.endswith(".") else line + ".")
            break
    return "\n\n".join(lines)


class FollowUpFailed(Exception):
    """No provider could answer, or the reply was unusable."""


# A question asking about the thread's own variation history — "what was
# the first variation I asked about?", "what did I change?", "list the
# variations" — recognised in code before the classifier is consulted.
# The answer is built deterministically from the structured record, so
# it can never invent a value and never depends on a model's wording:
# the record is the only source, and the first variation is the first
# entry in it. A what-if ("what if the steel were 1600?") never matches
# — it proposes a change, it does not ask about one already tried.
_RECALL_FIRST_RE = re.compile(
    r"\bfirst\s+(variation|change)\b"
    r"|\bwhat\s+did\s+i\s+change\s+first\b"
    r"|\bfirst\s+(thing|input)\s+(i|you|we)\s+changed\b",
    re.IGNORECASE,
)
_RECALL_LAST_RE = re.compile(
    r"\b(last|latest|most\s+recent)\s+(variation|change)\b",
    re.IGNORECASE,
)
_RECALL_ORDINAL_RE = re.compile(
    r"\b(second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth"
    r"|\d+(?:st|nd|rd|th))\s+(variation|change)\b",
    re.IGNORECASE,
)
_RECALL_LIST_RE = re.compile(
    r"\b(list|show|tell\s+me)\b.{0,30}\b(variations|changes)\b"
    r"|\bwhat\s+(variations|changes)\s+did\s+(i|you|we)\b"
    r"|\bwhat\s+did\s+i\s+change\b"
    r"|\bwhat\s+(have\s+i|did\s+i)\s+(changed|varied)\b"
    r"|\bwhat\s+changes\s+did\s+i\s+(make|try)\b",
    re.IGNORECASE,
)
_ORDINALS = {
    "first": 1, "second": 2, "third": 3, "fourth": 4, "fifth": 5,
    "sixth": 6, "seventh": 7, "eighth": 8, "ninth": 9, "tenth": 10,
}


def _variation_sentence(
    variation: dict, index: int, total: int, prefix: bool = True, word: str | None = None
) -> str:
    """One recorded variation as a plain sentence, quoting the record
    only: what changed, old → new, and the headline numbers after the
    change when the record has them. `prefix` names the variation's
    place in the trail ("The first variation …"); a numbered list
    passes False, since the number already says it. `word` overrides
    the place name — the "latest variation" question is answered as
    the latest, even when it is also the third."""
    label = variation.get("label") or variation.get("changedKey") or "an input"
    old = variation.get("oldValue")
    new = variation.get("newValue")
    if word is None:
        if index == 1:
            word = "first"
        elif index == 2:
            word = "second"
        elif index == 3:
            word = "third"
        elif index == total:
            word = "latest"
        else:
            word = f"{index}th"
    sentence = (
        (f"The {word} variation in this thread was " if prefix else "")
        + f"{label}, from {old:g} to {new:g}."
    )
    after: list[str] = []
    for h in variation.get("headline") or []:
        if not isinstance(h, dict):
            continue
        value = h.get("value")
        if not isinstance(value, (int, float)):
            continue
        key = h.get("key") or ""
        unit = h.get("unit") or ""
        after.append(f"{key} {value:g}{(' ' + unit) if unit else ''}".strip())
    if after:
        sentence += f" After that change, {', '.join(after)}."
    return sentence


def recall_variations(question: str, thread_memory: dict | None) -> str | None:
    """Answer a question about the thread's variation history from the
    structured record — no model call. Returns the answer, or None when
    the question is not a recall question (or there is no record to
    answer from, so the normal follow-up path decides instead).

    "First / last / second … variation" names one entry; "what did I
    change" and "list the variations" name the whole trail in order.
    When the record holds no variation, the answer says so plainly —
    a failed what-if attempt is not recorded, so it cannot be recalled
    from the record; only a variation the engine actually ran is."""
    if not isinstance(thread_memory, dict):
        return None
    q = question or ""
    variations = [v for v in thread_memory.get("variations") or [] if isinstance(v, dict)]
    if _RECALL_FIRST_RE.search(q) or _RECALL_LIST_RE.search(q) or _RECALL_LAST_RE.search(q) \
            or _RECALL_ORDINAL_RE.search(q):
        if not variations:
            return (
                "No variation has been recorded in this thread yet — the "
                "result on screen is the original run."
            )
        if _RECALL_LIST_RE.search(q) and not _RECALL_FIRST_RE.search(q) \
                and not _RECALL_LAST_RE.search(q) and not _RECALL_ORDINAL_RE.search(q):
            lines = [
                f"{i + 1}. {_variation_sentence(v, i + 1, len(variations), prefix=False)}"
                for i, v in enumerate(variations)
            ]
            word = "variation" if len(variations) == 1 else "variations"
            return (
                f"{len(variations)} {word} were tried in this thread, in order:\n"
                + "\n".join(lines)
            )
        if _RECALL_LAST_RE.search(q):
            return _variation_sentence(
                variations[-1], len(variations), len(variations), word="latest"
            )
        ordinal_match = _RECALL_ORDINAL_RE.search(q)
        if ordinal_match:
            token = ordinal_match.group(1).lower()
            number = _ORDINALS.get(token)
            if number is None:
                number = int(re.sub(r"(st|nd|rd|th)$", "", token))
            if number > len(variations):
                word = "variation" if len(variations) == 1 else "variations"
                return (
                    f"Only {len(variations)} {word} have been tried in this "
                    f"thread, so there is no {token} one."
                )
            return _variation_sentence(variations[number - 1], number, len(variations))
        return _variation_sentence(variations[0], 1, len(variations))
    return None


class FollowUpClassifyOutput(BaseModel):
    """The follow-up classifier's JSON, validated before anything trusts
    it — same mechanism as pick.py (see structured.py): a reply that is
    not JSON, or that fails this shape, is retried once with the
    validation error. The kind / methodKey / change rules below still run
    in code; the schema only proves the shape."""

    kind: str
    change: dict | None = None
    methodKey: str | None = None
    reason: str = ""


def classify(
    question: str,
    headline: list[str],
    varyable: list[dict],
    methods: list[dict] | None = None,
    current_method_key: str | None = None,
    quoted_context: str | None = None,
    quoted_result: bool = False,
    thread_memory: dict | None = None,
) -> tuple[dict, dict]:
    """Classify a follow-up question. Returns (response, picked_by).

    A simplify request is recognised in code (no model call): the answer
    is a deterministic short summary of the stored result, so the kind
    must not depend on a model's wording. The classifier prompt also
    knows "simplify" for phrasings the regex misses. A why/how question
    about a quantity of the stored result is likewise decided in code
    (explain, no model call) — the model must never be able to route it
    to a new calculation by reading a symbol as a method name.

    `methods` is a slim list the caller supplies of other calculations
    the question may switch to — {key, name, blurb} each, no parameters.
    With a list, a question asking for a different calculation is kind
    "new_calculation" with the matching key; without one, that option
    does not exist and such a question is declined exactly as before.
    `current_method_key` is the stored result's own method key: a
    "new_calculation" naming it is declined in code, never trusted from
    the model alone.

    `quoted_context` is the text of a message the user quoted with the
    question (a plain message, or a follow-up answer — a result quote
    needs none, the result itself is the context). It reaches ONLY the
    model's user text, as a labelled section: the code-first rules
    above (explain lead, method switch) run on the question alone, so
    a quoted "check the beam in shear" can never trip the switch by
    itself — the model still sees it, so it knows what "this" and
    "that" in the question refer to.

    `quoted_result` is True when the question was sent with a quote on
    a RESULT turn (or on a what-if variation of one): the question is
    demonstrably about the pinned result even when its own words name
    nothing in it — "why is this what it is" means "why is this
    result's value what it is". A why/how lead then claims explain in
    code, exactly as a question naming the symbol would; the
    other-method guard still applies, so "how do I design a beam in
    shear?" with a quote still falls through to the model. Without the
    pin, a why/how question naming nothing stays the model's to decide
    — "this" could be anything in the thread.
    """
    if is_simplify_request(question):
        return (
            {
                "kind": "simplify",
                "change": None,
                "methodKey": None,
                "reason": "A shorter, simpler version of the answer already given.",
            },
            {"provider": "code", "model": None},
        )
    methods = [m for m in (methods or []) if isinstance(m, dict) and isinstance(m.get("key"), str)]
    method_keys = {m["key"] for m in methods}
    # Code-first explain, before the model is consulted: a why/how
    # question about a quantity of the stored result is an explanation,
    # decided here — never by the model. The model, left to itself,
    # can read "V_Rd" as the shear method and route a why-question to
    # new_calculation (or decline it as "say which check you want" when
    # the key equals the stored result's own method). With the quantity
    # computed, main.py's explain branch narrates it from the trace;
    # with it uncomputed, the same branch declines plainly with the
    # offer of the check that would produce it. The only exception is
    # a why/how phrasing that also asks to run a different check
    # ("How do I design a beam in shear?") — that still goes to the
    # model. (The live why-real failure, 2026-12-04, was not this
    # function's doing — the web tier fed the question to the
    # method-picker as an answer for a pending input, so classify()
    # was never called — but the classifier must still be unable to
    # make the same mistake once the question reaches it.)
    if (
        _EXPLAIN_LEAD_RE.search(question or "")
        and (_about_stored_result(question, headline, varyable) or quoted_result)
        and not _names_other_method_to_run(question, methods, current_method_key)
    ):
        return (
            {
                "kind": "explain",
                "change": None,
                "methodKey": None,
                "reason": "Asks why or how about the stored result.",
            },
            {"provider": "code", "model": None},
        )
    # Code-first method switch, before the model is consulted: an
    # explicit "run this other calculation" must route even when the
    # model would read it as a question about the stored result (the
    # live Q4 failure — the model classified the exact question
    # "explain" three times running against the deployed service).
    detected = _detect_new_calculation(question, methods, current_method_key)
    if detected is not None:
        method = next(m for m in methods if m["key"] == detected)
        return (
            {
                "kind": "new_calculation",
                "change": None,
                "methodKey": detected,
                "reason": f"Asks to run the {method.get('name') or detected} calculation.",
            },
            {"provider": "code", "model": None},
        )
    vary_lines = "\n".join(
        f"- {v.get('key')}: {v.get('label')} (currently {v.get('value')})"
        for v in varyable
    ) or "- (no input can be varied on this analysis)"
    method_lines = ""
    kind_options = "explain | whatif | simplify | declined"
    method_key_line = ""
    if methods:
        kind_options = "explain | whatif | simplify | new_calculation | declined"
        method_key_line = (
            '  "methodKey": "<one key from the other-calculations list, '
            'or null — only for new_calculation>",\n'
        )
        method_lines = (
            "\n\nOther calculations the user can switch to (pick at most "
            "one key from this list — never invent a key):\n"
            + "\n".join(
                f"- {m['key']}: {m.get('name') or m['key']}"
                + (f" — {m['blurb']}" if isinstance(m.get("blurb"), str) and m["blurb"] else "")
                for m in methods
            )
        )
        if current_method_key:
            method_lines += f"\nThe stored result's own method is: {current_method_key}"
    user_text = (
        "A user asks a follow-up question about a result already computed "
        "by a deterministic engine.\n\n"
        f"Question: {question}\n"
        + (
            "\nThe user quoted this earlier message and is asking about "
            "it — use it to understand what \"this\" and \"that\" in the "
            "question refer to, but answer only from the stored result "
            f"below:\n{quoted_context}\n"
            if quoted_context
            else ""
        )
        + "\nThe stored result's headline numbers:\n"
        + ("\n".join(f"- {h}" for h in headline) if headline else "- (none)")
        + structured.format_thread_memory(thread_memory)
        + "\n\n"
        "Inputs that can be changed, one at a time (a what-if proposes a "
        "new number for exactly one of these):\n"
        f"{vary_lines}"
        f"{method_lines}\n\n"
        "Return exactly this JSON shape:\n"
        "{\n"
        f'  "kind": "<{kind_options}>",\n'
        '  "change": {"key": "<one key from the varyable list>", "value": <a single number>} or null,\n'
        + method_key_line +
        '  "reason": "<one sentence: why this kind fits, or why the question cannot be answered>"\n'
        "}\n"
    )
    messages = [
        {"role": "system", "content": CLASSIFY_PROMPT},
        {"role": "user", "content": user_text},
    ]
    try:
        validated, picked_by = structured.complete_validated(
            messages, FollowUpClassifyOutput
        )
    except structured.StructuredOutputFailed as exc:
        raise FollowUpFailed(str(exc)) from exc
    parsed = validated.model_dump()
    provider, model = picked_by["provider"], picked_by["model"]
    kind = parsed.get("kind")
    if kind not in ("explain", "whatif", "simplify", "declined", "new_calculation"):
        kind = "declined"
    reason = parsed.get("reason") if isinstance(parsed.get("reason"), str) else ""
    if kind == "simplify":
        return (
            {"kind": kind, "change": None, "methodKey": None, "reason": reason},
            {"provider": provider, "model": model},
        )
    if kind == "new_calculation":
        # Code validation after the LLM reply — never trust the model
        # alone. The key must be a string from the supplied list, and
        # different from the stored result's own method. Anything else
        # is a decline that asks which check, never a guess.
        method_key = parsed.get("methodKey")
        if (
            isinstance(method_key, str)
            and method_key in method_keys
            and method_key != current_method_key
        ):
            return (
                {"kind": kind, "change": None, "methodKey": method_key, "reason": reason},
                {"provider": provider, "model": model},
            )
        return (
            {
                "kind": "declined",
                "change": None,
                "methodKey": None,
                "reason": "That asks for a different calculation — say which check you want and I'll open it.",
            },
            {"provider": provider, "model": model},
        )
    change = parsed.get("change")
    if kind == "whatif" and isinstance(change, dict):
        key = change.get("key")
        value = change.get("value")
        if isinstance(key, str) and isinstance(value, (int, float)) and not isinstance(value, bool):
            return (
                {"kind": kind, "change": {"key": key, "value": value}, "methodKey": None, "reason": reason},
                {"provider": provider, "model": model},
            )
    if kind == "whatif":
        # The classifier said what-if but gave no usable change — treat it
        # as declined rather than guessing what it meant.
        return (
            {
                "kind": "declined",
                "change": None,
                "methodKey": None,
                "reason": reason
                or "That change was not stated as a single new value for one input.",
            },
            {"provider": provider, "model": model},
        )
    return (
        {"kind": kind, "change": None, "methodKey": None, "reason": reason},
        {"provider": provider, "model": model},
    )


def _quantity_value(v) -> float | None:
    return v.get("value") if isinstance(v, dict) and isinstance(v.get("value"), (int, float)) else None


# Length inputs whose dependents live elsewhere in the payload. A varied
# input re-derives every field defined from it — see apply_change.
SPAN_KEYS = ("span",)


def apply_change(payload: dict, key: str, value: float) -> dict:
    """Write a validated what-if change back into an engine payload.

    Numbers keep the engine's quantity-object shape ({value, unit})
    where the payload had one — a bare number in its place would fail
    engine validation. And the geometry follows the varied input: a
    beam's `span` is the overall length, and the photo path stores
    explicit supports (pin @ 0, roller @ span). Varying span 6 → 8
    without moving the roller left the supports at 0 and 6, so the
    engine solved a 6 m span with a 2 m overhang (42.667 kN·m / 40 kN)
    instead of an 8 m simply-supported beam (96 kN·m / 48 kN). Any
    support positioned exactly at the old span therefore moves to the
    new span. A support NOT at the end — an intentional overhang, or
    the pin at 0 — stays where it is. Point loads and load bands are
    absolute positions (their own inputs) and stay put: a what-if
    changes one input, not two. The web tier's applyVaryValue mirrors
    this rule; keep the two in step.
    """
    new_inputs = dict(payload)
    current_raw = new_inputs.get(key)
    old_value = _quantity_value(current_raw)
    if old_value is None and isinstance(current_raw, (int, float)):
        old_value = current_raw
    if isinstance(current_raw, dict) and isinstance(current_raw.get("value"), (int, float)):
        new_inputs[key] = {**current_raw, "value": value}
    else:
        new_inputs[key] = value
    if old_value is None or key not in SPAN_KEYS:
        return new_inputs
    supports = new_inputs.get("supports")
    if not isinstance(supports, list):
        return new_inputs
    moved = []
    for s in supports:
        if not isinstance(s, dict):
            moved.append(s)
            continue
        pos = s.get("position")
        pos_value = _quantity_value(pos)
        if pos_value is None and isinstance(pos, (int, float)):
            pos_value = pos
        if pos_value is None or pos_value != old_value:
            moved.append(s)
            continue
        if isinstance(pos, dict) and isinstance(pos.get("value"), (int, float)):
            moved.append({**s, "position": {**pos, "value": value}})
        else:
            moved.append({**s, "position": value})
    new_inputs["supports"] = moved
    return new_inputs


def validate_change(
    change: dict | None, varyable: list[dict], payload: dict
) -> tuple[dict | None, str]:
    """Validate a what-if change in code. Returns (change, error).

    The key must be a varyable input, the value a finite number, and
    different from the current value. Anything else is a decline with
    the reason — never a guess, never a silent substitution.
    """
    if not isinstance(change, dict):
        return None, "No change was proposed."
    key = change.get("key")
    value = change.get("value")
    current = None
    for v in varyable:
        if v.get("key") == key:
            current = v.get("value")
            break
    if current is None or not isinstance(current, (int, float)):
        return None, "That input can't be changed this way — use the wizard to change it."
    if not isinstance(value, (int, float)) or isinstance(value, bool) or not math.isfinite(value):
        return None, "The new value was not a number."
    if value == current:
        return None, "That's the value it already has — change it to re-run."
    if not isinstance(payload, dict) or key not in payload:
        return None, "That input is not part of this analysis."
    return {"key": key, "value": value}, ""


def build_comparison_message(
    baseline: dict, variant: dict, change: dict, question: str
) -> str:
    """The what-if narration prompt: both runs' numbers, nothing else.

    The model explains what changed and why, using only the numbers in
    this block. The draft is checked against both runs (plus the changed
    value) by the guard, so a number from neither run is rejected.
    """
    def headlines(result: dict) -> list[str]:
        out = []
        for r in result.get("results", []) or []:
            if r.get("classification") == "result" and isinstance(r.get("value"), (int, float)):
                out.append(f"- {r.get('label') or r.get('key')}: {r['value']:g} {r.get('unit') or ''}")
        return out

    provenance = baseline.get("provenance") or {}
    lines = [
        f"Question: {question}",
        "",
        "The user asked what would change if one input of this calculation "
        "were different. Both runs were computed by the deterministic "
        "engine — the only numbers you may use are in this block. Do not "
        "introduce any other number.",
        f"Method: {provenance.get('moduleKey', '')} v{provenance.get('moduleVersion', '')}",
        f"Changed input: {change.get('label') or change.get('key')} "
        f"from {change.get('oldValue')} to {change.get('newValue')}.",
        "",
        "Baseline headline results:",
        *(headlines(baseline) or ["- (none)"]),
        "",
        "With the change, headline results:",
        *(headlines(variant) or ["- (none)"]),
        "",
        "Explain what changed between the two runs and why, in plain "
        "language, using only the numbers above. Say plainly if a result "
        "did not move. Where the formula shows it, say how the change "
        "scales — which input the result grows with, and whether that "
        "growth is linear, squared, or otherwise — so the reader learns "
        "the relationship, not just the two numbers. Keep it short: a few "
        "short sentences — what moved, by how much, and why. No background, "
        "no restating of results that did not change, no re-derivation of "
        "the worked calculation. The comparison table next to this answer "
        "carries the full numbers; this reply is the explanation of the "
        "change, not a repeat of it. Never state a number "
        "that is not in this block.",
    ]
    return "\n".join(lines)
