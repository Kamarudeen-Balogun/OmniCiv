"""Prompt assembly for the orchestrator.

The system prompt is the repo's own orchestrator_system.md (loaded at
startup so the deployed service always uses the committed rules). The user
message carries ONLY engine data: inputs, headline results, the Worked
Calculation steps, checks and citations. The LLM is told, in the message
itself, to use no number that is not in that payload.
"""
from __future__ import annotations

import os

from . import guard

SYSTEM_PROMPT_PATH = os.path.join(
    os.path.dirname(__file__), "..", "prompts", "orchestrator_system.md"
)

_FALLBACK_SYSTEM = (
    "You are the orchestration agent for OmniCiv, a verifiable "
    "civil-engineering platform. You narrate engineering results; you never "
    "compute, derive, estimate or plot numbers. Every number you write must "
    "come from the engine data supplied in the message. If a metric was not "
    "computed, say it is unavailable — never estimate it. Cite the standard "
    "and clause for every number you discuss. State assumptions and "
    "limitations explicitly. No grandiose or absolute phrasing. When you are "
    "given a complete engine result, narrate it — never answer with a "
    "question. If no standard is given, cite the formula id or say plainly "
    "that no standard was specified."
)


def load_system_prompt() -> str:
    try:
        with open(SYSTEM_PROMPT_PATH, encoding="utf-8") as f:
            return f.read()
    except OSError:
        return _FALLBACK_SYSTEM


def build_user_message(
    result: dict,
    goal: str,
    explain: bool = False,
    memory_block: str | None = None,
) -> str:
    """Engine data as the LLM's only source of numbers.

    explain=True is the follow-up "why/how" path: the goal is a question
    about the result, and the model must TEACH the relationship behind it
    (which input drives the result, how it scales) instead of restating
    the headline numbers — the shallow answer a plain narration prompt
    produced for "why is the moment so high?" (live failure 2026-12-01).

    `memory_block` is the thread's decided-facts block
    (structured.format_thread_memory): it reaches the model only on the
    explain path, and only so a question about the thread itself — "what
    was the first variation?" — can be answered from the record instead
    of from the stored result alone, which holds no variation at all
    (live failure 2026-12-04). Its numbers are engine numbers from the
    thread's own record; the caller adds them to the guard's allowed
    set, so a draft quoting them is not rejected as invented.
    """
    provenance = result.get("provenance") or {}
    lines = [
        f"Goal: {goal}",
        "",
        "ENGINE RESULT — the only numbers you may use are in this block. "
        "Do not introduce any other number. If the goal asks for a metric "
        "that is not here, say it is unavailable.",
        f"Method: {provenance.get('moduleKey', '')} v{provenance.get('moduleVersion', '')}",
        f"Standard: {provenance.get('standard', '')}",
        # A stored result's summary can still carry its method example's
        # worked-example sentence about a different beam (the web used to
        # stamp it on every run) — clean it the same way the fallback
        # template does, so the model never reads another beam's numbers
        # as this run's.
        f"Summary: {guard.clean_summary(result.get('summary') or '', result)}",
        "",
        "Inputs:",
    ]
    for inp in result.get("inputs", []) or []:
        lines.append(f"- {inp.get('label')}: {inp.get('value')}")
    lines.append("")
    lines.append("Headline results:")
    for r in result.get("results", []) or []:
        if r.get("classification") == "result" and isinstance(r.get("value"), (int, float)):
            lines.append(f"- {r.get('label') or r.get('key')}: {r['value']:g} {r.get('unit') or ''}")
    lines.append("")
    lines.append("Worked calculation (formula, substituted values, result):")
    for step in result.get("steps", []) or []:
        sub = step.get("substituted") or step.get("expression") or ""
        value = step.get("value")
        unit = step.get("unit") or ""
        citation = step.get("citation") or ""
        lines.append(
            f"- {step.get('label')}: {sub}"
            + (f" = {value:g} {unit}" if isinstance(value, (int, float)) else "")
            + (f" [{citation}]" if citation else "")
        )
    # Required checks only: an advisory check (level "advisory") is a design
    # note, not a failure — a slope below its design target but above FS = 1
    # still stands, so it must never be narrated as a failed check.
    failed = [c for c in (result.get("checks", []) or [])
              if not c.get("passed") and c.get("level") != "advisory"]
    if failed:
        lines.append("")
        lines.append("Checks that did NOT pass (state these plainly, do not hide them):")
        for c in failed:
            lines.append(f"- {c.get('name')}: {c.get('detail') or ''}")
    advisory = [c for c in (result.get("checks", []) or [])
                if not c.get("passed") and c.get("level") == "advisory"]
    if advisory:
        lines.append("")
        lines.append("Advisory notes (the result stands — these do not change the verdict, state them as such):")
        for c in advisory:
            lines.append(f"- {c.get('name')}: {c.get('detail') or ''}")
    assumptions = result.get("assumptions", []) or []
    if assumptions:
        lines.append("")
        lines.append("Assumptions: " + "; ".join(assumptions))
    if explain and memory_block and memory_block.strip():
        lines.append("")
        lines.append(
            "Decided in this thread (the thread's own record — engine "
            "numbers, safe to quote when the goal asks about them):"
        )
        lines.append(memory_block.strip())
    lines.append("")
    if explain:
        lines.append(
            "The goal above is a why/how question about this result — answer it "
            "by TEACHING the relationship, not by restating the headline "
            "numbers. Name the formula from the worked calculation, show how "
            "each input drives the result, and state how the result scales when "
            "an input changes — which inputs it grows with, and whether the "
            "growth is linear, squared, or otherwise — but only where the "
            "formula in this block shows it. Plain, precise language. No "
            "number outside this block. Quote the worked-calculation numbers "
            "exactly as written — copy the substituted formula and its result "
            "verbatim. Never re-derive a number from other numbers in the "
            "block, never re-add two numbers into a new total, and never "
            "combine inputs into a value the trace does not already state: "
            "a recomputed total that differs by even a little is a wrong "
            "number, and the answer is discarded. A quantity this result did not produce "
            "has no value — never give it the value of a different quantity: "
            "a design resistance is not the force it resists, and a required "
            "steel area is not the steel provided. If the goal asks about such "
            "a quantity, say plainly it was not computed. Keep it short: one "
            "short paragraph, in as few words as the answer needs — the "
            "relationship and the scaling, nothing else. Do not restate the "
            "headline numbers the user already sees, do not re-derive the "
            "worked calculation, and do not add background the question did "
            "not ask for. The full worked calculation is on screen next to "
            "this answer; this reply is the explanation of it, not a repeat "
            "of it."
        )
    else:
        lines.append(
            "Write a short narrative (3-6 sentences): what was computed, the "
            "headline results with their citations, what the checks say, and the "
            "assumptions and limits a reader must know before relying on it. "
            "Plain, precise language. No number outside this block. Do not answer "
            "with a question — narrate the result with the citations supplied, "
            "even when no standard is named."
        )
    return "\n".join(lines)
