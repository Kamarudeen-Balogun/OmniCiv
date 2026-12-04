"""Report narration: explain a compiled report in plain language.

The reader is a non-engineer client, not the engineer who ran the
calculations. The narrative says what was checked, what each check found,
what the headline numbers mean, and what the report's review status is —
in plain words, with every number coming from the engine results the
report already holds. It draws no conclusion the results do not support
and never presents a Draft as reviewed or approved.

The message builder carries ONLY engine data: per section, the label,
method, headline results, failed checks, assumptions and citations. The
number guard (guard.check_narrative_multi over every section result)
enforces the same rule as every other narration.
"""
from __future__ import annotations


def build_report_message(
    title: str,
    project_name: str,
    status: str,
    sections: list[dict],
) -> str:
    """Engine data for a whole report, as the LLM's only source of numbers.

    `sections` are normalised engine results, each carrying its section
    `label` under that key. `status` is the report's display status
    ("Draft", "In review", "Final") and is stated plainly so the model
    never implies a draft has been reviewed.
    """
    status_note = {
        "Draft": "This report is a draft — it has not been reviewed or approved yet.",
        "In review": "This report is under review — it has not been approved yet.",
        "Final": "This report has been reviewed and approved.",
    }.get(
        status,
        f"This report's status is {status}.",
    )
    lines = [
        "Goal: explain this compiled engineering report in plain language "
        "for a non-engineer client.",
        "",
        "ENGINE DATA — the only numbers you may use are in this block. Do "
        "not introduce any other number. Do not draw a conclusion the "
        "results below do not support. State the report's review status "
        "exactly as given; never imply a draft has been reviewed or "
        "approved.",
        f"Report: {title}",
        f"Project: {project_name}",
        f"Status: {status}. {status_note}",
        "",
    ]
    for i, section in enumerate(sections, 1):
        label = section.get("label") or section.get("title") or f"Section {i}"
        provenance = section.get("provenance") or {}
        lines.append(f"Section {i}: {label}")
        lines.append(
            f"  Method: {provenance.get('moduleKey', '')} "
            f"v{provenance.get('moduleVersion', '')}"
        )
        if provenance.get("standard"):
            lines.append(f"  Standard: {provenance.get('standard')}")
        if section.get("summary"):
            lines.append(f"  Summary: {section.get('summary')}")
        headline = [
            r
            for r in (section.get("results", []) or [])
            if r.get("classification") == "result"
            and isinstance(r.get("value"), (int, float))
        ]
        if headline:
            lines.append("  Headline results:")
            for r in headline:
                lines.append(
                    f"  - {r.get('label') or r.get('key')}: "
                    f"{r['value']:g} {r.get('unit') or ''}"
                )
        failed = [c for c in (section.get("checks", []) or []) if not c.get("passed")]
        if failed:
            lines.append("  Checks that did NOT pass (state these plainly, do not hide them):")
            for c in failed:
                lines.append(f"  - {c.get('name')}: {c.get('detail') or ''}")
        assumptions = section.get("assumptions", []) or []
        if assumptions:
            lines.append("  Assumptions: " + "; ".join(assumptions))
        lines.append("")
    lines.append(
        "Write a short plain-language summary (one short paragraph per "
        "section, plus a closing line): what was checked in each section, "
        "what the headline numbers mean for the client in everyday terms, "
        "anything that did not pass and what it means, and the report's "
        "review status. No more than that — one short paragraph per section, "
        "no re-explaining the method, no restating of numbers the report "
        "already shows. The full report is linked alongside this summary; "
        "this reply is the plain-language version of it, not a repeat of it. "
        "Plain, precise language, no jargon left "
        "unexplained. No number outside this block. Do not answer with a "
        "question — narrate the report with the data supplied."
    )
    return "\n".join(lines)
