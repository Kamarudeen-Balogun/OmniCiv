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
    decisions, latest variation). Numbers in it are engine numbers from
    the record, stated as facts for classification — the classifier
    decides the KIND of question, it never narrates, so no number here
    can reach an answer. Returns "" when the thread decided nothing yet.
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
    variations = memory.get("variations") or []
    if variations:
        last = variations[-1]
        if isinstance(last, dict) and last.get("changedKey"):
            label = last.get("label") or last.get("changedKey")
            lines.append(
                f"- Latest change: {label} is now {last.get('newValue')} "
                f"(was {last.get('oldValue')})"
            )
    if not lines:
        return ""
    return (
        "\nDecided in this thread (facts, not history — trust these over "
        "any reading of the conversation):\n" + "\n".join(lines) + "\n"
    )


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
