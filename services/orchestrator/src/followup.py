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

import json
import math
import re

from . import llm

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
    "key must differ from the stored result's own method."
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


class FollowUpFailed(Exception):
    """No provider could answer, or the reply was unusable."""


def _parse_json(text: str) -> dict:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start < 0 or end < 0 or end <= start:
        raise FollowUpFailed("The reply was not JSON.")
    try:
        parsed = json.loads(cleaned[start : end + 1])
    except json.JSONDecodeError as exc:
        raise FollowUpFailed("The reply was not valid JSON.") from exc
    if not isinstance(parsed, dict):
        raise FollowUpFailed("The reply was not a JSON object.")
    return parsed


def classify(
    question: str,
    headline: list[str],
    varyable: list[dict],
    methods: list[dict] | None = None,
    current_method_key: str | None = None,
) -> tuple[dict, dict]:
    """Classify a follow-up question. Returns (response, picked_by).

    A simplify request is recognised in code (no model call): the answer
    is a deterministic short summary of the stored result, so the kind
    must not depend on a model's wording. The classifier prompt also
    knows "simplify" for phrasings the regex misses.

    `methods` is a slim list the caller supplies of other calculations
    the question may switch to — {key, name, blurb} each, no parameters.
    With a list, a question asking for a different calculation is kind
    "new_calculation" with the matching key; without one, that option
    does not exist and such a question is declined exactly as before.
    `current_method_key` is the stored result's own method key: a
    "new_calculation" naming it is declined in code, never trusted from
    the model alone.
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
        f"Question: {question}\n\n"
        "The stored result's headline numbers:\n"
        + ("\n".join(f"- {h}" for h in headline) if headline else "- (none)")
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
        provider, model, text = llm.complete_with_fallback(messages)
    except llm.AllProvidersFailed as exc:
        raise FollowUpFailed(str(exc)) from exc
    parsed = _parse_json(text)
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
        "the relationship, not just the two numbers. Never state a number "
        "that is not in this block.",
    ]
    return "\n".join(lines)
