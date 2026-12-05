"""Structured LLM outputs — validated JSON with one retry.

The classifier's output is JSON, and a garbled reply from a small free
model is a failure mode (`pick.py` / `followup.py` used to parse with a
hand-rolled `_parse_json` and hope). This is the instructor mechanism
(567-labs/instructor, MIT) hand-rolled over the orchestrator's own
fallback chain: instructor cannot wrap the five-provider
`complete_with_fallback` — it takes a single client — so the validation
and the retry-with-feedback live here instead, against the same chain
every other call uses.

Contract: `complete_validated(messages, model_cls)` returns a validated
Pydantic model instance. A reply that is not JSON, or that fails the
schema, is retried ONCE with the validation error appended to the
prompt, so the model can repair it; a second failure raises
`StructuredOutputFailed` and the caller declines plainly — never a
guess, never a half-parsed reply. No new dependency, no new provider,
no new model.
"""
from __future__ import annotations

import json
import re
from typing import TypeVar

from pydantic import BaseModel, ValidationError

from . import llm

T = TypeVar("T", bound=BaseModel)


class StructuredOutputFailed(Exception):
    """The model could not produce valid JSON for the schema, twice."""


def format_thread_memory(memory: dict | None) -> str:
    """The thread's decided facts as a prompt block — the OpenAI
    `input_filter` pattern: the routed specialist receives decided facts,
    not raw history.

    Only facts the structured record already states (method, code, region,
    decisions, the whole variation trail). Numbers in it are engine
    numbers from the record, stated as facts for classification — the
    classifier decides the KIND of question, it never narrates, so no
    number here can reach an answer. Returns "" when the thread decided
    nothing yet.

    The variation trail is the FULL trail, in order — not just the latest
    change. A thread that tried steel, then depth, then steel again
    must be recallable by its first change: "What was the first
    variation I asked about?" failed live (2026-12-04) precisely because
    only the latest variation reached the model. Long trails are
    bounded: past 12 variations the block keeps the first 6 and the
    last 6 with a count in the middle, so the first variation is always
    visible and the block stays short.
    """
    if not isinstance(memory, dict):
        return ""
    lines: list[str] = []
    method = memory.get("methodName") or memory.get("methodKey")
    if isinstance(method, str) and method.strip():
        lines.append(f"- Decided method: {method.strip()}")
    code = memory.get("code")
    if isinstance(code, str) and code.strip():
        lines.append(f"- Design code: {code.strip()}")
    region = memory.get("region")
    if isinstance(region, str) and region.strip():
        lines.append(f"- Region: {region.strip()}")
    decisions = memory.get("decisions") or []
    for d in decisions[-5:]:
        if isinstance(d, dict) and isinstance(d.get("text"), str) and d["text"].strip():
            lines.append(f"- Decided: {d['text'].strip()}")
    summary = memory.get("summary")
    if isinstance(summary, str) and summary.strip():
        lines.append(f"- Thread so far: {summary.strip()}")
    lines.extend(_variation_lines(memory.get("variations") or []))
    if not lines:
        return ""
    return (
        "\nDecided in this thread (facts, not history — trust these over "
        "any reading of the conversation):\n" + "\n".join(lines) + "\n"
    )


def _variation_line(variation: dict, index: int) -> str | None:
    """One variation as a single line: what changed, old → new, and the
    headline numbers after the change (engine numbers from the record).
    Returns None when the entry has no usable change."""
    if not isinstance(variation, dict):
        return None
    changed_key = variation.get("changedKey")
    if not isinstance(changed_key, str) or not changed_key.strip():
        return None
    old = variation.get("oldValue")
    new = variation.get("newValue")
    if not isinstance(old, (int, float)) or not isinstance(new, (int, float)):
        return None
    label = variation.get("label") or changed_key
    line = f"  {index}. {label}: {old:g} → {new:g}"
    headline = variation.get("headline") or []
    after: list[str] = []
    for h in headline:
        if not isinstance(h, dict):
            continue
        value = h.get("value")
        if not isinstance(value, (int, float)):
            continue
        key = h.get("key") or ""
        unit = h.get("unit") or ""
        after.append(f"{key} {value:g}{(' ' + unit) if unit else ''}".strip())
    if after:
        line += " — " + ", ".join(after)
    return line


def _variation_lines(variations: list) -> list[str]:
    """The variation trail as prompt lines, in order. Past 12 entries
    the first 6 and the last 6 are kept with a count in the middle."""
    entries = [v for v in variations if isinstance(v, dict)]
    if not entries:
        return []
    lines = ["- Changes tried in this thread, in order:"]
    if len(entries) <= 12:
        shown = [(i + 1, v) for i, v in enumerate(entries)]
    else:
        shown = [(i + 1, v) for i, v in enumerate(entries[:6])]
        shown.append((0, None))  # the "… N more changes …" middle line
        shown.extend(
            (len(entries) - 5 + i, v) for i, v in enumerate(entries[-6:])
        )
    for index, variation in shown:
        if variation is None:
            lines.append(f"  … and {len(entries) - 12} more changes …")
            continue
        line = _variation_line(variation, index)
        if line is not None:
            lines.append(line)
    return lines


def variation_numbers(memory: dict | None) -> list[float]:
    """Every number a variation states (old/new values and headline
    values after each change). The explain narration quotes the trail,
    so the number guard must allow exactly these — engine numbers from
    the thread's own record — alongside the stored result's own numbers."""
    if not isinstance(memory, dict):
        return []
    out: list[float] = []
    for v in memory.get("variations") or []:
        if not isinstance(v, dict):
            continue
        for key in ("oldValue", "newValue"):
            value = v.get(key)
            if isinstance(value, (int, float)):
                out.append(float(value))
        for h in v.get("headline") or []:
            if isinstance(h, dict) and isinstance(h.get("value"), (int, float)):
                out.append(float(h["value"]))
    return out


def _parse_json(text: str) -> dict:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start < 0 or end < 0 or end <= start:
        raise StructuredOutputFailed("The reply was not JSON.")
    try:
        parsed = json.loads(cleaned[start : end + 1])
    except json.JSONDecodeError as exc:
        raise StructuredOutputFailed("The reply was not valid JSON.") from exc
    if not isinstance(parsed, dict):
        raise StructuredOutputFailed("The reply was not a JSON object.")
    return parsed


def complete_validated(
    messages: list[dict], model_cls: type[T]
) -> tuple[T, dict]:
    """One completion, validated against `model_cls`, with one repair retry.

    Returns (validated_model, picked_by). The retry re-asks with the exact
    validation error, so a model that returned a wrong type or a missing
    field can fix that field instead of re-rolling the whole answer.
    """
    try:
        provider, model, text = llm.complete_with_fallback(messages)
    except llm.AllProvidersFailed as exc:
        raise StructuredOutputFailed(str(exc)) from exc
    try:
        return model_cls.model_validate(_parse_json(text)), {
            "provider": provider,
            "model": model,
        }
    except (StructuredOutputFailed, ValidationError) as first:
        reason = str(first)
        repair = [
            {"role": "system", "content": messages[0]["content"]},
            {
                "role": "user",
                "content": (
                    messages[1]["content"]
                    + "\n\nYour previous reply could not be used: "
                    + reason
                    + " Reply again with valid JSON in exactly the shape asked for."
                ),
            },
        ]
        try:
            provider, model, text = llm.complete_with_fallback(repair)
        except llm.AllProvidersFailed as exc:
            raise StructuredOutputFailed(str(exc)) from exc
        try:
            return model_cls.model_validate(_parse_json(text)), {
                "provider": provider,
                "model": model,
            }
        except (StructuredOutputFailed, ValidationError) as exc:
            raise StructuredOutputFailed(
                "The reply was not usable JSON for the expected shape."
            ) from exc
