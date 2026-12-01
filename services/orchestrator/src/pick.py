"""Method picker — "describe the problem in plain words".

The user describes a real-life problem ("size a beam for a 6 m span carrying
a wall"); the orchestrator picks the right method from the catalog the
caller lists, extracts any parameters the description already states, and
asks for the missing inputs ONE question at a time, in plain language.
When every required parameter is known, it hands the completed inputs to
the normal engine run (the caller builds the ComputeBody and solves it —
the orchestrator never computes).

It NEVER guesses a missing parameter — it asks. If the problem matches no
listed method, it says so ("unknown"). If an answer is unclear, it asks the
same question again instead of assuming a value.

Two turns, one endpoint:
  * classify — no methodKey yet: pick the method + extract stated params.
  * answer — methodKey given: parse the user's latest answer for the
    current question, then ask the next missing parameter, or complete.
Both return the same shape so the caller keeps the conversation state.
"""
from __future__ import annotations

import json
import re

from . import llm

CLASSIFY_PROMPT = (
    "You help a user describe an engineering problem in plain words so it can "
    "be solved by a deterministic calculation engine. You are a classifier and "
    "reader, not a calculator.\n\n"
    "RULES — never break these:\n"
    "1. Pick the ONE method from the list that fits the problem. If none fits, "
    'use methodKey "unknown" — never force a problem into a method it does not match.\n'
    "2. Extract only parameters the description actually states, with their "
    "values and units. Never guess a value, never use a typical value, never "
    "assume a dimension the user did not give.\n"
    "3. Answer with JSON only — no prose outside the JSON object."
)

ANSWER_PROMPT = (
    "You help a user describe an engineering problem in plain words so it can "
    "be solved by a deterministic calculation engine. You are a reader, not a "
    "calculator.\n\n"
    "RULES — never break these:\n"
    "1. Read the user's latest answer and extract the value for the parameter "
    "asked about. A value may be written in words (\"six metres\" is 6 m) or "
    "with a unit (\"10 kN/m\"). Convert the unit only when the conversion is "
    "exact and unambiguous; otherwise keep the unit as given.\n"
    "2. If the answer does not give the value — it is unclear, it answers a "
    "different question, or it is not a number — say so in `unclear` and ask "
    "the SAME question again. Never guess a value.\n"
    "3. After the answer, pick the next required parameter that is still "
    "missing (in the order listed) and ask ONE plain-language question about "
    "it — one sentence, with the unit, and an example value where it helps. "
    "Ask only one question. If no required parameter is missing, the job is "
    "complete: set `complete` true and `nextQuestion` null.\n"
    "4. Answer with JSON only — no prose outside the JSON object."
)


class PickFailed(Exception):
    """No provider could answer, or the reply was unusable."""


def _parse_json(text: str) -> dict:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start < 0 or end < 0 or end <= start:
        raise PickFailed("The reply was not JSON.")
    try:
        parsed = json.loads(cleaned[start : end + 1])
    except json.JSONDecodeError as exc:
        raise PickFailed("The reply was not valid JSON.") from exc
    if not isinstance(parsed, dict):
        raise PickFailed("The reply was not a JSON object.")
    return parsed


def _known_values(raw: object, methods: list[dict]) -> dict:
    """Known parameters, kept only when the name belongs to a listed method
    and the value is a number or a short word (a text parameter)."""
    names = {p["name"] for m in methods for p in m.get("parameters", [])}
    out: dict = {}
    if not isinstance(raw, dict):
        return out
    for name, value in raw.items():
        if name not in names:
            continue
        if isinstance(value, bool):
            continue
        if isinstance(value, (int, float)) and value == value:  # not NaN
            out[name] = value
        elif isinstance(value, str) and value.strip() and len(value) <= 40:
            out[name] = value.strip()
    return out


def _method_spec(method_key: str, methods: list[dict]) -> dict | None:
    for m in methods:
        if m.get("key") == method_key:
            return m
    return None


def _required_params(spec: dict) -> list[dict]:
    return [p for p in spec.get("parameters", []) if p.get("required")]


def _has_value(known: dict, name: str) -> bool:
    """A parameter counts as known only when it has a usable value — a 0
    for a span or a load is an answer of "none", not a value."""
    v = known.get(name)
    if v is None:
        return False
    if isinstance(v, (int, float)):
        return v != 0
    if isinstance(v, str):
        return bool(v.strip())
    return False


def _next_missing(spec: dict, known: dict, asked: list[str] | None = None) -> dict | None:
    asked = asked or []
    for p in _required_params(spec):
        if not _has_value(known, p["name"]):
            return p
    # Groups where at least one parameter must be known (e.g. a beam needs a
    # uniform load OR a point load — neither alone is "required", but a beam
    # with no load at all cannot be solved). A group parameter the user
    # already answered "none" to is not asked again — the next one is.
    for group in spec.get("needsOneOf", []) or []:
        if any(_has_value(known, name) for name in group):
            continue
        for name in group:
            if name not in asked:
                for p in spec.get("parameters", []):
                    if p["name"] == name:
                        return p
    return None


def _group_blocked(spec: dict, known: dict, asked: list[str] | None = None) -> list[str] | None:
    """A group whose every parameter was asked and answered "none" — the
    calculation cannot run. Returns the group's parameter names, or None."""
    asked = asked or []
    for group in spec.get("needsOneOf", []) or []:
        if any(_has_value(known, name) for name in group):
            continue
        if all(name in asked for name in group):
            return group
    return None


def _methods_text(methods: list[dict]) -> str:
    lines = []
    for m in methods:
        params = ", ".join(
            f"{p['name']} ({p.get('unit') or 'no unit'}{' — required' if p.get('required') else ''})"
            for p in m.get("parameters", [])
        )
        lines.append(f"- {m['key']}: {m.get('name', '')} — {m.get('blurb', '')} Parameters: {params}")
    return "\n".join(lines)


def classify(problem: str, methods: list[dict]) -> dict:
    """Turn 1: pick the method and extract what the description already states."""
    user_text = (
        "A user describes an engineering problem in plain words. Pick the "
        "calculation that fits it and extract any parameters already stated.\n\n"
        f"Problem: {problem}\n\n"
        "The calculation is one of these (pick the closest; if none fits, use "
        'methodKey "unknown"):\n'
        f"{_methods_text(methods)}\n\n"
        "Return exactly this JSON shape:\n"
        "{\n"
        '  "methodKey": "<key from the list above, or \\"unknown\\">",\n'
        '  "known": {"<parameter name>": <number or short word>},\n'
        '  "reason": "<one sentence on why this method fits, or why none fits>"\n'
        "}\n"
    )
    messages = [
        {"role": "system", "content": CLASSIFY_PROMPT},
        {"role": "user", "content": user_text},
    ]
    try:
        _provider, _model, text = llm.complete_with_fallback(messages)
    except llm.AllProvidersFailed as exc:
        raise PickFailed(str(exc)) from exc
    parsed = _parse_json(text)
    method_key = parsed.get("methodKey")
    if method_key not in {m["key"] for m in methods}:
        method_key = "unknown"
    known = _known_values(parsed.get("known"), methods)
    if method_key == "unknown":
        known = {}
    return {
        "methodKey": method_key,
        "known": known,
        "reason": parsed.get("reason") if isinstance(parsed.get("reason"), str) else "",
    }


def answer(
    method_key: str,
    known: dict,
    question_param: str,
    answer_text: str,
    methods: list[dict],
    asked: list[str] | None = None,
) -> dict:
    """Turn N: parse the latest answer, then ask the next missing parameter."""
    spec = _method_spec(method_key, methods)
    if spec is None:
        raise PickFailed("Unknown method.")
    question = next(
        (p for p in spec.get("parameters", []) if p["name"] == question_param), None
    )
    if question is None:
        raise PickFailed("Unknown parameter.")
    asked = list(asked or [])
    if question_param not in asked:
        asked.append(question_param)
    user_text = (
        f"The calculation is {spec.get('name', method_key)}.\n\n"
        "Parameters already known:\n"
        + (
            "\n".join(f"- {k}: {v}" for k, v in known.items())
            if known
            else "- (none yet)"
        )
        + "\n\n"
        f"The user was asked about {question['name']} ({question.get('label') or question['name']}, "
        f"unit: {question.get('unit') or 'no unit'}).\n"
        f"The user's answer: {answer_text}\n\n"
        "Required parameters for this calculation, in order:\n"
        + "\n".join(
            f"- {p['name']} ({p.get('label') or p['name']}, {p.get('unit') or 'no unit'})"
            for p in _required_params(spec)
        )
        + "\n\n"
        "Return exactly this JSON shape:\n"
        "{\n"
        '  "value": <the extracted number, or the word for a text parameter, or null if the answer gives no value>,\n'
        '  "unclear": "<why the answer gives no value, or empty string>",\n'
        '  "nextQuestion": {"param": "<next missing required parameter name>", "question": "<one plain-language question>"} or null,\n'
        '  "complete": <true when no required parameter is missing, else false>\n'
        "}\n"
    )
    messages = [
        {"role": "system", "content": ANSWER_PROMPT},
        {"role": "user", "content": user_text},
    ]
    try:
        _provider, _model, text = llm.complete_with_fallback(messages)
    except llm.AllProvidersFailed as exc:
        raise PickFailed(str(exc)) from exc
    parsed = _parse_json(text)
    value = parsed.get("value")
    if isinstance(value, bool) or (isinstance(value, float) and value != value):
        value = None
    if not (isinstance(value, (int, float)) or (isinstance(value, str) and value.strip())):
        value = None
    updated = dict(known)
    unclear = parsed.get("unclear") if isinstance(parsed.get("unclear"), str) else ""
    if value is not None:
        # An answer of 0 to a group parameter ("no uniform load") is not a
        # value — it is "none". Do not record it: the next group parameter
        # (e.g. a point load) is asked instead, and the group is only blocked
        # once every option has been answered "none".
        in_group = any(
            question_param in group for group in spec.get("needsOneOf", []) or []
        )
        if not (in_group and value == 0):
            updated[question_param] = value
    nxt = parsed.get("nextQuestion")
    blocked = _group_blocked(spec, updated, asked)
    if blocked is not None:
        labels = ", ".join(
            next(
                (p.get("label") or p["name"] for p in spec.get("parameters", []) if p["name"] == n),
                n,
            )
            for n in blocked
        )
        return {
            "known": updated,
            "nextQuestion": None,
            "complete": False,
            "unclear": (
                f"This calculation needs at least one of: {labels} — and none was given. "
                "Describe the load and try again."
            ),
            "blocked": True,
        }
    missing = _next_missing(spec, updated, asked)
    if missing is None:
        return {"known": updated, "nextQuestion": None, "complete": True, "unclear": unclear, "blocked": False}
    if isinstance(nxt, dict) and nxt.get("param") == missing["name"] and isinstance(nxt.get("question"), str):
        return {"known": updated, "nextQuestion": nxt, "complete": False, "unclear": unclear, "blocked": False}
    # The model named the wrong next parameter (or none) — ask the real next
    # one in plain words rather than trusting it.
    label = missing.get("label") or missing["name"]
    unit = missing.get("unit") or ""
    return {
        "known": updated,
        "nextQuestion": {
            "param": missing["name"],
            "question": f"What is the {label.lower()}" + (f" (in {unit})" if unit else "") + "?",
        },
        "complete": False,
        "unclear": unclear,
        "blocked": False,
    }


def pick(
    problem: str,
    methods: list[dict],
    method_key: str | None = None,
    known: dict | None = None,
    question_param: str | None = None,
    answer_text: str | None = None,
    asked: list[str] | None = None,
) -> tuple[dict, dict]:
    """One endpoint for both turns. Returns (response, picked_by)."""
    known = _known_values(known, methods)
    asked = list(asked or [])
    if not method_key:
        found = classify(problem, methods)
        if found["methodKey"] == "unknown":
            return {
                "methodKey": "unknown",
                "known": {},
                "nextQuestion": None,
                "complete": False,
                "reason": found["reason"],
                "unclear": "",
                "blocked": False,
            }, {"provider": "llm", "model": None}
        spec = _method_spec(found["methodKey"], methods)
        missing = _next_missing(spec, found["known"], asked) if spec else None
        if missing is None:
            return {
                "methodKey": found["methodKey"],
                "known": found["known"],
                "nextQuestion": None,
                "complete": True,
                "reason": found["reason"],
                "unclear": "",
                "blocked": False,
            }, {"provider": "llm", "model": None}
        label = missing.get("label") or missing["name"]
        unit = missing.get("unit") or ""
        return {
            "methodKey": found["methodKey"],
            "known": found["known"],
            "nextQuestion": {
                "param": missing["name"],
                "question": f"What is the {label.lower()}" + (f" (in {unit})" if unit else "") + "?",
            },
            "complete": False,
            "reason": found["reason"],
            "unclear": "",
            "blocked": False,
        }, {"provider": "llm", "model": None}
    if question_param is None or answer_text is None:
        raise PickFailed("No answer was given.")
    result = answer(method_key, known, question_param, answer_text, methods, asked)
    return {
        "methodKey": method_key,
        "known": result["known"],
        "nextQuestion": result["nextQuestion"],
        "complete": result["complete"],
        "reason": "",
        "unclear": result["unclear"],
        "blocked": result.get("blocked", False),
    }, {"provider": "llm", "model": None}
