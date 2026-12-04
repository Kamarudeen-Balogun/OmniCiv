"""Method picker — "describe the problem in plain words".

The user describes a real-life problem ("size a beam for a 6 m span carrying
a wall"); the orchestrator picks the right method from the catalog the
caller lists, extracts any parameters the description already states, and
hands the caller the full list of still-missing parameters — so the caller
shows ONE form with every field at once (the bulk input form), known values
pre-filled, instead of asking one question per round trip. The orchestrator
never computes.

It NEVER guesses a missing parameter and NEVER states an assumption the user
did not state — not in `known`, not in `reason`, nowhere. A parameter the
description does not give is missing, listed, and filled in by the user in
the form (or, for a code-standard strength, pre-filled from the code and
labelled as assumed). If the problem matches no listed method, it says so
("unknown"). If an answer is unclear, it asks the SAME question again
instead of assuming a value — that one-field re-ask is the only
one-by-one question left.

When a scenario fits more than one method in a family and the type is
unstated ("a foundation for a 1 storey building" — pad, strip, raft,
combined or pile?), the picker does NOT silently pick one: it returns a
structured `choice` — the type question, every option with a recommendation
grounded in what the user stated, and the factors that could change the
choice. The caller shows the choice, then the bulk form for the picked type.

Two turns, one endpoint:
  * classify — no methodKey yet: pick the method (or a choice) + extract
    stated params + list what is still missing.
  * answer — methodKey given: parse the user's latest answer for the
    current question, then return the updated missing list (nextQuestion
    only when the answer was unclear).
Both return the same shape so the caller keeps the conversation state.
"""
from __future__ import annotations

import re

from pydantic import BaseModel

from . import structured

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
    "3. Never state an assumption the user did not state — not in `known`, not "
    "in `reason`, nowhere. If the description gives no soil type, no water "
    "table, no load, no dimension, none is recorded. An assumption is only ever "
    "the user's own words.\n"
    "4. If the problem fits a family (a group of methods where a real engineer "
    "would first ask \"which type?\") and does NOT name the type, do NOT pick "
    "a method for the user — return methodKey null and a `choice` object "
    "instead: the family, the option you recommend (grounded ONLY in facts "
    "the description states — loads, storeys, soil if given — never a blind "
    "default), and one plain-words reason per option. If the description "
    "does name the type, pick that method directly, no choice.\n"
    "5. Ask questions using each parameter's LABEL (e.g. \"concrete f_cu\"), "
    "never its internal name (e.g. \"fck\") — the label is the code's own "
    "word for it.\n"
    "6. Answer with JSON only — no prose outside the JSON object.\n"
    "7. When the problem comes with a \"Decided in this thread\" block "
    "(below), the thread already decided a method and code: do not switch "
    "methods on a re-reading of the problem — pick the decided method "
    "when the problem fits it, and only pick a different one when the "
    "problem explicitly asks for it."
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
    "3. Do NOT ask a next question. The caller shows every still-missing "
    "parameter at once, in one form — your job is only to read this one "
    "answer. Set `nextQuestion` null unless rule 2 applies (unclear answer), "
    "in which case it re-asks this same parameter.\n"
    "4. Use the parameter's LABEL in the question (e.g. \"concrete f_cu\"), "
    "never its internal name.\n"
    "5. Answer with JSON only — no prose outside the JSON object."
)


class PickFailed(Exception):
    """No provider could answer, or the reply was unusable."""


class PickClassifyOutput(BaseModel):
    """The classify turn's JSON, validated before anything trusts it.

    A reply that is not JSON, or that fails this shape, is retried once
    with the validation error (see structured.py) — a garbled reply from
    a small free model no longer fails the pick outright. Field-level
    rules (methodKey in the supplied list, the family type-stated rule)
    still run in code below; the schema only proves the shape.
    """

    methodKey: str | None = None
    known: dict = {}
    reason: str = ""
    choice: dict | None = None


class PickAnswerOutput(BaseModel):
    """The answer turn's JSON, validated the same way."""

    value: int | float | str | None = None
    unclear: str = ""
    nextQuestion: dict | None = None
    complete: bool = False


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


def _has_default(param: dict) -> bool:
    """A spec default that fills the parameter in the form — a code-standard
    strength (f_cu 25 MPa under BS 8110), a select's first option
    ("interior", "clay", "rectangular"). The parameter is assumed, not
    missing. A numeric 0 is not a fill (it means "none")."""
    default = param.get("defaultValue")
    if isinstance(default, (int, float)) and not isinstance(default, bool):
        return default != 0
    if isinstance(default, str):
        return bool(default.strip())
    return False


def _missing_list(spec: dict, known: dict, asked: list[str] | None = None) -> list[dict]:
    """Every parameter the bulk form still needs, in spec order: required
    parameters with no value and no spec default, plus the needsOneOf group
    parameters when no option in the group has a value (a beam needs a
    uniform load OR a point load — neither alone is "required", but a beam
    with no load at all cannot be solved). A group option already asked
    and answered "none" is not still needed — only the unasked options
    are. The caller renders all of them at once."""
    out: list[dict] = []
    seen: set[str] = set()
    asked = asked or []
    for p in _required_params(spec):
        if _has_value(known, p["name"]) or _has_default(p):
            continue
        out.append(p)
        seen.add(p["name"])
    for group in spec.get("needsOneOf", []) or []:
        if any(_has_value(known, name) for name in group):
            continue
        for name in group:
            if name in seen or name in asked:
                continue
            for p in spec.get("parameters", []) or []:
                if p["name"] == name:
                    out.append(p)
                    seen.add(name)
    return out


def _unfilled_groups(spec: dict, known: dict) -> list[list[str]]:
    """needsOneOf groups with no value yet — the form marks them "at least
    one required" and enforces them on submit."""
    out: list[list[str]] = []
    for group in spec.get("needsOneOf", []) or []:
        if not any(_has_value(known, name) for name in group):
            out.append(list(group))
    return out


def _assumed_values(spec: dict, known: dict) -> dict:
    """Parameters pre-filled from the user's code standard (marked
    `codeDefault` by the caller, e.g. f_cu 25 MPa / f_y 460 MPa under
    BS 8110) that the user did not state. These are NOT guesses — the
    caller labels them as assumed per the code and the user can change
    them in the form before solving."""
    out: dict = {}
    for p in spec.get("parameters", []) or []:
        if not p.get("codeDefault"):
            continue
        name = p["name"]
        if _has_value(known, name):
            continue
        default = p.get("defaultValue")
        if isinstance(default, (int, float)) and not isinstance(default, bool):
            out[name] = default
        elif isinstance(default, str) and default.strip():
            out[name] = default.strip()
    return out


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
            f"{p['name']} ({p.get('label') or p['name']}, {p.get('unit') or 'no unit'}"
            f"{' — required' if p.get('required') else ''})"
            for p in m.get("parameters", [])
        )
        family = m.get("family")
        lines.append(
            f"- {m['key']}: {m.get('name', '')}"
            + (f" [family: {family}]" if family else "")
            + f" — {m.get('blurb', '')} Parameters: {params}"
        )
    return "\n".join(lines)


def _families_text(families: list[dict]) -> str:
    """The choice families for the classifier: when a problem fits one and
    does not name the type, the answer is a choice, not a method."""
    if not families:
        return ""
    lines = [
        "\nFamilies — groups of methods where a real engineer first asks "
        "\"which type?\":"
    ]
    for fam in families:
        opts = "; ".join(
            f"{o.get('methodKey')}: {o.get('fits', '')}"
            for o in fam.get("options", []) or []
        )
        factors = ", ".join(
            f"{f.get('label') or f.get('name')}"
            + (f" ({f.get('unit')})" if f.get("unit") else "")
            for f in fam.get("factors", []) or []
        )
        lines.append(
            f"- {fam.get('id')}: \"{fam.get('question', '')}\" Options: {opts}."
            + (f" Factors that can change the choice: {factors}." if factors else "")
        )
    lines.append(
        "If the problem fits a family and does not name the type, return "
        'methodKey null and "choice": {"family": "<id>", "recommended": '
        '"<methodKey or null>", "reasons": {"<methodKey>": "<one plain-words '
        'sentence grounded only in facts the description states>"}}. If the '
        "description does name the type, pick that method directly."
    )
    return "\n".join(lines)


def _family_for_method(method_key: str, families: list[dict]) -> dict | None:
    for fam in families or []:
        for o in fam.get("options", []) or []:
            if o.get("methodKey") == method_key:
                return fam
    return None


def _option_for_method(fam: dict, method_key: str) -> dict | None:
    for o in fam.get("options", []) or []:
        if o.get("methodKey") == method_key:
            return o
    return None


def _type_stated(problem: str, method_key: str, fam: dict) -> bool:
    """Did the user actually name this type? A keyword of the option (or
    the method key itself, "pad footing") in the problem text counts. The
    family word alone ("foundation", "slab", "beam") does not — it names
    the family, not the type."""
    text = (problem or "").lower()
    opt = _option_for_method(fam, method_key) or {}
    words: set[str] = set()
    for kw in opt.get("keywords", []) or []:
        if isinstance(kw, str) and kw.strip():
            words.add(kw.strip().lower())
    words.add(method_key.replace("-", " ").lower())
    words.add(method_key.replace("-", "").lower())
    return any(w and w in text for w in words)


def _build_choice(
    fam: dict,
    methods: list[dict],
    known: dict,
    llm_choice: dict | None,
    code: str | None,
    region: str | None,
) -> dict:
    """The structured choice for a family: every option with its
    recommendation and reason, and the choice-changing factors with the
    values the user already stated. The recommendation comes from the
    model when it gave a usable one; otherwise there is none and the user
    picks — a missing recommendation is honest, a guessed one is not."""
    options: list[dict] = []
    recommended = None
    reasons: dict = {}
    if isinstance(llm_choice, dict):
        rec = llm_choice.get("recommended")
        if isinstance(rec, str):
            recommended = rec
        raw_reasons = llm_choice.get("reasons")
        if isinstance(raw_reasons, dict):
            reasons = {k: v for k, v in raw_reasons.items() if isinstance(v, str) and v.strip()}
    valid_keys = set()
    for o in fam.get("options", []) or []:
        key = o.get("methodKey")
        if not isinstance(key, str):
            continue
        valid_keys.add(key)
        spec = _method_spec(key, methods)
        options.append(
            {
                "methodKey": key,
                "name": spec.get("name", key) if spec else key,
                "recommended": False,
                "reason": reasons.get(key) or o.get("fits", "") or "",
                "code": (spec or {}).get("code") if spec else None,
            }
        )
    if recommended not in valid_keys:
        recommended = None
    for o in options:
        o["recommended"] = o["methodKey"] == recommended
    factors: list[dict] = []
    for f in fam.get("factors", []) or []:
        param = f.get("param")
        value = known.get(param) if isinstance(param, str) and param in known else None
        factors.append(
            {
                "name": f.get("name", param or ""),
                "label": f.get("label") or f.get("name", param or ""),
                "unit": f.get("unit") or "",
                "value": value,
            }
        )
    return {
        "family": fam.get("id", ""),
        "question": fam.get("question", "What type are you working on?"),
        "options": options,
        "factors": factors,
        "code": code,
        "region": region,
    }


def _missing_records(spec: dict, known: dict, asked: list[str] | None = None) -> list[dict]:
    """The missing list as structured data for the bulk form — the caller
    renders these fields, so each carries its label, unit, hint, options
    and default as the caller listed them."""
    out = []
    for p in _missing_list(spec, known, asked):
        rec: dict = {
            "param": p["name"],
            "label": p.get("label") or p["name"],
            "unit": p.get("unit") or "",
            "required": bool(p.get("required")),
        }
        if p.get("hint"):
            rec["hint"] = p["hint"]
        if p.get("options"):
            rec["options"] = p["options"]
        if p.get("defaultValue") is not None:
            rec["default"] = p["defaultValue"]
        out.append(rec)
    return out


def classify(
    problem: str,
    methods: list[dict],
    families: list[dict] | None = None,
    known: dict | None = None,
    code: str | None = None,
    region: str | None = None,
    thread_memory: dict | None = None,
) -> dict:
    """Turn 1: pick the method (or a choice) and extract what the
    description already states. `known` is a starting point from an
    earlier turn (choice refinement) — freshly extracted values win."""
    families = families or []
    prior_known = _known_values(known, methods)
    user_text = (
        "A user describes an engineering problem in plain words. Pick the "
        "calculation that fits it and extract any parameters already stated.\n\n"
        f"Problem: {problem}\n"
        f"{structured.format_thread_memory(thread_memory)}\n"
        "The calculation is one of these (pick the closest; if none fits, use "
        'methodKey "unknown"):\n'
        f"{_methods_text(methods)}\n"
        f"{_families_text(families)}\n\n"
        "Return exactly this JSON shape:\n"
        "{\n"
        '  "methodKey": "<key from the list above, or \\"unknown\\", or null when the problem fits a family and names no type>",\n'
        '  "known": {"<parameter name>": <number or short word>},\n'
        '  "reason": "<one sentence on why this method fits, or why none fits — only facts the description states>",\n'
        '  "choice": {"family": "<family id>", "recommended": "<methodKey or null>", "reasons": {"<methodKey>": "<one plain-words sentence>"}} or null\n'
        "}\n"
    )
    messages = [
        {"role": "system", "content": CLASSIFY_PROMPT},
        {"role": "user", "content": user_text},
    ]
    try:
        validated, _picked = structured.complete_validated(messages, PickClassifyOutput)
    except structured.StructuredOutputFailed as exc:
        raise PickFailed(str(exc)) from exc
    parsed = validated.model_dump()
    method_key = parsed.get("methodKey")
    if method_key is not None and method_key not in {m["key"] for m in methods}:
        method_key = "unknown"
    known = {**prior_known, **_known_values(parsed.get("known"), methods)}
    reason = parsed.get("reason") if isinstance(parsed.get("reason"), str) else ""
    llm_choice = parsed.get("choice") if isinstance(parsed.get("choice"), dict) else None
    if method_key == "unknown":
        known = {}
        return {
            "methodKey": "unknown",
            "known": {},
            "reason": reason,
            "choice": None,
            "routeOnly": False,
        }
    # A method inside a multi-option family, named by the model but NOT
    # named by the user, is an assumption, not a pick — answer with the
    # choice instead. (The model is told this in the prompt; the code
    # enforces it so a silent default can never slip through.)
    if isinstance(method_key, str):
        fam = _family_for_method(method_key, families)
        if fam is not None and len(fam.get("options", []) or []) > 1:
            if not _type_stated(problem, method_key, fam):
                return {
                    "methodKey": None,
                    "known": known,
                    "reason": reason,
                    "choice": _build_choice(fam, methods, known, llm_choice, code, region),
                    "routeOnly": False,
                }
    if method_key is None and isinstance(llm_choice, dict):
        fam_id = llm_choice.get("family")
        fam = next((f for f in families if f.get("id") == fam_id), None)
        if fam is not None and len(fam.get("options", []) or []) > 1:
            return {
                "methodKey": None,
                "known": known,
                "reason": reason,
                "choice": _build_choice(fam, methods, known, llm_choice, code, region),
                "routeOnly": False,
            }
    if method_key is None:
        # No method and no usable choice — the problem fits nothing listed.
        return {
            "methodKey": "unknown",
            "known": {},
            "reason": reason,
            "choice": None,
            "routeOnly": False,
        }
    # A method with no parameter list is routable but not formable: the
    # chat knows it (it came from the live catalog) but has no bulk-form
    # spec for it, so it returns as route-only — the caller offers the
    # wizard link for it instead of a form it cannot build. Claiming it
    # complete with an empty missing list would be a lie (the old
    # behaviour of _missing_list on a spec with no parameters).
    spec = _method_spec(method_key, methods)
    if spec is not None and not (spec.get("parameters") or []):
        return {
            "methodKey": method_key,
            "known": known,
            "reason": reason,
            "choice": None,
            "routeOnly": True,
        }
    return {
        "methodKey": method_key,
        "known": known,
        "reason": reason,
        "choice": None,
        "routeOnly": False,
    }


def answer(
    method_key: str,
    known: dict,
    question_param: str,
    answer_text: str,
    methods: list[dict],
    asked: list[str] | None = None,
    code: str | None = None,
    region: str | None = None,
) -> dict:
    """Turn N: parse the latest answer, then return the updated missing
    list. A next question comes back ONLY when the answer was unclear
    (re-ask this same parameter) — the caller shows the missing list as
    one form, so there is no next parameter to ask for."""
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
        "Return exactly this JSON shape:\n"
        "{\n"
        '  "value": <the extracted number, or the word for a text parameter, or null if the answer gives no value>,\n'
        '  "unclear": "<why the answer gives no value, or empty string>",\n'
        '  "nextQuestion": {"param": "<this same parameter>", "question": "<one plain-language question using its label>"} or null,\n'
        '  "complete": <true when no required parameter is missing, else false>\n'
        "}\n"
    )
    messages = [
        {"role": "system", "content": ANSWER_PROMPT},
        {"role": "user", "content": user_text},
    ]
    try:
        validated, _picked = structured.complete_validated(messages, PickAnswerOutput)
    except structured.StructuredOutputFailed as exc:
        raise PickFailed(str(exc)) from exc
    parsed = validated.model_dump()
    value = parsed.get("value")
    if isinstance(value, bool) or (isinstance(value, float) and value != value):
        value = None
    if not (isinstance(value, (int, float)) or (isinstance(value, str) and value.strip())):
        value = None
    updated = dict(known)
    unclear = parsed.get("unclear") if isinstance(parsed.get("unclear"), str) else ""
    if value is not None:
        # An answer of 0 to a group parameter ("no uniform load") is not a
        # value — it is "none". Do not record it: the group is only blocked
        # once every option has been answered "none".
        in_group = any(
            question_param in group for group in spec.get("needsOneOf", []) or []
        )
        if not (in_group and value == 0):
            updated[question_param] = value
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
            "missing": _missing_records(spec, updated, asked),
            "groups": _unfilled_groups(spec, updated),
            "assumed": _assumed_values(spec, updated),
            "choice": None,
            "code": code,
            "region": region,
        }
    missing = _missing_records(spec, updated, asked)
    # Unclear answer: re-ask this same parameter (the only one-by-one
    # question left). Anything the model returned as a "next question" for
    # a DIFFERENT parameter is ignored — the caller shows the form.
    nxt = None
    if value is None:
        label = question.get("label") or question["name"]
        unit = question.get("unit") or ""
        model_q = parsed.get("nextQuestion")
        if (
            isinstance(model_q, dict)
            and model_q.get("param") == question_param
            and isinstance(model_q.get("question"), str)
            and model_q["question"].strip()
        ):
            nxt = {"param": question_param, "question": model_q["question"]}
        else:
            nxt = {
                "param": question_param,
                "question": f"What is the {label.lower()}"
                + (f" (in {unit})" if unit else "")
                + "?",
            }
    return {
        "known": updated,
        "nextQuestion": nxt,
        "complete": len(missing) == 0,
        "unclear": unclear,
        "blocked": False,
        "missing": missing,
        "groups": _unfilled_groups(spec, updated),
        "assumed": _assumed_values(spec, updated),
        "choice": None,
        "code": code,
        "region": region,
    }


def pick(
    problem: str,
    methods: list[dict],
    method_key: str | None = None,
    known: dict | None = None,
    question_param: str | None = None,
    answer_text: str | None = None,
    asked: list[str] | None = None,
    families: list[dict] | None = None,
    code: str | None = None,
    region: str | None = None,
    thread_memory: dict | None = None,
) -> tuple[dict, dict]:
    """One endpoint for both turns. Returns (response, picked_by).

    The response always carries the same shape: methodKey, known,
    nextQuestion (only an unclear re-ask), complete, reason, unclear,
    blocked, missing (structured list for the bulk form), groups (unfilled
    needsOneOf groups), assumed (code-standard pre-fills the user did not
    state), choice (when a family type must be picked first), code, region.
    Nothing in it is ever an assumption the user did not state.
    """
    known = _known_values(known, methods)
    asked = list(asked or [])
    families = families or []
    if not method_key:
        found = classify(problem, methods, families, known, code, region, thread_memory)
        if found["methodKey"] == "unknown":
            return {
                "methodKey": "unknown",
                "known": {},
                "nextQuestion": None,
                "complete": False,
                "reason": found["reason"],
                "unclear": "",
                "blocked": False,
                "missing": [],
                "groups": [],
                "assumed": {},
                "choice": None,
                "routeOnly": False,
                "code": code,
                "region": region,
            }, {"provider": "llm", "model": None}
        if found["choice"] is not None:
            return {
                "methodKey": None,
                "known": found["known"],
                "nextQuestion": None,
                "complete": False,
                "reason": found["reason"],
                "unclear": "",
                "blocked": False,
                "missing": [],
                "groups": [],
                "assumed": {},
                "choice": found["choice"],
                "routeOnly": False,
                "code": code,
                "region": region,
            }, {"provider": "llm", "model": None}
        if found.get("routeOnly"):
            # Routable but not formable: the chat knows the method from
            # the live catalog, but no bulk-form spec exists for it. The
            # caller offers the method's own page / wizard link (its href
            # travels with the method entry) instead of a form.
            return {
                "methodKey": found["methodKey"],
                "known": found["known"],
                "nextQuestion": None,
                "complete": False,
                "reason": found["reason"],
                "unclear": "",
                "blocked": False,
                "missing": [],
                "groups": [],
                "assumed": {},
                "choice": None,
                "routeOnly": True,
                "code": code,
                "region": region,
            }, {"provider": "llm", "model": None}
        spec = _method_spec(found["methodKey"], methods)
        missing = _missing_records(spec, found["known"]) if spec else []
        return {
            "methodKey": found["methodKey"],
            "known": found["known"],
            "nextQuestion": None,
            "complete": len(missing) == 0,
            "reason": found["reason"],
            "unclear": "",
            "blocked": False,
            "missing": missing,
            "groups": _unfilled_groups(spec, found["known"]) if spec else [],
            "assumed": _assumed_values(spec, found["known"]) if spec else {},
            "choice": None,
            "routeOnly": False,
            "code": code,
            "region": region,
        }, {"provider": "llm", "model": None}
    if question_param is None or answer_text is None:
        raise PickFailed("No answer was given.")
    result = answer(method_key, known, question_param, answer_text, methods, asked, code, region)
    return {
        "methodKey": method_key,
        "known": result["known"],
        "nextQuestion": result["nextQuestion"],
        "complete": result["complete"],
        "reason": "",
        "unclear": result["unclear"],
        "blocked": result.get("blocked", False),
        "missing": result["missing"],
        "groups": result["groups"],
        "assumed": result["assumed"],
        "choice": None,
        "routeOnly": False,
        "code": code,
        "region": region,
    }, {"provider": "llm", "model": None}
