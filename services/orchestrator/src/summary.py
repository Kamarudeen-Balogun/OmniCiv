"""Thread summaries — the compaction half of thread memory.

Long threads are compacted client-side into a structured record
(`thread-memory.ts`: method, inputs, headline numbers, decisions,
variations). This endpoint adds the second half of the Anthropic pattern
— a short prose summary kept ALONGSIDE the structured record, never
instead of it (a summary alone loses information; the record is what
lets a fresh context get up to speed exactly).

The summary carries decisions and questions only — never a number. The
prompt forbids numbers outright, and the code drops any sentence that
contains a digit, falling back to a deterministic brief built from the
decisions. The structured record already carries every number from the
engine, so the summary can never drift one (the failure an LLM summary
of engine numbers would risk). A summary is generated lazily, when a
thread crosses the compaction threshold and its stored summary is stale;
it is best-effort — the thread works fine without one.

The summary also carries the variation trail — by NAME, never a number:
which inputs were varied, in order ("the steel area, then the effective
depth"). The numbers live in the structured record; the trail's shape
lives in the summary, so a reloaded thread still knows what was tried
even before the record is read (live failure 2026-12-04: "What was the
first variation I asked about?" — the summary had never been told any
variation existed).
"""
from __future__ import annotations

import re

from . import llm

SUMMARIZE_PROMPT = (
    "Summarise what this chat thread decided and asked about, in at most "
    "3 short sentences. Name the method and the design code when they are "
    "given. NEVER include a number, value, unit or measurement of any "
    "kind — no spans, no loads, no strengths, no results. The structured "
    "record already carries every number; your summary carries only "
    "decisions and questions. If nothing was decided yet, say so in one "
    "sentence."
)

_DIGIT_RE = re.compile(r"\d")


def _variation_labels(memory: dict | None) -> list[str]:
    """The varied inputs, in order, by label only — names, never
    numbers. The summary may name what was varied; the record carries
    the values."""
    if not isinstance(memory, dict):
        return []
    labels: list[str] = []
    for v in memory.get("variations") or []:
        if not isinstance(v, dict):
            continue
        label = v.get("label") or v.get("changedKey")
        if isinstance(label, str) and label.strip():
            labels.append(label.strip())
    return labels


def brief_from_memory(memory: dict | None) -> str:
    """Deterministic brief from the structured record — no LLM, no drift.

    Used when the model is unavailable, or when its summary contains a
    digit and is rejected. Built only from decisions, the method name and
    the code: the facts the record already states, in plain words. The
    variation trail joins it by name only — which inputs were varied, in
    order — so the brief never loses what the thread tried."""
    if not isinstance(memory, dict):
        return "Nothing decided yet in this thread."
    parts: list[str] = []
    method = memory.get("methodName") or memory.get("methodKey")
    if isinstance(method, str) and method.strip():
        parts.append(f"Working on {method.strip()}")
    code = memory.get("code")
    if isinstance(code, str) and code.strip():
        parts.append(f"under {code.strip()}")
    decisions = memory.get("decisions") or []
    texts = [
        d.get("text") for d in decisions
        if isinstance(d, dict) and isinstance(d.get("text"), str) and d["text"].strip()
    ]
    if texts:
        parts.append("Decided: " + "; ".join(texts[-3:]))
    labels = _variation_labels(memory)
    if labels:
        parts.append("Varied: " + ", then ".join(labels))
    if not parts:
        return "Nothing decided yet in this thread."
    out = ". ".join(p.strip().rstrip(".") for p in parts if p.strip())
    return out + "." if out else "Nothing decided yet in this thread."


def _strip_numbers(text: str) -> str:
    """Drop any sentence containing a digit; keep the rest. A summary
    that loses every sentence to this rule is empty, and the caller falls
    back to the deterministic brief."""
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text.strip()) if s.strip()]
    kept = [s for s in sentences if not _DIGIT_RE.search(s)]
    return " ".join(kept).strip()


def summarise_thread(memory: dict | None, recent_questions: list[str]) -> tuple[str, dict]:
    """Summarise a thread's decisions + recent questions. Returns
    (summary, summarised_by). Never raises for a bad model reply: the
    deterministic brief is the fallback, so the caller always gets a
    usable summary."""
    by = {"provider": "none", "model": None}
    if not isinstance(memory, dict):
        memory = {}
    decisions = memory.get("decisions") or []
    decision_lines = "\n".join(
        f"- {d.get('text')}"
        for d in decisions
        if isinstance(d, dict) and isinstance(d.get("text"), str) and d["text"].strip()
    )
    question_lines = "\n".join(
        f"- {q}" for q in (recent_questions or [])[-5:] if isinstance(q, str) and q.strip()
    )
    variation_lines = "\n".join(
        f"- {label}" for label in _variation_labels(memory)
    )
    user_text = (
        f"Method: {memory.get('methodName') or memory.get('methodKey') or '(none yet)'}\n"
        f"Design code: {memory.get('code') or '(none yet)'}\n"
        f"Region: {memory.get('region') or '(none yet)'}\n"
        + (f"Decisions:\n{decision_lines}\n" if decision_lines else "")
        + (
            "Variations tried, in order (names only — the values live in "
            f"the structured record, never in this summary):\n{variation_lines}\n"
            if variation_lines else ""
        )
        + (f"Recent questions:\n{question_lines}\n" if question_lines else "")
    )
    try:
        provider, model, text = llm.complete_with_fallback([
            {"role": "system", "content": SUMMARIZE_PROMPT},
            {"role": "user", "content": user_text},
        ])
        by = {"provider": provider, "model": model}
    except llm.AllProvidersFailed:
        return brief_from_memory(memory), by
    summary = _strip_numbers(text)
    if not summary:
        return brief_from_memory(memory), by
    return summary[:400], by
