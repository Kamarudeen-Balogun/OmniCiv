"""Mark a written track-exam answer against its marking guide.

Judging only — never computing. The language model scores the student's
written answer against the question's marking guide (the expected points),
and nothing else: it must not award marks for correct-sounding statements
that are not in the guide, must not correct the engineering, and must not
invent a mark. The FRACTION is computed here, deterministically, from the
matched guide-point indices the model returns — the model picks which
points are present; the arithmetic is ours, never its. A blank answer
scores 0 without a model call. Any failure (no provider, unparseable
reply, matched indices outside the guide) raises JudgeFailed and the
caller retries — a mark is never faked.

No number guard applies here (unlike narration): the response carries no
engineering numbers — the fraction is server-side arithmetic from matched
indices, and the feedback names missing guide points, not values.
"""
from __future__ import annotations

import json

from . import llm


class JudgeFailed(Exception):
    """No honest mark could be produced."""


JUDGE_SYSTEM = (
    "You are marking a written answer to an engineering exam question. "
    "Score ONLY against the marking guide below. A guide point counts as "
    "present only when the answer clearly states it (same meaning, any "
    "wording). Do not award marks for correct-sounding statements that are "
    "not in the guide. Do not compute, do not correct the engineering, do "
    "not add marks for effort or length. Reply with JSON only, no other text: "
    '{"matched": [0, 2], "feedback": "one sentence saying what was missing"} '
    "where matched lists the indices (0-based) of the guide points present "
    "in the answer."
)


def judge_answer(question: str, guide: list[str], answer: str) -> dict:
    """Return {fraction, matched, feedback, judged_by}. Raises JudgeFailed."""
    if not question.strip() or not guide:
        raise JudgeFailed("A question and a marking guide are needed to judge.")
    if not answer.strip():
        # Deterministic 0 — nothing to judge, no model call needed.
        return {
            "fraction": 0.0,
            "matched": [],
            "feedback": "No answer was given.",
            "judged_by": {"provider": "none", "model": None},
        }
    guide_lines = "\n".join(f"{i}. {point}" for i, point in enumerate(guide))
    messages = [
        {"role": "system", "content": JUDGE_SYSTEM},
        {
            "role": "user",
            "content": (
                f"Question:\n{question}\n\nMarking guide:\n{guide_lines}\n\n"
                f"Student's answer:\n{answer}"
            ),
        },
    ]
    try:
        provider, model, text = llm.complete_with_fallback(messages)
    except llm.AllProvidersFailed as exc:
        raise JudgeFailed(str(exc)) from exc
    try:
        start = text.index("{")
        end = text.rindex("}") + 1
        parsed = json.loads(text[start:end])
    except (ValueError, IndexError) as exc:
        raise JudgeFailed("The judge's reply could not be read.") from exc
    matched = parsed.get("matched")
    if not isinstance(matched, list) or any(
        not isinstance(i, int) or isinstance(i, bool) or i < 0 or i >= len(guide)
        for i in matched
    ):
        raise JudgeFailed("The judge returned marks outside the guide.")
    matched = sorted(set(matched))
    feedback = parsed.get("feedback")
    if not isinstance(feedback, str) or not feedback.strip():
        feedback = "Marked against the question's marking guide."
    return {
        "fraction": len(matched) / len(guide),
        "matched": matched,
        "feedback": feedback.strip(),
        "judged_by": {"provider": provider, "model": model},
    }
